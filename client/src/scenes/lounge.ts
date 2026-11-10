import * as THREE from 'three';
import { addDoor, type SceneContext, type SceneModule } from './common.js';

function box(ctx: SceneContext, w: number, h: number, d: number, color: string, x: number, y: number, z: number, emissive = false) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.8,
    ...(emissive ? { emissive: color, emissiveIntensity: 1.4 } : {}),
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = ctx.quality !== 'low';
  mesh.receiveShadow = ctx.quality !== 'low';
  ctx.root.add(mesh);
}

function addFireplace(ctx: SceneContext): void {
  const z = ctx.env.bounds.minZ + 0.35;
  box(ctx, 2.4, 1.5, 0.5, '#4a3a33', 0, 0.75, z);
  box(ctx, 2.7, 0.12, 0.62, '#2a1f1a', 0, 1.56, z + 0.04);
  box(ctx, 1.2, 0.8, 0.1, '#140d0a', 0, 0.45, z + 0.22);
  box(ctx, 0.9, 0.35, 0.08, '#ff8a2b', 0, 0.3, z + 0.27, true);
  box(ctx, 1.5, 0.9, 0.04, '#2f2420', 0, 2.2, z - 0.2);
  const fire = new THREE.PointLight('#ff8a3d', 2.2, 8, 1.5);
  fire.position.set(0, 0.7, z + 0.9);
  ctx.root.add(fire);
}

function addRugs(ctx: SceneContext): void {
  const shadows = ctx.quality !== 'low';
  const rugs: [number, number, number, number, string][] = [
    [0, -1.6, 5.2, 3.6, '#2e4a43'],
    [-4.9, 1.8, 3.2, 3.4, '#8a3b2e'],
    [4.9, 1.8, 3.2, 3.4, '#8a3b2e'],
  ];
  for (const [x, z, w, d, color] of rugs) {
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color, roughness: 1 }));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(x, 0.008, z);
    rug.receiveShadow = shadows;
    ctx.root.add(rug);
  }
}

export default {
  decorate(ctx) {
    addDoor(ctx);
    addFireplace(ctx);
    addRugs(ctx);
    const { minX, maxX } = ctx.env.bounds;
    for (const [x, z] of [[minX + 0.1, -1.5], [maxX - 0.1, -1.5]] as const) {
      box(ctx, 0.04, 0.9, 1.3, '#d8b27a', x, 1.7, z);
      box(ctx, 0.05, 0.75, 1.15, '#3b5a6b', x, 1.7, z);
    }
    ctx.addPendantLamp(0, -1.6, -0.1, '#ffb070');
    ctx.addPendantLamp(-4.9, 1.8, -0.1, '#ffb070');
    ctx.addPendantLamp(4.9, 1.8, -0.1, '#ffb070');
  },
} satisfies SceneModule;
