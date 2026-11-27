import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function cachedTexture(key: string, build: () => THREE.CanvasTexture): THREE.CanvasTexture {
  let tex = textureCache.get(key);
  if (!tex) {
    tex = build();
    textureCache.set(key, tex);
  }
  return tex;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2d canvas unavailable');
  return [canvas, ctx];
}

function finalize(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  colorSpace: THREE.ColorSpace = THREE.SRGBColorSpace,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = colorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Deterministic PRNG for procedural textures. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Warm oak architectural parquet plank floor texture. */
export function oakParquetTexture(repeatX = 6, repeatY = 4): THREE.CanvasTexture {
  return cachedTexture(`oak-parquet:${repeatX}:${repeatY}`, () => {
    const [canvas, ctx] = makeCanvas(512, 512);
    const rand = mulberry32(104729);
    ctx.fillStyle = '#8b6848';
    ctx.fillRect(0, 0, 512, 512);

    const rows = 8;
    const rowH = 512 / rows;
    const tones = ['#9a7450', '#8d6846', '#a47e58', '#835f3e', '#946f4b', '#7d5a3b'];

    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const offset = (r % 2) * 128 + (r % 3) * 42;
      for (let x = -256; x < 512; x += 256) {
        const px = x + (offset % 256);
        const base = tones[Math.floor(rand() * tones.length)]!;
        ctx.fillStyle = base;
        ctx.fillRect(px, y, 256, rowH);

        for (let g = 0; g < 18; g++) {
          const gy = y + rand() * rowH;
          ctx.fillStyle = rand() > 0.5 ? 'rgba(42, 24, 12, 0.08)' : 'rgba(255, 232, 198, 0.06)';
          ctx.fillRect(px, gy, 256, 1 + rand() * 2);
        }

        ctx.strokeStyle = 'rgba(35, 22, 12, 0.32)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px + 0.5, y + 0.5, 255, rowH - 1);
      }
    }
    return finalize(canvas, repeatX, repeatY);
  });
}

/** Rich dark walnut wood grain for modern study desks and shelving. */
export function walnutWoodTexture(repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  return cachedTexture(`walnut:${repeatX}:${repeatY}`, () => {
    const [canvas, ctx] = makeCanvas(256, 256);
    const rand = mulberry32(3319);
    ctx.fillStyle = '#5c402c';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) {
      const y = rand() * 256;
      ctx.fillStyle = rand() > 0.45 ? 'rgba(28, 16, 8, 0.14)' : 'rgba(182, 134, 92, 0.09)';
      ctx.fillRect(0, y, 256, 1 + rand() * 3.5);
    }
    return finalize(canvas, repeatX, repeatY);
  });
}

/** Light Nordic oak wood grain for wall slats, chairs, and office desks. */
export function lightOakTexture(repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  return cachedTexture(`light-oak:${repeatX}:${repeatY}`, () => {
    const [canvas, ctx] = makeCanvas(256, 256);
    const rand = mulberry32(8821);
    ctx.fillStyle = '#c59d70';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 70; i++) {
      const y = rand() * 256;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(92, 60, 32, 0.1)' : 'rgba(255, 240, 215, 0.1)';
      ctx.fillRect(0, y, 256, 1 + rand() * 3);
    }
    return finalize(canvas, repeatX, repeatY);
  });
}

/** Warm architectural plaster / limewash wall texture. */
export function plasterWallTexture(baseHex = '#e6dfd3', repeatX = 4, repeatY = 2): THREE.CanvasTexture {
  return cachedTexture(`plaster:${baseHex}:${repeatX}:${repeatY}`, () => {
    const [canvas, ctx] = makeCanvas(256, 256);
    const rand = mulberry32(5501);
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const r = 8 + rand() * 28;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(90,78,64,0.03)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    return finalize(canvas, repeatX, repeatY);
  });
}

