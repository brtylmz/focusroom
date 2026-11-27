import * as THREE from 'three';
import type { Accessory, CharacterAppearance, CharacterId, HairStyle, OutfitStyle } from '@focusroom/shared';

export type { Accessory, CharacterAppearance, HairStyle, OutfitStyle };

export interface CharacterPreset extends Omit<CharacterAppearance, 'outfit'> {
  outfit: OutfitStyle | 'waiter';
}

export const SKIN_PALETTE = ['#f5d6be', '#f0c8ad', '#e0b08d', '#c98e68', '#a86e4c', '#825034'] as const;
export const HAIR_COLOR_PALETTE = ['#1d1917', '#3a2318', '#6b4226', '#a67b4b', '#8a4c2d', '#d4b27a', '#4a5568', '#2e2228'] as const;
export const TOP_COLOR_PALETTE = [
  '#2f6f6d',
  '#c9644a',
  '#2e4052',
  '#d4a24c',
  '#5c7c63',
  '#7d5b8c',
  '#c45658',
  '#446d87',
  '#e6dfd3',
  '#2b3038',
] as const;
export const PANTS_COLOR_PALETTE = ['#2b323d', '#3a3f47', '#4a5568', '#3c4a3e', '#5e4b3c', '#8f7e6a'] as const;
export const SHOE_COLOR_PALETTE = ['#ece8e0', '#2b2826', '#4a3525', '#3c5878', '#b85c48'] as const;

export const HAIR_STYLE_OPTIONS: readonly { id: HairStyle; label: string }[] = [
  { id: 'parted', label: 'Yandan Ayrık' },
  { id: 'bob', label: 'Bob' },
  { id: 'bun', label: 'Topuz' },
  { id: 'ponytail', label: 'Atkuyruğu' },
  { id: 'crop', label: 'Kısa' },
  { id: 'curly', label: 'Kıvırcık' },
  { id: 'wavy', label: 'Dalgalı' },
  { id: 'beanie', label: 'Bere' },
];

export const OUTFIT_OPTIONS: readonly { id: OutfitStyle; label: string }[] = [
  { id: 'sweater', label: 'Kazak' },
  { id: 'hoodie', label: 'Kapüşonlu' },
  { id: 'cardigan', label: 'Hırka' },
  { id: 'turtleneck', label: 'Balıkçı Yaka' },
];

export const ACCESSORY_OPTIONS: readonly { id: Accessory; label: string }[] = [
  { id: 'none', label: 'Yok' },
  { id: 'glasses', label: 'Gözlük' },
  { id: 'headphones', label: 'Kulaklık' },
  { id: 'scarf', label: 'Atkı' },
];

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)]!;
}

export function defaultAppearance(): CharacterAppearance {
  return {
    skin: SKIN_PALETTE[0],
    hair: HAIR_COLOR_PALETTE[1],
    hairStyle: 'parted',
    top: TOP_COLOR_PALETTE[0],
    topAccent: '#ece6dc',
    pants: PANTS_COLOR_PALETTE[0],
    shoes: SHOE_COLOR_PALETTE[0],
    outfit: 'sweater',
    accessory: 'glasses',
  };
}

export function randomAppearance(): CharacterAppearance {
  const top = pick(TOP_COLOR_PALETTE);
  const topAccent = top === '#e6dfd3' ? '#2b323d' : pick(['#f2ece1', '#d4a373', '#2b313a', '#e8e0d2'] as const);
  return {
    skin: pick(SKIN_PALETTE),
    hair: pick(HAIR_COLOR_PALETTE),
    hairStyle: pick(HAIR_STYLE_OPTIONS).id,
    top,
    topAccent,
    pants: pick(PANTS_COLOR_PALETTE),
    shoes: pick(SHOE_COLOR_PALETTE),
    outfit: pick(OUTFIT_OPTIONS).id,
    accessory: pick(ACCESSORY_OPTIONS).id,
  };
}

