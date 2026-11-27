import * as THREE from 'three';
import { CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { io, type Socket } from 'socket.io-client';
import {
  PomodoroTimer,
  WORLD,
  buildWalkMap,
  degToRad,
  distance2D,
  findStandSpot,
  getEnvironment,
  tr,
  type ActionResult,
  type CharacterId,
  type ChatMessage,
  type ClientToServerEvents,
  type EnvironmentDef,
  type EnvironmentId,
  type JoinResult,
  type MenuItemId,
  type OrderPublic,
  type PlayerPublic,
  type PomodoroEvent,
  type RoomSnapshot,
  type SeatChange,
  type SeatDef,
  type ServerToClientEvents,
  type StudyBoard,
  type StudyMode,
  type Vec3,
  type WalkMap,
} from '@focusroom/shared';
import { Avatar } from '../entities/avatar.js';
import { loadAllCharacterTemplates, type CharacterTemplate } from '../entities/characterTemplate.js';
import { DeskProps } from '../entities/deskProps.js';
import { RemotePlayer } from '../entities/remotePlayer.js';
import { Waiter } from '../entities/waiter.js';
import { buildEnvironment, enclosedHeight, type BuiltEnvironment, type Quality } from '../scenes/common.js';
import { loadSceneModule } from '../scenes/index.js';
import { playChime } from '../systems/audio.js';
import { CameraRig } from '../systems/cameraRig.js';
import { Keyboard } from '../systems/input.js';
import { LocalController } from '../systems/localController.js';
import { BoardPanel } from '../ui/boardPanel.js';
import { ChatPanel } from '../ui/chatPanel.js';
import { el } from '../ui/dom.js';
import { GoalsPanel } from '../ui/goalsPanel.js';
import { icon, type IconName } from '../ui/icons.js';
import { OrderPanel } from '../ui/orderPanel.js';
import { PomodoroPanel } from '../ui/pomodoroPanel.js';
import { showToast } from '../ui/toast.js';
import { TouchJoystick } from '../ui/touchJoystick.js';
import { getSessionId, saveMutes, type Profile, type Settings } from './storage.js';
import type { StatsStore } from './stats.js';

type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
type DrawerTab = 'timer' | 'goals' | 'order' | 'chat';

const TAB_TITLES: Record<DrawerTab, string> = {
  timer: tr.pomodoro.heading,
  goals: tr.goals.heading,
  order: tr.order.heading,
  chat: tr.chat.heading,
};

const MODE_HEARTBEAT_MS = 10_000;
const FOCUS_FLUSH_MS = 15_000;
const BUBBLE_MS = 4_000;
const DRAG_THRESHOLD_PX = 6;
const ARRIVE_RADIUS = 0.12;

export interface RoomDeps {
  environmentId: EnvironmentId;
  profile: Profile;
  settings: Settings;
  stats: StatsStore;
  mutes: Set<string>;
  onLeave(): void;
  openSettings(): void;
  openStats(): void;
}

function pixelRatioFor(quality: Quality): number {
  if (quality === 'low') return 1;
  const cap = quality === 'medium' ? 1.5 : 2;
  return Math.min(window.devicePixelRatio || 1, cap);
}

function notify(body: string): void {
  if (document.hidden && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    new Notification(tr.pomodoro.notifyTitle, { body });
    return;
  }
  showToast(body, 'info', 6_000);
}

/** One room session: socket, 3D scene, HUD, and the frame loop. Disposed when the player leaves. */
export class RoomScreen {
  readonly element: HTMLElement;
  private readonly env: EnvironmentDef;
  private readonly walkMap: WalkMap;
  private readonly selfId: string;
  private readonly touchDevice: boolean;
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly envMap: THREE.Texture;
  private readonly cssRenderer: CSS2DRenderer;
  private readonly rig = new CameraRig(1);
  private readonly keyboard: Keyboard;
  private readonly timer: PomodoroTimer;
  private readonly pomodoroPanel: PomodoroPanel;
  private readonly chat: ChatPanel;
  private readonly board: BoardPanel;
  private readonly goalsPanel: GoalsPanel;
  private readonly orderPanel: OrderPanel;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly overlay: HTMLElement;
  private readonly overlayText: HTMLElement;
  private readonly banner: HTMLElement;
  private readonly prompt: HTMLElement;
  private readonly peopleLabel: HTMLElement;
  private built: BuiltEnvironment | null = null;
  private controller: LocalController | null = null;
  private localAvatar: Avatar | null = null;
  private templates = new Map<CharacterId, CharacterTemplate>();
  private readonly remotes = new Map<string, RemotePlayer>();
  private readonly seatOf = new Map<string, string>();
  private socket: GameSocket | null = null;
  private instanceId: string | null = null;
  private joinedOnce = false;
  private disposed = false;
  private raf = 0;
  private lastFrame = 0;
  private wasMoving = false;
  private lastMoveSentAt = 0;
  private modeSent: StudyMode | null = null;
  private modeSentAt = 0;
  private focusAccumMs = 0;
  private lastFocusFlushAt = 0;
  private promptText = '';
  private firstPerson = false;
  private seatedView = false;
  private viewBeforeSeat = false;
  private readonly seatedFocus = new THREE.Vector3();
  private desk: DeskProps | null = null;
  private waiter: Waiter | null = null;
  private readonly orders = new Map<string, OrderPublic>();
  private readonly viewButton: HTMLButtonElement;
  private readonly viewLabel: HTMLElement;
  private readonly drawerBody: HTMLElement;
  private readonly drawerTitle: HTMLElement;
  private readonly tabButtons: Record<DrawerTab, HTMLButtonElement>;
  private readonly timerTabLabel: HTMLElement;
  private readonly goalsDot: HTMLElement;
  private readonly orderBadge: HTMLElement;
  private readonly chatBadge: HTMLElement;
  private activeTab: DrawerTab | null = null;
  private detachKeys: (() => void) | null = null;
  private resizeObserver: ResizeObserver | null = null;

  constructor(private readonly deps: RoomDeps) {
    this.env = getEnvironment(deps.environmentId);
    this.walkMap = buildWalkMap(this.env);
    this.selfId = getSessionId();
    this.touchDevice = window.matchMedia('(pointer: coarse)').matches;
    const quality = deps.settings.quality;

    this.canvas = el('canvas', { class: 'scene-canvas', attrs: { 'aria-label': this.env.name } });
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: quality !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.shadowMap.enabled = quality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envMap = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmrem.dispose();

    this.cssRenderer = new CSS2DRenderer();
    this.cssRenderer.domElement.classList.add('css-layer');

    this.peopleLabel = el('span', { text: tr.room.peopleCount(0, this.env.capacity) });
    this.overlayText = el('p', { text: tr.app.loading });
    this.overlay = el('div', { class: 'overlay', attrs: { role: 'status' } }, [
      el('div', { class: 'box' }, [el('div', { class: 'spinner' }), this.overlayText]),
    ]);
    this.banner = el('div', { class: 'connection-banner', text: tr.room.reconnecting, attrs: { role: 'status' } });
    this.banner.hidden = true;
    this.prompt = el('div', { class: 'prompt', attrs: { role: 'note' } });

    const drawerContent = el('div', { class: 'studio-content' });
    this.drawerTitle = el('h2', { text: '' });
    this.drawerBody = el('div', { class: 'panel studio-body' }, [
      el('div', { class: 'studio-head' }, [
        this.drawerTitle,
        el(
          'button',
          {
            class: 'studio-close',
            attrs: { type: 'button', 'aria-label': tr.app.close },
            on: { click: () => this.setTab(null) },
          },
          [icon('close', 14)],
        ),
      ]),
      drawerContent,
    ]);
    this.drawerBody.hidden = true;

    this.timerTabLabel = el('span', { class: 'tab-label', text: 'Sayaç' });
    this.goalsDot = el('span', { class: 'tab-dot' });
    this.orderBadge = el('span', { class: 'tab-badge' });
    this.orderBadge.hidden = true;
    this.chatBadge = el('span', { class: 'tab-badge' });
    this.chatBadge.hidden = true;

    this.chat = new ChatPanel(drawerContent, this.selfId, deps.mutes, {
      send: (text) => this.sendChat(text),
      report: (messageId) => this.reportMessage(messageId),
      mutesChanged: () => {
        saveMutes(deps.mutes);
        this.board.refreshMutes();
      },
      onError: (text) => showToast(text, 'error'),
      onUnreadChange: (unread) => {
        this.chatBadge.textContent = unread > 9 ? '9+' : String(unread);
        this.chatBadge.hidden = unread <= 0;
      },
    });

    this.timer = new PomodoroTimer({ ...deps.settings.pomodoro });
    this.pomodoroPanel = new PomodoroPanel(this.timer, {
      onChange: () => this.reportMode(),
      onEvent: (event) => this.onPomodoroEvent(event),
      onTick: (clock, running) => {
        this.timerTabLabel.textContent = running ? clock : 'Sayaç';
      },
    });
    this.pomodoroPanel.setCycles(deps.settings.pomodoro.cyclesBeforeLongBreak);
    this.pomodoroPanel.element.hidden = true;
    drawerContent.append(this.pomodoroPanel.element);

    this.board = new BoardPanel(this.selfId, deps.mutes, () => {
      saveMutes(deps.mutes);
      this.chat.refreshMutes();
    });
    this.board.element.hidden = false;
    const leftBoardDock = el('div', { class: 'panel left-board-dock' }, [
      el('div', { class: 'studio-head' }, [el('h2', { text: tr.board.heading })]),
      this.board.element,
    ]);

    this.goalsPanel = new GoalsPanel(drawerContent, {
      onActiveGoalChange: (goal) => {
        this.goalsDot.hidden = goal === null;
        this.sendGoal(goal);
      },
      onComplete: (text) => {
        showToast(tr.goals.completed(text), 'success');
        if (this.deps.settings.chatSound) playChime('message');
      },
      onError: (text) => showToast(text, 'error'),
    });
    this.goalsDot.hidden = this.goalsPanel.activeGoal() === null;

    this.orderPanel = new OrderPanel(drawerContent, {
      submit: (itemId) => this.submitOrder(itemId),
      onCountChange: (count) => {
        this.orderBadge.textContent = String(count);
        this.orderBadge.hidden = count <= 0;
      },
    });

    this.keyboard = new Keyboard(() => this.chat.isTyping() || this.goalsPanel.isTyping());

    const makeTab = (
      tab: DrawerTab,
      iconName: IconName,
      labelNode: string | HTMLElement,
      badge?: HTMLElement,
    ): HTMLButtonElement => {
      const label = typeof labelNode === 'string' ? el('span', { class: 'tab-label', text: labelNode }) : labelNode;
      return el(
        'button',
        {
          class: 'studio-tab',
          attrs: { type: 'button', 'aria-pressed': 'false', title: TAB_TITLES[tab] },
          on: { click: () => this.toggleTab(tab) },
        },
        [icon(iconName, 17), label, badge],
      );
    };

    this.tabButtons = {
      timer: makeTab('timer', 'clock', this.timerTabLabel),
      goals: makeTab('goals', 'target', 'Hedef', this.goalsDot),
      order: makeTab('order', 'coffee', 'Sipariş', this.orderBadge),
      chat: makeTab('chat', 'chat', 'Sohbet', this.chatBadge),
    };

    const studioDock = el('div', { class: 'studio-dock' }, [
      this.drawerBody,
      el('nav', { class: 'studio-tabs', attrs: { 'aria-label': tr.room.menu } }, [
        this.tabButtons.timer,
        this.tabButtons.goals,
        this.tabButtons.order,
        this.tabButtons.chat,
      ]),
    ]);

    this.viewLabel = el('span', { text: '1. Şahıs' });
    this.viewButton = el(
      'button',
      {
        class: 'hud-icon-pill',
        attrs: { type: 'button', title: tr.room.firstPerson },
        on: { click: () => this.toggleView() },
      },
      [icon('eye', 15), this.viewLabel],
    );

    const utilButton = (iconName: IconName, label: string, onClick: () => void, extra = ''): HTMLButtonElement =>
      el(
        'button',
        {
          class: `hud-pill-btn ${extra}`.trim(),
          attrs: { type: 'button' },
          on: { click: onClick },
        },
        [icon(iconName, 14), el('span', { text: label })],
      );

    const topBar = el('div', { class: 'hud hud-top-bar' }, [
      el('div', { class: 'hud-left-cluster' }, [
        el('div', { class: 'hud-room-pill' }, [
          el('span', { class: 'live-dot' }),
          el('strong', { text: this.env.name }),
          el('span', { class: 'hud-sep' }),
          this.peopleLabel,
        ]),
        this.viewButton,
      ]),
      el('div', { class: 'hud-utility-bar' }, [
        utilButton('chart', 'İstatistik', () => deps.openStats()),
        utilButton('sliders', tr.room.settings, () => deps.openSettings()),
        utilButton('logout', 'Ayrıl', () => deps.onLeave(), 'hud-leave'),
      ]),
    ]);
    const bottom = el('div', { class: 'hud hud-bottom-center' }, [this.prompt]);

    this.element = el('div', { class: 'room' }, [
      this.canvas,
      this.cssRenderer.domElement,
      topBar,
      leftBoardDock,
      studioDock,
      bottom,
      this.banner,
      this.overlay,
    ]);

    new TouchJoystick(this.element, (axis) => this.keyboard.setTouchAxis(axis));
  }

  async start(): Promise<void> {
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.element);
    this.detachKeys = this.keyboard.attach();
    this.bindPointer();
    this.lastFrame = performance.now();
    this.raf = requestAnimationFrame(this.frame);
    this.applySettings();

    try {
      const sceneModule = await loadSceneModule(this.env.id);
      const [built, templates] = await Promise.all([
        buildEnvironment(this.env, this.deps.settings.quality, sceneModule),
        loadAllCharacterTemplates(),
      ]);
      if (this.disposed) {
        built.dispose();
        return;
      }
      this.built = built;
      built.scene.environment = this.envMap;
      built.scene.environmentIntensity = this.env.id === 'library' ? 0.35 : 0.45;
      this.rig.setEnclosure(this.env.bounds, enclosedHeight(this.env.id));
      this.templates = new Map(templates.map((t): [CharacterId, CharacterTemplate] => [t.id, t]));
      const castShadows = this.deps.settings.quality !== 'low';

      this.desk = new DeskProps(this.env, built.root);
      built.scene.add(this.desk.group);
      const waiterTemplate = this.templates.get('character-r');
      if (waiterTemplate) {
        this.waiter = new Waiter(waiterTemplate, this.env, this.walkMap);
        this.waiter.avatar.setShadows(castShadows);
        built.scene.add(this.waiter.avatar.anchor);
      }

      const template = this.templates.get(this.deps.profile.characterId);
      if (!template) throw new Error(`missing character template: ${this.deps.profile.characterId}`);

      this.controller = new LocalController(this.walkMap, this.env.spawn);
      const avatar = new Avatar(template, this.deps.profile.nickname, this.deps.profile.appearance);
      avatar.setShadows(castShadows);
      avatar.setGoal(this.goalsPanel.activeGoal());
      built.scene.add(avatar.anchor);
      avatar.placeStanding(this.controller.x, this.controller.z, this.controller.yaw);
      avatar.setState('idle');
      this.localAvatar = avatar;

      this.connect();
    } catch (error) {
      if (this.disposed) return;
      console.error(error);
      showToast(tr.room.joinFailed, 'error');
      this.deps.onLeave();
    }
  }

  /** Re-applies settings that can change while the room is open. */
  applySettings(): void {
    const { settings } = this.deps;
    this.timer.updateSettings({ ...settings.pomodoro });
    this.pomodoroPanel.setCycles(settings.pomodoro.cyclesBeforeLongBreak);
    this.renderer.shadowMap.enabled = settings.quality !== 'low';
    this.resize();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.resizeObserver?.disconnect();
    this.detachKeys?.();
    if (this.isPointerLocked()) document.exitPointerLock();
    this.flushFocus();
    if (this.socket) {
      this.socket.emit('oda:ayrıl', () => undefined);
      this.socket.disconnect();
      this.socket = null;
    }
    for (const remote of this.remotes.values()) remote.avatar.dispose();
    this.remotes.clear();
    this.seatOf.clear();
    this.localAvatar?.dispose();
    this.localAvatar = null;
    this.desk?.dispose();
    this.desk = null;
    this.waiter?.dispose();
    this.waiter = null;
    this.goalsPanel.dispose();
    this.orderPanel.dispose();
    this.orders.clear();
    this.built?.dispose();
    this.built = null;
    this.envMap.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.cssRenderer.domElement.remove();
  }

  private connect(): void {
    const socket = io({ transports: ['websocket', 'polling'], reconnectionAttempts: 8 }) as GameSocket;
    this.socket = socket;
    this.setOverlay(tr.room.connecting);

    socket.on('connect', () => this.join());
    socket.on('disconnect', (reason) => {
      if (this.disposed) return;
      this.banner.hidden = false;
      if (reason === 'io server disconnect') socket.connect();
    });
    socket.io.on('reconnect_failed', () => {
      if (this.disposed) return;
      showToast(tr.room.reconnectFailed, 'error');
      this.deps.onLeave();
    });

    socket.on('durum:güncelle', (snapshot) => this.onSnapshot(snapshot));
    socket.on('oyuncu:katıldı', (player) => {
      if (player.id !== this.selfId) this.upsertRemote(player, performance.now());
    });
    socket.on('oyuncu:ayrıldı', ({ playerId }) => this.removeRemote(playerId));
    socket.on('oyuncu:bağlantı', ({ playerId, connected }) => {
      this.remotes.get(playerId)?.avatar.setAway(!connected);
    });
    socket.on('oyuncu:hareket', (move) => {
      this.remotes.get(move.playerId)?.pushMove(move, performance.now());
    });
    socket.on('oyuncu:konum-düzeltildi', (pos) => this.applySelfPosition(pos.position, pos.yaw));
    socket.on('oyuncu:hedef', ({ playerId, goal }) => this.onGoalChange(playerId, goal));
    socket.on('koltuk:güncellendi', (change) => this.onSeatChange(change));
    socket.on('sohbet:mesaj', (message) => this.onChatMessage(message));
    socket.on('istatistik:güncelle', (board) => this.onBoard(board));
    socket.on('sipariş:güncellendi', (order) => this.onOrder(order));
    socket.on('sipariş:kaldırıldı', ({ orderId }) => this.onOrderRemoved(orderId));
    socket.on('sistem:bildirim', (notice) => this.onNotice(notice));
  }

  private join(): void {
    const socket = this.socket;
    if (!socket) return;
    const { profile } = this.deps;
    socket.emit(
      'oda:katıl',
      {
        environmentId: this.env.id,
        sessionId: this.selfId,
        nickname: profile.nickname,
        characterId: profile.characterId,
        ...(profile.appearance ? { appearance: profile.appearance } : {}),
        activeGoal: this.goalsPanel.activeGoal(),
        ...(this.instanceId ? { instanceId: this.instanceId } : {}),
      },
      (res: JoinResult) => {
        if (this.disposed) return;
        if (!res.ok) {
          showToast(this.joinedOnce ? tr.room.reconnectFailed : tr.errors[res.error], 'error');
          this.deps.onLeave();
          return;
        }
        this.instanceId = res.instanceId;
        this.joinedOnce = true;
        this.banner.hidden = true;
      },
    );
  }

  private onSnapshot(snapshot: RoomSnapshot): void {
    const built = this.built;
    if (!built || !this.controller || this.disposed) return;
    this.instanceId = snapshot.instanceId;
    this.setOverlay(null);

    const now = performance.now();
    const present = new Set(snapshot.players.map((p) => p.id));
    for (const id of [...this.remotes.keys()]) {
      if (!present.has(id)) this.removeRemote(id);
    }
    for (const player of snapshot.players) {
      if (player.id === snapshot.you) this.syncSelf(player);
      else this.upsertRemote(player, now);
    }
    for (const [seatId, owner] of Object.entries(snapshot.seats)) {
      built.seats.setOccupied(seatId, owner !== null);
    }
    this.chat.setHistory(snapshot.messages);
    this.board.update(snapshot.board);
    this.syncOrders(snapshot.orders);
    this.updatePeopleCount(snapshot.players.length);
  }

  private upsertRemote(player: PlayerPublic, now: number): void {
    if (!this.built) return;
    let remote = this.remotes.get(player.id);
    if (!remote) {
      const template = this.templates.get(player.characterId);
      if (!template) return;
      const avatar = new Avatar(template, player.nickname, player.appearance);
      avatar.setShadows(this.deps.settings.quality !== 'low');
      this.built.scene.add(avatar.anchor);
      remote = new RemotePlayer(player.id, avatar);
      this.remotes.set(player.id, remote);
      this.updatePeopleCount(this.remotes.size + 1);
    }
    remote.applyPlayer(player, now);
    remote.avatar.setPresence(player.seatId ? player.mode : 'standing');
    this.setSeatOf(player.id, player.seatId);
  }

  private removeRemote(playerId: string): void {
    const remote = this.remotes.get(playerId);
    if (remote) {
      remote.avatar.dispose();
      this.remotes.delete(playerId);
      this.updatePeopleCount(this.remotes.size + 1);
    }
    this.setSeatOf(playerId, null);
  }

  private syncSelf(player: PlayerPublic): void {
    this.setSeatOf(player.id, player.seatId);
    this.applySelfSeat(player.seatId, player.position, player.yaw);
    this.localAvatar?.setGoal(player.activeGoal ?? this.goalsPanel.activeGoal());
  }

  private onSeatChange(change: SeatChange): void {
    if (!this.built) return;
    this.setSeatOf(change.playerId, change.seatId);
    if (change.playerId === this.selfId) {
      this.applySelfSeat(change.seatId, change.position, change.yaw);
      return;
    }
    const remote = this.remotes.get(change.playerId);
    if (!remote) return;
    if (change.seatId) {
      remote.setSeated(change.position, change.yaw);
      remote.avatar.setPresence('idle');
    } else {
      remote.setStanding(change.position, change.yaw, performance.now());
      remote.avatar.setPresence('standing');
    }
  }

  private applySelfSeat(seatId: string | null, position: Vec3, yaw: number): void {
    const controller = this.controller;
    const avatar = this.localAvatar;
    if (!controller || !avatar) return;

    const wasSeated = controller.seatId !== null;
    controller.seatId = seatId;
    controller.place(position.x, position.z, yaw);
    controller.cancelTarget();
    if (seatId) {
      avatar.placeSeated(position.x, position.y, position.z, yaw);
      avatar.setState('sit');
    } else {
      avatar.placeStanding(position.x, position.z, yaw);
      avatar.setState('idle');
      if (wasSeated && this.deps.settings.autoPauseOnStand) this.pomodoroPanel.pauseIfRunning();
    }
    this.pomodoroPanel.setSeated(seatId !== null);
    this.orderPanel.setSeated(seatId !== null);
    if (seatId) {
      this.enterSeatedView(seatId);
    } else {
      this.exitSeatedView();
    }
    this.refreshPresence();
    this.reportMode();
  }

  private applySelfPosition(position: Vec3, yaw: number): void {
    const controller = this.controller;
    if (!controller || controller.seatId !== null) return;
    controller.place(position.x, position.z, yaw);
    controller.cancelTarget();
    this.localAvatar?.placeStanding(position.x, position.z, yaw);
  }

  private onChatMessage(message: ChatMessage): void {
    this.chat.append(message);
    if (message.kind !== 'user' || !message.authorId) return;
    if (this.deps.mutes.has(message.authorId)) return;
    const quiet = this.deps.settings.quietWhileFocusing && this.timer.isFocusRunning;
    if (!quiet && message.authorId !== this.selfId && this.deps.settings.chatSound) playChime('message');
    if (this.deps.settings.bubbles) {
      const avatar = message.authorId === this.selfId ? this.localAvatar : this.remotes.get(message.authorId)?.avatar;
      avatar?.showBubble(message.text, BUBBLE_MS);
    }
  }

  private onBoard(board: StudyBoard): void {
    this.board.update(board);
    for (const row of board.rows) {
      const remote = this.remotes.get(row.playerId);
      if (!remote) continue;
      remote.avatar.setAway(!row.connected);
      remote.avatar.setPresence(row.connected ? row.status : 'standing');
    }
  }

  private onNotice(notice: { level: 'info' | 'error'; text: string }): void {
    if (notice.text === tr.system.takeover) {
      showToast(tr.room.sessionReplaced, 'error');
      this.deps.onLeave();
      return;
    }
    showToast(notice.text, notice.level === 'error' ? 'error' : 'info');
  }

  private onPomodoroEvent(event: PomodoroEvent): void {
    if (event.type === 'focus-completed') {
      this.flushFocus();
      this.deps.stats.addPomodoro();
      notify(tr.pomodoro.focusDone);
    } else {
      notify(tr.pomodoro.breakDone);
    }
    playChime('alert');
  }

  private syncOrders(orders: OrderPublic[]): void {
    this.orders.clear();
    this.desk?.clearOrders();
    for (const order of orders) this.orders.set(order.id, order);
    for (const order of orders) {
      if (order.state === 'served') this.desk?.setOrder(order);
    }
    this.orderPanel.setOrders(this.selfOrders());
  }

  private selfOrders(): OrderPublic[] {
    return [...this.orders.values()].filter((order) => order.playerId === this.selfId);
  }

  private onOrder(order: OrderPublic): void {
    this.orders.set(order.id, order);
    const seat = this.env.seats.find((s) => s.id === order.seatId);
    if (order.state === 'served') {
      this.desk?.setOrder(order);
      if (seat) this.waiter?.arriveServed(order, seat);
    } else if (order.state === 'delivering' && seat) {
      this.waiter?.startDelivery(order, seat);
    }
    this.orderPanel.setOrders(this.selfOrders());
  }

  private onOrderRemoved(orderId: string): void {
    this.orders.delete(orderId);
    this.desk?.removeOrder(orderId);
    this.waiter?.cancelDelivery(orderId);
    this.orderPanel.setOrders(this.selfOrders());
  }

  private submitOrder(itemId: MenuItemId): void {
    const socket = this.socket;
    if (!socket?.connected) {
      showToast(tr.order.failed, 'error');
      return;
    }
    socket.emit('sipariş:ver', { itemId }, (res: ActionResult) => {
      if (res.ok) return;
      if (res.error === 'order-limit') showToast(tr.order.limit, 'error');
      else if (res.error === 'rate-limited') showToast(tr.order.cooldown, 'error');
      else showToast(tr.errors[res.error], 'error');
    });
  }

  private sendChat(text: string): Promise<string | null> {
    const socket = this.socket;
    if (!socket?.connected) return Promise.resolve(tr.chat.sendFailed);
    return new Promise<string | null>((resolve) => {
      socket.emit('sohbet:mesaj-gönder', { text }, (res: ActionResult) => {
        resolve(res.ok ? null : tr.errors[res.error]);
      });
    });
  }

  private reportMessage(messageId: string): void {
    this.socket?.emit('sohbet:şikayet', { messageId }, (res: ActionResult) => {
      if (res.ok) showToast(tr.chat.reported, 'info');
      else showToast(tr.errors[res.error], 'error');
    });
  }

  private sendGoal(goal: string | null): void {
    this.localAvatar?.setGoal(goal);
    if (!this.socket?.connected) return;
    this.socket.emit('oyuncu:hedef-güncelle', { goal }, (res: ActionResult) => {
      if (!res.ok) showToast(tr.errors[res.error], 'error');
    });
  }

  private onGoalChange(playerId: string, goal: string | null): void {
    if (playerId === this.selfId) {
      this.localAvatar?.setGoal(goal);
      return;
    }
    this.remotes.get(playerId)?.avatar.setGoal(goal);
  }

  private frame = (now: number): void => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.1, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;
    if (this.built) {
      this.update(dt, now);
      this.renderer.render(this.built.scene, this.rig.camera);
      this.cssRenderer.render(this.built.scene, this.rig.camera);
    }
    this.keyboard.endFrame();
  };

  private update(dt: number, now: number): void {
    const controller = this.controller;
    const avatar = this.localAvatar;
    if (!controller || !avatar) return;

    if (this.keyboard.wasPressed('KeyE')) this.toggleSeat();
    if (this.keyboard.wasPressed('KeyV')) this.toggleView();
    if (this.keyboard.wasPressed('KeyM')) this.toggleTab('order');
    if (this.keyboard.wasPressed('KeyG')) this.toggleTab('goals');
    if (this.keyboard.wasPressed('Tab') || this.keyboard.wasPressed('Enter')) {
      this.setTab('chat');
      this.chat.focusInput();
    }

    controller.update(dt, this.keyboard.axis(), this.rig.yaw);
    if (controller.seatId === null) {
      avatar.placeStanding(controller.x, controller.z, controller.yaw);
      avatar.setState(controller.moving ? 'walk' : 'idle');
    }
    if (controller.moving) this.sendMove(now, false);
    else if (this.wasMoving) this.sendMove(now, true);
    this.wasMoving = controller.moving;

    for (const remote of this.remotes.values()) {
      remote.update(dt, now);
      const pos = remote.avatar.position;
      const distance = Math.hypot(pos.x - controller.x, pos.z - controller.z);
      remote.avatar.setLabelOpacity(Math.min(1, Math.max(0.35, 1.2 - distance / 8)));
    }

    avatar.update(dt);
    this.desk?.update(dt);
    this.waiter?.update(dt);
    if (this.seatedView) {
      this.seatedFocus.set(avatar.position.x, avatar.position.y + 0.1, avatar.position.z);
      this.rig.update(dt, this.seatedFocus, false);
    } else {
      this.rig.update(dt, avatar.position, !this.deps.settings.reducedMotion);
    }
    this.pomodoroPanel.tick();
    this.accumulateFocus(dt, now);
    this.reportMode();
    this.updatePrompt(controller);
  }

  private bindPointer(): void {
    let press: { id: number; x: number; y: number; moved: boolean } | null = null;

    this.canvas.addEventListener('pointerdown', (event) => {
      if (this.isPointerLocked()) {
        if (event.button === 2) document.exitPointerLock();
        return;
      }
      press = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
      this.canvas.setPointerCapture(event.pointerId);
      if (!this.touchDevice) this.canvas.requestPointerLock()?.catch(() => undefined);
    });
    this.canvas.addEventListener('pointermove', (event) => {
      if (this.isPointerLocked()) {
        this.rig.orbit(event.movementX, event.movementY);
        return;
      }
      if (!press || press.id !== event.pointerId) return;
      if (!press.moved && Math.hypot(event.clientX - press.x, event.clientY - press.y) > DRAG_THRESHOLD_PX) {
        press.moved = true;
      }
      if (press.moved && this.touchDevice) this.rig.orbit(event.movementX, event.movementY);
    });
    const release = (event: PointerEvent): void => {
      if (!press || press.id !== event.pointerId) return;
      const isClick = !press.moved && event.type === 'pointerup';
      press = null;
      if (isClick) this.handleClick(event);
    };
    this.canvas.addEventListener('pointerup', release);
    this.canvas.addEventListener('pointercancel', release);
    this.canvas.addEventListener(
      'wheel',
      (event) => {
        event.preventDefault();
        this.rig.zoom(event.deltaY);
      },
      { passive: false },
    );
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  private isPointerLocked(): boolean {
    return document.pointerLockElement === this.canvas;
  }

  private handleClick(event: PointerEvent): void {
    const controller = this.controller;
    const built = this.built;
    if (!controller || !built || controller.seatId !== null) return;

    const rect = this.canvas.getBoundingClientRect();
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.rig.camera);

    const [seatHit] = this.raycaster.intersectObjects(built.seats.hitTargets, false);
    if (seatHit) {
      const seatId = built.seats.seatIdOf(seatHit.object);
      const seat = this.env.seats.find((s) => s.id === seatId);
      if (seat) {
        if (this.isSeatFree(seat.id)) this.requestSit(seat);
        else showToast(tr.room.seatTaken, 'error');
        return;
      }
    }

    const target = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.groundPlane, target)) {
      controller.setTarget({ x: target.x, z: target.z, arriveRadius: ARRIVE_RADIUS });
    }
  }

  private toggleSeat(): void {
    if (this.controller?.seatId) {
      this.requestStand();
      return;
    }
    const seat = this.nearestFreeSeat(WORLD.sitReach);
    if (seat) this.requestSit(seat);
  }

  private toggleView(): void {
    this.setFirstPerson(!this.firstPerson);
  }

  private setFirstPerson(on: boolean): void {
    this.firstPerson = on;
    this.rig.setFirstPerson(on);
    if (this.localAvatar) this.localAvatar.anchor.visible = !on;
    this.viewLabel.textContent = on ? '3. Şahıs' : '1. Şahıs';
    this.viewButton.title = on ? tr.room.thirdPerson : tr.room.firstPerson;
  }

  private enterSeatedView(seatId: string): void {
    const seat = this.env.seats.find((s) => s.id === seatId);
    if (!seat) return;
    if (!this.seatedView) this.viewBeforeSeat = this.firstPerson;
    this.seatedView = true;
    this.setFirstPerson(true);
    this.rig.yaw = degToRad(seat.yön) + Math.PI;
    this.rig.lookPitch = -0.25;
  }

  private exitSeatedView(): void {
    if (!this.seatedView) return;
    this.seatedView = false;
    this.setFirstPerson(this.viewBeforeSeat);
    if (this.activeTab === 'order') this.setTab(null);
  }

  private toggleTab(tab: DrawerTab): void {
    this.setTab(this.activeTab === tab ? null : tab);
  }

  private setTab(tab: DrawerTab | null): void {
    this.activeTab = tab;
    this.drawerBody.hidden = tab === null;
    this.drawerTitle.textContent = tab ? TAB_TITLES[tab] : '';

    this.pomodoroPanel.element.hidden = tab !== 'timer';
    this.goalsPanel.element.hidden = tab !== 'goals';
    this.orderPanel.element.hidden = tab !== 'order';
    this.chat.element.hidden = tab !== 'chat';

    for (const [key, btn] of Object.entries(this.tabButtons) as [DrawerTab, HTMLButtonElement][]) {
      btn.setAttribute('aria-pressed', String(key === tab));
    }
    this.chat.setOpen(tab === 'chat');

    if (tab !== null && this.isPointerLocked()) document.exitPointerLock();
    if (tab === 'chat') this.chat.focusInput();
    else if (tab === 'goals') this.goalsPanel.focusInput();
  }

  private updatePeopleCount(count: number): void {
    this.peopleLabel.textContent = tr.room.peopleCount(count, this.env.capacity);
  }

  private nearestFreeSeat(radius: number): SeatDef | null {
    const controller = this.controller;
    if (!controller) return null;
    let best: SeatDef | null = null;
    let bestDistance = radius;
    for (const seat of this.env.seats) {
      if (!this.isSeatFree(seat.id)) continue;
      const d = distance2D(controller, seat.pozisyon);
      if (d <= bestDistance) {
        best = seat;
        bestDistance = d;
      }
    }
    return best;
  }

  private requestSit(seat: SeatDef): void {
    const controller = this.controller;
    if (!controller) return;
    if (distance2D(controller, seat.pozisyon) <= WORLD.sitReach) {
      this.emitSit(seat.id);
      return;
    }
    const spot = findStandSpot(this.walkMap, seat.pozisyon, seat.yön);
    if (!spot) {
      showToast(tr.room.seatFailed, 'error');
      return;
    }
    controller.setTarget({
      x: spot.x,
      z: spot.z,
      arriveRadius: ARRIVE_RADIUS,
      onArrive: () => this.emitSit(seat.id),
    });
  }

  private emitSit(seatId: string): void {
    this.socket?.emit('koltuk:oturmayı-dene', { seatId }, (res: ActionResult) => {
      if (res.ok) return;
      showToast(res.error === 'seat-taken' ? tr.room.seatTaken : tr.errors[res.error], 'error');
    });
  }

  private requestStand(): void {
    this.socket?.emit('koltuk:kalk', (res: ActionResult) => {
      if (!res.ok) showToast(tr.room.standFailed, 'error');
    });
  }

  private sendMove(now: number, force: boolean): void {
    const controller = this.controller;
    if (!controller || !this.socket) return;
    if (!force && now - this.lastMoveSentAt < 1000 / WORLD.moveSendHz) return;
    this.lastMoveSentAt = now;
    this.socket.volatile.emit('oyuncu:hareket', {
      x: controller.x,
      y: 0,
      z: controller.z,
      yaw: controller.yaw,
      moving: controller.moving,
    });
  }

  private setSeatOf(playerId: string, seatId: string | null): void {
    const previous = this.seatOf.get(playerId);
    if (previous === seatId) return;
    if (previous) {
      this.built?.seats.setOccupied(previous, false);
      this.desk?.removeSeat(previous);
    }
    if (seatId) {
      this.seatOf.set(playerId, seatId);
      this.built?.seats.setOccupied(seatId, true);
      this.desk?.addSeat(seatId);
    } else {
      this.seatOf.delete(playerId);
    }
  }

  private isSeatFree(seatId: string): boolean {
    for (const owned of this.seatOf.values()) {
      if (owned === seatId) return false;
    }
    return true;
  }

  private currentMode(): StudyMode {
    if (!this.controller?.seatId || this.timer.status !== 'running') return 'idle';
    return this.timer.phase === 'focus' ? 'focus' : 'break';
  }

  private refreshPresence(): void {
    const seated = Boolean(this.controller?.seatId);
    this.localAvatar?.setPresence(seated ? this.currentMode() : 'standing');
  }

  private reportMode(): void {
    const mode = this.currentMode();
    const now = performance.now();
    if (mode !== this.modeSent) this.refreshPresence();
    if (mode === this.modeSent && now - this.modeSentAt < MODE_HEARTBEAT_MS) return;
    this.modeSent = mode;
    this.modeSentAt = now;
    this.socket?.volatile.emit('oyuncu:çalışma-durumu', { mode });
  }

  private accumulateFocus(dt: number, now: number): void {
    if (this.controller?.seatId && this.timer.isFocusRunning) this.focusAccumMs += dt * 1000;
    if (now - this.lastFocusFlushAt > FOCUS_FLUSH_MS) this.flushFocus(now);
  }

  private flushFocus(now: number = performance.now()): void {
    this.lastFocusFlushAt = now;
    if (this.focusAccumMs <= 0) return;
    this.deps.stats.addFocus(this.focusAccumMs);
    this.focusAccumMs = 0;
  }

  private updatePrompt(controller: LocalController): void {
    let text: string;
    if (controller.seatId) text = tr.room.stand;
    else if (this.nearestFreeSeat(WORLD.sitReach)) text = tr.room.sit;
    else text = this.touchDevice ? tr.room.touchHint : tr.room.walkHint;
    if (text === this.promptText) return;
    this.promptText = text;
    this.prompt.textContent = text;
  }

  private setOverlay(text: string | null): void {
    this.overlay.style.display = text === null ? 'none' : '';
    if (text !== null) this.overlayText.textContent = text;
  }

  private resize(): void {
    const width = this.element.clientWidth;
    const height = this.element.clientHeight;
    if (width === 0 || height === 0) return;
    this.renderer.setPixelRatio(pixelRatioFor(this.deps.settings.quality));
    this.renderer.setSize(width, height, false);
    this.cssRenderer.setSize(width, height);
    this.rig.setAspect(width / height);
  }
}
