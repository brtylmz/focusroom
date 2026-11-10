import { addDoor, type SceneModule } from './common.js';

export default {
  decorate(ctx) {
    addDoor(ctx);
    ctx.addPendantLamp(-3.6, -1.6, -0.1, '#ffd27a');
    ctx.addPendantLamp(3.6, -1.6, -0.1, '#ffd27a');
    ctx.addPendantLamp(5.4, 3.0, -0.1, '#ffc46b');
  },
} satisfies SceneModule;
