# SEATDROP — Feature Tracker

Status legend:
- **Done** — Built, compiled, and browser-verified on desktop & mobile.
- **Partial** — Built & compiled, pending visual/browser verification or remaining venues/polish.
- **Simulated** — Client-side demo logic/data only (no backend, no real payments, no blockchain, no real-world APIs).
- **Not started** — Queued for a later batch.

> Note on branding: All teams, artists, events, prices, and match stats are **fictional**. Stadiums in the India edition are **"inspired by, not official"**. No backend or paid APIs are used.

---

## Original Phase 1 — The Stadium (`Done`)
| Feature | Status | Notes |
| --- | --- | --- |
| Oval bowl, 3 tiers, radial aisles | Done | Superellipse parametric bowl (`src/config/stadiumConfig.ts`) |
| VIP skyboxes & glowing roof ring | Done | 28-suite glazed ring + neon inner halo & dual outer pink bands |
| Floodlights, pitch, giant LED screens, lit park | Done | 4 cantilevered pylons, 8 roof pods, 105×68m pitch, scrolling ribbons, 220 trees, skyline |
| ~60,000 InstancedMesh seats with metadata | Done | **60,304** seats, fixed seed `20261222` (30.18% sold), typed arrays |
| Bloom & light beams + LOW quality mode | Done | Half-res Bloom + Fresnel cones (HQ); 6-tri seats + no bloom/beams (LOW) |
| Loading screen with progress, 0 console errors | Done | Verified in browser |
| Dev FPS / draw calls / triangles / GPU overlay | Done | Collapsed by default, `10s avg ✓` steady-state averager |
| Simple orbit controls + Above/Pitch/Upper presets | Done | Keys `1` / `2` / `3` |

## Original Phase 2 — Pick Your Seat (`Done`)
| Feature | Status | Notes |
| --- | --- | --- |
| Skippable intro drone flight | Done | `Skip intro` button, `Space`, `Esc`; respects reduced motion |
| Stand → Block → Row → Seat drill-down + Back | Done | GSAP moves, clickable breadcrumb, Back button, `Esc`/`Backspace` |
| Hover/tap highlight, price (INR), seats left | Done | O(1) dirty-slot `InstancedMesh` highlighting |
| Sold seats grey ("Gone. Too slow.") | Done | Crossed-out row chips + sold status card |
| 360° Seat POV at real eye height (+1.18m) | Done | Mouse/touch drag + Arrows/WASD |
| 2D SVG Mini-Map | Done | T1/T2/T3 switch, seamless oval, auto-collapse on phone (`M` toggle) |
| Two-stage raycasting (hulls → nearest seat) | Done | 108 hulls merged into **1** invisible mesh (`94–98` draw calls total) |
| Respects `prefers-reduced-motion` | Done | `src/hooks/useReducedMotion.ts` |

## Original Phase 3 — Gen Z Features (Batch 1, `Done` / `Simulated`)
| Feature | Status | Notes |
| --- | --- | --- |
| Vibe Meter per block (Hype/Chill/Photos/Budget) | Simulated | Zone scores computed deterministically from bowl geometry & INR price |
| 3D bowl Vibe Tint heatmap | Done | O(1) block×tier hex lookup over all 60,304 seats |
| "Find my vibe" 3-question quiz | Done | Suggests 3 distinct available seats with direct jump to POV |
| Squad Mode (2–8 side-by-side, aisle-safe) | Done | Same row, never crosses aisle; INR split + `?squad=...` share link |
| Family Booking mode | Simulated | Favors gentle-rake T2/T1 sideline rows + 25% DEMO kid discount |
| Day / Golden Hour / Night lighting toggle | Done | Sky dome, fog, directional sun, floodlights, LED boost |
| Goal Mode (flashlights, confetti, light show) | Done | Sound OFF by default; synthesized Web Audio roar & horn |
| Test Shot sightline preview | Simulated | Curling free-kick arc + **estimated** distance, angle & sun glare |
| Phone default LOW + auto-fallback <24 FPS | Done | Verified auto-fallback toast + mobile `LOW` default |

