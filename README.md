# KeyDrift v2.0.0 — Type Faster. Drift Harder.

**KeyDrift** is a production-ready, installable **Progressive Web App (PWA)** combining a distraction-free editorial typing desk, customizable racing **Vehicle Garage**, live **Drift Track**, **Real Global Leaderboard**, **Indian Typing Exam Mode**, **Live Theme Preview System**, and real **Supabase Auth + PostgreSQL Cloud Sync**.

Created by **Prince Patel**.

---

## Key Features

- **Real Authentication & Cloud Sync (`js/supabase-client.js` + `supabase/schema.sql`):** Register (name, unique username, email, password), Login, Logout, Forgot Password, persistent auto-refreshing sessions, offline race queue, and cross-device sync of profile, vehicle, livery, theme, goals, social links, achievements, and history.
- **Vehicle Garage & Live Track Integration (`js/vehicles.js`):** 8 sculpted vehicles across **Sports**, **Drift**, **Supercars**, and **Special** categories with unlock conditions, Paint / Accent / Rim / Spoiler customization, drag-to-rotate **3D-projected Canvas showroom**, and live rendering of the **EXACT selected customized vehicle** inside every Drift Track race and on the Leaderboard Champion card!
- **Global Leaderboard & Champion #1 (`js/leaderboard.js`):** Real PostgreSQL database rankings (ZERO fake players!), `#1 Champion` spotlight card (vehicle, badges, country if public, public-only Instagram/YouTube/Website links), Top 2 & Top 3 podium, period filters (`All Time`, `This Week`, `Today`), sorting (`WPM`, `Accuracy`, `Races`), and 30-second live refresh polling.
- **Live Theme Preview System (`js/settings.js`):** 8 genuinely distinct visual identities (fonts, border radii, background textures, surfaces, accents): *Warm Paper*, *Obsidian Minimal*, *Matcha Desk*, *Espresso*, *Nord Frost*, *Terminal Mono*, *Solarized Light*, and *Carbon Red*. Hover (desktop) or tap/focus (mobile) previews immediately; **saves only when confirmed**.
- **Full Typing Engine & Customization:** Modes (`Time`, `Words`, `Sentence`, `Paragraph`, `Quote`, `Zen`, `Custom`, `Exam`), Languages (`EN 200`, `EN 1000`, `Hinglish`), Categories (`Common`, `Code & Tech`, `Business`, `Literature`), Difficulty (`Easy`, `Medium`, `Hard`), `@ Punct` & `# Num` modifiers, `Visual Effects`, `Racing Mode`, `Practice Mode`, and automatic **distraction-free Focus Mode** once typing begins.
- **Indian Typing Exam Mode:** SSC / UPPCL / High Court style passages, configurable target WPM & error tolerance, optional Backspace Lock, and transparent Pass/Fail formula breakdown.
- **Weak Keys Trainer, Heatmap & Daily Challenge:** Real error tracking, Top 3 Weak Keys, auto-generated drills, interactive QWERTY heatmap, deterministic daily challenge, XP/Level/Achievements, Personal Goals, and HTML5 Canvas chart.
- **PWA & Offline Ready:** Valid `manifest.json`, versioned `sw.js`, dedicated `offline.html`, custom **Install** button (`beforeinstallprompt`), update notification bar, and PNG/SVG icons.

---

## Project Structure

```text
KeyDrift/
├── index.html                  Main app (Type, Garage, Board, Practice, Stats, Settings, About)
├── offline.html                Offline fallback page
├── manifest.json               PWA manifest
├── sw.js                       Versioned Service Worker
├── package.json                Local dev script (zero runtime dependencies)
├── .env.example                Documented environment variables template
├── DATABASE-SETUP.md           Step-by-step Supabase setup guide
├── README.md                   This guide
├── TEST-REPORT.md              Automated & Chrome E2E test report
├── config/
│   └── supabase-config.js      Public Supabase URL & anon key placeholders
├── supabase/
│   └── schema.sql              Complete PostgreSQL schema, RLS, triggers & views
├── css/
│   ├── style.css               8 distinct theme identities, focus mode, track, typing stage
│   ├── components.css          Garage, Champion leaderboard, auth modal, charts, heatmap
│   └── responsive.css          1920, 1366, 768, 390, 360px layouts & reduced motion
├── js/
│   ├── data.js                 Wordlists, categories, difficulty, sentences, paragraphs, exams
│   ├── vehicles.js             8 vehicles, customization, SVG renderer, 3D Canvas showroom
│   ├── storage.js              Local cache, v1→v2 migration & offline sync queue
│   ├── supabase-client.js      Real GoTrue Auth + PostgREST client + security guards
│   ├── sound.js                Web Audio API synthesizer (separate SFX & key sounds)
│   ├── settings.js             Live theme preview & settings applier
│   ├── statistics.js           Formulas, achievements, weak keys, Canvas chart, heatmap
│   ├── race-engine.js          Live Drift Track using selected customized vehicle
│   ├── typing-engine.js        Desktop + mobile typing engine
│   ├── leaderboard.js          Champion #1, podium, rankings & public social links
│   └── app.js                  Main SPA controller & PWA installer
└── assets/
    ├── favicon.svg
    ├── icon-192.png
    ├── icon-512.png
    └── apple-touch-icon.png
```

---

## Quick Start (Local Development)

1. Extract `KeyDrift-Production-PWA.zip` into a folder (ensure `index.html` is directly inside it).
2. *(Optional for cloud auth & global leaderboard)* Follow **`DATABASE-SETUP.md`** to run `supabase/schema.sql` and paste your public keys into `config/supabase-config.js`.
3. Open the folder in **VS Code**, install **Live Server**, right-click `index.html` → **Open with Live Server** (or run `npm run dev` / `npx serve . -l 5500`).
4. Open `http://localhost:5500` in Chrome or Edge.

---

## Deployment (No Build Step Required)

- **GitHub Pages:** Upload extracted files to repo root → **Settings → Pages → Branch: `main`, Folder: `/ (root)`**.
- **Vercel:** Import repo → **Root Directory:** `./`, **Framework Preset:** `Other`, empty build command → **Deploy**.
- **Netlify:** Drag and drop the extracted folder onto **Add new site → Deploy manually** (Publish directory `.`).

---

## Installing KeyDrift as an App

- **Windows (Chrome / Edge):** Click the **Install** button in the header (or the install icon in the address bar).
- **Android (Chrome):** Tap **⋮ → Install app** (or **Add to Home screen**).
- **iPhone (Safari):** Tap **Share → Add to Home Screen → Add**.

---

## Security Notes

- Zero API secrets or `service_role` keys exist in this repository.
- Only Supabase's public **anon** key belongs in `config/supabase-config.js`; all data isolation is enforced server-side by PostgreSQL **Row Level Security (RLS)** in `supabase/schema.sql`.
- Private emails, private social URLs, and hidden countries are stripped inside the `public.leaderboard_public` SQL view before leaving the database.

---

**KeyDrift — Type Faster. Drift Harder.**  
Created by **Prince Patel**.