/** Articulated joint handles for smooth procedural skeletal animation. */
export interface CharacterRig {
  root: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  eyeLeft: THREE.Group;
  eyeRight: THREE.Group;
  armL: THREE.Group;
  forearmL: THREE.Group;
  armR: THREE.Group;
  forearmR: THREE.Group;
  legL: THREE.Group;
  shinL: THREE.Group;
  legR: THREE.Group;
  shinR: THREE.Group;
  /** Pelvis Y height when seated so hips sit flush on `seatY`. */
  sitHeight: number;
}

const PRESETS: Record<CharacterId, CharacterPreset> = {
  'character-a': {
    skin: '#f2ccb0',
    hair: '#2b221e',
    hairStyle: 'parted',
    top: '#2f6f6d',
    topAccent: '#e6dfd3',
    pants: '#2b323d',
    shoes: '#e8e4dc',
    outfit: 'sweater',
    accessory: 'glasses',
  },
  'character-b': {
    skin: '#e0b08d',
    hair: '#4a2e1f',
    hairStyle: 'bun',
    top: '#c9644a',
    topAccent: '#f2e8dc',
    pants: '#353942',
    shoes: '#302c2a',
    outfit: 'cardigan',
    accessory: 'none',
  },
  'character-c': {
    skin: '#f5d6be',
    hair: '#1f2228',
    hairStyle: 'crop',
    top: '#2e4052',
    topAccent: '#d4a373',
    pants: '#454952',
    shoes: '#dcd8d0',
    outfit: 'hoodie',
    accessory: 'headphones',
  },
  'character-d': {
    skin: '#c98e68',
    hair: '#211915',
    hairStyle: 'curly',
    top: '#d4a24c',
    topAccent: '#f4eee2',
    pants: '#2c3540',
    shoes: '#f0ece4',
    outfit: 'sweater',
    accessory: 'none',
  },
  'character-e': {
    skin: '#efd0b8',
    hair: '#6b4226',
    hairStyle: 'bob',
    top: '#5c7c63',
    topAccent: '#e8e0d2',
    pants: '#32383e',
    shoes: '#47362b',
    outfit: 'turtleneck',
    accessory: 'glasses',
  },
  'character-f': {
    skin: '#d8a480',
    hair: '#3a2318',
    hairStyle: 'beanie',
    top: '#d6824b',
    topAccent: '#2b313a',
    pants: '#2b303a',
    shoes: '#e5e1d8',
    outfit: 'hoodie',
    accessory: 'scarf',
  },
  'character-g': {
    skin: '#f4d3bc',
    hair: '#523426',
    hairStyle: 'ponytail',
    top: '#7d5b8c',
    topAccent: '#f2ebe3',
    pants: '#2f343d',
    shoes: '#ece8e0',
    outfit: 'sweater',
    accessory: 'headphones',
  },
  'character-h': {
    skin: '#9c6644',
    hair: '#1c1816',
    hairStyle: 'crop',
    top: '#534572',
    topAccent: '#dcd6e8',
    pants: '#282c34',
    shoes: '#d8d4cc',
    outfit: 'cardigan',
    accessory: 'glasses',
  },
  'character-i': {
    skin: '#f0c8ad',
    hair: '#8a4c2d',
    hairStyle: 'wavy',
    top: '#c45658',
    topAccent: '#f4ede4',
    pants: '#343b46',
    shoes: '#e6e2da',
    outfit: 'sweater',
    accessory: 'scarf',
  },
  'character-j': {
    skin: '#e4b795',
    hair: '#26211e',
    hairStyle: 'parted',
    top: '#3c5878',
    topAccent: '#e8e2d6',
    pants: '#2d3138',
    shoes: '#3a2e26',
    outfit: 'turtleneck',
    accessory: 'none',
  },
  'character-k': {
    skin: '#b87d56',
    hair: '#1d1917',
    hairStyle: 'curly',
    top: '#263a52',
    topAccent: '#c8a25a',
    pants: '#3a3f47',
    shoes: '#e8e4dc',
    outfit: 'hoodie',
    accessory: 'none',
  },
  'character-l': {
    skin: '#f3d1b7',
    hair: '#a67b4b',
    hairStyle: 'bun',
    top: '#6e8c5b',
    topAccent: '#f2ece1',
    pants: '#383d42',
    shoes: '#dfd9ce',
    outfit: 'cardigan',
    accessory: 'glasses',
  },
  'character-m': {
    skin: '#dca884',
    hair: '#2e2228',
    hairStyle: 'bob',
    top: '#8c69a8',
    topAccent: '#f0e8f4',
    pants: '#2c3038',
    shoes: '#ebe7df',
    outfit: 'turtleneck',
    accessory: 'none',
  },
  'character-n': {
    skin: '#f2cdb3',
    hair: '#4a3525',
    hairStyle: 'beanie',
    top: '#446d87',
    topAccent: '#e8e2d8',
    pants: '#2f353d',
    shoes: '#4a3b30',
    outfit: 'sweater',
    accessory: 'headphones',
  },
  'character-o': {
    skin: '#c48962',
    hair: '#231b16',
    hairStyle: 'ponytail',
    top: '#c99438',
    topAccent: '#f5efe4',
    pants: '#2b3038',
    shoes: '#ece8e0',
    outfit: 'cardigan',
    accessory: 'scarf',
  },
  'character-p': {
    skin: '#efd1ba',
    hair: '#322823',
    hairStyle: 'wavy',
    top: '#32827a',
    topAccent: '#edf2f0',
    pants: '#323740',
    shoes: '#e6e2da',
    outfit: 'hoodie',
    accessory: 'none',
  },
  'character-q': {
    skin: '#8f5b3c',
    hair: '#1a1716',
    hairStyle: 'parted',
    top: '#626d7a',
    topAccent: '#e6e2da',
    pants: '#262a30',
    shoes: '#dcd8d0',
    outfit: 'turtleneck',
    accessory: 'glasses',
  },
  // Waiter / Barista character
  'character-r': {
    skin: '#edc5a8',
    hair: '#2a201b',
    hairStyle: 'parted',
    top: '#f4f0e8',
    topAccent: '#2b3438',
    pants: '#22262c',
    shoes: '#24201e',
    outfit: 'waiter',
    accessory: 'none',
  },
};

