import * as THREE from 'three';
import type { DecorDef } from '@focusroom/shared';
import { laptopScreenTexture, lightOakTexture, terrazzoTexture, walnutWoodTexture, whiteboardTexture } from './materials.js';

export const DESK_SURFACE_Y = 0.39;

interface MaterialSet {
  walnut: THREE.MeshStandardMaterial;
  oak: THREE.MeshStandardMaterial;
  matteBlack: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  felt: THREE.MeshStandardMaterial;
  leather: THREE.MeshStandardMaterial;
  boucle: THREE.MeshStandardMaterial;
  terrazzo: THREE.MeshStandardMaterial;
  ceramic: THREE.MeshStandardMaterial;
  lampGlow: THREE.MeshStandardMaterial;
  leafDark: THREE.MeshStandardMaterial;
  leafLight: THREE.MeshStandardMaterial;
  soil: THREE.MeshStandardMaterial;
}

let cachedMats: MaterialSet | null = null;

function mats(): MaterialSet {
  if (cachedMats) return cachedMats;
  cachedMats = {
    walnut: new THREE.MeshStandardMaterial({ map: walnutWoodTexture(1, 1), roughness: 0.52, metalness: 0.04 }),
    oak: new THREE.MeshStandardMaterial({ map: lightOakTexture(1, 1), roughness: 0.58, metalness: 0.02 }),
    matteBlack: new THREE.MeshStandardMaterial({ color: '#1e2024', roughness: 0.55, metalness: 0.45 }),
    brass: new THREE.MeshStandardMaterial({ color: '#c8a25a', roughness: 0.28, metalness: 0.82 }),
    felt: new THREE.MeshStandardMaterial({ color: '#4c5259', roughness: 0.95, metalness: 0 }),
    leather: new THREE.MeshStandardMaterial({ color: '#2b2623', roughness: 0.72, metalness: 0.05 }),
    boucle: new THREE.MeshStandardMaterial({ color: '#e8e0d4', roughness: 0.92, metalness: 0 }),
    terrazzo: new THREE.MeshStandardMaterial({ map: terrazzoTexture(1, 1), roughness: 0.35, metalness: 0.05 }),
    ceramic: new THREE.MeshStandardMaterial({ color: '#dfd6c8', roughness: 0.45, metalness: 0.05 }),
    lampGlow: new THREE.MeshStandardMaterial({
      color: '#fff4dc',
      emissive: '#ffcf86',
      emissiveIntensity: 1.5,
      roughness: 0.35,
    }),
    leafDark: new THREE.MeshStandardMaterial({ color: '#2f5a38', roughness: 0.65 }),
    leafLight: new THREE.MeshStandardMaterial({ color: '#467a4d', roughness: 0.62 }),
    soil: new THREE.MeshStandardMaterial({ color: '#3b2c22', roughness: 0.95 }),
  };
  return cachedMats;
}

function addMesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  x: number,
  y: number,
  z: number,
  shadows: boolean,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = shadows;
  mesh.receiveShadow = shadows;
  parent.add(mesh);
  return mesh;
}

/** Small minimalist architectural brass desk lamp placed near a back corner. */
function buildTaskLamp(shadows: boolean): THREE.Group {
  const m = mats();
  const lamp = new THREE.Group();
  addMesh(lamp, new THREE.CylinderGeometry(0.042, 0.046, 0.012, 18), m.matteBlack, 0, 0.006, 0, shadows);
  addMesh(lamp, new THREE.CylinderGeometry(0.006, 0.006, 0.16, 10), m.brass, 0, 0.085, 0, shadows);
  const arm = addMesh(lamp, new THREE.CylinderGeometry(0.005, 0.005, 0.1, 10), m.brass, 0.032, 0.175, 0, shadows);
  arm.rotation.z = -0.7;
  // Shade dome
  const shade = addMesh(lamp, new THREE.ConeGeometry(0.048, 0.045, 18, 1, false), m.matteBlack, 0.068, 0.185, 0, shadows);
  shade.rotation.z = -0.25;
  // Warm glowing diffuser underneath
  const bulb = addMesh(lamp, new THREE.CircleGeometry(0.04, 16), m.lampGlow, 0.064, 0.165, 0, false);
  bulb.rotation.x = Math.PI / 2;
  bulb.rotation.y = 0.25;
  return lamp;
}

/** Modern single study desk: walnut top at y=0.39, matte black steel frame, leather mat, brass task lamp. */
export function buildModernDesk(decor: DecorDef, shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const w = decor.box?.w ?? 1.15;
  const d = decor.box?.d ?? 0.78;
  const topThick = 0.028;
  const topCenterY = DESK_SURFACE_Y - topThick / 2;

  // Tabletop (tagged for precise DeskProps raycasting)
  const top = addMesh(group, new THREE.BoxGeometry(w, topThick, d), m.walnut, 0, topCenterY, 0, shadows);
  top.userData.isDeskSurface = true;

  // Subtle dark chamfered under-apron
  addMesh(group, new THREE.BoxGeometry(w - 0.08, 0.018, d - 0.08), m.matteBlack, 0, topCenterY - topThick / 2 - 0.009, 0, shadows);

  // Sled steel legs (left and right rectangular frames)
  const legH = topCenterY - topThick / 2;
  const legX = w / 2 - 0.065;
  const legSpanZ = d - 0.12;
  const legThick = 0.022;
  for (const sx of [-1, 1]) {
    const x = sx * legX;
    addMesh(group, new THREE.BoxGeometry(legThick, legH, legThick), m.matteBlack, x, legH / 2, -legSpanZ / 2, shadows);
    addMesh(group, new THREE.BoxGeometry(legThick, legH, legThick), m.matteBlack, x, legH / 2, legSpanZ / 2, shadows);
    // Bottom sled runner
    addMesh(group, new THREE.BoxGeometry(legThick, 0.016, legSpanZ + legThick), m.matteBlack, x, 0.008, 0, shadows);
  }
  // Rear modesty / cable management bar
  addMesh(group, new THREE.BoxGeometry(w - 0.14, 0.032, 0.018), m.matteBlack, 0, legH - 0.05, d / 2 - 0.09, shadows);

  // Subtle leather desk pad in front of the sitter (sitter is at -Z facing +Z)
  const pad = addMesh(group, new THREE.BoxGeometry(0.42, 0.003, 0.24), m.leather, 0, DESK_SURFACE_Y + 0.0015, -0.14, false);
  pad.receiveShadow = shadows;
  pad.userData.isDeskSurface = true;

  // Architectural task lamp at back-left corner (sitter's left = -X, far = +Z)
  const lamp = buildTaskLamp(shadows);
  lamp.position.set(-w / 2 + 0.12, DESK_SURFACE_Y, d / 2 - 0.12);
  lamp.rotation.y = -0.5;
  group.add(lamp);

  return group;
}