## Original Phase 4 — Ticket & Polish (Batch 2, `Done` / `Simulated`)
| Feature | Status | Notes |
| --- | --- | --- |
| Holographic tilt ticket (mouse/phone gyro) | Done | Verified on desktop & `390×844` mobile; mouse/gyro sheen & tilt |
| Real 3D Seat POV snapshot inside ticket | Done | Zero-overhead `captureViewSnapshot()` on demand; single & squad modes isolated |
| Clearly marked DEMO QR code | Done | Local `qrcode` PNG with `DEMO QR` stamp, `DEMO • NOT VALID` |
| Upgrade to VIP skybox fly-in + A/B compare | Done | Verified side-by-side seat vs VIP glass suite POV + `PLATINUM` upgraded ticket (`+₹5,500 DEMO`) |
| 1080×1920 PNG story card download | Done | Verified download `seatdrop-demo-E-T2-E02-R10-S05.png` (`2,539,760` bytes, `1080×1920` PNG) |
| Collectible ticket stub (no blockchain) | Simulated | Local `localStorage` vault ("My Drops"), rarity & edition `#` — verified `Collectibles (1)` tab |
| Auto-Tour reel mode (LOW & HQ, stoppable) | Done | 6-stop GSAP loop; verified start & `Stop` (`data-testid="tour-stop"`) in LOW & HQ |
| README with setup, features & simulated notes | Done | `seatdrop/README.md` |
| Breadcrumb clearance, pill contrast & mobile drawer | Done | Fixed active pill contrast (`.glass-card` gradient bleed) & `<sm` `SelectionHud` overlap |

---

## Batch 3 — India Edition & Three Modes (`Done` / `Simulated`)
### Home & Venue Catalog
| Feature | Status | Notes |
| --- | --- | --- |
| Home screen cards: Cricket, Football, Live Shows | Done | Lazy `ExploreModal.tsx` (`9.16 kB`) — verified desktop & mobile |
| Browse by city & regional language category | Done | 5 Indian cities + 7 language filters (`Tamil` filter verified) |
| Regional events & artist/event details cards | Done | Fictional lineups, timings, gates, chants, languages |
| Inspired-by venues (one cricket + one show first) | Done | Narendra Modi, Chepauk, Wankhede, Chinnaswamy, Eden Gardens, Salt Lake (*inspired by, not official*; shared parameterized 3D bowls per mode) |

### Cricket Mode
| Feature | Status | Notes |
| --- | --- | --- |
| Much bigger circular/oval cricket bowl | Done | Lazy `CricketVenueScene.tsx` (`13.5 kB`), `12,632` low-poly seat markers in oversized 3-tier circular/oval shell (`58.7 FPS` LOW) |
| Pitch strip, wickets, boundary rope, sight screens | Done | Verified 22-yard strip, wickets, 30-yard circle, boundary rope, sight screens |
| Pavilion, dugouts, fan zones | Done | North glazed pavilion, East/West dugouts, 4 corner fan zones |
| Cricket scoreboard & match stats | Simulated | Live demo scoreboard (`GCM 186/4`), overs, CRR, target, last 6 balls |
| Boundary finder & six-hit zone | Simulated | Highlight overlays with estimated catch/landing zones |
| Six celebration & ball trajectory arc | Done | Verified blazing arc, `SIX! 98m (est.)`, confetti (zero-GC reused color) |
| Cricket crowd chants (sound off by default) | Done | Visual chant pulse wave + synthesized Web Audio dhol/clap rhythm |

### Football Mode (extending Pulse Arena / VORTEX FC vs NEON UNITED)
| Feature | Status | Notes |
| --- | --- | --- |
| Goals, corners, tunnel, supporter zones | Done | Added player tunnel, 4 animated corner flags & Ultras zone glow |
| Football scoreboard | Done | Live animated LED scoreboards (`VTX 2:1 NEU`) |
| Goal-view, midfield, corner & goal-line views | Done | Collapsible `Match Cams • VAR • Derby` preset dock |
| Penalty POV & VAR-style review screen | Simulated | Penalty camera + centered simulated offside calibration lines |
| Derby mode | Done | Split-bowl Home/Away colors & roof halo accents (`55.5 FPS` LOW) |

### Live Shows Mode
| Feature | Status | Notes |
| --- | --- | --- |
| Main stage, giant LED walls, laser beams | Done | Lazy `ShowVenueScene.tsx` (`9.7 kB`), sweeping lasers in HQ |
| Standing pit, front-row & GA zones | Done | Front-row rail + animated GA pit dots + flanking stands (`59.5 FPS` LOW) |
| VIP & backstage zones | Done | Elevated VIP deck + backstage compound with camera presets |
| Stage view preview | Done | `Front Row`, `GA Pit`, `VIP Deck`, `Backstage`, `Soundboard`, `Balcony` |
| EDM / Bollywood / Regional themes | Done | Live shifts LED walls, colors, roof halo & optional synth stab |
| Wristbands, flashlight wave & memory ticket | Done | Synced LED glow waves + memory ticket (*no acoustic rating without real data*) |

