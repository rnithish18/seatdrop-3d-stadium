import { useState } from 'react';
import { Check, Copy, Minus, Plus, Ticket, Users, X } from 'lucide-react';
import {
  buildSquadShareUrl,
  calcSquadPricing,
  findBestSquadCluster,
} from '../data/mockCheckout';
import { formatInr, getSeatRecord } from '../data/seats';
import { useSeatDropStore } from '../store/useSeatDropStore';
import { captureViewSnapshot } from '../utils/capture';

export function SquadPanel() {
  const activeDrawer = useSeatDropStore((s) => s.activeDrawer);
  const setActiveDrawer = useSeatDropStore((s) => s.setActiveDrawer);
  const squadSize = useSeatDropStore((s) => s.squadSize);
  const setSquadSize = useSeatDropStore((s) => s.setSquadSize);
  const familyMode = useSeatDropStore((s) => s.familyMode);
  const setFamilyMode = useSeatDropStore((s) => s.setFamilyMode);
  const kidCount = useSeatDropStore((s) => s.kidCount);
  const setKidCount = useSeatDropStore((s) => s.setKidCount);
  const squadSeatIndices = useSeatDropStore((s) => s.squadSeatIndices);
  const applySquadSeats = useSeatDropStore((s) => s.applySquadSeats);
  const clearSquad = useSeatDropStore((s) => s.clearSquad);
  const openTicketModal = useSeatDropStore((s) => s.openTicketModal);
  const drillLevel = useSeatDropStore((s) => s.drillLevel);
  const hasBreadcrumb = drillLevel !== 'bowl' && drillLevel !== 'intro';

  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const isSharedLanding =
    typeof window !== 'undefined' && window.location.search.includes('squad=');

  if (activeDrawer !== 'squad') return null;

  const pricing = calcSquadPricing(squadSeatIndices, familyMode, kidCount);
  const firstRec = squadSeatIndices.length > 0 ? getSeatRecord(squadSeatIndices[0]) : null;
  const lastRec =
    squadSeatIndices.length > 0
      ? getSeatRecord(squadSeatIndices[squadSeatIndices.length - 1])
      : null;

  const pickCluster = () => {
    const cluster = findBestSquadCluster(squadSize, familyMode);
    if (!cluster) {
      setStatusMsg('No aisle-free row found for that count — try fewer seats.');
      return;
    }
    setStatusMsg('Locked side-by-side — never crosses an aisle.');
    applySquadSeats(cluster, true);
  };

  const copyShare = async () => {
    if (squadSeatIndices.length === 0) return;
    const url = buildSquadShareUrl(squadSeatIndices, familyMode, pricing.kidCount);
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setStatusMsg('Link copied — send to the group chat!');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy squad link:', url);
    }
  };

  return (
    <aside
      aria-label="Squad Mode and Family Booking"
      className={`pointer-events-auto fixed bottom-16 sm:bottom-auto ${
        hasBreadcrumb ? 'sm:top-40' : 'sm:top-32'
      } left-3 right-3 sm:right-auto z-30 glass-card rounded-2xl p-3 max-w-[356px] mx-auto sm:mx-0 max-h-[calc(100vh-205px)] overflow-y-auto chip-scroll border-cyan/45 shadow-2xl`}
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5">
          <Users className="w-4 h-4 text-cyan" />
          <span className="font-display-tight text-xl text-ink leading-none">
            SQUAD MODE
          </span>
          <span className="sticker-badge bg-cyan text-void text-[8px]">2–8 SEATS</span>
        </div>
        <button
          type="button"
          onClick={() => setActiveDrawer('none')}
          className="text-muted hover:text-ink p-1 cursor-pointer"
          aria-label="Close Squad panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Size Stepper */}
      <div className="flex items-center justify-between bg-white/5 rounded-xl px-3 py-2 mb-2">
        <div>
          <div className="text-[11px] font-mono font-bold text-ink">Group size</div>
          <div className="text-[9px] font-mono text-muted">Same row, aisle-safe</div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={squadSize <= 2}
            onClick={() => setSquadSize(squadSize - 1)}
            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-cyan hover:text-void flex items-center justify-center cursor-pointer disabled:opacity-30"
            aria-label="Decrease squad size"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="font-display-tight text-2xl w-6 text-center text-lime tabular-nums">
            {squadSize}
          </span>
          <button
            type="button"
            disabled={squadSize >= 8}
            onClick={() => setSquadSize(squadSize + 1)}
            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-cyan hover:text-void flex items-center justify-center cursor-pointer disabled:opacity-30"
            aria-label="Increase squad size"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Family Booking Toggle */}
      <div className="bg-white/5 rounded-xl px-3 py-2 mb-2.5 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] font-mono font-bold text-ink">
              Family Booking <span className="text-[9px] text-amber-300">(DEMO)</span>
            </div>
            <div className="text-[9px] font-mono text-muted">
              Calm sideline rows • 25% off demo kid fare
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFamilyMode(!familyMode)}
            className={`px-2.5 py-1 rounded-full text-[9px] font-mono font-bold uppercase cursor-pointer transition ${
              familyMode ? 'bg-lime text-void' : 'bg-white/10 text-muted hover:text-ink'
            }`}
          >
            {familyMode ? 'ON' : 'OFF'}
          </button>
        </div>

        {familyMode && (
          <div className="flex items-center justify-between pt-1.5 border-t border-white/10 text-[10px] font-mono">
            <span className="text-muted">Kids in group</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={kidCount <= 1}
                onClick={() => setKidCount(kidCount - 1)}
                className="w-6 h-6 rounded bg-white/10 flex items-center justify-center cursor-pointer disabled:opacity-30"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="font-bold text-cyan tabular-nums">{kidCount}</span>
              <button
                type="button"
                disabled={kidCount >= squadSize - 1}
                onClick={() => setKidCount(kidCount + 1)}
                className="w-6 h-6 rounded bg-white/10 flex items-center justify-center cursor-pointer disabled:opacity-30"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={pickCluster}
        className="w-full rounded-xl bg-cyan text-void font-mono text-[11px] font-bold uppercase tracking-wider py-2 cursor-pointer hover:brightness-110 transition mb-2.5"
      >
        Find {squadSize} side-by-side seats
      </button>

      {statusMsg && (
        <div className="text-[10px] font-mono text-lime mb-2">{statusMsg}</div>
      )}
      {isSharedLanding && squadSeatIndices.length > 0 && !statusMsg && (
        <div className="text-[9px] font-mono font-bold uppercase text-cyan bg-cyan/15 border border-cyan/35 rounded-lg px-2 py-1 mb-2">
          ✓ Squad Landing • Exact shared seats hydrated
        </div>
      )}

      {squadSeatIndices.length > 0 && firstRec && lastRec && (
        <div className="rounded-xl bg-void-elev/90 border border-cyan/30 p-2.5 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="font-mono text-[11px] font-bold text-cyan">
              {firstRec.blockCode} • T{firstRec.tier} • R{firstRec.row} • S{firstRec.number}–S
              {lastRec.number}
            </div>
            <button
              type="button"
              onClick={clearSquad}
              className="text-[9px] font-mono text-muted hover:text-pink cursor-pointer uppercase"
            >
              Clear
            </button>
          </div>

          <div className="text-[10px] font-mono text-muted flex flex-col gap-0.5">
            <div className="flex justify-between">
              <span>
                {pricing.seatCount} seats ({pricing.adultCount} adult
                {pricing.kidCount > 0 ? `, ${pricing.kidCount} kid` : ''})
              </span>
              <span className="text-ink tabular-nums">{formatInr(pricing.subtotal)}</span>
            </div>
            {pricing.kidDiscount > 0 && (
              <div className="flex justify-between text-lime">
                <span>Family demo discount</span>
                <span className="tabular-nums">-{formatInr(pricing.kidDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Demo fee (6%)</span>
              <span className="tabular-nums">{formatInr(pricing.demoFee)}</span>
            </div>
            <div className="flex justify-between font-bold text-ink border-t border-white/10 pt-1 mt-0.5">
              <span>Total (DEMO)</span>
              <span className="tabular-nums">{formatInr(pricing.total)}</span>
            </div>
            <div className="flex justify-between font-bold text-pink">
              <span>Split per person</span>
              <span className="tabular-nums">{formatInr(pricing.perPerson)}</span>
            </div>
          </div>

          <div className="text-[9px] font-mono text-amber-200/85 bg-amber-300/10 border border-amber-300/20 rounded-lg px-2 py-1">
            SQUAD DROP • Share link syncs exact seats (fixed seed, no live multiplayer server)
          </div>

          <button
            type="button"
            onClick={copyShare}
            className="w-full rounded-xl bg-white/10 hover:bg-lime hover:text-void text-ink font-mono text-[10px] font-bold uppercase tracking-wider py-2 flex items-center justify-center gap-1.5 cursor-pointer transition"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Link copied!' : 'Copy shareable link'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const mid = squadSeatIndices[Math.floor(squadSeatIndices.length / 2)];
              const rec = getSeatRecord(mid);
              const snap = captureViewSnapshot({
                position: [rec.x, rec.y + 1.18, rec.z],
                lookAt: [0, 2.0, 0],
                fov: 62,
              });
              openTicketModal('ticket', snap, 'squad');
            }}
            className="w-full rounded-xl bg-lime hover:brightness-110 text-void font-mono text-[10px] font-bold uppercase tracking-wider py-2 flex items-center justify-center gap-1.5 cursor-pointer transition"
          >
            <Ticket className="w-3.5 h-3.5" />
            <span>Drop Squad Ticket (DEMO)</span>
          </button>
        </div>
      )}
    </aside>
  );
}