/** Modern 2-person facing study desk with central acoustic felt divider & dual brass lamps. */
export function buildModernDoubleDesk(decor: DecorDef, shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const w = decor.box?.w ?? 1.3;
  const d = decor.box?.d ?? 0.96;
  const topThick = 0.03;
  const topCenterY = DESK_SURFACE_Y - topThick / 2;

  // Tabletop
  const top = addMesh(group, new THREE.BoxGeometry(w, topThick, d), m.walnut, 0, topCenterY, 0, shadows);
  top.userData.isDeskSurface = true;

  // Under-frame
  const legH = topCenterY - topThick / 2;
  addMesh(group, new THREE.BoxGeometry(w - 0.1, 0.02, d - 0.1), m.matteBlack, 0, legH - 0.01, 0, shadows);

  // Four architectural tapered steel legs + center stretcher
  const lx = w / 2 - 0.07;
  const lz = d / 2 - 0.07;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh(group, new THREE.BoxGeometry(0.026, legH, 0.026), m.matteBlack, sx * lx, legH / 2, sz * lz, shadows);
    }
    addMesh(group, new THREE.BoxGeometry(0.022, 0.016, d - 0.14), m.matteBlack, sx * lx, 0.008, 0, shadows);
  }
  addMesh(group, new THREE.BoxGeometry(w - 0.14, 0.02, 0.022), m.matteBlack, 0, 0.08, 0, shadows);

  // Slim center acoustic felt privacy divider along Z (separating west & east sitters)
  addMesh(group, new THREE.BoxGeometry(0.018, 0.15, d - 0.14), m.felt, 0, DESK_SURFACE_Y + 0.075, 0, shadows);
  // Brass top trim on divider
  addMesh(group, new THREE.BoxGeometry(0.022, 0.008, d - 0.14), m.brass, 0, DESK_SURFACE_Y + 0.152, 0, shadows);

  // Warm linear architectural light bar perched on top of the divider
  const lightBar = addMesh(group, new THREE.BoxGeometry(0.026, 0.012, d * 0.52), m.matteBlack, 0, DESK_SURFACE_Y + 0.21, 0, shadows);
  lightBar.castShadow = false;
  addMesh(group, new THREE.CylinderGeometry(0.005, 0.005, 0.06, 8), m.brass, 0, DESK_SURFACE_Y + 0.18, -d * 0.2, shadows);
  addMesh(group, new THREE.CylinderGeometry(0.005, 0.005, 0.06, 8), m.brass, 0, DESK_SURFACE_Y + 0.18, d * 0.2, shadows);
  addMesh(group, new THREE.BoxGeometry(0.018, 0.004, d * 0.48), m.lampGlow, 0, DESK_SURFACE_Y + 0.203, 0, false);

  // Two leather desk pads (west sitter at -X, east sitter at +X)
  for (const sx of [-1, 1]) {
    const pad = addMesh(group, new THREE.BoxGeometry(0.24, 0.003, 0.38), m.leather, sx * 0.34, DESK_SURFACE_Y + 0.0015, 0, false);
    pad.receiveShadow = shadows;
    pad.userData.isDeskSurface = true;
  }

  return group;
}

/** Modern Nordic/Mid-Century ergonomic study chair with exact seat height y = 0.23. */
export function buildModernChair(shadows: boolean, tint?: string): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const cushionMat = tint ? new THREE.MeshStandardMaterial({ color: tint, roughness: 0.85 }) : m.felt;

  const seatY = 0.215; // Cushion top sits at 0.215 + 0.015 = 0.23!

  // Four tapered angled steel legs with brass feet
  const legGeo = new THREE.CylinderGeometry(0.01, 0.008, 0.225, 10);
  const footGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 0.024, 10);
  const legOffsets: [number, number, number, number][] = [
    [-0.125, -0.115, 0.08, -0.08],
    [0.125, -0.115, -0.08, -0.08],
    [-0.125, 0.115, 0.08, 0.08],
    [0.125, 0.115, -0.08, 0.08],
  ];
  for (const [lx, lz, rz, rx] of legOffsets) {
    const leg = addMesh(group, legGeo, m.matteBlack, lx, 0.11, lz, shadows);
    leg.rotation.set(rx, 0, rz);
    addMesh(group, footGeo, m.brass, lx * 1.07, 0.012, lz * 1.07, false);
  }

  // Bentwood oak seat pan
  addMesh(group, new THREE.BoxGeometry(0.29, 0.018, 0.27), m.oak, 0, seatY - 0.008, 0, shadows);
  // Upholstered seat cushion
  addMesh(group, new THREE.BoxGeometry(0.27, 0.022, 0.25), cushionMat, 0, seatY + 0.006, 0.004, shadows);

  // Backrest supports (at -Z since sitter faces +Z)
  for (const sx of [-1, 1]) {
    const post = addMesh(group, new THREE.CylinderGeometry(0.008, 0.009, 0.24, 8), m.matteBlack, sx * 0.1, 0.31, -0.132, shadows);
    post.rotation.x = -0.14;
  }

  // Curved bentwood oak backrest + upholstered pad
  const backWood = addMesh(group, new THREE.BoxGeometry(0.29, 0.15, 0.018), m.oak, 0, 0.385, -0.152, shadows);
  backWood.rotation.x = -0.12;
  const backPad = addMesh(group, new THREE.BoxGeometry(0.26, 0.125, 0.014), cushionMat, 0, 0.385, -0.139, shadows);
  backPad.rotation.x = -0.12;

  return group;
}

