# SEATDROP — Pulse Arena 3D Seat Experience

**Live Demo:** https://seatdrop-3d-stadium.vercel.app/ *(demo only — bookings, tickets, and payments are simulated)*

A high-energy, night-match 3D stadium seat explorer built with **Vite, React 19, TypeScript, Three.js, React Three Fiber, Drei, Postprocessing, GSAP, Zustand, and Tailwind v4**.

Fictional matchup: **VORTEX FC vs. NEON UNITED** at **PULSE ARENA** (`60,304` seats).

---

## Setup & Scripts

```bash
cd seatdrop
npm install
npm run dev -- --host   # Starts local + LAN URL for testing on your phone
```

Other scripts:
- `npm run build` — Type-check (`tsc -b`) and build production bundle to `dist/`
- `npm run preview` — Preview the production build locally

---

## Features Built (Phases 1–4 + Batches 3–7)

### India Edition & Three Modes (Batch 3)
- **Explore Modal (`Modes`)**: Browse **Football**, **Cricket**, and **Live Shows** by Indian city (`Ahmedabad`, `Mumbai`, `Chennai`, `Bengaluru`, `Kolkata`) and regional language (`English`, `Hindi`, `Tamil`, `Bengali`, `Kannada`, `Gujarati`, `Multi-lingual`). All fictional events; venues explicitly labeled **"inspired by, not official"**.
- **Cricket Mode (`Motera Titan Dome` & 4 more)**: Oversized circular/oval 3-tier bowl (`12,632` low-poly seat markers), 22-yard pitch, wickets, 30-yard circle, boundary rope, sight screens, pavilion, dugouts, 4 fan zones, live DEMO scoreboard (`GCM 186/4`), Boundary/Six Zone overlays, **`Hit Six!`** trajectory arc + confetti, and Web Audio chant rhythm (sound OFF by default).
- **Football Mode Upgrades (`Pulse Arena` & `Eastern Colossus`)**: Tunnel, corner flags, Ultras zones, collapsible `Match Cams • VAR • Derby` dock (`Goal View`, `Midfield`, `Corner`, `Goal Line`, `Penalty POV`), split-bowl Derby mode, and simulated `VAR REVIEW SCREEN`.
- **Live Shows Mode (`Pulse Live Amphidome` & `Marina Nights Arena`)**: Main stage + thrust catwalk, animated LED walls, lasers (`HQ`), Front-Row, GA Standing Pit, VIP Deck, Backstage, **`EDM` / `Bollywood` / `Regional`** themes, wristbands & flashlight wave, and Live Show Memory Tickets (*no acoustic rating without real data*).

### Smart Booking (Batch 4)
- **`Smart` Drawer**: Typed & optional Web Speech API **voice search**, profile-weighted **`For You` recommender**, **4-mode 3D heatmap** (`Price`, `Popularity`, `Seats Left`, `View Quality` — **0 extra draw calls**), local rule-based **`Ask` assistant** (zero paid LLM APIs), and `localStorage` **Fan Profile**.
- **Floating Seat Panel & Compare A vs B**: Geometry-based **View Score `/100` (`est.`)**, toggleable **demand-based DEMO pricing** (`+0–28%`), **`Hold Seat (5m DEMO)`** countdown, and **any-two-seat side-by-side 3D POV comparison**.

### Atmosphere, Rewards & Matchday Twin (Batches 5–6)
- **`Fun` Hub**: **Space-to-Stadium Dive**, **Weather** (`Clear`, `Rain`, `Mist`, `Haze`), **Fireworks & Lasers**, **22 Player Holograms**, **Crowd Chants** & **Energy Meter**, **Simulated Live Feed**, **Fan Passport**, **8 Badges**, **Demo Leaderboard**, **Custom SVG Avatar**, **Lineups / Setlists**, **Camera Director**, and **Theme Customizer** (`Cyber Neon`, `Solar Gold`, `Ice Matrix`, `Desi Sunset`).
- **`Twin` Drawer**: Clickable 3D POI pins & SVG concourse map, **recommended entry gate**, **Food & Merch DEMO cart**, **Parking booking + 3D approach route**, **Accessible bays + step-free route**, and **5-phase Matchday Simulator** (`Arrival → Exit`).

