import * as THREE from 'three';
import { degToRad, type EnvironmentDef, type MenuItemId, type OrderPublic, type SeatDef } from '@focusroom/shared';
import { laptopScreenTexture } from '../scenes/materials.js';

export const DEFAULT_SURFACE_Y = 0.39;
export const LAPTOP_FORWARD = 0.38;
export const ORDER_FORWARD = 0.38;
export const ORDER_RIGHT = 0.28;
export const ORDER_SPACING = 0.12;
const LAPTOP_FORWARD_TRIES = [0.38, 0.32, 0.26, 0.2, 0.14];
const MIN_SURFACE_Y = 0.22;
const MAX_SURFACE_Y = 0.58;
const RAY_START_Y = 0.72;
const RAY_FAR = 0.85;
const PLACE_ANIM_S = 0.22;

export interface Placement {
  x: number;
  z: number;
  yaw: number;
}

interface PlacedItem {
  holder: THREE.Group;
  seatId: string;
  slot: number;
  targetY: number;
  anim: number;
}

/** Laptop spot on the table in front of a seat, in world units. */
export function laptopPlacement(seat: SeatDef): Placement {
  const r = degToRad(seat.yön);
  return {
    x: seat.pozisyon.x + Math.sin(r) * LAPTOP_FORWARD,
    z: seat.pozisyon.z + Math.cos(r) * LAPTOP_FORWARD,
    yaw: r,
  };
}

/** Order prop spot: forward of the seat, offset to the sitter's right and spaced per index. */
export function orderItemPlacement(seat: SeatDef, index: number): Placement {
  const r = degToRad(seat.yön);
  const right = ORDER_RIGHT + index * ORDER_SPACING;
  return {
    x: seat.pozisyon.x + Math.sin(r) * ORDER_FORWARD + Math.cos(r) * right,
    z: seat.pozisyon.z + Math.cos(r) * ORDER_FORWARD - Math.sin(r) * right,
    yaw: r,
  };
}

function offsetPlacement(seat: SeatDef, forward: number, right: number): Placement {
  const r = degToRad(seat.yön);
  return {
    x: seat.pozisyon.x + Math.sin(r) * forward + Math.cos(r) * right,
    z: seat.pozisyon.z + Math.cos(r) * forward - Math.sin(r) * right,
    yaw: r,
  };
}

function shellMaterial(color: string, roughness = 0.65, metalness = 0): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function shadowed(group: THREE.Group): THREE.Group {
  group.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  return group;
}

function disposeGroup(group: THREE.Object3D): void {
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    const materials = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of materials) m.dispose();
  });
  group.removeFromParent();
}

/** Modern slim unibody laptop: hinge on the far edge (+Z) with screen facing the sitter (-Z). */
export function buildLaptop(): THREE.Group {
  const group = new THREE.Group();
  const aluminum = shellMaterial('#cfd5de', 0.32, 0.65);
  const darkKeys = shellMaterial('#23272e', 0.65, 0.15);
  const trackpadMat = shellMaterial('#b8c0cc', 0.35, 0.55);
  const bezelMat = shellMaterial('#14171c', 0.4, 0.2);

  let screenMat: THREE.MeshStandardMaterial;
  if (typeof document !== 'undefined') {
    const tex = laptopScreenTexture();
    screenMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color('#8bb8f0'),
      emissiveIntensity: 0.72,
      roughness: 0.25,
    });
  } else {
    screenMat = new THREE.MeshStandardMaterial({
      color: '#16202c',
      emissive: '#3f7fbf',
      emissiveIntensity: 0.55,
      roughness: 0.4,
    });
  }

  // Base chassis
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.008, 0.125), aluminum);
  base.position.set(0, 0.004, 0);
  group.add(base);

  // Recessed dark keyboard & trackpad (closer to sitter = -Z)
  const keys = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.002, 0.056), darkKeys);
  keys.position.set(0, 0.0085, 0.012);
  const trackpad = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.0015, 0.032), trackpadMat);
  trackpad.position.set(0, 0.0083, -0.038);
  group.add(keys, trackpad);

  // Screen lid hinged at far edge (+Z), tilted gently back (+X rotation leans top toward +Z)
  const lid = new THREE.Group();
  lid.position.set(0, 0.008, 0.058);
  lid.rotation.x = degToRad(16);

  const backShell = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.115, 0.005), aluminum);
  backShell.position.set(0, 0.0575, 0);
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.172, 0.108, 0.002), bezelMat);
  bezel.position.set(0, 0.0575, -0.0028);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.096), screenMat);
  glass.position.set(0, 0.058, -0.0042);
  glass.rotation.y = Math.PI; // Face toward -Z (the sitter)
  lid.add(backShell, bezel, glass);
  group.add(lid);

  return shadowed(group);
}

