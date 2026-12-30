import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { MATCH } from '../config/match';
import { buildDemoQrPayload, type CollectibleStub } from '../data/collectibles';
import { formatInr } from '../data/seats';
import { useSeatDropStore, type TicketSkin } from '../store/useSeatDropStore';

const SKIN_GRADIENTS: Record<TicketSkin, string> = {
  holo: 'linear-gradient(135deg, #C6FF00, #8B5CF6, #FF2E93, #22D3EE)',
  gold: 'linear-gradient(135deg, #FDE047, #F59E0B, #FEF08A, #B45309)',
  cyber: 'linear-gradient(135deg, #22D3EE, #06B6D4, #3B82F6, #A855F7)',
  sunset: 'linear-gradient(135deg, #F43F5E, #FB923C, #FACC15, #C026D3)',
  emerald: 'linear-gradient(135deg, #10B981, #C6FF00, #059669, #22D3EE)',
};

interface HolographicTicketProps {
  stub: CollectibleStub;
}

export function HolographicTicket({ stub }: HolographicTicketProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const [qrUrl, setQrUrl] = useState<string>('');
  const ticketSkin = useSeatDropStore((s) => s.ticketSkin);
  const avatar = useSeatDropStore((s) => s.funProgress.avatar);
  const fanName = useSeatDropStore((s) => s.fanProfile.name);

  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(buildDemoQrPayload(stub), {
      margin: 1,
      width: 180,
      color: { dark: '#07060D', light: '#F6F4FF' },
    }).then((url) => {
      if (active) setQrUrl(url);
    });
    return () => {
      active = false;
    };
  }, [stub]);

  // Optional gentle mobile gyro tilt (never prompts permission unasked)
  useEffect(() => {
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      const ry = Math.max(-14, Math.min(14, e.gamma * 0.45));
      const rx = Math.max(-14, Math.min(14, (e.beta - 35) * -0.35));
      setTilt({
        rx,
        ry,
        gx: 50 + ry * 2.5,
        gy: 50 - rx * 2.5,
      });
    };
    window.addEventListener('deviceorientation', onOrient);
    return () => window.removeEventListener('deviceorientation', onOrient);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 20,
      ry: (px - 0.5) * 22,
      gx: px * 100,
      gy: py * 100,
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });

  return (
    <div
      className="relative mx-auto w-full max-w-[340px] sd-ticket-unfold"
      style={{ perspective: '1000px' }}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
    >
      <div
        className="relative rounded-3xl p-[2px] transition-transform duration-150 ease-out shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          background: stub.isVip
            ? 'linear-gradient(135deg, #F5B942, #FF2E93, #8B5CF6, #C6FF00)'
            : SKIN_GRADIENTS[ticketSkin] ?? SKIN_GRADIENTS.holo,
        }}
      >
        <div className="relative overflow-hidden rounded-[22px] bg-[#0B0917] p-4 flex flex-col gap-3">
          {/* Dynamic holographic iridescent foil sheen */}
          <div
            className="pointer-events-none absolute inset-0 opacity-28 transition-opacity"
            style={{
              background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(198,255,0,0.75) 0%, rgba(255,46,147,0.45) 32%, rgba(139,92,246,0.4) 55%, rgba(34,211,238,0.2) 72%, transparent 90%)`,
            }}
          />

          {/* Single scanline reveal sweep on mount (transform + opacity only, no blend mode) */}
          <div
            aria-hidden="true"
            className="sd-ticket-scanline pointer-events-none absolute inset-x-0 top-0 h-16 z-20"
            style={{
              background:
                'linear-gradient(180deg, transparent 0%, rgba(198,255,0,0.28) 50%, transparent 100%)',
            }}
          />

          {/* Top badges */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="sticker-badge bg-pink text-ink text-[8px]">
              DEMO • NOT VALID
            </span>
            <span
              className="sticker-badge text-void text-[8px]"
              style={{ backgroundColor: stub.rarityColor }}
            >
              {stub.rarity}
            </span>
          </div>

          {/* Match / Event header + Live Fan Avatar */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-display-tight text-3xl text-ink leading-none">
                {MATCH.brand}
              </div>
              {stub.eventTitle ? (
                <div className="text-[10px] font-mono text-cyan mt-0.5 truncate">
                  {stub.eventTitle}
                  {stub.venueName ? <span className="text-muted"> • {stub.venueName}</span> : null}
                </div>
              ) : (
                <div className="text-[10px] font-mono text-muted mt-0.5">
                  <span className="text-violet-bright">{MATCH.home.name}</span>
                  <span className="mx-1 text-pink">VS</span>
                  <span className="text-cyan">{MATCH.away.name}</span>
                </div>
              )}
              {stub.subtitle && (
                <div className="text-[8px] font-mono text-amber-200/80 truncate">{stub.subtitle}</div>
              )}
            </div>
            <div className="flex flex-col items-center shrink-0">
              <div
                className="w-9 h-9 rounded-full border-2 flex items-center justify-center text-[9px] font-mono font-bold text-void shadow"
                style={{ backgroundColor: avatar.jersey, borderColor: avatar.accent }}
                title={`Avatar: ${fanName}`}
              >
                {fanName.slice(0, 2).toUpperCase()}
              </div>
              <span className="text-[7px] font-mono text-muted truncate max-w-[44px]">{fanName}</span>
            </div>
          </div>

          {/* Real Seat/VIP POV Snapshot */}
          <div className="relative z-10 h-28 sm:h-32 rounded-2xl overflow-hidden border border-white/15 bg-void-elev">
            {stub.povSnapshot ? (
              <img
                src={stub.povSnapshot}
                alt="Live 3D view from selected seat"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[10px] font-mono text-muted">
                Live POV snapshot ready
              </div>
            )}
            <div className="absolute bottom-1.5 left-2 sticker-badge bg-lime text-void text-[8px]">
              {stub.modeLabel ? stub.modeLabel : stub.isVip ? 'VIP SKYBOX POV' : 'REAL SEAT POV'}
            </div>
          </div>

          {/* Seat + Collectible Info */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[9px] font-mono uppercase text-muted">
                {stub.isVip ? 'Suite' : stub.isSquad ? 'Squad Seats' : 'Seat'}
              </div>
              <div className="font-display-tight text-xl text-ink leading-tight truncate">
                {stub.isSquad && stub.squadLabel ? stub.squadLabel : stub.seatLabel}
              </div>
              <div className="text-[10px] font-mono text-cyan mt-0.5">
                {formatInr(stub.priceInr)} <span className="text-muted">(DEMO)</span>
              </div>
            </div>
            <div className="text-right shrink-0 font-mono">
              <div className="text-[9px] text-lime font-bold">
                #{String(stub.editionNumber).padStart(5, '0')}
              </div>
              <div className="text-[8px] text-muted">
                of {stub.totalSupply.toLocaleString('en-US')}
              </div>
              <div className="text-[7px] text-amber-300 uppercase mt-0.5">No blockchain</div>
            </div>
          </div>

          {/* Perforated tear divider */}
          <div className="relative z-10 border-t border-dashed border-white/25 my-0.5" />

          {/* DEMO QR code */}
          <div className="relative z-10 flex items-center gap-3">
            <div className="relative w-20 h-20 rounded-xl bg-ink p-1 shrink-0 flex items-center justify-center">
              {qrUrl && (
                <img
                  src={qrUrl}
                  alt="DEMO QR Code — not valid for entry"
                  className="w-full h-full object-contain"
                />
              )}
              <span className="absolute inset-x-1 top-1/2 -translate-y-1/2 text-center bg-pink text-ink text-[8px] font-mono font-bold py-0.5 rounded uppercase shadow">
                DEMO QR
              </span>
            </div>
            <div className="font-mono text-[9px] leading-snug text-muted">
              <div className="text-pink font-bold uppercase mb-0.5">Demo Only</div>
              <div>
                {stub.footerNote ?? 'Local collectible stub — no real payment, no NFT / blockchain.'}
              </div>
              <div className="text-ink/70 mt-1 truncate">{stub.seatId}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
