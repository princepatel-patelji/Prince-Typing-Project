/* ══════════════════════════════════════════════════════════════
   KeyDrift v2.0.0 — js/race-engine.js
   Horizontal Drift Track rendering the EXACT selected customized
   vehicle live inside every race vs PB / Bot Ghost.
   ══════════════════════════════════════════════════════════════ */
window.KeyDrift = window.KeyDrift || {};

(function (KD) {
  'use strict';

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function createRaceEngine() {
    const els = {};
    let ghostMode = 'pb';
    let targetWpm = 40;
    let lastPlayerPct = 0;
    let playerVehicleId = 'apex-hatch';
    let playerLivery = null;
    let vfxEnabled = true;

    function bind() {
      els.card = document.getElementById('drift-track-card');
      els.status = document.getElementById('race-status');
      els.speedLines = document.getElementById('track-speed-lines');
      els.playerSlot = document.getElementById('player-car-slot');
      els.ghostSlot = document.getElementById('ghost-car-slot');
      els.playerCarWrap = document.getElementById('player-car-render');
      els.ghostCarWrap = document.getElementById('ghost-car-render');
      els.playerCarName = document.getElementById('race-vehicle-name');
      els.playerWpm = document.getElementById('race-player-wpm');
      els.ghostWpm = document.getElementById('race-ghost-wpm');
      els.ghostName = document.getElementById('race-ghost-name');
      els.progress = document.getElementById('race-progress-label');
      els.delta = document.getElementById('race-delta');
      els.select = document.getElementById('ghost-select');
    }

    function setVisualEffects(on) {
      vfxEnabled = on !== false;
      if (!vfxEnabled && els.speedLines) els.speedLines.classList.remove('active');
    }

    function setPlayerVehicle(vehicleId, liveryObj) {
      const v = KD.Vehicles.vehicleById(vehicleId);
      playerVehicleId = v.id;
      playerLivery = liveryObj || KD.Vehicles.getLivery(v.id);
      if (els.playerCarWrap) {
        els.playerCarWrap.innerHTML = KD.Vehicles.renderVehicleSvg(v.id, playerLivery, { width: 70, height: 22, className: 'race-car player-car' });
      }
      if (els.ghostCarWrap) {
        els.ghostCarWrap.innerHTML = KD.Vehicles.renderVehicleSvg('solara-gt', null, { ghost: true, width: 66, height: 21, className: 'race-car ghost-car' });
      }
      if (els.playerCarName) els.playerCarName.textContent = v.name;
    }

    function setGhost(mode, pbWpm) {
      ghostMode = String(mode || 'pb');
      targetWpm = ghostMode === 'pb' ? (pbWpm > 0 ? pbWpm : 40) : Math.max(15, Number(ghostMode) || 40);
      if (els.select) els.select.value = ghostMode;
      if (els.ghostName) {
        els.ghostName.textContent = ghostMode === 'pb' ? (pbWpm > 0 ? `PB (${pbWpm})` : 'Ghost (40)') : `${targetWpm} Bot`;
      }
    }

    function reset(pbWpm) {
      lastPlayerPct = 0;
      setGhost(ghostMode, pbWpm);
      if (els.playerSlot) { els.playerSlot.style.left = '0%'; els.playerSlot.classList.remove('drifting', 'finished'); }
      if (els.ghostSlot) els.ghostSlot.style.left = '0%';
      if (els.speedLines) els.speedLines.classList.remove('active');
      if (els.status) { els.status.textContent = 'READY'; els.status.className = 'track-status'; }
      if (els.playerWpm) els.playerWpm.textContent = '0';
      if (els.ghostWpm) els.ghostWpm.textContent = '0';
      if (els.progress) els.progress.textContent = '0% complete';
      if (els.delta) els.delta.textContent = 'Even pace';
    }

    function update(data) {
      if (!els.playerSlot || !els.ghostSlot) return;
      const { active, finished, mode, netWpm = 0, progressPct = 0, elapsedSec = 0, durationSec = 30, totalChars = 150 } = data;
      let pPct = 0;
      let gPct = 0;
      const shownGhostWpm = active || finished ? Math.round(targetWpm) : 0;

      if (mode === 'time') {
        const dur = Math.max(1, durationSec);
        const timeRatio = clamp(elapsedSec / dur, 0, 1);
        gPct = timeRatio * 100;
        const paceRatio = targetWpm > 0 ? netWpm / targetWpm : 1;
        const rawPct = clamp(timeRatio * paceRatio * 100, 0, 100);
        // Smooth damping so brief pauses don't yank car wildly backwards
        pPct = active ? lastPlayerPct + (rawPct - lastPlayerPct) * 0.35 : rawPct;
        if (finished && paceRatio >= 1) pPct = 100;
      } else if (mode === 'zen') {
        gPct = clamp(((elapsedSec * (targetWpm * 5 / 60)) / Math.max(100, totalChars)) * 100, 0, 100);
        pPct = clamp(progressPct, 0, 100);
      } else {
        gPct = clamp(((elapsedSec * ((targetWpm * 5) / 60)) / Math.max(1, totalChars)) * 100, 0, 100);
        pPct = clamp(progressPct, 0, 100);
      }
      lastPlayerPct = pPct;

      const drifting = active && netWpm >= 60 && vfxEnabled;
      els.playerSlot.style.left = `${clamp(pPct, 0, 100).toFixed(2)}%`;
      els.ghostSlot.style.left = `${clamp(gPct, 0, 100).toFixed(2)}%`;
      els.playerSlot.classList.toggle('drifting', drifting);
      els.playerSlot.classList.toggle('finished', !!finished);
      if (els.speedLines) els.speedLines.classList.toggle('active', drifting);

      if (els.playerWpm) els.playerWpm.textContent = String(Math.round(netWpm));
      if (els.ghostWpm) els.ghostWpm.textContent = String(shownGhostWpm);
      if (els.status) {
        if (finished) { els.status.textContent = 'FINISH'; els.status.className = 'track-status racing'; }
        else if (active && netWpm >= 60) { els.status.textContent = 'DRIFTING'; els.status.className = 'track-status drifting'; }
        else if (active) { els.status.textContent = 'RACING'; els.status.className = 'track-status racing'; }
        else { els.status.textContent = 'READY'; els.status.className = 'track-status'; }
      }
      const shownPct = mode === 'time' ? Math.round(clamp((elapsedSec / Math.max(1, durationSec)) * 100, 0, 100)) : Math.round(pPct);
      if (els.progress) els.progress.textContent = `${shownPct}% complete`;
      if (els.delta) {
        if (!active && !finished) els.delta.textContent = 'Even pace';
        else {
          const diff = Math.round(netWpm - targetWpm);
          els.delta.textContent = diff > 1 ? `Ahead +${diff} WPM` : diff < -1 ? `Behind ${diff} WPM` : 'Even pace';
        }
      }
    }

    return { bind, setPlayerVehicle, setVisualEffects, setGhost, reset, update, getVehicleId: () => playerVehicleId };
  }

  KD.RaceEngine = createRaceEngine();
})(window.KeyDrift);
