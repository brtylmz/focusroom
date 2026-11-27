import * as THREE from 'three';
import { addDoor, type SceneContext, type SceneModule } from './common.js';
import {
  cafeMenuBoardTexture,
  daylightWindowTexture,
  lightOakTexture,
  oakParquetTexture,
  plasterWallTexture,
  walnutWoodTexture,
} from './materials.js';

const WALL_H = 3.0;

/** Warm terracotta & brass dome pendant lamp suspended from the cafe ceiling. */
function addCafePendant(
  parent: THREE.Object3D,
  x: number,
  z: number,
  shadeMat: THREE.Material,
  brassMat: THREE.Material,
  glowMat: THREE.Material,
  addLight: boolean,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const dropY = 2.18;
  const cordH = WALL_H - dropY;

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, cordH, 8), brassMat);
  cord.position.set(0, dropY + cordH / 2, 0);
  g.add(cord);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    shadeMat,
  );
  dome.position.set(0, dropY - 0.02, 0);
  g.add(dome);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.036, 0.045, 14), brassMat);
  collar.position.set(0, dropY + 0.125, 0);
  g.add(collar);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), glowMat);
  bulb.position.set(0, dropY + 0.01, 0);
  g.add(bulb);

  if (addLight) {
    const light = new THREE.PointLight('#ffdda8', 1.25, 9.0, 1.45);
    light.position.set(0, dropY - 0.14, 0);
    g.add(light);
  }
  parent.add(g);
}

