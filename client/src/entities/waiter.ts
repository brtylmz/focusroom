import * as THREE from 'three';
import {
  SERVICE,
  buildWalkMap,
  distance2D,
  isWalkable,
  tr,
  waiterHome,
  waiterServeSpot,
  type EnvironmentDef,
  type MenuItemId,
  type OrderPublic,
  type SeatDef,
  type WalkMap,
} from '@focusroom/shared';
import { Avatar } from './avatar.js';
import type { CharacterTemplate } from './characterTemplate.js';
import { buildOrderItem } from './deskProps.js';

export interface WaiterPose {
  x: number;
  z: number;
  yaw: number;
}

export interface Point2DLike {
  x: number;
  z: number;
}

export type WaiterPhase = 'home' | 'toTable' | 'serving' | 'returning';

const GRID_CELL = 0.28;
const WAITER_RADIUS = 0.2;
const SERVE_PAUSE_MS = 480;
const TRAY_BASE_Y = 0.44;
const TRAY_BASE_Z = 0.19;

/** Yaw that makes an avatar facing +Z at yaw 0 look from `from` toward `to`. */
export function yawToward(from: Point2DLike, to: Point2DLike): number {
  return Math.atan2(to.x - from.x, to.z - from.z);
}

/** Walk duration for a leg, capped by the server-provided one-way travel time. */
export function legDurationMs(from: Point2DLike, to: Point2DLike, travelMs: number): number {
  const walkMs = (distance2D(from, to) / SERVICE.waiterSpeed) * 1000;
  return Math.max(1, Math.min(travelMs, walkMs));
}

/** Linear interpolation of a walk leg; `t` is clamped to 0..1. */
export function stepToward(from: Point2DLike, to: Point2DLike, t: number): WaiterPose {
  const k = Math.min(1, Math.max(0, t));
  return {
    x: from.x + (to.x - from.x) * k,
    z: from.z + (to.z - from.z) * k,
    yaw: yawToward(from, to),
  };
}

/** Finds a nearby walkable point if `target` is inside a desk or chair. */
function nearestWalkable(map: WalkMap, target: Point2DLike): Point2DLike {
  if (isWalkable(map, target.x, target.z, WAITER_RADIUS)) return target;
  for (let r = 0.25; r <= 1.25; r += 0.25) {
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * Math.PI * 2;
      const cx = target.x + Math.cos(ang) * r;
      const cz = target.z + Math.sin(ang) * r;
      if (isWalkable(map, cx, cz, WAITER_RADIUS)) return { x: cx, z: cz };
    }
  }
  return target;
}

/** Lightweight 2D grid A* pathfinder so the waiter walks down aisles instead of through desks. */
function findPath(map: WalkMap, start: Point2DLike, goal: Point2DLike): Point2DLike[] {
  const { minX, maxX, minZ, maxZ } = map.bounds;
  const cols = Math.max(2, Math.ceil((maxX - minX) / GRID_CELL));
  const rows = Math.max(2, Math.ceil((maxZ - minZ) / GRID_CELL));

  const toCol = (x: number) => Math.max(0, Math.min(cols - 1, Math.floor((x - minX) / GRID_CELL)));
  const toRow = (z: number) => Math.max(0, Math.min(rows - 1, Math.floor((z - minZ) / GRID_CELL)));
  const toWorld = (c: number, r: number): Point2DLike => ({
    x: minX + (c + 0.5) * GRID_CELL,
    z: minZ + (r + 0.5) * GRID_CELL,
  });

  const sc = toCol(start.x);
  const sr = toRow(start.z);
  const gc = toCol(goal.x);
  const gr = toRow(goal.z);
  if (sc === gc && sr === gr) return [start, goal];

  const total = cols * rows;
  const walkable = new Uint8Array(total);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const p = toWorld(c, r);
      walkable[r * cols + c] = isWalkable(map, p.x, p.z, WAITER_RADIUS) ? 1 : 0;
    }
  }
  walkable[sr * cols + sc] = 1;
  walkable[gr * cols + gc] = 1;

  const gScore = new Float32Array(total).fill(Infinity);
  const fScore = new Float32Array(total).fill(Infinity);
  const cameFrom = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const open: number[] = [];

  const startIdx = sr * cols + sc;
  const goalIdx = gr * cols + gc;
  gScore[startIdx] = 0;
  fScore[startIdx] = Math.hypot(gc - sc, gr - sr);
  open.push(startIdx);

  const dirs: [number, number, number][] = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, Math.SQRT2],
    [1, -1, Math.SQRT2],
    [-1, 1, Math.SQRT2],
    [-1, -1, Math.SQRT2],
  ];

  let found = false;
  while (open.length > 0) {
    let bestPos = 0;
    let bestF = fScore[open[0]!]!;
    for (let i = 1; i < open.length; i++) {
      const f = fScore[open[i]!]!;
      if (f < bestF) {
        bestF = f;
        bestPos = i;
      }
    }
    const current = open.splice(bestPos, 1)[0]!;
    if (current === goalIdx) {
      found = true;
      break;
    }
    if (closed[current]) continue;
    closed[current] = 1;

    const cc = current % cols;
    const cr = (current - cc) / cols;
    const curG = gScore[current]!;

    for (const [dc, dr, cost] of dirs) {
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      const nIdx = nr * cols + nc;
      if (closed[nIdx] || !walkable[nIdx]) continue;
      // Avoid diagonal corner-cutting across obstacles
      if (dc !== 0 && dr !== 0) {
        if (!walkable[cr * cols + nc] || !walkable[nr * cols + cc]) continue;
      }
      const nextG = curG + cost;
      if (nextG < gScore[nIdx]!) {
        cameFrom[nIdx] = current;
        gScore[nIdx] = nextG;
        fScore[nIdx] = nextG + Math.hypot(gc - nc, gr - nr);
        open.push(nIdx);
      }
    }
  }

  if (!found) return [start, goal];

  const raw: Point2DLike[] = [goal];
  let cur = cameFrom[goalIdx]!;
  while (cur !== -1 && cur !== startIdx) {
    const c = cur % cols;
    const r = (cur - c) / cols;
    raw.push(toWorld(c, r));
    cur = cameFrom[cur]!;
  }
  raw.push(start);
  raw.reverse();

  // Remove redundant collinear intermediate points
  const pruned: Point2DLike[] = [raw[0]!];
  for (let i = 1; i < raw.length - 1; i++) {
    const prev = pruned[pruned.length - 1]!;
    const curr = raw[i]!;
    const next = raw[i + 1]!;
    const dx1 = curr.x - prev.x;
    const dz1 = curr.z - prev.z;
    const dx2 = next.x - curr.x;
    const dz2 = next.z - curr.z;
    if (Math.abs(dx1 * dz2 - dz1 * dx2) > 1e-3) pruned.push(curr);
  }
  pruned.push(raw[raw.length - 1]!);
  return pruned;
}