/** Architectural floor-to-ceiling oak & black steel bookshelf filled with curated books & warm shelf strips. */
export function buildModernBookshelf(decor: DecorDef, shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const w = decor.box?.w ?? 1.15;
  const d = decor.box?.d ?? 0.34;
  const h = 2.38;
  const shelfCount = 6;

  // Back panel (subtle recessed dark charcoal)
  addMesh(group, new THREE.BoxGeometry(w - 0.02, h - 0.04, 0.015), m.matteBlack, 0, h / 2, -d / 2 + 0.01, shadows);

  // Side uprights (warm oak)
  addMesh(group, new THREE.BoxGeometry(0.032, h, d), m.oak, -w / 2 + 0.016, h / 2, 0, shadows);
  addMesh(group, new THREE.BoxGeometry(0.032, h, d), m.oak, w / 2 - 0.016, h / 2, 0, shadows);

  // Top & bottom plinth
  addMesh(group, new THREE.BoxGeometry(w, 0.035, d), m.oak, 0, h - 0.0175, 0, shadows);
  addMesh(group, new THREE.BoxGeometry(w, 0.07, d), m.oak, 0, 0.035, 0, shadows);

  const bookColors = ['#8c3b2b', '#2f4858', '#d4a373', '#4a6b53', '#3d3a4b', '#c97b63', '#e2d4be', '#5e4b3c', '#2b3a4a', '#a67c52'];
  const bookMats = bookColors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78 }));

  // Deterministic seed based on world position so each bookshelf looks unique
  let seed = Math.abs(Math.round(decor.x * 73 + decor.z * 131)) + 17;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const innerW = w - 0.08;
  for (let i = 1; i <= shelfCount; i++) {
    const sy = 0.07 + ((h - 0.14) / shelfCount) * i;
    if (i < shelfCount) {
      addMesh(group, new THREE.BoxGeometry(w - 0.04, 0.024, d - 0.02), m.oak, 0, sy, 0.005, shadows);
      // Warm integrated LED strip under shelf
      if (i % 2 === 1) {
        addMesh(group, new THREE.BoxGeometry(w - 0.1, 0.004, 0.008), m.lampGlow, 0, sy - 0.013, -d / 2 + 0.04, false);
      }
    }

    // Populate shelf level below sy
    const baseY = 0.07 + ((h - 0.14) / shelfCount) * (i - 1) + 0.012;
    let cursorX = -innerW / 2 + 0.02;
    while (cursorX < innerW / 2 - 0.05) {
      // Occasional curated gap or ceramic vase
      if (nextRand() < 0.14) {
        if (nextRand() < 0.55 && cursorX < innerW / 2 - 0.12) {
          addMesh(group, new THREE.CylinderGeometry(0.025, 0.036, 0.13, 12), m.ceramic, cursorX + 0.04, baseY + 0.065, 0.02, shadows);
        }
        cursorX += 0.12 + nextRand() * 0.06;
        continue;
      }
      const bw = 0.024 + nextRand() * 0.026;
      const bh = 0.16 + nextRand() * 0.11;
      const bd = 0.15 + nextRand() * 0.06;
      if (cursorX + bw > innerW / 2 - 0.01) break;
      const mat = bookMats[Math.floor(nextRand() * bookMats.length)]!;
      const book = addMesh(group, new THREE.BoxGeometry(bw, bh, bd), mat, cursorX + bw / 2, baseY + bh / 2, -0.02 + nextRand() * 0.04, false);
      if (nextRand() < 0.08) book.rotation.z = (nextRand() - 0.5) * 0.16;
      cursorX += bw + 0.004;
    }
  }

  return group;
}

/** Plush modern boucle 3-seater lounge sofa on an oak plinth. */
export function buildModernSofa(decor: DecorDef, shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const w = decor.box?.w ?? 1.4;
  const d = decor.box?.d ?? 0.62;
  const accentPillow = new THREE.MeshStandardMaterial({ color: '#a86448', roughness: 0.9 });
  const sagePillow = new THREE.MeshStandardMaterial({ color: '#5c7262', roughness: 0.9 });

  // Oak plinth & short legs
  addMesh(group, new THREE.BoxGeometry(w - 0.04, 0.045, d - 0.04), m.oak, 0, 0.065, 0, shadows);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh(group, new THREE.CylinderGeometry(0.016, 0.012, 0.05, 8), m.matteBlack, sx * (w / 2 - 0.08), 0.025, sz * (d / 2 - 0.08), shadows);
    }
  }
  // Seat cushions (3 sections)
  const cw = (w - 0.18) / 3;
  for (let i = -1; i <= 1; i++) {
    addMesh(group, new THREE.BoxGeometry(cw - 0.012, 0.11, d - 0.12), m.boucle, i * cw, 0.145, 0.03, shadows);
  }
  // Backrest & armrests
  addMesh(group, new THREE.BoxGeometry(w, 0.32, 0.12), m.boucle, 0, 0.26, -d / 2 + 0.06, shadows);
  addMesh(group, new THREE.BoxGeometry(0.1, 0.24, d), m.boucle, -w / 2 + 0.05, 0.22, 0, shadows);
  addMesh(group, new THREE.BoxGeometry(0.1, 0.24, d), m.boucle, w / 2 - 0.05, 0.22, 0, shadows);

  // Throw pillows
  const p1 = addMesh(group, new THREE.BoxGeometry(0.16, 0.15, 0.06), accentPillow, -w / 2 + 0.2, 0.27, -d / 2 + 0.16, shadows);
  p1.rotation.set(-0.18, 0.25, 0.1);
  const p2 = addMesh(group, new THREE.BoxGeometry(0.16, 0.15, 0.06), sagePillow, w / 2 - 0.2, 0.27, -d / 2 + 0.16, shadows);
  p2.rotation.set(-0.18, -0.25, -0.1);

  return group;
}

/** Matching modern boucle & oak accent armchair. */
export function buildModernArmchair(decor: DecorDef, shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const w = decor.box?.w ?? 0.6;
  const d = decor.box?.d ?? 0.58;

  addMesh(group, new THREE.BoxGeometry(w - 0.06, 0.04, d - 0.06), m.oak, 0, 0.07, 0, shadows);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh(group, new THREE.CylinderGeometry(0.014, 0.01, 0.06, 8), m.matteBlack, sx * (w / 2 - 0.07), 0.03, sz * (d / 2 - 0.07), shadows);
    }
  }
  addMesh(group, new THREE.BoxGeometry(w - 0.14, 0.11, d - 0.12), m.boucle, 0, 0.145, 0.02, shadows);
  addMesh(group, new THREE.BoxGeometry(w, 0.3, 0.11), m.boucle, 0, 0.25, -d / 2 + 0.055, shadows);
  addMesh(group, new THREE.BoxGeometry(0.08, 0.22, d), m.boucle, -w / 2 + 0.04, 0.21, 0, shadows);
  addMesh(group, new THREE.BoxGeometry(0.08, 0.22, d), m.boucle, w / 2 - 0.04, 0.21, 0, shadows);
  return group;
}

