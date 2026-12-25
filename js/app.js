/* ══════════════════════════════════════════════════════════════
   KeyDrift v2.0.0 — js/app.js
   Complete application controller: real Supabase auth & cloud
   sync, Vehicle Garage + 3D showroom + live track car, Global
   Leaderboard, live hover/tap Theme Preview, Focus Mode, PWA
   install prompt, Indian Exam Mode, Weak Keys & Analytics.
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const KD = window.KeyDrift;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  let state = null;
  let activeView = 'type';
  let activeMode = 'time';
  let activeTime = 30;
  let activeWords = 25;
  let activeLang = 'en200';
  let activeCategory = 'common';
  let activeDifficulty = 'medium';
  let activePunct = false;
  let activeNums = false;
  let activeContext = null;
  let lastResult = null;
  let toastTimer = null;
  let modalConfirmFn = null;
  let waitingWorker = null;
  let deferredInstallPrompt = null;
  let cloudSaveTimer = null;

  // Garage state
  let garageCat = 'all';
  let garageFocusId = 'apex-hatch';
  let showroom = null;

  /* ── Helpers ── */
  function showToast(msg, ms = 2700) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, ms);
  }
  function openConfirm(title, desc, label, onConfirm) {
    $('#modal-title').textContent = title;
    $('#modal-desc').textContent = desc;
    $('#btn-modal-confirm').textContent = label || 'Confirm';
    modalConfirmFn = onConfirm;
    $('#modal-confirm').hidden = false;
    $('#btn-modal-confirm').focus();
  }
  function closeConfirm() { $('#modal-confirm').hidden = true; modalConfirmFn = null; }
  function fmtDuration(sec) {
    const s = Math.max(0, Math.round(sec || 0));
    return s < 60 ? `${s}s` : (s % 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${Math.floor(s / 60)}m`);
  }
  function fmtTimeClock(sec) {
    const s = Math.max(0, Math.ceil(sec || 0));
    return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s);
  }

  /* ── Focus Mode (Auto-dims chrome while typing) ── */
  function setFocusMode(on) {
    document.body.classList.toggle('is-typing-focus', !!on);
  }

  /* ── Debounced Cloud Sync ── */
  function scheduleCloudSave() {
    KD.Storage.save();
    if (!KD.Cloud.isConfigured() || !KD.Cloud.isAuthenticated()) return;
    clearTimeout(cloudSaveTimer);
    cloudSaveTimer = setTimeout(() => {
      KD.Cloud.saveProfileToCloud(state).catch(() => {});
    }, 800);
  }

  async function flushPendingRaces() {
    if (!KD.Cloud.isConfigured() || !KD.Cloud.isAuthenticated()) return;
    const queue = state.pendingSyncRaces || [];
    if (!queue.length) return;
    const remaining = [];
    for (const r of queue) {
      try { await KD.Cloud.recordRace(r); }
      catch (e) { remaining.push(r); }
    }
    state.pendingSyncRaces = remaining;
    KD.Storage.save();
  }

  async function syncFromCloud() {
    if (!KD.Cloud.isConfigured() || !KD.Cloud.isAuthenticated()) {
      updateAuthUI();
      return false;
    }
    try {
      await flushPendingRaces();
      const remote = await KD.Cloud.fetchOwnProfile();
      if (remote) {
        state.profile.id = remote.id;
        state.profile.username = remote.username || state.profile.username;
        state.profile.displayName = remote.display_name || state.profile.displayName;
        state.profile.avatar = remote.avatar || state.profile.avatar;
        state.profile.country = remote.country || '';
        state.profile.showCountry = !!remote.show_country;
        state.profile.xp = Math.max(state.profile.xp, Number(remote.xp) || 0);
        if (remote.social_links) state.profile.socialLinks = Object.assign(state.profile.socialLinks, remote.social_links);
        if (remote.selected_vehicle) state.garage.selectedVehicle = remote.selected_vehicle;
        if (remote.vehicle_custom) state.garage.vehicleCustom = Object.assign({}, state.garage.vehicleCustom, remote.vehicle_custom);
        if (Array.isArray(remote.unlocked_vehicles)) {
          state.garage.unlockedVehicles = Array.from(new Set([...state.garage.unlockedVehicles, ...remote.unlocked_vehicles]));
        }
        if (remote.theme) state.settings.theme = remote.theme;
        if (remote.settings && typeof remote.settings === 'object') state.settings = Object.assign({}, state.settings, remote.settings);
        if (remote.goals && typeof remote.goals === 'object') state.goals = Object.assign({}, state.goals, remote.goals);
        if (Array.isArray(remote.achievements)) state.achievements = Array.from(new Set([...state.achievements, ...remote.achievements]));
        state.stats.personalBestWpm = Math.max(state.stats.personalBestWpm, Number(remote.best_wpm) || 0);
        state.stats.bestAccuracy = Math.max(state.stats.bestAccuracy || 0, Number(remote.best_accuracy) || 0);
        state.stats.totalTests = Math.max(state.stats.totalTests, Number(remote.total_races) || 0);
        state.stats.totalWords = Math.max(state.stats.totalWords, Number(remote.total_words) || 0);
        state.stats.totalTimeSec = Math.max(state.stats.totalTimeSec, Number(remote.total_time_sec) || 0);
        state.stats.streak = Math.max(state.stats.streak, Number(remote.streak) || 0);
        KD.Storage.save();
        applyStateToUI();
      }
      updateAuthUI();
      return true;
    } catch (e) {
      updateAuthUI();
      return false;
    }
  }

  /* ── Navigation ── */
  function switchView(view) {
    activeView = view;
    setFocusMode(false);
    $$('.view').forEach((v) => {
      const m = v.id === `view-${view}`;
      v.hidden = !m;
      v.classList.toggle('active', m);
    });
    $$('.nav-link').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
    closeThemePopover();

    if (view === 'garage') {
      garageFocusId = state.garage.selectedVehicle;
      renderGarageView();
      if (showroom) showroom.start();
    } else if (showroom) showroom.stop();

    if (view === 'leaderboard') { KD.Leaderboard.refresh(); KD.Leaderboard.startPolling(); }
    else KD.Leaderboard.stopPolling();

    if (view === 'practice') renderPracticeView();
    if (view === 'stats') renderStatsView();
    if (view === 'settings') renderSettingsView();
    if (view === 'type' && $('#result-panel').hidden) setTimeout(() => KD.TypingEngine.focusInput(), 40);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ── Auth UI & Modal ── */
  function updateAuthUI() {
    const signed = KD.Cloud.isAuthenticated();
    const configured = KD.Cloud.isConfigured();
    const lvl = KD.Stats.levelFromXp(state.profile.xp);

    $('#header-username').textContent = signed ? (state.profile.displayName || state.profile.username) : (state.profile.displayName !== 'Driver' ? state.profile.displayName : 'Sign In');
    $('#header-level').textContent = `Lv ${lvl.level}`;
    $('#header-sync-dot').classList.toggle('online', signed);

    const badge = $('#settings-cloud-badge');
    const desc = $('#settings-cloud-desc');
    const authBtn = $('#btn-settings-auth');
    if (signed) {
      const user = KD.Cloud.getUser();
      badge.textContent = 'CLOUD SYNCED';
      desc.textContent = `Connected as ${user ? user.email : state.profile.username}. Vehicle, theme, preferences, and real races sync across devices automatically.`;
      authBtn.textContent = 'Manage Account';
    } else if (configured) {
      badge.textContent = 'GUEST (LOCAL)';
      desc.textContent = 'Supabase is configured. Sign in or create an account to save everything to the cloud and appear on the global leaderboard.';
      authBtn.textContent = 'Sign In / Register';
    } else {
      badge.textContent = 'LOCAL CACHE';
      desc.textContent = 'Supabase credentials are not configured yet. Add your public URL and anon key to config/supabase-config.js (see DATABASE-SETUP.md) for real auth, cross-device sync, and global rankings.';
      authBtn.textContent = 'Setup / Sign In';
    }
  }

  function openAuthModal(tab = 'login') {
    const configured = KD.Cloud.isConfigured();
    const signed = KD.Cloud.isAuthenticated();
    $('#auth-not-configured').hidden = configured;
    $('#auth-signed-in').hidden = !signed;
    $('#auth-forms').hidden = signed;
    $('#auth-error').hidden = true;
    $('#auth-success').hidden = true;
    if (signed) {
      const u = KD.Cloud.getUser();
      $('#auth-user-email').textContent = (u && u.email) || state.profile.username;
    } else {
      switchAuthTab(tab);
    }
    $('#modal-auth').hidden = false;
  }

  function switchAuthTab(tab) {
    $$('[data-auth-tab]').forEach((b) => b.classList.toggle('active', b.dataset.authTab === tab));
    $('#form-login').hidden = tab !== 'login';
    $('#form-signup').hidden = tab !== 'signup';
    $('#form-reset').hidden = tab !== 'reset';
    $('#auth-error').hidden = true;
    $('#auth-success').hidden = true;
  }

  function showAuthMsg(kind, text) {
    const err = $('#auth-error'), ok = $('#auth-success');
    if (kind === 'err') { err.textContent = text; err.hidden = false; ok.hidden = true; }
    else { ok.textContent = text; ok.hidden = false; err.hidden = true; }
  }

  /* ── Live Theme Preview System ── */
  function showPreviewBar(themeObj) {
    $('#preview-theme-name').textContent = themeObj.name;
    $('#theme-preview-bar').hidden = false;
  }
  function hidePreviewBar() {
    $('#theme-preview-bar').hidden = true;
  }
  function commitTheme(themeId) {
    const chosen = KD.Settings.applyTheme(themeId);
    state.settings.theme = chosen.id;
    KD.Settings.clearPreview(chosen.id);
    hidePreviewBar();
    scheduleCloudSave();
    renderThemeControls();
    if (!$('#result-panel').hidden && lastResult) KD.Stats.drawResultChart($('#result-chart'), lastResult.timeline);
    showToast(`Theme applied: ${chosen.name}`);
  }
  function cancelThemePreview() {
    KD.Settings.clearPreview(state.settings.theme);
    hidePreviewBar();
    renderThemeControls();
    if (!$('#result-panel').hidden && lastResult) KD.Stats.drawResultChart($('#result-chart'), lastResult.timeline);
  }
  function isCoarsePointer() {
    return window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  }

  function renderThemeControls() {
    const pop = $('#theme-popover');
    const grid = $('#settings-theme-grid');
    if (pop) {
      pop.innerHTML = '';
      KD.Data.THEMES.forEach((t) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'theme-opt' + (state.settings.theme === t.id ? ' active' : '');
        const sw = document.createElement('span'); sw.className = 'theme-swatch-mini';
        t.swatches.forEach((c) => { const i = document.createElement('i'); i.style.background = c; sw.appendChild(i); });
        const cp = document.createElement('span'); cp.className = 'theme-opt-copy';
        const nm = document.createElement('span'); nm.textContent = t.name;
        const ds = document.createElement('small'); ds.textContent = t.desc;
        cp.appendChild(nm); cp.appendChild(ds);
        b.appendChild(sw); b.appendChild(cp);

        // Live preview on hover (desktop) & focus!
        b.addEventListener('pointerenter', () => {
          if (!isCoarsePointer()) KD.Settings.previewTheme(t.id);
        });
        b.addEventListener('focus', () => KD.Settings.previewTheme(t.id));
        b.addEventListener('click', () => {
          if (isCoarsePointer() && KD.Settings.getPreviewId() !== t.id && state.settings.theme !== t.id) {
            const p = KD.Settings.previewTheme(t.id);
            showPreviewBar(p);
          } else {
            commitTheme(t.id);
            closeThemePopover();
          }
        });
        pop.appendChild(b);
      });
      pop.onpointerleave = () => {
        if (!isCoarsePointer() && $('#theme-preview-bar').hidden) KD.Settings.clearPreview(state.settings.theme);
      };
    }

    if (grid) {
      grid.innerHTML = '';
      KD.Data.THEMES.forEach((t) => {
        const b = document.createElement('button');
        b.type = 'button';
        const isPrev = KD.Settings.getPreviewId() === t.id;
        b.className = 'theme-card-btn' + (state.settings.theme === t.id ? ' active' : '') + (isPrev ? ' previewing' : '');
        const sw = document.createElement('span'); sw.className = 'theme-swatch-mini';
        t.swatches.forEach((c) => { const i = document.createElement('i'); i.style.background = c; sw.appendChild(i); });
        const cp = document.createElement('span'); cp.className = 'theme-card-copy';
        const nm = document.createElement('strong'); nm.textContent = t.name + (state.settings.theme === t.id ? ' ✓' : '');
        const ds = document.createElement('small'); ds.textContent = t.desc;
        cp.appendChild(nm); cp.appendChild(ds);
        b.appendChild(sw); b.appendChild(cp);

        b.addEventListener('pointerenter', () => {
          if (!isCoarsePointer()) {
            const p = KD.Settings.previewTheme(t.id);
            showPreviewBar(p);
          }
        });
        b.addEventListener('focus', () => {
          const p = KD.Settings.previewTheme(t.id);
          showPreviewBar(p);
        });
        b.addEventListener('click', () => {
          if (isCoarsePointer() && KD.Settings.getPreviewId() !== t.id && state.settings.theme !== t.id) {
            const p = KD.Settings.previewTheme(t.id);
            showPreviewBar(p);
            renderThemeControls();
          } else {
            commitTheme(t.id);
          }
        });
        grid.appendChild(b);
      });
      grid.onpointerleave = () => {
        if (!isCoarsePointer() && KD.Settings.isPreviewing()) {
          // Keep preview bar only if user clicked; on plain hover-away revert seamlessly
          cancelThemePreview();
        }
      };
    }
  }

  function closeThemePopover() {
    $('#theme-popover').hidden = true;
    $('#btn-theme-menu').setAttribute('aria-expanded', 'false');
    if (!isCoarsePointer() && $('#theme-preview-bar').hidden) KD.Settings.clearPreview(state.settings.theme);
  }

  /* ── Garage & Live Customized Vehicle ── */
  function syncUnlockedVehicles() {
    const unlocked = KD.Vehicles.computeUnlocked({
      bestWpm: state.stats.personalBestWpm,
      totalRaces: state.stats.totalTests
    });
    const prevCount = state.garage.unlockedVehicles.length;
    state.garage.unlockedVehicles = Array.from(new Set([...state.garage.unlockedVehicles, ...unlocked]));
    return state.garage.unlockedVehicles.length > prevCount;
  }

  function applyCurrentVehicleToTrack() {
    const vid = state.garage.selectedVehicle;
    const liv = KD.Vehicles.getLivery(vid, state.garage.vehicleCustom);
    KD.RaceEngine.setPlayerVehicle(vid, liv);
  }

  function renderGarageView() {
    syncUnlockedVehicles();
    const v = KD.Vehicles.vehicleById(garageFocusId);
    const unlocked = state.garage.unlockedVehicles.includes(v.id);
    const equipped = state.garage.selectedVehicle === v.id;
    const livery = KD.Vehicles.getLivery(v.id, state.garage.vehicleCustom);

    $$('#garage-cat-filter [data-vcat]').forEach((b) => b.classList.toggle('active', b.dataset.vcat === garageCat));

    $('#garage-sel-cat').textContent = v.category.toUpperCase();
    $('#garage-car-name').textContent = v.name;
    $('#garage-car-desc').textContent = v.desc;
    $('#garage-sel-status').textContent = equipped ? 'EQUIPPED' : unlocked ? 'UNLOCKED' : `LOCKED · ${v.unlockLabel}`;

    $('#gs-aero').style.width = `${v.stats.aero}%`; $('#gs-aero-v').textContent = String(v.stats.aero);
    $('#gs-bal').style.width = `${v.stats.balance}%`; $('#gs-bal-v').textContent = String(v.stats.balance);
    $('#gs-drift').style.width = `${v.stats.drift}%`; $('#gs-drift-v').textContent = String(v.stats.drift);

    $('#garage-svg-preview').innerHTML = KD.Vehicles.renderVehicleSvg(v.id, livery, { width: 92, height: 28 });
    if (showroom) showroom.setVehicle(v.id, livery);

    const equipBtn = $('#btn-garage-equip');
    equipBtn.disabled = !unlocked || equipped;
    equipBtn.textContent = equipped ? 'Equipped on Track' : unlocked ? 'Equip Vehicle' : `Locked (${v.unlockLabel})`;
    $('#btn-garage-race').disabled = !unlocked;
    const hint = $('#garage-unlock-hint');
    hint.hidden = unlocked;
    hint.textContent = `Unlock condition: ${v.unlockLabel}. Complete real typing races to unlock.`;

    const ensureCustom = () => {
      if (!state.garage.vehicleCustom[v.id]) state.garage.vehicleCustom[v.id] = KD.Vehicles.getLivery(v.id);
      return state.garage.vehicleCustom[v.id];
    };

    const paintRow = $('#cust-paints'); paintRow.innerHTML = '';
    KD.Vehicles.PAINT_SWATCHES.forEach((sw) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch-btn' + (livery.paint === sw.hex ? ' active' : '');
      b.style.background = sw.hex;
      b.title = sw.name;
      b.setAttribute('aria-label', sw.name);
      b.addEventListener('click', () => {
        ensureCustom().paint = sw.hex;
        if (equipped) applyCurrentVehicleToTrack();
        scheduleCloudSave();
        renderGarageView();
      });
      paintRow.appendChild(b);
    });

    const accRow = $('#cust-accents'); accRow.innerHTML = '';
    KD.Vehicles.ACCENT_SWATCHES.forEach((sw) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch-btn' + (livery.accent === sw.hex ? ' active' : '');
      b.style.background = sw.hex;
      b.title = sw.name;
      b.setAttribute('aria-label', sw.name);
      b.addEventListener('click', () => {
        ensureCustom().accent = sw.hex;
        if (equipped) applyCurrentVehicleToTrack();
        scheduleCloudSave();
        renderGarageView();
      });
      accRow.appendChild(b);
    });

    const rimRow = $('#cust-rims'); rimRow.innerHTML = '';
    KD.Vehicles.RIMS.forEach((rm) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'seg-btn' + (livery.rim === rm.id ? ' active' : '');
      b.textContent = rm.name;
      b.addEventListener('click', () => {
        ensureCustom().rim = rm.id;
        if (equipped) applyCurrentVehicleToTrack();
        scheduleCloudSave();
        renderGarageView();
      });
      rimRow.appendChild(b);
    });

    const spRow = $('#cust-spoilers'); spRow.innerHTML = '';
    KD.Vehicles.SPOILERS.forEach((sp) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'seg-btn' + (livery.spoiler === sp.id ? ' active' : '');
      b.textContent = sp.name;
      b.addEventListener('click', () => {
        ensureCustom().spoiler = sp.id;
        if (equipped) applyCurrentVehicleToTrack();
        scheduleCloudSave();
        renderGarageView();
      });
      spRow.appendChild(b);
    });

    const grid = $('#garage-grid'); grid.innerHTML = '';
    KD.Vehicles.VEHICLES
      .filter((item) => garageCat === 'all' || item.category === garageCat)
      .forEach((item) => {
        const isUnl = state.garage.unlockedVehicles.includes(item.id);
        const isEq = state.garage.selectedVehicle === item.id;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'v-card' + (item.id === garageFocusId ? ' selected' : '') + (isUnl ? '' : ' locked');
        card.innerHTML = `
          <div class="v-card-top">
            <span class="v-card-title">${item.name}</span>
            <span class="v-card-cat">${item.category}</span>
          </div>
          <div class="v-card-svg">${KD.Vehicles.renderVehicleSvg(item.id, KD.Vehicles.getLivery(item.id, state.garage.vehicleCustom), { width: 88, height: 26 })}</div>
          <div class="v-card-foot">
            <span>${isEq ? 'EQUIPPED' : isUnl ? 'Unlocked' : 'Locked'}</span>
            <span>${isUnl ? `Drift ${item.stats.drift}` : item.unlockLabel}</span>
          </div>`;
        card.addEventListener('click', () => {
          garageFocusId = item.id;
          renderGarageView();
        });
        grid.appendChild(card);
      });
  }

  /* ── Toolbar & Typing Session ── */
  function populateExamSelects() {
    [$('#exam-passage-select'), $('#hub-exam-passage')].filter(Boolean).forEach((sel) => {
      sel.innerHTML = '';
      KD.Data.EXAM_PASSAGES.forEach((p) => {
        const o = document.createElement('option');
        o.value = p.id; o.textContent = p.title;
        sel.appendChild(o);
      });
    });
  }

  function renderSubOptions() {
    const grp = $('#sub-option-group'); grp.innerHTML = '';
    const hideLang = ['quote', 'custom', 'exam', 'sentence', 'paragraph'].includes(activeMode);
    $('#lang-group').hidden = hideLang;
    $('#lang-sep').hidden = hideLang;
    $('#adv-group').hidden = hideLang;
    $('#adv-sep').hidden = hideLang;

    if (activeMode === 'time') {
      [15, 30, 60, 120].forEach((sec) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'seg-btn' + (activeTime === sec ? ' active' : '');
        b.textContent = `${sec}s`;
        b.addEventListener('click', () => { activeTime = sec; state.settings.lastTime = sec; activeContext = null; scheduleCloudSave(); startSession(); });
        grp.appendChild(b);
      });
    } else if (activeMode === 'words') {
      [10, 25, 50, 100].forEach((cnt) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'seg-btn' + (activeWords === cnt ? ' active' : '');
        b.textContent = String(cnt);
        b.addEventListener('click', () => { activeWords = cnt; state.settings.lastWords = cnt; activeContext = null; scheduleCloudSave(); startSession(); });
        grp.appendChild(b);
      });
    } else if (activeMode === 'exam') {
      [60, 180, 300, 600, 900].forEach((sec) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'seg-btn' + (activeTime === sec ? ' active' : '');
        b.textContent = `${sec / 60}m`;
        b.addEventListener('click', () => { activeTime = sec; startSession(); });
        grp.appendChild(b);
      });
    } else {
      const sp = document.createElement('span');
      sp.className = 'muted-sm'; sp.style.padding = '0 7px';
      sp.textContent = activeMode.charAt(0).toUpperCase() + activeMode.slice(1);
      grp.appendChild(sp);
    }
  }

  function renderToolbar() {
    $$('[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === activeMode));
    $$('[data-lang]').forEach((b) => b.classList.toggle('active', b.dataset.lang === activeLang));
    $('#select-category').value = activeCategory;
    $('#select-difficulty').value = activeDifficulty;
    $('#btn-mod-punct').classList.toggle('active', activePunct);
    $('#btn-mod-punct').setAttribute('aria-pressed', String(activePunct));
    $('#btn-mod-nums').classList.toggle('active', activeNums);
    $('#btn-mod-nums').setAttribute('aria-pressed', String(activeNums));
    $('#btn-toggle-practice').classList.toggle('active', !!state.settings.practiceMode);
    $('#btn-toggle-practice').setAttribute('aria-pressed', String(!!state.settings.practiceMode));
    $('#practice-pill-hint').hidden = !state.settings.practiceMode;

    $('#custom-text-panel').hidden = activeMode !== 'custom' || !!activeContext;
    $('#exam-strip').hidden = activeMode !== 'exam';
    $('#btn-zen-finish').hidden = activeMode !== 'zen' && !state.settings.practiceMode;
    $('#btn-exam-submit').hidden = activeMode !== 'exam';

    const cb = $('#context-bar');
    if (activeContext) {
      cb.hidden = false;
      $('#context-badge').textContent = activeContext.badge;
      $('#context-title').textContent = activeContext.title;
      $('#context-meta').textContent = activeContext.meta || '';
    } else cb.hidden = true;

    renderSubOptions();
    updateDailyStrip();
  }

  function buildEngineConfig() {
    const base = {
      mode: activeMode, durationSec: activeTime, wordCount: activeWords,
      lang: activeLang, category: activeCategory, difficulty: activeDifficulty,
      punct: activePunct, nums: activeNums,
      backspaceLock: !!state.settings.backspaceLock,
      practiceMode: !!state.settings.practiceMode,
      customText: $('#custom-text-input').value,
      fixedText: '', fixedWords: null, exam: null, isDaily: false, dailyDateKey: '', label: ''
    };
    if (activeMode === 'exam') {
      const passage = KD.Data.EXAM_PASSAGES.find((p) => p.id === $('#exam-passage-select').value) || KD.Data.EXAM_PASSAGES[0];
      base.backspaceLock = !!$('#exam-backspace-lock').checked;
      base.exam = {
        passage,
        targetWpm: Math.max(15, Math.min(120, Number($('#exam-target-wpm').value) || state.settings.examTargetWpm || 35)),
        tolerancePct: Math.max(0.5, Math.min(20, Number($('#exam-tolerance').value) || state.settings.examTolerance || 5))
      };
      base.label = passage.title;
      if (![60, 180, 300, 600, 900].includes(base.durationSec)) base.durationSec = 300;
    }
    if (activeContext) {
      if (activeContext.fixedText) base.fixedText = activeContext.fixedText;
      if (activeContext.fixedWords) base.fixedWords = activeContext.fixedWords;
      if (activeContext.isDaily) { base.isDaily = true; base.dailyDateKey = activeContext.dailyDateKey; }
      if (activeContext.label) base.label = activeContext.label;
    }
    return base;
  }

  function startSession(reuseLast = false) {
    setFocusMode(false);
    $('#result-panel').hidden = true;
    $('#live-panel').hidden = false;
    renderToolbar();
    applyCurrentVehicleToTrack();
    KD.RaceEngine.setVisualEffects(state.settings.visualEffects);
    KD.RaceEngine.setGhost(state.settings.ghostMode, state.stats.personalBestWpm);
    KD.RaceEngine.reset(state.stats.personalBestWpm);
    KD.TypingEngine.load(buildEngineConfig(), reuseLast);
    KD.TypingEngine.focusInput();
  }

  function updateLiveMetrics(snap) {
    const lbl = $('#metric-timer-label'), timer = $('#live-timer');
    if (state.settings.practiceMode || snap.mode === 'zen') { lbl.textContent = 'Elapsed'; timer.textContent = fmtDuration(snap.elapsedSec); }
    else if (snap.mode === 'time' || snap.mode === 'exam') { lbl.textContent = 'Time Left'; timer.textContent = fmtTimeClock(Math.max(0, snap.durationSec - snap.elapsedSec)); }
    else { lbl.textContent = 'Progress'; timer.textContent = `${Math.min(snap.curWordIdx, snap.totalWords)}/${snap.totalWords}`; }
    $('#live-wpm').textContent = String(snap.netWpm);
    $('#live-raw').textContent = String(snap.rawWpm);
    $('#live-acc').textContent = `${snap.accuracy.toFixed(snap.accuracy % 1 === 0 ? 0 : 1)}%`;
    $('#live-errors').textContent = String(snap.errors);
    $('#live-chars').textContent = String(snap.totalTyped);
    KD.RaceEngine.update({ active: snap.started && !snap.finished, finished: snap.finished, mode: snap.mode, netWpm: snap.netWpm, progressPct: snap.progressPct, elapsedSec: snap.elapsedSec, durationSec: snap.durationSec, totalChars: snap.totalChars });
  }

  async function handleComplete(res) {
    setFocusMode(false);
    lastResult = res;

    for (const [ch, val] of Object.entries(res.sessionWeak || {})) {
      if (!state.weakKeys[ch]) state.weakKeys[ch] = { attempts: 0, errors: 0, recent: [] };
      state.weakKeys[ch].attempts += val.attempts || 0;
      state.weakKeys[ch].errors += val.errors || 0;
      state.weakKeys[ch].recent.push(val.errors > 0 ? 1 : 0);
      if (state.weakKeys[ch].recent.length > 20) state.weakKeys[ch].recent.shift();
    }

    const earnedXp = KD.Stats.computeXp(res);
    state.profile.xp += earnedXp;

    let unlockedNow = false;
    let syncedCloud = false;
    if (res.totalTyped >= 5 && res.elapsedSec >= 1) {
      const today = KD.Data.getTodayKey();
      state.stats.totalTests += 1;
      state.stats.totalWords += Math.round(res.correct / 5);
      state.stats.totalChars += res.totalTyped;
      state.stats.totalTimeSec += Math.round(res.elapsedSec);
      KD.Stats.updateStreak(state.stats, today);
      if (res.netWpm > state.stats.personalBestWpm && res.accuracy >= 80) {
        state.stats.personalBestWpm = res.netWpm;
        state.stats.pbHistory = res.timeline.slice(0, 240);
      }
      state.stats.bestAccuracy = Math.max(state.stats.bestAccuracy || 0, res.accuracy);

      if (res.isDaily && res.dailyDateKey) {
        const prev = state.stats.dailyCompleted[res.dailyDateKey];
        const sc = Math.round(res.netWpm * (res.accuracy / 100));
        if (!prev || sc > prev.score) state.stats.dailyCompleted[res.dailyDateKey] = { bestWpm: res.netWpm, accuracy: res.accuracy, score: sc, completedAt: new Date().toISOString() };
      }

      unlockedNow = syncUnlockedVehicles();
      const newAchs = KD.Stats.evaluateAchievements(state, res);
      if (unlockedNow || newAchs.length) {
        KD.Sound.playUnlock();
        showToast(unlockedNow ? 'New vehicle unlocked in Garage!' : `Badge unlocked: ${KD.Data.ACHIEVEMENTS.find((a) => a.id === newAchs[0]).name}`);
      }

      const raceRecord = {
        id: Date.now().toString(36),
        mode: res.mode, label: res.label || res.mode,
        difficulty: res.difficulty, category: res.category, lang: res.lang,
        punct: !!res.punct, nums: !!res.nums,
        netWpm: res.netWpm, rawWpm: res.rawWpm, accuracy: res.accuracy, consistency: res.consistency,
        errors: res.errors, correct: res.correct, totalTyped: res.totalTyped,
        elapsedSec: Math.round(res.elapsedSec),
        vehicleId: state.garage.selectedVehicle,
        examPassed: res.exam ? res.exam.passed : null,
        isDaily: !!res.isDaily, dateKey: today, createdAt: new Date().toISOString()
      };
      state.history.unshift(raceRecord);
      if (state.history.length > 100) state.history.length = 100;

      if (KD.Cloud.isConfigured() && KD.Cloud.isAuthenticated()) {
        try {
          await KD.Cloud.recordRace(raceRecord);
          await KD.Cloud.saveProfileToCloud(state);
          syncedCloud = true;
        } catch (e) {
          state.pendingSyncRaces.push(raceRecord);
        }
      }
    }

    KD.Storage.save();
    updateAuthUI();
    updateDailyStrip();
    showResultPanel(res, earnedXp, syncedCloud, unlockedNow);
  }

  function showResultPanel(res, earnedXp, syncedCloud, unlockedNow) {
    $('#live-panel').hidden = true;
    $('#result-panel').hidden = false;
    $('#res-mode-badge').textContent = res.exam ? 'EXAM SIMULATION' : res.isDaily ? 'DAILY CHALLENGE' : (res.label || res.mode).toUpperCase();
    $('#res-title').textContent = res.exam ? (res.exam.passed ? 'Exam Practice Passed' : 'Exam Practice Needs Work') : 'Race Complete';
    $('#res-subtitle').textContent = `${res.difficulty} · ${res.category} · ${res.lang === 'hinglish' ? 'Hinglish' : res.lang.toUpperCase()}`;
    $('#res-xp').textContent = `+${earnedXp} XP`;
    $('#res-sync-note').textContent = syncedCloud ? 'Saved to Cloud & Leaderboard' : (KD.Cloud.isAuthenticated() ? 'Queued for sync' : 'Saved locally');

    const eb = $('#res-exam-box');
    if (res.exam) {
      eb.hidden = false;
      const vb = $('#exam-verdict-badge');
      vb.textContent = res.exam.passed ? 'PASS' : 'FAIL';
      vb.className = 'verdict-badge ' + (res.exam.passed ? 'pass' : 'fail');
      $('#exam-verdict-reason').textContent = res.exam.reason;
      $('#exam-verdict-formula').textContent = res.exam.formula;
    } else eb.hidden = true;

    $('#res-wpm').textContent = String(res.netWpm);
    $('#res-acc').textContent = `${res.accuracy.toFixed(1)}%`;
    $('#res-raw').textContent = String(res.rawWpm);
    $('#res-cons').textContent = `${res.consistency}%`;
    $('#res-total-chars').textContent = String(res.totalTyped);
    $('#res-correct').textContent = String(res.correct);
    $('#res-incorrect').textContent = String(res.incorrect);
    $('#res-extra').textContent = String(res.extra);
    $('#res-missed').textContent = String(res.missed);
    $('#res-time').textContent = fmtDuration(res.elapsedSec);

    const veh = KD.Vehicles.vehicleById(state.garage.selectedVehicle);
    $('#res-vehicle-svg').innerHTML = KD.Vehicles.renderVehicleSvg(veh.id, KD.Vehicles.getLivery(veh.id, state.garage.vehicleCustom), { width: 82, height: 25 });
    $('#res-vehicle-name').textContent = veh.name;
    $('#res-unlock-note').textContent = unlockedNow ? 'New vehicle unlocked! Check your Garage.' : `${veh.category.toUpperCase()} · Active on Drift Track`;

    const wkWrap = $('#res-weak-keys'); wkWrap.innerHTML = '';
    if (!res.topWeakKeys || !res.topWeakKeys.length) {
      const p = document.createElement('p'); p.className = 'muted-sm';
      p.textContent = res.totalTyped < 10 ? 'Complete a longer race for weak-key insights.' : 'Clean run — no repeated weak keys recorded.';
      wkWrap.appendChild(p);
    } else {
      res.topWeakKeys.forEach((wk) => {
        const chip = document.createElement('div'); chip.className = 'weak-chip';
        const kb = document.createElement('span'); kb.className = 'keycap-badge'; kb.textContent = wk.key.toUpperCase();
        const tx = document.createElement('span'); tx.textContent = `${wk.errors} mistake${wk.errors === 1 ? '' : 's'}`;
        chip.appendChild(kb); chip.appendChild(tx); wkWrap.appendChild(chip);
      });
    }
    requestAnimationFrame(() => KD.Stats.drawResultChart($('#result-chart'), res.timeline));
  }

  /* ── Practice / Daily / Weak Keys ── */
  function startWeakKeysDrill() {
    const src = (lastResult && lastResult.topWeakKeys && lastResult.topWeakKeys.length) ? lastResult.topWeakKeys : KD.Stats.getTopWeakKeys(state.weakKeys, 4);
    if (!src.length) { showToast('Complete a race first so KeyDrift can identify weak keys.'); return; }
    const dw = KD.Data.generateWeakKeyWords(src, 30);
    if (!dw) { showToast('Could not build a drill from those keys yet.'); return; }
    activeMode = 'words'; activeWords = 30; activePunct = false; activeNums = false;
    activeContext = { badge: 'WEAK KEYS', title: `Targeting: ${src.map((k) => k.key.toUpperCase()).join(', ')}`, meta: '30 tailored words', label: 'Weak Keys Drill', fixedWords: dw };
    switchView('type'); startSession();
  }
  function startPracticePack(id) {
    if (id === 'weak-keys') { startWeakKeysDrill(); return; }
    const p = KD.Data.PRACTICE_PACKS.find((x) => x.id === id);
    if (!p) return;
    activeMode = p.config.mode;
    if (p.config.count) activeWords = p.config.count;
    if (p.config.time) activeTime = p.config.time;
    activeLang = p.config.lang; activeDifficulty = p.config.difficulty || 'medium'; activeCategory = p.config.category || 'common';
    activePunct = !!p.config.punct; activeNums = !!p.config.nums;
    activeContext = { badge: 'PRACTICE', title: p.title, meta: p.meta, label: p.title, fixedWords: p.words ? KD.Data.generateWords(activeLang, p.config.count || 30, { customPool: p.words }) : null };
    switchView('type'); startSession();
  }
  function startDailyChallenge() {
    const daily = KD.Data.getDailyChallenge();
    activeMode = 'words'; activePunct = true; activeNums = false;
    activeContext = { badge: 'DAILY', title: `Daily Challenge (${daily.dateKey})`, meta: 'Seeded daily passage', label: `Daily ${daily.dateKey}`, fixedText: daily.text, isDaily: true, dailyDateKey: daily.dateKey };
    switchView('type'); startSession();
  }
  function updateDailyStrip() {
    const k = KD.Data.getTodayKey(), r = state.stats.dailyCompleted[k];
    $('#daily-strip-text').textContent = r ? `Today completed — Best ${r.bestWpm} WPM (${r.accuracy}%)` : `Today's challenge (${k}) is ready`;
    $('#daily-strip-meta').textContent = `Streak: ${state.stats.streak || 0}d`;
    $('#btn-start-daily-inline').textContent = r ? 'Retry' : 'Start';
  }

  function renderPracticeView() {
    const recWrap = $('#rec-list'); recWrap.innerHTML = '';
    KD.Stats.getRecommendations(state).forEach((rec) => {
      const card = document.createElement('div'); card.className = 'rec-card';
      const top = document.createElement('div');
      const h = document.createElement('strong'); h.textContent = rec.title;
      const p = document.createElement('p'); p.textContent = rec.desc;
      top.appendChild(h); top.appendChild(p);
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn btn-sm btn-secondary'; btn.textContent = rec.actionLabel;
      btn.addEventListener('click', () => startPracticePack(rec.packId));
      card.appendChild(top); card.appendChild(btn); recWrap.appendChild(card);
    });
    const packWrap = $('#practice-packs'); packWrap.innerHTML = '';
    KD.Data.PRACTICE_PACKS.forEach((pk) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pack-card';
      const t = document.createElement('strong'); t.textContent = pk.title;
      const d = document.createElement('span'); d.textContent = pk.desc;
      const m = document.createElement('span'); m.className = 'pack-meta'; m.textContent = pk.meta;
      b.appendChild(t); b.appendChild(d); b.appendChild(m);
      b.addEventListener('click', () => startPracticePack(pk.id)); packWrap.appendChild(b);
    });
    const wkList = $('#trainer-weak-list'); wkList.innerHTML = '';
    const tw = KD.Stats.getTopWeakKeys(state.weakKeys, 5);
    $('#wk-status-badge').textContent = tw.length ? `${tw.length} FLAGGED` : 'NEED DATA';
    if (!tw.length) wkList.innerHTML = '<p class="muted-sm">Complete a few races to record real weak keys.</p>';
    else tw.forEach((k) => {
      const row = document.createElement('div'); row.className = 'wk-row';
      row.innerHTML = `<span class="wk-row-left"><span class="keycap-badge">${k.key.toUpperCase()}</span><span>${k.errors} mistake${k.errors === 1 ? '' : 's'} · ${k.attempts} attempts</span></span><strong class="mono">${Math.max(0, 100 - k.errorRate).toFixed(0)}% acc</strong>`;
      wkList.appendChild(row);
    });
    const today = KD.Data.getTodayKey(), dr = state.stats.dailyCompleted[today];
    $('#daily-date-badge').textContent = today;
    $('#daily-status').textContent = dr ? 'Completed' : 'Pending';
    $('#daily-score').textContent = dr ? `${dr.bestWpm} WPM` : '—';
    $('#daily-streak').textContent = `${state.stats.streak || 0} day${state.stats.streak === 1 ? '' : 's'}`;
    $('#daily-total').textContent = String(Object.keys(state.stats.dailyCompleted || {}).length);
    $('#hub-exam-wpm').value = String(state.settings.examTargetWpm);
    $('#hub-exam-tol').value = String(state.settings.examTolerance);
    $('#hub-exam-bslock').checked = !!state.settings.backspaceLock;
  }

  function renderStatsView() {
    const lvl = KD.Stats.levelFromXp(state.profile.xp);
    const dn = state.profile.displayName || 'Driver';
    $('#profile-monogram').textContent = (state.profile.avatar || dn.charAt(0)).toUpperCase();
    $('#stats-username').textContent = dn;
    $('#stats-handle').textContent = `@${state.profile.username}${state.profile.country && state.profile.showCountry ? ' · ' + state.profile.country : ''}`;
    $('#stats-level-line').textContent = `Level ${lvl.level} · ${lvl.inLevel} / ${lvl.needed} XP (${lvl.xp} total)`;
    $('#stats-xp-fill').style.width = `${lvl.pct}%`;
    $('#stats-streak-pill').textContent = `Streak: ${state.stats.streak || 0} day${state.stats.streak === 1 ? '' : 's'}`;

    const hist = state.history || [];
    const avgWpm = hist.length ? Math.round(hist.reduce((a, b) => a + (b.netWpm || 0), 0) / hist.length) : 0;
    const avgAcc = hist.length ? (hist.reduce((a, b) => a + (b.accuracy || 0), 0) / hist.length).toFixed(1) : '0';
    $('#st-pb').textContent = `${state.stats.personalBestWpm || 0} WPM`;
    $('#st-avg-wpm').textContent = String(avgWpm);
    $('#st-avg-acc').textContent = `${avgAcc}%`;
    $('#st-tests').textContent = String(state.stats.totalTests || 0);
    $('#st-words').textContent = (state.stats.totalWords || 0).toLocaleString();
    $('#st-time').textContent = fmtDuration(state.stats.totalTimeSec || 0);

    // Achievements
    const ag = $('#stats-ach-grid'); ag.innerHTML = '';
    const earned = new Set(state.achievements || []);
    $('#ach-count-label').textContent = `${earned.size} / ${KD.Data.ACHIEVEMENTS.length} unlocked`;
    KD.Data.ACHIEVEMENTS.forEach((a) => {
      const c = document.createElement('div');
      c.className = 'ach-card' + (earned.has(a.id) ? ' earned' : '');
      const st = document.createElement('strong'); st.textContent = a.name;
      const sm = document.createElement('small'); sm.textContent = a.desc;
      c.appendChild(st); c.appendChild(sm); ag.appendChild(c);
    });

    // Goals
    const g = state.goals;
    $('#goal-time').value = String(g.dailyTimeMin); $('#goal-wpm').value = String(g.targetWpm);
    $('#goal-acc').value = String(g.targetAcc); $('#goal-sessions').value = String(g.dailySessions);
    const today = KD.Data.getTodayKey();
    const todayRuns = hist.filter((h) => h.dateKey === today);
    const todayMin = todayRuns.reduce((a, b) => a + (b.elapsedSec || 0), 0) / 60;
    const gl = $('#goal-progress-list'); gl.innerHTML = '';
    [
      ['Daily Practice Time', `${todayMin.toFixed(1)} / ${g.dailyTimeMin} min`, (todayMin / Math.max(1, g.dailyTimeMin)) * 100],
      ['Daily Sessions', `${todayRuns.length} / ${g.dailySessions}`, (todayRuns.length / Math.max(1, g.dailySessions)) * 100],
      ['Target WPM (PB)', `${state.stats.personalBestWpm} / ${g.targetWpm} WPM`, (state.stats.personalBestWpm / Math.max(1, g.targetWpm)) * 100],
      ['Average Accuracy', `${avgAcc}% / ${g.targetAcc}%`, (Number(avgAcc) / Math.max(1, g.targetAcc)) * 100]
    ].forEach(([l, v, p]) => {
      const box = document.createElement('div'); box.className = 'goal-item';
      box.innerHTML = `<div class="goal-item-head"><span>${l}</span><strong>${v}</strong></div><div class="progress-bar"><div class="progress-fill" style="width:${Math.min(100, p).toFixed(0)}%"></div></div>`;
      gl.appendChild(box);
    });

    KD.Stats.renderHeatmap($('#keyboard-heatmap'), $('#heatmap-inspector'), state.weakKeys);

    const hc = $('#history-container');
    $('#history-count-label').textContent = `${hist.length} session${hist.length === 1 ? '' : 's'}`;
    if (!hist.length) { hc.innerHTML = '<div class="empty-state">No completed races yet.</div>'; return; }
    const table = document.createElement('table'); table.className = 'data-table';
    table.innerHTML = '<thead><tr><th>Mode</th><th>Vehicle</th><th>Net WPM</th><th>Raw</th><th>Acc</th><th>Errors</th><th>Date</th></tr></thead>';
    const tb = document.createElement('tbody');
    hist.slice(0, 30).forEach((h) => {
      const tr = document.createElement('tr');
      const vName = KD.Vehicles.vehicleById(h.vehicleId).name;
      [
        [h.examPassed !== null ? `Exam (${h.examPassed ? 'PASS' : 'FAIL'})` : (h.label || h.mode), ''],
        [vName, ''],
        [String(h.netWpm), 'mono'],
        [String(h.rawWpm), 'mono'],
        [`${Number(h.accuracy).toFixed(1)}%`, 'mono'],
        [String(h.errors || 0), 'mono'],
        [new Date(h.createdAt).toLocaleDateString(), '']
      ].forEach(([txt, cls]) => { const td = document.createElement('td'); td.textContent = txt; if (cls) td.className = cls; tr.appendChild(td); });
      tb.appendChild(tr);
    });
    table.appendChild(tb); hc.innerHTML = ''; hc.appendChild(table);
  }

  function renderSettingsView() {
    const s = state.settings;
    renderThemeControls();
    $('#set-vfx').checked = s.visualEffects !== false;
    $('#set-reduced-motion').checked = !!s.reducedMotion;
    $('#set-font-size').value = String(s.fontSize); $('#val-font-size').textContent = `${s.fontSize}px`;
    $$('#set-caret-group [data-caret]').forEach((b) => b.classList.toggle('active', b.dataset.caret === s.caretStyle));
    $('#set-smooth-caret').checked = !!s.smoothCaret;
    $('#set-sound-enabled').checked = !!s.soundEnabled;
    $('#set-kb-sounds').checked = s.kbSounds !== false;
    $('#set-sound-profile').value = s.soundProfile;
    const pct = Math.round(s.soundVolume * 100);
    $('#set-sound-volume').value = String(pct); $('#val-volume').textContent = `${pct}%`;
    $('#set-drift-track').checked = !!s.driftTrack;
    $('#set-practice-mode').checked = !!s.practiceMode;
    $('#set-backspace-lock').checked = !!s.backspaceLock;
    $('#set-ghost-mode').value = s.ghostMode;
    $('#set-exam-wpm').value = String(s.examTargetWpm);
    $('#set-exam-tol').value = String(s.examTolerance);

    const p = state.profile;
    $('#set-display-name').value = p.displayName || '';
    $('#set-username').value = p.username || '';
    $('#set-country').value = p.country || '';
    $('#set-show-country').checked = !!p.showCountry;
    $('#soc-ig-url').value = p.socialLinks.instagram.url || ''; $('#soc-ig-pub').checked = !!p.socialLinks.instagram.public;
    $('#soc-yt-url').value = p.socialLinks.youtube.url || '';   $('#soc-yt-pub').checked = !!p.socialLinks.youtube.public;
    $('#soc-web-url').value = p.socialLinks.website.url || '';  $('#soc-web-pub').checked = !!p.socialLinks.website.public;
    updateAuthUI();
  }

  function copyResult() {
    if (!lastResult) return;
    const r = lastResult;
    const veh = KD.Vehicles.vehicleById(state.garage.selectedVehicle).name;
    const txt = [
      `KeyDrift — ${r.exam ? 'Exam Practice' : (r.label || r.mode.toUpperCase())}`,
      `Net WPM: ${r.netWpm} | Raw: ${r.rawWpm} | Accuracy: ${r.accuracy.toFixed(1)}% | Vehicle: ${veh}`,
      r.exam ? `Verdict: ${r.exam.passed ? 'PASS' : 'FAIL'} (${r.exam.errorPct}% error)` : '',
      'Type Faster. Drift Harder.'
    ].filter(Boolean).join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(() => showToast('Result copied.')).catch(() => showToast('Copy unavailable in this browser.'));
    else showToast('Copy unavailable in this browser.');
  }

  /* ── Events ── */
  function bindEvents() {
    $$('.nav-link').forEach((b) => b.addEventListener('click', () => switchView(b.dataset.view)));
    $('#btn-brand-home').addEventListener('click', () => switchView('type'));
    $('#btn-track-open-garage').addEventListener('click', () => switchView('garage'));
    $('#btn-res-garage').addEventListener('click', () => switchView('garage'));
    $('#btn-res-board').addEventListener('click', () => switchView('leaderboard'));
    $('#btn-header-auth').addEventListener('click', () => openAuthModal('login'));
    $('#btn-settings-auth').addEventListener('click', () => openAuthModal('login'));
    $('#btn-auth-close').addEventListener('click', () => { $('#modal-auth').hidden = true; });
    $('#modal-auth').addEventListener('click', (e) => { if (e.target === $('#modal-auth')) $('#modal-auth').hidden = true; });
    $$('[data-auth-tab]').forEach((b) => b.addEventListener('click', () => switchAuthTab(b.dataset.authTab)));

    // Real Supabase Auth Forms
    $('#form-login').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!KD.Cloud.isConfigured()) { showAuthMsg('err', 'Add Supabase URL and anon key to config/supabase-config.js first.'); return; }
      const btn = $('#btn-login-submit'); btn.disabled = true; btn.textContent = 'Signing in…';
      try {
        await KD.Cloud.signIn({ email: $('#login-email').value, password: $('#login-password').value });
        await syncFromCloud();
        $('#modal-auth').hidden = true;
        showToast('Signed in. Cloud sync active!');
      } catch (err) {
        showAuthMsg('err', err.message || 'Login failed.');
      } finally { btn.disabled = false; btn.textContent = 'Log In'; }
    });

    $('#form-signup').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!KD.Cloud.isConfigured()) { showAuthMsg('err', 'Add Supabase URL and anon key to config/supabase-config.js first.'); return; }
      const btn = $('#btn-signup-submit'); btn.disabled = true; btn.textContent = 'Creating…';
      try {
        const res = await KD.Cloud.signUp({
          displayName: $('#signup-name').value,
          username: $('#signup-username').value,
          email: $('#signup-email').value,
          password: $('#signup-password').value
        });
        if (res.needsEmailConfirm) {
          showAuthMsg('ok', 'Account created! Check your email to confirm, then log in.');
        } else {
          await KD.Cloud.saveProfileToCloud(state);
          await syncFromCloud();
          $('#modal-auth').hidden = true;
          showToast('Welcome to KeyDrift! Account created.');
        }
      } catch (err) {
        showAuthMsg('err', err.message || 'Registration failed.');
      } finally { btn.disabled = false; btn.textContent = 'Create Account'; }
    });

    $('#form-reset').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!KD.Cloud.isConfigured()) { showAuthMsg('err', 'Configure Supabase first to send password reset emails.'); return; }
      const btn = $('#btn-reset-submit'); btn.disabled = true; btn.textContent = 'Sending…';
      try {
        await KD.Cloud.sendPasswordReset($('#reset-email').value);
        showAuthMsg('ok', 'Password reset email sent. Check your inbox.');
      } catch (err) {
        showAuthMsg('err', err.message || 'Could not send reset email.');
      } finally { btn.disabled = false; btn.textContent = 'Send Reset Link'; }
    });

    $('#btn-auth-logout').addEventListener('click', async () => {
      await KD.Cloud.signOut();
      updateAuthUI();
      $('#modal-auth').hidden = true;
      showToast('Logged out cleanly.');
    });
    const doSync = async () => {
      if (!KD.Cloud.isAuthenticated()) { showToast('Sign in to sync with the cloud.'); return; }
      const ok = await syncFromCloud();
      showToast(ok ? 'Cloud data synchronized.' : 'Sync failed — check connection.');
    };
    $('#btn-auth-sync').addEventListener('click', doSync);
    $('#btn-sync-now').addEventListener('click', doSync);

    // Theme preview popover & bar
    $('#btn-theme-menu').addEventListener('click', (e) => {
      e.stopPropagation();
      const pop = $('#theme-popover');
      const willOpen = pop.hidden;
      pop.hidden = !willOpen;
      $('#btn-theme-menu').setAttribute('aria-expanded', String(willOpen));
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('.theme-picker-wrap')) closeThemePopover(); });
    $('#btn-preview-apply').addEventListener('click', () => {
      const pid = KD.Settings.getPreviewId();
      if (pid) commitTheme(pid);
    });
    $('#btn-preview-cancel').addEventListener('click', cancelThemePreview);

    // Toolbar
    $$('[data-mode]').forEach((b) => b.addEventListener('click', () => {
      activeMode = b.dataset.mode; state.settings.lastMode = activeMode;
      if (activeMode === 'exam' && ![60, 180, 300, 600, 900].includes(activeTime)) activeTime = 300;
      if (activeMode === 'time' && ![15, 30, 60, 120].includes(activeTime)) activeTime = state.settings.lastTime || 30;
      activeContext = null; scheduleCloudSave(); startSession();
    }));
    $$('[data-lang]').forEach((b) => b.addEventListener('click', () => {
      activeLang = b.dataset.lang; state.settings.lastLang = activeLang; activeContext = null; scheduleCloudSave(); startSession();
    }));
    $('#select-category').addEventListener('change', (e) => { activeCategory = e.target.value; state.settings.lastCategory = activeCategory; activeContext = null; scheduleCloudSave(); startSession(); });
    $('#select-difficulty').addEventListener('change', (e) => { activeDifficulty = e.target.value; state.settings.lastDifficulty = activeDifficulty; activeContext = null; scheduleCloudSave(); startSession(); });
    $('#btn-mod-punct').addEventListener('click', () => { activePunct = !activePunct; state.settings.lastPunct = activePunct; activeContext = null; scheduleCloudSave(); startSession(); });
    $('#btn-mod-nums').addEventListener('click', () => { activeNums = !activeNums; state.settings.lastNums = activeNums; activeContext = null; scheduleCloudSave(); startSession(); });
    $('#btn-context-exit').addEventListener('click', () => { activeContext = null; startSession(); });

    $('#custom-text-input').addEventListener('input', (e) => {
      const n = e.target.value.trim().split(/\s+/).filter(Boolean).length;
      $('#custom-char-count').textContent = `${n} word${n === 1 ? '' : 's'}`;
    });
    $('#btn-apply-custom').addEventListener('click', () => {
      if ($('#custom-text-input').value.trim().length < 3) { showToast('Enter at least a few words.'); return; }
      activeContext = null; startSession();
    });
    ['#exam-passage-select', '#exam-target-wpm', '#exam-tolerance', '#exam-backspace-lock'].forEach((s) => $(s).addEventListener('change', () => { if (activeMode === 'exam') startSession(); }));
    $('#ghost-select').addEventListener('change', (e) => {
      state.settings.ghostMode = e.target.value; scheduleCloudSave();
      KD.RaceEngine.setGhost(e.target.value, state.stats.personalBestWpm);
      KD.RaceEngine.update(Object.assign({}, KD.TypingEngine.getSnapshot(), { active: KD.TypingEngine.isActive() }));
    });
    $('#btn-toggle-sound').addEventListener('click', () => {
      const on = !(state.settings.soundEnabled || state.settings.kbSounds);
      state.settings.soundEnabled = on; state.settings.kbSounds = on;
      KD.Settings.applyAll(state.settings); scheduleCloudSave(); KD.TypingEngine.focusInput();
    });
    $('#btn-toggle-track').addEventListener('click', () => {
      state.settings.driftTrack = !state.settings.driftTrack;
      KD.Settings.applyAll(state.settings); scheduleCloudSave(); KD.TypingEngine.focusInput();
    });
    $('#btn-toggle-practice').addEventListener('click', () => {
      state.settings.practiceMode = !state.settings.practiceMode; scheduleCloudSave(); startSession();
    });
    $('#btn-restart').addEventListener('click', () => startSession());
    $('#btn-zen-finish').addEventListener('click', () => KD.TypingEngine.finishTest());
    $('#btn-exam-submit').addEventListener('click', () => openConfirm('Submit Exam Early?', 'Calculate your Indian Exam Pass / Fail report now.', 'Submit Exam', () => KD.TypingEngine.finishTest()));
    $('#btn-start-daily-inline').addEventListener('click', startDailyChallenge);

    // Results
    $('#btn-res-next').addEventListener('click', () => startSession(false));
    $('#btn-res-repeat').addEventListener('click', () => startSession(true));
    $('#btn-res-weak').addEventListener('click', startWeakKeysDrill);
    $('#btn-res-copy').addEventListener('click', copyResult);

    // Garage
    $$('#garage-cat-filter [data-vcat]').forEach((b) => b.addEventListener('click', () => { garageCat = b.dataset.vcat; renderGarageView(); }));
    $('#btn-garage-equip').addEventListener('click', () => {
      if (!state.garage.unlockedVehicles.includes(garageFocusId)) return;
      state.garage.selectedVehicle = garageFocusId;
      applyCurrentVehicleToTrack();
      scheduleCloudSave();
      renderGarageView();
      showToast(`${KD.Vehicles.vehicleById(garageFocusId).name} equipped on Drift Track!`);
    });
    $('#btn-garage-race').addEventListener('click', () => {
      if (state.garage.unlockedVehicles.includes(garageFocusId)) {
        state.garage.selectedVehicle = garageFocusId;
        applyCurrentVehicleToTrack();
        scheduleCloudSave();
      }
      switchView('type');
      startSession();
    });

    // Leaderboard
    $$('#lb-period-group [data-period]').forEach((b) => b.addEventListener('click', () => {
      $$('#lb-period-group [data-period]').forEach((x) => x.classList.toggle('active', x === b));
      KD.Leaderboard.setPeriod(b.dataset.period);
    }));
    $('#lb-sort').addEventListener('change', (e) => KD.Leaderboard.setSort(e.target.value));
    $('#btn-lb-refresh').addEventListener('click', () => KD.Leaderboard.refresh());

    // Practice Hub
    $('#btn-trainer-start').addEventListener('click', startWeakKeysDrill);
    $('#btn-daily-start').addEventListener('click', startDailyChallenge);
    $('#btn-hub-start-exam').addEventListener('click', () => {
      activeMode = 'exam'; activeTime = Number($('#hub-exam-dur').value) || 300;
      $('#exam-passage-select').value = $('#hub-exam-passage').value;
      $('#exam-target-wpm').value = $('#hub-exam-wpm').value;
      $('#exam-tolerance').value = $('#hub-exam-tol').value;
      $('#exam-backspace-lock').checked = $('#hub-exam-bslock').checked;
      activeContext = null; switchView('type'); startSession();
    });

    // Stats Goals
    $('#btn-save-goals').addEventListener('click', () => {
      state.goals.dailyTimeMin = Math.max(1, Math.min(240, Number($('#goal-time').value) || 15));
      state.goals.targetWpm = Math.max(10, Math.min(200, Number($('#goal-wpm').value) || 50));
      state.goals.targetAcc = Math.max(50, Math.min(100, Number($('#goal-acc').value) || 96));
      state.goals.dailySessions = Math.max(1, Math.min(50, Number($('#goal-sessions').value) || 3));
      scheduleCloudSave(); renderStatsView(); showToast('Goals saved.');
    });

    // Settings
    $('#set-vfx').addEventListener('change', (e) => { state.settings.visualEffects = e.target.checked; KD.Settings.applyAll(state.settings); KD.RaceEngine.setVisualEffects(e.target.checked); scheduleCloudSave(); });
    $('#set-reduced-motion').addEventListener('change', (e) => { state.settings.reducedMotion = e.target.checked; KD.Settings.applyAll(state.settings); scheduleCloudSave(); });
    $('#set-font-size').addEventListener('input', (e) => { const v = Number(e.target.value) || 24; state.settings.fontSize = v; $('#val-font-size').textContent = `${v}px`; KD.Settings.applyAll(state.settings); scheduleCloudSave(); });
    $$('#set-caret-group [data-caret]').forEach((b) => b.addEventListener('click', () => { state.settings.caretStyle = b.dataset.caret; KD.Settings.applyAll(state.settings); scheduleCloudSave(); renderSettingsView(); }));
    $('#set-smooth-caret').addEventListener('change', (e) => { state.settings.smoothCaret = e.target.checked; KD.Settings.applyAll(state.settings); scheduleCloudSave(); });
    $('#set-sound-enabled').addEventListener('change', (e) => { state.settings.soundEnabled = e.target.checked; KD.Settings.applyAll(state.settings); scheduleCloudSave(); });
    $('#set-kb-sounds').addEventListener('change', (e) => { state.settings.kbSounds = e.target.checked; KD.Settings.applyAll(state.settings); scheduleCloudSave(); });
    $('#set-sound-profile').addEventListener('change', (e) => { state.settings.soundProfile = e.target.value; KD.Settings.applyAll(state.settings); scheduleCloudSave(); KD.Sound.playKey('char'); });
    $('#set-sound-volume').addEventListener('input', (e) => { const p = Number(e.target.value) || 0; $('#val-volume').textContent = `${p}%`; state.settings.soundVolume = p / 100; KD.Settings.applyAll(state.settings); scheduleCloudSave(); });
    $('#btn-test-sound').addEventListener('click', () => { KD.Sound.unlock(); KD.Sound.playKey('char'); });
    $('#set-drift-track').addEventListener('change', (e) => { state.settings.driftTrack = e.target.checked; KD.Settings.applyAll(state.settings); scheduleCloudSave(); });
    $('#set-practice-mode').addEventListener('change', (e) => { state.settings.practiceMode = e.target.checked; scheduleCloudSave(); renderToolbar(); });
    $('#set-backspace-lock').addEventListener('change', (e) => { state.settings.backspaceLock = e.target.checked; scheduleCloudSave(); if (activeMode !== 'exam') startSession(); });
    $('#set-ghost-mode').addEventListener('change', (e) => { state.settings.ghostMode = e.target.value; KD.RaceEngine.setGhost(e.target.value, state.stats.personalBestWpm); scheduleCloudSave(); });
    $('#set-exam-wpm').addEventListener('change', (e) => { state.settings.examTargetWpm = Math.max(15, Math.min(120, Number(e.target.value) || 35)); $('#exam-target-wpm').value = String(state.settings.examTargetWpm); scheduleCloudSave(); });
    $('#set-exam-tol').addEventListener('change', (e) => { state.settings.examTolerance = Math.max(0.5, Math.min(20, Number(e.target.value) || 5)); $('#exam-tolerance').value = String(state.settings.examTolerance); scheduleCloudSave(); });

    $('#btn-save-profile').addEventListener('click', () => {
      const dn = $('#set-display-name').value.trim();
      const un = $('#set-username').value.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
      if (dn) { state.profile.displayName = dn.slice(0, 24); state.profile.avatar = dn.charAt(0).toUpperCase(); }
      if (un.length >= 3) state.profile.username = un.slice(0, 20);
      state.profile.country = $('#set-country').value.trim().slice(0, 28);
      state.profile.showCountry = $('#set-show-country').checked;
      state.profile.socialLinks = {
        instagram: { url: KD.Storage.safeSocialUrl($('#soc-ig-url').value), public: $('#soc-ig-pub').checked },
        youtube:   { url: KD.Storage.safeSocialUrl($('#soc-yt-url').value), public: $('#soc-yt-pub').checked },
        website:   { url: KD.Storage.safeSocialUrl($('#soc-web-url').value), public: $('#soc-web-pub').checked }
      };
      scheduleCloudSave();
      updateAuthUI();
      showToast('Profile, privacy & social links saved.');
    });

    // Data export / import / reset
    $('#btn-export-data').addEventListener('click', () => {
      const blob = new Blob([KD.Storage.exportJson()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `keydrift-backup-${KD.Data.getTodayKey()}.json`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
      showToast('Backup exported.');
    });
    $('#input-import-data').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        const res = KD.Storage.importJson(String(r.result || ''));
        if (!res.ok) { showToast(res.error); return; }
        state = res.state; applyStateToUI(); scheduleCloudSave(); showToast('Backup imported.');
      };
      r.readAsText(f); e.target.value = '';
    });
    $('#btn-reset-data').addEventListener('click', () => {
      openConfirm('Reset Local Data?', 'This clears your local history, vehicle customization, weak keys, and settings. Cloud account data remains safe unless updated.', 'Reset Local Data', () => {
        state = KD.Storage.resetAll(); applyStateToUI(); renderSettingsView(); showToast('Local data reset.');
      });
    });

    // Modal
    $('#btn-modal-cancel').addEventListener('click', closeConfirm);
    $('#btn-modal-confirm').addEventListener('click', () => { const fn = modalConfirmFn; closeConfirm(); if (typeof fn === 'function') fn(); });
    $('#modal-confirm').addEventListener('click', (e) => { if (e.target === $('#modal-confirm')) closeConfirm(); });

    // Break focus dim gracefully on mouse movement away from stage
    document.addEventListener('mousemove', () => {
      if (document.body.classList.contains('is-typing-focus') && !KD.TypingEngine.isActive()) setFocusMode(false);
    });

    window.addEventListener('resize', () => { if (!$('#result-panel').hidden && lastResult) KD.Stats.drawResultChart($('#result-chart'), lastResult.timeline); });
    window.addEventListener('online', () => { flushPendingRaces(); });

    // PWA Install Prompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      $('#btn-pwa-install').hidden = false;
    });
    $('#btn-pwa-install').addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      try { await deferredInstallPrompt.userChoice; } catch (e) {}
      deferredInstallPrompt = null;
      $('#btn-pwa-install').hidden = true;
    });
    window.addEventListener('appinstalled', () => {
      $('#btn-pwa-install').hidden = true;
      showToast('KeyDrift installed successfully!');
    });

    // SW Update Banner
    $('#btn-sw-reload').addEventListener('click', () => { if (waitingWorker) waitingWorker.postMessage({ type: 'SKIP_WAITING' }); else window.location.reload(); });
    $('#btn-sw-dismiss').addEventListener('click', () => { $('#update-banner').hidden = true; });
  }

  function applyStateToUI() {
    activeMode = state.settings.lastMode || 'time';
    activeTime = state.settings.lastTime || 30;
    activeWords = state.settings.lastWords || 25;
    activeLang = state.settings.lastLang || 'en200';
    activeCategory = state.settings.lastCategory || 'common';
    activeDifficulty = state.settings.lastDifficulty || 'medium';
    activePunct = !!state.settings.lastPunct;
    activeNums = !!state.settings.lastNums;
    garageFocusId = state.garage.selectedVehicle;
    $('#exam-target-wpm').value = String(state.settings.examTargetWpm);
    $('#exam-tolerance').value = String(state.settings.examTolerance);
    $('#exam-backspace-lock').checked = !!state.settings.backspaceLock;
    KD.Settings.applyAll(state.settings);
    renderThemeControls();
    updateAuthUI();
    applyCurrentVehicleToTrack();
    startSession();
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') return;
    navigator.serviceWorker.register('./sw.js').then((reg) => {
      if (reg.waiting) { waitingWorker = reg.waiting; $('#update-banner').hidden = false; }
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing; if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) { waitingWorker = nw; $('#update-banner').hidden = false; }
        });
      });
    }).catch(() => {});
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!refreshing) { refreshing = true; window.location.reload(); } });
  }

  async function init() {
    state = KD.Storage.load();
    populateExamSelects();
    showroom = KD.Vehicles.createShowroom($('#garage-showroom'));
    KD.RaceEngine.bind();
    KD.TypingEngine.bind(
      {
        stage: $('#typing-stage'), input: $('#hidden-input'), track: $('#words-track'),
        caret: $('#caret'), focusOverlay: $('#focus-overlay'), lockIndicator: $('#lock-indicator'), bsHint: $('#bs-hint')
      },
      {
        onStart: () => setFocusMode(true),
        onReset: (snap) => { setFocusMode(false); updateLiveMetrics(snap); },
        onUpdate: (snap) => updateLiveMetrics(snap),
        onComplete: (res) => handleComplete(res),
        onRestart: () => startSession(false),
        onLockedBackspace: () => showToast('Backspace Lock is active.', 1400),
        onEscape: (mid) => {
          setFocusMode(false);
          if (mid) openConfirm('Reset Current Race?', 'Discard this active attempt and restart.', 'Reset Race', () => startSession(false));
          else startSession(false);
        }
      }
    );

    bindEvents();
    applyStateToUI();
    registerServiceWorker();

    if (KD.Storage.wasCorrupted()) showToast('Previous local data was corrupted and backed up safely.', 4200);

    // Restore Supabase session silently (never blocks UI / never infinite spinner!)
    if (KD.Cloud.isConfigured()) {
      const user = await KD.Cloud.restoreSession();
      if (user) await syncFromCloud();
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
