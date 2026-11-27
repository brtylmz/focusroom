import {
  CHARACTERS,
  ENVIRONMENTS,
  sanitizeNickname,
  tr,
  type CharacterAppearance,
  type CharacterId,
  type EnvironmentId,
  type EnvironmentSummary,
} from '@focusroom/shared';
import {
  ACCESSORY_OPTIONS,
  HAIR_COLOR_PALETTE,
  HAIR_STYLE_OPTIONS,
  OUTFIT_OPTIONS,
  PANTS_COLOR_PALETTE,
  SHOE_COLOR_PALETTE,
  SKIN_PALETTE,
  TOP_COLOR_PALETTE,
  defaultAppearance,
  randomAppearance,
} from '../entities/characterRig.js';
import { fetchEnvironments } from '../network/api.js';
import { CharacterPreview } from '../ui/characterPreview.js';
import { el } from '../ui/dom.js';
import { openSettingsPanel } from '../ui/settingsPanel.js';
import { openStatsPanel } from '../ui/statsPanel.js';
import { ensureRoomThumbnails, roomThumbnailFor } from '../ui/roomThumbnails.js';
import { showToast } from '../ui/toast.js';
import { RoomScreen } from './RoomScreen.js';
import { browserStatsStore, type StatsStore } from './stats.js';
import {
  clearProfile,
  loadMutes,
  loadProfile,
  loadSettings,
  saveProfile,
  saveSettings,
  type Profile,
  type Settings,
} from './storage.js';

const LOBBY_POLL_MS = 10_000;

interface Screen {
  readonly element: HTMLElement;
  dispose(): void;
}

/** Top-level router: login/character creator, lobby, and room. Only one screen is mounted at a time. */
export class App {
  private settings: Settings = loadSettings();
  private profile: Profile | null = loadProfile();
  private readonly stats: StatsStore = browserStatsStore();
  private readonly mutes: Set<string> = loadMutes();
  private screen: Screen | null = null;
  private room: RoomScreen | null = null;

  constructor(private readonly root: HTMLElement) {}

  start(): void {
    this.applyBodyClasses();
    if (this.profile) this.showLobby();
    else this.showLogin();
  }

  private show(screen: Screen): void {
    this.screen?.dispose();
    this.screen = screen;
    this.room = screen instanceof RoomScreen ? screen : null;
    this.root.replaceChildren(screen.element);
  }