/** Low architectural round travertine & oak coffee table with art book stack. */
export function buildModernCoffeeTable(decor: DecorDef, shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const radius = (decor.box?.w ?? 0.55) / 2;
  const h = 0.24;

  // Pedestal fluted cylinder base
  addMesh(group, new THREE.CylinderGeometry(radius * 0.45, radius * 0.52, h - 0.024, 20), m.oak, 0, (h - 0.024) / 2, 0, shadows);
  // Honed terrazzo round top
  const top = addMesh(group, new THREE.CylinderGeometry(radius, radius, 0.024, 28), m.terrazzo, 0, h - 0.012, 0, shadows);
  top.userData.isDeskSurface = true;

  // Decorative art book & ceramic bowl
  const b1 = addMesh(group, new THREE.BoxGeometry(0.16, 0.018, 0.12), new THREE.MeshStandardMaterial({ color: '#2f4858', roughness: 0.7 }), -0.05, h + 0.009, 0.02, shadows);
  b1.rotation.y = 0.22;
  const b2 = addMesh(group, new THREE.BoxGeometry(0.13, 0.014, 0.1), new THREE.MeshStandardMaterial({ color: '#d4a373', roughness: 0.75 }), -0.05, h + 0.025, 0.02, shadows);
  b2.rotation.y = 0.08;
  addMesh(group, new THREE.CylinderGeometry(0.05, 0.032, 0.035, 16), m.ceramic, 0.1, h + 0.0175, -0.04, shadows);

  return group;
}

/** Architectural ceramic planter with multi-stem indoor ficus/olive plant. */
export function buildModernPlant(shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();

  // Matte ceramic tapered planter
  addMesh(group, new THREE.CylinderGeometry(0.145, 0.11, 0.24, 20), m.ceramic, 0, 0.12, 0, shadows);
  addMesh(group, new THREE.CylinderGeometry(0.13, 0.13, 0.01, 16), m.soil, 0, 0.23, 0, false);

  // Three organic woody stems
  const stemMat = new THREE.MeshStandardMaterial({ color: '#5c4433', roughness: 0.85 });
  const stems: [number, number, number, number, number][] = [
    [0, 0.42, 0, 0.05, 0.04],
    [0.03, 0.36, 0.02, -0.18, 0.12],
    [-0.03, 0.34, -0.02, 0.16, -0.15],
  ];
  for (const [x, h, z, rx, rz] of stems) {
    const stem = addMesh(group, new THREE.CylinderGeometry(0.007, 0.013, h, 8), stemMat, x, 0.22 + h / 2, z, shadows);
    stem.rotation.set(rx, 0, rz);
  }

  // Layered architectural leaf clusters
  const leaves: [number, number, number, number, boolean][] = [
    [0, 0.66, 0, 0.12, false],
    [0.08, 0.56, 0.06, 0.1, true],
    [-0.09, 0.54, -0.05, 0.105, false],
    [0.05, 0.48, -0.08, 0.09, true],
    [-0.06, 0.61, 0.07, 0.095, true],
    [0.02, 0.73, -0.02, 0.085, true],
    [-0.04, 0.44, 0.06, 0.085, false],
  ];
  for (const [lx, ly, lz, r, light] of leaves) {
    const cluster = addMesh(group, new THREE.DodecahedronGeometry(r, 1), light ? m.leafLight : m.leafDark, lx, ly, lz, shadows);
    cluster.scale.set(1.15, 0.72, 1.0);
    cluster.rotation.set(lx * 3, ly * 2, lz * 3);
  }

  return group;
}

/** Minimalist matte black & brass floor lamp with glowing warm linen drum shade. */
export function buildModernFloorLamp(shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  // Weighted marble/matte base
  addMesh(group, new THREE.CylinderGeometry(0.11, 0.12, 0.022, 20), m.matteBlack, 0, 0.011, 0, shadows);
  // Slender brushed brass stem
  addMesh(group, new THREE.CylinderGeometry(0.01, 0.012, 1.15, 12), m.brass, 0, 0.585, 0, shadows);
  // Warm linen drum shade
  const shade = addMesh(group, new THREE.CylinderGeometry(0.13, 0.15, 0.22, 24, 1, false), m.lampGlow, 0, 1.2, 0, false);
  shade.castShadow = false;
  // Brass top & bottom rings on shade
  addMesh(group, new THREE.TorusGeometry(0.13, 0.005, 8, 24), m.brass, 0, 1.31, 0, false).rotation.x = Math.PI / 2;
  addMesh(group, new THREE.TorusGeometry(0.15, 0.005, 8, 24), m.brass, 0, 1.09, 0, false).rotation.x = Math.PI / 2;
  return group;
}

/** Honed marble/terrazzo specialty cafe bistro table with brass rim & bronze pedestal. */
export function buildCafeTable(decor: DecorDef, shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const w = decor.box?.w ?? 1.05;
  const d = decor.box?.d ?? 0.85;
  const topThick = 0.026;
  const topCenterY = DESK_SURFACE_Y - topThick / 2;

  // Honed terrazzo/marble tabletop
  const top = addMesh(group, new THREE.BoxGeometry(w, topThick, d), m.terrazzo, 0, topCenterY, 0, shadows);
  top.userData.isDeskSurface = true;
  // Subtle brass edge frame
  addMesh(group, new THREE.BoxGeometry(w + 0.012, 0.014, d + 0.012), m.brass, 0, topCenterY - 0.008, 0, shadows);

  // Sculpted matte black steel pedestal column & weighted base
  const colH = topCenterY - topThick / 2 - 0.022;
  addMesh(group, new THREE.CylinderGeometry(0.036, 0.044, colH, 16), m.matteBlack, 0, 0.022 + colH / 2, 0, shadows);
  addMesh(group, new THREE.CylinderGeometry(0.2, 0.22, 0.022, 22), m.matteBlack, 0, 0.011, 0, shadows);
  addMesh(group, new THREE.CylinderGeometry(0.048, 0.048, 0.014, 16), m.brass, 0, 0.029, 0, false);

  // Tiny minimalist ceramic bud vase with eucalyptus sprig in the center
  addMesh(group, new THREE.CylinderGeometry(0.014, 0.022, 0.062, 12), m.ceramic, 0, DESK_SURFACE_Y + 0.031, 0, shadows);
  const sprig = addMesh(group, new THREE.DodecahedronGeometry(0.026, 0), m.leafLight, 0.006, DESK_SURFACE_Y + 0.075, 0, false);
  sprig.scale.set(0.8, 1.3, 0.8);

  return group;
}

