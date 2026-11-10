import * as THREE from 'three';
import { addDoor, type SceneContext, type SceneModule } from './common.js';

function addCheckerFloor(ctx: SceneContext): void {
  const { minX, maxX, minZ, maxZ } = ctx.env.bounds;
  const tile = new THREE.PlaneGeometry(1, 1);
  const mat = new THREE.MeshStandardMaterial({ color: '#4a3a30', roughness: 0.6 });
  const tiles: THREE.Matrix4[] = [];
  for (let x = minX; x < maxX; x++) {
    for (let z = minZ; z < maxZ; z++) {
      if ((x + z) % 2 === 0) continue;
      tiles.push(new THREE.Matrix4().makeTranslation(x + 0.5, 0.009, z + 0.5));
    }
  }
  const mesh = new THREE.InstancedMesh(tile, mat, tiles.length);
  const rot = new THREE.Matrix4().makeRotationX(-Math.PI / 2);
  tiles.forEach((m, i) => mesh.setMatrixAt(i, m.multiply(rot)));
  mesh.receiveShadow = ctx.quality !== 'low';
  ctx.root.add(mesh);
}

function box(ctx: SceneContext, w: number, h: number, d: number, color: string, x: number, y: number, z: number, glow = false) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.7,
    ...(glow ? { emissive: color, emissiveIntensity: 0.9 } : {}),
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  ctx.root.add(mesh);
}

function addWindows(ctx: SceneContext): void {
  const { maxX, minZ } = ctx.env.bounds;
  for (const z of [-3.2, -0.6, 2.0]) {
    box(ctx, 0.04, 1.5, 1.8, '#f7f3ea', maxX - 0.07, 1.6, z);
    box(ctx, 0.05, 1.34, 1.64, '#bfe3f2', maxX - 0.08, 1.6, z, true);
    box(ctx, 0.06, 1.34, 0.05, '#f7f3ea', maxX - 0.09, 1.6, z);
  }
  box(ctx, 2.6, 0.9, 0.05, '#2b2b2b', 0, 2.0, minZ + 0.08);
  box(ctx, 2.4, 0.7, 0.06, '#e76f51', 0, 2.0, minZ + 0.1);
}

export default {
  decorate(ctx) {
    addCheckerFloor(ctx);
    addWindows(ctx);
    addDoor(ctx);
    ctx.addPendantLamp(-1.0, -3.1, -0.1, '#ffb86b');
    ctx.addPendantLamp(0.5, -3.1, -0.1, '#ffb86b');
    ctx.addPendantLamp(-4.0, 0.0, -0.1, '#ffe2a8');
  },
} satisfies SceneModule;