/** Subtle woven textile rug texture. */
export function wovenRugTexture(): THREE.CanvasTexture {
  return cachedTexture('woven-rug', () => {
    const [canvas, ctx] = makeCanvas(256, 256);
    const rand = mulberry32(9912);
    ctx.fillStyle = '#cfc5b4';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(72, 62, 52, 0.25)';
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, 228, 228);
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, 208, 208);

    for (let y = 0; y < 256; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(65, 55, 45, 0.06)' : 'rgba(255, 250, 242, 0.07)';
      ctx.fillRect(0, y, 256, 2);
    }
    for (let x = 0; x < 256; x += 6) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(65, 55, 45, 0.05)' : 'rgba(255, 250, 242, 0.05)';
      ctx.fillRect(x, 0, 2, 256);
    }
    return finalize(canvas, 1, 1);
  });
}

/** Honed terrazzo / warm marble surface for countertops and Cafe flooring. */
export function terrazzoTexture(repeatX = 2, repeatY = 1): THREE.CanvasTexture {
  return cachedTexture(`terrazzo:${repeatX}:${repeatY}`, () => {
    const [canvas, ctx] = makeCanvas(256, 256);
    const rand = mulberry32(7741);
    ctx.fillStyle = '#ece6dc';
    ctx.fillRect(0, 0, 256, 256);
    const chips = ['#c8bba8', '#8d7b68', '#524b44', '#d8b998', '#a99e90'];
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = chips[Math.floor(rand() * chips.length)]!;
      const x = rand() * 256;
      const y = rand() * 256;
      const w = 2 + rand() * 6;
      const h = 2 + rand() * 5;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rand() * Math.PI);
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.restore();
    }
    return finalize(canvas, repeatX, repeatY);
  });
}