function pathLength(points: Point2DLike[]): number {
  let sum = 0;
  for (let i = 1; i < points.length; i++) sum += distance2D(points[i - 1]!, points[i]!);
  return sum;
}

function samplePath(points: Point2DLike[], segLengths: number[], totalLen: number, t: number): WaiterPose {
  const k = Math.min(1, Math.max(0, t));
  if (points.length < 2 || totalLen <= 1e-4) {
    const p = points[points.length - 1] ?? { x: 0, z: 0 };
    return { x: p.x, z: p.z, yaw: 0 };
  }
  let targetDist = k * totalLen;
  for (let i = 0; i < segLengths.length; i++) {
    const len = segLengths[i]!;
    const a = points[i]!;
    const b = points[i + 1]!;
    if (targetDist <= len || i === segLengths.length - 1) {
      const localT = len > 1e-5 ? targetDist / len : 1;
      return stepToward(a, b, localT);
    }
    targetDist -= len;
  }
  const last = points[points.length - 1]!;
  return { x: last.x, z: last.z, yaw: 0 };
}

/** Client-side waiter NPC: walks along aisles avoiding desks, serves with a tray, and returns. */
export class Waiter {
  readonly avatar: Avatar;
  private readonly walkMap: WalkMap;
  private readonly home: Point2DLike;
  private readonly homeYaw: number;
  private phase: WaiterPhase = 'home';
  private path: Point2DLike[] = [];
  private segLengths: number[] = [];
  private totalLen = 0;
  private elapsed = 0;
  private duration = 1;
  private servePauseLeft = 0;
  private pendingReturnMs = 0;
  private walkClock = 0;
  private orderId: string | null = null;
  private seatPos: Point2DLike | null = null;
  private tray: THREE.Group | null = null;

  constructor(template: CharacterTemplate, env: EnvironmentDef, walkMap?: WalkMap) {
    this.avatar = new Avatar(template, tr.order.waiterName);
    this.walkMap = walkMap ?? buildWalkMap(env);
    this.home = waiterHome(env.service);
    this.homeYaw = yawToward(this.home, env.service.kitchen);
    this.avatar.placeStanding(this.home.x, this.home.z, this.homeYaw);
    this.avatar.setState('idle');
  }

  get activeOrderId(): string | null {
    return this.orderId;
  }

  startDelivery(order: OrderPublic, seat: SeatDef): void {
    const rawSpot = waiterServeSpot(seat);
    const spot = nearestWalkable(this.walkMap, rawSpot);
    this.orderId = order.id;
    this.seatPos = { x: seat.pozisyon.x, z: seat.pozisyon.z };
    this.servePauseLeft = 0;
    this.beginPath(spot, order.travelMs, 'toTable');
    this.showTray(order.itemId);
  }