---

## Batch 4 — Smart Features (`Done` / `Simulated`) *(Futuristic features 1–10)*
| # | Feature | Status | Notes |
| --- | --- | --- | --- |
| 1 | Smart seat recommender | Done | Profile-weighted `For You` tab ranking open seats across 60,304 bowl (`SmartDrawer.tsx` `15.1 kB` lazy) |
| 2 | Typed & voice search | Done | Query parser (`under 2000`, `south t2`, `row 5`) + Web Speech API optional mic with graceful fallback |
| 3 | Stadium assistant (rule-based chat) | Simulated | Local intent engine (`Ask` tab), zero external LLM / paid API |
| 4 | Fan profile | Done | Saved in `localStorage` (name, budget, vibe, tier, explored history) — tunes `For You` live |
| 5 | View score `/100` | Simulated | Deterministic geometry estimate (distance, angle, elevation, photo framing) |
| 6 | Heatmap (price, popularity, seats left, quality) | Done | O(1) 3D bowl overlay (**0 extra draw calls**, `58.4–60.0 FPS` LOW) + legend |
| 7 | Floating seat info panel | Done | `FloatingSeatPanel.tsx` (`6.0 kB` lazy) — View Score, demand price, hold & compare pins |
| 8 | Any-two-seat side-by-side comparison | Done | `SeatCompareModal.tsx` (`3.9 kB` lazy) — dual real 3D POV snapshots & delta metrics |
| 9 | Temporary seat hold countdown | Simulated | Client-side 5-minute DEMO timer (`Held 4:54` verified), auto-expiry notice |
| 10 | Demand-based demo pricing | Simulated | Occupancy surge curve (`+0% to +28% DEMO`), toggleable `ON` / `BASE` |

## Batch 5 — Fun, Games, Atmosphere & Rewards (`Done` / `Simulated`) *(Futuristic features 11–24)*
| # | Feature | Status | Notes |
| --- | --- | --- | --- |
| 11 | Space-to-stadium intro flight | Done | Orbital starfield + stylized Earth globe dive via GSAP (`Space Dive` button) |
| 12 | Weather presets (rain, mist, clear, haze) | Done | Falling rain `Points` + fog shifts (`AtmosphereFX.tsx` `5.46 kB` lazy) |
| 13 | Interactive crowd chants | Done | Mode-specific chant pills + visual wave + optional Web Audio rhythm (sound off by default) |
| 14 | Crowd energy meter | Simulated | Live `0–100%` gauge boosted by chants & pyro (`64% → 88%` verified) |
| 15 | Fireworks & festival lasers | Done | Instanced burst rings + additive laser cones (`36.4 FPS` w/ all FX ON) |
| 16 | Fan passport (local stamps) | Simulated | `localStorage` venue stamps (`Pulse Arena`, Cricket, Live Show) |
| 17 | Achievement badges | Done | 8 unlockable badges (`Bowl Scout`, `Space Diver`, `Pyro Crew`, etc.) |
| 18 | Local leaderboard (demo) | Simulated | Fictional peer XP rankings vs local player XP |
| 19 | Custom fan avatar | Done | Live SVG avatar builder (jersey, cap/crown/bandana, shades/mic) saved locally |
| 20 | Theme customizer | Done | Live CSS var swaps (`Cyber Neon`, `Solar Gold`, `Ice Matrix`, `Desi Sunset`) |
| 21 | AI-style camera director | Simulated | Rule-based 5-shot GSAP sequencer (`● DIRECTOR` cue + Stop) |
| 22 | Player holograms | Done | Single `InstancedMesh` 22 translucent pitch markers (4-3-3 formations) |
| 23 | Starting lineups / setlist panel | Simulated | Fictional squads & concert setlist per active mode |
| 24 | Simulated live match events feed | Simulated | Rotating mode-specific demo ticker clearly labeled `DEMO` |