### Final Upgrade Pass (God Mode, Drone, Entrance & Skin Lab)
- **`God` Pill (Unified Control Deck)**: Switch Sport/Mode, apply 6 **Stadium Mood Engine** presets (`Match Tension`, `Goal Explosion`, `Rainy Derby`, `Festival Finale`, `Sunrise Chill`, `Death Over`), toggle **Roof X-Ray**, **Lights** (`Day`/`Sun`/`Night`/`India Pride`/`Festival`), **Screen Pulse**, **Fireworks**, **Weather**, **Crowd Roar** slider, **Team Entrance Walkout**, **Drone Mode**, **Camera Director**, and **Teleport Seat**.
- **Drone Mode** (`src/three/DroneAndEntranceFX.tsx`, lazy `4.80 kB`): `Free Fly` (`WASD`/Arrows + `Q`/`E` + `Shift`), `Orbit`, or smooth GSAP `Land Seat` dive into 360° POV (`OrbitControls` yield cleanly).
- **Team Entrance Walkout** (Football): Pulsing LED walkout carpet, 8 flanking neon pylons, and 2 emerging 11-player instanced squad lines (`0` draw calls when off; sound OFF by default).
- **Ticket Skin Lab & Main Character Poster**: 5 animated ticket borders (`Holo`, `Gold`, `Cyber`, `Sunset`, `Pitch`), live custom Fan Avatar badge, and `1080×1920` PNG **Main Character Poster** download.
- **Labs → Fan Wall & AR Portal Check**: Local `localStorage` preset-reaction Fan Wall (**no file uploads, no backend**) plus real `navigator.xr.isSessionSupported('immersive-ar')` detection with simulated corridor fallback.
- **Seat Battle Upgrade**: Side-by-side comparison now shows winner banner, reasons (`closer`, `angle`, `elevation`, `saves ₹X`), and `Δ Price`.
- **Voice Commands & Time Machine**: Optional Web Speech API voice commands (`rain`, `night`, `fireworks`, `x-ray`, `drone`, `god mode`, `entrance`) and `2020 / 2026 / 2035` era lighting shifts.

### Experimental Labs (Batch 7)
- **`Labs` Modal**: **WebXR VR** (`navigator.xr` check + stereo fallback preview), **AR-style corridor navigation preview** (WebXR `immersive-ar` check + optional camera toggle with graceful fallback), **Virtual Fan Lounge** (local simulated bot avatars & emotes), and **Fan Wall** (local preset reactions only).

### Deep Links
- `?quality=low` or `?quality=high` — override initial quality preset
- `?venue=<id>` — jump directly into e.g. `motera-titan-dome`, `pulse-live-amphidome`, or `eastern-colossus`
- `?squad=...` — hydrate a fixed-seed side-by-side Squad selection

### Stadium & Rendering
- **Parametric oval bowl** (`src/config/stadiumConfig.ts`): 3 seating tiers (`23 / 21 / 25` rows), 36 radial blocks separated by aisles, glass VIP skyboxes, floating roof canopy with glowing inner halo & dual exterior neon rings, 4 cantilevered floodlight pylons, 8 roof flood pods, animated LED fascia ribbons, giant scoreboards, regulation `105×68m` pitch, and a lit surrounding park with bollards, instanced trees, and skyline silhouettes.
- **60,304 instanced seats** (`12` `InstancedMesh` batches: 4 stands × 3 tiers) with flat typed arrays and fixed seed (`SEAT_SEED = 20261222`: `42,104` available, `18,200` sold / `30.18%`).
- **Two-stage fast raycasting**: all 108 block×tier hulls merged into **1 invisible mesh (`1` draw call)**; active section resolves nearest seat via fast distance lookup instead of raycasting 60k triangles.
- **Adaptive Quality Modes**:
  - **LOW** (default on phones; **auto-switches** if sustained FPS stays `< 24` for `4s` unless user overrides): 6-triangle seat geometry (`~410k` total tris), Bloom & Beams OFF, DPR `1.0`.
  - **HQ**: 12-triangle sculpted seats (`~772k` total tris), half-res selective Bloom (`resolutionScale={0.5}`), Fresnel floodlight beams, DPR up to `1.5`.

### Seat Picking & 360° POV
- **Skippable intro drone flight** from above the skyline into the bowl (`Skip intro`, `Space`, or `Esc`; auto-skipped with `prefers-reduced-motion`).
- **Drill-down**: `Bowl → Stand → Block → Row → Seat → 360° POV` with GSAP camera moves, Back button, clickable breadcrumbs, and touch-friendly row/seat chip strips.
- **360° Seat POV**: eye-height camera (`+1.18m`) facing the pitch with mouse/touch drag and Arrow/WASD look-around.
- **Interactive 2D SVG Mini-Map** synced to `T1 / T2 / T3`, availability shading, and instant jump-to-block (`M` to toggle).

### Gen Z Features
- **Vibe Meter & 3D Bowl Tint**: `Hype`, `Chill`, `Best Photos`, and `Budget` scores per block + instant bowl heatmap tint.
- **"Find my vibe" quiz**: 3 one-tap questions → 3 distinct available seat picks with INR price and direct jump to POV.
- **Squad Mode (2–8 seats)**: guaranteed side-by-side in the same row (**never crosses an aisle**), **Family Booking (DEMO 25% off kid fare)** favoring gentle-rake T2/T1 sideline rows, per-person INR split, and shareable `?squad=...` URL hydrated on load.
- **Day / Golden Hour / Night** sky, fog, lighting, and floodlight switcher.
- **Goal Mode**: twinkling phone flashlights (`Points`, 1 draw call), confetti burst (`InstancedMesh`, 1 draw call), pulsing neon roof & LED flash, plus synthesized Web Audio crowd roar/horn (**sound OFF by default**).
- **Test Shot Sightline Preview**: curling free-kick arc inside 360° Seat POV (Left/Right goal switch) with **estimated** distance (`m`), viewing angle (`elev / off-center`), and sun glare.

