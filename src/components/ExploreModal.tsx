import { useMemo, useState } from 'react';
import { Calendar, Compass, Globe, MapPin, Music, ShieldCheck, Sparkles, Trophy, Users, X } from 'lucide-react';
import { formatInr } from '../data/seats';
import {
  CITIES,
  LANGUAGES,
  MODE_META,
  VENUES,
  type EventMode,
  type IndianCity,
  type LanguageCategory,
} from '../data/venues';
import { useSeatDropStore } from '../store/useSeatDropStore';

const MODE_ORDER: EventMode[] = ['football', 'cricket', 'show'];

export function ExploreModal() {
  const open = useSeatDropStore((s) => s.exploreModalOpen);
  const setOpen = useSeatDropStore((s) => s.setExploreModalOpen);
  const activeVenueId = useSeatDropStore((s) => s.activeVenueId);
  const selectVenue = useSeatDropStore((s) => s.selectVenue);
  const renderMode = useSeatDropStore((s) => s.renderMode);

  const [modeFilter, setModeFilter] = useState<'all' | EventMode>('all');
  const [cityFilter, setCityFilter] = useState<'All' | IndianCity>('All');
  const [langFilter, setLangFilter] = useState<'All' | LanguageCategory>('All');

  const filtered = useMemo(() => {
    return VENUES.filter((v) => {
      if (modeFilter !== 'all' && v.mode !== modeFilter) return false;
      if (cityFilter !== 'All' && v.city !== cityFilter) return false;
      if (langFilter !== 'All' && !v.languages.includes(langFilter)) return false;
      return true;
    });
  }, [modeFilter, cityFilter, langFilter]);

  if (!open) return null;

  return (
    <div
      className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-5 bg-void/90"
      role="dialog"
      aria-label="SEATDROP India Edition — Modes and Venues"
    >
      <div className="glass-card rounded-3xl w-full max-w-5xl max-h-[92vh] overflow-y-auto chip-scroll border-violet/45 p-4 sm:p-6 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Compass className="w-5 h-5 text-lime" />
              <h2 className="font-display-tight text-2xl sm:text-4xl text-ink leading-none">
                INDIA EDITION • 3 MODES
              </h2>
              <span className="sticker-badge bg-lime text-void text-[8px] sm:text-[9px]">
                DEMO • FICTIONAL
              </span>
            </div>
            <p className="text-[11px] font-mono text-muted mt-1">
              Cricket, Football & Live Shows across Indian cities. All teams, artists & scores are fictional; venues are{' '}
              <span className="text-amber-300 font-semibold">inspired by, not official</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-muted hover:text-ink p-1.5 rounded-xl bg-white/5 hover:bg-white/10 cursor-pointer shrink-0"
            aria-label="Close modes explorer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3 Mode Hero Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-4">
          {MODE_ORDER.map((m) => {
            const meta = MODE_META[m];
            const active = modeFilter === m;
            const Icon = m === 'cricket' ? Trophy : m === 'show' ? Music : Sparkles;
            const count = VENUES.filter((v) => v.mode === m).length;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setModeFilter(active ? 'all' : m)}
                className={`card-tilt text-left rounded-2xl p-3.5 border transition cursor-pointer flex flex-col gap-1.5 ${
                  active
                    ? 'bg-white/12 border-lime shadow-[0_0_24px_rgba(198,255,0,0.2)]'
                    : 'bg-white/5 border-white/10 hover:border-white/30'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-7 h-7 rounded-xl flex items-center justify-center text-void"
                      style={{ backgroundColor: meta.accent }}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="font-display-tight text-2xl text-ink leading-none">
                      {meta.label}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] font-bold text-muted">{count} venues</span>
                </div>
                <div className="text-[11px] font-sans text-ink/90">{meta.tagline}</div>
                <div className="text-[9px] font-mono text-muted uppercase">{meta.bowlShape}</div>
              </button>
            );
          })}
        </div>

        {/* City & Language Filters */}
        <div className="flex flex-col gap-2 mb-4 bg-white/[0.03] border border-white/10 rounded-2xl p-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-mono uppercase text-muted flex items-center gap-1 mr-1">
              <MapPin className="w-3 h-3 text-cyan" /> City
            </span>
            {CITIES.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => setCityFilter(city)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase cursor-pointer transition ${
                  cityFilter === city
                    ? 'bg-cyan text-void'
                    : 'bg-white/5 text-ink/80 hover:bg-white/15'
                }`}
              >
                {city}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[10px] font-mono uppercase text-muted flex items-center gap-1 mr-1">
              <Globe className="w-3 h-3 text-pink" /> Language
            </span>
            {LANGUAGES.map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLangFilter(lang)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold uppercase cursor-pointer transition ${
                  langFilter === lang
                    ? 'bg-pink text-ink'
                    : 'bg-white/5 text-ink/80 hover:bg-white/15'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        {/* Venue Cards Grid */}
        {filtered.length === 0 ? (
          <div className="text-center font-mono text-xs text-muted py-10">
            No venues match those filters. Try switching city or language to All.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filtered.map((venue) => {
              const isCurrent = venue.id === activeVenueId;
              return (
                <article
                  key={venue.id}
                  className={`rounded-2xl p-4 border flex flex-col gap-2.5 transition ${
                    isCurrent
                      ? 'bg-white/10 border-lime'
                      : 'bg-white/[0.04] border-white/12 hover:border-white/30'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className="sticker-badge text-void text-[8px]"
                          style={{ backgroundColor: venue.accentPrimary }}
                        >
                          {venue.tag}
                        </span>
                        <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-white/10 text-ink/85">
                          {venue.mode}
                        </span>
                        {isCurrent && (
                          <span className="text-[9px] font-mono uppercase font-bold text-lime">
                            • LIVE
                          </span>
                        )}
                      </div>
                      <h3 className="font-display-tight text-2xl text-ink mt-1.5 leading-none">
                        {venue.name}
                      </h3>
                      <div className="text-[10px] font-mono text-amber-200/90 mt-1 flex items-center gap-1">
                        <ShieldCheck className="w-3 h-3 shrink-0" />
                        <span>{venue.inspiredBy}</span>
                      </div>
                    </div>
                    <div className="text-right font-mono shrink-0">
                      <div className="text-sm font-bold text-lime tabular-nums">
                        {formatInr(venue.startingPriceInr)}+
                      </div>
                      <div className="text-[9px] text-muted uppercase">DEMO</div>
                    </div>
                  </div>

                  {/* Match / Artist & Event Details */}
                  <div className="rounded-xl bg-void-elev/80 border border-white/10 p-2.5">
                    <div className="font-mono text-xs font-bold text-ink">{venue.eventTitle}</div>
                    <div className="text-[10px] font-mono text-muted mt-0.5">
                      {venue.eventSubtitle}
                    </div>
                    {venue.showDetails && (
                      <div className="text-[10px] font-mono text-pink mt-1.5 space-y-0.5">
                        <div>Lineup: {venue.showDetails.headliner} + {venue.showDetails.supportActs.join(', ')}</div>
                        <div className="text-muted">Set: {venue.showDetails.setTime} ({venue.showDetails.duration})</div>
                        <div className="text-amber-200/80 text-[9px]">{venue.showDetails.acousticNote}</div>
                      </div>
                    )}
                    {venue.cricketStats && (
                      <div className="text-[10px] font-mono text-lime mt-1.5">
                        Live Demo: {venue.cricketStats.battingTeam} {venue.cricketStats.score} ({venue.cricketStats.overs} ov) • Chant: {venue.cricketStats.chantLabel}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-mono text-muted">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-cyan" /> {venue.city}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3 text-violet-bright" /> {venue.capacityLabel} cap.
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-pink" /> {venue.dateLabel}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 mt-auto">
                    <div className="flex flex-wrap gap-1">
                      {venue.languages.map((l) => (
                        <span
                          key={l}
                          className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/5 text-ink/75"
                        >
                          {l}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => selectVenue(venue.id)}
                      className="rounded-xl bg-lime hover:brightness-110 text-void font-mono text-[10px] font-bold uppercase tracking-wider px-3.5 py-2 cursor-pointer transition shrink-0"
                    >
                      {isCurrent
                        ? renderMode === '2d'
                          ? 'Resume 2D'
                          : 'Resume 3D'
                        : renderMode === '2d'
                          ? 'Enter 2D Venue'
                          : 'Enter 3D Venue'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