/** Warm bentwood oak & sage/terracotta bistro cafe chair (seat surface at y = 0.23). */
export function buildCafeChair(shadows: boolean, tint?: string): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const cushionMat = new THREE.MeshStandardMaterial({ color: tint ?? '#6f8572', roughness: 0.88 });
  const seatY = 0.215;

  // Four warm oak tapered legs
  const legGeo = new THREE.CylinderGeometry(0.011, 0.009, 0.22, 10);
  const legs: [number, number, number, number][] = [
    [-0.115, -0.11, 0.06, -0.06],
    [0.115, -0.11, -0.06, -0.06],
    [-0.115, 0.11, 0.06, 0.06],
    [0.115, 0.11, -0.06, 0.06],
  ];
  for (const [lx, lz, rz, rx] of legs) {
    const leg = addMesh(group, legGeo, m.oak, lx, 0.108, lz, shadows);
    leg.rotation.set(rx, 0, rz);
  }
  // Round bentwood oak seat + plush cushion
  addMesh(group, new THREE.CylinderGeometry(0.155, 0.15, 0.018, 22), m.oak, 0, seatY - 0.006, 0, shadows);
  addMesh(group, new THREE.CylinderGeometry(0.142, 0.145, 0.02, 22), cushionMat, 0, seatY + 0.006, 0, shadows);

  // Curved bentwood wishbone backrest (-Z)
  for (const sx of [-1, 1]) {
    const stile = addMesh(group, new THREE.CylinderGeometry(0.009, 0.01, 0.23, 8), m.oak, sx * 0.105, 0.31, -0.125, shadows);
    stile.rotation.x = -0.14;
  }
  const rail = addMesh(group, new THREE.TorusGeometry(0.13, 0.014, 10, 20, Math.PI * 0.72), m.oak, 0, 0.4, -0.04, shadows);
  rail.rotation.x = Math.PI / 2;
  rail.rotation.z = Math.PI * 0.64;

  return group;
}

/** Long specialty cafe study bar counter with terrazzo top at y = 0.52 and brass footrest. */
export function buildCafeBarCounter(decor: DecorDef, shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const w = decor.box?.w ?? 3.4;
  const d = decor.box?.d ?? 0.48;
  const topY = 0.52;

  // Terrazzo top (tagged for DeskProps)
  const top = addMesh(group, new THREE.BoxGeometry(w, 0.032, d), m.terrazzo, 0, topY - 0.016, 0, shadows);
  top.userData.isDeskSurface = true;

  // Fluted oak back panel & side gables
  addMesh(group, new THREE.BoxGeometry(w - 0.08, topY - 0.032, 0.045), m.oak, 0, (topY - 0.032) / 2, -d / 2 + 0.04, shadows);
  for (const sx of [-1, 1]) {
    addMesh(group, new THREE.BoxGeometry(0.045, topY - 0.032, d - 0.04), m.oak, sx * (w / 2 - 0.025), (topY - 0.032) / 2, 0, shadows);
  }
  // Brushed brass footrest bar along the sitter side (+Z)
  addMesh(group, new THREE.CylinderGeometry(0.01, 0.01, w - 0.12, 10), m.brass, 0, 0.13, d / 2 - 0.06, shadows).rotation.z = Math.PI / 2;

  return group;
}

/** Modern cafe bar stool with cushioned seat at y = 0.36 and brass footrest ring. */
export function buildCafeBarStool(shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const seatY = 0.345; // Top of cushion at 0.36

  const legGeo = new THREE.CylinderGeometry(0.009, 0.008, 0.35, 8);
  const legPos: [number, number, number, number][] = [
    [-0.1, -0.1, 0.06, -0.06],
    [0.1, -0.1, -0.06, -0.06],
    [-0.1, 0.1, 0.06, 0.06],
    [0.1, 0.1, -0.06, 0.06],
  ];
  for (const [lx, lz, rz, rx] of legPos) {
    const leg = addMesh(group, legGeo, m.matteBlack, lx, 0.172, lz, shadows);
    leg.rotation.set(rx, 0, rz);
  }
  // Brass circular footrest ring
  addMesh(group, new THREE.TorusGeometry(0.11, 0.007, 8, 22), m.brass, 0, 0.12, 0, false).rotation.x = Math.PI / 2;
  // Oak base + warm leather seat pad
  addMesh(group, new THREE.CylinderGeometry(0.135, 0.13, 0.016, 20), m.oak, 0, seatY - 0.004, 0, shadows);
  addMesh(group, new THREE.CylinderGeometry(0.128, 0.13, 0.022, 20), m.leather, 0, seatY + 0.008, 0, shadows);
  // Low curved lumbar lip (-Z)
  const lip = addMesh(group, new THREE.BoxGeometry(0.2, 0.055, 0.018), m.oak, 0, seatY + 0.048, -0.118, shadows);
  lip.rotation.x = -0.18;

  return group;
}