/** Detailed procedural prop for a menu item with ceramic saucers/plates, scaled for the scene. */
export function buildOrderItem(itemId: MenuItemId): THREE.Group {
  const group = new THREE.Group();
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };

  const porcelain = shellMaterial('#f5f1e8', 0.32, 0.04);

  switch (itemId) {
    case 'coffee': {
      const crema = shellMaterial('#5a3924', 0.35);
      const foam = shellMaterial('#e8d9c5', 0.5);
      // Ceramic saucer
      add(new THREE.CylinderGeometry(0.038, 0.028, 0.005, 18), porcelain, 0, 0.0025, 0);
      // Mug body
      add(new THREE.CylinderGeometry(0.024, 0.019, 0.038, 18), porcelain, 0, 0.023, 0);
      // Espresso + latte art dot
      add(new THREE.CylinderGeometry(0.021, 0.021, 0.002, 16), crema, 0, 0.04, 0);
      add(new THREE.CylinderGeometry(0.009, 0.009, 0.0025, 12), foam, 0, 0.0405, 0);
      // Properly attached half-arc handle
      const handle = add(new THREE.TorusGeometry(0.012, 0.0032, 8, 14, Math.PI), porcelain, 0.021, 0.024, 0);
      handle.rotation.z = -Math.PI / 2;
      break;
    }
    case 'tea': {
      const glassMat = new THREE.MeshStandardMaterial({
        color: '#f2f7fa',
        transparent: true,
        opacity: 0.42,
        roughness: 0.12,
        metalness: 0.08,
      });
      const teaLiquid = shellMaterial('#a83c18', 0.25);
      // Saucer
      add(new THREE.CylinderGeometry(0.035, 0.026, 0.005, 18), porcelain, 0, 0.0025, 0);
      // Slim tulip glass & warm amber tea inside
      add(new THREE.CylinderGeometry(0.02, 0.015, 0.044, 18), glassMat, 0, 0.026, 0);
      add(new THREE.CylinderGeometry(0.017, 0.013, 0.033, 16), teaLiquid, 0, 0.022, 0);
      break;
    }
    case 'water': {
      const glassMat = new THREE.MeshStandardMaterial({
        color: '#d8eef8',
        transparent: true,
        opacity: 0.36,
        roughness: 0.1,
        metalness: 0.1,
      });
      const waterMat = new THREE.MeshStandardMaterial({
        color: '#7ec8e8',
        transparent: true,
        opacity: 0.48,
        roughness: 0.15,
      });
      add(new THREE.CylinderGeometry(0.023, 0.019, 0.056, 18), glassMat, 0, 0.028, 0);
      add(new THREE.CylinderGeometry(0.019, 0.016, 0.04, 16), waterMat, 0, 0.022, 0);
      break;
    }
    case 'sandwich': {
      const bread = shellMaterial('#d49e5d', 0.78);
      const lettuce = shellMaterial('#6da052', 0.75);
      const tomato = shellMaterial('#c94a38', 0.55);
      const cheese = shellMaterial('#edc25a', 0.6);
      // Ceramic plate
      add(new THREE.CylinderGeometry(0.052, 0.042, 0.006, 20), porcelain, 0, 0.003, 0);
      // Club sandwich stacked neatly on plate
      add(new THREE.BoxGeometry(0.064, 0.008, 0.056), bread, 0, 0.01, 0);
      add(new THREE.BoxGeometry(0.062, 0.005, 0.054), lettuce, 0, 0.0165, 0);
      add(new THREE.BoxGeometry(0.056, 0.004, 0.048), tomato, 0, 0.021, 0);
      add(new THREE.BoxGeometry(0.06, 0.003, 0.052), cheese, 0, 0.0245, 0);
      const topBread = add(new THREE.BoxGeometry(0.064, 0.008, 0.056), bread, 0, 0.03, 0);
      topBread.rotation.y = 0.05;
      break;
    }
    case 'cake': {
      const sponge = shellMaterial('#e8c89c', 0.75);
      const cream = shellMaterial('#faf2e6', 0.55);
      const glaze = shellMaterial('#4e2e20', 0.3);
      const berry = shellMaterial('#c4323b', 0.35);
      // Dessert plate
      add(new THREE.CylinderGeometry(0.048, 0.038, 0.006, 20), porcelain, 0, 0.003, 0);
      // Layered wedge slice
      add(new THREE.CylinderGeometry(0.034, 0.034, 0.014, 16, 1, false, 0, Math.PI * 0.45), sponge, -0.008, 0.013, -0.006);
      add(new THREE.CylinderGeometry(0.034, 0.034, 0.006, 16, 1, false, 0, Math.PI * 0.45), cream, -0.008, 0.023, -0.006);
      add(new THREE.CylinderGeometry(0.034, 0.034, 0.012, 16, 1, false, 0, Math.PI * 0.45), sponge, -0.008, 0.032, -0.006);
      add(new THREE.CylinderGeometry(0.035, 0.035, 0.004, 16, 1, false, 0, Math.PI * 0.45), glaze, -0.008, 0.04, -0.006);
      add(new THREE.SphereGeometry(0.007, 10, 8), berry, 0.008, 0.047, 0.008);
      break;
    }
    case 'cookie': {
      const dough = shellMaterial('#c48646', 0.8);
      const chip = shellMaterial('#3d2518', 0.5);
      // Small dessert plate
      add(new THREE.CylinderGeometry(0.044, 0.034, 0.005, 18), porcelain, 0, 0.0025, 0);
      // Two cookies stacked slightly offset with chocolate chips
      add(new THREE.CylinderGeometry(0.024, 0.025, 0.007, 16), dough, -0.008, 0.0085, 0.004);
      const topCookie = add(new THREE.CylinderGeometry(0.022, 0.023, 0.007, 16), dough, 0.008, 0.015, -0.005);
      topCookie.rotation.z = -0.08;
      const chips: readonly [number, number][] = [
        [0.004, -0.008],
        [0.015, -0.002],
        [0.006, 0.002],
        [-0.012, 0.009],
      ];
      for (const [cx, cz] of chips) {
        add(new THREE.SphereGeometry(0.0032, 6, 6), chip, cx, cx > -0.005 ? 0.019 : 0.012, cz);
      }
      break;
    }
  }

  return shadowed(group);
}

