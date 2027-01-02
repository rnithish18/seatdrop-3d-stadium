import { useEffect, useMemo } from 'react';
import { Map as MapIcon, X } from 'lucide-react';
import {
  BLOCK_BOUNDARIES,
  TIERS,
  sampleSuperellipse,
  type TierId,
} from '../config/stadiumConfig';
import { getSeatDataset, makeSectionKey } from '../data/seats';
import { useSeatDropStore } from '../store/useSeatDropStore';

const MAP_W = 240;
const MAP_H = 186;
const CX = MAP_W / 2;
const CY = MAP_H / 2;

function buildClosedOvalRingPath(
  rInX: number,
  rInZ: number,
  rOutX: number,
  rOutZ: number,
  segs = 64,
): string {
  const outer: string[] = [];
  const inner: string[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const pO = sampleSuperellipse(a, rOutX, rOutZ);
    const pI = sampleSuperellipse(a, rInX, rInZ);
    outer.push(`${i === 0 ? 'M' : 'L'} ${(CX + pO.x).toFixed(1)} ${(CY + pO.z).toFixed(1)}`);
    inner.push(`${i === 0 ? 'M' : 'L'} ${(CX + pI.x).toFixed(1)} ${(CY + pI.z).toFixed(1)}`);
  }
  return `${outer.join(' ')} Z ${inner.join(' ')} Z`;
}

function buildWedgePath(
  angleStart: number,
  angleEnd: number,
  rInX: number,
  rInZ: number,
  rOutX: number,
  rOutZ: number,
  segs = 6,
): string {
  const pts: string[] = [];
  for (let i = 0; i <= segs; i++) {
    const a = angleStart + (i / segs) * (angleEnd - angleStart);
    const p = sampleSuperellipse(a, rOutX, rOutZ);
    pts.push(`${i === 0 ? 'M' : 'L'} ${(CX + p.x).toFixed(1)} ${(CY + p.z).toFixed(1)}`);
  }
  for (let i = segs; i >= 0; i--) {
    const a = angleStart + (i / segs) * (angleEnd - angleStart);
    const p = sampleSuperellipse(a, rInX, rInZ);
    pts.push(`L ${(CX + p.x).toFixed(1)} ${(CY + p.z).toFixed(1)}`);
  }
  pts.push('Z');
  return pts.join(' ');
}