## Batch 6 — Matchday, Digital Twin & Accessibility (`Done` / `Simulated`) *(Futuristic features 25–32)*
| # | Feature | Status | Notes |
| --- | --- | --- | --- |
| 25 | Clickable digital twin map | Done | Desktop `1440×900` & mobile `390×844` verified (3D POI pins + 18-pin SVG map, `0` errors) |
| 26 | Gates & entry recommendations | Done | Desktop & mobile verified (`Gate C` recommended; tapping `GA` SVG pin updated to `Gate A`) |
| 27 | Food & beverage demo ordering | Simulated | Desktop & mobile verified (`366px` drawer width, `0` overflow; DEMO order cart) |
| 28 | Merchandise demo booth | Simulated | Desktop & mobile verified (`VORTEX FC Away Jersey ₹1,799` DEMO cart) |
| 29 | Restrooms, medical & emergency exits | Done | Desktop & mobile verified (`Med`, `Exit`, `All` filter chips & 3D pins) |
| 30 | Parking booking & approach route | Simulated | Desktop & mobile verified (`P1 North EV Lot` → Gate A cyan 3D route) |
| 31 | Accessible seats & step-free routes | Simulated | Desktop & mobile verified (disclaimer + lime step-free route) |
| 32 | Full matchday simulator | Simulated | Desktop & mobile verified (`5:30 PM → 9:55 PM` + Time Machine `2020/2026/2035`) |

## Batch 7 — Experimental (`Done` / `Simulated` — fallback verified desktop & mobile) *(Futuristic features 33–35)*
| # | Feature | Status | Notes |
| --- | --- | --- | --- |
| 33 | WebXR VR mode | Done | Desktop & mobile `390×844` verified (`navigator.xr` check + stereo fallback preview; real headset untested) |
| 34 | AR-style navigation preview | Simulated | Desktop & mobile `390×844` verified (`AR-STYLE DEMO`, compass, `1/3 → 2/3`; real WebXR AR headset/cam untested) |
| 35 | Virtual fan lounge (simulated avatars) | Simulated | Desktop & mobile `390×844` verified (`DevSynth` cleanly above `LIVE HOLO PITCH`; minor touch between `YOU` bubble & `MeeraSixes` label at `390px`) |

---

## Groups A–F Expansion (`Done` / `Simulated` — desktop verified, mobile spot-checked)
> Single shared booking engine: `src/data/bookingEngine.ts` (Football, Cricket & Live Shows). Zero `CSK`/`MI`/`RCB`/`KKR` branding. Zero backend / zero paid APIs.

### Group A — Social
| Feature | Status | Notes |
| --- | --- | --- |
| Seat Flex card | Simulated | Verified in `HolographicTicket` & both `1080×1920` PNG exports (`LOCKED IN & LOUD`, `THIS VIEW GOES HARD`, `DEMO QR`) |
| Fan Personality quiz | Simulated | Upgraded `"Find my vibe"` quiz in `VibePanel` (`ULTRA ROARER`, `BUDGET LEGEND`, `GOLDEN HOUR SNIPER`, `TACTICAL BRAIN`) |
| Seat Roulette (free, no gambling) | Done | Desktop verified (`W06 • R10 • S7`, `₹1,299` under `₹4,500` budget) inside `SmartDrawer` (`For You`) |
| Stadium Battle Pass (no payments) | Simulated | 5-level free XP track inside `FunDrawer` (`XP` tab) earned by exploring |
| Squad Drop | Simulated | Round-trip verified (`?squad=W-T3-W05-R11-S01..S04&quality=low` hydrated `₹1,377` split + `✓ Squad Landing` banner; no live server) |

### Group B — Cricket
| Feature | Status | Notes |
| --- | --- | --- |
| Six Hunter | Simulated | `Six Zone` overlay readout (`68% est. catch zone, deep mid-wicket`) verified w/ pink highlight |
| Six Prediction POV | Done | Desktop verified (`Six Pred` camera tracing crease → upper landing deck) |
| Fan Army zones | Done | Desktop verified + **fixed `fanzone` camera (`[-52, 20, 48]`)** so bowl & banner frame cleanly |
| Six Mode | Done | Desktop verified (`SIX MODE • 98m (est.) • BALL ARC LIVE` + magenta arc + lime apex marker ring + confetti) |
| Dugout Insider | Done | Desktop verified (`Dugout` camera looking across pitch) |

### Group C — Football
| Feature | Status | Notes |
| --- | --- | --- |
| Goal Cam | Done | Desktop verified (`Goal View` low behind-the-goal camera) |
| Ultra Fan Zone | Done | Desktop verified (`Ultras` zone glow + toggle) |
| Penalty Experience | Simulated | Desktop verified (`Take Penalty` spot-kick camera head-on) |
| Tactical View | Done | Desktop verified (`Tactical` elevated midfield broadcast preset) |
| Derby Night | Done | Desktop verified (`Derby Night ON` split-bowl colors) |

