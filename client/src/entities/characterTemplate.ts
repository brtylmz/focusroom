import * as THREE from 'three';
import { CHARACTERS, type CharacterId } from '@focusroom/shared';
import { buildCharacterRig } from './characterRig.js';

/** Character height in scene units (one unit is about two metres, so this is about 1.75 m). */
export const AVATAR_HEIGHT = 0.875;

export type AvatarState = 'idle' | 'walk' | 'sit';

export interface CharacterTemplate {
  id: CharacterId;
  /** Preview mesh used by thumbnail generation (freshly rigged avatars are built per instance). */
  model: THREE.Group;
  /** Hip offset while seated, in scene units. Anchor y = seat height minus this value. */
  sitHeight: number;
}

const templates = new Map<CharacterId, Promise<CharacterTemplate>>();

export function loadCharacterTemplate(id: CharacterId): Promise<CharacterTemplate> {
  let pending = templates.get(id);
  if (!pending) {
    pending = Promise.resolve(buildTemplate(id));
    templates.set(id, pending);
  }
  return pending;
}

export function loadAllCharacterTemplates(): Promise<CharacterTemplate[]> {
  return Promise.all(CHARACTERS.map((c) => loadCharacterTemplate(c.id)));
}

function buildTemplate(id: CharacterId): CharacterTemplate {
  const rig = buildCharacterRig(id);
  return {
    id,
    model: rig.root,
    sitHeight: rig.sitHeight,
  };
}
