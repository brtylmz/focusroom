import * as THREE from 'three';
import { degToRad, type DecorDef, type EnvironmentDef, type EnvironmentId } from '@focusroom/shared';
import { SeatMarkers } from '../entities/seatMarkers.js';
import { addKitchen } from './kitchen.js';
import { buildModernProcedural } from './modernFurniture.js';

export type Quality = 'low' | 'medium' | 'high';

/** Height of the ceiling for rooms that have one, or null for open-top rooms. */
export function enclosedHeight(id: EnvironmentId): number | null {
  return ENCLOSED[id] ? WALL_HEIGHT[id] : null;
}

const ENCLOSED: Partial<Record<EnvironmentId, true>> = { library: true, cafe: true, office: true, lounge: true };
const WALL_HEIGHT: Record<EnvironmentId, number> = { library: 3.0, cafe: 3.0, office: 3.0, park: 0.45, lounge: 3.0 };

export interface SceneContext {
  env: EnvironmentDef;
  scene: THREE.Scene;
  root: THREE.Group;
  quality: Quality;
}

export interface SceneModule {
  decorate(ctx: SceneContext): void | Promise<void>;
}

export interface BuiltEnvironment {
  scene: THREE.Scene;
  root: THREE.Group;
  seats: SeatMarkers;
  dispose(): void;
}

const materialCache = new Map<string, THREE.MeshStandardMaterial>();

function material(color: string, roughness = 0.85): THREE.MeshStandardMaterial {
  const key = `${color}|${roughness}`;
  let m = materialCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness });
    materialCache.set(key, m);
  }
  return m;
}

/** Builds a modern architectural oak-and-glass double door flush against the south wall. */
export function addDoor(ctx: SceneContext): void {
  const { maxZ } = ctx.env.bounds;
  const shadows = ctx.quality !== 'low';
  const oak = new THREE.MeshStandardMaterial({ color: '#6b472b', roughness: 0.58 });
  const frame = new THREE.MeshStandardMaterial({ color: '#222428', roughness: 0.48, metalness: 0.45 });
  const brass = new THREE.MeshStandardMaterial({ color: '#c8a25a', roughness: 0.28, metalness: 0.82 });
  const glass = new THREE.MeshStandardMaterial({
    color: '#c8d8e6',
    emissive: '#384658',
    emissiveIntensity: 0.25,
    roughness: 0.18,
    metalness: 0.1,
    transparent: true,
    opacity: 0.55,
  });
  const group = new THREE.Group();
  const z = maxZ - 0.08;
  const doorH = 1.48;
  const doorW = 1.24;
  const add = (geometry: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, zz: number) => {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, zz);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    group.add(mesh);
  };
  // Outer matte black architectural frame
  add(new THREE.BoxGeometry(doorW + 0.12, 0.06, 0.08), frame, 0, doorH + 0.03, z);
  add(new THREE.BoxGeometry(0.06, doorH, 0.08), frame, -doorW / 2 - 0.03, doorH / 2, z);
  add(new THREE.BoxGeometry(0.06, doorH, 0.08), frame, doorW / 2 + 0.03, doorH / 2, z);
  // Two oak door leaves with frosted glass panels
  for (const sx of [-1, 1]) {
    const cx = sx * (doorW / 4);
    add(new THREE.BoxGeometry(doorW / 2 - 0.02, 0.36, 0.045), oak, cx, 0.18, z);
    add(new THREE.BoxGeometry(0.065, doorH - 0.36, 0.045), oak, cx - doorW / 4 + 0.042, 0.36 + (doorH - 0.36) / 2, z);
    add(new THREE.BoxGeometry(0.065, doorH - 0.36, 0.045), oak, cx + doorW / 4 - 0.042, 0.36 + (doorH - 0.36) / 2, z);
    add(new THREE.BoxGeometry(doorW / 2 - 0.02, 0.07, 0.045), oak, cx, doorH - 0.035, z);
    add(new THREE.BoxGeometry(doorW / 2 - 0.16, doorH - 0.46, 0.015), glass, cx, 0.36 + (doorH - 0.43) / 2, z);
    // Vertical brass architectural pull bar
    add(new THREE.CylinderGeometry(0.008, 0.008, 0.34, 10), brass, sx * 0.065, 0.68, z - 0.04);
  }
  ctx.root.add(group);
}

