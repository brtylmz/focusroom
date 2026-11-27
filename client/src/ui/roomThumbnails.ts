import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ENVIRONMENTS, type EnvironmentId } from '@focusroom/shared';
import { buildEnvironment } from '../scenes/common.js';
import { loadSceneModule } from '../scenes/index.js';

interface CameraPreset {
  pos: [number, number, number];
  look: [number, number, number];
  fov?: number;
}

const CAMERA_PRESETS: Record<EnvironmentId, CameraPreset> = {
  library: { pos: [4.9, 2.05, 4.1], look: [-1.1, 0.55, -2.0], fov: 48 },
  cafe: { pos: [-4.8, 1.95, 3.9], look: [1.4, 0.55, -1.6], fov: 48 },
  park: { pos: [6.4, 2.85, 5.6], look: [-0.6, 0.45, -1.2], fov: 46 },
  office: { pos: [-5.8, 2.1, 4.7], look: [2.2, 0.55, -1.1], fov: 48 },
  lounge: { pos: [5.1, 2.0, 4.0], look: [-0.8, 0.65, -2.0], fov: 48 },
};

const WIDTH = 520;
const HEIGHT = 280;

const thumbnails = new Map<EnvironmentId, string>();
let pending: Promise<void> | null = null;

export function roomThumbnailFor(id: EnvironmentId): string | undefined {
  return thumbnails.get(id);
}

/** Renders crisp 3D architectural snapshots of all environments once and caches them as PNG data URLs. */
export function ensureRoomThumbnails(onEach?: (id: EnvironmentId, url: string) => void): Promise<void> {
  if (thumbnails.size === ENVIRONMENTS.length) {
    if (onEach) {
      for (const [id, url] of thumbnails) onEach(id, url);
    }
    return Promise.resolve();
  }
  if (!pending) {
    pending = renderAll(onEach).catch(() => {
      pending = null;
    });
  } else if (onEach) {
    return pending.then(() => {
      for (const [id, url] of thumbnails) onEach(id, url);
    });
  }
  return pending;
}

async function renderAll(onEach?: (id: EnvironmentId, url: string) => void): Promise<void> {
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(WIDTH, HEIGHT, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envMap = pmrem.fromScene(roomEnv, 0.04).texture;
  roomEnv.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(48, WIDTH / HEIGHT, 0.1, 120);

  try {
    for (const env of ENVIRONMENTS) {
      if (thumbnails.has(env.id)) continue;
      const mod = await loadSceneModule(env.id);
      const built = await buildEnvironment(env, 'medium', mod);
      built.scene.environment = envMap;
      built.scene.environmentIntensity = env.id === 'library' ? 0.35 : 0.45;
      // Hide floor seat indicator rings for clean architectural preview photos
      built.seats.group.visible = false;

      const preset = CAMERA_PRESETS[env.id];
      camera.fov = preset.fov ?? 48;
      camera.updateProjectionMatrix();
      camera.position.set(...preset.pos);
      camera.lookAt(...preset.look);

      renderer.render(built.scene, camera);
      const url = renderer.domElement.toDataURL('image/png');
      thumbnails.set(env.id, url);
      onEach?.(env.id, url);

      built.dispose();
    }
  } finally {
    envMap.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
}