/** Scandinavian dual-facing studio office workstation with acoustic screen & slim monitors. */
export function buildOfficeWorkstation(decor: DecorDef, shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const w = decor.box?.w ?? 1.32;
  const d = decor.box?.d ?? 1.12;
  const topThick = 0.026;
  const topCenterY = DESK_SURFACE_Y - topThick / 2;
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#eef0f3', roughness: 0.45, metalness: 0.05 });
  const slateFelt = new THREE.MeshStandardMaterial({ color: '#4d647d', roughness: 0.94 });
  const silverMat = new THREE.MeshStandardMaterial({ color: '#c8cdd4', roughness: 0.3, metalness: 0.72 });

  // Pale-oak tabletop (tagged for DeskProps)
  const top = addMesh(group, new THREE.BoxGeometry(w, topThick, d), m.oak, 0, topCenterY, 0, shadows);
  top.userData.isDeskSurface = true;

  // Clean matte white steel A-frame legs
  const legH = topCenterY - topThick / 2;
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - 0.06);
    addMesh(group, new THREE.BoxGeometry(0.024, legH, 0.024), whiteMat, x, legH / 2, -d / 2 + 0.08, shadows);
    addMesh(group, new THREE.BoxGeometry(0.024, legH, 0.024), whiteMat, x, legH / 2, d / 2 - 0.08, shadows);
    addMesh(group, new THREE.BoxGeometry(0.024, 0.018, d - 0.14), whiteMat, x, 0.009, 0, shadows);
  }
  // Center cable spine
  addMesh(group, new THREE.BoxGeometry(w - 0.12, 0.04, 0.06), whiteMat, 0, legH - 0.04, 0, shadows);

  // Center acoustic slate-blue divider running along X (separating north & south sitters)
  addMesh(group, new THREE.BoxGeometry(w - 0.12, 0.18, 0.02), slateFelt, 0, DESK_SURFACE_Y + 0.09, 0, shadows);

  // Two sleek floating studio monitors mounted cleanly near the center spine (facing -Z and +Z)
  let screenMat: THREE.MeshStandardMaterial;
  if (typeof document !== 'undefined') {
    const tex = laptopScreenTexture();
    screenMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: new THREE.Color('#9ec4f0'),
      emissiveIntensity: 0.52,
      roughness: 0.25,
    });
  } else {
    screenMat = new THREE.MeshStandardMaterial({ color: '#1b2433', emissive: '#3f7fbf', emissiveIntensity: 0.4 });
  }

  for (const sz of [-1, 1]) {
    const mx = -0.32 * sz; // Offset slightly to the sitter's left so laptop & drinks have open space!
    const mz = sz * 0.075;
    // Monitor stand post
    addMesh(group, new THREE.CylinderGeometry(0.008, 0.01, 0.14, 8), silverMat, mx, DESK_SURFACE_Y + 0.07, mz - sz * 0.02, shadows);
    // Slim monitor chassis
    addMesh(group, new THREE.BoxGeometry(0.28, 0.16, 0.012), m.matteBlack, mx, DESK_SURFACE_Y + 0.16, mz, shadows);
    const display = addMesh(group, new THREE.PlaneGeometry(0.264, 0.146), screenMat, mx, DESK_SURFACE_Y + 0.16, mz + sz * 0.007, false);
    if (sz < 0) display.rotation.y = Math.PI;
  }

  return group;
}

/** Ergonomic modern studio office task chair with 5-star caster base (seat at y = 0.23). */
export function buildOfficeChair(shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const meshFabric = new THREE.MeshStandardMaterial({ color: '#323842', roughness: 0.85 });
  const seatY = 0.215;

  // 5-star caster base
  addMesh(group, new THREE.CylinderGeometry(0.018, 0.02, 0.16, 10), m.matteBlack, 0, 0.125, 0, shadows);
  for (let i = 0; i < 5; i++) {
    const ang = (i / 5) * Math.PI * 2;
    const arm = addMesh(group, new THREE.BoxGeometry(0.02, 0.016, 0.145), m.matteBlack, Math.sin(ang) * 0.072, 0.036, Math.cos(ang) * 0.072, shadows);
    arm.rotation.y = ang;
    addMesh(group, new THREE.CylinderGeometry(0.014, 0.014, 0.016, 10), m.matteBlack, Math.sin(ang) * 0.14, 0.014, Math.cos(ang) * 0.14, false).rotation.z = Math.PI / 2;
  }

  // Contoured seat cushion
  addMesh(group, new THREE.BoxGeometry(0.28, 0.028, 0.27), meshFabric, 0, seatY, 0.01, shadows);
  // Slim armrests
  for (const sx of [-1, 1]) {
    addMesh(group, new THREE.BoxGeometry(0.016, 0.095, 0.02), m.matteBlack, sx * 0.145, seatY + 0.048, -0.02, shadows);
    addMesh(group, new THREE.BoxGeometry(0.026, 0.014, 0.14), m.matteBlack, sx * 0.145, seatY + 0.098, 0.01, shadows);
  }
  // Spine & breathable ergonomic backrest (-Z)
  const spine = addMesh(group, new THREE.BoxGeometry(0.036, 0.25, 0.018), m.matteBlack, 0, seatY + 0.12, -0.135, shadows);
  spine.rotation.x = -0.1;
  const back = addMesh(group, new THREE.BoxGeometry(0.26, 0.22, 0.022), meshFabric, 0, seatY + 0.19, -0.145, shadows);
  back.rotation.x = -0.1;

  return group;
}

/** Low modern Scandinavian pale-oak & matte-white office credenza storage unit. */
export function buildOfficeCredenza(decor: DecorDef, shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const w = decor.box?.w ?? 1.4;
  const d = decor.box?.d ?? 0.42;
  const h = 0.46;
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#eef0f3', roughness: 0.48 });

  // Tapered oak legs
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh(group, new THREE.CylinderGeometry(0.012, 0.009, 0.08, 8), m.oak, sx * (w / 2 - 0.08), 0.04, sz * (d / 2 - 0.06), shadows);
    }
  }
  // Cabinet body & oak top
  addMesh(group, new THREE.BoxGeometry(w, h - 0.1, d), whiteMat, 0, 0.08 + (h - 0.1) / 2, 0, shadows);
  const top = addMesh(group, new THREE.BoxGeometry(w + 0.02, 0.022, d + 0.02), m.oak, 0, h - 0.011, 0, shadows);
  top.userData.isDeskSurface = true;
  // Subtle door seam lines & brass pulls
  for (const dx of [-w / 4, w / 4]) {
    addMesh(group, new THREE.BoxGeometry(0.04, 0.008, 0.012), m.brass, dx, h - 0.075, d / 2 + 0.006, false);
  }
  return group;
}

