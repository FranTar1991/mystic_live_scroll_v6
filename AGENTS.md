# AGENTS.md — Mystic Live Scroll

## Purpose

Mystic Live Scroll is a macOS-first desktop application for TikTok LIVE (Electron + Express + Socket.IO) that captures viewer profile images (`avatarUrl`) and names (`username`) from TikTok LIVE **joins** and **gifts** and renders an animated photorealistic **9:16 portrait drawing overlay** (ivory paper sheet on a walnut artist desk, Sobel/cross-hatched portrait sketch rendered by a photorealistic artist hand & pencil with ASMR Foley audio, followed by a handwritten `@username` signature reveal and paper-swap transition).

- **Viewer joins (`join`)** draw in **B&W (charcoal & graphite)** tier.
- **Viewers sending gifts (`gift`)** draw in **Color (colored pencil)** tier.

This file is the living working guide for AI agents and human contributors. Read it before making changes, and **keep it updated whenever features, architecture, scripts, or contracts change**.

---

## Product requirements that must be preserved

- **Platform:** macOS-first desktop workflow. Do not add Windows `.bat` launchers or Windows-only setup instructions.
- **Simple startup:** Open Terminal in the project folder and run `bash start`. Do not require the user to manually run `chmod`, `npm install`, or multi-step setup commands.
- **Graceful CLI shutdown:** Run `bash stop` from another Terminal window (or click **Quit** in the Control Panel). Never kill unrelated Node processes.
- **Two separate desktop windows** (modeled after `livefx-v0.22.1`):
  - **Control Panel (`Mystic Live Scroll · Control Panel`):** TikTok LIVE on-demand connection controls, live preview status/queue controls (Pause/Resume, Clear Queue, Speed, ASMR toggle), independent Drawing & Writing-Name hand calibration sliders, Workspace Background & Custom Hand PNG uploaders, portrait simulator (3 sample portraits, photo upload, URL input, tier toggle, burst queue), live joins/gifters tables, and a human-readable event monitor.
  - **Overlay Output (`Mystic Live Scroll · Overlay 9:16`):** Clean, control-free 9:16 portrait canvas (`setAspectRatio(9 / 16)`) showing only the desk workspace, ivory paper sheet, portrait canvas, signature reveal, and animated photorealistic artist hand.
- **On-demand TikTok connection only:**
  - Starting the app must **never** automatically connect to TikTok LIVE.
  - Connection happens **only** when the user clicks **Connect** in the Control Panel (or explicitly invokes the connect API).
  - The TikTok username is configurable in the Control Panel input, persisted in `localStorage`, and defaults to `fran.tardencilla` (or `TIKTOK_USER` env override).
- **Focused TikTok data contract:**
  - Capture **viewer joins** (`WebcastEvent.MEMBER`) with `username` and profile image (`avatarUrl`) → queued as `tier: "bw"`.
  - Capture **gifts** (`WebcastEvent.GIFT`, final streak only when `giftType === 1`) with `username`, profile image (`avatarUrl`), `giftName`, `quantity`, and `score` → queued as `tier: "color"`.
- **Same-origin avatar proxy:** Remote `http(s)` TikTok avatar URLs are fetched via `GET /api/avatar-proxy?url=...` so the canvas sketch shader (`getImageData`) works reliably without CORS taint errors.
- **Do not claim a feature works unless it is implemented and verified.**

---

## Architecture & engineering standards (Clean Architecture & SOLID)

**All changes to this codebase MUST follow Clean Architecture and SOLID principles** so every subsystem stays modular, testable, and easy to maintain:

- **Clean Architecture layer boundaries:**
  - **Domain** (pure data, catalogs, rules, classifiers, state machines — e.g., `src/livefx/catalog.js`, `src/livefx/audio-pattern-detector.js`): zero I/O, zero Electron/Socket.IO/DOM dependencies.
  - **Application / Use Cases** (coordinators & composition roots — e.g., `src/livefx-backend.js`): orchestrates domain logic via narrow injected abstractions; delegates I/O to infrastructure adapters.
  - **Infrastructure / Adapters** (file persistence, subprocesses, TTS, Socket.IO, DOM/Web Audio services — e.g., `src/livefx/settings-store.js`, `src/livefx/microphone-service.js`, `src/livefx/neural-tts.js`, `src/livefx/event-mapper.js`, `public/livefx/services/*`, `public/overlay-modes.js`, `public/overlay-quick-effects.js`): isolate side effects behind small, focused modules.
- **SOLID principles:**
  - **Single Responsibility (SRP):** Keep each module and controller focused on one reason to change; extract new features (such as overlay docks, camera supervision, or audio detectors) into dedicated modules rather than bloating monolithic files.
  - **Open/Closed (OCP):** Prefer data-driven catalogs and handler tables (e.g., `EFFECT_DEFINITIONS`, `DETECTION_RULES`, `rpcHandlers`) so new effects, rules, or actions can be added without rewriting core dispatch logic.
  - **Liskov Substitution (LSP):** Keep adapter contracts consistent and interchangeable (e.g., native macOS mic helper and Web Audio voice detector both produce normalized detections).
  - **Interface Segregation (ISP):** Expose narrow, purpose-built bridges (`window.mysticDesktop`, `window.livefx`, module factories) rather than leaking raw internals.
  - **Dependency Inversion (DIP):** Inject dependencies (`settingsStore`, `microphoneServiceFactory`, `ttsSynthesizer`, `socket`, DOM containers) into factories so components can be unit- and integration-tested in isolation.

