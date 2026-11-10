import { describe, expect, it } from 'vitest';
import { legDurationMs, stepToward, yawToward } from './waiter.js';

describe('yawToward', () => {
  it('faces +Z at yaw 0', () => {
    expect(yawToward({ x: 0, z: 0 }, { x: 0, z: 1 })).toBeCloseTo(0);
  });

  it('faces +X at a quarter turn', () => {
    expect(yawToward({ x: 0, z: 0 }, { x: 1, z: 0 })).toBeCloseTo(Math.PI / 2);
  });
});

describe('legDurationMs', () => {
  it('caps the leg at the server travel time', () => {
    expect(legDurationMs({ x: 0, z: 0 }, { x: 10, z: 0 }, 2500)).toBe(2500);
  });

  it('shortens short legs to the walking speed', () => {
    expect(legDurationMs({ x: 0, z: 0 }, { x: 1.6, z: 0 }, 5000)).toBeCloseTo(1000);
  });
});

describe('stepToward', () => {
  it('interpolates linearly and clamps t', () => {
    const mid = stepToward({ x: 0, z: 0 }, { x: 2, z: 2 }, 0.5);
    expect(mid.x).toBeCloseTo(1);
    expect(mid.z).toBeCloseTo(1);
    expect(mid.yaw).toBeCloseTo(Math.PI / 4);
    const over = stepToward({ x: 0, z: 0 }, { x: 2, z: 2 }, 3);
    expect(over.x).toBeCloseTo(2);
    expect(stepToward({ x: 0, z: 0 }, { x: 2, z: 2 }, -1).x).toBeCloseTo(0);
  });
});
