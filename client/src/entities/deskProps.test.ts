import { describe, expect, it } from 'vitest';
import type { SeatDef } from '@focusroom/shared';
import { ORDER_RIGHT, ORDER_SPACING, laptopPlacement, orderItemPlacement } from './deskProps.js';

const seat: SeatDef = { id: 's1', pozisyon: { x: 1, y: 0.25, z: 2 }, yön: 0, tür: 'chair' };
const turned: SeatDef = { ...seat, yön: 90 };

describe('laptopPlacement', () => {
  it('places the laptop in front of a seat facing +Z', () => {
    const p = laptopPlacement(seat);
    expect(p.x).toBeCloseTo(1);
    expect(p.z).toBeCloseTo(2.38);
    expect(p.yaw).toBeCloseTo(0);
  });

  it('follows the seat facing direction', () => {
    const p = laptopPlacement(turned);
    expect(p.x).toBeCloseTo(1.38);
    expect(p.z).toBeCloseTo(2);
    expect(p.yaw).toBeCloseTo(Math.PI / 2);
  });
});

describe('orderItemPlacement', () => {
  it('offsets the first item to the sitter right', () => {
    const p = orderItemPlacement(seat, 0);
    expect(p.x).toBeCloseTo(1 + ORDER_RIGHT);
    expect(p.z).toBeCloseTo(2.38);
  });

  it('spaces items sideways', () => {
    const first = orderItemPlacement(seat, 0);
    const second = orderItemPlacement(seat, 1);
    expect(second.x - first.x).toBeCloseTo(ORDER_SPACING);
    expect(second.z).toBeCloseTo(first.z);
  });

  it('uses the right vector of a quarter-turned seat', () => {
    const p = orderItemPlacement(turned, 0);
    expect(p.x).toBeCloseTo(1.38);
    expect(p.z).toBeCloseTo(2 - ORDER_RIGHT);
  });
});
