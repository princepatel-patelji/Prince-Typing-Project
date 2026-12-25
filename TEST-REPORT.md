# KeyDrift v2.0.0 — TEST-REPORT.md

**Product:** KeyDrift — Type Faster. Drift Harder. (Production Upgrade v2.0.0)  
**Environment:** Windows · Node.js v24.22.0 · Google Chrome (headless=new via CDP) · Local HTTP server (`127.0.0.1`)  
**Date:** 2026-12-25

---

## 1. Original Project Audit & Backup

- Uploaded `KeyDrift-PWA.zip` extracted and backed up verbatim before modifications.
- Verified SHA256 identical to prior v1.0.0 archive (`2704344715278E24B35E942BD0B54BF7C9B87CBE97268D48674119506978D9BA`).
- Identified missing production items: real authentication & database backend, vehicle garage & live track integration, global leaderboard & Champion #1 spotlight, live hover/tap theme preview system, distinct theme identities, expanded typing customization (difficulty, categories, sentence, paragraph, visual FX, practice mode), Focus Mode, PWA install prompt & `offline.html`.

---

## 2. Static, Security & Unit QA (`qa_v2_static.js`)

**Result:** **112 passed, 0 failed**

- All 28 required files exist and are non-empty (`index.html`, `offline.html`, `manifest.json`, `sw.js`, `.env.example`, `package.json`, `DATABASE-SETUP.md`, `README.md`, `config/supabase-config.js`, `supabase/schema.sql`, 3 CSS, 11 JS, 4 assets).
- Every `sw.js` `CORE_ASSETS` path exists on disk and parses cleanly.
- CSS brace balance verified: `style.css` (133/133), `components.css` (257/257), `responsive.css` (64/64).
- All 12 JS/config files parse cleanly with zero `TODO`/`FIXME` and zero native `alert`/`confirm`/`prompt`.
- Every DOM `#id` referenced across all JS files exists in `index.html` (`missing: []`).
- **Security checks:**
  - `config/supabase-config.js` ships clean with empty placeholders (zero hardcoded credentials).
  - `js/supabase-client.js` actively rejects `service_role` JWT tokens if pasted by mistake.
  - `supabase/schema.sql` defines `profiles`, `races`, RLS policies, `handle_new_user()` trigger, `sync_profile_after_race()` trigger, `leaderboard_public` safe view (strips emails, private socials, hidden countries), `get_leaderboard()` RPC, and `check_username_available()` RPC.
- **Logic & data checks:**
  - 8 distinct vehicles (`2` starter unlocked, all `8` unlockable via progression) with live custom paint/accent/rim/spoiler SVG output.
  - Word categories (`Code & Tech`), difficulty filters (`Easy` <= 5 chars, `Hard` >= 6 chars).
  - Seamless `v1 → v2` LocalStorage migration preserving username, XP, theme, and PB.

---

## 3. Real Headless Chrome E2E QA (`qa_v2_browser.js`)

**Result:** **18 passed, 0 failed**

- Zero console errors, zero uncaught exceptions, zero failed network requests on load and across the entire interactive session.
- Service Worker registered on `127.0.0.1` (`count = 1`).
- Auth Modal displays honest Supabase setup notice when unconfigured (no fake login simulation).
- **Vehicle Garage + Live Track + Persistence:** Selected `Kuro S14`, customized paint to `Racing Terracotta` (`#C4552D`), equipped it, returned to `Type` stage, confirmed `Kuro S14` AND custom `#C4552D` SVG rendered inside `#player-car-render` on the live Drift Track, **reloaded page**, and confirmed both vehicle and custom paint persisted.
- **Live Theme Preview System:** Hovered `Carbon Red` → `data-theme` changed immediately without clicking Apply; clicked Cancel → reverted cleanly to `warm-paper`; clicked `Espresso` → reloaded → confirmed `espresso` persisted.
- **Global Leaderboard:** Shows honest setup notice when Supabase credentials are unconfigured (zero fake users).
- **Typing Race + Focus Mode + Results:** Completed a 10-word race via hidden `<input>`, verified `body.is-typing-focus` activates while typing, result screen opens with live WPM and active `Kuro S14` vehicle banner.
- **Responsive Overflow:** Verified `scrollWidth <= innerWidth` at `1920×1080`, `1366×768`, `768×1024`, `390×844`, and `360×800`.

---

## 4. Visual Inspection & Fixes Applied

Screenshots captured and inspected:
- `v2_01_type_warm_paper.png`
- `v2_02_garage_showroom.png`
- `v2_03_leaderboard_setup.png`
- `v2_05_settings_themes.png`
- `v2_06_mobile_390x844.png`

Issues caught visually and fixed before packaging:
1. **3D Garage Showroom camera pitch inverted:** Camera pitch (`+0.28`) looked up from underneath the car. Fixed to `-0.34` elevated 3/4 view looking down at the roof, hood, headlights, taillights, GT wing, wing struts, and ground contact shadow.
2. **Dangling toolbar separator (`|`) after `Hinglish` when wrapping:** Hid `#adv-sep` cleanly so wrapped toolbar rows stay balanced.
3. **Static check regex false positive on `deferredInstallPrompt.prompt()`:** Tightened regex to ignore method calls on objects while still forbidding native `window.prompt()`.

---

## 5. Items Requiring Live External Credentials / Real Devices (Not Executed Here)

To remain strictly honest, the following mandatory end-to-end checks require your real Supabase project keys (see `DATABASE-SETUP.md`) or physical devices and could not be executed in an offline sandbox without credentials:

- Live registration, email confirmation, login, logout, password reset email delivery, and real cross-device sync against an actual Supabase PostgreSQL instance.
- Multi-user live global leaderboard population & real-time ranking across separate accounts (Champion #1 & Top 3 podium UI rendering is implemented cleanly in `js/leaderboard.js`, zero fake users are hardcoded).
- Physical installation tests on Windows Chrome/Edge, Android Chrome, and iPhone Safari Add to Home Screen over HTTPS.
- Physical speaker/headphone listening test of mechanical keyboard audio profiles.