/** Calm evening / twilight cityscape backdrop for tall architectural library windows. */
export function twilightWindowTexture(): THREE.CanvasTexture {
  return cachedTexture('twilight-window', () => {
    const [canvas, ctx] = makeCanvas(256, 512);
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.45, '#1e293b');
    grad.addColorStop(0.75, '#3b4259');
    grad.addColorStop(0.92, '#6b5358');
    grad.addColorStop(1, '#26232e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    const rand = mulberry32(4219);
    for (let i = 0; i < 35; i++) {
      ctx.fillStyle = `rgba(255, 248, 230, ${0.25 + rand() * 0.55})`;
      ctx.fillRect(rand() * 256, rand() * 220, 1.5, 1.5);
    }

    ctx.fillStyle = '#151926';
    for (let x = 0; x < 256; x += 22) {
      const h = 70 + rand() * 110;
      const w = 16 + rand() * 14;
      ctx.fillRect(x, 512 - h, w, h);
      for (let wy = 512 - h + 10; wy < 495; wy += 10) {
        for (let wx = x + 3; wx < x + w - 4; wx += 5) {
          if (rand() > 0.68) {
            ctx.fillStyle = rand() > 0.3 ? 'rgba(255, 210, 130, 0.72)' : 'rgba(180, 215, 255, 0.45)';
            ctx.fillRect(wx, wy, 2.5, 4);
          }
        }
      }
      ctx.fillStyle = '#151926';
    }

    const mist = ctx.createLinearGradient(0, 380, 0, 512);
    mist.addColorStop(0, 'rgba(255, 190, 120, 0)');
    mist.addColorStop(1, 'rgba(255, 180, 110, 0.16)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 380, 256, 132);

    return finalize(canvas, 1, 1);
  });
}

/** Subtle study screen UI texture for seated laptops and studio monitors. */
export function laptopScreenTexture(): THREE.CanvasTexture {
  return cachedTexture('laptop-screen', () => {
    const [canvas, ctx] = makeCanvas(256, 160);
    ctx.fillStyle = '#141b26';
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = '#1b2433';
    ctx.fillRect(0, 0, 52, 160);
    ctx.fillStyle = '#202b3d';
    ctx.fillRect(0, 0, 256, 18);
    ctx.fillStyle = '#e56b6f';
    ctx.fillRect(8, 7, 4, 4);
    ctx.fillStyle = '#f4c95d';
    ctx.fillRect(16, 7, 4, 4);
    ctx.fillStyle = '#6ec498';
    ctx.fillRect(24, 7, 4, 4);
    const colors = ['#7aa2f7', '#9ece6a', '#c0caf5', '#e0af68', '#565f89'];
    for (let i = 0; i < 11; i++) {
      ctx.fillStyle = colors[i % colors.length]!;
      const indent = (i % 3) * 12;
      const len = 45 + ((i * 37) % 110);
      ctx.fillRect(66 + indent, 30 + i * 10, len, 4);
    }
    return finalize(canvas, 1, 1);
  });
}

/** Sunlit warm morning garden/street backdrop for Cafe windows. */
export function daylightWindowTexture(): THREE.CanvasTexture {
  return cachedTexture('daylight-window', () => {
    const [canvas, ctx] = makeCanvas(256, 512);
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#a8d0e6');
    grad.addColorStop(0.45, '#d8e9f0');
    grad.addColorStop(0.75, '#f6e7cb');
    grad.addColorStop(1, '#d8c5a8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 512);

    const rand = mulberry32(6133);
    ctx.fillStyle = 'rgba(225, 206, 184, 0.72)';
    for (let x = 0; x < 256; x += 48) {
      const h = 110 + rand() * 80;
      ctx.fillRect(x, 512 - h, 42, h);
    }
    for (let i = 0; i < 18; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(116, 152, 102, 0.55)' : 'rgba(145, 176, 118, 0.45)';
      ctx.beginPath();
      ctx.arc(rand() * 256, 370 + rand() * 130, 26 + rand() * 34, 0, Math.PI * 2);
      ctx.fill();
    }
    const beam = ctx.createLinearGradient(0, 0, 256, 420);
    beam.addColorStop(0, 'rgba(255, 245, 214, 0.38)');
    beam.addColorStop(1, 'rgba(255, 245, 214, 0)');
    ctx.fillStyle = beam;
    ctx.fillRect(0, 0, 256, 420);

    return finalize(canvas, 1, 1);
  });
}

/** Bright crisp daytime modern skyline for Office glass curtain walls. */
export function daylightSkylineTexture(): THREE.CanvasTexture {
  return cachedTexture('daylight-skyline', () => {
    const [canvas, ctx] = makeCanvas(512, 256);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#8ec2e6');
    grad.addColorStop(0.55, '#cfe4f2');
    grad.addColorStop(0.85, '#eef3f7');
    grad.addColorStop(1, '#d7dfe6');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    const rand = mulberry32(9017);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.ellipse(rand() * 512, 40 + rand() * 75, 36 + rand() * 48, 12 + rand() * 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let x = 0; x < 512; x += 28) {
      const h = 45 + rand() * 95;
      const w = 20 + rand() * 18;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(155, 178, 198, 0.6)' : 'rgba(130, 154, 176, 0.55)';
      ctx.fillRect(x, 256 - h, w, h);
      ctx.fillStyle = 'rgba(240, 248, 255, 0.35)';
      for (let wy = 256 - h + 6; wy < 248; wy += 8) {
        ctx.fillRect(x + 3, wy, w - 6, 3);
      }
    }
    return finalize(canvas, 1, 1);
  });
}

/** Subtle architectural polished concrete / microcement floor for modern Office. */
export function concreteFloorTexture(repeatX = 6, repeatY = 5): THREE.CanvasTexture {
  return cachedTexture(`concrete:${repeatX}:${repeatY}`, () => {
    const [canvas, ctx] = makeCanvas(256, 256);
    const rand = mulberry32(2843);
    ctx.fillStyle = '#d4d8dd';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 450; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(85,95,110,0.05)';
      ctx.beginPath();
      ctx.arc(rand() * 256, rand() * 256, 6 + rand() * 24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(110, 118, 128, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0.5, 0.5, 127, 127);
    ctx.strokeRect(128.5, 0.5, 127, 127);
    ctx.strokeRect(0.5, 128.5, 127, 127);
    ctx.strokeRect(128.5, 128.5, 127, 127);
    return finalize(canvas, repeatX, repeatY);
  });
}

/** Minimalist specialty coffee shop menu board texture. */
export function cafeMenuBoardTexture(): THREE.CanvasTexture {
  return cachedTexture('cafe-menu-board', () => {
    const [canvas, ctx] = makeCanvas(512, 256);
    ctx.fillStyle = '#232629';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#c8a25a';
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, 488, 232);

    ctx.fillStyle = '#f2e8d8';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('FOCUS ROASTERY', 256, 54);

    ctx.fillStyle = '#c8a25a';
    ctx.fillRect(156, 66, 200, 2);

    ctx.font = '18px system-ui, sans-serif';
    ctx.textAlign = 'left';
    const leftItems = ['ESPRESSO', 'FLAT WHITE', 'FILTER COFFEE', 'MATCHA LATTE'];
    const rightItems = ['TURKISH TEA', 'CHAI LATTE', 'CROISSANT', 'CHEESECAKE'];
    ctx.fillStyle = '#e6dfd3';
    leftItems.forEach((item, i) => {
      ctx.fillText(item, 48, 108 + i * 34);
    });
    rightItems.forEach((item, i) => {
      ctx.fillText(item, 290, 108 + i * 34);
    });
    return finalize(canvas, 1, 1);
  });
}

/** Clean studio whiteboard with subtle roadmap boxes & sticky notes. */
export function whiteboardTexture(): THREE.CanvasTexture {
  return cachedTexture('office-whiteboard', () => {
    const [canvas, ctx] = makeCanvas(512, 256);
    ctx.fillStyle = '#f5f7fa';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = 'rgba(130, 145, 165, 0.25)';
    for (let y = 24; y < 240; y += 24) {
      for (let x = 24; x < 490; x += 24) ctx.fillRect(x, y, 2, 2);
    }
    ctx.strokeStyle = '#3b6ea5';
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 52, 110, 56);
    ctx.strokeRect(202, 52, 110, 56);
    ctx.strokeRect(356, 52, 110, 56);
    ctx.beginPath();
    ctx.moveTo(158, 80);
    ctx.lineTo(202, 80);
    ctx.moveTo(312, 80);
    ctx.lineTo(356, 80);
    ctx.stroke();

    const stickies: [number, number, string][] = [
      [56, 146, '#f6d57a'],
      [112, 150, '#f4a99b'],
      [170, 144, '#9dd6b8'],
      [250, 148, '#a6c8ee'],
      [308, 145, '#f6d57a'],
    ];
    for (const [x, y, c] of stickies) {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, 42, 42);
    }
    return finalize(canvas, 1, 1);
  });
}

