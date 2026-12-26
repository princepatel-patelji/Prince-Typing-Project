/* ══════════════════════════════════════════════════════════════
   KeyDrift v3.0.0 — js/statistics.js
   Exact typing & exam formulas, Achievements, Weak Keys analysis,
   Recommendations, XP/Level, Streak, Avg WPM, Canvas chart & Heatmap.
   ══════════════════════════════════════════════════════════════ */
window.KeyDrift = window.KeyDrift || {};

(function (KD) {
  'use strict';

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function computeMetrics({ correct = 0, incorrect = 0, extra = 0, missed = 0, totalTyped = 0, elapsedSec = 0 }) {
    const safeElapsed = Number.isFinite(elapsedSec) && elapsedSec > 0 ? elapsedSec : 0;
    const mins = safeElapsed / 60;
    const attempted = Math.max(0, totalTyped > 0 ? totalTyped : correct + incorrect + extra);
    const rawWpm = mins >= 0.005 ? Math.round((attempted / 5) / mins) : 0;
    const netWpm = mins >= 0.005 ? Math.round((correct / 5) / mins) : 0;
    const accuracy = attempted > 0 ? clamp(Math.round((correct / attempted) * 1000) / 10, 0, 100) : 100;
    return { rawWpm: Math.max(0, rawWpm), netWpm: Math.max(0, netWpm), accuracy, errors: incorrect + extra + missed, attempted };
  }

  function computeConsistency(timeline) {
    if (!Array.isArray(timeline) || timeline.length < 2) return timeline && timeline.length === 1 ? 100 : 0;
    const vals = timeline.map((p) => Number(p.raw) || 0).filter((v) => v > 0);
    if (vals.length < 2) return 0;
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    if (mean <= 0) return 0;
    const variance = vals.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / vals.length;
    return Math.round(clamp(100 - (Math.sqrt(variance) / mean) * 100, 0, 100));
  }

  function computeAvgWpm(history) {
    if (!Array.isArray(history) || !history.length) return 0;
    return Math.round(history.reduce((a, b) => a + (Number(b.netWpm) || 0), 0) / history.length);
  }

  function evaluateExam({ netWpm, incorrect, extra, missed, passageChars, targetWpm = 35, tolerancePct = 5 }) {
    const safeDenom = Math.max(1, passageChars || 1);
    const totalErrors = (incorrect || 0) + (extra || 0) + (missed || 0);
    const errorPct = Math.round((totalErrors / safeDenom) * 10000) / 100;
    const speedOk = netWpm >= targetWpm;
    const errorOk = errorPct <= tolerancePct;
    const passed = speedOk && errorOk;
    let reason;
    if (passed) reason = `Met ${targetWpm} WPM target with ${errorPct}% error rate (limit ${tolerancePct}%).`;
    else if (!speedOk && !errorOk) reason = `Speed ${netWpm} < ${targetWpm} WPM and error ${errorPct}% > ${tolerancePct}%.`;
    else if (!speedOk) reason = `Speed ${netWpm} WPM is below target ${targetWpm} WPM.`;
    else reason = `Error rate ${errorPct}% exceeded tolerance of ${tolerancePct}%.`;
    const formula = `Error % = (${incorrect} inc + ${extra} extra + ${missed} missed) / ${safeDenom} chars × 100 = ${errorPct}%`;
    return { passed, errorPct, totalErrors, speedOk, errorOk, reason, formula, targetWpm, tolerancePct };
  }

  function computeXp(result) {
    if (!result || result.totalTyped < 15 || result.elapsedSec < 5) return 0;
    const base = Math.round(result.correct / 4);
    const accBonus = result.accuracy >= 98 ? 25 : result.accuracy >= 95 ? 15 : result.accuracy >= 90 ? 8 : 0;
    const examBonus = result.exam && result.exam.passed ? 40 : 0;
    const dailyBonus = result.isDaily ? 30 : 0;
    return Math.min(250, Math.max(5, base + accBonus + examBonus + dailyBonus));
  }

  function levelFromXp(xp) {
    const safeXp = Math.max(0, Math.floor(Number(xp) || 0));
    const perLevel = 250;
    return { level: Math.floor(safeXp / perLevel) + 1, xp: safeXp, inLevel: safeXp % perLevel, needed: perLevel, pct: Math.round(((safeXp % perLevel) / perLevel) * 100) };
  }

  function updateStreak(stats, dateKey) {
    if (!stats.lastActiveDate) { stats.streak = 1; stats.lastActiveDate = dateKey; return; }
    if (stats.lastActiveDate === dateKey) return;
    const diffDays = Math.round((new Date(dateKey + 'T00:00:00') - new Date(stats.lastActiveDate + 'T00:00:00')) / 86400000);
    if (diffDays === 1) stats.streak = (stats.streak || 0) + 1;
    else if (diffDays > 1) stats.streak = 1;
    stats.lastActiveDate = dateKey;
  }

  function evaluateAchievements(state, res) {
    const earned = new Set(state.achievements || []);
    const newly = [];
    const unlock = (id) => { if (!earned.has(id)) { earned.add(id); newly.push(id); } };
    if (state.stats.totalTests >= 1) unlock('first_race');
    if (state.stats.totalTests >= 10) unlock('races_10');
    if (state.stats.personalBestWpm >= 40) unlock('speed_40');
    if (state.stats.personalBestWpm >= 60) unlock('drift_60');
    if (state.stats.personalBestWpm >= 80) unlock('speed_80');
    if (state.stats.personalBestWpm >= 100) unlock('speed_100');
    if (res && res.accuracy >= 98 && res.totalTyped >= 65) unlock('acc_98');
    if (res && res.exam && res.exam.passed) unlock('exam_pass');
    if ((state.stats.streak || 0) >= 7) unlock('streak_7');
    if ((state.garage.unlockedVehicles || []).length >= 6) unlock('garage_5');
    state.achievements = Array.from(earned);
    return newly;
  }

  function getTopWeakKeys(weakMap, limit = 3) {
    if (!weakMap || typeof weakMap !== 'object') return [];
    return Object.entries(weakMap)
      .map(([key, val]) => {
        if (typeof val === 'number') return { key, errors: val, attempts: val, errorRate: 100 };
        const attempts = Number(val.attempts) || 0;
        const errors = Number(val.errors) || 0;
        return { key, errors, attempts, errorRate: attempts > 0 ? Math.round((errors / attempts) * 1000) / 10 : 0 };
      })
      .filter((x) => x.errors > 0 && x.key !== ' ')
      .sort((a, b) => b.errors - a.errors || b.errorRate - a.errorRate)
      .slice(0, limit);
  }

  function getRecommendations(state) {
    const hist = state.history || [];
    if (!hist.length) {
      return [
        { title: 'Take a Baseline Race', desc: 'Complete one 30-second race to unlock weak-key insights and vehicle progress.', actionLabel: 'Start 30s Race', packId: 'speed' },
        { title: 'Build Calm Rhythm', desc: 'Start with Beginner Flow to settle home-row accuracy.', actionLabel: 'Beginner Flow', packId: 'beginner' }
      ];
    }
    const recs = [];
    const recent = hist.slice(0, 6);
    const avgAcc = recent.reduce((a, b) => a + (b.accuracy || 0), 0) / recent.length;
    const avgCons = recent.reduce((a, b) => a + (b.consistency || 0), 0) / recent.length;
    const weak = getTopWeakKeys(state.weakKeys, 3);
    if (avgAcc < 94) recs.push({ title: 'Stabilize Accuracy First', desc: `Recent accuracy averages ${avgAcc.toFixed(1)}%. Focus on Accuracy Control until 96%+.`, actionLabel: 'Accuracy Drill', packId: 'accuracy' });
    if (weak.length) {
      const labels = weak.map((k) => k.key.toUpperCase()).join(', ');
      recs.push({ title: `Target Weak Keys (${labels})`, desc: `Most recorded mistakes: ${labels}. Launch a focused recovery drill.`, actionLabel: 'Practice Weak Keys', packId: 'weak-keys' });
    }
    if (avgCons > 0 && avgCons < 72) recs.push({ title: 'Smooth Out Consistency', desc: `Recent consistency is ${Math.round(avgCons)}%. Keep a calm steady cadence.`, actionLabel: 'Beginner Flow', packId: 'beginner' });
    if (!recent.some((h) => h.punct)) recs.push({ title: 'Add Punctuation', desc: 'Practice commas, periods, and quotes to match real writing.', actionLabel: 'Punctuation Drill', packId: 'punctuation' });
    if (!recent.some((h) => h.nums)) recs.push({ title: 'Train Number Row', desc: 'Sharpen top-row speed for Indian Exam forms and code.', actionLabel: 'Number Drill', packId: 'numbers' });
    return recs.slice(0, 3);
  }

  function drawResultChart(canvas, timeline) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const cs = getComputedStyle(document.documentElement);
    const colAccent = cs.getPropertyValue('--accent').trim() || '#C4552D';
    const colMuted = cs.getPropertyValue('--text-subtle').trim() || '#8C8275';
    const colGrid = cs.getPropertyValue('--border').trim() || '#DDD5C7';
    const colError = cs.getPropertyValue('--error').trim() || '#B83227';
    const colBg = cs.getPropertyValue('--bg').trim() || '#F6F2EA';

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(280, Math.round(rect.width || 640));
    const height = 190;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = colBg;
    ctx.fillRect(0, 0, width, height);

    const pts = Array.isArray(timeline) && timeline.length ? timeline : [{ sec: 1, wpm: 0, raw: 0, errors: 0 }];
    const pad = { top: 18, right: 18, bottom: 26, left: 38 };
    const cw = width - pad.left - pad.right;
    const ch = height - pad.top - pad.bottom;
    const maxWpm = Math.max(40, Math.ceil((Math.max(...pts.map((p) => Math.max(p.wpm || 0, p.raw || 0))) * 1.15) / 10) * 10);
    const maxSec = Math.max(2, pts[pts.length - 1].sec || pts.length);
    const xOf = (sec) => pad.left + (pts.length === 1 ? cw / 2 : (sec / maxSec) * cw);
    const yOf = (val) => pad.top + ch - (clamp(val, 0, maxWpm) / maxWpm) * ch;

    ctx.strokeStyle = colGrid; ctx.lineWidth = 1;
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = colMuted; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let i = 0; i <= 4; i++) {
      const v = Math.round((maxWpm / 4) * i), y = yOf(v);
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(width - pad.right, y); ctx.stroke();
      ctx.fillText(String(v), pad.left - 7, y);
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const ticks = Math.min(6, maxSec);
    for (let i = 0; i <= ticks; i++) {
      const sec = Math.round((maxSec / ticks) * i);
      if (sec === 0 && i > 0) continue;
      ctx.fillText(`${sec}s`, pad.left + (i / ticks) * cw, height - pad.bottom + 7);
    }
    if (pts.length > 1) {
      ctx.save(); ctx.strokeStyle = colMuted; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]);
      ctx.beginPath(); pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(xOf(p.sec), yOf(p.raw || 0)) : ctx.lineTo(xOf(p.sec), yOf(p.raw || 0)));
      ctx.stroke(); ctx.restore();
    }
    ctx.save(); ctx.strokeStyle = colAccent; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); pts.forEach((p, idx) => idx === 0 ? ctx.moveTo(xOf(p.sec), yOf(p.wpm || 0)) : ctx.lineTo(xOf(p.sec), yOf(p.wpm || 0)));
    ctx.stroke();
    if (pts.length > 1) {
      ctx.lineTo(xOf(pts[pts.length - 1].sec), pad.top + ch);
      ctx.lineTo(xOf(pts[0].sec), pad.top + ch);
      ctx.closePath(); ctx.globalAlpha = 0.09; ctx.fillStyle = colAccent; ctx.fill();
    }
    ctx.restore();
    pts.forEach((p) => {
      if ((p.errors || 0) > 0) {
        ctx.fillStyle = colError; ctx.beginPath(); ctx.arc(xOf(p.sec), Math.max(pad.top + 4, yOf(p.wpm || 0) - 8), 3.6, 0, Math.PI * 2); ctx.fill();
      }
    });
  }

  const KB_ROWS = [
    ['1','2','3','4','5','6','7','8','9','0'],
    ['q','w','e','r','t','y','u','i','o','p'],
    ['a','s','d','f','g','h','j','k','l',';',"'"],
    ['z','x','c','v','b','n','m',',','.','/'],
    [' ']
  ];

  function renderHeatmap(container, inspectorEl, weakKeys) {
    if (!container) return;
    container.innerHTML = '';
    const maxErr = Math.max(1, ...Object.values(weakKeys || {}).map((e) => Number(e.errors) || 0));
    KB_ROWS.forEach((row) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'kb-row';
      row.forEach((key) => {
        const rec = (weakKeys && weakKeys[key]) || { attempts: 0, errors: 0 };
        const err = Number(rec.errors) || 0, att = Number(rec.attempts) || 0;
        const ratio = err > 0 ? err / maxErr : 0;
        const level = err === 0 ? 0 : ratio < 0.25 ? 1 : ratio < 0.5 ? 2 : ratio < 0.78 ? 3 : 4;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `kb-key h${level}${key === ' ' ? ' space' : ''}`;
        const label = key === ' ' ? 'SPACE' : key.toUpperCase();
        const sp = document.createElement('span'); sp.textContent = label; btn.appendChild(sp);
        if (err > 0) { const sm = document.createElement('small'); sm.textContent = String(err); btn.appendChild(sm); }
        btn.addEventListener('click', () => {
          container.querySelectorAll('.kb-key.selected').forEach((el) => el.classList.remove('selected'));
          btn.classList.add('selected');
          if (!inspectorEl) return;
          if (!att && !err) inspectorEl.textContent = `Key "${label}" — No typing data recorded yet.`;
          else inspectorEl.textContent = `Key "${label}" — ${err} mistake${err === 1 ? '' : 's'} out of ${att} attempts (${Math.max(0, ((att - err) / att) * 100).toFixed(1)}% accuracy).`;
        });
        rowEl.appendChild(btn);
      });
      container.appendChild(rowEl);
    });
  }

  KD.Stats = {
    computeMetrics,
    computeConsistency,
    computeAvgWpm,
    evaluateExam,
    computeXp,
    levelFromXp,
    updateStreak,
    evaluateAchievements,
    getTopWeakKeys,
    getRecommendations,
    drawResultChart,
    renderHeatmap
  };
})(window.KeyDrift);