/** Sunlit street-front cafe window with warm oak mullions and daylight garden backdrop. */
function addSunlitWindow(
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
  const w = 1.9;
  const h = 2.15;
  const bottomY = 0.42;
  const centerY = bottomY + h / 2;

  const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.08, h - 0.08), viewMat);
  pane.position.set(0, centerY, 0.008);
  g.add(pane);

  const bar = (bw: number, bh: number, bd: number, bx: number, by: number, bz: number, mat = frameMat) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
    mesh.position.set(bx, by, bz);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    g.add(mesh);
  };

  bar(w, 0.055, 0.07, 0, bottomY + h, 0.02);
  bar(w, 0.055, 0.07, 0, bottomY, 0.02);
  bar(0.055, h, 0.07, -w / 2 + 0.027, centerY, 0.02);
  bar(0.055, h, 0.07, w / 2 - 0.027, centerY, 0.02);
  bar(0.026, h - 0.08, 0.045, 0, centerY, 0.02);
  bar(w - 0.08, 0.024, 0.045, 0, bottomY + h * 0.65, 0.02);
  // Warm oak window sill
  bar(w + 0.14, 0.04, 0.14, 0, bottomY - 0.015, 0.05, oakMat);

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

    // 1. Rich warm honey-oak parquet flooring (contrasts cleanly with cream terrazzo tables)
    const floorMat = new THREE.MeshStandardMaterial({
      map: oakParquetTexture(7, 5),
      color: '#c49d74',
      roughness: 0.56,
      metalness: 0.04,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.08, depth - 0.08), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, 0.008, cz);
    floor.receiveShadow = shadows;
    arch.add(floor);

    // Subtle brass floor inlay border framing the main seating area
    const brassMat = new THREE.MeshStandardMaterial({ color: '#c8a25a', roughness: 0.28, metalness: 0.82 });
    const inlayDefs: [number, number, number, number][] = [
      [0, -4.4, width - 1.2, 0.022],
      [0, 4.4, width - 1.2, 0.022],
      [-6.4, 0, 0.022, depth - 1.2],
      [6.4, 0, 0.022, depth - 1.2],
    ];
    for (const [ix, iz, iw, id] of inlayDefs) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(iw, id), brassMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(ix, 0.01, iz);
      arch.add(strip);
    }

    // 2. Two-tone specialty cafe walls: cream limewash plaster upper + sage wainscoting lower
    const plasterMat = new THREE.MeshStandardMaterial({
      map: plasterWallTexture('#efe7da', 5, 2),
      roughness: 0.88,
    });
    const sageMat = new THREE.MeshStandardMaterial({ color: '#6f8b7a', roughness: 0.78 });
    const oakMat = new THREE.MeshStandardMaterial({ map: lightOakTexture(1, 1), roughness: 0.56 });
    const walnutMat = new THREE.MeshStandardMaterial({ map: walnutWoodTexture(2, 1), roughness: 0.55 });
    const darkBronzeMat = new THREE.MeshStandardMaterial({ color: '#24272b', roughness: 0.46, metalness: 0.5 });
    const terracottaMat = new THREE.MeshStandardMaterial({ color: '#b86245', roughness: 0.52, metalness: 0.1 });
    const warmGlowMat = new THREE.MeshStandardMaterial({
      color: '#fff6e3',
      emissive: '#ffcf86',
      emissiveIntensity: 1.5,
      roughness: 0.3,
    });
    const dayViewMat = new THREE.MeshStandardMaterial({
      map: daylightWindowTexture(),
      emissiveMap: daylightWindowTexture(),
      emissive: new THREE.Color('#fff4df'),
      emissiveIntensity: 0.58,
      roughness: 0.15,
    });

    const wallSpecs: [number, number, number, number][] = [
      [cx, bounds.minZ + 0.065, width - 0.12, 0],
      [cx, bounds.maxZ - 0.065, width - 0.12, Math.PI],
      [bounds.minX + 0.065, cz, depth - 0.12, Math.PI / 2],
      [bounds.maxX - 0.065, cz, depth - 0.12, -Math.PI / 2],
    ];
    for (const [x, z, w, ry] of wallSpecs) {
      const upper = new THREE.Mesh(new THREE.PlaneGeometry(w, WALL_H), plasterMat);
      upper.position.set(x, WALL_H / 2, z);
      upper.rotation.y = ry;
      upper.receiveShadow = shadows;
      arch.add(upper);

      // Sage wainscoting band (y = 0..0.95)
      const wainscot = new THREE.Mesh(new THREE.BoxGeometry(w, 0.95, 0.02), sageMat);
      wainscot.position.set(x, 0.475, z);
      wainscot.rotation.y = ry;
      wainscot.receiveShadow = shadows;
      arch.add(wainscot);

      // Warm oak chair rail & baseboard
      const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, 0.045), oakMat);
      rail.position.set(x, 0.96, z);
      rail.rotation.y = ry;
      arch.add(rail);
    }

    // 3. Three tall sunlit windows along the East street-front wall
    for (const wz of [-2.8, 0, 2.8]) {
      addSunlitWindow(arch, bounds.maxX - 0.075, wz, -Math.PI / 2, darkBronzeMat, oakMat, dayViewMat, shadows);
    }

    // 4. Specialty Roastery Menu Board on the North wall above the bar counter
    const menuTex = typeof document !== 'undefined' ? cafeMenuBoardTexture() : null;
    const menuMat = new THREE.MeshStandardMaterial({
      ...(menuTex ? { map: menuTex } : { color: '#232629' }),
      roughness: 0.55,
    });
    const menuFrame = new THREE.Mesh(new THREE.BoxGeometry(2.55, 1.15, 0.045), oakMat);
    menuFrame.position.set(0, 1.88, bounds.minZ + 0.09);
    menuFrame.castShadow = shadows;
    arch.add(menuFrame);
    const menuFace = new THREE.Mesh(new THREE.PlaneGeometry(2.42, 1.04), menuMat);
    menuFace.position.set(0, 1.88, bounds.minZ + 0.116);
    arch.add(menuFace);

    // Floating oak coffee bean & ceramic shelves flanking the menu board
    for (const sx of [-3.6, 3.6]) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.032, 0.2), walnutMat);
      shelf.position.set(sx, 1.52, bounds.minZ + 0.18);
      shelf.castShadow = shadows;
      arch.add(shelf);
      for (let i = -2; i <= 2; i++) {
        const jar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.036, 0.04, 0.11 + (Math.abs(i) % 2) * 0.04, 12),
          i % 2 === 0 ? terracottaMat : new THREE.MeshStandardMaterial({ color: '#ece5d8', roughness: 0.4 }),
        );
        jar.position.set(sx + i * 0.28, 1.6, bounds.minZ + 0.18);
        arch.add(jar);
      }
    }

    // 5. Warm oak exposed ceiling beams
    for (const bx of [-4.0, -1.2, 1.2, 4.0]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, depth - 0.2), walnutMat);
      beam.position.set(bx, WALL_H - 0.07, cz);
      arch.add(beam);
    }

    // 6. Terracotta & brass dome pendant lamps over the bar and bistro tables
    addCafePendant(arch, -0.9, -3.55, terracottaMat, brassMat, warmGlowMat, true);
    addCafePendant(arch, 0.9, -3.55, terracottaMat, brassMat, warmGlowMat, true);
    addCafePendant(arch, -4.0, 0.0, terracottaMat, brassMat, warmGlowMat, true);
    addCafePendant(arch, 1.0, 0.0, terracottaMat, brassMat, warmGlowMat, true);
    addCafePendant(arch, -1.5, 3.0, terracottaMat, brassMat, warmGlowMat, false);
    addCafePendant(arch, 3.5, 3.0, terracottaMat, brassMat, warmGlowMat, false);
    addCafePendant(arch, 4.9, -0.1, terracottaMat, brassMat, warmGlowMat, false);

    // 7. Modern oak & glass entrance door
    addDoor(ctx);
  },
} satisfies SceneModule;
