/* ══════════════════════════════════════════════════════════════
   KeyDrift v2.0.0 — js/settings.js
   Applies settings + LIVE Theme Preview engine (hover on desktop,
   instant preview bar on mobile; saves only when confirmed!).
   ══════════════════════════════════════════════════════════════ */
window.KeyDrift = window.KeyDrift || {};

(function (KD) {
  'use strict';

  let previewingId = null;

  function applyThemeDom(themeId) {
    const valid = KD.Data.THEMES.find((t) => t.id === themeId) || KD.Data.THEMES[0];
    document.documentElement.setAttribute('data-theme', valid.id);
    const meta = document.getElementById('meta-theme-color');
    if (meta) meta.setAttribute('content', valid.themeColor);
    const dot = document.getElementById('header-theme-dot');
    if (dot) dot.style.background = valid.swatches[2];
    return valid;
  }

  function previewTheme(themeId) {
    previewingId = themeId;
    return applyThemeDom(themeId);
  }

  function clearPreview(savedThemeId) {
    previewingId = null;
    return applyThemeDom(savedThemeId);
  }

  function applyAll(settings) {
    if (!settings) return;
    applyThemeDom(previewingId || settings.theme);

    document.documentElement.style.setProperty('--typing-size', `${settings.fontSize || 24}px`);
    document.documentElement.setAttribute('data-reduced-motion', settings.reducedMotion ? 'true' : 'false');
    document.documentElement.setAttribute('data-vfx', settings.visualEffects === false ? 'off' : 'on');

    const caret = document.getElementById('caret');
    if (caret) {
      caret.classList.remove('caret-line', 'caret-block', 'caret-underline', 'smooth');
      caret.classList.add('caret-' + (settings.caretStyle || 'line'));
      if (settings.smoothCaret && !settings.reducedMotion) caret.classList.add('smooth');
    }

    const track = document.getElementById('drift-track-card');
    if (track) track.hidden = !settings.driftTrack;

    const trackLbl = document.getElementById('ico-track');
    if (trackLbl) trackLbl.textContent = settings.driftTrack ? 'Track On' : 'Track Off';

    const soundLbl = document.getElementById('ico-sound');
    if (soundLbl) soundLbl.textContent = (settings.soundEnabled || settings.kbSounds) ? 'Sound On' : 'Muted';

    if (KD.Sound) {
      KD.Sound.configure({
        enabled: !!settings.soundEnabled,
        kbSounds: settings.kbSounds !== false,
        profile: settings.soundProfile,
        volume: settings.soundVolume
      });
    }
  }

  KD.Settings = {
    applyTheme: applyThemeDom,
    previewTheme,
    clearPreview,
    isPreviewing: () => !!previewingId,
    getPreviewId: () => previewingId,
    applyAll
  };
})(window.KeyDrift);
