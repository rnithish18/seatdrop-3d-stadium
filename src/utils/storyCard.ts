import QRCode from 'qrcode';
import { MATCH } from '../config/match';
import { formatInr } from '../data/seats';
import { buildDemoQrPayload, type CollectibleStub } from '../data/collectibles';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Generates and downloads a 1080x1920 vertical story card PNG with the real Seat/VIP POV snapshot,
 * collectible metadata (no blockchain), and a clearly marked DEMO QR code.
 */
export async function generateStoryCardDataUrl(
  stub: CollectibleStub,
  avatar?: { jersey: string; accent: string; name: string },
): Promise<string> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Near-black neon gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#07060D');
  bg.addColorStop(0.38, '#190B36');
  bg.addColorStop(0.72, '#1A0A26');
  bg.addColorStop(1, '#07060D');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Soft radial glow blobs
  const glow1 = ctx.createRadialGradient(200, 320, 20, 200, 320, 520);
  glow1.addColorStop(0, 'rgba(139, 92, 246, 0.38)');
  glow1.addColorStop(1, 'rgba(139, 92, 246, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, W, H);

  const glow2 = ctx.createRadialGradient(880, 1460, 20, 880, 1460, 500);
  glow2.addColorStop(0, 'rgba(255, 46, 147, 0.32)');
  glow2.addColorStop(1, 'rgba(255, 46, 147, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, W, H);

  // Subtle scanlines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.028)';
  for (let y = 0; y < H; y += 8) {
    ctx.fillRect(0, y, W, 2);
  }

  // Outer card frame
  drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 48);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Top DEMO sticker pill
  drawRoundedRect(ctx, 84, 96, 440, 58, 29);
  ctx.fillStyle = '#C6FF00';
  ctx.fill();
  ctx.fillStyle = '#07060D';
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('DEMO TICKET • NOT VALID', 112, 125);

  // Rarity pill on right
  drawRoundedRect(ctx, W - 360, 96, 276, 58, 29);
  ctx.fillStyle = stub.rarityColor;
  ctx.fill();
  ctx.fillStyle = '#07060D';
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(stub.rarity, W - 222, 125);

  // Brand headline
  ctx.textAlign = 'left';
  ctx.fillStyle = '#F6F4FF';
  ctx.font = '900 132px "Anton", Impact, sans-serif';
  ctx.fillText(MATCH.brand, 84, 265);

  // Optional custom fan avatar badge on right (Main Character Poster)
  if (avatar) {
    ctx.beginPath();
    ctx.arc(W - 160, 265, 68, 0, Math.PI * 2);
    ctx.fillStyle = avatar.jersey;
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = avatar.accent;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#07060D';
    ctx.font = '800 44px "JetBrains Mono", monospace';
    ctx.fillText(avatar.name.slice(0, 2).toUpperCase(), W - 160, 268);
    ctx.textAlign = 'left';
  }

  ctx.fillStyle = '#A78BFA';
  ctx.font = '700 32px "JetBrains Mono", monospace';
  ctx.fillText(
    stub.eventTitle ?? `${MATCH.home.name}  VS  ${MATCH.away.name}`,
    88,
    355,
  );
  ctx.fillStyle = '#9E97B8';
  ctx.font = '600 24px "JetBrains Mono", monospace';
  const venueLine = stub.venueName
    ? `${stub.venueName} • ${stub.subtitle ?? 'DEMO'}`
    : stub.subtitle
      ? `${MATCH.venue} • ${stub.subtitle}`
      : `${MATCH.venue} • ${MATCH.dateLabel}`;
  ctx.fillText(venueLine, 88, 404);

  // Real Seat/VIP POV Snapshot Frame (16:9 area)
  const imgX = 84;
  const imgY = 468;
  const imgW = W - 168;
  const imgH = 540;

  ctx.save();
  drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 36);
  ctx.clip();

  if (stub.povSnapshot) {
    const img = await loadImage(stub.povSnapshot);
    if (img) {
      const scale = Math.max(imgW / img.width, imgH / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, imgX + (imgW - dw) / 2, imgY + (imgH - dh) / 2, dw, dh);
    } else {
      ctx.fillStyle = '#141026';
      ctx.fillRect(imgX, imgY, imgW, imgH);
    }
  } else {
    ctx.fillStyle = '#141026';
    ctx.fillRect(imgX, imgY, imgW, imgH);
    ctx.fillStyle = '#9E97B8';
    ctx.textAlign = 'center';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillText('LIVE 3D POV SNAPSHOT', W / 2, imgY + imgH / 2);
  }

  // Dark bottom vignette inside photo
  const vig = ctx.createLinearGradient(0, imgY + imgH - 180, 0, imgY + imgH);
  vig.addColorStop(0, 'rgba(7,6,13,0)');
  vig.addColorStop(1, 'rgba(7,6,13,0.88)');
  ctx.fillStyle = vig;
  ctx.fillRect(imgX, imgY + imgH - 180, imgW, 180);

  ctx.fillStyle = '#C6FF00';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(
    stub.isVip ? 'VIP SKYBOX VIEW' : 'THIS VIEW GOES HARD',
    imgX + 32,
    imgY + imgH - 42,
  );
  ctx.restore();

  // Neon frame around snapshot
  drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 36);
  const frameGrad = ctx.createLinearGradient(imgX, imgY, imgX + imgW, imgY + imgH);
  frameGrad.addColorStop(0, '#C6FF00');
  frameGrad.addColorStop(0.5, '#FF2E93');
  frameGrad.addColorStop(1, '#8B5CF6');
  ctx.strokeStyle = frameGrad;
  ctx.lineWidth = 6;
  ctx.stroke();

  // Details block
  const detY = 1072;
  drawRoundedRect(ctx, 84, detY, W - 168, 300, 32);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#9E97B8';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(stub.isVip ? 'HOSPITALITY SUITE' : 'LOCKED-IN SEAT', 124, detY + 56);

  ctx.fillStyle = '#F6F4FF';
  ctx.font = '900 62px "Anton", Impact, sans-serif';
  ctx.fillText(stub.isSquad && stub.squadLabel ? stub.squadLabel : stub.seatLabel, 124, detY + 132);

  ctx.fillStyle = '#22D3EE';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.fillText(`${formatInr(stub.priceInr)} (DEMO)  •  ${stub.vibeTag}`, 124, detY + 206);

  ctx.fillStyle = '#9E97B8';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(
    `COLLECTIBLE ED. #${String(stub.editionNumber).padStart(5, '0')} / ${stub.totalSupply.toLocaleString('en-US')} • NO BLOCKCHAIN`,
    124,
    detY + 256,
  );

  // Dashed ticket tear line
  ctx.save();
  ctx.setLineDash([16, 12]);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(84, 1420);
  ctx.lineTo(W - 84, 1420);
  ctx.stroke();
  ctx.restore();

  // Bottom DEMO QR code section
  const qrSize = 276;
  const qrDataUrl = await QRCode.toDataURL(buildDemoQrPayload(stub), {
    margin: 1,
    width: qrSize,
    color: { dark: '#07060D', light: '#F6F4FF' },
  });
  const qrImg = await loadImage(qrDataUrl);
  drawRoundedRect(ctx, 84, 1478, qrSize + 24, qrSize + 24, 24);
  ctx.fillStyle = '#F6F4FF';
  ctx.fill();
  if (qrImg) {
    ctx.drawImage(qrImg, 96, 1490, qrSize, qrSize);
  }
  // Unmistakable DEMO stamp across center of QR
  drawRoundedRect(ctx, 134, 1608, 200, 42, 8);
  ctx.fillStyle = '#FF2E93';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('DEMO QR', 234, 1629);

  // Right-side QR caption
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FF2E93';
  ctx.font = '800 32px "JetBrains Mono", monospace';
  ctx.fillText('DEMO ONLY', 428, 1528);

  ctx.fillStyle = '#F6F4FF';
  ctx.font = '700 28px "Space Grotesk", sans-serif';
  ctx.fillText('Preview ticket & local collectible stub.', 428, 1584);
  ctx.fillText('No real payment. No blockchain / NFT.', 428, 1628);

  ctx.fillStyle = '#9E97B8';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(`DROPPED: ${stub.droppedAt}`, 428, 1694);
  ctx.fillText(`CODE: ${stub.seatId}`, 428, 1732);

  // Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(
    stub.footerNote
      ? `SEATDROP • ${stub.footerNote}`
      : 'SEATDROP • PULSE ARENA • FICTIONAL MATCH DEMO',
    W / 2,
    H - 88,
  );

  return canvas.toDataURL('image/png');
}

export function triggerPngDownload(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