---

## Current implementation — verified from this repository

- **Launcher scripts:**
  - `start`: Bash launcher modeled after `livefx-v0.22.1/start`. Verifies Node 20+, `npm`, and macOS `file`; enforces the `yauzl 3.3.1` override for Node 26 Electron ZIP extraction; auto-installs dependencies and verifies/repairs the Electron macOS binary if missing; creates a `chmod 600` shutdown token in `~/Library/Application Support/MysticLiveScroll/shutdown.token`; exports `MYSTIC_SHUTDOWN_TOKEN` and `MYSTIC_SHUTDOWN_PORT=47832`; runs `npm start`.
  - `stop`: Sends an authenticated `POST http://127.0.0.1:47832/shutdown` request using the stored token and cleans up the token file.
- **Electron desktop shell:**
  - `src/electron/main.js`: Enforces single-instance lock, enables `autoplay-policy=no-user-gesture-required`, starts the embedded Express + Socket.IO server via `createMysticServer()` (default port `3000` on `127.0.0.1` with automatic port fallback if busy), opens the Control Panel and 9:16 Overlay windows side-by-side, exposes IPC (`app:quit`, `window:focus-overlay`, `server:info`), runs the authenticated local shutdown HTTP server on `127.0.0.1:47832`, and performs idempotent graceful shutdown.
  - `src/electron/preload.js`: Narrow `contextBridge` bridge exposing `window.mysticDesktop` (`isDesktop`, `quitApplication`, `focusOverlay`, `getServerInfo`) with `contextIsolation: true` and `nodeIntegration: false`.