/** Sunlit natural meadow grass texture for the Park courtyard. */
export function grassTexture(repeatX = 10, repeatY = 8): THREE.CanvasTexture {
  return cachedTexture(`grass:${repeatX}:${repeatY}`, () => {
    const [canvas, ctx] = makeCanvas(256, 256);
    const rand = mulberry32(7103);
    ctx.fillStyle = '#6da358';
    ctx.fillRect(0, 0, 256, 256);
    const tones = ['#5e944b', '#7ab064', '#659c52', '#82b56b', '#578a45'];
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = tones[Math.floor(rand() * tones.length)]!;
      const x = rand() * 256;
      const y = rand() * 256;
      ctx.fillRect(x, y, 2 + rand() * 5, 2 + rand() * 9);
    }
    return finalize(canvas, repeatX, repeatY);
  });
}

/** Warm travertine / limestone flagstone walkway texture for the Park. */
export function stonePathTexture(repeatX = 2, repeatY = 8): THREE.CanvasTexture {
  return cachedTexture(`stone-path:${repeatX}:${repeatY}`, () => {
    const [canvas, ctx] = makeCanvas(256, 256);
    const rand = mulberry32(4877);
    ctx.fillStyle = '#cfc4b0';
    ctx.fillRect(0, 0, 256, 256);
    const stones = ['#ddd3c0', '#d4c8b3', '#e2d9c8', '#c8bba5'];
    const rows = 4;
    const rh = 256 / rows;
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * 64;
      for (let x = -128; x < 256; x += 128) {
        const px = x + offset;
        ctx.fillStyle = stones[Math.floor(rand() * stones.length)]!;
        ctx.fillRect(px + 2, r * rh + 2, 124, rh - 4);
      }
    }
    return finalize(canvas, repeatX, repeatY);
  });
}
