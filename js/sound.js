/* ══════════════════════════════════════════════════════════════
   KeyDrift v3.0.0 — js/sound.js
   PREMIUM MECHANICAL KEYBOARD AUDIO ENGINE
   ONLY TWO CHOICES:
     1. 'mechanical' — Pre-rendered acoustic PCM switch buffers
        (layered cherry/tactile stem snap + PBT keycap resonance +
        damped desk bottom-out, subtle natural variation, hard
        polyphony cap, zero cheap electronic beeps/buzzes!)
     2. 'off' — Complete silence (zero AudioContext playback)
   Generated cleanly via Web Audio Offline/Buffer synthesis so
   it is 100% original, zero-licensing-risk, zero CDN, zero lag.
   ══════════════════════════════════════════════════════════════ */
window.KeyDrift = window.KeyDrift || {};

(function (KD) {
  'use strict';

  let ctx = null;
  let masterGain = null;
  let limiter = null;
  let mode = 'mechanical'; // 'mechanical' | 'off'
  let volume = 0.65;
  let keyBuffers = [];
  let spaceBuffer = null;
  let backspaceBuffer = null;
  let activeVoices = 0;
  const MAX_VOICES = 8;

  function ensureContext() {
    if (mode === 'off') return null;
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.knee.value = 12;
      limiter.ratio.value = 6;
      limiter.attack.value = 0.002;
      limiter.release.value = 0.08;

      masterGain = ctx.createGain();
      masterGain.gain.value = volume * 0.85;
      masterGain.connect(limiter);
      limiter.connect(ctx.destination);

      preloadSamples(ctx);
      return ctx;
    } catch (e) {
      return null;
    }
  }

  /**
   * Builds realistic damped mechanical switch impulse buffers (NO square/sine beeps!).
   * Combines:
   *  1. Crisp micro-transient switch actuation click (0.8–2.5ms)
   *  2. Hollow PBT keycap cavity thud (band-limited damped acoustic decay 18–38ms)
   *  3. Subtle desk/plate bottom-out body texture
   */
  function buildMechanicalBuffer(ac, opts) {
    const durSec = opts.dur || 0.068;
    const len = Math.floor(ac.sampleRate * durSec);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);

    // Deterministic seeded noise per sample buffer for organic switch variation
    let seed = opts.seed || 12345;
    const rand = () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return (seed / 4294967296) * 2 - 1;
    };

    let lp1 = 0, lp2 = 0, bp = 0;
    const sr = ac.sampleRate;
    const clickDecay = opts.clickDecay || 0.0016;
    const bodyFreq = opts.bodyFreq || 195;
    const bodyDecay = opts.bodyDecay || 0.015;
    const capFreq = opts.capFreq || 1150;
    const capDecay = opts.capDecay || 0.0065;

    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const n = rand();

      // 1. Switch leaf transient click (sharp damped impulse)
      const clickEnv = Math.exp(-t / clickDecay);
      const click = n * clickEnv * (opts.clickGain || 0.72);

      // 2. Band-passed PBT keycap resonance ("thock" / "clack" body)
      const bodyEnv = Math.exp(-t / bodyDecay);
      const bodyTone = Math.sin(2 * Math.PI * (bodyFreq * (1 - t * 3.8)) * t) * bodyEnv * (opts.bodyGain || 0.42);

      // 3. Keycap hollow housing ping (filtered short burst)
      const capEnv = Math.exp(-t / capDecay);
      const capSig = Math.sin(2 * Math.PI * capFreq * t + n * 0.18) * capEnv * (opts.capGain || 0.22);

      // 4. Desk/plate low thump
      lp1 += 0.08 * (n - lp1);
      const desk = lp1 * Math.exp(-t / 0.022) * (opts.deskGain || 0.48);

      // Mix and gently high-cut to remove digital harshness
      const raw = click + bodyTone + capSig + desk;
      lp2 += (opts.smooth || 0.46) * (raw - lp2);
      bp = lp2;

      // Short fade-out at tail prevents click artifact
      const tailFade = i > len - 120 ? (len - i) / 120 : 1;
      d[i] = Math.tanh(bp * 0.92) * tailFade;
    }
    return buf;
  }

  function preloadSamples(ac) {
    keyBuffers = [
      { seed: 101, bodyFreq: 185, capFreq: 1120, clickGain: 0.70, bodyGain: 0.45, deskGain: 0.50 },
      { seed: 202, bodyFreq: 202, capFreq: 1210, clickGain: 0.74, bodyGain: 0.42, deskGain: 0.46 },
      { seed: 303, bodyFreq: 176, capFreq: 1050, clickGain: 0.66, bodyGain: 0.48, deskGain: 0.54 },
      { seed: 404, bodyFreq: 214, capFreq: 1280, clickGain: 0.76, bodyGain: 0.40, deskGain: 0.44 },
      { seed: 505, bodyFreq: 192, capFreq: 1165, clickGain: 0.72, bodyGain: 0.44, deskGain: 0.48 },
      { seed: 606, bodyFreq: 181, capFreq: 1090, clickGain: 0.68, bodyGain: 0.47, deskGain: 0.52 }
    ].map((o) => buildMechanicalBuffer(ac, o));

    // Deeper stabilized spacebar thock
    spaceBuffer = buildMechanicalBuffer(ac, {
      seed: 909, dur: 0.088, bodyFreq: 118, bodyDecay: 0.024, capFreq: 690, capDecay: 0.011,
      clickGain: 0.62, bodyGain: 0.58, deskGain: 0.66, smooth: 0.38
    });

    // Slightly firmer muted backspace tap
    backspaceBuffer = buildMechanicalBuffer(ac, {
      seed: 707, dur: 0.072, bodyFreq: 148, bodyDecay: 0.019, capFreq: 860, capDecay: 0.008,
      clickGain: 0.65, bodyGain: 0.50, deskGain: 0.56, smooth: 0.42
    });
  }

  function configure(opts = {}) {
    if (opts.soundMode === 'off' || opts.soundMode === 'mechanical') mode = opts.soundMode;
    else if (typeof opts.enabled === 'boolean') mode = opts.enabled ? 'mechanical' : 'off';
    if (typeof opts.volume === 'number' && Number.isFinite(opts.volume)) {
      volume = Math.max(0, Math.min(1, opts.volume));
    }
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(mode === 'mechanical' ? volume * 0.85 : 0, ctx.currentTime, 0.015);
    }
  }

  function playKey(kind = 'char') {
    if (mode !== 'mechanical' || volume <= 0.01) return;
    if (activeVoices >= MAX_VOICES) return; // Zero audio overload during 180+ WPM typing!
    const ac = ensureContext();
    if (!ac || !keyBuffers.length) return;

    const buf = kind === 'space'
      ? spaceBuffer
      : kind === 'backspace'
        ? backspaceBuffer
        : keyBuffers[Math.floor(Math.random() * keyBuffers.length)];
    if (!buf) return;

    const src = ac.createBufferSource();
    src.buffer = buf;
    // Tiny human-like playback rate variation (+/- 3.5%)
    src.playbackRate.value = 0.965 + Math.random() * 0.07;

    const g = ac.createGain();
    g.gain.value = (kind === 'error' ? 0.72 : 1.0) * (0.9 + Math.random() * 0.16);
    src.connect(g);
    g.connect(masterGain);

    activeVoices++;
    src.onended = () => { activeVoices = Math.max(0, activeVoices - 1); };
    src.start(ac.currentTime);
  }

  // Gentle double-tap finish cue (NO electronic arcade beep!)
  function playComplete() {
    if (mode !== 'mechanical' || volume <= 0.01) return;
    const ac = ensureContext();
    if (!ac || !spaceBuffer) return;
    [0, 0.09].forEach((delay, idx) => {
      const src = ac.createBufferSource();
      src.buffer = spaceBuffer;
      src.playbackRate.value = idx === 0 ? 1.18 : 1.42;
      const g = ac.createGain();
      g.gain.value = idx === 0 ? 0.6 : 0.75;
      src.connect(g); g.connect(masterGain);
      src.start(ac.currentTime + delay);
    });
  }

  function playUnlock() {
    playComplete();
  }

  KD.Sound = {
    unlock: ensureContext,
    configure,
    playKey,
    playComplete,
    playUnlock,
    getMode: () => mode
  };
})(window.KeyDrift);
