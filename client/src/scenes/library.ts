import * as THREE from 'three';
import { addDoor, type SceneContext, type SceneModule } from './common.js';
import {
  lightOakTexture,
  oakParquetTexture,
  plasterWallTexture,
  twilightWindowTexture,
  walnutWoodTexture,
  wovenRugTexture,
} from './materials.js';

const WALL_H = 3.0;

/** Tall modern architectural window with matte bronze mullions, oak sill, and twilight view. */
function addArchitecturalWindow(
  parent: THREE.Object3D,
  x: number,
  z: number,
  rotY: number,
  frameMat: THREE.Material,
  oakMat: THREE.Material,
  viewMat: THREE.Material,
  shadows: boolean,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const w = 1.65;
  const h = 2.25;
  const bottomY = 0.36;
  const centerY = bottomY + h / 2;

  // Twilight cityscape glass backdrop
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.08, h - 0.08), viewMat);
  pane.position.set(0, centerY, 0.008);
  g.add(pane);

  // Outer matte bronze frame
  const addBar = (bw: number, bh: number, bd: number, bx: number, by: number, bz: number, mat = frameMat) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    mesh.position.set(bx, by, bz);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    g.add(mesh);
  };

  addBar(w, 0.055, 0.07, 0, bottomY + h, 0.02);
  addBar(w, 0.055, 0.07, 0, bottomY, 0.02);
  addBar(0.055, h, 0.07, -w / 2 + 0.027, centerY, 0.02);
  addBar(0.055, h, 0.07, w / 2 - 0.027, centerY, 0.02);

  // Interior slim mullions (1 vertical, 2 horizontal)
  addBar(0.026, h - 0.08, 0.045, 0, centerY, 0.02);
  addBar(w - 0.08, 0.024, 0.045, 0, bottomY + h * 0.36, 0.02);
  addBar(w - 0.08, 0.024, 0.045, 0, bottomY + h * 0.72, 0.02);

  // Warm oak window sill
  addBar(w + 0.14, 0.04, 0.14, 0, bottomY - 0.015, 0.05, oakMat);

  parent.add(g);
}

