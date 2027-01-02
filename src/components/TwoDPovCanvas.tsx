import { useCallback, useEffect, useRef, useState } from 'react';
import { Move, RotateCcw } from 'lucide-react';
import { PITCH } from '../config/stadiumConfig';
import type { TimeOfDay } from '../config/theme';
import { computePovYawPitch, type SeatViewTarget } from '../data/seatView';
import { SHOW_THEME_META, type ShowTheme, type VenueRecord } from '../data/venues';
import { registerViewCapturer } from '../utils/capture';

interface TwoDPovCanvasProps {
  target: SeatViewTarget;
  venue: VenueRecord;
  timeOfDay: TimeOfDay;
  showTheme: ShowTheme;
  heightClass?: string;
}

type Pt3 = [number, number, number];

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function projectPoint(
  p: Pt3,
  eye: Pt3,
  cosY: number,
  sinY: number,
  cosP: number,
  sinP: number,
  focal: number,
  cx: number,
  cy: number,
): [number, number, number] | null {
  const dx = p[0] - eye[0];
  const dy = p[1] - eye[1];
  const dz = p[2] - eye[2];

  // Rotate world by inverse YXZ camera rotation (matches Three.js local forward = -Z)
  const rx = cosY * dx - sinY * dz;
  const rz1 = sinY * dx + cosY * dz;
  const ry = cosP * dy + sinP * rz1;
  const rz = -sinP * dy + cosP * rz1;

  const depth = -rz;
  if (depth < 0.8) return null;
  return [cx + (rx / depth) * focal, cy - (ry / depth) * focal, depth];
}