### Group D — Live Shows
| Feature | Status | Notes |
| --- | --- | --- |
| Stage Drop | Done | Verified + **fixed distinct OFF/ON button styling** (`Stage Drop` outline → pink pulsing `Drop LIVE!`) |
| Front Row or Nothing | Done | Desktop verified (`Front-Row Barrier · ₹6,999 · 214 left`) |
| Human Light Show | Done | Desktop verified (`Light Show` rainbow wristband wave across stands) |
| Artist Entrance | Done | Verified + **fixed raised camera (`[-52, 8.2, 0]`)** down cyan thrust catwalk over GA pit |
| Memory Unlock | Simulated | Desktop verified (`"Memory Unlocked & saved locally (no blockchain / no NFT)!"`, `Collectibles (2) → (3)`) |

### Group E — India
| Feature | Status | Notes |
| --- | --- | --- |
| India Pride lighting & waves | Done | Desktop verified (Saffron/White/Green 3-tier wave, `0` extra draw calls) |
| Street Food Map | Simulated | Upgraded regional menu (Vada Pav, Mirchi Bajji, Kathi Roll, Dabeli, Filter Coffee) |
| Regional Fan Culture (Tamil, Telugu, Hindi, Kannada) | Simulated | Verified `Telugu` filter matching `MOTERA TITAN DOME` + 4-language fictional chants |
| Smart Entry Gate | Simulated | Verified simulated queue wait comparison across Gates A–D (`est.`) |
| Festival Fusion | Done | Desktop verified (warm multi-color festive bowl burst) |

### Group F — Futuristic
| Feature | Status | Notes |
| --- | --- | --- |
| SeatDrop AI Bestie | Simulated | Desktop verified updated `god mode` reply (rule-based local bot, no paid LLM API) |
| Stadium X-Ray | Done | Desktop verified (`Solid Canopy ↔ X-Ray Wireframe` revealing all tiers, VIP ring & Team Entrance) |
| Teleport to Your Seat | Done | Desktop verified (`S-T3-S05-R03-S33` instant warp to 360° Seat POV) |
| Dream Stadium Generator | Simulated | Local custom arena name + live palette preview in `FunDrawer` (`Theme`) |
| Matchday Time Machine | Simulated | Desktop verified (`2020 Retro` Day+Solid, `2026 Now` Night+Solid, `2035 Future` Night+X-Ray) |

---

## Final Upgrade Pass (`Done` / `Partial` / `Simulated` — QA Verified + Bug Fixes Applied)
> All **4 deploy gates**, **5 bug fixes**, **Live Shows HQ lasers (`51.4 FPS` `10s avg ✓`)**, and **mobile `390×844`** passed in single-tab testing (`0` console errors).

### 7 Added Features
| Feature | Status | Notes |
| --- | --- | --- |
| 1. Drone Mode (`Orbit`, `Land Seat`; `Free Fly` manual) | Partial | Lazy `DroneAndEntranceFX.tsx` (`4.80 kB`). `Orbit`, `Off` & `Land Seat` (`S02 • R14 • S8`) verified on desktop; keyboard `Free Fly` (`WASD` + `Q`/`E`) pending manual key check |
| 2. God Mode (Unified Control Deck) | Done | Lazy `GodModePanel.tsx` (`7.91 kB`). Verified desktop (w/ **`~21px` clearance fix below `Drops`**) & mobile `390×844` |
| 3. Team Entrance Walkout | Done | Desktop verified (via X-Ray): glowing purple LED carpet, pylons, emerging 11-player lines, `96%` roar, clean stop (`0` draw calls off; sound off by default) |
| 4. Ticket Skin Lab | Done | Verified `Gold` & `Cyber` border gradients + embedded `PR Priya` avatar badge; zero stall after modal GPU fix |
| 5. Main Character Moment Poster | Done | Downloaded & visually inspected `seatdrop-main-character-S-T3-S05-R03-S33.png` (`1080×1920`, `2.59 MB`) — **verified `PULSE ARENA • MAIN CHARACTER MOMENT • PRIYA` subtitle fix** |
| 6. Fan Wall (local demo, no uploads) | Simulated | Desktop & mobile `390×844` verified (`🔥 Fire View` posted under `Priya (You)`, zero uploads/backend) |
| 7. Stadium Mood Engine | Simulated | Desktop verified `Festival Finale` (`96%`), `Rainy Derby` (`88%`, rain), `Match Tension` (`78%`, clear) |

