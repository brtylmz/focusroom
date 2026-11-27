import * as THREE from 'three';
import { addDoor, type SceneContext, type SceneModule } from './common.js';
import {
  concreteFloorTexture,
  daylightSkylineTexture,
  lightOakTexture,
  plasterWallTexture,
  wovenRugTexture,
} from './materials.js';

const WALL_H = 3.0;

/** Sleek architectural linear LED ceiling light fixture for the modern studio office. */
function addOfficeLinearLight(
  parent: THREE.Object3D,
  x: number,
  z: number,
  length: number,
  frameMat: THREE.Material,
  glowMat: THREE.Material,
  addLight: boolean,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const dropY = 2.55;
  const rodH = WALL_H - dropY;

  for (const sx of [-1, 1]) {
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, rodH, 6), frameMat);
    wire.position.set(sx * (length * 0.38), dropY + rodH / 2, 0);
    g.add(wire);
  }
  const body = new THREE.Mesh(new THREE.BoxGeometry(length, 0.032, 0.075), frameMat);
  body.position.set(0, dropY, 0);
  g.add(body);
  const diff = new THREE.Mesh(new THREE.BoxGeometry(length - 0.04, 0.012, 0.062), glowMat);
  diff.position.set(0, dropY - 0.02, 0);
  g.add(diff);

  if (addLight) {
    const light = new THREE.PointLight('#f2f6ff', 1.15, 11.0, 1.45);
    light.position.set(0, dropY - 0.2, 0);
    g.add(light);
  }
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

    // 1. Polished architectural concrete / microcement studio floor
    const floorMat = new THREE.MeshStandardMaterial({
      map: concreteFloorTexture(7, 5),
      roughness: 0.45,
      metalness: 0.06,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.08, depth - 0.08), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, 0.008, cz);
    floor.receiveShadow = shadows;
    arch.add(floor);

    // Soft slate-blue woven rug defining the west breakout lounge
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 3.4),
      new THREE.MeshStandardMaterial({ map: wovenRugTexture(), color: '#8fa5bc', roughness: 0.94 }),
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(-4.7, 0.011, 1.55);
    rug.receiveShadow = shadows;
    arch.add(rug);

    // 2. Clean crisp architectural plaster walls
    const plasterMat = new THREE.MeshStandardMaterial({
      map: plasterWallTexture('#eceff3', 5, 2),
      roughness: 0.86,
    });
    const aluminumMat = new THREE.MeshStandardMaterial({ color: '#262b32', roughness: 0.38, metalness: 0.65 });
    const slateFeltMat = new THREE.MeshStandardMaterial({ color: '#4d647d', roughness: 0.94 });
    const oakMat = new THREE.MeshStandardMaterial({ map: lightOakTexture(1, 1), roughness: 0.56 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#edf4ff',
      emissiveIntensity: 1.4,
      roughness: 0.25,
    });

    const wallSpecs: [number, number, number, number][] = [
      [cx, bounds.minZ + 0.065, width - 0.12, 0],
      [cx, bounds.maxZ - 0.065, width - 0.12, Math.PI],
      [bounds.minX + 0.065, cz, depth - 0.12, Math.PI / 2],
      [bounds.maxX - 0.065, cz, depth - 0.12, -Math.PI / 2],
    ];
    for (const [x, z, w, ry] of wallSpecs) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, WALL_H), plasterMat);
      panel.position.set(x, WALL_H / 2, z);
      panel.rotation.y = ry;
      panel.receiveShadow = shadows;
      arch.add(panel);

      // Minimal matte charcoal baseboard
      const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.075, 0.024), aluminumMat);
      base.position.set(x, 0.0375, z);
      base.rotation.y = ry;
      arch.add(base);
    }

    // 3. Panoramic floor-to-ceiling glass curtain wall on the North side (daytime skyline)
    const skyTex = typeof document !== 'undefined' ? daylightSkylineTexture() : null;
    const skylineMat = new THREE.MeshStandardMaterial({
      ...(skyTex ? { map: skyTex, emissiveMap: skyTex } : { color: '#cfe4f2' }),
      emissive: new THREE.Color('#e6f2ff'),
      emissiveIntensity: 0.58,
      roughness: 0.12,
      metalness: 0.08,
    });
    const curtainW = 13.4;
    const curtainH = 2.45;
    const curtainY = 0.32 + curtainH / 2;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(curtainW, curtainH), skylineMat);
    glass.position.set(0.4, curtainY, bounds.minZ + 0.078);
    arch.add(glass);

    // Anodized aluminum curtain wall mullions
    const mullion = (w: number, h: number, d: number, x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), aluminumMat);
      mesh.position.set(x, y, z);
      arch.add(mesh);
    };
    mullion(curtainW + 0.1, 0.06, 0.07, 0.4, 0.32, bounds.minZ + 0.09);
    mullion(curtainW + 0.1, 0.06, 0.07, 0.4, 0.32 + curtainH, bounds.minZ + 0.09);
    mullion(curtainW, 0.03, 0.05, 0.4, 0.32 + curtainH * 0.72, bounds.minZ + 0.09);
    for (let i = 0; i <= 6; i++) {
      const mx = 0.4 - curtainW / 2 + (i / 6) * curtainW;
      mullion(0.045, curtainH, 0.07, mx, curtainY, bounds.minZ + 0.09);
    }

    // 4. Geometric acoustic felt & oak slat accent wall on the East wall
    for (let i = 0; i < 4; i++) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.032, 1.85, 1.55), slateFeltMat);
      panel.position.set(bounds.maxX - 0.085, 1.45, -3.3 + i * 2.1);
      panel.castShadow = shadows;
      panel.receiveShadow = shadows;
      arch.add(panel);
    }

    // Vertical oak acoustic slats behind the west coffee/tea station
    for (let i = 0; i < 18; i++) {
      const sz = -4.25 + (i / 17) * 2.1;
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.03, WALL_H - 0.16, 0.045), oakMat);
      slat.position.set(bounds.minX + 0.09, WALL_H / 2, sz);
      slat.castShadow = shadows;
      arch.add(slat);
    }

    // 5. Sleek floating linear LED ceiling fixtures over both workstation rows & lounge
    addOfficeLinearLight(arch, 3.0, -2.4, 5.2, aluminumMat, glowMat, true);
    addOfficeLinearLight(arch, 3.0, 1.6, 5.2, aluminumMat, glowMat, true);
    addOfficeLinearLight(arch, -4.7, 1.5, 2.8, aluminumMat, glowMat, true);
    addOfficeLinearLight(arch, -4.7, -3.0, 2.4, aluminumMat, glowMat, true);

    // 6. Modern glass-and-oak studio entrance door
    addDoor(ctx);
  },
} satisfies SceneModule;