export function MiniMap() {
  const ds = useMemo(() => getSeatDataset(), []);
  const drillLevel = useSeatDropStore((s) => s.drillLevel);
  const minimapOpen = useSeatDropStore((s) => s.minimapOpen);
  const minimapTier = useSeatDropStore((s) => s.minimapTier);
  const activeStand = useSeatDropStore((s) => s.activeStand);
  const activeSectionKey = useSeatDropStore((s) => s.activeSectionKey);
  const hoveredSectionKey = useSeatDropStore((s) => s.hoveredSectionKey);
  const qualityMode = useSeatDropStore((s) => s.qualityMode);
  const activeIntro = useSeatDropStore((s) => s.activeIntro);

  const toggleMinimap = useSeatDropStore((s) => s.toggleMinimap);
  const setMinimapOpen = useSeatDropStore((s) => s.setMinimapOpen);
  const setMinimapTier = useSeatDropStore((s) => s.setMinimapTier);
  const selectSection = useSeatDropStore((s) => s.selectSection);
  const setHoverSection = useSeatDropStore((s) => s.setHoverSection);

  // Auto-collapse mini-map when viewport shrinks to phone size
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 768) {
        setMinimapOpen(false);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [setMinimapOpen]);

  const wedges = useMemo(() => {
    // Tier rings in SVG coords
    const ringMap: Record<TierId, [number, number, number, number]> = {
      1: [47, 34, 65, 49],
      2: [67, 51, 84, 66],
      3: [86, 68, 104, 83],
    };
    const [rInX, rInZ, rOutX, rOutZ] = ringMap[minimapTier];

    return BLOCK_BOUNDARIES.map((blk) => {
      const key = makeSectionKey(blk.blockCode, minimapTier);
      const sec = ds.sectionMap.get(key);
      const availRatio = sec && sec.total > 0 ? sec.available / sec.total : 0;
      return {
        key,
        blockCode: blk.blockCode,
        standId: blk.stand.id,
        accent: blk.stand.accent,
        available: sec?.available ?? 0,
        availRatio,
        d: buildWedgePath(blk.angleStart + 0.015, blk.angleEnd - 0.015, rInX, rInZ, rOutX, rOutZ),
      };
    });
  }, [ds, minimapTier]);

  if (drillLevel === 'intro' || activeIntro !== 'none') return null;

  if (!minimapOpen) {
    return (
      <button
        type="button"
        onClick={toggleMinimap}
        className="pointer-events-auto fixed bottom-3 right-3 z-20 glass-card rounded-full px-3 py-2 text-[11px] font-mono font-bold uppercase tracking-wider text-lime border-lime/40 flex items-center gap-1.5 cursor-pointer hover:scale-[1.04] transition"
        title="Open 2D bowl mini-map (M)"
      >
        <MapIcon className="w-3.5 h-3.5" />
        <span>Map</span>
      </button>
    );
  }

  return (
    <div className="pointer-events-auto fixed bottom-3 inset-x-3 sm:left-auto sm:right-3 z-30 glass-card rounded-2xl p-2.5 max-w-[330px] sm:max-w-none mx-auto sm:mx-0 sm:w-[238px] shadow-2xl">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1">
          {TIERS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMinimapTier(t.id)}
              className={`px-2 py-0.5 rounded-lg text-[9px] font-mono font-bold uppercase cursor-pointer transition ${
                minimapTier === t.id
                  ? 'bg-lime text-void'
                  : 'text-muted hover:bg-white/10'
              }`}
            >
              {t.short}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={toggleMinimap}
          className="text-muted hover:text-ink p-0.5 cursor-pointer"
          aria-label="Collapse mini-map"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <svg
        viewBox={`0 0 ${MAP_W} ${MAP_H}`}
        className="w-full h-auto block overflow-visible"
        role="img"
        aria-label="Interactive stadium bowl mini-map"
      >
        {/* Outer bowl ghost silhouette (two closed loops, evenodd = ZERO seam at angle=0!) */}
        <path
          d={buildClosedOvalRingPath(44, 31, 108, 86, 64)}
          fill="rgba(255,255,255,0.045)"
          fillRule="evenodd"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="1"
        />

        {/* Pitch in center */}
        <rect
          x={CX - 34}
          y={CY - 22}
          width={68}
          height={44}
          rx={3}
          fill="#1B6539"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="1"
        />
        <line
          x1={CX}
          y1={CY - 22}
          x2={CX}
          y2={CY + 22}
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="0.9"
        />
        <circle
          cx={CX}
          cy={CY}
          r={6.5}
          fill="none"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="0.9"
        />

        {/* Clickable section wedges */}
        {wedges.map((w) => {
          const isSelected = activeSectionKey === w.key;
          const isHovered = hoveredSectionKey === w.key;
          const isActiveStand = activeStand === w.standId;
          const fill = isSelected
            ? '#FF2E93'
            : isHovered
              ? '#C6FF00'
              : w.accent;
          const opacity = isSelected || isHovered
            ? 0.96
            : isActiveStand
              ? 0.35 + w.availRatio * 0.45
              : 0.16 + w.availRatio * 0.38;

          return (
            <path
              key={w.key}
              d={w.d}
              fill={fill}
              fillOpacity={opacity}
              stroke={isSelected || isHovered ? '#FFFFFF' : 'rgba(7,6,13,0.75)'}
              strokeWidth={isSelected || isHovered ? 1.4 : 0.8}
              className="cursor-pointer transition-opacity"
              onMouseEnter={() => setHoverSection(w.key)}
              onMouseLeave={() => setHoverSection(null)}
              onClick={() => selectSection(w.key)}
            >
              <title>{`${w.blockCode} • T${minimapTier} • ${w.available} seats left`}</title>
            </path>
          );
        })}

        {/* Subtle radar sweep arc (HQ desktop only; disabled under LOW & reduced motion) */}
        {qualityMode === 'high' && (
          <g className="sd-radar-sweep pointer-events-none" aria-hidden="true">
            <path
              d={`M ${CX} ${CY} L ${CX + 104} ${CY} A 104 82 0 0 0 ${CX + 86} ${CY - 48} Z`}
              fill="url(#sd-radar-grad)"
              opacity="0.38"
            />
          </g>
        )}
        <defs>
          <linearGradient id="sd-radar-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#C6FF00" stopOpacity="0" />
            <stop offset="100%" stopColor="#C6FF00" stopOpacity="0.6" />
          </linearGradient>
        </defs>

        {/* Cardinal labels */}
        <text x={CX} y={CY + 7} textAnchor="middle" fill="rgba(255,255,255,0.72)" fontSize="6" fontFamily="JetBrains Mono">
          PULSE
        </text>
        <text x={CX} y={CY - 13} textAnchor="middle" fill="#C6FF00" fontSize="6.5" fontWeight="700" fontFamily="JetBrains Mono">
          N ↑
        </text>
      </svg>

      <div className="flex justify-between items-center text-[9px] font-mono text-muted mt-1 px-0.5">
        <span>Jump to block</span>
        <span className="text-ink/80">
          {hoveredSectionKey ?? activeSectionKey ?? `T${minimapTier}`}
        </span>
      </div>
    </div>
  );
}
