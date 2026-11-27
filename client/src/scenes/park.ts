import * as THREE from 'three';
import type { SceneContext, SceneModule } from './common.js';
import { grassTexture, lightOakTexture, stonePathTexture } from './materials.js';

/** Modern timber-and-steel pergola canopy framing the north park barista kiosk. */
function addKioskPergola(parent: THREE.Object3D, z: number, shadows: boolean): void {
  const g = new THREE.Group();
  g.position.set(0, 0, z);
  const steelMat = new THREE.MeshStandardMaterial({ color: '#22262b', roughness: 0.48, metalness: 0.5 });
  const cedarMat = new THREE.MeshStandardMaterial({ map: lightOakTexture(2, 1), roughness: 0.6 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#fff5dc',
    emissive: '#ffcf7d',
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  const w = 2.6;
  const d = 1.25;
  const h = 1.85;
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, zz: number) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, zz);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    g.add(mesh);
  };

  // Four matte-black steel corner posts
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      add(new THREE.BoxGeometry(0.065, h, 0.065), steelMat, sx * (w / 2), h / 2, sz * (d / 2));
    }
  }
  // Perimeter steel header beams
  add(new THREE.BoxGeometry(w + 0.14, 0.08, 0.07), steelMat, 0, h, -d / 2);
  add(new THREE.BoxGeometry(w + 0.14, 0.08, 0.07), steelMat, 0, h, d / 2);
  add(new THREE.BoxGeometry(0.07, 0.08, d + 0.14), steelMat, -w / 2, h, 0);
  add(new THREE.BoxGeometry(0.07, 0.08, d + 0.14), steelMat, w / 2, h, 0);

  // Overhead cedar shade slats
  for (let i = 0; i < 9; i++) {
    const sx = -w / 2 + 0.16 + (i / 8) * (w - 0.32);
    add(new THREE.BoxGeometry(0.05, 0.055, d + 0.18), cedarMat, sx, h + 0.06, 0);
  }

  // Warm café string-light bulbs along the front header
  for (let i = 0; i < 7; i++) {
    const bx = -w / 2 + 0.25 + (i / 6) * (w - 0.5);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), bulbMat);
    bulb.position.set(bx, h - 0.07, d / 2);
    g.add(bulb);
  }
  const light = new THREE.PointLight('#ffdf9e', 1.25, 8.0, 1.5);
  light.position.set(0, h - 0.2, 0.2);
  g.add(light);

  parent.add(g);
}

export default {
  decorate(ctx: SceneContext) {
    const { bounds } = ctx.env;
    const width = bounds.maxX - bounds.minX;
    const depth = bounds.maxZ - bounds.minZ;
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cz = (bounds.minZ + bounds.maxZ) / 2;
    const shadows = ctx.quality !== 'low';

    const arch = new THREE.Group();
    ctx.root.add(arch);

    // 1. Lush natural sunlit meadow grass inside the park courtyard
    const grassMat = new THREE.MeshStandardMaterial({
      map: grassTexture(10, 8),
      roughness: 0.92,
      metalness: 0,
    });
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.1, depth - 0.1), grassMat);
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(cx, 0.008, cz);
    lawn.receiveShadow = shadows;
    arch.add(lawn);

    // 2. Warm travertine flagstone walkways with stone curbing
    const pathMat = new THREE.MeshStandardMaterial({
      map: stonePathTexture(2, 8),
      roughness: 0.85,
    });
    const pathCrossMat = new THREE.MeshStandardMaterial({
      map: stonePathTexture(8, 2),
      roughness: 0.85,
    });
    const curbMat = new THREE.MeshStandardMaterial({ color: '#b8ae9c', roughness: 0.88 });

    const northSouth = new THREE.Mesh(new THREE.PlaneGeometry(1.5, depth - 0.4), pathMat);
    northSouth.rotation.x = -Math.PI / 2;
    northSouth.position.set(0, 0.012, 0);
    northSouth.receiveShadow = shadows;
    arch.add(northSouth);

    const eastWest = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.8, 1.4), pathCrossMat);
    eastWest.rotation.x = -Math.PI / 2;
    eastWest.position.set(0, 0.012, 0.5);
    eastWest.receiveShadow = shadows;
    arch.add(eastWest);

    // Central circular limestone courtyard plaza
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(1.85, 40), pathMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.set(0, 0.015, 0.5);
    plaza.receiveShadow = shadows;
    arch.add(plaza);

    const plazaRing = new THREE.Mesh(new THREE.RingGeometry(1.82, 1.94, 40), curbMat);
    plazaRing.rotation.x = -Math.PI / 2;
    plazaRing.position.set(0, 0.017, 0.5);
    arch.add(plazaRing);

    // Subtle stepping stone pads under each of the 8 outdoor study table groups
    const padMat = new THREE.MeshStandardMaterial({ map: stonePathTexture(2, 2), roughness: 0.88 });
    for (const px of [-6.0, -3.0, 3.0, 6.0]) {
      for (const pz of [-1.5, 2.5]) {
        const pad = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 2.05), padMat);
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(px, 0.011, pz);
        pad.receiveShadow = shadows;
        arch.add(pad);
      }
    }

    // 3. Modern stone-and-cedar architectural low perimeter wall + sculpted hedges
    const cedarMat = new THREE.MeshStandardMaterial({ map: lightOakTexture(4, 1), roughness: 0.65 });
    const hedgeMat = new THREE.MeshStandardMaterial({ color: '#3b6b3e', roughness: 0.85 });
    const wallSpecs: [number, number, number, number][] = [
      [0, bounds.minZ, width, 0.16],
      [0, bounds.maxZ, width, 0.16],
      [bounds.minX, 0, 0.16, depth],
      [bounds.maxX, 0, 0.16, depth],
    ];
    for (const [wx, wz, ww, wd] of wallSpecs) {
      // Limestone coping cap on top of the low perimeter wall
      const cap = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.06, 0.05, wd + 0.06), curbMat);
      cap.position.set(wx, 0.46, wz);
      cap.castShadow = shadows;
      cap.receiveShadow = shadows;
      arch.add(cap);

      // Cedar horizontal slat accent rail
      const rail = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.02, 0.06, wd + 0.02), cedarMat);
      rail.position.set(wx, 0.56, wz);
      arch.add(rail);
    }

    // Landscaped perimeter boxwood hedge sections along north & south edges
    for (const hx of [-6.5, -3.5, 3.5, 6.5]) {
      for (const hz of [bounds.minZ + 0.25, bounds.maxZ - 0.25]) {
        const hedge = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.34, 0.28), hedgeMat);
        hedge.position.set(hx, 0.17, hz);
        hedge.castShadow = shadows;
        hedge.receiveShadow = shadows;
        arch.add(hedge);
      }
    }

    // 4. Modern timber pergola over the north coffee kiosk
    addKioskPergola(arch, bounds.minZ + 0.68, shadows);
  },
} satisfies SceneModule;
