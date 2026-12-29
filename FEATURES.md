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

## Batch 6 — Matchday, Digital Twin & Accessibility (`Partial` / `Simulated` — desktop verified, mobile pending) *(Futuristic features 25–32)*
| # | Feature | Status | Notes |
| --- | --- | --- | --- |
| 25 | Clickable digital twin map | Partial | Desktop `1440×900` verified (3D POI pins + 18-pin SVG map, `0` errors); mobile `390×844` pending |
| 26 | Gates & entry recommendations | Partial | Desktop verified (`Gate C` recommended; clicking SVG pin updated to `Gate A`); mobile pending |
| 27 | Food & beverage demo ordering | Simulated | Desktop verified (`2 items • ₹548` DEMO order confirmation); mobile pending |
| 28 | Merchandise demo booth | Simulated | Desktop verified (`VORTEX FC Away Jersey ₹1,799` DEMO cart); mobile pending |
| 29 | Restrooms, medical & emergency exits | Partial | Desktop verified (`Med`, `Exit`, `All` filter chips & 3D pins); mobile pending |
| 30 | Parking booking & approach route | Simulated | Desktop verified (`P1 North EV Lot` → Gate A cyan 3D route, `61 FPS` live); mobile pending |
| 31 | Accessible seats & step-free routes | Simulated | Desktop verified (disclaimer + lime step-free route, `60 FPS` live); mobile pending |
| 32 | Full matchday simulator | Simulated | Desktop verified (`5:30 PM` Golden Hour → `9:55 PM` Night + Exit pins, `42.0 FPS` avg); mobile pending |

## Batch 7 — Experimental (`Partial` / `Simulated` — desktop verified, mobile pending) *(Futuristic features 33–35)*
| # | Feature | Status | Notes |
| --- | --- | --- | --- |
| 33 | WebXR VR mode | Partial | Desktop verified (`navigator.xr` check + split-eye stereo fallback preview); mobile/headset pending |
| 34 | AR-style navigation preview | Simulated | Desktop verified (compass, `AR-STYLE DEMO`, waypoint `1/3 → 2/3`); mobile/camera pending |
| 35 | Virtual fan lounge (simulated avatars) | Simulated | Desktop verified (5 bots + `YOU` + `Cheer 🔥` chat); fixed `DevSynth` label overlap (`x:50, y:18`); mobile pending |

---

## Groups A–F Expansion (`Partial` / `Simulated` — built, pending browser pass)
> Single shared booking engine: `src/data/bookingEngine.ts` (Football, Cricket & Live Shows). Zero `CSK`/`MI`/`RCB`/`KKR` branding. Zero backend / zero paid APIs.

### Group A — Social
| Feature | Status | Notes |
| --- | --- | --- |
| Seat Flex card | Simulated | Upgraded `HolographicTicket` & story PNG with View Score `est.` & flex headline (`MAIN CHARACTER VIEW`, `LOCKED IN & LOUD`) |
| Fan Personality quiz | Simulated | Upgraded `"Find my vibe"` quiz in `VibePanel` (`ULTRA ROARER`, `BUDGET LEGEND`, `GOLDEN HOUR SNIPER`, `TACTICAL BRAIN`) |
| Seat Roulette (free, no gambling) | Partial | Spins random open seat under `maxBudgetInr` inside `SmartDrawer` (`For You` tab) |
| Stadium Battle Pass (no payments) | Simulated | 5-level free XP track inside `FunDrawer` (`XP` tab) earned by exploring |
| Squad Drop | Simulated | Upgraded `SquadPanel` shareable fixed-seed link (`no live multiplayer server`) |

### Group B — Cricket
| Feature | Status | Notes |
| --- | --- | --- |
| Six Hunter | Simulated | `Six Zone` overlay readout (`68% est. catch zone, deep mid-wicket`) |
| Six Prediction POV | Partial | New `Six Pred` camera tracing crease → upper landing deck |
| Fan Army zones | Partial | `Fan Army` preset + labeled Home (`E/N`) vs Away (`W/S`) zones |
| Six Mode | Partial | Upgraded `Hit Six!` celebration (`SIX MODE • 98m est.`) |
| Dugout Insider | Partial | New `Dugout` camera preset looking across the 22-yard pitch |