/** Wall-mounted frameless architectural glass whiteboard with sticky notes. */
export function buildOfficeWhiteboard(shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const tex = typeof document !== 'undefined' ? whiteboardTexture() : null;
  const boardMat = new THREE.MeshStandardMaterial({
    ...(tex ? { map: tex } : { color: '#f5f7fa' }),
    roughness: 0.22,
    metalness: 0.05,
  });
  addMesh(group, new THREE.BoxGeometry(1.86, 1.0, 0.028), m.matteBlack, 0, 0.5, 0, shadows);
  addMesh(group, new THREE.BoxGeometry(1.8, 0.94, 0.014), boardMat, 0, 0.5, 0.016, false);
  // Slim marker tray
  addMesh(group, new THREE.BoxGeometry(0.65, 0.018, 0.055), m.matteBlack, 0, 0.01, 0.036, shadows);
  return group;
}

/** Minimalist matte-white & brushed steel office water dispenser. */
export function buildWaterCooler(shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f0f2f5', roughness: 0.4 });
  const waterBottle = new THREE.MeshStandardMaterial({
    color: '#8cc9e8',
    transparent: true,
    opacity: 0.45,
    roughness: 0.12,
  });
  addMesh(group, new THREE.BoxGeometry(0.28, 0.52, 0.28), whiteMat, 0, 0.26, 0, shadows);
  addMesh(group, new THREE.BoxGeometry(0.18, 0.14, 0.06), m.matteBlack, 0, 0.38, 0.12, false);
  addMesh(group, new THREE.CylinderGeometry(0.095, 0.095, 0.22, 18), waterBottle, 0, 0.63, 0, false);
  return group;
}

/** Long 6-seat communal walnut lounge study table with dual brass center lamps & leather pads. */
export function buildLoungeTable(decor: DecorDef, shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const w = decor.box?.w ?? 2.7;
  const d = decor.box?.d ?? 1.0;
  const topThick = 0.034;
  const topCenterY = DESK_SURFACE_Y - topThick / 2;

  const top = addMesh(group, new THREE.BoxGeometry(w, topThick, d), m.walnut, 0, topCenterY, 0, shadows);
  top.userData.isDeskSurface = true;

  // Architectural black steel trestle frame with brass crossbar accents
  const legH = topCenterY - topThick / 2;
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - 0.14);
    addMesh(group, new THREE.BoxGeometry(0.036, legH, 0.036), m.matteBlack, x, legH / 2, -d / 2 + 0.1, shadows);
    addMesh(group, new THREE.BoxGeometry(0.036, legH, 0.036), m.matteBlack, x, legH / 2, d / 2 - 0.1, shadows);
    addMesh(group, new THREE.BoxGeometry(0.034, 0.02, d - 0.18), m.matteBlack, x, 0.01, 0, shadows);
  }
  addMesh(group, new THREE.BoxGeometry(w - 0.28, 0.024, 0.024), m.brass, 0, 0.09, 0, shadows);

  // Two sleek brass architectural library lamps along the center spine
  for (const lx of [-0.45, 0.45]) {
    addMesh(group, new THREE.CylinderGeometry(0.035, 0.04, 0.012, 16), m.brass, lx, DESK_SURFACE_Y + 0.006, 0, shadows);
    addMesh(group, new THREE.CylinderGeometry(0.006, 0.006, 0.16, 10), m.brass, lx, DESK_SURFACE_Y + 0.088, 0, shadows);
    const shade = addMesh(group, new THREE.CylinderGeometry(0.068, 0.082, 0.06, 18), m.lampGlow, lx, DESK_SURFACE_Y + 0.18, 0, false);
    shade.castShadow = false;
    addMesh(group, new THREE.CylinderGeometry(0.07, 0.07, 0.008, 18), m.brass, lx, DESK_SURFACE_Y + 0.212, 0, false);
  }

  return group;
}

/** Modern cedar-slat & matte-black steel outdoor park study table (surface at y = 0.39). */
export function buildParkTable(decor: DecorDef, shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const w = decor.box?.w ?? 1.15;
  const d = decor.box?.d ?? 0.85;
  const topThick = 0.026;
  const topCenterY = DESK_SURFACE_Y - topThick / 2;

  // Invisible-seam solid cedar top (tagged for DeskProps) with decorative slat grooves
  const top = addMesh(group, new THREE.BoxGeometry(w, topThick, d), m.oak, 0, topCenterY, 0, shadows);
  top.userData.isDeskSurface = true;
  for (let i = -2; i <= 2; i++) {
    addMesh(group, new THREE.BoxGeometry(w + 0.004, 0.004, 0.008), m.walnut, 0, DESK_SURFACE_Y + 0.001, i * 0.14, false);
  }

  // Powder-coated charcoal steel sled legs
  const legH = topCenterY - topThick / 2;
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - 0.08);
    addMesh(group, new THREE.BoxGeometry(0.032, legH, 0.032), m.matteBlack, x, legH / 2, -d / 2 + 0.08, shadows);
    addMesh(group, new THREE.BoxGeometry(0.032, legH, 0.032), m.matteBlack, x, legH / 2, d / 2 - 0.08, shadows);
    addMesh(group, new THREE.BoxGeometry(0.032, 0.02, d - 0.14), m.matteBlack, x, 0.01, 0, shadows);
  }
  addMesh(group, new THREE.BoxGeometry(w - 0.18, 0.025, 0.025), m.matteBlack, 0, 0.12, 0, shadows);

  // Small solar warm-glow park lantern at the far-left edge
  addMesh(group, new THREE.CylinderGeometry(0.03, 0.032, 0.012, 12), m.matteBlack, -w / 2 + 0.1, DESK_SURFACE_Y + 0.006, 0, shadows);
  addMesh(group, new THREE.CylinderGeometry(0.024, 0.024, 0.055, 12), m.lampGlow, -w / 2 + 0.1, DESK_SURFACE_Y + 0.038, 0, false);
  addMesh(group, new THREE.CylinderGeometry(0.032, 0.032, 0.01, 12), m.matteBlack, -w / 2 + 0.1, DESK_SURFACE_Y + 0.07, 0, false);

  return group;
}

/** Modern cedar-slat & matte-black steel outdoor park bench (seat height y = 0.23). */
export function buildParkBench(shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const w = 0.92;
  const d = 0.28;
  const seatY = 0.218; // Top at 0.23

  addMesh(group, new THREE.BoxGeometry(w, 0.024, d), m.oak, 0, seatY, 0, shadows);
  for (const sx of [-1, 1]) {
    const x = sx * (w / 2 - 0.09);
    addMesh(group, new THREE.BoxGeometry(0.026, seatY - 0.01, d - 0.04), m.matteBlack, x, (seatY - 0.01) / 2, 0, shadows);
  }
  return group;
}