### Ticket, VIP Upgrade & Auto-Tour
- **Holographic DEMO Ticket**: pointer/gyro 3D tilt foil card with the **real Seat POV snapshot**, match details, rarity badge, and a clearly stamped **DEMO QR code**.
- **Upgrade to VIP Skybox**: flies into a panoramic glass VIP suite (`VIP_RING`) and displays a **side-by-side comparison** of your current seat POV vs. the VIP skybox POV with demo INR upgrade pricing.
- **1080×1920 Story Card PNG Download**: offscreen canvas export with POV snapshot, seat metadata, collectible edition number, and DEMO QR code.
- **Local Collectible Vault ("My Drops")**: saved in `localStorage` — **no blockchain, no crypto, no NFTs**.
- **Auto-Tour Reel**: 6-stop cinematic loop working in both `LOW` and `HQ`; stops immediately via `Stop`, `Esc`, or dragging the canvas.

---

## Keyboard Shortcuts
- `Space` / `Esc` — Skip intro · `Esc` / `Backspace` — Back one level (or stop Auto-Tour)
- `Arrow Keys` / `WASD` — Look around 360° inside Seat POV
- `M` — Toggle 2D Mini-Map
- `Q` — Toggle `HQ` / `LOW`
- `B` — Toggle Bloom (HQ) · `L` — Toggle Light Beams
- `D` — Toggle `DEV` stats overlay (paused during POV so `WASD` works)
- `1` / `2` / `3` — Quick jump (`Bowl` / `Pitch` / `Upper Seat`)

---

## Measured Performance (`1440×900`, `Intel(R) UHD Graphics 0x000046A3`)
Measured against the production build (`vite preview`) over steady-state `10s avg ✓` windows (see `Stats` → `Re-measure 10s`):
- **Football LOW (`PULSE ARENA`, 60,304 seats):** **`58.4–60.0 FPS`** `10s avg ✓` · `94–108` draw calls · `410,558–410,728` triangles
- **Football HQ (`PULSE ARENA`, Bloom + beams):** **`32.0 FPS`** `10s avg ✓` · `101` draw calls · `772,534` triangles
- **Cricket LOW (`MOTERA TITAN DOME`, 12,632 markers):** **`59.1 FPS`** `10s avg ✓` · `38` draw calls · `154,642` triangles
- **Live Shows LOW (`PULSE LIVE AMPHIDOME`, 2,284 seat+pit):** **`59.5 FPS`** `10s avg ✓` · `21–45` draw calls · `59,760–60,032` triangles
- **Football LOW w/ ALL Batch 5 FX ON (Rain + Pyro + Lasers + 22 Holograms):** **`36.4 FPS`** `10s avg ✓` · `116` draw calls · `412,082` triangles

*(Phones default to `LOW`; real mid-range phone hardware has not been measured yet. Discrete laptop GPUs will run higher.)*

---

## What Is Simulated / DEMO Only
- **No backend & no real payments**: booking fees (`6%`), family kid discounts (`25%`), VIP upgrades (`+₹5,500`), and totals are purely client-side mock INR numbers.
- **DEMO tickets & QR codes**: every ticket and QR code is clearly labeled `DEMO / NOT VALID FOR ENTRY`.
- **No blockchain / no NFTs**: collectible editions & rarity badges are stored locally in browser `localStorage` only.
- **Fixed-seed mock inventory**: seat availability (`SEAT_SEED = 20261222`) is deterministic so `?squad=...` share links match across devices.
- **Estimated sightline & vibe metrics**: `Test Shot` distance/angle/sun-glare values and `Vibe Meter` zone scores are approximate estimates derived from 3D geometry and lighting presets.
- **Fictional branding**: `SEATDROP`, `PULSE ARENA`, `VORTEX FC`, and `NEON UNITED` are fictional. Indian venues are labeled **"inspired by, not official"** with zero `CSK`/`MI`/`RCB`/`KKR` branding.

---

## Deploying to Vercel (Manual Sign-In Steps)
Vercel settings for this Vite app (root directory: `seatdrop`):
- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`

Deploy from the `vercel.com` dashboard by importing `https://github.com/rnithish18/seatdrop-3d-stadium`, or via CLI:
```bash
cd seatdrop
npx vercel login
npx vercel --prod
```
