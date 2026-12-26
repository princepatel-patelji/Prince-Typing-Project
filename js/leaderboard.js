/* ══════════════════════════════════════════════════════════════
   KeyDrift v3.0.0 — js/leaderboard.js
   Real Global Leaderboard powered strictly by Supabase database.
   Features Champion #1 spotlight (with Wins, Avg WPM, live vehicle
   SVG, badges & public-only social links), Top 2/3 podium,
   standings, and Realtime postgres_changes + reconnect resync.
   ZERO fake users ever displayed.
   ══════════════════════════════════════════════════════════════ */
window.KeyDrift = window.KeyDrift || {};

(function (KD) {
  'use strict';

  let currentPeriod = 'all';
  let currentSort = 'wpm';
  let pollTimer = null;
  let rtChannel = null;

  function safeExternalLink(url) {
    if (!url || typeof url !== 'string') return '';
    return /^https?:\/\//i.test(url.trim()) ? url.trim() : '';
  }

  function makeSocialLinks(publicSocials) {
    const wrap = document.createElement('div');
    wrap.className = 'champ-socials';
    if (!publicSocials || typeof publicSocials !== 'object') return wrap;
    [
      ['instagram', 'Instagram'],
      ['youtube', 'YouTube'],
      ['website', 'Website']
    ].forEach(([key, label]) => {
      const href = safeExternalLink(publicSocials[key]);
      if (!href) return;
      const a = document.createElement('a');
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.className = 'social-pill';
      a.textContent = label;
      wrap.appendChild(a);
    });
    return wrap;
  }

  function makeBadges(achIds) {
    const wrap = document.createElement('div');
    wrap.className = 'badge-strip';
    const list = Array.isArray(achIds) ? achIds.slice(0, 4) : [];
    list.forEach((id) => {
      const def = KD.Data.ACHIEVEMENTS.find((a) => a.id === id);
      if (!def) return;
      const s = document.createElement('span');
      s.className = 'ach-pill';
      s.textContent = def.name;
      wrap.appendChild(s);
    });
    return wrap;
  }

  function renderChampion(container, player) {
    container.innerHTML = '';
    if (!player) return;

    const card = document.createElement('div');
    card.className = 'champion-card card';

    const top = document.createElement('div');
    top.className = 'champion-top';

    const idWrap = document.createElement('div');
    idWrap.className = 'champion-identity';
    const rank = document.createElement('div');
    rank.className = 'champ-rank';
    rank.textContent = '#1';
    const av = document.createElement('div');
    av.className = 'champ-avatar';
    av.textContent = (player.avatar || player.display_name || 'C').slice(0, 2).toUpperCase();
    const meta = document.createElement('div');
    const tag = document.createElement('span');
    tag.className = 'champ-crown-tag';
    tag.textContent = 'CHAMPION';
    const name = document.createElement('h3');
    name.className = 'champ-name';
    name.textContent = player.display_name || player.username;
    const sub = document.createElement('p');
    sub.className = 'muted-sm';
    sub.textContent = `@${player.username}${player.country ? ' · ' + player.country : ''}`;
    meta.appendChild(tag); meta.appendChild(name); meta.appendChild(sub);
    idWrap.appendChild(rank); idWrap.appendChild(av); idWrap.appendChild(meta);

    const carWrap = document.createElement('div');
    carWrap.className = 'champ-vehicle';
    const veh = KD.Vehicles.vehicleById(player.selected_vehicle || 'mahindra-thar');
    carWrap.innerHTML = KD.Vehicles.renderVehicleSvg(veh.id, player.vehicle_livery || null, { width: 112, height: 36, className: 'champ-car-svg' });
    const carLabel = document.createElement('span');
    carLabel.className = 'muted-sm';
    carLabel.textContent = veh.name;
    carWrap.appendChild(carLabel);

    top.appendChild(idWrap); top.appendChild(carWrap);

    const statsRow = document.createElement('div');
    statsRow.className = 'champ-stats';
    [
      ['Top Speed', `${player.best_wpm || 0} WPM`, true],
      ['Avg WPM', `${player.avg_wpm || player.best_wpm || 0}`, false],
      ['Accuracy', `${Number(player.accuracy || player.best_accuracy || 0).toFixed(1)}%`, false],
      ['Wins / Races', `${player.wins || 0} / ${player.total_races || 0}`, false]
    ].forEach(([l, v, hi]) => {
      const box = document.createElement('div');
      box.className = 'mini-stat' + (hi ? ' stat-hi' : '');
      const ls = document.createElement('span'); ls.textContent = l;
      const vs = document.createElement('strong'); vs.textContent = v;
      box.appendChild(ls); box.appendChild(vs);
      statsRow.appendChild(box);
    });

    card.appendChild(top);
    card.appendChild(statsRow);

    const foot = document.createElement('div');
    foot.className = 'champ-foot';
    const b = makeBadges(player.achievements);
    const soc = makeSocialLinks(player.public_socials);
    if (b.childNodes.length) foot.appendChild(b);
    if (soc.childNodes.length) foot.appendChild(soc);
    if (foot.childNodes.length) card.appendChild(foot);

    container.appendChild(card);
  }

  function renderPodium(container, players) {
    container.innerHTML = '';
    if (!players.length) return;
    players.forEach((p, i) => {
      const rankNum = i + 2;
      const card = document.createElement('div');
      card.className = `podium-card card rank-${rankNum}`;
      const head = document.createElement('div');
      head.className = 'podium-head';
      const rk = document.createElement('span'); rk.className = 'podium-rank'; rk.textContent = `#${rankNum}`;
      const av = document.createElement('span'); av.className = 'podium-av'; av.textContent = (p.avatar || 'D').slice(0, 2).toUpperCase();
      const info = document.createElement('div');
      const nm = document.createElement('strong'); nm.textContent = p.display_name || p.username;
      const un = document.createElement('small'); un.textContent = `@${p.username}${p.country ? ' · ' + p.country : ''}`;
      info.appendChild(nm); info.appendChild(un);
      head.appendChild(rk); head.appendChild(av); head.appendChild(info);

      const metrics = document.createElement('div');
      metrics.className = 'podium-metrics';
      metrics.innerHTML = `<span><strong>${p.best_wpm || 0}</strong> WPM</span><span><strong>${Number(p.accuracy || p.best_accuracy || 0).toFixed(1)}%</strong> acc</span><span><strong>${p.wins || 0}</strong> wins</span><span><strong>${p.total_races || 0}</strong> races</span>`;

      const carRow = document.createElement('div');
      carRow.className = 'podium-car';
      const veh = KD.Vehicles.vehicleById(p.selected_vehicle || 'mahindra-thar');
      carRow.innerHTML = KD.Vehicles.renderVehicleSvg(veh.id, p.vehicle_livery || null, { width: 72, height: 24 });
      const vl = document.createElement('span'); vl.className = 'muted-sm'; vl.textContent = veh.name;
      carRow.appendChild(vl);

      card.appendChild(head); card.appendChild(metrics); card.appendChild(carRow);
      const soc = makeSocialLinks(p.public_socials);
      if (soc.childNodes.length) card.appendChild(soc);
      container.appendChild(card);
    });
  }

  function renderStandings(container, players) {
    container.innerHTML = '';
    if (!players.length) return;
    players.forEach((p, idx) => {
      const row = document.createElement('div');
      row.className = 'lb-row';
      const rk = document.createElement('span'); rk.className = 'lb-rank'; rk.textContent = String(idx + 4);
      const av = document.createElement('span'); av.className = 'lb-av'; av.textContent = (p.avatar || 'D').slice(0, 2).toUpperCase();
      const user = document.createElement('div'); user.className = 'lb-user';
      const nm = document.createElement('strong'); nm.textContent = p.display_name || p.username;
      const un = document.createElement('small');
      un.textContent = `@${p.username}${p.country ? ' · ' + p.country : ''} · ${KD.Vehicles.vehicleById(p.selected_vehicle).name}`;
      user.appendChild(nm); user.appendChild(un);
      const wpm = document.createElement('span'); wpm.className = 'lb-wpm'; wpm.textContent = `${p.best_wpm || 0} WPM`;
      const acc = document.createElement('span'); acc.className = 'lb-meta'; acc.textContent = `${Number(p.accuracy || p.best_accuracy || 0).toFixed(1)}%`;
      const rcs = document.createElement('span'); rcs.className = 'lb-meta hide-xs'; rcs.textContent = `${p.wins || 0}W · ${p.total_races || 0}R`;
      row.appendChild(rk); row.appendChild(av); row.appendChild(user); row.appendChild(wpm); row.appendChild(acc); row.appendChild(rcs);
      container.appendChild(row);
    });
  }

  function sortRows(rows) {
    const copy = rows.slice();
    if (currentSort === 'accuracy') {
      copy.sort((a, b) => Number(b.accuracy || b.best_accuracy || 0) - Number(a.accuracy || a.best_accuracy || 0) || (b.best_wpm || 0) - (a.best_wpm || 0));
    } else if (currentSort === 'wins') {
      copy.sort((a, b) => (b.wins || 0) - (a.wins || 0) || (b.best_wpm || 0) - (a.best_wpm || 0));
    } else if (currentSort === 'races') {
      copy.sort((a, b) => (b.total_races || 0) - (a.total_races || 0) || (b.best_wpm || 0) - (a.best_wpm || 0));
    } else {
      copy.sort((a, b) => (b.best_wpm || 0) - (a.best_wpm || 0) || Number(b.accuracy || b.best_accuracy || 0) - Number(a.accuracy || a.best_accuracy || 0) || (b.wins || 0) - (a.wins || 0));
    }
    return copy;
  }

  async function refresh() {
    const statusEl = document.getElementById('lb-status');
    const setupEl = document.getElementById('lb-setup-notice');
    const emptyEl = document.getElementById('lb-empty');
    const champEl = document.getElementById('lb-champion');
    const podiumEl = document.getElementById('lb-podium');
    const listEl = document.getElementById('lb-list');
    if (!champEl) return;

    if (!KD.Cloud.isConfigured()) {
      if (setupEl) setupEl.hidden = false;
      if (emptyEl) emptyEl.hidden = true;
      champEl.innerHTML = ''; podiumEl.innerHTML = ''; listEl.innerHTML = '';
      if (statusEl) statusEl.textContent = 'Database not configured — zero fake players shown.';
      return;
    }

    if (setupEl) setupEl.hidden = true;
    if (statusEl) statusEl.textContent = 'Loading live rankings…';
    try {
      const res = await KD.Cloud.fetchLeaderboard(currentPeriod, 50);
      const rows = sortRows(res.rows || []);
      if (!rows.length) {
        champEl.innerHTML = ''; podiumEl.innerHTML = ''; listEl.innerHTML = '';
        if (emptyEl) emptyEl.hidden = false;
        if (statusEl) statusEl.textContent = 'Connected · 0 recorded races in this period.';
        return;
      }
      if (emptyEl) emptyEl.hidden = true;
      renderChampion(champEl, rows[0]);
      renderPodium(podiumEl, rows.slice(1, 3));
      renderStandings(listEl, rows.slice(3));
      if (statusEl) statusEl.textContent = `Live · ${rows.length} driver${rows.length === 1 ? '' : 's'} ranked · Synced ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    } catch (err) {
      if (statusEl) statusEl.textContent = `Could not reach leaderboard: ${err.message}`;
    }
  }

  function startRealtime() {
    if (!KD.Cloud.isConfigured() || !KD.Cloud.Realtime || rtChannel) return;
    rtChannel = KD.Cloud.Realtime.subscribe('leaderboard-live', {
      pgFilter: { event: '*', schema: 'public', table: 'profiles' }
    });
    let debounce = null;
    rtChannel.onPostgres(() => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        const view = document.getElementById('view-leaderboard');
        if (view && !view.hidden) refresh();
      }, 900);
    });
  }

  function startPolling() {
    stopPolling();
    startRealtime();
    pollTimer = setInterval(() => {
      const view = document.getElementById('view-leaderboard');
      if (!document.hidden && view && !view.hidden) refresh();
    }, 25000);
  }
  function stopPolling() {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
  }

  KD.Leaderboard = {
    refresh,
    setPeriod(p) { currentPeriod = p; refresh(); },
    setSort(s) { currentSort = s; refresh(); },
    startPolling,
    stopPolling
  };
})(window.KeyDrift);