  private showLogin(): void {
    const selectedId: CharacterId = this.profile?.characterId ?? CHARACTERS[0]?.id ?? 'character-a';
    let appearance: CharacterAppearance = this.profile?.appearance ? { ...this.profile.appearance } : defaultAppearance();
    let preview: CharacterPreview | null = null;

    const nickname = el('input', {
      attrs: { maxlength: '16', autocomplete: 'off', placeholder: 'Takma adın...', value: this.profile?.nickname ?? '' },
    });
    const errorText = el('p', { class: 'error-text', attrs: { role: 'alert' } });
    errorText.hidden = true;
    const canvas = el('canvas', { class: 'preview-canvas', attrs: { 'aria-label': tr.login.character } });

    const syncControls: (() => void)[] = [];

    const refreshPreview = (): void => {
      for (const fn of syncControls) fn();
      if (preview) preview.show(selectedId, appearance).catch(() => showToast(tr.errors['server-error'], 'error'));
    };

    const randomize = (btn?: HTMLElement): void => {
      appearance = randomAppearance();
      if (btn) {
        btn.classList.remove('dice-spin');
        void btn.offsetWidth;
        btn.classList.add('dice-spin');
      }
      refreshPreview();
    };

    const makeSwatchRow = (
      title: string,
      colors: readonly string[],
      get: () => string,
      set: (value: string) => void,
    ): HTMLElement => {
      const buttons = colors.map((color) => {
        const btn = el('button', {
          class: 'swatch-btn',
          attrs: { type: 'button', 'aria-label': `${title}: ${color}`, 'aria-pressed': 'false' },
          on: {
            click: () => {
              set(color);
              refreshPreview();
            },
          },
        });
        btn.style.background = color;
        return { color, btn };
      });
      syncControls.push(() => {
        const cur = get();
        for (const b of buttons) b.btn.setAttribute('aria-pressed', String(b.color === cur));
      });
      return el('div', { class: 'customizer-group' }, [
        el('span', { class: 'customizer-label', text: title }),
        el(
          'div',
          { class: 'swatch-row' },
          buttons.map((b) => b.btn),
        ),
      ]);
    };

    const makeChipRow = <T extends string>(
      title: string,
      options: readonly { id: T; label: string }[],
      get: () => T,
      set: (value: T) => void,
    ): HTMLElement => {
      const buttons = options.map((opt) => {
        const btn = el('button', {
          class: 'chip-btn',
          text: opt.label,
          attrs: { type: 'button', 'aria-pressed': 'false' },
          on: {
            click: () => {
              set(opt.id);
              refreshPreview();
            },
          },
        });
        return { id: opt.id, btn };
      });
      syncControls.push(() => {
        const cur = get();
        for (const b of buttons) b.btn.setAttribute('aria-pressed', String(b.id === cur));
      });
      return el('div', { class: 'customizer-group' }, [
        el('span', { class: 'customizer-label', text: title }),
        el(
          'div',
          { class: 'chip-row' },
          buttons.map((b) => b.btn),
        ),
      ]);
    };

    const diceBtn = el('button', {
      class: 'dice-btn',
      text: '🎲 Rastgele',
      attrs: { type: 'button', title: 'Rastgele karakter oluştur' },
      on: { click: (e) => randomize(e.currentTarget as HTMLElement) },
    });

    const previewDice = el('button', {
      class: 'preview-dice-btn',
      text: '🎲',
      attrs: { type: 'button', title: 'Rastgele karakter oluştur', 'aria-label': 'Rastgele karakter oluştur' },
      on: { click: (e) => randomize(e.currentTarget as HTMLElement) },
    });

    const submit = (): void => {
      const result = sanitizeNickname(nickname.value);
      if (!result.ok) {
        errorText.textContent = tr.login.invalidNickname;
        errorText.hidden = false;
        return;
      }
      const next: Profile = { nickname: result.value, characterId: selectedId, appearance };
      this.profile = next;
      saveProfile(next);
      this.showLobby();
    };

    const form = el(
      'form',
      {
        class: 'panel login-form-card',
        on: {
          submit: (event) => {
            event.preventDefault();
            submit();
          },
        },
      },
      [
        el('h2', { text: tr.login.heading }),
        el('label', { class: 'field' }, [tr.login.nickname, nickname]),
        el('p', { class: 'hint', text: tr.login.nicknameHint }),
        errorText,
        el('button', { class: 'primary', text: tr.login.enter, attrs: { type: 'submit' } }),
      ],
    );

    const previewBlock = el('div', { class: 'preview-wrap panel' }, [
      canvas,
      previewDice,
      el('div', { class: 'preview-hint', text: 'Döndürmek için sürükle' }),
    ]);

    const customizer = el('section', { class: 'panel customizer-panel' }, [
      el('div', { class: 'customizer-head' }, [
        el('div', {}, [
          el('h2', { text: 'Karakterini Oluştur' }),
          el('p', { class: 'hint', text: 'Saç, kıyafet ve aksesuarlarını seç ya da zarla rastgele üret.' }),
        ]),
        diceBtn,
      ]),
      el('div', { class: 'customizer-sections' }, [
        makeSwatchRow('Ten Rengi', SKIN_PALETTE, () => appearance.skin, (v) => (appearance.skin = v)),
        makeChipRow('Saç Stili', HAIR_STYLE_OPTIONS, () => appearance.hairStyle, (v) => (appearance.hairStyle = v)),
        makeSwatchRow('Saç Rengi', HAIR_COLOR_PALETTE, () => appearance.hair, (v) => (appearance.hair = v)),
        makeChipRow('Üst Kıyafet', OUTFIT_OPTIONS, () => appearance.outfit, (v) => (appearance.outfit = v)),
        makeSwatchRow('Kıyafet Rengi', TOP_COLOR_PALETTE, () => appearance.top, (v) => {
          appearance.top = v;
          appearance.topAccent = v === '#e6dfd3' ? '#2b323d' : '#f2ece1';
        }),
        makeSwatchRow('Pantolon Rengi', PANTS_COLOR_PALETTE, () => appearance.pants, (v) => (appearance.pants = v)),
        makeSwatchRow('Ayakkabı Rengi', SHOE_COLOR_PALETTE, () => appearance.shoes, (v) => (appearance.shoes = v)),
        makeChipRow('Aksesuar', ACCESSORY_OPTIONS, () => appearance.accessory, (v) => (appearance.accessory = v)),
      ]),
    ]);

    // Drag-to-rotate the live 3D character preview
    let dragging = false;
    let lastX = 0;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging || !preview) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      preview.rotate(dx * 0.012);
    };
    const onUp = () => {
      dragging = false;
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    this.show({
      element: el('div', { class: 'screen' }, [
        el('div', { class: 'screen-head' }, [el('h1', { text: tr.app.title })]),
        el('div', { class: 'login' }, [el('div', { class: 'login-form' }, [previewBlock, form]), customizer]),
      ]),
      dispose: () => preview?.dispose(),
    });

    preview = new CharacterPreview(canvas);
    refreshPreview();
  }

  private showLobby(): void {
    const profile = this.profile;
    if (!profile) {
      this.showLogin();
      return;
    }

    const status = el('p', { class: 'hint', attrs: { role: 'status' } });
    const grid = el('div', { class: 'lobby-grid' });
    const artImages = new Map<EnvironmentId, HTMLImageElement>();

    const applyThumb = (id: EnvironmentId, url: string): void => {
      const img = artImages.get(id);
      if (!img) return;
      img.src = url;
      img.classList.add('loaded');
    };

    const load = (): void => {
      fetchEnvironments()
        .then((list) => {
          artImages.clear();
          grid.replaceChildren(...list.map((summary) => this.environmentCard(summary, artImages)));
          for (const summary of list) {
            const url = roomThumbnailFor(summary.id);
            if (url) applyThumb(summary.id, url);
          }
          status.textContent = '';
        })
        .catch(() => {
          status.textContent = tr.lobby.loadError;
        });
    };
    load();
    void ensureRoomThumbnails((id, url) => applyThumb(id, url));
    const timer = window.setInterval(load, LOBBY_POLL_MS);

    const logout = (): void => {
      clearProfile();
      this.profile = null;
      this.showLogin();
    };

    this.show({
      element: el('div', { class: 'screen' }, [
        el('div', { class: 'screen-head' }, [
          el('div', {}, [el('h1', { text: tr.app.title }), el('p', { class: 'hint', text: profile.nickname })]),
          el('div', { class: 'row-buttons' }, [
            el('button', { text: tr.room.stats, on: { click: () => openStatsPanel(this.stats) } }),
            el('button', { text: tr.room.settings, on: { click: () => this.openSettings() } }),
            el('button', { text: 'Karakteri Düzenle', on: { click: () => this.showLogin() } }),
            el('button', { class: 'danger', text: tr.app.logout, on: { click: logout } }),
          ]),
        ]),
        el('h2', { text: tr.lobby.heading }),
        status,
        grid,
      ]),
      dispose: () => window.clearInterval(timer),
    });
  }

  private environmentCard(
    summary: EnvironmentSummary,
    artImages: Map<EnvironmentId, HTMLImageElement>,
  ): HTMLElement {
    const theme = ENVIRONMENTS.find((env) => env.id === summary.id)?.theme;
    const img = el('img', {
      class: 'env-art-img',
      attrs: { alt: summary.name, decoding: 'async' },
    });
    const cached = roomThumbnailFor(summary.id);
    if (cached) {
      img.src = cached;
      img.classList.add('loaded');
    }
    artImages.set(summary.id, img);
    const art = el('div', { class: 'env-art' }, [img]);
    if (theme) art.style.background = `linear-gradient(180deg, ${theme.sky}, ${theme.ground})`;

    const fill = el('span');
    const ratio = summary.capacity > 0 ? summary.openInstancePlayers / summary.capacity : 0;
    fill.style.width = `${Math.min(100, ratio * 100)}%`;
    const bar = el(
      'div',
      {
        class: 'capacity-bar',
        attrs: {
          role: 'progressbar',
          'aria-valuemin': '0',
          'aria-valuemax': String(summary.capacity),
          'aria-valuenow': String(summary.openInstancePlayers),
        },
      },
      [fill],
    );

    const fullInstance = summary.openInstancePlayers >= summary.capacity;
    return el(
      'button',
      {
        class: 'panel env-card',
        attrs: { type: 'button' },
        on: { click: () => this.enterRoom(summary.id) },
      },
      [
        art,
        el('div', { class: 'env-body' }, [
          el('strong', { text: summary.name }),
          el('p', { class: 'hint', text: summary.description }),
          bar,
          el('div', { class: 'env-meta' }, [
            el('span', { text: tr.lobby.open(summary.openInstancePlayers, summary.capacity) }),
            el('span', { text: tr.lobby.capacity(summary.capacity) }),
          ]),
          el('div', { class: 'env-meta' }, [
            el('span', { text: tr.lobby.total(summary.totalPlayers) }),
            fullInstance ? el('span', { text: tr.lobby.newInstance }) : null,
          ]),
        ]),
      ],
    );
  }

  private enterRoom(environmentId: EnvironmentId): void {
    const profile = this.profile;
    if (!profile) {
      this.showLogin();
      return;
    }
    const room = new RoomScreen({
      environmentId,
      profile,
      settings: this.settings,
      stats: this.stats,
      mutes: this.mutes,
      onLeave: () => this.showLobby(),
      openSettings: () => this.openSettings(),
      openStats: () => openStatsPanel(this.stats),
    });
    this.show(room);
    void room.start();
  }

  private openSettings(): void {
    openSettingsPanel(this.settings, () => this.onSettingsChanged());
  }

  private onSettingsChanged(): void {
    saveSettings(this.settings);
    this.applyBodyClasses();
    this.room?.applySettings();
  }

  private applyBodyClasses(): void {
    const body = document.body;
    body.classList.toggle('theme-dark', this.settings.theme !== 'light');
    body.classList.toggle('theme-light', this.settings.theme === 'light');
    body.classList.toggle('reduced-motion', this.settings.reducedMotion);
  }
}
