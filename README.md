# KeyDrift v3.0.0 — Type Faster. Drift Harder.

**Created by Prince Patel**

KeyDrift is a distraction-free, installable Progressive Web App (PWA) combining precision typing ergonomics, a customizable vehicle racing garage (**Mahindra Thar**, **Maruti Suzuki Swift**, Sports, Drift & Supercars), **10 Prince-branded distinct themes** with live hover/tap preview, a full **Font Studio**, **acoustic mechanical keyboard switch audio** (or complete silence), Indian Exam Mode, Weak Keys recovery, a real **Supabase-backed Global Leaderboard**, and **Private Friend Multiplayer Rooms** with room codes and Supabase Realtime presence.

---

## What's New in v3.0.0

1. **Root-Cause Cursor Jumping Fix (`js/typing-engine.js`)**
   - Fixed the **double-offset coordinate bug** (`wEl.offsetLeft + ch.offsetLeft` previously doubled coordinates past word 1 because `.word` is `position: static`). Now uses single-origin coordinates (`ch.offsetLeft`, `ch.offsetTop - lineOffset`) with `getBoundingClientRect` fallback subtracting `lineOffset`.
   - Fixed **fast-typing space-batch keystroke drops**: typing `"word next"` in one fast input event commits `"word"` AND preserves `"next"` cleanly for the following word.
   - Replaced DOM span recreation with an **in-place span class cache** for zero layout thrashing at 150+ WPM.
   - Locked hidden input caret to end (blocks Arrow/Home/End mid-word jumps), added IME composition guards, and prevented copy/cut/paste cheats.
   - Verified in headless Chrome at **0.00px – 0.25px** horizontal precision across word 0, mid-word, word 6, and line 2 wrap.

2. **10 Distinct Prince-Branded Themes + Live Preview (`css/style.css`, `js/settings.js`)**
   - **Prince Editorial** (default warm paper & serif headings), **Prince Glassmorphism** (frosted translucent blur UI), **Prince Royale** (charcoal & antique brass double borders), **Prince Carbon** (dark carbon weave & monospace industrial), **Prince Clay** (tactile matte clay depth & rounded Outfit), **Prince Minimal** (pure gallery monochrome), **Prince Midnight** (calm ink blue blueprint grid), **Prince Racing** (motorsport tarmac & crimson apex), **Prince Mechanical** (PBT keycaps olive & cream), **Prince Spatial** (layered airy frosted slate).
   - Desktop: hover previews immediately; leaving reverts cleanly; clicking **Apply** saves.
   - Mobile: first tap previews with the bottom Apply/Cancel bar; **Apply Theme** saves.
   - Automatic migration from legacy v1/v2 theme IDs.

3. **Font Studio (`js/data.js`, `js/settings.js`)**
   - Separate **Interface Font** (`Inter`, `Roboto`, `Poppins`, `Manrope`, `Space Grotesk`, `Outfit`) and **Typing Area Font** (`JetBrains Mono`, `Fira Code`, `IBM Plex Mono`, `Space Mono` + the 6 sans options).
   - Adjustable **Typing Size** (`18–42px`, default `26px`), **Line Spacing** (`1.4–2.2`), **Letter Spacing** (`-0.02–0.12em`), live preview box, and **Reset to Default**.

4. **Premium Mechanical Keyboard Audio (`js/sound.js`)**
   - Strictly **two primary options**: **Premium Mechanical Keyboard** (6 pre-rendered damped acoustic switch PCM buffers + deeper stabilized spacebar + muted backspace + limiter + 8-voice polyphony cap — zero electronic beeps/buzzes) and **Sound OFF** (complete silence).
   - Includes note on audio source: generated locally using Web Audio PCM buffers (100% original, zero external MP3 CDN, zero third-party licensing restrictions).

5. **Expanded Vehicle Garage (`js/vehicles.js`)**
   - Added **Mahindra Thar** (SUV, starter unlocked, boxy upright body, 5-slot front grille, chunky tires & rear-mounted spare tire) and **Maruti Suzuki Swift** (Hatchback, starter unlocked, sporty Pearl Blue compact hatch), alongside 8 more Sports/Drift/Supercar/Special vehicles.
   - Upgraded interactive **3D Canvas Showroom** with cylindrical wheels, alloy rim hubs, tinted sloped windshields, rear wing struts, and paint/accent/rim/spoiler customization.
   - Selected vehicle drives live on solo Drift Track, multi-lane multiplayer races, Result screen, and Leaderboard Champion card.

6. **Real Private Friend Multiplayer Rooms & Atomic Leaderboard (`js/multiplayer.js`, `js/supabase-client.js`, `supabase/schema.sql`)**
   - Uses **native Supabase Realtime Phoenix Channels WebSocket** (Presence, Broadcast & Postgres Changes — no heavy SDK).
   - Create room (unique 6-char code + copyable `?room=XXXXXX` link + share), join by code, invite by `@username` or confirmed online list, pending/accept/decline/expired invitations, synchronized countdown via `rooms.starts_at`, live multi-lane opponent progress, reconnect resync, and **atomic `finish_multiplayer_race` RPC** guaranteeing every screen shows the exact same winner.
   - Server-validated `submit_race_result` RPC (UUID deduplication via `client_race_id`), `protect_profile_server_stats()` anti-cheat trigger, `wins` & `avg_wpm` leaderboard columns, and `delete_own_account()` GDPR account deletion RPC.
   - **Zero fake data:** when Supabase is not configured, both Leaderboard and Multiplayer display honest setup notices.

