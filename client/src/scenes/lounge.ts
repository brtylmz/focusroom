import * as THREE from 'three';
import { addDoor, type SceneContext, type SceneModule } from './common.js';
import {
  lightOakTexture,
  oakParquetTexture,
  plasterWallTexture,
  terrazzoTexture,
  twilightWindowTexture,
  walnutWoodTexture,
  wovenRugTexture,
} from './materials.js';

const WALL_H = 3.0;

/** Grand modern stone & blackened-steel architectural fireplace centered on the north wall. */
function addArchitecturalFireplace(parent: THREE.Object3D, z: number, shadows: boolean): void {
  const g = new THREE.Group();
  g.position.set(0, 0, z);

  const stoneMat = new THREE.MeshStandardMaterial({
    map: terrazzoTexture(2, 2),
    color: '#6b6560',
    roughness: 0.72,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.45, metalness: 0.55 });
  const walnutMat = new THREE.MeshStandardMaterial({ map: walnutWoodTexture(2, 1), roughness: 0.5 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#c8a25a', roughness: 0.28, metalness: 0.82 });
  const logMat = new THREE.MeshStandardMaterial({ color: '#4a3222', roughness: 0.92 });
  const emberMat = new THREE.MeshStandardMaterial({
    color: '#ff6e24',
    emissive: '#ff5514',
    emissiveIntensity: 2.2,
    roughness: 0.4,
  });
  const flameMat = new THREE.MeshStandardMaterial({
    color: '#ffd06b',
    emissive: '#ff9a2e',
    emissiveIntensity: 2.5,
    roughness: 0.3,
  });

  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, zz: number) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, zz);
    mesh.castShadow = shadows;
    mesh.receiveShadow = shadows;
    g.add(mesh);
    return mesh;
  };

  // Raised stone hearth plinth
  add(new THREE.BoxGeometry(2.6, 0.16, 0.68), stoneMat, 0, 0.08, 0.08);
  // Full-height stone chimney breast
  add(new THREE.BoxGeometry(2.15, WALL_H - 0.16, 0.46), stoneMat, 0, 0.16 + (WALL_H - 0.16) / 2, -0.02);
  // Blackened steel firebox recess frame
  add(new THREE.BoxGeometry(1.36, 0.74, 0.12), steelMat, 0, 0.53, 0.18);
  // Floating thick walnut mantel shelf
  add(new THREE.BoxGeometry(2.38, 0.09, 0.58), walnutMat, 0, 1.18, 0.06);

  // Firewood logs & glowing sculpted flames inside firebox
  for (const [lx, lz, ry] of [
    [-0.18, 0.22, 0.22],
    [0.16, 0.22, -0.18],
    [0, 0.24, 0.05],
  ] as const) {
    const log = add(new THREE.CylinderGeometry(0.036, 0.04, 0.42, 8), logMat, lx, 0.24, lz);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = ry;
  }
  add(new THREE.BoxGeometry(0.95, 0.06, 0.14), emberMat, 0, 0.2, 0.22);
  for (const [fx, fh, fr] of [
    [-0.24, 0.24, 0.08],
    [0, 0.34, 0.1],
    [0.22, 0.26, 0.085],
    [-0.11, 0.28, 0.075],
    [0.12, 0.22, 0.07],
  ] as const) {
    add(new THREE.ConeGeometry(fr, fh, 7), flameMat, fx, 0.24 + fh / 2, 0.23).castShadow = false;
  }

  // Framed warm minimalist artwork centered above mantel
  add(new THREE.BoxGeometry(1.18, 0.86, 0.03), brassMat, 0, 1.98, 0.22);
  add(new THREE.BoxGeometry(1.1, 0.78, 0.014), new THREE.MeshStandardMaterial({ color: '#2b3d4a', roughness: 0.8 }), 0, 1.98, 0.236);
  add(new THREE.CircleGeometry(0.22, 24), new THREE.MeshStandardMaterial({ color: '#d89b5a', roughness: 0.75 }), 0.14, 2.04, 0.246);

  // Warm fireplace glow light
  const fire = new THREE.PointLight('#ff9642', 2.4, 10.5, 1.45);
  fire.position.set(0, 0.65, 0.85);
  g.add(fire);

  parent.add(g);
}

