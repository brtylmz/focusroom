import * as THREE from 'three';
import { degToRad, type EnvironmentDef, type MenuItemId, type OrderPublic, type SeatDef } from '@focusroom/shared';

export const DEFAULT_SURFACE_Y = 0.37;
export const LAPTOP_FORWARD = 0.38;
export const ORDER_FORWARD = 0.38;
export const ORDER_RIGHT = 0.28;
export const ORDER_SPACING = 0.12;
const LAPTOP_FORWARD_TRIES = [0.38, 0.3, 0.22, 0.14, 0.06];
const MIN_SURFACE_Y = 0.1;
const RAY_START_Y = 2;
const RAY_FAR = 3;

export interface Placement {
  x: number;
  z: number;
  yaw: number;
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

function shellMaterial(color: string, roughness = 0.7): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness });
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

/** Small procedural laptop: base slab plus a screen lid tilted 100 degrees from the table. */
export function buildLaptop(): THREE.Group {
  const group = new THREE.Group();
  const shell = shellMaterial('#2b2f36', 0.55);
  const screen = new THREE.MeshStandardMaterial({
    color: '#16202c',
    emissive: '#3f7fbf',
    emissiveIntensity: 0.55,
    roughness: 0.4,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.01, 0.11), shell);
  base.position.set(0, 0.005, 0);
  group.add(base);

  const lid = new THREE.Group();
  lid.position.set(0, 0.01, -0.052);
  lid.rotation.x = degToRad(10);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.006), shell);
  panel.position.set(0, 0.05, 0);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.085, 0.002), screen);
  glass.position.set(0, 0.05, -0.004);
  lid.add(panel, glass);
  group.add(lid);

  return shadowed(group);
}

/** Small procedural prop for a menu item, sized for a scene where one unit is about two metres. */
export function buildOrderItem(itemId: MenuItemId): THREE.Group {
  const group = new THREE.Group();
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
  };

  switch (itemId) {
    case 'coffee':
    case 'tea': {
      const cup = shellMaterial(itemId === 'coffee' ? '#f4f1ea' : '#e8e2d4', 0.5);
      const liquid = shellMaterial(itemId === 'coffee' ? '#3a2418' : '#b5651d', 0.35);
      add(new THREE.CylinderGeometry(0.024, 0.02, 0.038, 16), cup, 0, 0.019, 0);
      add(new THREE.CylinderGeometry(0.019, 0.019, 0.002, 16), liquid, 0, 0.036, 0);
      add(new THREE.TorusGeometry(0.012, 0.004, 8, 14), cup, 0.028, 0.022, 0);
      break;
    }
    case 'water': {
      const glass = new THREE.MeshStandardMaterial({
        color: '#7fc4e8',
        transparent: true,
        opacity: 0.45,
        roughness: 0.15,
      });
      add(new THREE.CylinderGeometry(0.022, 0.02, 0.05, 16), glass, 0, 0.025, 0);
      break;
    }
    case 'sandwich': {
      const bread = shellMaterial('#d9a866');
      const filling = shellMaterial('#7aa05a');
      add(new THREE.BoxGeometry(0.07, 0.008, 0.07), bread, 0, 0.004, 0);
      add(new THREE.BoxGeometry(0.066, 0.008, 0.066), filling, 0, 0.012, 0);
      add(new THREE.BoxGeometry(0.07, 0.01, 0.07), bread, 0, 0.021, 0);
      break;
    }
    case 'cake': {
      const sponge = shellMaterial('#e7c9a0');
      const cream = shellMaterial('#f6e7ef', 0.5);
      add(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16, 1, false, 0, Math.PI), sponge, 0, 0.015, 0);
      add(new THREE.CylinderGeometry(0.036, 0.036, 0.006, 16, 1, false, 0, Math.PI), cream, 0, 0.031, 0);
      add(new THREE.SphereGeometry(0.008, 10, 8), shellMaterial('#b8413a', 0.4), 0, 0.04, 0.012);
      break;
    }
    case 'cookie': {
      add(new THREE.CylinderGeometry(0.026, 0.026, 0.008, 16), shellMaterial('#c98b4b'), 0, 0.004, 0);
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
  private readonly items = new Map<string, THREE.Group>();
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
      if (hit >= MIN_SURFACE_Y) break;
      const r = base.yaw;
      placement = { x: seat.pozisyon.x + Math.sin(r) * forward, z: seat.pozisyon.z + Math.cos(r) * forward, yaw: r };
      hit = this.surfaceAt(placement.x, placement.z);
    }
    if (hit < MIN_SURFACE_Y) {
      placement = base;
      hit = DEFAULT_SURFACE_Y;
    }
    this.surfaceY.set(seatId, hit);
    const holder = new THREE.Group();
    holder.position.set(placement.x, hit, placement.z);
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
    const placement = orderItemPlacement(seat, list.length);
    const hit = this.surfaceAt(placement.x, placement.z);
    const holder = new THREE.Group();
    holder.position.set(placement.x, hit >= MIN_SURFACE_Y ? hit : (this.surfaceY.get(order.seatId) ?? DEFAULT_SURFACE_Y), placement.z);
    holder.rotation.y = placement.yaw;
    holder.add(buildOrderItem(order.itemId));
    this.group.add(holder);
    this.items.set(order.id, holder);
    list.push(order.id);
    this.seatItems.set(order.seatId, list);
  }

  removeOrder(orderId: string): void {
    const holder = this.items.get(orderId);
    if (holder) {
      disposeGroup(holder);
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

  private surfaceAt(x: number, z: number): number {
    this.raycaster.set(this.origin.set(x, RAY_START_Y, z), this.down);
    const [hit] = this.raycaster.intersectObject(this.root, true);
    return hit ? hit.point.y : DEFAULT_SURFACE_Y;
  }
}
