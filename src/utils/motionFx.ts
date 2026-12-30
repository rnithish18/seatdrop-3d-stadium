/**
 * Zero-dependency delegated micro-motion polish (transform + opacity only).
 * - Click ripple on buttons (pointer-events: none; recycled DOM node)
 * - Desktop-only card tilt & magnetic buttons (fine pointer + hover only)
 * Skips automatically under prefers-reduced-motion.
 */
export function attachGlobalMotionEffects(getLowMode: () => boolean): () => void {
  if (typeof window === 'undefined') return () => {};
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false;
  if (reduced) return () => {};

  const onPointerDown = (e: PointerEvent) => {
    if (getLowMode()) return;
    const target = (e.target as HTMLElement | null)?.closest('button');
    if (!target || target.disabled) return;
    const rect = target.getBoundingClientRect();
    if (rect.width < 12 || rect.height < 12) return;

    const dot = document.createElement('span');
    const size = Math.max(rect.width, rect.height) * 1.15;
    dot.className = 'sd-ripple';
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.left = `${e.clientX - rect.left - size * 0.5}px`;
    dot.style.top = `${e.clientY - rect.top - size * 0.5}px`;

    const prevPos = window.getComputedStyle(target).position;
    if (prevPos === 'static') target.style.position = 'relative';
    const prevOv = target.style.overflow;
    if (window.getComputedStyle(target).overflow === 'visible') target.style.overflow = 'hidden';

    target.appendChild(dot);
    window.setTimeout(() => {
      dot.remove();
      if (prevOv === '') target.style.removeProperty('overflow');
    }, 460);
  };

  let activeMag: HTMLElement | null = null;
  let activeTilt: HTMLElement | null = null;

  const onPointerMove = (e: PointerEvent) => {
    if (!finePointer || getLowMode()) return;
    const mag = (e.target as HTMLElement | null)?.closest<HTMLElement>('.btn-magnetic');
    if (activeMag && activeMag !== mag) {
      activeMag.style.transform = '';
      activeMag = null;
    }
    if (mag) {
      const r = mag.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width * 0.5)) * 0.14;
      const dy = (e.clientY - (r.top + r.height * 0.5)) * 0.14;
      mag.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
      activeMag = mag;
    }

    const tilt = (e.target as HTMLElement | null)?.closest<HTMLElement>('.card-tilt');
    if (activeTilt && activeTilt !== tilt) {
      activeTilt.style.transform = '';
      activeTilt = null;
    }
    if (tilt) {
      const r = tilt.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      tilt.style.transform = `perspective(700px) rotateX(${(-py * 5).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg)`;
      activeTilt = tilt;
    }
  };

  const resetPointerFX = () => {
    if (activeMag) {
      activeMag.style.transform = '';
      activeMag = null;
    }
    if (activeTilt) {
      activeTilt.style.transform = '';
      activeTilt = null;
    }
  };

  document.addEventListener('pointerdown', onPointerDown, { passive: true });
  if (finePointer) {
    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', resetPointerFX, { passive: true });
  }

  return () => {
    document.removeEventListener('pointerdown', onPointerDown);
    if (finePointer) {
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', resetPointerFX);
    }
    resetPointerFX();
  };
}
