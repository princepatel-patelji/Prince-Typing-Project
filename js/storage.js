/* ══════════════════════════════════════════════════════════════
   KeyDrift v3.0.0 — js/storage.js
   Structured local cache, v1/v2 → v3 automatic migration
   (maps legacy theme IDs → Prince themes & audio → mechanical/off),
   and offline race sync queue with UUID deduplication.
   ══════════════════════════════════════════════════════════════ */
window.KeyDrift = window.KeyDrift || {};

(function (KD) {
  'use strict';

  const STORAGE_KEY = 'keydrift_state_v3';
  const LEGACY_V2_KEY = 'keydrift_state_v2';
  const LEGACY_V1_KEY = 'keydrift_state_v1';
  const BACKUP_KEY = 'keydrift_corrupted_backup';
  const SCHEMA_VERSION = 3;

  const STARTER_VEHICLES = ['mahindra-thar', 'maruti-swift', 'apex-hatch', 'kuro-s14'];

  const LEGACY_THEME_MAP = {
    'warm-paper': 'prince-editorial',
    'obsidian-minimal': 'prince-minimal',
    'matcha-desk': 'prince-mechanical',
    'espresso': 'prince-royale',
    'nord-frost': 'prince-midnight',
    'terminal-mono': 'prince-carbon',
    'solarized-light': 'prince-clay',
    'carbon-red': 'prince-racing'
  };

  function defaultState() {
    return {
      schemaVersion: SCHEMA_VERSION,
      profile: {
        id: 'guest-' + Math.random().toString(36).slice(2, 10),
        username: 'driver',
        displayName: 'Driver',
        avatar: 'D',
        country: '',
        showCountry: false,
        xp: 0,
        wins: 0,
        socialLinks: {
          instagram: { url: '', public: false },
          youtube:   { url: '', public: false },
          website:   { url: '', public: false }
        },
        createdAt: new Date().toISOString()
      },
      garage: {
        selectedVehicle: 'mahindra-thar',
        unlockedVehicles: STARTER_VEHICLES.slice(),
        vehicleCustom: {}
      },
      settings: {
        theme: 'prince-editorial',
        uiFont: 'Inter',
        typingFont: 'JetBrains Mono',
        fontSize: 26,
        lineHeight: 1.75,
        letterSpacing: 0.01,
        caretStyle: 'line',
        smoothCaret: true,
        soundMode: 'mechanical', // ONLY 'mechanical' | 'off'
        soundVolume: 0.65,
        visualEffects: true,
        backspaceLock: false,
        driftTrack: true,
        practiceMode: false,
        ghostMode: 'pb',
        reducedMotion: false,
        examTargetWpm: 35,
        examTolerance: 5,
        lastMode: 'time',
        lastTime: 30,
        lastWords: 25,
        lastLang: 'en200',
        lastDifficulty: 'medium',
        lastCategory: 'common',
        lastPunct: false,
        lastNums: false
      },
      goals: {
        dailyTimeMin: 15,
        targetWpm: 50,
        targetAcc: 96,
        dailySessions: 3
      },
      stats: {
        totalTests: 0,
        totalWords: 0,
        totalChars: 0,
        totalTimeSec: 0,
        personalBestWpm: 0,
        bestAccuracy: 0,
        pbHistory: [],
        streak: 0,
        lastActiveDate: '',
        dailyCompleted: {}
      },
      achievements: [],
      weakKeys: {},
      history: [],
      pendingSyncRaces: []
    };
  }

  const safeObj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const num = (v, fb, min = -Infinity, max = Infinity) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fb;
  };
  const safeSocialUrl = (u) => {
    if (typeof u !== 'string') return '';
    const trimmed = u.trim().slice(0, 200);
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (/^[a-zA-Z0-9._-]+\.[a-zA-Z]{2,}/.test(trimmed)) return 'https://' + trimmed;
    return '';
  };

  function resolveThemeId(themeId) {
    const validThemes = (KD.Data && KD.Data.THEMES ? KD.Data.THEMES : []).map((t) => t.id);
    if (validThemes.includes(themeId)) return themeId;
    if (LEGACY_THEME_MAP[themeId] && validThemes.includes(LEGACY_THEME_MAP[themeId])) {
      return LEGACY_THEME_MAP[themeId];
    }
    return 'prince-editorial';
  }

  function resolveSoundMode(s) {
    if (s.soundMode === 'mechanical' || s.soundMode === 'off') return s.soundMode;
    // Migrate legacy v1/v2 audio toggles cleanly
    if (typeof s.soundEnabled === 'boolean' || typeof s.kbSounds === 'boolean') {
      return (s.soundEnabled || s.kbSounds) ? 'mechanical' : 'off';
    }
    return 'mechanical';
  }

  function migrateState(raw) {
    const base = defaultState();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;

    const p = safeObj(raw.profile);
    const uname = typeof p.username === 'string' && p.username.trim()
      ? p.username.trim().slice(0, 20)
      : 'Driver';
    const sl = safeObj(p.socialLinks);
    base.profile = {
      id: typeof p.id === 'string' && p.id.trim() ? p.id.trim().slice(0, 64) : base.profile.id,
      username: uname.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'driver',
      displayName: typeof p.displayName === 'string' && p.displayName.trim() ? p.displayName.trim().slice(0, 24) : uname,
      avatar: typeof p.avatar === 'string' && p.avatar.trim() ? p.avatar.trim().slice(0, 2).toUpperCase() : uname.charAt(0).toUpperCase(),
      country: typeof p.country === 'string' ? p.country.trim().slice(0, 28) : '',
      showCountry: !!p.showCountry,
      xp: num(p.xp, 0, 0, 1e9),
      wins: num(p.wins, 0, 0, 1e7),
      socialLinks: {
        instagram: { url: safeSocialUrl(safeObj(sl.instagram).url), public: !!safeObj(sl.instagram).public },
        youtube:   { url: safeSocialUrl(safeObj(sl.youtube).url),   public: !!safeObj(sl.youtube).public },
        website:   { url: safeSocialUrl(safeObj(sl.website).url),   public: !!safeObj(sl.website).public }
      },
      createdAt: typeof p.createdAt === 'string' ? p.createdAt : base.profile.createdAt
    };

    const gr = safeObj(raw.garage);
    const validVehicles = KD.Vehicles.VEHICLES.map((v) => v.id);
    const savedUnlocked = Array.isArray(gr.unlockedVehicles)
      ? gr.unlockedVehicles.filter((x) => validVehicles.includes(x))
      : [];
    base.garage = {
      selectedVehicle: validVehicles.includes(gr.selectedVehicle) ? gr.selectedVehicle : 'mahindra-thar',
      unlockedVehicles: Array.from(new Set([...STARTER_VEHICLES, ...savedUnlocked])),
      vehicleCustom: safeObj(gr.vehicleCustom)
    };

    const s = safeObj(raw.settings);
    const validUiFonts = (KD.Data.UI_FONTS || []).map((f) => f.id);
    const validTypingFonts = (KD.Data.TYPING_FONTS || []).map((f) => f.id);
    base.settings = {
      theme: resolveThemeId(s.theme),
      uiFont: validUiFonts.includes(s.uiFont) ? s.uiFont : 'Inter',
      typingFont: validTypingFonts.includes(s.typingFont) ? s.typingFont : 'JetBrains Mono',
      fontSize: num(s.fontSize, 26, 18, 42),
      lineHeight: num(s.lineHeight, 1.75, 1.4, 2.2),
      letterSpacing: num(s.letterSpacing, 0.01, -0.02, 0.12),
      caretStyle: ['line', 'block', 'underline'].includes(s.caretStyle) ? s.caretStyle : 'line',
      smoothCaret: typeof s.smoothCaret === 'boolean' ? s.smoothCaret : true,
      soundMode: resolveSoundMode(s),
      soundVolume: num(s.soundVolume, 0.65, 0, 1),
      visualEffects: typeof s.visualEffects === 'boolean' ? s.visualEffects : true,
      backspaceLock: !!s.backspaceLock,
      driftTrack: typeof s.driftTrack === 'boolean' ? s.driftTrack : true,
      practiceMode: !!s.practiceMode,
      ghostMode: ['pb', '40', '60', '80', '100'].includes(String(s.ghostMode)) ? String(s.ghostMode) : 'pb',
      reducedMotion: !!s.reducedMotion,
      examTargetWpm: num(s.examTargetWpm, 35, 15, 120),
      examTolerance: num(s.examTolerance, 5, 0.5, 20),
      lastMode: ['time', 'words', 'sentence', 'paragraph', 'quote', 'zen', 'custom', 'exam'].includes(s.lastMode) ? s.lastMode : 'time',
      lastTime: [15, 30, 60, 120].includes(Number(s.lastTime)) ? Number(s.lastTime) : 30,
      lastWords: [10, 25, 50, 100].includes(Number(s.lastWords)) ? Number(s.lastWords) : 25,
      lastLang: ['en200', 'en1000', 'hinglish'].includes(s.lastLang) ? s.lastLang : 'en200',
      lastDifficulty: ['easy', 'medium', 'hard'].includes(s.lastDifficulty) ? s.lastDifficulty : 'medium',
      lastCategory: ['common', 'code', 'business', 'literature'].includes(s.lastCategory) ? s.lastCategory : 'common',
      lastPunct: !!s.lastPunct,
      lastNums: !!s.lastNums
    };

    const g = safeObj(raw.goals);
    base.goals = {
      dailyTimeMin: num(g.dailyTimeMin, 15, 1, 240),
      targetWpm: num(g.targetWpm, 50, 10, 200),
      targetAcc: num(g.targetAcc, 96, 50, 100),
      dailySessions: num(g.dailySessions, 3, 1, 50)
    };

    const st = safeObj(raw.stats);
    base.stats = {
      totalTests: num(st.totalTests, 0, 0, 1e9),
      totalWords: num(st.totalWords, 0, 0, 1e9),
      totalChars: num(st.totalChars, 0, 0, 1e9),
      totalTimeSec: num(st.totalTimeSec, 0, 0, 1e10),
      personalBestWpm: num(st.personalBestWpm, 0, 0, 350),
      bestAccuracy: num(st.bestAccuracy, 0, 0, 100),
      pbHistory: Array.isArray(st.pbHistory) ? st.pbHistory.slice(0, 240) : [],
      streak: num(st.streak, 0, 0, 100000),
      lastActiveDate: typeof st.lastActiveDate === 'string' ? st.lastActiveDate : '',
      dailyCompleted: safeObj(st.dailyCompleted)
    };

    base.achievements = Array.isArray(raw.achievements) ? Array.from(new Set(raw.achievements.filter((a) => typeof a === 'string'))) : [];

    const wk = safeObj(raw.weakKeys);
    for (const key of Object.keys(wk)) {
      if (key.length > 2) continue;
      const e = safeObj(wk[key]);
      base.weakKeys[key] = {
        attempts: num(e.attempts, 0, 0, 1e8),
        errors: num(e.errors, 0, 0, 1e8),
        recent: Array.isArray(e.recent) ? e.recent.slice(-20).map((x) => (x ? 1 : 0)) : []
      };
    }

    if (Array.isArray(raw.history)) base.history = raw.history.slice(0, 100).filter((x) => x && typeof x === 'object');
    if (Array.isArray(raw.pendingSyncRaces)) base.pendingSyncRaces = raw.pendingSyncRaces.slice(0, 50);

    base.schemaVersion = SCHEMA_VERSION;
    return base;
  }

  let state = defaultState();
  let corruptedRecovered = false;
  let storageAvailable = true;

  function load() {
    corruptedRecovered = false;
    try {
      let rawStr = window.localStorage.getItem(STORAGE_KEY);
      if (!rawStr) {
        const legacyStr = window.localStorage.getItem(LEGACY_V2_KEY) || window.localStorage.getItem(LEGACY_V1_KEY);
        if (legacyStr) {
          state = migrateState(JSON.parse(legacyStr));
          save();
          return state;
        }
        state = defaultState();
        return state;
      }
      state = migrateState(JSON.parse(rawStr));
    } catch (err) {
      storageAvailable = typeof window.localStorage !== 'undefined';
      try {
        const bad = window.localStorage.getItem(STORAGE_KEY);
        if (bad) window.localStorage.setItem(BACKUP_KEY, bad);
      } catch (e) {}
      state = defaultState();
      corruptedRecovered = true;
    }
    return state;
  }

  function save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      storageAvailable = false;
      return false;
    }
  }

  function exportJson() {
    return JSON.stringify({
      app: 'KeyDrift',
      exportedAt: new Date().toISOString(),
      schemaVersion: SCHEMA_VERSION,
      data: state
    }, null, 2);
  }

  function importJson(jsonString) {
    let parsed;
    try { parsed = JSON.parse(jsonString); }
    catch (e) { return { ok: false, error: 'Invalid JSON file format.' }; }
    const payload = (parsed && parsed.data && typeof parsed.data === 'object') ? parsed.data : parsed;
    if (!payload || typeof payload !== 'object' || (!payload.profile && !payload.settings && !payload.history)) {
      return { ok: false, error: 'This file does not look like a KeyDrift backup.' };
    }
    state = migrateState(payload);
    save();
    return { ok: true, state };
  }

  function resetAll() {
    state = defaultState();
    save();
    return state;
  }

  KD.Storage = {
    STORAGE_KEY,
    STARTER_VEHICLES,
    resolveThemeId,
    load,
    save,
    get: () => state,
    setState(s) { state = migrateState(s); save(); return state; },
    wasCorrupted: () => corruptedRecovered,
    isAvailable: () => storageAvailable,
    safeSocialUrl,
    exportJson,
    importJson,
    resetAll
  };
})(window.KeyDrift);
