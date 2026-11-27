import * as THREE from 'three';
import { degToRad } from '@focusroom/shared';
import type { SceneContext } from './common.js';
import { lightOakTexture, terrazzoTexture } from './materials.js';

const COUNTER_W = 1.8;
const COUNTER_D = 0.56;
/** Scaled to world units (AVATAR_HEIGHT = 0.875 ≈ 1.75m, so 0.52 ≈ 1.04m bar height). */
const COUNTER_H = 0.52;

/** Modern architectural barista & tea service counter placed at the environment kitchen. */
export function addKitchen(ctx: SceneContext): void {
  const { kitchen } = ctx.env.service;
  const shadows = ctx.quality !== 'low';
  const group = new THREE.Group();
  group.position.set(kitchen.x, 0, kitchen.z);
  group.rotation.y = degToRad(kitchen.yaw);

  const oak = new THREE.MeshStandardMaterial({ map: lightOakTexture(2, 1), roughness: 0.58 });
  const darkBase = new THREE.MeshStandardMaterial({ color: '#1f2228', roughness: 0.65, metalness: 0.2 });
  const counterTop = new THREE.MeshStandardMaterial({ map: terrazzoTexture(2, 1), roughness: 0.32, metalness: 0.05 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#d8dde4', roughness: 0.22, metalness: 0.88 });
  const matteSteel = new THREE.MeshStandardMaterial({ color: '#2b3038', roughness: 0.42, metalness: 0.6 });
  const brass = new THREE.MeshStandardMaterial({ color: '#c8a25a', roughness: 0.28, metalness: 0.82 });
  const ceramic = new THREE.MeshStandardMaterial({ color: '#f5f0e6', roughness: 0.38 });
  const glass = new THREE.MeshStandardMaterial({
    color: '#e8f4fa',
    transparent: true,
    opacity: 0.32,
    roughness: 0.1,
    metalness: 0.1,
  });
  const warmGlow = new THREE.MeshStandardMaterial({
    color: '#fff4dc',
    emissive: '#ffc978',
    emissiveIntensity: 1.4,
    roughness: 0.3,
  });

  const add = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    x: number,
    y: number,
    z: number,
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    group.add(mesh);
    return mesh;
  };

  // Recessed dark toe-kick plinth
  add(new THREE.BoxGeometry(COUNTER_W - 0.06, 0.06, COUNTER_D - 0.08), darkBase, 0, 0.03, 0);

  // Main oak counter body
  add(new THREE.BoxGeometry(COUNTER_W, COUNTER_H - 0.08, COUNTER_D - 0.04), oak, 0, 0.06 + (COUNTER_H - 0.08) / 2, 0);

  // Fluted vertical oak slats on front face (+Z)
  const slatCount = 19;
  const slatGeo = new THREE.BoxGeometry(0.035, COUNTER_H - 0.1, 0.018);
  for (let i = 0; i < slatCount; i++) {
    const sx = -COUNTER_W / 2 + 0.06 + (i / (slatCount - 1)) * (COUNTER_W - 0.12);
    add(slatGeo, oak, sx, 0.06 + (COUNTER_H - 0.08) / 2, COUNTER_D / 2 - 0.012);
  }

  // Honed terrazzo overhanging countertop
  const top = add(new THREE.BoxGeometry(COUNTER_W + 0.08, 0.034, COUNTER_D + 0.08), counterTop, 0, COUNTER_H - 0.003, 0);
  top.userData.isDeskSurface = true;

  // Under-counter warm LED accent strip
  add(new THREE.BoxGeometry(COUNTER_W - 0.08, 0.006, 0.01), warmGlow, 0, COUNTER_H - 0.025, COUNTER_D / 2 + 0.008);

  const surfaceY = COUNTER_H + 0.014;

  // Sleek dual-group espresso machine (left side)
  const mx = -0.46;
  add(new THREE.BoxGeometry(0.38, 0.22, 0.24), matteSteel, mx, surfaceY + 0.11, -0.03);
  add(new THREE.BoxGeometry(0.36, 0.03, 0.26), chrome, mx, surfaceY + 0.015, 0.01);
  add(new THREE.BoxGeometry(0.36, 0.055, 0.14), chrome, mx, surfaceY + 0.19, 0.06);
  // Dual group heads & portafilter handles
  for (const gx of [-0.085, 0.085]) {
    add(new THREE.CylinderGeometry(0.028, 0.024, 0.04, 14), chrome, mx + gx, surfaceY + 0.145, 0.095);
    const handle = add(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 8), oak, mx + gx, surfaceY + 0.12, 0.135);
    handle.rotation.x = Math.PI / 2;
  }
  // Cup warmer brass rail on top of machine
  add(new THREE.BoxGeometry(0.34, 0.01, 0.01), brass, mx, surfaceY + 0.245, 0.07);
  add(new THREE.BoxGeometry(0.34, 0.01, 0.01), brass, mx, surfaceY + 0.245, -0.12);
  // Espresso cups warming on top
  for (let i = 0; i < 3; i++) {
    add(new THREE.CylinderGeometry(0.022, 0.018, 0.032, 12), ceramic, mx - 0.1 + i * 0.085, surfaceY + 0.236, -0.02);
  }

  // Ceramic saucer & cup stack (center)
  for (let i = 0; i < 3; i++) {
    add(new THREE.CylinderGeometry(0.04, 0.036, 0.006, 16), ceramic, 0.05, surfaceY + 0.003 + i * 0.007, 0.04);
  }
  add(new THREE.CylinderGeometry(0.028, 0.022, 0.044, 14), ceramic, 0.16, surfaceY + 0.022, 0.04);
  add(new THREE.CylinderGeometry(0.028, 0.022, 0.044, 14), ceramic, 0.24, surfaceY + 0.022, 0.01);

  // Glass pastry cloche dome with pastries (right side)
  const dx = 0.54;
  add(new THREE.CylinderGeometry(0.145, 0.15, 0.016, 22), oak, dx, surfaceY + 0.008, 0.02);
  const pastryMat = new THREE.MeshStandardMaterial({ color: '#d49a5a', roughness: 0.75 });
  add(new THREE.TorusGeometry(0.026, 0.014, 8, 14), pastryMat, dx - 0.04, surfaceY + 0.032, 0.03).rotation.x = Math.PI / 2;
  add(new THREE.SphereGeometry(0.032, 12, 10), new THREE.MeshStandardMaterial({ color: '#e6c5a3', roughness: 0.6 }), dx + 0.045, surfaceY + 0.036, 0.01);
  const dome = add(new THREE.SphereGeometry(0.135, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2), glass, dx, surfaceY + 0.016, 0.02);
  dome.castShadow = false;
  add(new THREE.SphereGeometry(0.014, 10, 8), brass, dx, surfaceY + 0.158, 0.02);

  // Minimalist warm brass bar lamp on far right corner
  add(new THREE.CylinderGeometry(0.035, 0.04, 0.01, 14), brass, 0.78, surfaceY + 0.005, -0.14);
  add(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 10), brass, 0.78, surfaceY + 0.095, -0.14);
  add(new THREE.CylinderGeometry(0.052, 0.062, 0.055, 16), warmGlow, 0.78, surfaceY + 0.195, -0.14);

  ctx.root.add(group);
}