7. **Safe Keyboard Shortcuts**
   - Active typing: `Tab` + `Enter` restarts solo race; `Esc` resets/ends (confirms mid-race); `Backspace` respects Backspace Lock.
   - Result screen only (never interrupts typing): `Enter` / `Space` / `R` Next Race, `Shift + R` Repeat Same Text, `W` Practice Weak Keys.

---

## Project Structure

```text
KeyDrift-Production/
├── index.html                 # Main app shell (keep directly at root!)
├── manifest.json              # Standalone PWA manifest
├── sw.js                      # Offline Service Worker (keydrift-cache-v3.0.0)
├── offline.html               # Offline fallback page
├── package.json               # Metadata & local serve script
├── .env.example               # Environment reference (NO secrets)
├── README.md                  # This guide
├── DATABASE-SETUP.md          # Supabase Auth, RLS, Realtime & Multiplayer setup
├── TEST-REPORT.md             # Honest automated & manual QA results
├── config/
│   └── supabase-config.js     # Paste your PUBLIC Supabase URL & anon key here
├── supabase/
│   └── schema.sql             # Complete PostgreSQL schema, RLS, triggers & RPCs
├── css/
│   ├── style.css              # 10 Prince themes + core stage styles
│   ├── components.css         # Garage, Leaderboard, Multiplayer, Font Studio, Modals
│   └── responsive.css         # Mobile/tablet/desktop breakpoints + reduced motion
├── js/
│   ├── data.js                # Themes, fonts, EN 200/1000, Hinglish, exams, daily
│   ├── vehicles.js            # Thar, Swift + 8 cars, SVGs & 3D Canvas Showroom
│   ├── storage.js             # LocalStorage v3 + v1/v2 auto-migration
│   ├── supabase-client.js     # Auth, PostgREST, atomic RPCs & Realtime WS client
│   ├── sound.js               # Mechanical PCM audio engine | Sound OFF
│   ├── settings.js            # Theme preview + Font Studio + audio applier
│   ├── statistics.js          # Formulas, XP, achievements, chart & heatmap
│   ├── race-engine.js         # Solo Drift Track & multi-lane multiplayer lanes
│   ├── typing-engine.js       # Root-cause fixed typing engine
│   ├── leaderboard.js         # Live Supabase leaderboard + Champion #1
│   ├── multiplayer.js         # Private rooms, invites, presence & winner sync
│   └── app.js                 # Application controller & event wiring
└── assets/
    ├── favicon.svg
    ├── icon-192.png
    ├── icon-512.png
    └── apple-touch-icon.png
```

---

## Local Setup (Step by Step)

1. Extract the ZIP archive into a folder.
2. Open the extracted folder in **VS Code**.
3. Run via **VS Code Live Server** (right-click `index.html` → *Open with Live Server*) or run `npx serve .` in a terminal.
4. Open `http://127.0.0.1:5500` (or the printed localhost address).
   - *Note:* Opening `index.html` directly via `file://` disables Service Workers and PWA installation. Always use `http://localhost` or `https://`.
5. *(Optional for Cloud Auth, Leaderboard & Multiplayer)* Follow **`DATABASE-SETUP.md`** to configure Supabase. Solo typing, Garage, Font Studio, Themes, Weak Keys, Exam Mode, Daily Challenge, and Local Backup all work 100% offline immediately!

---

## Deployment (Vercel / Netlify / GitHub Pages)

- **No build step required.** Upload/push the folder containing `index.html` at the root.
- **Vercel:** Import repo → Framework Preset: `Other` → Build Command: *(empty)* → Output Directory: `.` → Deploy.
- **Netlify:** Drag & drop the folder or link repo → Build Command: *(empty)* → Publish Directory: `.`.
- **GitHub Pages:** Settings → Pages → Deploy from branch `main`, folder `/ (root)`.

---

## Install as App (PWA)

- **Windows (Chrome / Edge):** Click **Install** in the header or address bar.
- **Android (Chrome):** Menu (`⋮`) → **Install app** / **Add to Home screen**.
- **iPhone (Safari):** Share icon → **Add to Home Screen**.

---

## Troubleshooting

- **Old version showing after update:** Click **Reload** on the bottom update banner, or clear site storage in DevTools → Application → Service Workers → Unregister.
- **Leaderboard / Multiplayer shows setup notice:** Add your public `SUPABASE_URL` and `SUPABASE_ANON_KEY` into `config/supabase-config.js` and run `supabase/schema.sql`.
- **Mobile keyboard not opening:** Tap directly inside the typing stage box.
- **Google Fonts offline:** When offline, fonts fall back cleanly to system UI/monospace fonts with zero broken UI.

---

## Asset & License Notes

- **Fonts:** Loaded via Google Fonts (`Inter`, `Roboto`, `Poppins`, `Manrope`, `Space Grotesk`, `Outfit`, `JetBrains Mono`, `Fira Code`, `IBM Plex Mono`, `Space Mono` — all SIL Open Font License 1.1).
- **Audio:** Original procedural acoustic PCM buffers synthesized inside `js/sound.js` (zero third-party MP3/WAV licensing issues).
- **Vehicles:** Original vector SVG silhouettes and procedural 3D Canvas geometry in `js/vehicles.js` (zero copied proprietary 3D meshes). Note: vehicle names **Mahindra Thar** and **Maruti Suzuki Swift** are referenced as recognizable enthusiast car models in gameplay.