/** Sculpted multi-limb organic park tree with layered sunlit canopy clusters. */
export function buildParkTree(decor: DecorDef, shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: '#5e4330', roughness: 0.9 });
  const leafMid = new THREE.MeshStandardMaterial({ color: '#3b6e3f', roughness: 0.72 });
  const seed = Math.abs(Math.round(decor.x * 17 + decor.z * 31));
  const scaleVar = 0.92 + (seed % 5) * 0.05;

  // Tapered main trunk + root flare
  addMesh(group, new THREE.CylinderGeometry(0.075, 0.13, 0.95, 10), barkMat, 0, 0.475, 0, shadows);
  // Three angled upper limbs
  const limbs: [number, number, number, number, number][] = [
    [0.09, 0.95, 0.05, 0.28, -0.35],
    [-0.08, 0.98, -0.06, -0.25, 0.32],
    [0.02, 1.02, -0.08, -0.32, -0.1],
  ];
  for (const [lx, ly, lz, rx, rz] of limbs) {
    const limb = addMesh(group, new THREE.CylinderGeometry(0.032, 0.055, 0.45, 8), barkMat, lx, ly, lz, shadows);
    limb.rotation.set(rx, 0, rz);
  }

  // Layered organic canopy foliage clusters
  const clusters: [number, number, number, number, THREE.Material][] = [
    [0, 1.48, 0, 0.46, leafMid],
    [0.32, 1.28, 0.16, 0.34, m.leafLight],
    [-0.32, 1.32, -0.14, 0.36, m.leafDark],
    [0.12, 1.34, -0.3, 0.32, leafMid],
    [-0.18, 1.24, 0.28, 0.31, m.leafLight],
    [0.04, 1.72, -0.04, 0.32, m.leafLight],
  ];
  for (const [cx, cy, cz, r, mat] of clusters) {
    const puff = addMesh(group, new THREE.DodecahedronGeometry(r, 1), mat, cx, cy, cz, shadows);
    puff.scale.set(1.12, 0.82, 1.06);
  }

  group.scale.setScalar(scaleVar);
  return group;
}

/** Lush multi-cluster landscaped park shrub with tiny warm blossom dots. */
export function buildParkBush(shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  const blossom = new THREE.MeshStandardMaterial({ color: '#f2c89b', roughness: 0.65 });
  const puffs: [number, number, number, number, boolean][] = [
    [0, 0.18, 0, 0.22, false],
    [0.16, 0.14, 0.08, 0.16, true],
    [-0.15, 0.15, -0.06, 0.17, true],
    [0.04, 0.14, -0.15, 0.15, false],
  ];
  for (const [x, y, z, r, light] of puffs) {
    const p = addMesh(group, new THREE.DodecahedronGeometry(r, 1), light ? m.leafLight : m.leafDark, x, y, z, shadows);
    p.scale.set(1.1, 0.8, 1.1);
  }
  const blossoms: readonly [number, number, number][] = [
    [0.1, 0.28, 0.12],
    [-0.12, 0.26, 0.06],
    [0.04, 0.32, -0.08],
  ];
  for (const [bx, by, bz] of blossoms) {
    addMesh(group, new THREE.SphereGeometry(0.022, 6, 6), blossom, bx, by, bz, false);
  }
  return group;
}

/** Modern matte-black architectural garden lantern post. */
export function buildParkLamp(shadows: boolean): THREE.Group {
  const m = mats();
  const group = new THREE.Group();
  addMesh(group, new THREE.CylinderGeometry(0.055, 0.075, 0.04, 12), m.matteBlack, 0, 0.02, 0, shadows);
  addMesh(group, new THREE.CylinderGeometry(0.022, 0.026, 1.25, 10), m.matteBlack, 0, 0.645, 0, shadows);
  addMesh(group, new THREE.CylinderGeometry(0.065, 0.065, 0.16, 14), m.lampGlow, 0, 1.35, 0, false);
  addMesh(group, new THREE.CylinderGeometry(0.085, 0.085, 0.022, 14), m.matteBlack, 0, 1.44, 0, shadows);
  return group;
}

/** Dispatcher for modern procedural models. Returns null if kind is not a modern piece. */
export function buildModernProcedural(kind: string, decor: DecorDef, shadows: boolean): THREE.Group | null {
  switch (kind) {
    case 'modernDesk':
      return buildModernDesk(decor, shadows);
    case 'modernDoubleDesk':
      return buildModernDoubleDesk(decor, shadows);
    case 'modernChair':
      return buildModernChair(shadows, decor.tint);
    case 'modernBookshelf':
      return buildModernBookshelf(decor, shadows);
    case 'modernSofa':
      return buildModernSofa(decor, shadows);
    case 'modernArmchair':
      return buildModernArmchair(decor, shadows);
    case 'modernCoffeeTable':
      return buildModernCoffeeTable(decor, shadows);
    case 'modernPlant':
      return buildModernPlant(shadows);
    case 'modernFloorLamp':
      return buildModernFloorLamp(shadows);
    case 'cafeTable':
      return buildCafeTable(decor, shadows);
    case 'cafeChair':
      return buildCafeChair(shadows, decor.tint);
    case 'cafeBarCounter':
      return buildCafeBarCounter(decor, shadows);
    case 'cafeBarStool':
      return buildCafeBarStool(shadows);
    case 'officeWorkstation':
      return buildOfficeWorkstation(decor, shadows);
    case 'officeChair':
      return buildOfficeChair(shadows);
    case 'officeCredenza':
      return buildOfficeCredenza(decor, shadows);
    case 'officeWhiteboard':
      return buildOfficeWhiteboard(shadows);
    case 'waterCooler':
      return buildWaterCooler(shadows);
    case 'loungeTable':
      return buildLoungeTable(decor, shadows);
    case 'parkTable':
      return buildParkTable(decor, shadows);
    case 'parkBench':
      return buildParkBench(shadows);
    case 'parkTree':
      return buildParkTree(decor, shadows);
    case 'parkBush':
      return buildParkBush(shadows);
    case 'parkLamp':
      return buildParkLamp(shadows);
    default:
      return null;
  }
}
