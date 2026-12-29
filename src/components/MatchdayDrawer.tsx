import { useState } from 'react';
import {
  Accessibility,
  Car,
  Clock,
  Map as MapIcon,
  Minus,
  Plus,
  ShoppingBag,
  Utensils,
  X,
} from 'lucide-react';
import { formatInr } from '../data/seats';
import {
  ALL_SHOP_ITEMS,
  FOOD_MENU,
  MATCHDAY_PHASES,
  MERCH_ITEMS,
  PARKING_SLOTS,
  TWIN_POIS,
  getClosestGate,
  getSmartGateQueues,
  type TwinCategory,
} from '../data/matchday';
import { useSeatDropStore, type MatchdayTab } from '../store/useSeatDropStore';

const TABS: Array<{ id: MatchdayTab; label: string; Icon: typeof MapIcon }> = [
  { id: 'twin', label: 'Twin', Icon: MapIcon },
  { id: 'food', label: 'Food', Icon: Utensils },
  { id: 'merch', label: 'Merch', Icon: ShoppingBag },
  { id: 'parking', label: 'Park', Icon: Car },
  { id: 'access', label: 'Access', Icon: Accessibility },
  { id: 'sim', label: 'Sim', Icon: Clock },
];

const FILTERS: Array<{ id: TwinCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'gate', label: 'Gates' },
  { id: 'food', label: 'Food' },
  { id: 'merch', label: 'Merch' },
  { id: 'restroom', label: 'WC' },
  { id: 'medical', label: 'Med' },
  { id: 'exit', label: 'Exit' },
  { id: 'parking', label: 'Park' },
  { id: 'accessible', label: '♿' },
];

