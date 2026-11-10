import {
  SERVICE,
  distance2D,
  isMenuItemId,
  waiterHome,
  waiterServeSpot,
  type ErrorCode,
  type MenuItemId,
  type OrderPublic,
  type OrderState,
  type SeatDef,
  type ServiceDef,
} from '@focusroom/shared';

export type OrderRemovalReason = 'stood' | 'left';

export interface RemovedOrder {
  orderId: string;
  reason: OrderRemovalReason;
}

export type PlaceOrderOutcome = { ok: true; order: OrderPublic } | { ok: false; error: ErrorCode };

interface OrderRecord {
  id: string;
  seatId: string;
  playerId: string;
  itemId: MenuItemId;
  state: OrderState;
  travelMs: number;
  startedAt: number | null;
}

/** One waiter per room: orders are prepared and delivered one at a time, in FIFO order. */
export class Waiter {
  private readonly orders: OrderRecord[] = [];
  private readonly lastOrderAt = new Map<string, number>();
  private readonly home: { x: number; z: number };
  private seq = 0;
  private busyUntil = 0;

  constructor(
    private readonly roomId: string,
    service: ServiceDef,
    private readonly seatById: Map<string, SeatDef>,
  ) {
    this.home = waiterHome(service);
  }

  place(playerId: string, seatId: string, itemId: MenuItemId, now: number): PlaceOrderOutcome {
    if (!isMenuItemId(itemId)) return { ok: false, error: 'unknown-item' };
    const seat = this.seatById.get(seatId);
    if (!seat) return { ok: false, error: 'seat-not-found' };
    if (this.orders.filter((o) => o.seatId === seatId).length >= SERVICE.maxOrdersPerSeat) {
      return { ok: false, error: 'order-limit' };
    }
    const last = this.lastOrderAt.get(playerId);
    if (last !== undefined && now - last < SERVICE.orderCooldownMs) return { ok: false, error: 'rate-limited' };
    this.lastOrderAt.set(playerId, now);
    this.seq += 1;
    const order: OrderRecord = {
      id: `${this.roomId}-${this.seq}`,
      seatId,
      playerId,
      itemId,
      state: 'preparing',
      travelMs: Math.round((distance2D(this.home, waiterServeSpot(seat)) / SERVICE.waiterSpeed) * 1000),
      startedAt: null,
    };
    this.orders.push(order);
    return { ok: true, order: toPublic(order) };
  }

  /** Advances the queue and returns the orders whose state changed. */
  tick(now: number): OrderPublic[] {
    const updates: OrderPublic[] = [];
    for (const order of this.orders) {
      if (order.startedAt === null) {
        if (now < this.busyUntil) break;
        order.startedAt = now;
        this.busyUntil = now + SERVICE.prepareMs + 2 * order.travelMs;
      }
      const next = stateAt(order, now);
      if (next !== order.state) {
        order.state = next;
        updates.push(toPublic(order));
      }
      if (next !== 'served') break;
    }
    return updates;
  }

  removeByPlayer(playerId: string, reason: OrderRemovalReason): RemovedOrder[] {
    const removed: RemovedOrder[] = [];
    for (let i = this.orders.length - 1; i >= 0; i--) {
      const order = this.orders[i]!;
      if (order.playerId !== playerId) continue;
      this.orders.splice(i, 1);
      removed.push({ orderId: order.id, reason });
    }
    return removed.reverse();
  }

  snapshot(): OrderPublic[] {
    return this.orders.map(toPublic);
  }
}

function stateAt(order: OrderRecord, now: number): OrderState {
  const startedAt = order.startedAt ?? now;
  if (now >= startedAt + SERVICE.prepareMs + order.travelMs) return 'served';
  if (now >= startedAt + SERVICE.prepareMs) return 'delivering';
  return 'preparing';
}

function toPublic(order: OrderRecord): OrderPublic {
  return {
    id: order.id,
    seatId: order.seatId,
    playerId: order.playerId,
    itemId: order.itemId,
    state: order.state,
    travelMs: order.travelMs,
  };
}