- **TikTok connector (`src/tiktok-connector.js`):**
  - `TikTokConnectorManager` wraps `tiktok-live-connector` (`^2.5.0`) with `enableExtendedGiftInfo: false` (avoids EulerStream's Business-plan-only `fetchWebcastSignatureFromEulerRoute` while still reading `giftDetails` — `giftName`, `diamondCount`, `giftImage` — directly from live `WebcastEvent.GIFT` payloads) and passes the configured **EulerStream API key** via `signApiKey` and `SignConfig.apiKey`.
  - Starts in `disconnected` state with default username `fran.tardencilla` (`DEFAULT_TIKTOK_USERNAME`).
  - Connects only when `connect(username, signApiKey)` is called; cleans up prior listeners before reconnecting; guards callbacks against stale connections.
  - Extracts `{ userId, username, avatarUrl }` (inspecting `profilePictureUrl`, `profilePicture.url[0]`, `avatarThumb.urlList[0]`, and `avatarUrl` across `data.user`, `data.sender`, and `data`).
  - Emits only `join` (`WebcastEvent.MEMBER`) → **B&W** and `gift` (`WebcastEvent.GIFT`, final streak only when `giftType === 1`, with extended `giftId`, `giftName`, `giftPictureUrl`, `quantity`, and diamond `score`) → **Color**.
  - Does not run an infinite background retry loop on failure; reports clear status/errors back to the Control Panel.
- **Server & real-time sync (`src/server.js`):**
  - Exports `createMysticServer(options)` (also runnable standalone via `npm run server` / `node src/server.js`).
  - Configures Socket.IO `maxHttpBufferSize` (25 MB) to allow custom background/hand image uploads from Control Panel to Overlay.
  - Serves static files from `public/`, REST endpoints (`/health`, `/tiktok-status`, `GET /api/avatar-proxy`, `POST /api/tiktok/connect`, `POST /api/tiktok/disconnect`, `POST /api/reset`, `GET /reset`), and Socket.IO events (`state:update`, `live:event`, `tiktok:status`, `events:history`, `overlay:config`, `overlay:config:update`, `overlay:command`, `overlay:status`, `overlay:status:report`, `tiktok:connect`, `tiktok:disconnect`, `simulate:event`, `request:state`, `reset:state`).
  - Tracks in-memory state: `viewers`, `joins` (last 20), `gifts` (last 20), `gifters` (top 10 by score), `eventCount`, `eventLog` (last 80), `overlayConfig`, and `overlayStatus`.
- **Overlay (`public/index.html`, `public/overlay.js`, `public/style.css`):**
  - Adapted from `portrait_overlay_realistic_v12.html` with all studio/calibration controls removed from the overlay window.
  - Uses local assets: `public/assets/desk-bg.jpg` (user-supplied wooden artist desk with plant, crumpled paper & pencil cup), `public/assets/artist-hand.png`, `public/assets/pencil-asmr.wav` (user-supplied 44.1 kHz stereo default drawing sound), and `public/assets/writing-name-asmr.wav` (user-supplied 44.1 kHz stereo default writing-name sound).
  - Queues `join` events as B&W charcoal portraits and `gift` events as Color pencil portraits; swaps paper sheets smoothly between drawings; renders Sobel-edge + cross-hatched portrait reveal (playing `drawingAudio`) followed by synchronized `@username` signature tracing (automatically switching to `writingAudio`).
  - Keeps **Drawing Speed** and both **Drawing & Writing Sounds** strictly in sync in real time: animation advances on a speed-scaled virtual timeline while `drawingAudio.playbackRate` and `writingAudio.playbackRate` dynamically track `speedMultiplier / 0.65` (with `preservesPitch = true`), applying equally to the defaults and any user-uploaded custom audio files.
  - Receives live config updates (speed, sound volume, ASMR toggle, custom drawing sound upload/reset, custom writing-name sound upload/reset, drawing hand calibration, writing-name hand calibration, custom desk background, custom auto-keyed hand PNG) and commands (pause/resume, clear queue, test drawing sound, test writing sound) from the Control Panel.
- **Control Panel (`public/control.html`, `public/control.js`, `public/control.css`):**
  - Header with live `Server` and `TikTok` status pills, **Show overlay ↗**, and desktop **Quit**.
  - **1 · TikTok LIVE Connector:** Configurable `@username` (default `fran.tardencilla`, persisted in `localStorage`), Connect/Disconnect buttons, Room ID badge, and live status message.
  - **2 · Live Preview & Hand Calibration:** Live overlay status + queue badge, Pause/Resume & Clear Queue buttons, Drawing Speed slider (`0.45x`–`1.10x`, synced with audio playback rate), Sound Volume slider (`0%`–`100%`), ASMR toggle, independent Drawing Hand & Writing-Name Hand calibration sliders (`X`, `Y`, `Size`, `Rotate` + Reset, persisted in `localStorage`), Workspace Background upload/reset, Custom Hand PNG (Auto-Key) upload/reset, Replace Drawing Sound upload/Test/Reset, and Replace Writing Name Sound upload/Test/Reset.
  - **3 · Studio Simulator:** 3 built-in procedural sample portraits, Upload Photo, Avatar URL input, Viewer `@Username`, Drawing Tier toggle (`Viewer (B&W)` / `Gifter (Color)`), **Draw Portrait & Swap Paper**, and **Simulate Live Queue (2 Viewers + 1 Gifter)**.
  - **4 · Live Data & 5 · Event Monitor:** Counters, Recent Joins (B&W) & Top Gifters (Color) tables with avatar thumbnails, and timestamped live event feed.

---

## Project file map

```text
mystic_live_scroll_v6/
├── AGENTS.md                 # Living project guide (keep updated!)
├── README.md                 # User-facing quickstart & overview
├── package.json              # Dependencies, Electron, Node 26 yauzl override
├── start                     # macOS startup script (bash start)
├── stop                      # Graceful shutdown script (bash stop)
├── src/
│   ├── electron/
│   │   ├── main.js           # Electron main process, windows, IPC, shutdown server
│   │   └── preload.js        # Context-isolated preload bridge (window.mysticDesktop)
│   ├── server.js             # Express + Socket.IO server, avatar proxy & overlay sync
│   └── tiktok-connector.js   # On-demand TikTok LIVE connector (joins + gifts + avatars)
└── public/
    ├── index.html            # Clean 9:16 portrait drawing overlay (zero controls)
    ├── overlay.js            # Sketch shader, hand rig, ASMR audio & Socket.IO client
    ├── style.css             # 9:16 stage, paper sheet, signature & hand rig styles
    ├── control.html          # Studio Control Panel markup (all controls)
    ├── control.js            # Control Panel logic (TikTok, calibration, simulator, feed)
    ├── control.css           # Control Panel studio styling
    └── assets/
        ├── desk-bg.jpg            # Photographic wooden artist desk background
        ├── artist-hand.png        # Transparent photorealistic hand & pencil cutout
        ├── pencil-asmr.wav        # Default portrait drawing audio loop (44.1 kHz stereo)
        ├── writing-name-asmr.wav  # Default writing-name audio loop (44.1 kHz stereo)
        ├── paper-remove.mp3       # Default sound when finished drawing page is removed
        └── ...                    # Legacy assets retained on disk
```

---

## Lifecycle and resource management

- **Startup:** `bash start` verifies Node/npm/Electron (including the `yauzl 3.3.1` fix for Node 26), writes a random 32-byte shutdown token to `~/Library/Application Support/MysticLiveScroll/shutdown.token`, and starts Electron.
- **Shutdown order (idempotent):**
  1. Disconnect active TikTok LIVE connection (`removeAllListeners` + `disconnect`).
  2. Close Socket.IO and the embedded Express HTTP server.
  3. Close the local authenticated shutdown HTTP server (`127.0.0.1:47832`).
  4. Close both Electron windows and call `app.quit()`.
- **Port isolation:** The shutdown endpoint uses port `47832` (distinct from LiveFX's `47831`) so both apps can coexist safely on the same Mac.

---

## TikTok integration rules

- Keep all `tiktok-live-connector` usage inside `src/tiktok-connector.js`. Do not import or instantiate TikTok clients in UI files or Electron preload.
- Never auto-connect on server start or app launch.
- Keep `enableExtendedGiftInfo: false` because `fetchAvailableGifts()` calls EulerStream's `fetchWebcastSignatureFromEulerRoute` (Business plan only) and aborts `connect()` on non-Business keys; live `WebcastEvent.GIFT` payloads still provide `giftDetails` (`giftName`, `diamondCount`, `giftImage`).
- Guard every event listener with `if (this.activeConnection !== connection) return;` so rapid reconnects/disconnects cannot leak stale events.
- For streakable gifts (`giftType === 1`), only count the final update (`repeatEnd === true`) to avoid double-counting.
- Debug raw payloads only when `DEBUG_TIKTOK=1` is set in the environment.

---

## Verification checklist

When modifying this project, verify:
1. `bash start` launches cleanly and opens both Control Panel and 9:16 Overlay windows without connecting to TikTok automatically.
2. `GET /health` and `GET /tiktok-status` report `status: "disconnected"`, `connected: false`, and `username: "fran.tardencilla"`.
3. Overlay (`GET /`) contains no studio controls and serves `/assets/desk-bg.jpg`, `/assets/artist-hand.png`, and `/assets/pencil-asmr.wav` with HTTP `200`.
4. Simulated or live `join` (B&W) and `gift` (Color) events draw portraits with the animated hand and signature on the 9:16 Overlay and update the Control Panel tables/feed.
5. Hand calibration sliders, speed, ASMR toggle, Pause/Resume, and custom background/hand uploads in the Control Panel sync live to the Overlay.
6. `bash stop` (or **Quit** in the Control Panel) exits cleanly with HTTP `202` and leaves no orphaned Electron/Node processes.

---

## Change log

- **v6.3.20 (2026-12-03):**
  - Added multi-account **Saved TikTok LIVE Accounts** persistence (`src/tiktok-profiles-store.js`) storing configurable `@username` + EulerStream API key pairs in `~/Library/Application Support/mystic-live-scroll/tiktok-profiles.json` (`chmod 0600`) with zero hardcoded credentials.
  - Wired profile management into `src/server.js` (`GET/POST/DELETE /api/tiktok/profiles`, Socket.IO `tiktok:profiles`, `tiktok:profiles:save`, `tiktok:profiles:select`, `tiktok:profiles:delete`) and automatic save-on-connect so every `@username` + EulerStream API key used is remembered across restarts.
  - Added the **Saved Accounts** chip switcher (`+ New`, click-to-load, `×` remove), **Show/Hide** Euler key toggle, and **Save** button to the Control Panel (`public/control.html`, `public/control.css`, `public/control.js`, `public/i18n.js`) with full EN/ES translations.
  - Kept the last regular viewer join visible on the paper sheet when the regular queue empties instead of swapping to a blank page (`public/overlay.js`), while preserving blank-page cleanup after gift/VIP showcase hold timers expire.
  - Extracted and upgraded the portrait sketch shader into `public/overlay-sketch-engine.js` (`window.MysticSketchEngine`): bumped `#portrait-canvas` to `630×668` (1.5× Retina resolution), added 2nd–98th percentile auto-levels normalization + 3×3 Gaussian Unsharp Mask + noise-floored Sobel contours + shadow-weighted paper grain across all 5 categories (`viewer`, `small`, `medium`, `big`, `super_big`), and eliminated signature-phase alpha-stacking in `public/overlay.js`.
- **v6.3.19 (2026-12-02):**
  - Cleaned up unnecessary/duplicate buttons inside the embedded LiveFX Control Panel (`public/livefx/assets/control-ZKx8OMUg.js`, `public/livefx/bridge.js`, `src/livefx-backend.js`, `src/server.js`): removed the duplicate TikTok LIVE connector card (`@username`, `Connect`, `Disconnect`), removed the non-functional `Quit` and `Choose Attack Video…` buttons, renamed the `TikTok & Audio` tab to `Comment Audio (TTS)`, and wired real-time read-only `tiktok:status` syncing so LiveFX shares Mystic's single EulerStream-powered TikTok LIVE connection and event stream (`join`, `chat`, `like`, `gift`).
  - Wired the Overlay's **Battle Mode** toggle (`public/overlay-modes.js`) to automatically start the LiveFX session (`session:start`) when switched ON and stop it (`session:stop`) when switched OFF, syncing `session:status-changed` across `src/livefx-backend.js`, `public/livefx/bridge.js`, `public/livefx/assets/control-ZKx8OMUg.js`, and `public/livefx/assets/output-DE6it2ir.js`.
  - Stabilized the LiveFX camera stream across full-screen VIP Spotlight transitions: kept `#livefx-camera-pane` compositor-active (`opacity: 0.01`) behind opaque `#desk-photo-bg` in `public/battle-mode.css` so Chromium never suspends the live `<video>` stream, and added a 2s camera health watchdog + automatic backoff reconnection + `livefx:ensure-camera` resume hook in `public/livefx/assets/output-DE6it2ir.js`.
  - Kept all LiveFX detections (**Voice**, **Facial**, and **Gesture**) always ON (`{ voice: true, facial: true, gesture: true }`) in `src/livefx-backend.js`, `public/livefx/assets/control-ZKx8OMUg.js`, and `public/livefx/assets/output-DE6it2ir.js`; added a built-in Web Audio sustained-yell & hand-clap detector fallback (`public/livefx/services/voice-pattern-detector.js`), synced all 9 detection rules across Effects & Detections tabs, fixed **Evil Transformation** (`demon-transformation`) hand-over-mouth occlusion tracking with a 3s cached mouth anchor, and initialized `EffectAudioEngine` on mount in `control-ZKx8OMUg.js`.
  - Refactored the LiveFX integration following Clean Architecture & SOLID principles: decomposed monolithic `src/livefx-backend.js` into single-responsibility modules under `src/livefx/` (`catalog.js`, `audio-pattern-detector.js`, `settings-store.js`, `microphone-service.js`, `neural-tts.js`, `event-mapper.js`) composed via dependency injection in `src/livefx-backend.js`, and extracted frontend camera supervision & Web Audio voice detection into `public/livefx/services/camera-supervisor.js` and `public/livefx/services/voice-pattern-detector.js`.
  - Added **Pinned Scene Quick-Effects** for Battle Mode: added a `+ Scene` / `On Scene ✓` toggle button to every effect card in the LiveFX Control Panel (`public/livefx/assets/control-ZKx8OMUg.js`), persisted pinned effect IDs in `livefx-pinned-effects.json` (`src/livefx/settings-store.js`, `src/livefx-backend.js`, `public/livefx/bridge.js`), and created `public/overlay-quick-effects.js` (`#battle-quick-effects` in `public/index.html` & `public/battle-mode.css`) to render discreet, low-opacity muted icons directly below the LiveFX camera in Battle Mode (automatically hidden in Normal Mode and VIP Spotlight).
  - Documented permanent **Clean Architecture & SOLID** engineering standards in `AGENTS.md`.
- **v6.3.18 (2026-12-02):**
  - Integrated **LiveFX v0.22.1** directly into Mystic Live Scroll without opening a separate window: copied LiveFX's built renderer (`public/livefx/`), assets, and compiled macOS AVFoundation microphone helper (`native/build/LiveFXMicrophoneHelper.app`), added `src/livefx-backend.js` + `public/livefx/bridge.js` over Socket.IO (bridging all 13 effects, Super Saiyan/Genkidama/Demon/Happy/Sad, Voice/Facial/Gesture detection, Neural TTS, Head Viewer, and sharing Mystic's TikTok LIVE events).
  - Embedded `#livefx-camera-pane` (`/livefx/output.html`) inside the 9:16 Overlay (`public/index.html`, `public/style.css`): hidden in Normal Mode, displayed on the **left 50% half** side-by-side with the **right 50% drawing canvas** when **Battle Mode** is active, and automatically hidden whenever **VIP Spotlight** (`medium` / `big` / `super_big`) takes over the full 9:16 screen with a smooth FLIP camera zoom-in/zoom-out.
  - Added the **⚡ LiveFX Camera & FX** tab (`#tab-btn-livefx` / `#tab-panel-livefx`) to the Control Panel (`public/control.html`, `public/control.css`, `public/control.js`, `public/i18n.js`) and enabled Electron camera/media permissions in `src/electron/main.js`.
  - Upgraded **VIPs / Los Tuanis (`medium`)** visual styling (copper-amber frame, badge, signature ink, 3 glints) and enlarged the **Los Patrones / Legends (`super_big`)** crown seal (`54×54px`), shout-out crown, and podium crown.
- **v6.3.17 (2026-12-02):**
  - Added full **English / Spanish (`EN` / `ES`) localization** via shared `public/i18n.js` (`window.MysticI18n`), with a segmented `EN | ES` toggle in the Control Panel header (`public/control.html`, `public/control.css`, `public/control.js`).
  - Language selection persists in `localStorage` (`mystic.language` + calibration store) and syncs live to the 9:16 Overlay via `overlayConfig.language` (`src/server.js`), translating all Control Panel controls, simulator options, tables, event logs, overlay badges, tier labels, shout-out banners, thank-you notes, leaderboard labels, and quick controls in real time.
  - Reorganized the Control Panel (`public/control.html`, `public/control.css`, `public/control.js`, `public/i18n.js`) into a sticky **5-tab studio menu** (**TikTok & Live**, **Calibration**, **Assets & Audio**, **Simulator**, **Live Data & Feed**) with clear subcategories inside each tab, keyboard arrow navigation, `localStorage` tab persistence, a live queue count pill on the first tab, and full EN/ES translations.
  - Wired **Pause Live** to freeze both the 3-minute TOP 10 countdown timer (`src/server.js` + `public/overlay.js`) and all active Top Gifters podium timers (`pauseTopGifterTimers` / `resumeTopGifterTimers` in `public/overlay.js`), resuming from exact remaining times on unpause.
- **v6.3.16 (2026-12-01):**
  - Added **Battle Mode** directly on the 9:16 Overlay (`public/index.html`, `public/style.css`, `public/overlay.js`) with a discreet lower-left quick-controls bar (`#overlay-quick-controls`) containing the single-click Battle Mode toggle (`#battle-mode-toggle`), **Pause/Resume Live** (`#overlay-pause-toggle`), and **TikTok Connect/Disconnect** (`#overlay-tiktok-toggle`) synced bidirectionally with the Control Panel via Socket.IO.
  - Activating Battle Mode toggles `.battle-mode` on `#stage-container`, hiding auxiliary UI panels (`#leaderboard-panel`, `#top-gifters-rack`, `#paper-queue-badge`, `#country-bubble-layer`, `#shoutout-caption`) and expanding/centering `#paper-sheet` (`width: 94%`, `height: 88%`, adaptive to screen dimensions) while preserving all portrait/gift drawing animations, queues, audio, and transitions untouched.
  - Separated the Control Panel and 9:16 Overlay into **two independent Electron processes** in `src/electron/main.js` (`--overlay-only` child process with isolated `userData` and IPC lifecycle sync) so bringing the Control Panel to the foreground on macOS never pulls the Overlay window forward, and each window appears as its own separate icon on the macOS Dock.
  - Added distinct 512×512 macOS Dock & browser favicon icons: `public/assets/icon-control.png` / `.svg` (indigo studio sliders for Control Panel) and `public/assets/icon-overlay.png` / `.svg` (walnut/gold 9:16 sketch sheet & pencil for Overlay 9:16).
- **v6.3.15 (2026-11-30):**
  - Lowered gift category coin thresholds to a 1–500+ scale across `src/server.js`, `public/overlay.js`, `public/control.html`, `public/control.js`, and `public/style.css`: **Broderes** (`small`: 1–19 coins), **Los Tuanis** (`medium`: 20–99 coins), **Super Tuanis** (`big`: 100–499 coins), and **Las Bestias** (`super_big`: 500+ coins); lowered **Broderes** post-drawing showcase hold to `2.5s`.
  - Fixed the `tiktok-live-proto/v3` gift combo streak bug in `src/tiktok-connector.js` (`data.gift.type` / `data.gift.combo` + `repeatCount || comboCount`) so combo streaks wait for `repeatEnd` and draw once with the full streak count.
  - Added pending-queue deduplication, multi-gift stacking, automatic tier upgrades, and on-paper gift tally chips (`#gift-tally-list` showing each gift's icon + `Name ×Qty`, e.g. `Rose ×8`, `Doughnut ×7`) in `public/index.html`, `public/style.css`, and `public/overlay.js`, plus a **Gift & Stacking Tester** in `public/control.html` and `public/control.js`.
  - Upgraded the portrait picture shaders and multi-stage drawing animations per tier in `public/overlay.js`, `public/index.html`, and `public/style.css`: **Viewer** (B&W graphite), **Broderes** (2-stage sepia ink underdrawing → soft watercolor wash), **Los Tuanis** (2-stage ink contour → vibrant colored-pencil gouache + studio rim light + amber sheen + 2-note chime), **Super Tuanis** (3-stage ink → radial oil-pastel bloom → gold-leaf gilding pass + painted gold oval + gold foil sweep + stardust + 4-note chord), and **Las Bestias** (3-stage royal underdrawing → chiaroscuro Renaissance oil bloom → gold-leaf filigree gilding + pulsing ornate frame + radiant foil sweep + 14 floating stardust/star sparkles).
  - Renamed the top gift category (`super_big`) from **Las Bestias** to **Los Patrones** across `src/server.js`, `public/overlay.js`, `public/control.html`, `public/control.js`, and `public/style.css`, added tier-escalating animated shout-out caption banners (`#shoutout-caption`) positioned directly below the `@username` signature, and added the custom trumpet fanfare (`public/assets/tier-fanfare.mp3`) for **Super Tuanis** and **Los Patrones**.
  - Moved the local EulerStream API key out of `src/tiktok-connector.js` into git-ignored `api-keys.json` (with `api-keys.example.json` template).
- **v6.3.14 (2026-11-30):**
  - Added real TikTok LIVE `WebcastEvent.CHAT` (comment) and `WebcastEvent.SHARE` (share) listeners in `src/tiktok-connector.js`.
  - Updated leaderboard scoring in `src/server.js` to be **engagement-only** (gifts no longer add ranking points and remove the gifter from the current round's free-viewer race): **+1 pt** per join, **+2 pts** per like, **+15 pts** per comment, and **+50 pts** per share.
  - Updated `resetLeaderboard()` in `src/server.js` so that when the 3-minute ranking resets (or when **End Round & Award Top 3** is triggered), the Top 3 performers are automatically awarded into the **Broderes** (`small`) category via `top3_reward` events, rendered with `#1/#2/#3` trophy sketches and `TOP #1 · BRODERES` badges in `public/overlay.js`.
  - Added **+15 Likes (+30)**, **Comment (+15)**, **Share (+50)**, **End Round & Award Top 3 (Broderes)**, and **Clear Top 10** test buttons in `public/control.html` and `public/control.js`.
  - Upgraded `#top-gifters-rack` in `public/overlay.js` and `public/style.css` into an automatic seamless sliding carousel whenever more than 5 gifters are active (up to 25 active gifters, staying centered when 5 or fewer).
- **v6.3.13 (2026-11-30):**
  - Implemented the 4 TikTok LIVE gift categories (`small` / **Broderes** 1–99 coins, `medium` / **Los Tuanis** 100–999 coins, `big` / **Super Tuanis** 1,000–4,999 coins, `super_big` / **Las Bestias** 5,000+ coins) plus baseline `viewer` (0 coins) across `src/server.js`, `public/index.html`, `public/style.css`, `public/overlay.js`, `public/control.html`, and `public/control.js`.
  - Added weighted priority queue sorting (`super_big = 4`, `big = 3`, `medium = 2`, `small = 1`, `viewer = 0`, FIFO within each tier) in `window.enqueueDrawing(...)`.
  - Added distinct paper, border, signature, sketch-shader, and hold-time upgrades per tier: Warm Sepia + Soft Color (`small`), Vibrant Color + 25% extra detail pass + heart charm (`medium`), Deluxe Color + Gold Foil Border + gold-ink signature + 6s showcase (`big`), and Masterpiece Color + Ornate Gold Frame & Crown Seal + golden desk shimmer + celebratory chime + pinned crown top-gifter badge + 7s showcase (`super_big`).
  - Upgraded the Control Panel Studio Simulator with a 5-tier category selector (`#tier-category-select`) and an **All 5 Tiers (Viewer → Super Big)** option in **Add 5 People** (`#simulate-five-type`).
  - Repositioned `#leaderboard-panel` to the left side (`left: 2.2%`, `width: 31.5%`) and shifted `#paper-sheet` (`left: 36.2%`, `width: 61%`), paper slide transitions, `#desk-shimmer`, and resting hand position to the right side so no drawing elements are obscured.
- **v6.3.12 (2026-11-30):**
  - Added an **Add 5 People** simulator control with a type selector (`#simulate-five-type` + `#simulate-five-btn`) in `public/control.html`, `public/control.css`, and `public/control.js` so you can queue 5 Viewers (B&W), 5 Gifters (Color), or a Mix (3 Viewers + 2 Gifters) at once.
  - Enlarged the top recent-gifters avatars (`#top-gifters-rack` / `.gifter-avatar-wrap`) and moved the sent gift picture (`.gifter-gift-wrap`) directly below each avatar in `public/overlay.js` and `public/style.css`.
- **v6.3.11 (2026-11-29):**
  - Enabled **Pause live / Resume live** at any time (idle, drawing, or between sheets) in `public/overlay.js`, `public/control.html`, and `public/control.js`: pausing preserves the entire queued batch and continues collecting incoming TikTok joins and gifts while paused.
  - Added **gift priority queueing** in `public/overlay.js`: gift (`color`) jobs jump ahead of pending regular viewer joins (`bw`) while staying in strict chronological FIFO order among multiple gifters.
  - Held every finished **gift (`color`) portrait on screen for 3 seconds** (`GIFT_DISPLAY_HOLD_MS = 3000`, pause-aware via `waitPausable`) before swapping to the next sheet.
- **v6.3.10 (2026-11-29):**
  - Added automatic queue-pressure speed scaling in `public/overlay.js` (`getQueueSpeedBoost()` / `getEffectiveDrawSpeed()`): normal speed for 0–2 pending jobs, smoothly accelerating as pending jobs grow (up to `3.2×` boost / `4.2x` max effective speed) while also tightening paper-swap and between-portrait delays and syncing audio `playbackRate`.
  - Expanded manual Drawing Speed slider range to `0.40x`–`3.00x` (`public/control.html`, `src/server.js`), fixed live slider dragging against Socket.IO echo overwrites in `public/control.js`, and added live auto-boost readout (`base → effective (auto)`).
- **v6.3.9 (2026-11-29):**
  - Fixed live TikTok `WebcastEvent.LIKE` count extraction in `src/tiktok-connector.js` (`data.count ?? data.likeCount` for `tiktok-live-proto/v3`) and added `[LIKE]` logging in `src/server.js`.
  - Prevented the 9:16 Overlay window from freezing when covered/in the background during TikTok LIVE Studio Window Capture by setting `backgroundThrottling: false`, Chromium's `disable-renderer-backgrounding` / `disable-background-timer-throttling` / `disable-backgrounding-occluded-windows` switches, and `powerSaveBlocker.start("prevent-app-suspension")` (stopped on shutdown) in `src/electron/main.js`.
- **v6.3.8 (2026-11-29):**
  - Added an elegant, warm studio-styled **Top 10 Leaderboard** (`#leaderboard-panel`) on the right side of the 9:16 Overlay (with gold/silver/bronze Top 3 glow, auto-scroll, and live 3-minute reset countdown), shifting `#paper-sheet` slightly left for balanced framing.
  - Added `WebcastEvent.LIKE` capture in `src/tiktok-connector.js` and value-proportional leaderboard scoring in `src/server.js`: viewer joins (`join`) award `1 pt` so everyone entering the live joins the ranking immediately, likes add `1 pt` each, and gifts scale by diamond value with a progressive prestige multiplier (`100 pts/💎` × `1.0x`–`2.0x` for bigger gifts).
  - Added automatic **3-minute leaderboard reset** (`LEADERBOARD_RESET_MS = 180000`, cleaned up on shutdown) and Top 3 entry/climb detection (`top3Event`) that triggers a synthesized warm harp/bell chime in `public/overlay.js`.
  - Added **Simulate +15 Likes**, **Test Top 3 Sound**, and **Reset Top 10** buttons in the Control Panel.
- **v6.3.7 (2026-11-29):**
  - Added colored-pencil gift sketching + handwritten `"Gracias ;D"` next to the portrait (`#gift-sketch-note`, `#gift-sketch-canvas`, `#gift-gracias-mask`) on gift (`color`) drawings, animated by the artist hand with drawing/writing audio.
  - Added a top gifter avatar stack (`#top-gifters-rack`) displaying small circular avatars of recent gifters (with gift badge & `@username`) at the top of the 9:16 stage for **2 minutes** each, stacking up to **5** gifters.
  - Added sample Rose/Galaxy gift SVGs to the Control Panel simulator so gift sketching and the top gifter stack can be tested offline.
- **v6.3.6 (2026-11-29):**
  - Reverted `enableExtendedGiftInfo` back to `false` in `src/tiktok-connector.js` after verifying that `enableExtendedGiftInfo: true` calls EulerStream's Business-plan-only `fetchWebcastSignatureFromEulerRoute` and prevented connecting to TikTok LIVE. Added `details.giftImage.url[0]` extraction so full gift info (`giftId`, `giftName`, `diamondCount`, `giftPictureUrl`) is still captured directly from live `WebcastEvent.GIFT` payloads without requiring a Business plan.
- **v6.3.5 (2026-11-29):**
  - Enabled `enableExtendedGiftInfo: true` in `src/tiktok-connector.js` when EulerStream is active and forwarded full gift metadata (`giftId`, `giftName`, `giftPictureUrl`, diamond `score`) through `src/server.js` and the Control Panel event monitor.
- **v6.3.4 (2026-11-29):**
  - Configured EulerStream signing support in `src/tiktok-connector.js` (`signApiKey` + `SignConfig.apiKey` with default key and `EULER_API_KEY` / Control Panel override) and added an optional EulerStream API key field in the Control Panel.
  - Verified join (`WebcastEvent.MEMBER` → `tier: "bw"`) and gift (`WebcastEvent.GIFT` → `tier: "color"`) end-to-end mapping.
- **v6.3.3 (2026-11-29):**
  - Installed the user-supplied MP3 recording (`public/assets/paper-remove.mp3`) as the default sound played when a finished drawing page slides off the table (`swapPaperSheet()`).
  - Added **Replace paper remove sound** (upload + Test + Reset) in the Control Panel and synced via `overlayConfig` (`customPaperAudioUrl`, `customPaperAudioName`).
- **v6.3.2 (2026-11-29):**
  - Installed the two user-supplied 44.1 kHz stereo WAV recordings as the default drawing sound (`public/assets/pencil-asmr.wav`) and default writing-name sound (`public/assets/writing-name-asmr.wav`).
  - Added independent phase audio switching in `public/overlay.js` (`drawingAudio` during portrait sketching, automatically switching to `writingAudio` during `@username` signature tracing), with both tracks speed-synced (`playbackRate = speedMultiplier / 0.65`, `preservesPitch = true`) and volume-controlled.
  - Added **Replace writing name sound** (upload + Test + Reset) alongside **Replace drawing sound** in the Control Panel and synced via `overlayConfig` (`customWritingAudioUrl`, `customWritingAudioName`).
- **v6.3.1 (2026-11-29):**
  - Set the user-supplied wooden artist desk photo as the default `public/assets/desk-bg.jpg`.
  - Replaced the harsh 22 kHz pencil audio with a fine-tuned, warm 44.1 kHz 6-second seamless ASMR graphite-on-paper loop (`public/assets/pencil-asmr.wav`, RMS `0.048`, peak `0.34`, smooth fade-out on stop).
  - Added **Replace pencil sound** (custom audio file upload + Test + Reset) and **Sound Volume** slider in the Control Panel, synced via `overlayConfig`.
  - Synchronized Drawing Speed with audio `playbackRate` (`speedMultiplier / 0.65`, `preservesPitch = true`) and switched the portrait/signature animation loop to a live speed-scaled timeline so changing speed mid-drawing updates both visuals and audio in lockstep.
- **v6.3.0 (2026-11-29):**
  - Adapted `portrait_overlay_realistic_v12.html` into the desktop app: extracted `desk-bg.jpg`, `artist-hand.png`, and `pencil-asmr.wav` into `public/assets/`, built the clean control-free 9:16 portrait drawing overlay (`public/index.html`, `public/style.css`, `public/overlay.js`), and moved all preview, speed, ASMR, independent hand-calibration, background/custom-hand, and sample-simulator controls into the Control Panel (`public/control.*`).
  - Wired TikTok `join` events to B&W charcoal portrait drawings and `gift` events to Color pencil portrait drawings.
  - Added same-origin `/api/avatar-proxy` in `src/server.js` so TikTok CDN profile pictures load into the sketch canvas without CORS errors, plus Socket.IO `overlay:config`, `overlay:command`, and `overlay:status` real-time synchronization.
  - Updated `AGENTS.md`.
- **v6.2.0 (2026-11-29):**
  - Removed the legacy parchment/quill/likes-podium overlay layout to prepare a clean 9:16 canvas for a full redesign.
  - Updated `src/tiktok-connector.js` to extract viewer profile images (`avatarUrl`) and names (`username`) specifically for `WebcastEvent.MEMBER` (joins) and `WebcastEvent.GIFT` (gifts).
- **v6.1.0 (2026-11-29):**
  - Converted Mystic Live Scroll to a two-window macOS Electron desktop app modeled after `livefx-v0.22.1`, launched via `bash start` and stopped via `bash stop`.
  - Removed automatic TikTok connection and infinite retry loop on startup; extracted `src/tiktok-connector.js` for explicit on-demand Connect/Disconnect.
  - Created `AGENTS.md`.
