/* ══════════════════════════════════════════════════════════════
   KeyDrift v2.0.0 — js/sound.js
   Procedural Web Audio API synthesizer with separate toggles
   for keyboard switches vs completion/UI sound effects.
   ══════════════════════════════════════════════════════════════ */
window.KeyDrift = window.KeyDrift || {};

(function (KD) {
  'use strict';

  let ctx = null;
  let noiseBuf = null;
  let sfxEnabled = true;
  let kbEnabled = true;
  let profile = 'thocky';
  let volume = 0.6;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      const len = Math.floor(ctx.sampleRate * 0.08);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function configure(opts = {}) {
    if (typeof opts.enabled === 'boolean') sfxEnabled = opts.enabled;
    if (typeof opts.kbSounds === 'boolean') kbEnabled = opts.kbSounds;
    if (typeof opts.profile === 'string') profile = opts.profile;
    if (typeof opts.volume === 'number' && Number.isFinite(opts.volume)) {
      volume = Math.max(0, Math.min(1, opts.volume));
    }
  }

  function playKey(kind = 'char') {
    if (!kbEnabled || volume <= 0.005) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const v = volume * 0.34;
    const jitter = 0.94 + Math.random() * 0.12;

    if (kind === 'error') {
      if (!sfxEnabled) return;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(165 * jitter, now);
      o.frequency.exponentialRampToValueAtTime(110, now + 0.06);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(v * 0.62, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      o.connect(g); g.connect(ac.destination);
      o.start(now); o.stop(now + 0.075);
      return;
    }

    const profiles = {
      thocky:  { base: 145, drop: 68,  dur: 0.055, noiseF: 950,  noiseV: 0.35, oscType: 'triangle' },
      tactile: { base: 230, drop: 95,  dur: 0.042, noiseF: 1850, noiseV: 0.45, oscType: 'triangle' },
      clicky:  { base: 420, drop: 150, dur: 0.032, noiseF: 3600, noiseV: 0.62, oscType: 'square'   },
      linear:  { base: 175, drop: 80,  dur: 0.038, noiseF: 700,  noiseV: 0.22, oscType: 'sine'     }
    };
    const p = profiles[profile] || profiles.thocky;
    const scale = kind === 'space' ? 0.8 : kind === 'backspace' ? 0.88 : 1.0;

    const osc = ac.createOscillator();
    const og = ac.createGain();
    osc.type = p.oscType;
    osc.frequency.setValueAtTime(p.base * scale * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, p.drop * scale), now + p.dur);
    og.gain.setValueAtTime(0.001, now);
    og.gain.linearRampToValueAtTime(v * (p.oscType === 'square' ? 0.32 : 0.72), now + 0.003);
    og.gain.exponentialRampToValueAtTime(0.001, now + p.dur);
    osc.connect(og); og.connect(ac.destination);
    osc.start(now); osc.stop(now + p.dur + 0.01);

    if (noiseBuf) {
      const src = ac.createBufferSource();
      src.buffer = noiseBuf;
      const flt = ac.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.value = p.noiseF * scale * jitter;
      flt.Q.value = profile === 'clicky' ? 2.2 : 1.2;
      const ng = ac.createGain();
      ng.gain.setValueAtTime(v * p.noiseV, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
      src.connect(flt); flt.connect(ng); ng.connect(ac.destination);
      src.start(now); src.stop(now + 0.032);
    }
  }

  function playComplete() {
    if (!sfxEnabled || volume <= 0.005) return;
    const ac = ensureContext();
    if (!ac) return;
    [440, 554.37, 659.25].forEach((freq, i) => {
      const t = ac.currentTime + i * 0.075;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(volume * 0.14, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      o.connect(g); g.connect(ac.destination);
      o.start(t); o.stop(t + 0.26);
    });
  }

  function playUnlock() {
    if (!sfxEnabled || volume <= 0.005) return;
    const ac = ensureContext();
    if (!ac) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const t = ac.currentTime + i * 0.065;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(volume * 0.12, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(g); g.connect(ac.destination);
      o.start(t); o.stop(t + 0.24);
    });
  }

  KD.Sound = { unlock: ensureContext, configure, playKey, playComplete, playUnlock };
})(window.KeyDrift);
