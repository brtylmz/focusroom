import * as THREE from 'three';
import { degToRad } from '@focusroom/shared';
import type { SceneContext } from './common.js';

const COUNTER_W = 1.6;
const COUNTER_D = 0.55;
const COUNTER_H = 1.0;

/** Procedural service counter with a coffee machine and cups, placed at the environment kitchen. */
export function addKitchen(ctx: SceneContext): void {
  const { kitchen } = ctx.env.service;
  const shadows = ctx.quality !== 'low';
  const group = new THREE.Group();
  group.position.set(kitchen.x, 0, kitchen.z);
  group.rotation.y = degToRad(kitchen.yaw);

  const add = (geometry: THREE.BufferGeometry, color: string, x: number, y: number, z: number, roughness = 0.8) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness }));
    mesh.position.set(x, y, z);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    group.add(mesh);
    return mesh;
  };

  add(new THREE.BoxGeometry(COUNTER_W, COUNTER_H, COUNTER_D), '#8c929a', 0, COUNTER_H / 2, 0);
  add(new THREE.BoxGeometry(COUNTER_W + 0.06, 0.05, COUNTER_D + 0.06), '#2b2f36', 0, COUNTER_H + 0.025, 0, 0.5);

  const machineY = COUNTER_H + 0.05;
  add(new THREE.BoxGeometry(0.3, 0.3, 0.24), '#3a3f47', -0.45, machineY + 0.15, -0.02, 0.45);
  add(new THREE.BoxGeometry(0.22, 0.06, 0.1), '#5a616b', -0.45, machineY + 0.33, 0.06, 0.4);
  add(new THREE.BoxGeometry(0.06, 0.1, 0.06), '#20242a', -0.45, machineY + 0.05, 0.1, 0.4);

  for (let i = 0; i < 4; i += 1) {
    add(new THREE.CylinderGeometry(0.035, 0.03, 0.06, 12), '#f4f1ea', 0.1 + i * 0.13, machineY + 0.03, 0.05, 0.5);
  }
  add(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 16), '#c8ccd4', 0.62, machineY + 0.01, -0.05, 0.4);

  ctx.root.add(group);
}
