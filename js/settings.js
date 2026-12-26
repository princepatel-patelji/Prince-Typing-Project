/* ══════════════════════════════════════════════════════════════
   KeyDrift v3.0.0 — js/settings.js
   Applies 10 Prince-branded themes (with live hover/tap preview),
   separate UI & Typing fonts, font size/line-height/letter-spacing,
   and 2-option audio ('mechanical' | 'off').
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

  function applyTypography(settings) {
    if (!settings) return;
    const root = document.documentElement.style;
    const uiObj = (KD.Data.UI_FONTS || []).find((f) => f.id === settings.uiFont) || KD.Data.UI_FONTS[0];
    const typingObj = (KD.Data.TYPING_FONTS || []).find((f) => f.id === settings.typingFont) || KD.Data.TYPING_FONTS[0];

    if (uiObj) root.setProperty('--user-ui-font', uiObj.stack);
    if (typingObj) root.setProperty('--user-typing-font', typingObj.stack);

    const sz = Math.max(18, Math.min(42, Number(settings.fontSize) || 26));
    const lh = Math.max(1.4, Math.min(2.2, Number(settings.lineHeight) || 1.75));
    const ls = Math.max(-0.02, Math.min(0.12, Number(settings.letterSpacing)));
    const safeLs = Number.isFinite(ls) ? ls : 0.01;

    root.setProperty('--typing-size', `${sz}px`);
    root.setProperty('--typing-lh', String(lh));
    root.setProperty('--typing-ls', `${safeLs}em`);

    const prev = document.getElementById('font-live-preview');
    if (prev) {
      prev.style.fontFamily = typingObj ? typingObj.stack : 'monospace';
      prev.style.fontSize = `${Math.min(sz, 34)}px`;
      prev.style.lineHeight = String(lh);
      prev.style.letterSpacing = `${safeLs}em`;
    }

    if (KD.TypingEngine && KD.TypingEngine.refreshCaret) {
      requestAnimationFrame(() => KD.TypingEngine.refreshCaret());
    }
  }

  function resetTypography(settings) {
    settings.uiFont = 'Inter';
    settings.typingFont = 'JetBrains Mono';
    settings.fontSize = 26;
    settings.lineHeight = 1.75;
    settings.letterSpacing = 0.01;
    applyTypography(settings);
  }

  function applyAll(settings) {
    if (!settings) return;
    applyThemeDom(previewingId || settings.theme);
    applyTypography(settings);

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

    const soundMode = settings.soundMode === 'off' ? 'off' : 'mechanical';
    const soundLbl = document.getElementById('ico-sound');
    if (soundLbl) soundLbl.textContent = soundMode === 'mechanical' ? 'Mech On' : 'Sound Off';

    if (KD.Sound) {
      KD.Sound.configure({
        soundMode,
        volume: settings.soundVolume
      });
    }
  }

  KD.Settings = {
    applyTheme: applyThemeDom,
    previewTheme,
    clearPreview,
    applyTypography,
    resetTypography,
    isPreviewing: () => !!previewingId,
    getPreviewId: () => previewingId,
    applyAll
  };
})(window.KeyDrift);