/** Client-only laptops and served order props, keyed by seat and order id. */
export class DeskProps {
  readonly group = new THREE.Group();
  private readonly raycaster = new THREE.Raycaster();
  private readonly origin = new THREE.Vector3();
  private readonly down = new THREE.Vector3(0, -1, 0);
  private readonly seats = new Map<string, SeatDef>();
  private readonly laptops = new Map<string, THREE.Group>();
  private readonly surfaceY = new Map<string, number>();
  private readonly items = new Map<string, PlacedItem>();
  private readonly seatItems = new Map<string, string[]>();

  constructor(env: EnvironmentDef, private readonly root: THREE.Object3D) {
    this.raycaster.far = RAY_FAR;
    for (const seat of env.seats) this.seats.set(seat.id, seat);
  }

  addSeat(seatId: string): void {
    if (this.laptops.has(seatId)) return;
    const seat = this.seats.get(seatId);
    if (!seat) return;
    const base = laptopPlacement(seat);
    let placement = base;
    let hit = this.surfaceAt(base.x, base.z);
    for (const forward of LAPTOP_FORWARD_TRIES) {
      if (hit !== null) break;
      placement = offsetPlacement(seat, forward, 0);
      hit = this.surfaceAt(placement.x, placement.z);
    }
    const y = hit ?? DEFAULT_SURFACE_Y;
    this.surfaceY.set(seatId, y);
    const holder = new THREE.Group();
    holder.position.set(placement.x, y, placement.z);
    holder.rotation.y = placement.yaw;
    holder.add(buildLaptop());
    this.group.add(holder);
    this.laptops.set(seatId, holder);
  }

