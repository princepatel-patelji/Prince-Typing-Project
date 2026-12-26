# KeyDrift v3.0.0 — Supabase Database, Security & Multiplayer Setup Guide

Follow these steps once to activate **real user authentication**, **cross-device sync**, **atomic global leaderboard**, **account deletion**, and **real private friend multiplayer racing** in KeyDrift.

> **Security Rule:** NEVER paste your Supabase `service_role` key or database password into `config/supabase-config.js` or any frontend file. Only the public **Project URL** and **anon (publishable) key** belong in the browser. `js/supabase-client.js` even includes a runtime block that rejects JWTs whose payload role is `service_role`.

---

## Step 1 — Run the SQL Schema

1. Open your **Supabase Dashboard** → **SQL Editor** → **New Query**.
2. Paste the **entire contents** of `supabase/schema.sql` and click **Run**.
3. This script is safe to re-run (upgrades existing v2 databases in place) and sets up:
   - **`public.profiles`** (adds `wins`, `avg_wpm`, `font_prefs`; defaults `selected_vehicle` to `'mahindra-thar'` and `theme` to `'prince-editorial'`).
   - **`public.races`** (adds `client_race_id` UUID unique index for duplicate-submission protection and `room_id`).
   - **`public.rooms`**, **`public.room_participants`**, **`public.room_invitations`** for real private multiplayer.
   - **Row Level Security (RLS)** on ALL 5 tables so users can only access/modify their own private records, room participants can only see members of rooms they joined, and invitations are visible only to sender & recipient.
   - **Anti-Cheat Trigger (`protect_profile_server_stats`)**: prevents clients from forging `wins`, `xp`, `best_wpm`, or `total_races` via direct REST PATCH requests.
   - **Atomic RPCs:**
     - `submit_race_result(...)`: server-side WPM/duration/char validation + `client_race_id` deduplication.
     - `create_private_room(...)`: unique 6-character code with rate limit (max 6 rooms / 10 min per user).
     - `join_room_by_code(...)`: handles code normalization, expiration, full rooms, cancelled rooms, and reconnection.
     - `start_room_countdown(...)`: host-only synchronized start timestamp (`now() + 4 seconds`).
     - `finish_multiplayer_race(...)`: row-locked (`FOR UPDATE`) idempotent deterministic winner selection + atomic `wins` increment.
     - `find_public_player_by_username(...)`: safe friend lookup exposing only public fields (no emails).
     - `delete_own_account()`: deletes `auth.users` row (cascades all user data).
   - **Public Leaderboard (`leaderboard_public` view & `get_leaderboard` RPC)**: excludes private emails, unchecked social links, and hidden countries.
   - **Supabase Realtime publication**: adds `rooms`, `room_participants`, `room_invitations`, and `profiles`.

---

## Step 2 — Configure Public Keys in Frontend

Open `config/supabase-config.js` and paste your values from **Supabase Dashboard → Settings → API**:

```js
window.KEYDRIFT_CONFIG = {
  SUPABASE_URL: 'https://YOUR_PROJECT_REF.supabase.co',
  SUPABASE_ANON_KEY: 'YOUR_PUBLIC_ANON_KEY',
  REDIRECT_URL: 'https://your-deployed-domain.vercel.app'
};
```

> Do **not** commit real private keys. Your anon key is safe ONLY because RLS and triggers in `supabase/schema.sql` enforce authorization on the server.

---

## Step 3 — Configure Authentication Redirect URLs

In **Supabase Dashboard → Authentication → URL Configuration**:
- Set **Site URL** to your deployed HTTPS URL (e.g., `https://prince-typing-project.vercel.app`).
- Add **Redirect URLs** for password reset & email confirmation:
  - `https://your-deployed-domain.vercel.app`
  - `http://127.0.0.1:5500` (for local testing)

*(Optional)* For instant testing without email confirmation friction, you can temporarily disable *Confirm email* under **Authentication → Providers → Email**. Keep it enabled for public production.

---

## Step 4 — Verify Realtime Is Enabled

Under **Supabase Dashboard → Database → Publications → `supabase_realtime`**, confirm these tables are toggled ON:
- `rooms`
- `room_participants`
- `room_invitations`
- `profiles`

(`supabase/schema.sql` enables them automatically; this step just double-checks.)

---

## Step 5 — Test Multiplayer With Two Separate Accounts

1. Open KeyDrift in **Browser A** (or normal window) and register/sign in as **User A**.
2. Open KeyDrift in **Browser B** (or Incognito window) and register/sign in as **User B**.
3. Open **Race** tab on both devices:
   - Confirm each user sees the other under **Confirmed Online Drivers**.
   - On User A: click **Create Private Room** → copy the 6-character code (or `?room=XXXXXX` link) OR click **Invite** next to User B.
   - On User B: **Accept** the invitation (or paste the 6-char code and click **Join Room**).
   - Pick vehicles (**Mahindra Thar** vs **Maruti Suzuki Swift**), click **Mark Ready**, and have Host click **Start Race**.
   - Confirm synchronized countdown, live opponent progress & vehicles, and identical **Official Winner** banner on both screens.
   - Open **Board** tab to verify updated `best_wpm`, `avg_wpm`, `wins`, and `total_races`.

---

## Security & Privacy Verification Checklist

- [x] RLS enabled on `profiles`, `races`, `rooms`, `room_participants`, `room_invitations`.
- [x] `protect_profile_server_stats` trigger blocks client-side stat forging.
- [x] `leaderboard_public` view strips emails, private social links, and hidden countries.
- [x] Zero `service_role` keys stored anywhere in frontend files.
- [x] User-initiated account deletion implemented via `delete_own_account()` RPC.
- [x] XSS hardening: multiplayer participant names, usernames, invites & winner banner rendered via `textContent`.
