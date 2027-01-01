import * as THREE from 'three';
import { MATCH } from '../config/match';

export function createPitchTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Apron border surround outside playing field lines
  ctx.fillStyle = '#0B1618';
  ctx.fillRect(0, 0, w, h);

  // Inner turf pad matches 105x68 inside a slightly larger UV plane (117x78)
  const padX = Math.round(((117 - 105) / 2 / 117) * w);
  const padY = Math.round(((78 - 68) / 2 / 78) * h);
  const fw = w - padX * 2;
  const fh = h - padY * 2;

  // Base dark synthetic apron track around turf
  ctx.fillStyle = '#112921';
  ctx.fillRect(padX * 0.35, padY * 0.35, w - padX * 0.7, h - padY * 0.7);

  // Alternating mowed stripes (18 stripes)
  const stripes = 18;
  const sw = fw / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1C6D3D' : '#23824A';
    ctx.fillRect(padX + i * sw, padY, sw + 0.5, fh);
  }

  // Subtle cross-cut bands for rich night stadium sheen
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let j = 0; j < 10; j += 2) {
    ctx.fillRect(padX, padY + (j * fh) / 10, fw, fh / 10);
  }

  // Regulation grass grain noise
  for (let i = 0; i < 2800; i++) {
    const gx = Math.random() * fw + padX;
    const gy = Math.random() * fh + padY;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(180,255,190,0.04)' : 'rgba(0,20,10,0.06)';
    ctx.fillRect(gx, gy, 2, 1);
  }

  // Regulation white field lines
  const sx = fw / 105; // px per meter X
  const sy = fh / 68; // px per meter Z
  const lw = Math.max(2.5, sx * 0.16);
  ctx.strokeStyle = 'rgba(244, 250, 245, 0.92)';
  ctx.fillStyle = 'rgba(244, 250, 245, 0.92)';
  ctx.lineWidth = lw;

  // Outer touchline
  ctx.strokeRect(padX, padY, fw, fh);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(w / 2, padY);
  ctx.lineTo(w / 2, padY + fh);
  ctx.stroke();

  // Center circle (9.15m radius)
  ctx.beginPath();
  ctx.ellipse(w / 2, h / 2, 9.15 * sx, 9.15 * sy, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Center spot
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, lw * 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes (16.5m x 40.32m), 6-yard boxes (5.5m x 18.32m), spots & arcs
  const drawEnd = (dir: 1 | -1) => {
    const goalLineX = dir === -1 ? padX : padX + fw;
    const penDepth = 16.5 * sx;
    const penHalfH = (40.32 / 2) * sy;
    const sixDepth = 5.5 * sx;
    const sixHalfH = (18.32 / 2) * sy;
    const spotX = goalLineX - dir * 11 * sx;

    ctx.strokeRect(
      dir === -1 ? goalLineX : goalLineX - penDepth,
      h / 2 - penHalfH,
      penDepth,
      penHalfH * 2,
    );
    ctx.strokeRect(
      dir === -1 ? goalLineX : goalLineX - sixDepth,
      h / 2 - sixHalfH,
      sixDepth,
      sixHalfH * 2,
    );

    ctx.beginPath();
    ctx.arc(spotX, h / 2, lw * 1.25, 0, Math.PI * 2);
    ctx.fill();

    // Penalty arc outside the box
    const arcAng = Math.acos(5.5 / 9.15);
    ctx.beginPath();
    if (dir === -1) {
      ctx.ellipse(spotX, h / 2, 9.15 * sx, 9.15 * sy, 0, -arcAng, arcAng);
    } else {
      ctx.ellipse(
        spotX,
        h / 2,
        9.15 * sx,
        9.15 * sy,
        0,
        Math.PI - arcAng,
        Math.PI + arcAng,
      );
    }
    ctx.stroke();
  };

  drawEnd(-1);
  drawEnd(1);

  // Corner arcs
  const cr = 1.4 * sx;
  const corners: Array<[number, number, number, number]> = [
    [padX, padY, 0, Math.PI / 2],
    [padX + fw, padY, Math.PI / 2, Math.PI],
    [padX + fw, padY + fh, Math.PI, Math.PI * 1.5],
    [padX, padY + fh, Math.PI * 1.5, Math.PI * 2],
  ];
  for (const [cx, cy, a0, a1] of corners) {
    ctx.beginPath();
    ctx.arc(cx, cy, cr, a0, a1);
    ctx.stroke();
  }

  // Subtle purple/lime accent line framing the outer apron
  ctx.strokeStyle = 'rgba(139, 92, 246, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(padX * 0.45, padY * 0.45, w - padX * 0.9, h - padY * 0.9);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createScoreboardTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#120729');
  bg.addColorStop(0.5, '#090612');
  bg.addColorStop(1, '#260824');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Scanline accents
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 2);
  }

  // Top festival strip
  ctx.fillStyle = '#C6FF00';
  ctx.fillRect(0, 0, w, 12);

  // Header
  ctx.fillStyle = '#C6FF00';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${MATCH.venue}  •  ${MATCH.competition}`, w / 2, 62);

  // Left team pill
  ctx.fillStyle = 'rgba(139, 92, 246, 0.25)';
  ctx.strokeStyle = '#8B5CF6';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(54, 122, 310, 210, 28);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F6F4FF';
  ctx.font = '900 72px "Anton", Impact, sans-serif';
  ctx.fillText(MATCH.home.short, 209, 224);
  ctx.fillStyle = '#C6FF00';
  ctx.font = '700 26px "Space Grotesk", sans-serif';
  ctx.fillText(MATCH.home.name, 209, 278);

  // Right team pill
  ctx.fillStyle = 'rgba(255, 46, 147, 0.22)';
  ctx.strokeStyle = '#FF2E93';
  ctx.beginPath();
  ctx.roundRect(w - 364, 122, 310, 210, 28);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F6F4FF';
  ctx.font = '900 72px "Anton", Impact, sans-serif';
  ctx.fillText(MATCH.away.short, w - 209, 224);
  ctx.fillStyle = '#22D3EE';
  ctx.font = '700 26px "Space Grotesk", sans-serif';
  ctx.fillText(MATCH.away.name, w - 209, 278);

  // Score
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 132px "Anton", Impact, sans-serif';
  ctx.fillText(`${MATCH.mockScore.home} : ${MATCH.mockScore.away}`, w / 2, 250);

  // Clock badge
  ctx.fillStyle = '#C6FF00';
  ctx.beginPath();
  ctx.roundRect(w / 2 - 96, 288, 192, 54, 999);
  ctx.fill();
  ctx.fillStyle = '#07060D';
  ctx.font = '800 32px "JetBrains Mono", monospace';
  ctx.fillText(`● ${MATCH.mockClock}`, w / 2, 326);

  // Bottom hype bar
  const grad = ctx.createLinearGradient(0, h - 78, w, h - 78);
  grad.addColorStop(0, '#8B5CF6');
  grad.addColorStop(0.5, '#FF2E93');
  grad.addColorStop(1, '#C6FF00');
  ctx.fillStyle = grad;
  ctx.fillRect(0, h - 78, w, 78);
  ctx.fillStyle = '#07060D';
  ctx.font = '900 40px "Anton", Impact, sans-serif';
  ctx.fillText('SEATDROP  •  PICK YOUR SPOT  •  LOCKED IN', w / 2, h - 25);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

export function createRibbonTexture(): THREE.CanvasTexture {
  const w = 2048;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w * 0.5;
  canvas.height = h * 0.5;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(0.5, 0.5);

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#1B0C3C');
  grad.addColorStop(0.25, '#8B5CF6');
  grad.addColorStop(0.5, '#FF2E93');
  grad.addColorStop(0.75, '#C6FF00');
  grad.addColorStop(1, '#1B0C3C');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Dark contrast center strip
  ctx.fillStyle = 'rgba(7,6,13,0.68)';
  ctx.fillRect(0, 18, w, h - 36);

  const phrases = [
    'SEATDROP',
    'VORTEX FC',
    'PICK YOUR SPOT',
    'NEON UNITED',
    'PULSE ARENA',
    'LOCKED IN',
  ];
  const seg = w / phrases.length;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 58px "Anton", Impact, sans-serif';

  phrases.forEach((p, idx) => {
    const cx = seg * (idx + 0.5);
    ctx.fillStyle = idx % 3 === 0 ? '#C6FF00' : idx % 3 === 1 ? '#F6F4FF' : '#FF2E93';
    ctx.fillText(p, cx, h / 2 + 2);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

export function createVipGlassTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0D0B18';
  ctx.fillRect(0, 0, w, h);

  // 4 suites per tile
  const suites = 4;
  const sw = w / suites;
  for (let i = 0; i < suites; i++) {
    const x = i * sw;
    const g = ctx.createLinearGradient(0, 16, 0, h - 16);
    if (i % 2 === 0) {
      g.addColorStop(0, '#FFE4A0');
      g.addColorStop(0.28, '#53356E');
      g.addColorStop(1, '#1B132E');
    } else {
      g.addColorStop(0, '#D4B8FF');
      g.addColorStop(0.32, '#412361');
      g.addColorStop(1, '#171026');
    }
    ctx.fillStyle = g;
    ctx.fillRect(x + 8, 16, sw - 16, h - 32);

    // Subtle interior pendant glow
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 210, 110, 0.72)' : 'rgba(255, 70, 165, 0.45)';
    ctx.fillRect(x + 28, 22, sw - 56, 8);

    // Mullion lines
    ctx.fillStyle = '#090710';
    ctx.fillRect(x + sw * 0.5 - 2, 16, 4, h - 32);
    ctx.fillRect(x + 8, h * 0.65, sw - 16, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(9, 1);
  return tex;
}

export function createSkylineWindowTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0B0916';
  ctx.fillRect(0, 0, w, h);

  const colors = ['#8B5CF6', '#22D3EE', '#FFE4B5', '#FF2E93', '#C6FF00'];
  for (let y = 12; y < h - 12; y += 16) {
    for (let x = 10; x < w - 10; x += 14) {
      if (Math.random() > 0.58) {
        ctx.fillStyle =
          Math.random() > 0.84
            ? colors[Math.floor(Math.random() * colors.length)]
            : 'rgba(220, 215, 255, 0.35)';
        ctx.fillRect(x, y, 7, 5);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