### Group C — Football
| Feature | Status | Notes |
| --- | --- | --- |
| Goal Cam | Partial | Low behind-the-net `Goal View` preset |
| Ultra Fan Zone | Partial | Glowing `Ultras` end zones + Derby night banner |
| Penalty Experience | Simulated | `Take Penalty` jumps to spot-kick POV & fires ball arc |
| Tactical View | Partial | New elevated `Tactical` broadcast drone preset (pairs w/ Player Holograms) |
| Derby Night | Partial | Upgraded `Derby Night ON` split-bowl + roof halo accents |

### Group D — Live Shows
| Feature | Status | Notes |
| --- | --- | --- |
| Stage Drop | Partial | Strobe pulse + crowd energy spike (`Drop LIVE!`) |
| Front Row or Nothing | Partial | Barricade rail preset + remaining count |
| Human Light Show | Partial | New `Light Show` rainbow wristband wave across stands |
| Artist Entrance | Partial | New `Entrance` camera tracing backstage → thrust catwalk |
| Memory Unlock | Simulated | Saving Live Show ticket unlocks local memory badge + `UNLOCKED MEMORY` stamp |

### Group E — India
| Feature | Status | Notes |
| --- | --- | --- |
| India Pride lighting & waves | Partial | Optional Saffron/White/Green 3-tier wave across 60,304 seats (`0` extra draw calls) |
| Street Food Map | Simulated | Upgraded menu w/ regional stalls (Vada Pav, Mirchi Bajji, Kathi Roll, Dabeli, Filter Coffee) |
| Regional Fan Culture (Tamil, Telugu, Hindi, Kannada) | Simulated | Added `Telugu` filter + fictional culture cards (zero official IPL teams) |
| Smart Entry Gate | Simulated | Added simulated queue wait comparison across Gates A–D (`est.`) |
| Festival Fusion | Partial | Optional multi-color celebratory bowl burst toggle |

### Group F — Futuristic
| Feature | Status | Notes |
| --- | --- | --- |
| SeatDrop AI Bestie | Simulated | Upgraded rule-based local assistant (`no paid LLM API`) + X-Ray shortcut |
| Stadium X-Ray | Partial | Translucent wireframe roof & outer shell revealing all 3 tiers & VIP ring |
| Teleport to Your Seat | Partial | Instant zero-motion warp into 360° Seat POV (`FloatingSeatPanel`) |
| Dream Stadium Generator | Simulated | Local custom arena name + live palette preview in `FunDrawer` (`Theme`) |
| Matchday Time Machine | Simulated | Era selector (`2020 Retro` / `2026 Now` / `2035 Future`) wired to live visual state shifts + 5-phase timeline |

---

## Final Upgrade Pass (`Partial` / `Simulated` — built & compiled, full browser re-check blocked by webview timeouts)
> Production build verified clean (`tsc -b && vite build`, `0` errors). All 7 new modules lazy-loaded where heavy. Per strict verification rules, items below stay `Partial` / `Simulated` until verified end-to-end on desktop & mobile.