/** Warm linear brass & smoked-glass chandelier suspended over each communal lounge table. */
function addLoungeChandelier(
  parent: THREE.Object3D,
  x: number,
  z: number,
  brassMat: THREE.Material,
  darkMat: THREE.Material,
  glowMat: THREE.Material,
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const dropY = 2.22;
  const rodH = WALL_H - dropY;

  for (const sx of [-0.7, 0.7]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, rodH, 8), darkMat);
    rod.position.set(sx, dropY + rodH / 2, 0);
    g.add(rod);
  }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.032, 0.045), brassMat);
  bar.position.set(0, dropY, 0);
  g.add(bar);
  // Three glowing warm amber opal glass globes along the brass bar
  for (const gx of [-0.68, 0, 0.68]) {
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.078, 16, 12), glowMat);
    globe.position.set(gx, dropY - 0.08, 0);
    g.add(globe);
  }
  const light = new THREE.PointLight('#ffc880', 1.45, 9.5, 1.45);
  light.position.set(0, dropY - 0.2, 0);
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

    // 1. Deep smoked-walnut parquet floor
    const floorMat = new THREE.MeshStandardMaterial({
      map: oakParquetTexture(7, 5),
      color: '#9e826c',
      roughness: 0.5,
      metalness: 0.05,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.08, depth - 0.08), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, 0.008, cz);
    floor.receiveShadow = shadows;
    arch.add(floor);

    // 2. Deep moody boutique-hotel plaster walls + dark oak wainscoting
    const plasterMat = new THREE.MeshStandardMaterial({
      map: plasterWallTexture('#5c3d3b', 5, 2),
      roughness: 0.88,
    });
    const walnutMat = new THREE.MeshStandardMaterial({ map: walnutWoodTexture(2, 1), roughness: 0.54 });
    const oakMat = new THREE.MeshStandardMaterial({ map: lightOakTexture(1, 1), roughness: 0.56 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#1d1f23', roughness: 0.48, metalness: 0.5 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#c8a25a', roughness: 0.28, metalness: 0.82 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: '#fff3d6',
      emissive: '#ffbe6b',
      emissiveIntensity: 1.55,
      roughness: 0.3,
    });
    const viewMat = new THREE.MeshStandardMaterial({
      map: twilightWindowTexture(),
      emissiveMap: twilightWindowTexture(),
      emissive: new THREE.Color('#7a94bd'),
      emissiveIntensity: 0.58,
      roughness: 0.16,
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

      const wainscot = new THREE.Mesh(new THREE.BoxGeometry(w, 0.9, 0.022), walnutMat);
      wainscot.position.set(x, 0.45, z);
      wainscot.rotation.y = ry;
      wainscot.receiveShadow = shadows;
      arch.add(wainscot);

      const rail = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, 0.045), brassMat);
      rail.position.set(x, 0.91, z);
      rail.rotation.y = ry;
      arch.add(rail);
    }

    // 3. Two tall evening windows on West & East walls
    for (const [wx, ry] of [
      [bounds.minX + 0.075, Math.PI / 2],
      [bounds.maxX - 0.075, -Math.PI / 2],
    ] as const) {
      for (const wz of [-1.8, 1.8]) {
        const g = new THREE.Group();
        g.position.set(wx, 0, wz);
        g.rotation.y = ry;
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.9), viewMat);
        pane.position.set(0, 1.72, 0.01);
        g.add(pane);
        const frame = (bw: number, bh: number, bx: number, by: number) => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.06), darkMat);
          m.position.set(bx, by, 0.02);
          g.add(m);
        };
        frame(1.85, 0.055, 0, 2.7);
        frame(1.85, 0.055, 0, 0.74);
        frame(0.055, 1.96, -0.9, 1.72);
        frame(0.055, 1.96, 0.9, 1.72);
        frame(0.028, 1.9, 0, 1.72);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.04, 0.14), oakMat);
        sill.position.set(0, 0.72, 0.05);
        g.add(sill);
        arch.add(g);
      }
    }

    // 4. Grand architectural stone fireplace on the North wall
    addArchitecturalFireplace(arch, bounds.minZ + 0.36, shadows);

    // 5. Deep forest-green woven area rugs beneath both communal study tables
    const rugMat = new THREE.MeshStandardMaterial({
      map: wovenRugTexture(),
      color: '#46695d',
      roughness: 0.95,
    });
    for (const rx of [-3.5, 3.5]) {
      const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.9), rugMat);
      rug.rotation.x = -Math.PI / 2;
      rug.position.set(rx, 0.011, 0);
      rug.receiveShadow = shadows;
      arch.add(rug);
    }

    // 6. Dark walnut coffered ceiling beams & brass globe chandeliers
    for (const bx of [-3.5, 0, 3.5]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, depth - 0.2), walnutMat);
      beam.position.set(bx, WALL_H - 0.08, cz);
      arch.add(beam);
    }
    addLoungeChandelier(arch, -3.5, 0, brassMat, darkMat, glowMat);
    addLoungeChandelier(arch, 3.5, 0, brassMat, darkMat, glowMat);

    // 7. Modern oak & glass entrance door
    addDoor(ctx);
  },
} satisfies SceneModule;
