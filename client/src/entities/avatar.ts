import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import type { CharacterAppearance, StudyMode } from '@focusroom/shared';
import { el } from '../ui/dom.js';
import { buildCharacterRig, type CharacterRig } from './characterRig.js';
import { AVATAR_HEIGHT, type AvatarState, type CharacterTemplate } from './characterTemplate.js';

export type PresenceStatus = StudyMode | 'standing';

const STATUS_CLASS: Record<PresenceStatus, string> = {
  focus: 'focus',
  break: 'break',
  idle: 'idle',
  standing: '',
};

const STAND_PELVIS_Y = 0.34;
const SIT_PELVIS_Y = 0.32;

function damp(current: number, target: number, lambda: number, dt: number): number {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
}

function disposeObject(root: THREE.Object3D): void {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) m.dispose();
  });
}

/** Articulated stylized 3D character with smooth procedural animations, name plate, and speech bubble. */
export class Avatar {
  readonly anchor = new THREE.Group();
  private readonly rig: CharacterRig;
  private readonly dot: HTMLSpanElement;
  private readonly goalEl: HTMLDivElement;
  private readonly goalText: HTMLSpanElement;
  private readonly nameplate: CSS2DObject;
  private readonly bubble: CSS2DObject;
  private readonly bubbleEl: HTMLDivElement;
  private state: AvatarState = 'idle';
  private presence: PresenceStatus = 'standing';
  private carrying = false;
  private clock = Math.random() * 10;
  private walkPhase = 0;
  private blinkTimer = 1.5 + Math.random() * 3.5;
  private blinkElapsed = -1;
  private bubbleLeft = 0;
  private away = false;
  private labelOpacity = 1;

  constructor(template: CharacterTemplate, nickname: string, appearance?: CharacterAppearance) {
    this.rig = buildCharacterRig(template.id, appearance);
    this.anchor.add(this.rig.root);

    this.dot = el('span', { class: 'dot' });
    const nameEl = el('div', { class: 'nameplate' }, [this.dot, nickname]);
    this.goalText = el('span');
    this.goalEl = el('div', { class: 'goal-tag' }, [el('span', { class: 'goal-dot' }), this.goalText]);
    this.goalEl.hidden = true;
    const tagWrap = el('div', { class: 'avatar-tag' }, [nameEl, this.goalEl]);
    this.nameplate = new CSS2DObject(tagWrap);
    this.nameplate.position.set(0, AVATAR_HEIGHT + 0.18, 0);
    this.anchor.add(this.nameplate);

    this.bubbleEl = el('div', { class: 'bubble' });
    this.bubble = new CSS2DObject(this.bubbleEl);
    this.bubble.visible = false;
    this.bubble.position.set(0, AVATAR_HEIGHT + 0.46, 0);
    this.anchor.add(this.bubble);

    this.applyPoseImmediate();
  }

  get position(): THREE.Vector3 {
    return this.anchor.position;
  }

  placeStanding(x: number, z: number, yaw: number): void {
    this.anchor.position.set(x, 0, z);
    this.anchor.rotation.y = yaw;
  }

  /** `seatY` is the seat surface height; the hips land cleanly on it when seated. */
  placeSeated(x: number, seatY: number, z: number, yaw: number): void {
    this.anchor.position.set(x, seatY - this.rig.sitHeight, z);
    this.anchor.rotation.y = yaw;
  }

  setState(next: AvatarState): void {
    this.state = next;
  }

  /** Raises both forearms to hold a serving tray (used by the room waiter). */
  setCarrying(carrying: boolean): void {
    this.carrying = carrying;
  }

  setPresence(status: PresenceStatus): void {
    if (status === this.presence) return;
    if (this.presence !== 'standing') this.dot.classList.remove(STATUS_CLASS[this.presence]);
    if (STATUS_CLASS[status]) this.dot.classList.add(STATUS_CLASS[status]);
    this.presence = status;
  }

  setGoal(goal: string | null): void {
    const text = goal?.trim() ?? '';
    if (!text) {
      this.goalText.textContent = '';
      this.goalEl.hidden = true;
      return;
    }
    this.goalText.textContent = text;
    this.goalEl.hidden = false;
  }