### 7 Added Features
| Feature | Status | Notes |
| --- | --- | --- |
| 1. Drone Mode (`Free Fly`, `Orbit`, `Land Seat`) | Partial | Lazy `DroneAndEntranceFX.tsx` (`4.80 kB`). `WASD`/Arrows + `Q`/`E` + `Shift`, `OrbitControls` disabled while active (`CameraRig`, `CricketVenueScene`, `ShowVenueScene`), GSAP landing dive → `teleportToSeat()` |
| 2. God Mode (Unified Control Deck) | Partial | Lazy `GodModePanel.tsx` (`7.91 kB`, amber `God` pill). Controls sport/mode, Mood Engine, Roof X-Ray, lights, India Pride, Festival, Screen Pulse, Fireworks, Weather, Crowd Roar slider, Team Entrance, Drone Mode, Camera Director, Teleport Seat. Mutually exclusive w/ other drawers |
| 3. Team Entrance Walkout | Partial | Football-only inside `DroneAndEntranceFX.tsx` (`0` draw calls when off): pulsing LED carpet, 8 flanking neon pylons, 2 emerging 11-player instanced squad lines, optional Web Audio roar (sound OFF by default) |
| 4. Ticket Skin Lab | Partial | `HolographicTicket.tsx` + `CheckoutModal.tsx`: 5 skins (`Holo`, `Gold`, `Cyber`, `Sunset`, `Pitch`) + embedded custom Fan Avatar badge |
| 5. Main Character Moment Poster | Partial | `CheckoutModal.tsx` + `storyCard.ts`: `1080×1920` PNG poster export with avatar badge, active stadium, seat & DEMO QR |
| 6. Fan Wall (local demo, no uploads) | Simulated | `LabsModal.tsx` `Fan Wall` tab (`localStorage` key `seatdrop_fan_wall_v1`, preset reactions only, zero file uploads, zero backend) |
| 7. Stadium Mood Engine | Simulated | 6 auto presets (`Match Tension`, `Goal Explosion`, `Rainy Derby`, `Festival Finale`, `Sunrise Chill`, `Death Over`) coordinating lighting, weather, pyro, crowd energy & bowl modes |

### Targeted Upgrades
| Feature | Status | Notes |
| --- | --- | --- |
| Seat Battle (`SeatCompareModal.tsx`) | Partial | Added explicit winner banner, multi-factor reasons (`closer`, `angle`, `elevation`, `saves ₹X`) & `Δ Price` readout |
| AR Portal (`LabsModal.tsx`) | Partial | Added real `navigator.xr.isSessionSupported('immersive-ar')` check with graceful corridor preview fallback |
| Voice Commands (`SmartDrawer.tsx`) | Partial | Extended optional Web Speech API handler for `rain`, `night`, `firework`/`pyro`, `x-ray`, `drone`, `god mode`, `entrance`/`walkout` |
| SeatDrop AI Bestie (`smart.ts`) | Simulated | Added rule-based intents for `drone`, `god mode`, `mood`, `entrance`, `fan wall`, `skin`, and updated `gate/parking/food` reply to reference `Twin` |
| Cricket Six-Curve Apex Marker | Partial | Added lime apex height marker ring (`~48m est.`) inside `CricketVenueScene.tsx` during `sixHitActive` |
| Squad Landing Notice (`SquadPanel.tsx`) | Partial | Shows `✓ Squad Landing • Exact shared seats hydrated` banner when landing via `?squad=` share URL |
| TopBar & Hygiene | Partial | Updated badge to `FINAL • DEMO` (verified visually in `final_step_16.png` at `1280×719`, `?quality=low`, zero visual overlap) |

### Verification Status Note (Upgrade Build)
- **Visual host-verified screenshot (`final_step_16.png`)**: `PULSE ARENA` loaded cleanly at `http://localhost:4173/?quality=low` with `FINAL • DEMO` badge, `GOD` pill, `LOW` quality, stand selector, `MATCH CAMS • VAR • DERBY` dock, and seamless `T1/T2/T3` mini-map.
- **Prior pre-restart pass (`68ca43b0`, no host screenshot available)**: observed `59.7 FPS` `10s avg ✓` (`105` draw calls, `410,722` tris, `60,304` seats, `0` console errors), Gate 1 `E-T1-E03-R10-S05` POV (`59.8 FPS`), and `Gold`/`Cyber` Skin Lab border shifts before tool schema changed on restart.
- **Blocked items (NOT marked Done)**: Full re-verification of **Mode Switching**, **Squad Share Links round-trip**, **both PNG downloads (`Story` & `Main Character Poster`)**, **God Mode / Drone / Team Entrance / Fan Wall / AR Portal**, and **Mobile `390×844`** hit `SCRIPT_ERROR: script timed out after 30000ms` inside the embedded webview (`2` concurrent WebGL tabs on Intel UHD Graphics). Because all 4 deploy gates were not fully verified on the upgraded build, **Vercel deployment was held** per release gate rules.
