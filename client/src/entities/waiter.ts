import * as THREE from 'three';
import {
  SERVICE,
  distance2D,
  tr,
  waiterHome,
  waiterServeSpot,
  type EnvironmentDef,
  type MenuItemId,
  type OrderPublic,
  type SeatDef,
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

/** Client-side waiter NPC: one trip at a time, driven by order events. */
export class Waiter {
  readonly avatar: Avatar;
  private readonly home: Point2DLike;
  private readonly homeYaw: number;
  private phase: WaiterPhase = 'home';
  private from: Point2DLike;
  private to: Point2DLike;
  private elapsed = 0;
  private duration = 1;
  private orderId: string | null = null;
  private seatPos: Point2DLike | null = null;
  private tray: THREE.Group | null = null;

  constructor(template: CharacterTemplate, env: EnvironmentDef) {
    this.avatar = new Avatar(template, tr.order.waiterName);
    this.home = waiterHome(env.service);
    this.homeYaw = yawToward(this.home, env.service.kitchen);
    this.from = { ...this.home };
    this.to = { ...this.home };
    this.avatar.placeStanding(this.home.x, this.home.z, this.homeYaw);
    this.avatar.setState('idle');
  }

  get activeOrderId(): string | null {
    return this.orderId;
  }

  startDelivery(order: OrderPublic, seat: SeatDef): void {
    const spot = waiterServeSpot(seat);
    this.orderId = order.id;
    this.seatPos = { x: seat.pozisyon.x, z: seat.pozisyon.z };
    this.from = { x: this.avatar.position.x, z: this.avatar.position.z };
    this.to = spot;
    this.elapsed = 0;
    this.duration = legDurationMs(this.from, this.to, order.travelMs);
    this.phase = 'toTable';
    this.avatar.setState('walk');
    this.showTray(order.itemId);
  }

  arriveServed(order: OrderPublic, seat: SeatDef): void {
    const spot = waiterServeSpot(seat);
    this.orderId = order.id;
    this.seatPos = { x: seat.pozisyon.x, z: seat.pozisyon.z };
    this.avatar.placeStanding(spot.x, spot.z, yawToward(spot, this.seatPos));
    this.hideTray();
    this.startReturn(order.travelMs);
  }

  cancelDelivery(orderId: string): void {
    if (this.orderId !== orderId) return;
    if (this.phase === 'toTable') {
      const remaining = Math.max(1, this.duration - this.elapsed);
      this.from = { x: this.avatar.position.x, z: this.avatar.position.z };
      this.to = { ...this.home };
      this.elapsed = 0;
      this.duration = remaining;
      this.phase = 'returning';
      this.avatar.setState('walk');
    } else if (this.phase === 'serving') {
      this.startReturn(legDurationMs(this.avatar.position, this.home, SERVICE.prepareMs));
    }
    this.orderId = null;
    this.hideTray();
  }

  update(dt: number): void {
    if (this.phase === 'toTable' || this.phase === 'returning') {
      this.elapsed += dt * 1000;
      const t = Math.min(1, this.elapsed / this.duration);
      const pose = stepToward(this.from, this.to, t);
      this.avatar.placeStanding(pose.x, pose.z, pose.yaw);
      if (t >= 1) {
        if (this.phase === 'toTable') {
          this.phase = 'serving';
          this.avatar.setState('idle');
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

  private startReturn(travelMs: number): void {
    this.from = { x: this.avatar.position.x, z: this.avatar.position.z };
    this.to = { ...this.home };
    this.elapsed = 0;
    this.duration = legDurationMs(this.from, this.to, travelMs);
    this.phase = 'returning';
    this.avatar.setState('walk');
  }

  private showTray(itemId: MenuItemId): void {
    this.hideTray();
    const tray = new THREE.Group();
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.008, 20),
      new THREE.MeshStandardMaterial({ color: '#c8ccd4', roughness: 0.5, metalness: 0.3 }),
    );
    disc.position.y = 0.004;
    tray.add(disc);
    const item = buildOrderItem(itemId);
    item.position.y = 0.008;
    tray.add(item);
    tray.position.set(0, 0.5, 0.17);
    this.avatar.anchor.add(tray);
    this.tray = tray;
  }

  private hideTray(): void {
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