  removeSeat(seatId: string): void {
    const laptop = this.laptops.get(seatId);
    if (laptop) {
      disposeGroup(laptop);
      this.laptops.delete(seatId);
      this.surfaceY.delete(seatId);
    }
    for (const orderId of [...(this.seatItems.get(seatId) ?? [])]) this.removeOrder(orderId);
  }

  setOrder(order: OrderPublic): void {
    if (order.state !== 'served' || this.items.has(order.id)) return;
    const seat = this.seats.get(order.seatId);
    if (!seat) return;

    const list = this.seatItems.get(order.seatId) ?? [];
    const usedSlots = new Set<number>();
    for (const id of list) {
      const existing = this.items.get(id);
      if (existing) usedSlots.add(existing.slot);
    }
    let slot = 0;
    while (usedSlots.has(slot)) slot += 1;

    // Try canonical slot first; if off the edge of the desk, pick a clean on-desk fallback spot.
    const candidates: Placement[] = [
      orderItemPlacement(seat, slot),
      offsetPlacement(seat, ORDER_FORWARD, -ORDER_RIGHT - Math.max(0, slot - 2) * ORDER_SPACING),
      offsetPlacement(seat, ORDER_FORWARD - 0.1, ORDER_RIGHT - 0.04),
      offsetPlacement(seat, ORDER_FORWARD - 0.1, -ORDER_RIGHT + 0.04),
      offsetPlacement(seat, ORDER_FORWARD + 0.06, 0.22),
    ];

    let chosen = candidates[0]!;
    let hitY: number | null = null;
    for (const candidate of candidates) {
      const y = this.surfaceAt(candidate.x, candidate.z);
      if (y !== null) {
        chosen = candidate;
        hitY = y;
        break;
      }
    }

    const targetY = hitY ?? this.surfaceY.get(order.seatId) ?? DEFAULT_SURFACE_Y;
    const holder = new THREE.Group();
    holder.position.set(chosen.x, targetY + 0.04, chosen.z);
    holder.rotation.y = chosen.yaw;
    holder.scale.setScalar(0.75);
    holder.add(buildOrderItem(order.itemId));
    this.group.add(holder);

    this.items.set(order.id, { holder, seatId: order.seatId, slot, targetY, anim: 0 });
    list.push(order.id);
    this.seatItems.set(order.seatId, list);
  }

  /** Smoothly eases newly placed items down onto the desk surface. */
  update(dt: number): void {
    for (const item of this.items.values()) {
      if (item.anim >= 1) continue;
      item.anim = Math.min(1, item.anim + dt / PLACE_ANIM_S);
      const ease = 1 - Math.pow(1 - item.anim, 3);
      item.holder.position.y = item.targetY + (1 - ease) * 0.04;
      item.holder.scale.setScalar(0.75 + 0.25 * ease);
    }
  }

  removeOrder(orderId: string): void {
    const placed = this.items.get(orderId);
    if (placed) {
      disposeGroup(placed.holder);
      this.items.delete(orderId);
    }
    for (const [seatId, list] of this.seatItems) {
      const index = list.indexOf(orderId);
      if (index >= 0) list.splice(index, 1);
      if (list.length === 0) this.seatItems.delete(seatId);
    }
  }

  clearOrders(): void {
    for (const orderId of [...this.items.keys()]) this.removeOrder(orderId);
    this.seatItems.clear();
  }

  dispose(): void {
    this.clearOrders();
    for (const laptop of this.laptops.values()) disposeGroup(laptop);
    this.laptops.clear();
    this.surfaceY.clear();
    this.group.removeFromParent();
  }

  /** Finds the exact desk tabletop height at (x, z), ignoring lamps, shelves, and floors. */
  private surfaceAt(x: number, z: number): number | null {
    this.raycaster.set(this.origin.set(x, RAY_START_Y, z), this.down);
    const hits = this.raycaster.intersectObject(this.root, true);
    let fallback: number | null = null;
    for (const hit of hits) {
      if (hit.point.y < MIN_SURFACE_Y || hit.point.y > MAX_SURFACE_Y) continue;
      if (hit.object.userData.isDeskSurface) return hit.point.y;
      if (fallback === null) fallback = hit.point.y;
    }
    return fallback;
  }
}
