# KeyDrift — Supabase Database & Auth Setup Guide

KeyDrift v2.0.0 uses **Supabase** (PostgreSQL + GoTrue Authentication + Row Level Security) for real user accounts, cross-device cloud sync, vehicle/theme persistence, and the live **Global Leaderboard**.

> **Zero fake data policy:** Until you add your Supabase URL and public `anon` key, KeyDrift safely runs in local cache mode and clearly shows a setup notice instead of fake accounts or fake leaderboard players.

---

## Step 1 — Create a Free Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign in.
2. Click **New Project**.
3. Choose a project name (e.g. `keydrift`), set a strong database password, pick the closest region (e.g. **Mumbai / ap-south-1** for India), and click **Create new project**.

---

## Step 2 — Run the Database Schema (`supabase/schema.sql`)

1. In your Supabase dashboard, open **SQL Editor → New Query**.
2. Open `supabase/schema.sql` from this project, copy the **entire** contents, and paste it into the SQL Editor.
3. Click **Run**.

This creates:
- `public.profiles` — user profile, unique case-insensitive `username`, avatar, country + visibility flag, selected vehicle + custom livery JSON, unlocked vehicles, theme, settings, goals, weak keys, achievements, social links + per-link public flags, XP, streak, and aggregate stats.
- `public.races` — every real completed typing race with sanity checks (`0 <= net_wpm <= 350`, `0 <= accuracy <= 100`).
- `public.handle_new_user()` trigger — automatically creates a unique profile row whenever a new user signs up.
- `public.sync_profile_after_race()` trigger — automatically recomputes `best_wpm`, `best_accuracy`, `avg_accuracy`, `total_races`, `total_words`, `total_time_sec`, and server-side XP on every race insert.
- `public.leaderboard_public` SQL **view** — exposes ONLY public leaderboard data (`email`, private social URLs, and hidden countries are NEVER leaked!).
- `public.get_leaderboard(period, max_rows)` RPC — supports `All Time`, `This Week`, and `Today` rankings.
- `public.check_username_available(candidate)` RPC — real-time username uniqueness check during signup.
- Strict **Row Level Security (RLS)** policies on `profiles` and `races`.

---

## Step 3 — Configure Authentication URLs

1. Go to **Authentication → URL Configuration**.
2. Set **Site URL** to your deployed URL (e.g. `https://your-site.netlify.app` or `http://localhost:5500` during local testing).
3. Add both your `localhost` and production URLs under **Redirect URLs** so **Forgot Password** reset links work reliably.
4. *(Optional)* Under **Authentication → Providers → Email**:
   - Keep **Confirm email** ON for strict production verification, OR turn it OFF during testing so newly registered users can log in immediately.

---

## Step 4 — Add Your Public Keys to `config/supabase-config.js`

1. In Supabase Dashboard, go to **Project Settings → API**.
2. Copy:
   - **Project URL** (looks like `https://abcdefghijkl.supabase.co`)
   - **anon / public key** (starts with `eyJ...`)
3. Open `config/supabase-config.js` and paste them:

```js
window.KEYDRIFT_CONFIG = {
  SUPABASE_URL: 'https://YOUR_PROJECT_REF.supabase.co',
  SUPABASE_ANON_KEY: 'YOUR_PUBLIC_ANON_KEY',
  REDIRECT_URL: '' // optional deployed URL for password reset
};
```

> **CRITICAL SECURITY RULE:** NEVER paste your `service_role` key into frontend code, GitHub, or `config/supabase-config.js`. KeyDrift even includes a built-in client-side guard that refuses obvious `service_role` JWT tokens.

---

## Step 5 — Verify Everything Works

1. Open KeyDrift via `http://localhost:5500` (VS Code Live Server) or your deployed HTTPS URL.
2. Click **Sign In** → **Register** and create a test account.
3. Confirm the user row appears under **Table Editor → profiles**.
4. Pick a vehicle and paint livery in **Garage**, change a theme in **Settings**, and finish a typing race.
5. Open **Board** (Global Leaderboard) — your real account now appears as **#1 Champion** with your selected customized vehicle!
6. Refresh or sign in from another device/browser — your vehicle, theme, preferences, stats, and history sync automatically!