export function MatchdayDrawer() {
  const open = useSeatDropStore((s) => s.matchdayDrawerOpen);
  const setOpen = useSeatDropStore((s) => s.setMatchdayDrawerOpen);
  const tab = useSeatDropStore((s) => s.matchdayTab);
  const setTab = useSeatDropStore((s) => s.setMatchdayTab);
  const twinPinsVisible = useSeatDropStore((s) => s.twinPinsVisible);
  const setTwinPinsVisible = useSeatDropStore((s) => s.setTwinPinsVisible);
  const twinFilter = useSeatDropStore((s) => s.twinFilter);
  const setTwinFilter = useSeatDropStore((s) => s.setTwinFilter);
  const selectedPoiId = useSeatDropStore((s) => s.selectedPoiId);
  const setSelectedPoiId = useSeatDropStore((s) => s.setSelectedPoiId);
  const activeStand = useSeatDropStore((s) => s.activeStand);
  const bookedParkingId = useSeatDropStore((s) => s.bookedParkingId);
  const bookParking = useSeatDropStore((s) => s.bookParking);
  const accessibleRouteActive = useSeatDropStore((s) => s.accessibleRouteActive);
  const setAccessibleRouteActive = useSeatDropStore((s) => s.setAccessibleRouteActive);
  const matchdayPhase = useSeatDropStore((s) => s.matchdayPhase);
  const setMatchdayPhase = useSeatDropStore((s) => s.setMatchdayPhase);
  const eraMode = useSeatDropStore((s) => s.eraMode);
  const setEraMode = useSeatDropStore((s) => s.setEraMode);
  const setTimeOfDay = useSeatDropStore((s) => s.setTimeOfDay);
  const demoCart = useSeatDropStore((s) => s.demoCart);
  const addCartItem = useSeatDropStore((s) => s.addCartItem);
  const removeCartItem = useSeatDropStore((s) => s.removeCartItem);
  const clearCart = useSeatDropStore((s) => s.clearCart);
  const drillLevel = useSeatDropStore((s) => s.drillLevel);

  const [orderNotice, setOrderNotice] = useState<string | null>(null);

  if (!open) return null;

  const hasBreadcrumb = drillLevel !== 'bowl' && drillLevel !== 'intro';
  const closestGate = getClosestGate(activeStand);
  const visiblePois =
    twinFilter === 'all' ? TWIN_POIS : TWIN_POIS.filter((p) => p.category === twinFilter);
  const selectedPoi = TWIN_POIS.find((p) => p.id === selectedPoiId) ?? closestGate;

  const cartEntries = Object.entries(demoCart)
    .map(([id, qty]) => {
      const item = ALL_SHOP_ITEMS.find((x) => x.id === id);
      return item ? { item, qty } : null;
    })
    .filter(Boolean) as Array<{ item: (typeof ALL_SHOP_ITEMS)[number]; qty: number }>;
  const cartCount = cartEntries.reduce((s, e) => s + e.qty, 0);
  const cartTotal = cartEntries.reduce((s, e) => s + e.item.priceInr * e.qty, 0);

  const currentPhase = MATCHDAY_PHASES.find((p) => p.id === matchdayPhase) ?? MATCHDAY_PHASES[2];

  const placeDemoOrder = () => {
    setOrderNotice(`DEMO order placed (${cartCount} items • ${formatInr(cartTotal)}) — no real payment!`);
    clearCart();
    window.setTimeout(() => setOrderNotice(null), 3500);
  };

  return (
    <aside
      aria-label="Matchday Digital Twin and Services"
      className={`pointer-events-auto fixed bottom-16 sm:bottom-auto ${
        hasBreadcrumb ? 'sm:top-40' : 'sm:top-32'
      } left-3 right-3 sm:right-auto z-30 glass-card rounded-2xl p-3 max-w-[384px] mx-auto sm:mx-0 max-h-[calc(100vh-195px)] overflow-y-auto chip-scroll border-cyan/45 shadow-2xl`}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5">
          <MapIcon className="w-4 h-4 text-cyan" />
          <span className="font-display-tight text-xl text-ink leading-none">
            MATCHDAY TWIN
          </span>
          <span className="sticker-badge bg-cyan text-void text-[8px]">DEMO</span>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-muted hover:text-ink p-1 cursor-pointer"
          aria-label="Close Matchday drawer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-6 gap-0.5 bg-white/5 rounded-xl p-1 mb-2.5">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-lg py-1.5 flex flex-col items-center gap-0.5 text-[8px] font-mono font-bold uppercase cursor-pointer transition ${
              tab === id ? 'bg-cyan text-void' : 'text-muted hover:text-ink'
            }`}
          >
            <Icon className="w-3 h-3" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* CLICKABLE DIGITAL TWIN */}
      {tab === 'twin' && (
        <div className="flex flex-col gap-2 font-mono text-[10px]">
          <div className="flex items-center justify-between bg-lime/10 border border-lime/30 rounded-xl px-2.5 py-1.5">
            <div>
              <div className="text-[8px] text-lime uppercase">Recommended Entry Gate</div>
              <div className="text-[11px] font-bold text-ink">{closestGate.label}</div>
            </div>
            <button
              type="button"
              onClick={() => setTwinPinsVisible(!twinPinsVisible)}
              className={`px-2 py-1 rounded-lg text-[9px] font-bold uppercase cursor-pointer ${
                twinPinsVisible ? 'bg-lime text-void' : 'bg-white/10 text-ink'
              }`}
            >
              {twinPinsVisible ? '3D Pins ON' : 'Show Pins'}
            </button>
          </div>

          <div className="flex flex-wrap gap-1">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setTwinFilter(f.id)}
                className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase cursor-pointer ${
                  twinFilter === f.id ? 'bg-cyan text-void' : 'bg-white/5 text-muted hover:text-ink'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Clickable 2D Digital Twin SVG Map */}
          <svg
            viewBox="-210 -190 420 380"
            className="w-full h-44 rounded-xl bg-void-elev border border-white/12"
            aria-label="Clickable stadium digital twin map"
          >
            <rect x="-126" y="-102" width="252" height="204" rx="52" fill="#17122B" stroke="#8B5CF6" strokeWidth="2.5" />
            <rect x="-54" y="-34" width="108" height="68" fill="#166534" opacity="0.7" />
            <line x1="0" y1="-34" x2="0" y2="34" stroke="#E2E8F0" strokeWidth="1" opacity="0.6" />
            {visiblePois.map((poi) => {
              const active = selectedPoi.id === poi.id;
              return (
                <g
                  key={poi.id}
                  onClick={() => setSelectedPoiId(poi.id)}
                  style={{ cursor: 'pointer' }}
                >
                  <circle
                    cx={poi.x}
                    cy={poi.z}
                    r={active ? 14 : 11}
                    fill={poi.color}
                    stroke="#07060D"
                    strokeWidth={active ? 3 : 1.5}
                  />
                  <text
                    x={poi.x}
                    y={poi.z + 3.5}
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="bold"
                    fill="#07060D"
                  >
                    {poi.short}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="rounded-xl bg-white/5 border border-white/10 p-2">
            <div className="font-bold text-ink">{selectedPoi.label}</div>
            <div className="text-[9px] text-muted mt-0.5">{selectedPoi.note}</div>
          </div>

          <div className="rounded-xl bg-white/5 border border-white/10 p-2">
            <div className="text-[8px] uppercase text-lime font-bold mb-1">Smart Entry Gate Queues (est.)</div>
            <div className="grid grid-cols-2 gap-1 text-[8px]">
              {getSmartGateQueues().map((g) => (
                <div key={g.id} className="flex justify-between rounded bg-void-elev/80 px-1.5 py-1">
                  <span className="truncate">{g.label.split(' ')[1]}</span>
                  <span className={g.status === 'CLEAR' ? 'text-lime font-bold' : g.status === 'BUSY' ? 'text-pink' : 'text-cyan'}>
                    {g.waitMin}m • {g.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* FOOD / MERCH DEMO ORDERING */}
      {(tab === 'food' || tab === 'merch') && (
        <div className="flex flex-col gap-2 font-mono text-[10px]">
          <div className="text-[9px] text-amber-200 bg-amber-300/10 border border-amber-300/20 rounded-lg px-2 py-1">
            DEMO {tab === 'food' ? 'Food & Drink' : 'Merch Booth'} • No real payment or fulfillment
          </div>
          {(tab === 'food' ? FOOD_MENU : MERCH_ITEMS).map((item) => {
            const qty = demoCart[item.id] ?? 0;
            return (
              <div
                key={item.id}
                className="rounded-xl bg-white/5 border border-white/10 p-2 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-bold text-ink truncate">{item.name}</div>
                  <div className="text-[9px] text-muted">
                    <span className="text-lime font-bold">{formatInr(item.priceInr)}</span> • {item.pickupPoi}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {qty > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => removeCartItem(item.id)}
                        className="w-6 h-6 rounded bg-white/10 flex items-center justify-center cursor-pointer"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-4 text-center font-bold text-lime">{qty}</span>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => addCartItem(item.id)}
                    className="w-6 h-6 rounded bg-lime text-void flex items-center justify-center cursor-pointer"
                    aria-label={`Add ${item.name}`}
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}

          {orderNotice && (
            <div className="text-[10px] text-lime bg-lime/10 border border-lime/30 rounded-xl p-2">
              {orderNotice}
            </div>
          )}

          {cartCount > 0 && (
            <button
              type="button"
              onClick={placeDemoOrder}
              className="w-full rounded-xl bg-lime hover:brightness-110 text-void font-bold uppercase py-2 cursor-pointer"
            >
              Checkout {cartCount} DEMO item{cartCount > 1 ? 's' : ''} • {formatInr(cartTotal)}
            </button>
          )}
        </div>
      )}

      {/* PARKING BOOKING & 3D ROUTE */}
      {tab === 'parking' && (
        <div className="flex flex-col gap-2 font-mono text-[10px]">
          <div className="text-[9px] text-muted">
            Book a DEMO parking bay to illuminate the 3D approach route to your gate.
          </div>
          {PARKING_SLOTS.map((slot) => {
            const booked = bookedParkingId === slot.id;
            return (
              <div
                key={slot.id}
                className={`rounded-xl p-2.5 border flex items-center justify-between gap-2 ${
                  booked ? 'bg-cyan/15 border-cyan' : 'bg-white/5 border-white/10'
                }`}
              >
                <div>
                  <div className="font-bold text-ink">{slot.name}</div>
                  <div className="text-[9px] text-muted">{slot.note}</div>
                  <div className="text-[9px] text-lime mt-0.5">
                    {slot.priceInr === 0 ? 'FREE (DEMO)' : `${formatInr(slot.priceInr)} DEMO`} • {slot.spotsLeft} left
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => bookParking(booked ? null : slot.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[9px] font-bold uppercase cursor-pointer shrink-0 ${
                    booked ? 'bg-pink text-ink' : 'bg-cyan text-void'
                  }`}
                >
                  {booked ? 'Clear' : 'Book'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* ACCESSIBLE SEATS & STEP-FREE ROUTE */}
      {tab === 'access' && (
        <div className="flex flex-col gap-2.5 font-mono text-[10px]">
          <div className="text-[9px] text-amber-200 bg-amber-300/10 border border-amber-300/25 rounded-xl p-2">
            Demo layout only — verify real venue accessibility & lift availability before attending.
          </div>
          <div className="rounded-xl bg-white/5 border border-cyan/35 p-2.5 space-y-1">
            <div className="font-bold text-cyan">♿ Step-Free Bays & Companion Seating</div>
            <div className="text-[9px] text-muted">
              South & North Tier 1 edge bays (Lift A / Lift C) with zero stairs from P4 Accessible Priority drop-off.
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              const next = !accessibleRouteActive;
              setAccessibleRouteActive(next);
              if (next) bookParking('park-4');
            }}
            className={`w-full rounded-xl py-2.5 font-bold uppercase cursor-pointer ${
              accessibleRouteActive ? 'bg-lime text-void' : 'bg-cyan text-void'
            }`}
          >
            {accessibleRouteActive ? 'Step-Free Route ON ✓' : 'Show Step-Free 3D Route'}
          </button>
        </div>
      )}

      {/* FULL MATCHDAY TIME MACHINE */}
      {tab === 'sim' && (
        <div className="flex flex-col gap-2.5 font-mono text-[10px]">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[9px] text-muted">Era:</span>
            <div className="grid grid-cols-3 gap-1 flex-1">
              {(['2020', '2026', '2035'] as const).map((era) => (
                <button
                  key={era}
                  type="button"
                  onClick={() => {
                    setEraMode(era);
                    const st = useSeatDropStore.getState();
                    if (era === '2020') {
                      setTimeOfDay('day');
                      st.setThemePreset('cyber');
                      if (st.xrayMode) st.toggleXrayMode();
                    } else if (era === '2026') {
                      setTimeOfDay('night');
                      st.setThemePreset('cyber');
                    } else {
                      setTimeOfDay('night');
                      st.setThemePreset('ice');
                      if (!st.xrayMode) st.toggleXrayMode();
                    }
                  }}
                  className={`py-1 rounded-lg text-[9px] font-bold uppercase cursor-pointer ${
                    eraMode === era ? 'bg-violet text-ink' : 'bg-white/5 text-muted'
                  }`}
                >
                  {era === '2020' ? '2020 Retro' : era === '2026' ? '2026 Now' : '2035 Future'}
                </button>
              ))}
            </div>
          </div>
          <div className="text-[9px] text-muted">
            Step through a simulated matchday timeline (adjusts lighting & crowd flow).
          </div>
          <div className="flex flex-col gap-1">
            {MATCHDAY_PHASES.map((ph) => {
              const active = matchdayPhase === ph.id;
              return (
                <button
                  key={ph.id}
                  type="button"
                  onClick={() => {
                    setMatchdayPhase(ph.id);
                    setTimeOfDay(ph.timeOfDay);
                    useSeatDropStore.setState({ crowdEnergy: ph.energy });
                    if (ph.id === 'exit') {
                      setTwinPinsVisible(true);
                      setTwinFilter('exit');
                    }
                  }}
                  className={`rounded-xl px-2.5 py-2 border text-left cursor-pointer transition flex items-center justify-between ${
                    active ? 'bg-lime text-void border-lime' : 'bg-white/5 text-ink/90 border-white/10 hover:border-white/30'
                  }`}
                >
                  <div>
                    <div className="font-bold uppercase">{ph.time} • {ph.label}</div>
                    <div className={`text-[8px] ${active ? 'text-void/80' : 'text-muted'}`}>
                      Queue: {ph.gateQueue}
                    </div>
                  </div>
                  <span className="text-[9px] font-bold tabular-nums">{ph.energy}%</span>
                </button>
              );
            })}
          </div>
          <div className="rounded-xl bg-void-elev/90 border border-white/10 p-2 text-[9px] text-ink/90">
            <span className="text-lime font-bold uppercase">{currentPhase.label}: </span>
            {currentPhase.summary}
          </div>
        </div>
      )}
    </aside>
  );
}