function stdMat(color: string, roughness = 0.72, metalness = 0.04): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function addPart(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function buildHair(head: THREE.Group, style: HairStyle, hairMat: THREE.Material, accentColor: string): void {
  const hairGroup = new THREE.Group();
  head.add(hairGroup);

  if (style !== 'beanie') {
    // Base hair cap tilted backward so the front hairline stays above the eyebrows
    const cap = addPart(
      hairGroup,
      new THREE.SphereGeometry(0.117, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      hairMat,
      0,
      0.012,
      -0.012,
    );
    cap.scale.set(0.99, 1.01, 1.0);
    cap.rotation.x = -0.46;
  }

  switch (style) {
    case 'parted': {
      // Swept modern side-part bangs positioned cleanly above the eyebrows
      const sweepL = addPart(hairGroup, new THREE.SphereGeometry(0.056, 14, 12), hairMat, -0.04, 0.098, 0.042);
      sweepL.scale.set(1.25, 0.44, 0.78);
      sweepL.rotation.z = 0.18;
      const sweepR = addPart(hairGroup, new THREE.SphereGeometry(0.046, 14, 12), hairMat, 0.048, 0.095, 0.04);
      sweepR.scale.set(1.12, 0.42, 0.75);
      sweepR.rotation.z = -0.2;
      addPart(hairGroup, new THREE.BoxGeometry(0.195, 0.085, 0.08), hairMat, 0, 0.01, -0.068);
      break;
    }
    case 'bob': {
      // Sleek chin-length bob framing the face (opening centered on +Z)
      addPart(
        hairGroup,
        new THREE.CylinderGeometry(0.116, 0.124, 0.15, 18, 1, false, Math.PI * 0.34, Math.PI * 1.32),
        hairMat,
        0,
        -0.028,
        -0.018,
      );
      for (const sx of [-1, 1]) {
        const side = addPart(
          hairGroup,
          new THREE.CapsuleGeometry(0.032, 0.085, 6, 10),
          hairMat,
          sx * 0.104,
          -0.022,
          -0.012,
        );
        side.rotation.z = sx * -0.08;
      }
      const bang = addPart(hairGroup, new THREE.SphereGeometry(0.066, 14, 10), hairMat, -0.015, 0.098, 0.042);
      bang.scale.set(1.32, 0.38, 0.72);
      break;
    }
    case 'bun': {
      // Neat top/high bun with hair tie
      addPart(hairGroup, new THREE.SphereGeometry(0.052, 16, 12), hairMat, 0, 0.136, -0.038);
      const tie = addPart(hairGroup, new THREE.TorusGeometry(0.038, 0.008, 8, 16), stdMat(accentColor, 0.8), 0, 0.112, -0.028);
      tie.rotation.x = Math.PI / 2 - 0.3;
      const bang = addPart(hairGroup, new THREE.SphereGeometry(0.06, 12, 10), hairMat, 0, 0.097, 0.042);
      bang.scale.set(1.35, 0.38, 0.7);
      break;
    }
    case 'ponytail': {
      const tail = addPart(hairGroup, new THREE.CapsuleGeometry(0.036, 0.11, 8, 12), hairMat, 0, -0.015, -0.142);
      tail.rotation.x = 0.24;
      const tie = addPart(hairGroup, new THREE.TorusGeometry(0.032, 0.007, 8, 14), stdMat(accentColor, 0.8), 0, 0.048, -0.118);
      tie.rotation.x = 0.35;
      const bang = addPart(hairGroup, new THREE.SphereGeometry(0.06, 12, 10), hairMat, 0.018, 0.098, 0.042);
      bang.scale.set(1.28, 0.4, 0.72);
      break;
    }
    case 'crop': {
      // Clean textured short crop
      const top = addPart(hairGroup, new THREE.SphereGeometry(0.09, 16, 12), hairMat, 0, 0.094, -0.002);
      top.scale.set(1.04, 0.46, 1.0);
      break;
    }
    case 'curly': {
      // Soft voluminous curls kept above the brow line
      const puffs: [number, number, number, number][] = [
        [0, 0.122, 0.005, 0.06],
        [-0.068, 0.102, 0.01, 0.052],
        [0.068, 0.102, 0.01, 0.052],
        [-0.088, 0.052, -0.03, 0.048],
        [0.088, 0.052, -0.03, 0.048],
        [0, 0.09, -0.078, 0.058],
        [-0.058, 0.042, -0.088, 0.05],
        [0.058, 0.042, -0.088, 0.05],
        [0, 0.108, 0.048, 0.042],
      ];
      for (const [px, py, pz, r] of puffs) {
        addPart(hairGroup, new THREE.SphereGeometry(r, 12, 10), hairMat, px, py, pz);
      }
      break;
    }
    case 'wavy': {
      // Shoulder-length layered wavy hair
      for (const sx of [-1, 1]) {
        const strand = addPart(
          hairGroup,
          new THREE.CapsuleGeometry(0.035, 0.125, 6, 10),
          hairMat,
          sx * 0.104,
          -0.035,
          -0.02,
        );
        strand.rotation.z = sx * -0.1;
      }
      const backWave = addPart(hairGroup, new THREE.CapsuleGeometry(0.082, 0.1, 8, 12), hairMat, 0, -0.042, -0.068);
      backWave.scale.set(1.18, 1.0, 0.65);
      const bang = addPart(hairGroup, new THREE.SphereGeometry(0.062, 14, 10), hairMat, -0.02, 0.098, 0.042);
      bang.scale.set(1.3, 0.4, 0.74);
      break;
    }
    case 'beanie': {
      // Small nape hair tuft + cozy ribbed knit beanie angled cleanly on upper forehead
      const nape = addPart(hairGroup, new THREE.SphereGeometry(0.055, 12, 10), hairMat, 0, -0.02, -0.072);
      nape.scale.set(1.4, 0.7, 0.65);

      const beanieMat = stdMat(accentColor, 0.9);
      const dome = addPart(
        hairGroup,
        new THREE.SphereGeometry(0.12, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.48),
        beanieMat,
        0,
        0.038,
        -0.012,
      );
      dome.scale.set(1.0, 1.08, 1.02);
      dome.rotation.x = -0.26;
      const cuff = addPart(hairGroup, new THREE.TorusGeometry(0.114, 0.018, 10, 22), beanieMat, 0, 0.052, -0.01);
      cuff.rotation.x = Math.PI / 2 - 0.26;
      break;
    }
  }
}

function buildAccessories(head: THREE.Group, torso: THREE.Group, accessory: Accessory, accentColor: string): void {
  if (accessory === 'glasses') {
    const frameMat = stdMat('#262422', 0.3, 0.72);
    const lensMat = new THREE.MeshStandardMaterial({
      color: '#dceeff',
      transparent: true,
      opacity: 0.25,
      roughness: 0.1,
      metalness: 0.2,
    });
    for (const sx of [-1, 1]) {
      const rim = addPart(head, new THREE.TorusGeometry(0.026, 0.0036, 8, 18), frameMat, sx * 0.042, 0.006, 0.112);
      rim.rotation.y = sx * 0.14;
      const lens = addPart(head, new THREE.CircleGeometry(0.024, 16), lensMat, sx * 0.042, 0.006, 0.111);
      lens.rotation.y = sx * 0.14;
      const temple = addPart(head, new THREE.BoxGeometry(0.003, 0.004, 0.085), frameMat, sx * 0.072, 0.008, 0.068);
      temple.rotation.y = sx * 0.12;
    }
    addPart(head, new THREE.BoxGeometry(0.026, 0.0035, 0.004), frameMat, 0, 0.008, 0.115);
  } else if (accessory === 'headphones') {
    const bandMat = stdMat('#24272c', 0.4, 0.45);
    const padMat = stdMat('#c8a25a', 0.35, 0.65);
    const band = addPart(head, new THREE.TorusGeometry(0.126, 0.009, 8, 24, Math.PI), bandMat, 0, 0.015, 0);
    band.rotation.z = 0;
    for (const sx of [-1, 1]) {
      const cup = addPart(head, new THREE.CylinderGeometry(0.032, 0.032, 0.022, 16), bandMat, sx * 0.124, 0.005, 0);
      cup.rotation.z = Math.PI / 2;
      const trim = addPart(head, new THREE.TorusGeometry(0.025, 0.004, 8, 16), padMat, sx * 0.135, 0.005, 0);
      trim.rotation.y = Math.PI / 2;
    }
  } else if (accessory === 'scarf') {
    const scarfMat = stdMat(accentColor, 0.92);
    const wrap = addPart(torso, new THREE.TorusGeometry(0.072, 0.024, 10, 20), scarfMat, 0, 0.255, 0.006);
    wrap.rotation.x = Math.PI / 2;
    const tail = addPart(torso, new THREE.BoxGeometry(0.042, 0.11, 0.02), scarfMat, 0.042, 0.195, 0.082);
    tail.rotation.z = -0.14;
  }
}

/** Builds a stylized, articulated modern 3D character of exact standing height ~0.875 units. */
export function buildCharacterRig(id: CharacterId, custom?: CharacterAppearance): CharacterRig {
  const preset: CharacterPreset = custom ? custom : PRESETS[id];
  const skinMat = stdMat(preset.skin, 0.65);
  const hairMat = stdMat(preset.hair, 0.72);
  const topMat = stdMat(preset.top, 0.82);
  const accentMat = stdMat(preset.topAccent, 0.78);
  const pantsMat = stdMat(preset.pants, 0.85);
  const shoeMat = stdMat(preset.shoes, 0.58);
  const soleMat = stdMat('#f2efe9', 0.7);
  const eyeMat = stdMat('#191a1f', 0.15, 0.1);
  const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const blushMat = new THREE.MeshStandardMaterial({
    color: '#e68c82',
    roughness: 0.8,
    transparent: true,
    opacity: 0.35,
  });

  const root = new THREE.Group();

  // Pelvis sits at y = 0.34 (standing leg length = 0.34)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.34, 0);
  root.add(pelvis);

  // Rounded hip block
  const hips = addPart(pelvis, new THREE.CapsuleGeometry(0.088, 0.04, 8, 14), pantsMat, 0, 0.01, 0);
  hips.scale.set(1.12, 0.85, 0.88);

  // Torso group pivoted at pelvis top
  const torso = new THREE.Group();
  torso.position.set(0, 0.02, 0);
  pelvis.add(torso);

  // Main upper body capsule (smooth stylized knit/jacket silhouette)
  const chest = addPart(torso, new THREE.CapsuleGeometry(0.094, 0.125, 10, 18), topMat, 0, 0.13, 0);
  chest.scale.set(1.08, 1.0, 0.82);

  // Outfit-specific details
  if (preset.outfit === 'waiter') {
    // Crisp barista/waiter apron + bow tie
    const apron = addPart(torso, new THREE.BoxGeometry(0.165, 0.2, 0.024), accentMat, 0, 0.08, 0.072);
    apron.scale.set(1, 1, 0.8);
    // Apron pocket
    addPart(torso, new THREE.BoxGeometry(0.095, 0.045, 0.012), stdMat('#394348', 0.85), 0, 0.045, 0.084);
    // Apron neck strap
    const strap = addPart(torso, new THREE.TorusGeometry(0.058, 0.007, 6, 16, Math.PI), accentMat, 0, 0.245, 0.022);
    strap.rotation.x = 0.4;
    // Neat bow tie
    const tieMat = stdMat('#8c2f39', 0.55);
    addPart(torso, new THREE.ConeGeometry(0.018, 0.028, 6), tieMat, -0.014, 0.238, 0.068).rotation.z = -Math.PI / 2;
    addPart(torso, new THREE.ConeGeometry(0.018, 0.028, 6), tieMat, 0.014, 0.238, 0.068).rotation.z = Math.PI / 2;
    addPart(torso, new THREE.SphereGeometry(0.009, 8, 8), tieMat, 0, 0.238, 0.07);
  } else if (preset.outfit === 'cardigan') {
    // Inner tee strip visible down center front
    addPart(torso, new THREE.BoxGeometry(0.068, 0.2, 0.018), accentMat, 0, 0.135, 0.072);
  } else if (preset.outfit === 'hoodie') {
    // Cozy hood resting behind neck + front drawstrings
    const hood = addPart(torso, new THREE.TorusGeometry(0.078, 0.028, 10, 18), topMat, 0, 0.245, -0.025);
    hood.rotation.x = Math.PI / 2 - 0.35;
    for (const sx of [-1, 1]) {
      addPart(torso, new THREE.CylinderGeometry(0.004, 0.004, 0.075, 6), accentMat, sx * 0.026, 0.19, 0.08);
    }
  } else if (preset.outfit === 'turtleneck') {
    addPart(torso, new THREE.CylinderGeometry(0.05, 0.056, 0.055, 14), topMat, 0, 0.258, 0);
  } else {
    // Sweater collar trim
    const collar = addPart(torso, new THREE.TorusGeometry(0.052, 0.012, 8, 16), accentMat, 0, 0.245, 0.004);
    collar.rotation.x = Math.PI / 2;
  }

  // Neck + Head group
  addPart(torso, new THREE.CylinderGeometry(0.036, 0.042, 0.055, 12), skinMat, 0, 0.265, 0);
  const head = new THREE.Group();
  head.position.set(0, 0.365, 0.004); // Center at y = 0.34 + 0.02 + 0.365 = 0.725
  torso.add(head);

  const cranium = addPart(head, new THREE.SphereGeometry(0.114, 24, 18), skinMat);
  cranium.scale.set(0.96, 1.03, 0.96);

  // Subtle ears
  for (const sx of [-1, 1]) {
    const ear = addPart(head, new THREE.SphereGeometry(0.022, 10, 8), skinMat, sx * 0.106, -0.005, -0.004);
    ear.scale.set(0.55, 1.0, 0.8);
  }

  // Expressive eyes (grouped so they can blink cleanly)
  const makeEye = (sx: number): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(sx * 0.04, 0.006, 0.102);
    addPart(g, new THREE.SphereGeometry(0.014, 12, 10), eyeMat);
    addPart(g, new THREE.SphereGeometry(0.0045, 8, 8), glintMat, 0.004, 0.005, 0.011);
    head.add(g);
    // Eyebrow
    const brow = addPart(head, new THREE.BoxGeometry(0.028, 0.006, 0.006), hairMat, sx * 0.04, 0.032, 0.104);
    brow.rotation.z = sx * -0.08;
    // Soft cheek blush
    const cheek = addPart(head, new THREE.CircleGeometry(0.016, 12), blushMat, sx * 0.062, -0.02, 0.095);
    cheek.rotation.y = sx * 0.38;
    return g;
  };
  const eyeLeft = makeEye(-1);
  const eyeRight = makeEye(1);

  // Subtle nose hint
  const nose = addPart(head, new THREE.SphereGeometry(0.011, 10, 8), skinMat, 0, -0.012, 0.108);
  nose.scale.set(0.85, 0.75, 0.9);

  // Hair & accessories
  buildHair(head, preset.hairStyle, hairMat, preset.topAccent);
  buildAccessories(head, torso, preset.accessory, preset.topAccent);

  // Articulated Arms (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand)
  const buildArm = (sx: number): { arm: THREE.Group; forearm: THREE.Group } => {
    const arm = new THREE.Group();
    arm.position.set(sx * 0.125, 0.215, 0);
    torso.add(arm);

    addPart(arm, new THREE.CapsuleGeometry(0.032, 0.075, 8, 12), topMat, 0, -0.055, 0);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.115, 0);
    arm.add(forearm);

    const sleeveMat = preset.outfit === 'waiter' ? topMat : topMat;
    addPart(forearm, new THREE.CapsuleGeometry(0.027, 0.065, 8, 12), sleeveMat, 0, -0.048, 0);
    // Hand
    addPart(forearm, new THREE.SphereGeometry(0.028, 12, 10), skinMat, 0, -0.105, 0.004);
    return { arm, forearm };
  };
  const { arm: armL, forearm: forearmL } = buildArm(-1);
  const { arm: armR, forearm: forearmR } = buildArm(1);

  // Articulated Legs (Hip -> Thigh -> Knee -> Shin -> Sneaker)
  const buildLeg = (sx: number): { leg: THREE.Group; shin: THREE.Group } => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.058, -0.015, 0);
    pelvis.add(leg);

    addPart(leg, new THREE.CapsuleGeometry(0.04, 0.09, 8, 12), pantsMat, 0, -0.075, 0);

    const shin = new THREE.Group();
    shin.position.set(0, -0.155, 0);
    leg.add(shin);

    addPart(shin, new THREE.CapsuleGeometry(0.034, 0.085, 8, 12), pantsMat, 0, -0.072, 0);
    // Modern sneaker (upper + crisp sole)
    const shoe = addPart(shin, new THREE.BoxGeometry(0.068, 0.04, 0.118), shoeMat, 0, -0.142, 0.022);
    shoe.scale.set(1, 0.95, 1);
    addPart(shin, new THREE.BoxGeometry(0.072, 0.016, 0.122), soleMat, 0, -0.162, 0.022);
    return { leg, shin };
  };
  const { leg: legL, shin: shinL } = buildLeg(-1);
  const { leg: legR, shin: shinR } = buildLeg(1);

  // Seated hip height: when seated, thighs extend forward so pelvis underside is ~0.045 below pelvis center.
  // Placing pelvis at y = 0.275 puts the seated underside right on seatY = 0.23!
  const sitHeight = 0.275;

  return {
    root,
    pelvis,
    torso,
    head,
    eyeLeft,
    eyeRight,
    armL,
    forearmL,
    armR,
    forearmR,
    legL,
    shinL,
    legR,
    shinR,
    sitHeight,
  };
}
