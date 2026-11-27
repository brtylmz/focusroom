import type { MenuItem } from './types.js';

export const WORLD = {
  /** Units per second. One unit is roughly two metres (about 1.4 m/s). */
  walkSpeed: 2.0,
  /** Upper bound the server accepts for movement, before tolerance. */
  maxSpeed: 2.0,
  speedTolerance: 0.25,
  playerRadius: 0.25,
  /** Client-side reach for pressing E or auto-sitting. */
  sitReach: 1.6,
  /** Server-side reach, slightly larger to absorb latency. */
  serverSitReach: 2.2,
  standDistance: 0.7,
  moveSendHz: 12,
  interpDelayMs: 110,
} as const;

export const LIMITS = {
  nicknameMin: 2,
  nicknameMax: 16,
  chatMaxLength: 200,
  chatHistory: 50,
  goalMaxLength: 60,
  maxGoals: 12,
} as const;

export const STUDY = {
  /** A focus report older than this no longer counts as active. */
  modeTtlMs: 30_000,
  milestonesMinutes: [60, 120, 180, 240, 300],
} as const;

export const SERVICE = {
  prepareMs: 4000,
  /** Units per second. */
  waiterSpeed: 1.6,
  maxOrdersPerSeat: 3,
  orderCooldownMs: 3000,
  serveSideOffset: 0.7,
} as const;

export const MENU: readonly MenuItem[] = [
  { id: 'coffee', name: 'Kahve' },
  { id: 'tea', name: 'Çay' },
  { id: 'water', name: 'Su' },
  { id: 'sandwich', name: 'Sandviç' },
  { id: 'cake', name: 'Pasta' },
  { id: 'cookie', name: 'Kurabiye' },
];