  setAway(away: boolean): void {
    this.away = away;
    this.applyLabelOpacity();
  }

  setLabelOpacity(opacity: number): void {
    this.labelOpacity = opacity;
    this.applyLabelOpacity();
  }

  private applyLabelOpacity(): void {
    const value = String(this.labelOpacity * (this.away ? 0.5 : 1));
    this.nameplate.element.style.opacity = value;
    this.bubbleEl.style.opacity = value;
  }

  showBubble(text: string, durationMs: number): void {
    const content = text.trim();
    if (!content || durationMs <= 0) {
      this.bubbleEl.textContent = '';
      this.bubble.visible = false;
      this.bubbleLeft = 0;
      return;
    }
    this.bubbleEl.textContent = content;
    this.bubble.visible = true;
    this.bubbleLeft = durationMs;
  }

  setShadows(cast: boolean): void {
    this.rig.root.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.castShadow = cast;
        o.receiveShadow = cast;
      }
    });
  }

  update(dt: number): void {
    const step = Math.min(0.08, Math.max(0, dt));
    this.clock += step;
    this.updatePose(step, 12);
    this.updateBlink(step);

    if (this.bubbleLeft > 0) {
      this.bubbleLeft -= dt * 1000;
      if (this.bubbleLeft <= 0) {
        this.bubble.visible = false;
        this.bubbleLeft = 0;
        this.bubbleEl.textContent = '';
      }
    }
  }

  dispose(): void {
    disposeObject(this.rig.root);
    this.anchor.removeFromParent();
    this.nameplate.element.remove();
    this.bubble.element.remove();
  }

  private applyPoseImmediate(): void {
    this.updatePose(0.016, 1000);
  }

  private updateBlink(dt: number): void {
    const BLINK_DURATION = 0.14;
    if (this.blinkElapsed >= 0) {
      this.blinkElapsed += dt;
      const t = this.blinkElapsed / BLINK_DURATION;
      if (t >= 1) {
        this.blinkElapsed = -1;
        this.blinkTimer = 2.6 + Math.random() * 3.8;
        this.rig.eyeLeft.scale.y = 1;
        this.rig.eyeRight.scale.y = 1;
      } else {
        const closed = Math.sin(t * Math.PI);
        const sy = Math.max(0.1, 1 - closed * 0.9);
        this.rig.eyeLeft.scale.y = sy;
        this.rig.eyeRight.scale.y = sy;
      }
      return;
    }
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) this.blinkElapsed = 0;
  }

  private updatePose(dt: number, blend: number): void {
    const r = this.rig;
    const t = this.clock;
    const breath = Math.sin(t * 2.1);

    // Target joint values
    let pelvisY = STAND_PELVIS_Y;
    let pelvisRotZ = 0;
    let torsoRotX = 0;
    let torsoRotY = 0;
    let headRotX = 0;
    let headRotY = 0;
    let headRotZ = 0;

    let armLX = 0;
    let armLZ = 0.08;
    let forearmLX = -0.12;
    let armRX = 0;
    let armRZ = -0.08;
    let forearmRX = -0.12;

    let legLX = 0;
    let shinLX = 0;
    let legRX = 0;
    let shinRX = 0;

    if (this.state === 'walk') {
      this.walkPhase += dt * 7.8;
      const s = Math.sin(this.walkPhase);
      const c = Math.cos(this.walkPhase);

      pelvisY = STAND_PELVIS_Y + Math.abs(s) * 0.018;
      pelvisRotZ = s * 0.035;
      torsoRotX = 0.06;
      torsoRotY = -s * 0.09;
      headRotY = s * 0.05;
      headRotX = -0.02 + Math.abs(s) * 0.02;

      // Articulated stride with knee flexion on swing phase
      legLX = s * 0.56;
      shinLX = Math.max(0, -c) * 0.62 + 0.05;
      legRX = -s * 0.56;
      shinRX = Math.max(0, c) * 0.62 + 0.05;

      // Natural counter-swinging arms with bent elbows
      armLX = -s * 0.48;
      forearmLX = -0.25 - Math.max(0, s) * 0.35;
      armRX = s * 0.48;
      forearmRX = -0.25 - Math.max(0, -s) * 0.35;
    } else if (this.state === 'sit') {
      pelvisY = SIT_PELVIS_Y;
      legLX = -Math.PI * 0.48;
      shinLX = Math.PI * 0.48;
      legRX = -Math.PI * 0.48;
      shinRX = Math.PI * 0.48;

      if (this.presence === 'break') {
        // Relaxed break posture: upright, hands resting comfortably on lap, looking around softly
        torsoRotX = -0.03 + breath * 0.015;
        headRotY = Math.sin(t * 0.55) * 0.22;
        headRotX = -0.04 + Math.sin(t * 0.9) * 0.04;
        armLX = -0.45;
        armLZ = 0.14;
        forearmLX = -0.75;
        armRX = -0.45;
        armRZ = -0.14;
        forearmRX = -0.75;
      } else {
        // Studying / typing at the desk laptop!
        const typingSpeed = this.presence === 'focus' ? 9.5 : 4.2;
        const typeL = Math.sin(t * typingSpeed) * 0.055;
        const typeR = Math.cos(t * typingSpeed * 1.13) * 0.055;
        torsoRotX = 0.12 + breath * 0.012;
        headRotX = 0.16 + Math.sin(t * 0.8) * 0.03;
        headRotY = Math.sin(t * 0.45) * 0.08;

        armLX = -0.72 + typeL * 0.4;
        armLZ = 0.12;
        forearmLX = -0.78 + typeL;
        armRX = -0.72 + typeR * 0.4;
        armRZ = -0.12;
        forearmRX = -0.78 + typeR;
      }
    } else {
      // Standing idle: gentle breathing, subtle weight shift & curious head tilt
      pelvisY = STAND_PELVIS_Y + breath * 0.004;
      torsoRotX = breath * 0.015;
      headRotY = Math.sin(t * 0.45) * 0.16;
      headRotZ = Math.sin(t * 0.35 + 1) * 0.04;
      armLZ = 0.09 + breath * 0.015;
      armRZ = -0.09 - breath * 0.015;
      forearmLX = -0.14;
      forearmRX = -0.14;
    }

    // Waiter tray-carrying override: both forearms raised neatly under the tray
    if (this.carrying && this.state !== 'sit') {
      const sway = this.state === 'walk' ? Math.sin(this.walkPhase) * 0.04 : 0;
      armLX = -0.46 + sway;
      armLZ = -0.1;
      forearmLX = -1.08;
      armRX = -0.46 - sway;
      armRZ = 0.1;
      forearmRX = -1.08;
    }

    r.pelvis.position.y = damp(r.pelvis.position.y, pelvisY, blend, dt);
    r.pelvis.rotation.z = damp(r.pelvis.rotation.z, pelvisRotZ, blend, dt);
    r.torso.rotation.x = damp(r.torso.rotation.x, torsoRotX, blend, dt);
    r.torso.rotation.y = damp(r.torso.rotation.y, torsoRotY, blend, dt);
    r.head.rotation.x = damp(r.head.rotation.x, headRotX, blend, dt);
    r.head.rotation.y = damp(r.head.rotation.y, headRotY, blend, dt);
    r.head.rotation.z = damp(r.head.rotation.z, headRotZ, blend, dt);

    r.armL.rotation.x = damp(r.armL.rotation.x, armLX, blend, dt);
    r.armL.rotation.z = damp(r.armL.rotation.z, armLZ, blend, dt);
    r.forearmL.rotation.x = damp(r.forearmL.rotation.x, forearmLX, blend, dt);

    r.armR.rotation.x = damp(r.armR.rotation.x, armRX, blend, dt);
    r.armR.rotation.z = damp(r.armR.rotation.z, armRZ, blend, dt);
    r.forearmR.rotation.x = damp(r.forearmR.rotation.x, forearmRX, blend, dt);

    r.legL.rotation.x = damp(r.legL.rotation.x, legLX, blend, dt);
    r.shinL.rotation.x = damp(r.shinL.rotation.x, shinLX, blend, dt);
    r.legR.rotation.x = damp(r.legR.rotation.x, legRX, blend, dt);
    r.shinR.rotation.x = damp(r.shinR.rotation.x, shinRX, blend, dt);
  }
}