export async function buildEnvironment(
  env: EnvironmentDef,
  quality: Quality,
  module: SceneModule,
): Promise<BuiltEnvironment> {
  const scene = new THREE.Scene();
  const root = new THREE.Group();
  scene.add(root);
  const { theme, bounds } = env;
  const width = bounds.maxX - bounds.minX;
  const depth = bounds.maxZ - bounds.minZ;
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cz = (bounds.minZ + bounds.maxZ) / 2;
  const shadows = quality !== 'low';

  scene.background = new THREE.Color(theme.sky);
  scene.fog = new THREE.Fog(theme.fog, theme.fogNear, theme.fogFar);

  const outerGround = '#' + new THREE.Color(theme.ground).multiplyScalar(0.78).getHexString();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), material(outerGround));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = shadows;
  root.add(ground);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material(theme.ground));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0.005, cz);
  floor.receiveShadow = shadows;
  root.add(floor);

  const wallHeight = WALL_HEIGHT[env.id];
  const thickness = 0.12;
  const wallMaterial = material(theme.wall, 0.9);
  const walls: [number, number, number, number][] = [
    [cx, bounds.minZ, width + thickness, thickness],
    [cx, bounds.maxZ, width + thickness, thickness],
    [bounds.minX, cz, thickness, depth + thickness],
    [bounds.maxX, cz, thickness, depth + thickness],
  ];
  for (const [x, z, w, d] of walls) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w, wallHeight, d), wallMaterial);
    wall.position.set(x, wallHeight / 2, z);
    wall.castShadow = shadows;
    wall.receiveShadow = shadows;
    root.add(wall);
  }
  if (ENCLOSED[env.id]) {
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material(theme.wall, 0.95));
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(cx, wallHeight, cz);
    ceiling.receiveShadow = shadows;
    root.add(ceiling);
  }

  const hemi = new THREE.HemisphereLight(theme.sky, theme.ground, 0.55);
  const ambient = new THREE.AmbientLight(theme.ambient, theme.ambientIntensity);
  const sun = new THREE.DirectionalLight(theme.sun, theme.sunIntensity);
  sun.position.set(cx + 5, 12, cz + 9);
  sun.target.position.set(cx, 0, cz);
  root.add(hemi, ambient, sun, sun.target);
  if (shadows) {
    const half = Math.max(width, depth) / 2 + 2;
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(quality === 'high' ? 2048 : 1024);
    sun.shadow.camera.left = -half;
    sun.shadow.camera.right = half;
    sun.shadow.camera.top = half;
    sun.shadow.camera.bottom = -half;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 40;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
  }

  const ctx: SceneContext = {
    env,
    scene,
    root,
    quality,
  };

  for (const decor of env.decor) placeDecor(decor, root, quality);
  for (const seat of env.seats) {
    if (!seat.model) continue;
    const kind = proceduralKind(seat.model);
    const group = buildProcedural(
      kind,
      { model: seat.model, x: seat.pozisyon.x, z: seat.pozisyon.z, yaw: seat.yön, scale: seat.scale, tint: seat.tint },
      quality,
    );
    group.position.set(seat.pozisyon.x, 0, seat.pozisyon.z);
    group.rotation.y = degToRad(seat.yön);
    if (seat.scale) group.scale.setScalar(seat.scale);
    root.add(group);
  }
  await module.decorate(ctx);
  addKitchen(ctx);

  const seats = new SeatMarkers(env);
  root.add(seats.group);

  return {
    scene,
    root,
    seats,
    dispose() {
      seats.dispose();
      root.removeFromParent();
    },
  };
}

function proceduralKind(model: string): string {
  if (!model.startsWith('proc:')) {
    throw new Error(`Unsupported non-procedural model: ${model}`);
  }
  return model.slice(5);
}

function placeDecor(decor: DecorDef, root: THREE.Group, quality: Quality): void {
  const group = buildProcedural(proceduralKind(decor.model), decor, quality);
  group.position.set(decor.x, decor.y ?? 0, decor.z);
  group.rotation.y = degToRad(decor.yaw);
  root.add(group);
}

function buildProcedural(kind: string, decor: DecorDef, quality: Quality): THREE.Group {
  const shadows = quality !== 'low';
  const modern = buildModernProcedural(kind, decor, shadows);
  if (modern) return modern;
  const group = new THREE.Group();
  const add = (geometry: THREE.BufferGeometry, color: string, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, material(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    group.add(mesh);
  };
  const w = decor.box?.w ?? 1;
  const d = decor.box?.d ?? 1;
  const tint = decor.tint;

  switch (kind) {
    case 'counter': {
      add(new THREE.BoxGeometry(w, 0.82, d), tint ?? '#8c929a', 0, 0.41, 0);
      add(new THREE.BoxGeometry(w + 0.06, 0.05, d + 0.06), '#2b2f36', 0, 0.845, 0);
      break;
    }
    case 'panel':
      add(new THREE.BoxGeometry(w, 2.2, d), tint ?? '#2d4f7c', 0, 1.1, 0);
      break;
    case 'bean': {
      const bean = new THREE.SphereGeometry(0.5, 16, 12);
      bean.scale(1, 0.55, 1);
      add(bean, tint ?? '#b8413a', 0, 0.27, 0);
      break;
    }
    case 'picnic': {
      const topDepth = d * 0.6;
      add(new THREE.BoxGeometry(w, 0.05, topDepth), '#9b6b3f', 0, 0.37, 0);
      const legX = w / 2 - 0.2;
      const legZ = topDepth / 2 - 0.1;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          add(new THREE.BoxGeometry(0.07, 0.37, 0.07), '#5c3d22', sx * legX, 0.185, sz * legZ);
        }
      }
      break;
    }
    case 'desk': {
      const topY = 0.37;
      const topMesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), material('#9b6b3f'));
      topMesh.position.set(0, topY, 0);
      topMesh.castShadow = shadows;
      topMesh.receiveShadow = shadows;
      topMesh.userData.isDeskSurface = true;
      group.add(topMesh);
      const legX = w / 2 - 0.06;
      const legZ = d / 2 - 0.06;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          add(new THREE.BoxGeometry(0.05, topY, 0.05), '#5c3d22', sx * legX, topY / 2, sz * legZ);
        }
      }
      break;
    }
    case 'tree': {
      const palette = ['#3f8f4a', '#4f9d55', '#2f7a3d'];
      const pick = Math.abs(Math.round(decor.x * 7 + decor.z * 13)) % palette.length;
      add(new THREE.CylinderGeometry(0.07, 0.09, 0.9, 8), '#7a5030', 0, 0.45, 0);
      add(new THREE.IcosahedronGeometry(0.55, 1), palette[pick]!, 0, 1.15, 0);
      break;
    }
    case 'bush':
      add(new THREE.IcosahedronGeometry(0.28, 0), '#2d6b3a', 0, 0.2, 0);
      break;
    default:
      throw new Error(`Unknown procedural model: ${kind}`);
  }
  return group;
}