function drawWorldPoly(
  ctx: CanvasRenderingContext2D,
  pts: Pt3[],
  proj: (p: Pt3) => [number, number, number] | null,
  fill?: string,
  stroke?: string,
  lineWidth = 1.5,
  close = true,
) {
  const out: Array<[number, number]> = [];
  for (let i = 0; i < pts.length; i++) {
    const pp = proj(pts[i]);
    if (!pp) return;
    out.push([pp[0], pp[1]]);
  }
  if (out.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(out[0][0], out[0][1]);
  for (let i = 1; i < out.length; i++) ctx.lineTo(out[i][0], out[i][1]);
  if (close) ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawWorldLine(
  ctx: CanvasRenderingContext2D,
  a: Pt3,
  b: Pt3,
  proj: (p: Pt3) => [number, number, number] | null,
  stroke: string,
  lineWidth = 1.5,
  dashed = false,
) {
  const pa = proj(a);
  const pb = proj(b);
  if (!pa || !pb) return;
  ctx.save();
  if (dashed) ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(pa[0], pa[1]);
  ctx.lineTo(pb[0], pb[1]);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}

function drawEllipsePts(rx: number, rz: number, y: number, segs: number): Pt3[] {
  const out: Pt3[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    out.push([Math.cos(a) * rx, y, Math.sin(a) * rz]);
  }
  return out;
}

function drawArcSegments(
  ctx: CanvasRenderingContext2D,
  rx: number,
  rz: number,
  y: number,
  segs: number,
  proj: (p: Pt3) => [number, number, number] | null,
  stroke: string,
  lineWidth: number,
  startAng = 0,
  endAng = Math.PI * 2,
) {
  ctx.beginPath();
  let penDown = false;
  for (let i = 0; i <= segs; i++) {
    const a = startAng + (i / segs) * (endAng - startAng);
    const p = proj([Math.cos(a) * rx, y, Math.sin(a) * rz]);
    if (!p) {
      penDown = false;
      continue;
    }
    if (!penDown) {
      ctx.moveTo(p[0], p[1]);
      penDown = true;
    } else {
      ctx.lineTo(p[0], p[1]);
    }
  }
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function renderVenuePerspective(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  target: SeatViewTarget,
  venue: VenueRecord,
  timeOfDay: TimeOfDay,
  showTheme: ShowTheme,
  yaw: number,
  pitch: number,
  fovDeg: number,
  showWatermark = true,
) {
  const eye: Pt3 = [
    target.position[0],
    target.position[1] + target.eyeHeight,
    target.position[2],
  ];
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const focal = (h * 0.5) / Math.tan(((fovDeg * Math.PI) / 180) * 0.5);
  const cx = w * 0.5;
  const cy = h * 0.5;
  const proj = (p: Pt3) => projectPoint(p, eye, cosY, sinY, cosP, sinP, focal, cx, cy);

  // Sky / backdrop gradient matched to Day / Golden / Night
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (timeOfDay === 'day') {
    sky.addColorStop(0, '#1D4ED8');
    sky.addColorStop(0.55, '#60A5FA');
    sky.addColorStop(1, '#1E293B');
  } else if (timeOfDay === 'golden') {
    sky.addColorStop(0, '#1E1B4B');
    sky.addColorStop(0.45, '#9A3412');
    sky.addColorStop(0.75, '#EA580C');
    sky.addColorStop(1, '#171225');
  } else {
    sky.addColorStop(0, '#07060D');
    sky.addColorStop(0.52, '#16102B');
    sky.addColorStop(1, '#090713');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Ground horizon wash
  const horizonY = clamp(cy + Math.tan(pitch) * focal, 0, h);
  ctx.fillStyle = timeOfDay === 'day' ? '#14261E' : '#0B0917';
  ctx.fillRect(0, horizonY, w, h - horizonY);

  if (target.mode === 'football') {
    const hl = PITCH.length * 0.5;
    const hw = PITCH.width * 0.5;

    // Bowl rings behind pitch (3 tiers + roof halo)
    drawArcSegments(ctx, 114, 92, 51, 72, proj, 'rgba(198,255,0,0.62)', 3);
    drawArcSegments(ctx, 108, 86, 36, 72, proj, 'rgba(139,92,246,0.4)', 2);
    drawArcSegments(ctx, 90, 68, 22, 72, proj, 'rgba(255,46,147,0.34)', 2);
    drawArcSegments(ctx, 76, 54, 10, 72, proj, 'rgba(34,211,238,0.3)', 1.5);
    drawArcSegments(ctx, 65.5, 44.5, 0.8, 72, proj, 'rgba(139,92,246,0.65)', 2);

    // Mowed pitch base + stripes
    const stripes = 12;
    for (let i = 0; i < stripes; i++) {
      const x0 = -hl + (i / stripes) * PITCH.length;
      const x1 = -hl + ((i + 1) / stripes) * PITCH.length;
      drawWorldPoly(
        ctx,
        [
          [x0, 0, -hw],
          [x1, 0, -hw],
          [x1, 0, hw],
          [x0, 0, hw],
        ],
        proj,
        i % 2 === 0 ? '#1A683B' : '#217E48',
      );
    }

    // Touchlines & halfway line
    drawWorldPoly(
      ctx,
      [
        [-hl, 0.02, -hw],
        [hl, 0.02, -hw],
        [hl, 0.02, hw],
        [-hl, 0.02, hw],
      ],
      proj,
      undefined,
      'rgba(248,250,252,0.88)',
      2,
    );
    drawWorldLine(ctx, [0, 0.02, -hw], [0, 0.02, hw], proj, 'rgba(248,250,252,0.88)', 2);
    drawArcSegments(ctx, 9.15, 9.15, 0.02, 32, proj, 'rgba(248,250,252,0.88)', 1.8);

    // Penalty boxes & goal frames
    for (const dir of [-1, 1] as const) {
      const gx = dir * hl;
      const px = gx - dir * 16.5;
      drawWorldPoly(
        ctx,
        [
          [gx, 0.02, -20.16],
          [px, 0.02, -20.16],
          [px, 0.02, 20.16],
          [gx, 0.02, 20.16],
        ],
        proj,
        undefined,
        'rgba(248,250,252,0.82)',
        1.5,
      );
      const gh = PITCH.goalHeight;
      const gw = PITCH.goalWidth * 0.5;
      const gd = dir * PITCH.goalDepth;
      drawWorldLine(ctx, [gx, 0, -gw], [gx, gh, -gw], proj, '#FFFFFF', 2.4);
      drawWorldLine(ctx, [gx, 0, gw], [gx, gh, gw], proj, '#FFFFFF', 2.4);
      drawWorldLine(ctx, [gx, gh, -gw], [gx, gh, gw], proj, '#FFFFFF', 2.4);
      drawWorldPoly(
        ctx,
        [
          [gx, 0, -gw],
          [gx, gh, -gw],
          [gx + gd, gh, -gw],
          [gx + gd, 0, -gw],
        ],
        proj,
        'rgba(255,255,255,0.12)',
        'rgba(255,255,255,0.35)',
        1,
      );
      drawWorldPoly(
        ctx,
        [
          [gx, 0, gw],
          [gx, gh, gw],
          [gx + gd, gh, gw],
          [gx + gd, 0, gw],
        ],
        proj,
        'rgba(255,255,255,0.12)',
        'rgba(255,255,255,0.35)',
        1,
      );
    }

    // Floodlight towers
    const lights: Pt3[] = [
      [-86, 56, -64],
      [86, 56, -64],
      [-86, 56, 64],
      [86, 56, 64],
    ];
    for (const lp of lights) {
      const pp = proj(lp);
      if (!pp) continue;
      const r = clamp(240 / pp[2], 3, 14);
      const g = ctx.createRadialGradient(pp[0], pp[1], 1, pp[0], pp[1], r * 2.5);
      g.addColorStop(0, 'rgba(255,255,245,0.95)');
      g.addColorStop(0.35, 'rgba(198,255,0,0.28)');
      g.addColorStop(1, 'rgba(198,255,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(pp[0], pp[1], r * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (target.mode === 'cricket') {
    // Huge 3-tier cricket dome halo rings
    drawArcSegments(ctx, 134, 126, 42, 72, proj, venue.accentPrimary, 3.2);
    drawArcSegments(ctx, 124, 116, 28, 72, proj, 'rgba(255,255,255,0.24)', 2);
    drawArcSegments(ctx, 104, 97, 15, 72, proj, 'rgba(34,211,238,0.32)', 1.8);
    drawArcSegments(ctx, 82, 76, 2, 72, proj, 'rgba(139,92,246,0.45)', 1.5);

    // Lush circular outfield
    drawWorldPoly(ctx, drawEllipsePts(78, 72, 0, 56), proj, '#155D33', 'rgba(255,255,255,0.25)', 1.5);
    drawWorldPoly(ctx, drawEllipsePts(68, 63, 0.02, 56), proj, '#1A7340', '#FFFFFF', 2.2);
    // 30-yard circle dashed
    drawArcSegments(ctx, 29, 27, 0.04, 48, proj, 'rgba(255,255,255,0.72)', 1.6);

    // Central clay square + 22-yard pitch + creases + wickets
    drawWorldPoly(
      ctx,
      [
        [-6.5, 0.05, -13],
        [6.5, 0.05, -13],
        [6.5, 0.05, 13],
        [-6.5, 0.05, 13],
      ],
      proj,
      '#9A8357',
    );
    drawWorldPoly(
      ctx,
      [
        [-1.6, 0.07, -10.5],
        [1.6, 0.07, -10.5],
        [1.6, 0.07, 10.5],
        [-1.6, 0.07, 10.5],
      ],
      proj,
      '#D6BB8C',
      'rgba(255,255,255,0.7)',
      1.2,
    );
    for (const wz of [-10.06, 10.06]) {
      drawWorldLine(ctx, [-2.4, 0.08, wz - 0.8 * Math.sign(wz)], [2.4, 0.08, wz - 0.8 * Math.sign(wz)], proj, '#FFFFFF', 1.5);
      for (const sx of [-0.14, 0, 0.14]) {
        drawWorldLine(ctx, [sx, 0, wz], [sx, 0.78, wz], proj, '#FDE68A', 2.2);
      }
    }

    // Scoreboard panel at far North (-Z)
    drawWorldPoly(
      ctx,
      [
        [-22, 22, -106],
        [22, 22, -106],
        [22, 38, -106],
        [-22, 38, -106],
      ],
      proj,
      '#0B0918',
      venue.accentPrimary,
      2.2,
    );
    const scCenter = proj([0, 30, -106]);
    if (scCenter && scCenter[2] > 5) {
      ctx.fillStyle = venue.accentPrimary;
      ctx.font = `700 ${Math.round(clamp(1200 / scCenter[2], 9, 18))}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.fillText(
        `${venue.cricketStats?.battingTeam ?? 'IND'} ${venue.cricketStats?.score ?? '186/4'}`,
        scCenter[0],
        scCenter[1] + 4,
      );
    }
  } else {
    // Live Shows amphidome
    const tm = SHOW_THEME_META[showTheme];
    drawArcSegments(ctx, 92, 80, 34, 60, proj, tm.accent, 3, -Math.PI * 0.64, Math.PI * 0.64);
    drawArcSegments(ctx, 84, 70, 16, 48, proj, `${tm.secondary}AA`, 1.8, -Math.PI * 0.64, Math.PI * 0.64);
    drawArcSegments(ctx, 68, 56, 4, 48, proj, `${tm.primary}AA`, 1.6, -Math.PI * 0.64, Math.PI * 0.64);

    // GA pit floor pad
    drawWorldPoly(
      ctx,
      [
        [-26, 0.02, -31],
        [38, 0.02, -31],
        [38, 0.02, 31],
        [-26, 0.02, 31],
      ],
      proj,
      '#151029',
      'rgba(139,92,246,0.35)',
      1.2,
    );

    // Main stage deck + thrust catwalk
    drawWorldPoly(
      ctx,
      [
        [-58, 2.2, -26],
        [-36, 2.2, -26],
        [-36, 2.2, 26],
        [-58, 2.2, 26],
      ],
      proj,
      '#241840',
      tm.accent,
      2,
    );
    drawWorldPoly(
      ctx,
      [
        [-36, 2.1, -3.5],
        [-2, 2.1, -3.5],
        [-2, 2.1, 3.5],
        [-36, 2.1, 3.5],
      ],
      proj,
      '#2E1E52',
      tm.primary,
      1.8,
    );

    // Giant LED backdrop wall
    drawWorldPoly(
      ctx,
      [
        [-56, 2.5, -24],
        [-56, 21, -24],
        [-56, 21, 24],
        [-56, 2.5, 24],
      ],
      proj,
      tm.secondary,
      tm.accent,
      2.5,
    );
    const ledMid = proj([-55.5, 11.8, 0]);
    if (ledMid && ledMid[2] > 2) {
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = `900 ${Math.round(clamp(1500 / ledMid[2], 12, 30))}px "Anton", Impact, sans-serif`;
      ctx.fillText(venue.eventTitle.split('×')[0].trim(), ledMid[0], ledMid[1] - 4);
      ctx.fillStyle = tm.accent;
      ctx.font = `700 ${Math.round(clamp(440 / ledMid[2], 7, 11))}px "JetBrains Mono", monospace`;
      ctx.fillText(`${tm.label.toUpperCase()} • DEMO STAGE`, ledMid[0], ledMid[1] + 10);
    }

    // Sweeping laser rays from stage top rig
    const origins: Pt3[] = [
      [-55, 21, -18],
      [-55, 21, -9],
      [-55, 21, 0],
      [-55, 21, 9],
      [-55, 21, 18],
    ];
    for (let i = 0; i < origins.length; i++) {
      const targetZ = (i - 2) * 18;
      drawWorldLine(
        ctx,
        origins[i],
        [45, 18 + Math.abs(i - 2) * 3, targetZ],
        proj,
        i % 2 === 0 ? `${tm.accent}66` : `${tm.primary}66`,
        2.4,
      );
    }

    // Glowing wristbands / GA crowd dots
    for (let i = 0; i < 65; i++) {
      const rx = ((i * 73) % 100) / 100;
      const rz = ((i * 151) % 100) / 100;
      const px = -22 + rx * 56;
      const pz = -26 + rz * 52;
      if (px < -2 && Math.abs(pz) < 4.4) continue;
      const dot = proj([px, 1.35, pz]);
      if (!dot || dot[2] > 120) continue;
      ctx.fillStyle = i % 3 === 0 ? tm.accent : i % 3 === 1 ? '#22D3EE' : tm.primary;
      ctx.beginPath();
      ctx.arc(dot[0], dot[1], clamp(42 / dot[2], 1.2, 3.6), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle HUD watermark inside live canvas (omitted on ticket/story snapshots)
  if (showWatermark) {
    ctx.fillStyle = 'rgba(246,244,255,0.68)';
    ctx.textAlign = 'left';
    ctx.font = '600 10px "JetBrains Mono", monospace';
    ctx.fillText(
      `2D PERSPECTIVE • ${target.label} • ${target.isStanding ? 'STANDING' : 'SEATED'} EYE ${target.eyeHeight.toFixed(2)}m`,
      12,
      h - 10,
    );
  }
}

export function TwoDPovCanvas({
  target,
  venue,
  timeOfDay,
  showTheme,
  heightClass = 'h-60 sm:h-72',
}: TwoDPovCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const initPose = computePovYawPitch(
    [target.position[0], target.position[1] + target.eyeHeight, target.position[2]],
    target.lookAt,
  );
  const [view, setView] = useState(initPose);
  const viewRef = useRef(initPose);
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const sizeRef = useRef({ w: 640, h: 360 });

  useEffect(() => {
    const next = computePovYawPitch(
      [target.position[0], target.position[1] + target.eyeHeight, target.position[2]],
      target.lookAt,
    );
    viewRef.current = next;
    setView(next);
  }, [target.id, target.position[0], target.position[1], target.position[2], target.eyeHeight, target.lookAt[0], target.lookAt[1], target.lookAt[2]]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { w, h } = sizeRef.current;
    renderVenuePerspective(
      ctx,
      w,
      h,
      target,
      venue,
      timeOfDay,
      showTheme,
      viewRef.current.yaw,
      viewRef.current.pitch,
      target.fov,
    );
  }, [target, venue, timeOfDay, showTheme]);

  useEffect(() => {
    const wrap = containerRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const w = Math.max(240, Math.round(rect.width));
      const h = Math.max(180, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      sizeRef.current = { w, h };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [draw]);

  useEffect(() => {
    draw();
  }, [view, draw]);

  // Register real 2D perspective snapshot capturer for DEMO ticket & 1080x1920 PNG exports
  useEffect(() => {
    registerViewCapturer((spec) => {
      const outW = spec.width ?? 640;
      const outH = spec.height ?? 360;
      const off = document.createElement('canvas');
      off.width = outW;
      off.height = outH;
      const ctx = off.getContext('2d');
      if (!ctx) return null;
      const pose = computePovYawPitch(spec.position, spec.lookAt);
      renderVenuePerspective(
        ctx,
        outW,
        outH,
        {
          ...target,
          position: [spec.position[0], spec.position[1] - target.eyeHeight, spec.position[2]],
          lookAt: spec.lookAt,
        },
        venue,
        timeOfDay,
        showTheme,
        pose.yaw,
        pose.pitch,
        spec.fov ?? target.fov,
        false,
      );
      const dataUrl = off.toDataURL('image/jpeg', 0.88);
      off.width = 0;
      off.height = 0;
      return dataUrl;
    });
    return () => registerViewCapturer(null);
  }, [target, venue, timeOfDay, showTheme]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = 0.08;
    let nextYaw = viewRef.current.yaw;
    let nextPitch = viewRef.current.pitch;
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') nextYaw += step;
    else if (k === 'arrowright' || k === 'd') nextYaw -= step;
    else if (k === 'arrowup' || k === 'w') nextPitch = clamp(nextPitch + step, -0.68, 0.92);
    else if (k === 'arrowdown' || k === 's') nextPitch = clamp(nextPitch - step, -0.68, 0.92);
    else return;
    e.preventDefault();
    const updated = { yaw: nextYaw, pitch: nextPitch };
    viewRef.current = updated;
    setView(updated);
  };

  const resetLook = () => {
    const pose = computePovYawPitch(
      [target.position[0], target.position[1] + target.eyeHeight, target.position[2]],
      target.lookAt,
    );
    viewRef.current = pose;
    setView(pose);
  };

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerDown={(e) => {
        dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return;
        const dx = e.clientX - dragRef.current.lastX;
        const dy = e.clientY - dragRef.current.lastY;
        dragRef.current.lastX = e.clientX;
        dragRef.current.lastY = e.clientY;
        const next = {
          yaw: viewRef.current.yaw + dx * 0.0055,
          pitch: clamp(viewRef.current.pitch + dy * 0.0045, -0.68, 0.92),
        };
        viewRef.current = next;
        setView(next);
      }}
      onPointerUp={() => {
        dragRef.current.active = false;
      }}
      onPointerCancel={() => {
        dragRef.current.active = false;
      }}
      aria-label={`2D perspective seat view for ${target.label}`}
      className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-white/15 bg-void cursor-grab active:cursor-grabbing touch-none outline-none focus:ring-2 focus:ring-lime/70`}
    >
      <canvas ref={canvasRef} className="block w-full h-full" />
      <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-1.5">
        <span className="rounded-full bg-black/70 border border-white/15 px-2 py-0.5 text-[9px] font-mono text-cyan flex items-center gap-1">
          <Move className="w-2.5 h-2.5" /> Drag / Touch / WASD
        </span>
      </div>
      <button
        type="button"
        onClick={resetLook}
        aria-label="Reset look direction"
        className="absolute top-2 right-2 rounded-full bg-black/70 hover:bg-lime hover:text-void border border-white/15 px-2 py-0.5 text-[9px] font-mono text-ink flex items-center gap-1 cursor-pointer transition"
      >
        <RotateCcw className="w-2.5 h-2.5" /> Reset
      </button>
    </div>
  );
}
