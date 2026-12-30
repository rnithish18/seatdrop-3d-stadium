import { useEffect, useState } from 'react';
import { MODE_META } from '../data/venues';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useSeatDropStore } from '../store/useSeatDropStore';

/**
 * Ultra-fast non-blocking neon portal wipe on Football / Cricket / Live Shows mode switches.
 * Uses transform & opacity ONLY (zero backdrop-blur, zero mix-blend-mode).
 */
export function ModeWipeOverlay() {
  const modeWipeSeq = useSeatDropStore((s) => s.modeWipeSeq);
  const activeMode = useSeatDropStore((s) => s.activeMode);
  const qualityMode = useSeatDropStore((s) => s.qualityMode);
  const reducedMotion = useReducedMotion();
  const [visibleSeq, setVisibleSeq] = useState(0);

  useEffect(() => {
    if (modeWipeSeq === 0 || reducedMotion) return;
    setVisibleSeq(modeWipeSeq);
    const dur = qualityMode === 'low' ? 280 : 420;
    const t = window.setTimeout(() => setVisibleSeq(0), dur);
    return () => window.clearTimeout(t);
  }, [modeWipeSeq, qualityMode, reducedMotion]);

  if (!visibleSeq || reducedMotion) return null;
  const accent = MODE_META[activeMode]?.accent ?? '#C6FF00';

  return (
    <div
      key={visibleSeq}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
    >
      <div
        className={`w-[160vmax] h-[160vmax] rounded-full border-[14px] ${
          qualityMode === 'low' ? 'sd-wipe-low' : 'sd-wipe-hq'
        }`}
        style={{
          borderColor: accent,
          background: `radial-gradient(circle, rgba(7,6,13,0.88) 0%, rgba(7,6,13,0.45) 42%, transparent 66%)`,
        }}
      />
    </div>
  );
}