### Targeted Upgrades & Bug Fixes Verified
| Feature | Status | Notes |
| --- | --- | --- |
| Modal GPU Stall Fix (`backdrop-blur` + `frameloop`) | Done | Removed full-screen `backdrop-blur-*` across 5 modals & `mix-blend-screen` on ticket; paused `<Canvas>` via `frameloop="demand"` during opaque modals. Eliminated Intel UHD stalls completely |
| Seat Battle (`SeatCompareModal.tsx`) | Done | Verified winner banner (`Seat A Wins`), reasons checkmarks (`10m closer`, `14° vs 32°`), `Δ Price: ₹50`, zero stall |
| AR Portal (`LabsModal.tsx`) | Simulated | Desktop & mobile `390×844` verified real `navigator.xr.isSessionSupported('immersive-ar')` fallback notice + waypoints `1/3 → 2/3` |
| Voice Commands (`SmartDrawer.tsx`) | Partial | Wired for `rain`, `night`, `firework`/`pyro`, `x-ray`, `drone`, `god mode`, `entrance`/`walkout` (requires real microphone — pending manual test) |
| SeatDrop AI Bestie (`smart.ts`) | Simulated | Verified updated `god mode` rule-based reply |
| Cricket Six-Curve Apex Marker | Done | Visually verified lime apex ring (`~48m est.`) during `Hit Six!` |
| Squad Landing Notice (`SquadPanel.tsx`) | Done | Verified `✓ Squad Landing • Exact shared seats hydrated` on `?squad=...` round-trip |
| Live Shows HQ Lasers (`?quality=high`) | Done | Verified `final_step_352.png`: 5 sweeping cyan & lime additive beams + Bloom (**`51.4 FPS` `10s avg ✓`**, `31` draw calls, `96,048` tris, `3,324` seats) |
| Mobile `390×844` Check | Done | Verified auto-`LOW`, zero overflow across `TopBar`, `Twin`, `Labs`, `GodModePanel`, and `Ticket Modal` (`0` console errors) |

---

## SEATDROP INDIA Motion Polish Layer (`Done` — `transform` & `opacity` only, `0` new libraries)
> Audited existing animations first (no duplicates). Slowed Goal Mode (`5 Hz → 2 Hz`) & Live Shows `Stage Drop` (`5/s → ≤1.5/s`) under the `3 flashes/sec` safety limit. All overlays `pointer-events-none`; reduced-motion respected; lighter on `LOW`/phones.

| Feature | Status | Notes |
| --- | --- | --- |
| 1. Neon portal entry (`< 4s`, once/visit) | Done | `sessionStorage` (`seatdrop_intro_seen`), skippable `3.1s` drone fly-in; verified plays once & skips on reload |
| 2. `"ENTER THE ARENA"` 3D word reveal | Done | Word-by-word CSS `rotateX` + `translateY` + `opacity` reveal |
| 3. Mode switch portal wipe | Done | `ModeWipeOverlay.tsx` (`280ms` LOW / `420ms` HQ, `pointer-events-none`) |
| 4. Seat fast teleport, energy ring & stand wave | Done | `0.28s` teleport (`856ms` click→POV), expanding selected-seat ring, `0`-draw-call-at-rest stand light wave |
| 5. Event FX (`SIX!` burst, goal shockwave, drop countdown) | Done | Cricket `SIX!` badge pop + impact burst ring, pitch Goal shockwave (`≤ 2 Hz`), non-blocking `3 → 2 → 1 → DROP!` (`≤ 1.5 Hz`) |
| 6. UI micro-motion (tilt, magnetic, ripple, neon border, flip, radar) | Done | Desktop-only tilt/magnetic (`motionFx.ts`), delegated ripple, neon primary CTA border, price/count flips, HQ-only mini-map radar sweep |
| 7. Ticket 3D unfold & scanline reveal | Done | `sd-ticket-unfold` + single `sd-ticket-scanline` (no `backdrop-blur`, no `mix-blend-mode`) |
| 8. Ambient stadium breathing light | Done | Calm `~5.5s` sine halo pulse across Football, Cricket & Live Shows (`0` extra draw calls) |
| **Before → After FPS (`10s avg ✓`)** | Done | Football `LOW`: `58.3 → 59.5 FPS` (`105` calls) · Cricket `LOW`: `60.0 → 58.1 FPS` (`38` calls) · Live Shows `HQ`: `51.4 → 59.6 FPS` (`31` calls) |