/** Sleek modern linear brass & frosted-glass pendant luminaire suspended from the ceiling. */
function addLinearPendant(
  parent: THREE.Object3D,
  x: number,
  z: number,
  length: number,
  rotY: number,
  brassMat: THREE.Material,
  darkMat: THREE.Material,
  glowMat: THREE.Material,
  addLight: boolean,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const dropY = 2.28;
  const rodH = WALL_H - dropY;

  // Ceiling canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(length * 0.65, 0.024, 0.06), darkMat);
  canopy.position.set(0, WALL_H - 0.012, 0);
  g.add(canopy);

  // Two slender suspension rods
  const rodGeo = new THREE.CylinderGeometry(0.004, 0.004, rodH, 8);
  for (const sx of [-1, 1]) {
    const rod = new THREE.Mesh(rodGeo, darkMat);
    rod.position.set(sx * (length * 0.32), dropY + rodH / 2, 0);
    g.add(rod);
  }

  // Brushed brass linear housing
  const housing = new THREE.Mesh(new THREE.BoxGeometry(length, 0.036, 0.055), brassMat);
  housing.position.set(0, dropY, 0);
  g.add(housing);

  // Warm frosted LED diffuser strip underneath
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(length - 0.04, 0.014, 0.044), glowMat);
  diffuser.position.set(0, dropY - 0.022, 0);
  g.add(diffuser);

  if (addLight) {
    const light = new THREE.PointLight('#ffd79a', 1.35, 9.5, 1.45);
    light.position.set(0, dropY - 0.16, 0);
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

    // 1. Rich warm oak parquet flooring
    const parquetMat = new THREE.MeshStandardMaterial({
      map: oakParquetTexture(7, 5),
      roughness: 0.56,
      metalness: 0.04,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.08, depth - 0.08), parquetMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, 0.008, cz);
    floor.receiveShadow = shadows;
    arch.add(floor);

    // 2. Warm limewash plaster inner wall finish
    const plasterMat = new THREE.MeshStandardMaterial({
      map: plasterWallTexture('#e2d9cb', 5, 2),
      roughness: 0.88,
      metalness: 0,
    });
    const wallPanels: [number, number, number, number, number][] = [
      [cx, bounds.minZ + 0.065, width - 0.12, WALL_H, 0],
      [cx, bounds.maxZ - 0.065, width - 0.12, WALL_H, Math.PI],
      [bounds.minX + 0.065, cz, depth - 0.12, WALL_H, Math.PI / 2],
      [bounds.maxX - 0.065, cz, depth - 0.12, WALL_H, -Math.PI / 2],
    ];
    for (const [x, z, w, h, ry] of wallPanels) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), plasterMat);
      panel.position.set(x, h / 2, z);
      panel.rotation.y = ry;
      panel.receiveShadow = shadows;
      arch.add(panel);
    }

    // Shared architectural materials
    const walnutMat = new THREE.MeshStandardMaterial({ map: walnutWoodTexture(2, 1), roughness: 0.54 });
    const oakMat = new THREE.MeshStandardMaterial({ map: lightOakTexture(1, 1), roughness: 0.56 });
    const darkBronzeMat = new THREE.MeshStandardMaterial({ color: '#1e2126', roughness: 0.45, metalness: 0.55 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#c8a25a', roughness: 0.28, metalness: 0.82 });
    const warmGlowMat = new THREE.MeshStandardMaterial({
      color: '#fff6e3',
      emissive: '#ffcf86',
      emissiveIntensity: 1.45,
      roughness: 0.3,
    });
    const viewMat = new THREE.MeshStandardMaterial({
      map: twilightWindowTexture(),
      emissiveMap: twilightWindowTexture(),
      emissive: new THREE.Color('#8ea9d4'),
      emissiveIntensity: 0.65,
      roughness: 0.15,
      metalness: 0.1,
    });

    // 3. Baseboards & crown moldings around the room perimeter
    const trimDefs: [number, number, number, number][] = [
      [cx, bounds.minZ + 0.075, width - 0.12, 0.03],
      [cx, bounds.maxZ - 0.075, width - 0.12, 0.03],
      [bounds.minX + 0.075, cz, 0.03, depth - 0.12],
      [bounds.maxX - 0.075, cz, 0.03, depth - 0.12],
    ];
    for (const [x, z, w, d] of trimDefs) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.09, d), walnutMat);
      base.position.set(x, 0.045, z);
      base.receiveShadow = shadows;
      arch.add(base);

      const crown = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, d), walnutMat);
      crown.position.set(x, WALL_H - 0.035, z);
      arch.add(crown);
    }

    // 4. Acoustic fluted oak slat feature wall behind the north barista bar
    const slatBacking = new THREE.Mesh(new THREE.BoxGeometry(3.4, WALL_H - 0.16, 0.02), darkBronzeMat);
    slatBacking.position.set(0, WALL_H / 2, bounds.minZ + 0.08);
    arch.add(slatBacking);

    const slatGeo = new THREE.BoxGeometry(0.042, WALL_H - 0.18, 0.032);
    const slatCount = 34;
    for (let i = 0; i < slatCount; i++) {
      const sx = -1.62 + (i / (slatCount - 1)) * 3.24;
      const slat = new THREE.Mesh(slatGeo, oakMat);
      slat.position.set(sx, WALL_H / 2, bounds.minZ + 0.1);
      slat.castShadow = shadows;
      slat.receiveShadow = shadows;
      arch.add(slat);
    }

    // Floating illuminated oak display shelves above the barista counter
    const jarMat = new THREE.MeshStandardMaterial({ color: '#e8e0d2', roughness: 0.4 });
    const jarDark = new THREE.MeshStandardMaterial({ color: '#3b4a42', roughness: 0.5 });
    for (const sy of [1.18, 1.56]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.032, 0.22), walnutMat);
      shelf.position.set(0, sy, bounds.minZ + 0.22);
      shelf.castShadow = shadows;
      shelf.receiveShadow = shadows;
      arch.add(shelf);

      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.006, 0.012), warmGlowMat);
      strip.position.set(0, sy - 0.018, bounds.minZ + 0.16);
      arch.add(strip);
    }
    // Coffee canisters & mugs on the floating shelves
    for (let i = 0; i < 4; i++) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.12, 14), i % 2 === 0 ? jarMat : jarDark);
      can.position.set(-0.55 + i * 0.18, 1.255, bounds.minZ + 0.22);
      arch.add(can);
    }
    for (let i = 0; i < 3; i++) {
      const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, 0.15, 14), jarMat);
      vase.position.set(0.25 + i * 0.22, 1.65, bounds.minZ + 0.22);
      arch.add(vase);
    }

    // 5. Six tall architectural twilight windows (3 West wall, 3 East wall)
    for (const wz of [-2.85, 0, 2.85]) {
      addArchitecturalWindow(arch, bounds.minX + 0.07, wz, Math.PI / 2, darkBronzeMat, oakMat, viewMat, shadows);
      addArchitecturalWindow(arch, bounds.maxX - 0.07, wz, -Math.PI / 2, darkBronzeMat, oakMat, viewMat, shadows);
    }

    // 6. Coffered architectural oak ceiling beams + warm LED cove accents
    const beamMat = walnutMat;
    for (const bx of [-4.5, -1.5, 1.5, 4.5]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, depth - 0.2), beamMat);
      beam.position.set(bx, WALL_H - 0.08, cz);
      arch.add(beam);
    }
    for (const bz of [-2.0, 2.0]) {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(width - 0.2, 0.14, 0.12), beamMat);
      cross.position.set(cx, WALL_H - 0.07, bz);
      arch.add(cross);
    }

    // 7. Sleek linear brass architectural pendant lights over study zones + barista bar
    addLinearPendant(arch, -4.5, -1.0, 1.8, Math.PI / 2, brassMat, darkBronzeMat, warmGlowMat, true);
    addLinearPendant(arch, 1.5, -1.0, 1.8, Math.PI / 2, brassMat, darkBronzeMat, warmGlowMat, true);
    addLinearPendant(arch, 1.5, 2.0, 1.8, Math.PI / 2, brassMat, darkBronzeMat, warmGlowMat, true);
    addLinearPendant(arch, 0, -4.25, 1.45, 0, brassMat, darkBronzeMat, warmGlowMat, true);
    addLinearPendant(arch, -4.5, 2.0, 1.8, Math.PI / 2, brassMat, darkBronzeMat, warmGlowMat, false);
    addLinearPendant(arch, 4.5, -1.0, 1.8, Math.PI / 2, brassMat, darkBronzeMat, warmGlowMat, false);

    // 8. Woven area rug in the southeast lounge corner + center runner rug
    const rugMat = new THREE.MeshStandardMaterial({
      map: wovenRugTexture(),
      roughness: 0.94,
      metalness: 0,
    });
    const loungeRug = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.85), rugMat);
    loungeRug.rotation.x = -Math.PI / 2;
    loungeRug.position.set(4.15, 0.011, 4.15);
    loungeRug.receiveShadow = shadows;
    arch.add(loungeRug);

    const runnerRug = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 6.2),
      new THREE.MeshStandardMaterial({ map: wovenRugTexture(), color: '#bcae9a', roughness: 0.95 }),
    );
    runnerRug.rotation.x = -Math.PI / 2;
    runnerRug.position.set(0, 0.01, 0.2);
    runnerRug.receiveShadow = shadows;
    arch.add(runnerRug);

    // 9. Minimalist framed architectural art on the south wall flanking the door
    const artColors = ['#3b5263', '#a86448'];
    for (const [idx, ax] of [-2.4, 2.4].entries()) {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.15, 0.03), darkBronzeMat);
      frame.position.set(ax, 1.38, bounds.maxZ - 0.085);
      arch.add(frame);
      const matBoard = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 1.06, 0.012),
        new THREE.MeshStandardMaterial({ color: '#f2ece2', roughness: 0.9 }),
      );
      matBoard.position.set(ax, 1.38, bounds.maxZ - 0.1);
      arch.add(matBoard);
      const canvas = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.78, 0.014),
        new THREE.MeshStandardMaterial({ color: artColors[idx]!, roughness: 0.85 }),
      );
      canvas.position.set(ax, 1.38, bounds.maxZ - 0.105);
      arch.add(canvas);
    }

    // 10. Modern oak & glass entrance door
    addDoor(ctx);
  },
} satisfies SceneModule;