  arriveServed(order: OrderPublic, seat: SeatDef): void {
    const rawSpot = waiterServeSpot(seat);
    const spot = nearestWalkable(this.walkMap, rawSpot);
    this.orderId = order.id;
    this.seatPos = { x: seat.pozisyon.x, z: seat.pozisyon.z };
    const here = { x: this.avatar.position.x, z: this.avatar.position.z };
    // Only snap if far away (e.g. reconnected mid-delivery); otherwise settle smoothly right where we are.
    const pos = distance2D(here, spot) > 1.2 ? spot : here;
    this.avatar.placeStanding(pos.x, pos.z, yawToward(pos, this.seatPos));
    this.avatar.setState('idle');
    this.hideTray();
    this.phase = 'serving';
    this.servePauseLeft = SERVE_PAUSE_MS;
    this.pendingReturnMs = order.travelMs;
  }

  cancelDelivery(orderId: string): void {
    if (this.orderId !== orderId) return;
    this.orderId = null;
    this.servePauseLeft = 0;
    this.hideTray();
    if (this.phase === 'toTable' || this.phase === 'serving') {
      this.startReturn(SERVICE.prepareMs);
    }
  }

  update(dt: number): void {
    if (this.phase === 'serving' && this.servePauseLeft > 0) {
      this.servePauseLeft -= dt * 1000;
      if (this.servePauseLeft <= 0) {
        this.servePauseLeft = 0;
        this.startReturn(this.pendingReturnMs || SERVICE.prepareMs);
      }
    } else if (this.phase === 'toTable' || this.phase === 'returning') {
      this.elapsed += dt * 1000;
      this.walkClock += dt;
      const t = Math.min(1, this.elapsed / this.duration);
      const pose = samplePath(this.path, this.segLengths, this.totalLen, t);
      this.avatar.placeStanding(pose.x, pose.z, pose.yaw);
      if (this.tray) {
        this.tray.position.y = TRAY_BASE_Y + Math.sin(this.walkClock * 11) * 0.008;
        this.tray.rotation.z = Math.sin(this.walkClock * 5.5) * 0.025;
      }
      if (t >= 1) {
        if (this.phase === 'toTable') {
          this.phase = 'serving';
          this.avatar.setState('idle');
          if (this.tray) {
            this.tray.position.y = TRAY_BASE_Y;
            this.tray.rotation.z = 0;
          }
          if (this.seatPos) {
            const here = { x: this.avatar.position.x, z: this.avatar.position.z };
            this.avatar.placeStanding(here.x, here.z, yawToward(here, this.seatPos));
          }
        } else {
          this.phase = 'home';
          this.avatar.placeStanding(this.home.x, this.home.z, this.homeYaw);
          this.avatar.setState('idle');
        }
      }
    }
    this.avatar.update(dt);
  }

  dispose(): void {
    this.hideTray();
    this.avatar.dispose();
  }

  private beginPath(dest: Point2DLike, travelMs: number, phase: 'toTable' | 'returning'): void {
    const start = { x: this.avatar.position.x, z: this.avatar.position.z };
    this.path = findPath(this.walkMap, start, dest);
    this.segLengths = [];
    for (let i = 1; i < this.path.length; i++) {
      this.segLengths.push(distance2D(this.path[i - 1]!, this.path[i]!));
    }
    this.totalLen = pathLength(this.path);
    const walkMs = (this.totalLen / SERVICE.waiterSpeed) * 1000;
    this.duration = Math.max(1, Math.min(travelMs, walkMs));
    this.elapsed = 0;
    this.phase = phase;
    this.avatar.setState('walk');
  }

  private startReturn(travelMs: number): void {
    this.beginPath(this.home, travelMs, 'returning');
  }

  private showTray(itemId: MenuItemId): void {
    this.hideTray();
    const tray = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: '#5c3e28', roughness: 0.55 });
    const brass = new THREE.MeshStandardMaterial({ color: '#c8a25a', roughness: 0.3, metalness: 0.8 });

    // Walnut serving tray base
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.095, 0.008, 24), wood);
    disc.position.y = 0.004;
    tray.add(disc);

    // Raised brass rim
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.005, 8, 24), brass);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.009;
    tray.add(rim);

    // Order item seated squarely on top of the tray
    const item = buildOrderItem(itemId);
    item.position.y = 0.008;
    tray.add(item);

    tray.position.set(0, TRAY_BASE_Y, TRAY_BASE_Z);
    this.avatar.anchor.add(tray);
    this.avatar.setCarrying(true);
    this.tray = tray;
  }

  private hideTray(): void {
    this.avatar.setCarrying(false);
    const tray = this.tray;
    if (!tray) return;
    tray.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      const materials = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of materials) m.dispose();
    });
    tray.removeFromParent();
    this.tray = null;
  }
}
