/* ══════════════════════════════════════════════════════════════
   KeyDrift v2.0.0 — js/supabase-client.js
   REAL Supabase GoTrue Auth + PostgREST Database Client.
   ZERO fake auth, ZERO fake leaderboard, ZERO hardcoded secrets.
   Reads public credentials from config/supabase-config.js only.
   ══════════════════════════════════════════════════════════════ */
window.KeyDrift = window.KeyDrift || {};

(function (KD) {
  'use strict';

  const SESSION_KEY = 'keydrift_supabase_session';
  const cfg = () => window.KEYDRIFT_CONFIG || {};

  function getUrl() {
    return String(cfg().SUPABASE_URL || '').trim().replace(/\/+$/, '');
  }
  function getKey() {
    return String(cfg().SUPABASE_ANON_KEY || '').trim();
  }

  function isConfigured() {
    const u = getUrl();
    const k = getKey();
    if (!u || !k) return false;
    if (!/^https:\/\/[a-z0-9.-]+/i.test(u)) return false;
    // Basic guard: refuse obvious service_role JWTs pasted accidentally in frontend config
    try {
      const parts = k.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
        if (payload && payload.role === 'service_role') {
          console.error('SECURITY BLOCK: Never use Supabase service_role key in frontend code!');
          return false;
        }
      }
    } catch (e) {}
    return true;
  }

  let session = null;
  try {
    const saved = window.localStorage.getItem(SESSION_KEY);
    if (saved) session = JSON.parse(saved);
  } catch (e) { session = null; }

  function saveSession(s) {
    session = s || null;
    try {
      if (session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else window.localStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  }

  async function api(path, options = {}, useAuthToken = true) {
    if (!isConfigured()) {
      throw new Error('Supabase is not configured yet. Add your public URL and anon key to config/supabase-config.js.');
    }
    const headers = Object.assign({
      'apikey': getKey(),
      'Content-Type': 'application/json'
    }, options.headers || {});

    if (useAuthToken && session && session.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    } else if (!headers['Authorization']) {
      headers['Authorization'] = `Bearer ${getKey()}`;
    }

    const res = await fetch(`${getUrl()}${path}`, Object.assign({}, options, { headers }));
    let data = null;
    const text = await res.text();
    if (text) {
      try { data = JSON.parse(text); } catch (e) { data = text; }
    }
    if (!res.ok) {
      const msg = (data && (data.msg || data.message || data.error_description || data.error)) || `Request failed (${res.status})`;
      const err = new Error(String(msg));
      err.status = res.status;
      throw err;
    }
    return data;
  }

  async function refreshSessionIfNeeded() {
    if (!isConfigured() || !session || !session.refresh_token) return null;
    const expiresAt = Number(session.expires_at) || 0;
    const nowSec = Math.floor(Date.now() / 1000);
    if (expiresAt > nowSec + 60) return session;
    try {
      const refreshed = await api('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: session.refresh_token })
      }, false);
      if (refreshed && refreshed.access_token) {
        refreshed.expires_at = Math.floor(Date.now() / 1000) + (refreshed.expires_in || 3600);
        saveSession(refreshed);
        return refreshed;
      }
    } catch (e) {
      saveSession(null);
      return null;
    }
    return null;
  }

  async function restoreSession() {
    if (!isConfigured() || !session) return null;
    const valid = await refreshSessionIfNeeded();
    if (!valid) return null;
    try {
      const user = await api('/auth/v1/user', { method: 'GET' }, true);
      if (user && user.id) {
        session.user = user;
        saveSession(session);
        return user;
      }
    } catch (e) {
      if (e.status === 401) saveSession(null);
    }
    return null;
  }

  async function checkUsernameAvailable(username) {
    if (!isConfigured()) return true;
    const clean = String(username || '').trim().toLowerCase();
    if (clean.length < 3) return false;
    const res = await api('/rest/v1/rpc/check_username_available', {
      method: 'POST',
      body: JSON.stringify({ candidate: clean })
    }, false);
    return res === true;
  }

  async function signUp({ displayName, username, email, password }) {
    const cleanUser = String(username || '').trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(cleanUser)) {
      throw new Error('Username must be 3–20 characters (letters, numbers, underscore only).');
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Please enter a valid email address.');
    }
    if (!password || password.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }
    const available = await checkUsernameAvailable(cleanUser);
    if (!available) throw new Error('That username is already taken. Try another one.');

    const data = await api('/auth/v1/signup', {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim(),
        password,
        data: { display_name: (displayName || cleanUser).trim().slice(0, 24), username: cleanUser }
      })
    }, false);

    if (data && data.access_token) {
      data.expires_at = Math.floor(Date.now() / 1000) + (data.expires_in || 3600);
      saveSession(data);
    }
    return {
      user: data && (data.user || data),
      needsEmailConfirm: !(data && data.access_token)
    };
  }

  async function signIn({ email, password }) {
    if (!email || !password) throw new Error('Enter both your email and password.');
    const data = await api('/auth/v1/token?grant_type=password', {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), password })
    }, false);
    if (!data || !data.access_token) throw new Error('Login failed. Verify your credentials.');
    data.expires_at = Math.floor(Date.now() / 1000) + (data.expires_in || 3600);
    saveSession(data);
    return data.user;
  }

  async function signOut() {
    if (isConfigured() && session && session.access_token) {
      try { await api('/auth/v1/logout', { method: 'POST' }, true); } catch (e) {}
    }
    saveSession(null);
  }

  async function sendPasswordReset(email) {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('Enter a valid email address first.');
    }
    const redirect = cfg().REDIRECT_URL || (window.location.origin + window.location.pathname);
    await api(`/auth/v1/recover?redirect_to=${encodeURIComponent(redirect)}`, {
      method: 'POST',
      body: JSON.stringify({ email: email.trim() })
    }, false);
    return true;
  }

  async function fetchOwnProfile() {
    const valid = await refreshSessionIfNeeded();
    if (!valid || !valid.user) return null;
    const rows = await api(`/rest/v1/profiles?id=eq.${encodeURIComponent(valid.user.id)}&select=*`, { method: 'GET' }, true);
    return Array.isArray(rows) && rows.length ? rows[0] : null;
  }

  async function saveProfileToCloud(state) {
    const valid = await refreshSessionIfNeeded();
    if (!valid || !valid.user) return false;
    const payload = {
      id: valid.user.id,
      username: state.profile.username,
      display_name: state.profile.displayName,
      avatar: state.profile.avatar,
      country: state.profile.country || '',
      show_country: !!state.profile.showCountry,
      selected_vehicle: state.garage.selectedVehicle,
      vehicle_custom: state.garage.vehicleCustom || {},
      unlocked_vehicles: state.garage.unlockedVehicles || ['apex-hatch', 'kuro-s14'],
      theme: state.settings.theme,
      settings: state.settings,
      goals: state.goals,
      weak_keys: state.weakKeys,
      achievements: state.achievements || [],
      social_links: state.profile.socialLinks,
      streak: state.stats.streak || 0,
      last_active_date: state.stats.lastActiveDate || ''
    };
    await api('/rest/v1/profiles?on_conflict=id', {
      method: 'POST',
      headers: { 'Prefer': 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(payload)
    }, true);
    return true;
  }

  async function recordRace(racePayload) {
    const valid = await refreshSessionIfNeeded();
    if (!valid || !valid.user) return false;
    const row = {
      user_id: valid.user.id,
      mode: String(racePayload.mode || 'time'),
      label: String(racePayload.label || '').slice(0, 64),
      difficulty: String(racePayload.difficulty || 'medium'),
      category: String(racePayload.category || 'common'),
      lang: String(racePayload.lang || 'en200'),
      duration_sec: Math.round(racePayload.elapsedSec || 0),
      net_wpm: Math.max(0, Math.min(350, Math.round(racePayload.netWpm || 0))),
      raw_wpm: Math.max(0, Math.min(400, Math.round(racePayload.rawWpm || 0))),
      accuracy: Math.max(0, Math.min(100, Number(racePayload.accuracy || 0))),
      consistency: Math.max(0, Math.min(100, Math.round(racePayload.consistency || 0))),
      errors: Math.max(0, Math.round(racePayload.errors || 0)),
      correct_chars: Math.max(0, Math.round(racePayload.correct || 0)),
      total_chars: Math.max(0, Math.round(racePayload.totalTyped || 0)),
      vehicle_id: String(racePayload.vehicleId || 'apex-hatch'),
      punct: !!racePayload.punct,
      nums: !!racePayload.nums,
      exam_passed: typeof racePayload.examPassed === 'boolean' ? racePayload.examPassed : null,
      is_daily: !!racePayload.isDaily
    };
    await api('/rest/v1/races', {
      method: 'POST',
      headers: { 'Prefer': 'return=minimal' },
      body: JSON.stringify(row)
    }, true);
    return true;
  }

  async function fetchOwnRaces(limit = 40) {
    const valid = await refreshSessionIfNeeded();
    if (!valid || !valid.user) return [];
    const rows = await api(`/rest/v1/races?user_id=eq.${encodeURIComponent(valid.user.id)}&order=created_at.desc&limit=${limit}`, { method: 'GET' }, true);
    return Array.isArray(rows) ? rows : [];
  }

  async function fetchLeaderboard(period = 'all', limit = 50) {
    if (!isConfigured()) return { configured: false, rows: [] };
    if (period === 'all') {
      const rows = await api(`/rest/v1/leaderboard_public?order=best_wpm.desc,best_accuracy.desc&limit=${limit}`, { method: 'GET' }, false);
      return { configured: true, rows: Array.isArray(rows) ? rows : [] };
    }
    const rows = await api('/rest/v1/rpc/get_leaderboard', {
      method: 'POST',
      body: JSON.stringify({ period, max_rows: limit })
    }, false);
    return { configured: true, rows: Array.isArray(rows) ? rows : [] };
  }

  KD.Cloud = {
    isConfigured,
    isAuthenticated: () => !!(session && session.access_token && session.user),
    getUser: () => (session && session.user) || null,
    restoreSession,
    checkUsernameAvailable,
    signUp,
    signIn,
    signOut,
    sendPasswordReset,
    fetchOwnProfile,
    saveProfileToCloud,
    recordRace,
    fetchOwnRaces,
    fetchLeaderboard
  };
})(window.KeyDrift);
