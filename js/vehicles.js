/* ══════════════════════════════════════════════════════════════
   KeyDrift v3.0.0 — js/vehicles.js
   10 distinct racing vehicles including MAHINDRA THAR & MARUTI
   SUZUKI SWIFT, Sports, Drift, Supercars & Special categories.
   Exact customized vehicle appears live inside Drift Track,
   Multiplayer races, Result Winner banner & Champion #1 card!
   ══════════════════════════════════════════════════════════════ */
window.KeyDrift = window.KeyDrift || {};

(function (KD) {
  'use strict';

  const PAINT_SWATCHES = [
    { id: 'ink',        name: 'Stealth Black',     hex: '#1C1D21' },
    { id: 'chalk',      name: 'Pearl White',       hex: '#ECE8E0' },
    { id: 'thar-red',   name: 'Rage Red',          hex: '#B82E2B' },
    { id: 'swift-blue', name: 'Pearl Blue',        hex: '#28568C' },
    { id: 'terracotta', name: 'Racing Terracotta', hex: '#C4552D' },
    { id: 'brg',        name: 'Rocky Forest',      hex: '#274E38' },
    { id: 'ochre',      name: 'Ochre Gold',        hex: '#C49228' },
    { id: 'slate',      name: 'Graphite Slate',    hex: '#465464' }
  ];

  const ACCENT_SWATCHES = [
    { id: 'terracotta', name: 'Terracotta', hex: '#C4552D' },
    { id: 'gold',       name: 'Brass Gold', hex: '#D4A14A' },
    { id: 'chalk',      name: 'Chalk',      hex: '#F2EEE6' },
    { id: 'crimson',    name: 'Crimson',    hex: '#D9413A' },
    { id: 'frost',      name: 'Ice Steel',  hex: '#88C0D0' }
  ];

  const RIMS = [
    { id: 'classic', name: 'Classic 5' },
    { id: 'spoke',   name: 'Mesh Spoke' },
    { id: 'aero',    name: 'Aero Dish' }
  ];

  const SPOILERS = [
    { id: 'clean', name: 'Clean Lip' },
    { id: 'wing',  name: 'GT Wing' }
  ];

  const VEHICLES = [
    {
      id: 'mahindra-thar', name: 'Mahindra Thar', category: 'suv', defaultUnlocked: true,
      unlockLabel: 'Starter', unlockRule: () => true,
      defaultPaint: '#B82E2B', defaultAccent: '#1C1D21', defaultRim: 'classic', defaultSpoiler: 'clean',
      stats: { aero: 64, balance: 84, drift: 88 },
      desc: 'Iconic boxy 4x4 off-roader with upright windshield, rugged arches & rear-mounted spare tire.',
      chassis: 'thar', spareTire: true,
      bodyPath: 'M12 19 L12 10 L14 6.5 L49 6.5 L53 11.5 L77 12 L80 14 L80 19.5 L75 20.5 L14 20.5 Z',
      glassPath: 'M16 8 L33 8 L33 12.2 L16 12.2 Z M36 8 L48 8 L51 12.2 L36 12.2 Z',
      dim3d: { len: 3.98, wid: 1.92, hgt: 1.82, cabLen: 2.35, cabZ: 0.45, wing: false, spare: true, tall: true }
    },
    {
      id: 'maruti-swift', name: 'Maruti Suzuki Swift', category: 'hatchback', defaultUnlocked: true,
      unlockLabel: 'Starter', unlockRule: () => true,
      defaultPaint: '#28568C', defaultAccent: '#F2EEE6', defaultRim: 'spoke', defaultSpoiler: 'clean',
      stats: { aero: 75, balance: 88, drift: 80 },
      desc: 'Sporty compact street hatchback with rounded roofline, agile wheelbase & peppy turn-in.',
      chassis: 'swift',
      bodyPath: 'M10 19.5 L12 12 L21 7.2 C29 5.5 41 5.5 49 7 L62 11.5 L78 13.8 C82 14.8 83 18.8 80 20.5 L75 21 L12 21 C9 21 9 20.2 10 19.5Z',
      glassPath: 'M22 7.8 L45 7.8 L56 12.2 L19 12.2 Z',
      dim3d: { len: 3.86, wid: 1.76, hgt: 1.48, cabLen: 2.15, cabZ: 0.25, wing: false }
    },
    {
      id: 'apex-hatch', name: 'Apex Hatch', category: 'sports', defaultUnlocked: true,
      unlockLabel: 'Starter', unlockRule: () => true,
      defaultPaint: '#1C1D21', defaultAccent: '#C4552D', defaultRim: 'classic', defaultSpoiler: 'clean',
      stats: { aero: 72, balance: 83, drift: 76 },
      desc: 'Tuned compact hot-hatch built for clean rhythm and crisp lane transitions.',
      chassis: 'hatch',
      bodyPath: 'M8 19 L11 12 L18 7 C24 5 38 5 48 5 L62 11 L79 13 C83 14 84 18 82 20 L76 21 L10 21 C7 21 6 20 8 19Z',
      glassPath: 'M20 7.5 L46 7.5 L57 12 L17 12 Z',
      dim3d: { len: 3.7, wid: 1.76, hgt: 1.38, cabLen: 2.1, cabZ: 0.25, wing: false }
    },
    {
      id: 'kuro-s14', name: 'Kuro S14', category: 'drift', defaultUnlocked: true,
      unlockLabel: 'Starter', unlockRule: () => true,
      defaultPaint: '#465464', defaultAccent: '#D4A14A', defaultRim: 'spoke', defaultSpoiler: 'wing',
      stats: { aero: 76, balance: 79, drift: 92 },
      desc: 'Balanced JDM drift coupe tuned for smooth sideways holds at 60+ WPM.',
      chassis: 'coupe',
      bodyPath: 'M7 19 L12 12 L25 7 C32 5 44 5 52 6 L64 11 L82 14 C85 15 86 19 83 20.5 L77 21 L9 21 C6 21 6 20 7 19Z',
      glassPath: 'M27 7.2 L49 7.2 L59 12 L23 12 Z',
      dim3d: { len: 4.35, wid: 1.84, hgt: 1.24, cabLen: 1.9, cabZ: 0.1, wing: true }
    },
    {
      id: 'solara-gt', name: 'Solara GT', category: 'sports', defaultUnlocked: false,
      unlockLabel: 'Complete 1 Race', unlockRule: (s) => (s.totalRaces || 0) >= 1,
      defaultPaint: '#274E38', defaultAccent: '#D4A14A', defaultRim: 'classic', defaultSpoiler: 'clean',
      stats: { aero: 80, balance: 86, drift: 76 },
      desc: 'Long-hood grand tourer celebrating calm, high-accuracy endurance runs.',
      chassis: 'gt',
      bodyPath: 'M6 19 L12 11 L23 6.8 C30 5 41 5 49 6 L60 11 L82 14 C86 15 86 19 83 20.5 L77 21 L8 21 C5 21 5 20 6 19Z',
      glassPath: 'M24 7.3 L46 7.3 L55 12 L20 12 Z',
      dim3d: { len: 4.55, wid: 1.88, hgt: 1.2, cabLen: 1.75, cabZ: 0.25, wing: false }
    },
    {
      id: 'veloce-rs', name: 'Veloce RS', category: 'sports', defaultUnlocked: false,
      unlockLabel: 'Reach 45 WPM', unlockRule: (s) => (s.bestWpm || 0) >= 45,
      defaultPaint: '#C4552D', defaultAccent: '#F2EEE6', defaultRim: 'spoke', defaultSpoiler: 'wing',
      stats: { aero: 84, balance: 85, drift: 82 },
      desc: 'Track-bred coupe with sharp splitter geometry and taut suspension.',
      chassis: 'coupe',
      bodyPath: 'M7 19 L12 11.5 L24 6.5 C32 4.8 45 4.8 54 6 L66 11 L83 14 C86 15 86 19.5 83.5 20.5 L77 21 L9 21 C6 21 6 20 7 19Z',
      glassPath: 'M26 7 L51 7 L60 12 L22 12 Z',
      dim3d: { len: 4.4, wid: 1.9, hgt: 1.18, cabLen: 1.8, cabZ: 0.05, wing: true }
    },
    {
      id: 'drifter-x7', name: 'Drifter X7', category: 'drift', defaultUnlocked: false,
      unlockLabel: '55 WPM or 3 Races', unlockRule: (s) => (s.bestWpm || 0) >= 55 || (s.totalRaces || 0) >= 3,
      defaultPaint: '#ECE8E0', defaultAccent: '#D9413A', defaultRim: 'spoke', defaultSpoiler: 'wing',
      stats: { aero: 86, balance: 84, drift: 96 },
      desc: 'Wide-fender rotary drift icon engineered for dramatic angles.',
      chassis: 'drift',
      bodyPath: 'M6 19 L11 11.5 L24 6.5 C32 4.6 46 4.6 55 6.2 L67 11.2 L84 14.2 C86.5 15.2 86.5 19.5 84 20.5 L77 21 L8 21 C5 21 5 20 6 19Z',
      glassPath: 'M26 6.8 L51 6.8 L61 12 L22 12 Z',
      dim3d: { len: 4.35, wid: 1.96, hgt: 1.16, cabLen: 1.75, cabZ: 0.12, wing: true }
    },
    {
      id: 'aurelia-v10', name: 'Aurelia V10', category: 'supercar', defaultUnlocked: false,
      unlockLabel: '65 WPM or 5 Races', unlockRule: (s) => (s.bestWpm || 0) >= 65 || (s.totalRaces || 0) >= 5,
      defaultPaint: '#C49228', defaultAccent: '#1C1D21', defaultRim: 'aero', defaultSpoiler: 'wing',
      stats: { aero: 92, balance: 90, drift: 88 },
      desc: 'Low-slung mid-engine supercar with wedge aerodynamics and sculpted intakes.',
      chassis: 'super',
      bodyPath: 'M6 19.5 L12 12 L27 6.2 C36 4.2 50 4.5 60 8 L72 12.2 L85 15 C87.5 16 87 19.5 84 20.5 L78 21 L8 21 C5 21 5 20.2 6 19.5Z',
      glassPath: 'M30 6.5 L53 7 L62 12.2 L26 12.2 Z',
      dim3d: { len: 4.55, wid: 2.04, hgt: 1.04, cabLen: 1.85, cabZ: -0.15, wing: true }
    },
    {
      id: 'valkyrie-hyper', name: 'Valkyrie Hyper', category: 'supercar', defaultUnlocked: false,
      unlockLabel: '80 WPM or 10 Races', unlockRule: (s) => (s.bestWpm || 0) >= 80 || (s.totalRaces || 0) >= 10,
      defaultPaint: '#7A2525', defaultAccent: '#D4A14A', defaultRim: 'aero', defaultSpoiler: 'wing',
      stats: { aero: 97, balance: 94, drift: 91 },
      desc: 'Extreme canopy hypercar designed for relentless high-speed consistency.',
      chassis: 'hyper',
      bodyPath: 'M5 19.5 L11 11.5 L28 5.2 C39 3.6 54 4.2 63 8.2 L74 12 L86 15.2 C88 16.2 87.5 19.5 84.5 20.5 L78 21 L7 21 C4.5 21 4.5 20.2 5 19.5Z',
      glassPath: 'M32 5.7 L55 6.4 L64 11.8 L27 11.8 Z',
      dim3d: { len: 4.75, wid: 2.1, hgt: 0.96, cabLen: 1.9, cabZ: -0.2, wing: true }
    },
    {
      id: 'apex-monarch', name: 'Apex Monarch', category: 'special', defaultUnlocked: false,
      unlockLabel: '95 WPM or 15 Races', unlockRule: (s) => (s.bestWpm || 0) >= 95 || (s.totalRaces || 0) >= 15,
      defaultPaint: '#1C1D21', defaultAccent: '#D4A14A', defaultRim: 'aero', defaultSpoiler: 'wing',
      stats: { aero: 99, balance: 98, drift: 97 },
      desc: 'Championship prototype reserved for KeyDrift masters chasing #1.',
      chassis: 'hyper',
      bodyPath: 'M4 19.5 L10 11 L26 4.8 C38 3.2 56 4 66 8.2 L77 12 L86.5 15.4 C88.2 16.4 87.5 19.8 84.5 20.5 L78 21 L6 21 C3.8 21 3.8 20.2 4 19.5Z',
      glassPath: 'M30 5.4 L56 6.2 L65 11.8 L26 11.8 Z',
      dim3d: { len: 4.85, wid: 2.14, hgt: 0.92, cabLen: 1.95, cabZ: -0.22, wing: true }
    }
  ];

  const vehicleById = (id) => VEHICLES.find((v) => v.id === id) || VEHICLES[0];

  function getLivery(vehicleId, customMap) {
    const v = vehicleById(vehicleId);
    const c = (customMap && customMap[v.id]) || {};
    return {
      paint: c.paint || v.defaultPaint,
      accent: c.accent || v.defaultAccent,
      rim: c.rim || v.defaultRim,
      spoiler: c.spoiler || v.defaultSpoiler
    };
  }

  function computeUnlocked(statsSummary) {
    return VEHICLES.filter((v) => v.defaultUnlocked || v.unlockRule(statsSummary)).map((v) => v.id);
  }

  const escAttr = (s) => String(s || '').replace(/[^#a-zA-Z0-9(),.\s-]/g, '');

  function renderVehicleSvg(vehicleId, customObj, opts = {}) {
    const v = vehicleById(vehicleId);
    const liv = Object.assign({ paint: v.defaultPaint, accent: v.defaultAccent, rim: v.defaultRim, spoiler: v.defaultSpoiler }, customObj || {});
    const isGhost = !!opts.ghost;
    const body = isGhost ? 'var(--ghost-body)' : escAttr(liv.paint);
    const accent = isGhost ? 'var(--border-strong)' : escAttr(liv.accent);
    const glass = isGhost ? 'var(--bg)' : 'rgba(18,22,28,0.72)';
    const w = opts.width || 72, h = opts.height || 23, cls = opts.className || 'race-car';
    const isThar = !!v.spareTire;

    const spoilerSvg = (liv.spoiler === 'wing' && !isGhost && !isThar)
      ? `<path d="M10 12 L4 7 L14 8.5 Z" fill="${accent}"/><rect x="3" y="6.2" width="11" height="2" rx="0.8" fill="${body}" stroke="${accent}" stroke-width="0.6"/>`
      : '';

    const spareSvg = (isThar && !isGhost)
      ? `<rect x="7" y="10.2" width="5.5" height="8" rx="1.6" fill="#18181A" stroke="${accent}" stroke-width="0.6"/><rect x="8" y="12.2" width="2" height="4" rx="0.5" fill="${accent}" opacity="0.6"/>`
      : '';

    const rimDetails = (cx) => {
      if (liv.rim === 'aero') return `<circle cx="${cx}" cy="21" r="2.7" fill="${accent}" opacity="0.9"/><circle cx="${cx}" cy="21" r="1.1" fill="#181818"/>`;
      if (liv.rim === 'spoke') return `<circle cx="${cx}" cy="21" r="2.5" fill="none" stroke="${accent}" stroke-width="0.9"/><line x1="${cx - 2.3}" y1="21" x2="${cx + 2.3}" y2="21" stroke="${accent}" stroke-width="0.7"/><line x1="${cx}" y1="18.7" x2="${cx}" y2="23.3" stroke="${accent}" stroke-width="0.7"/>`;
      return `<circle cx="${cx}" cy="21" r="2.2" fill="${accent}"/>`;
    };

    const wheelR = isThar ? 5.6 : 5.0;
    const frontX = isThar ? 68 : 68;
    const rearX = isThar ? 24 : 22;

    return `<svg class="${cls}" viewBox="0 0 92 28" width="${w}" height="${h}" aria-hidden="true">
      ${spoilerSvg}
      ${spareSvg}
      <path d="${v.bodyPath}" fill="${body}" stroke="${isGhost ? 'var(--border-strong)' : 'rgba(0,0,0,0.28)'}" stroke-width="0.9"/>
      <path d="${isThar ? 'M14 15.8 L78 15.8 L78 17.5 L14 17.5 Z' : 'M11 16.5 L82 16.5 L80 18.2 L10 18.2 Z'}" fill="${accent}" opacity="${isGhost ? '0.45' : '0.92'}"/>
      <path d="${v.glassPath}" fill="${glass}" opacity="${isGhost ? '0.4' : '1'}"/>
      ${isThar && !isGhost ? `<rect x="76" y="13.5" width="4.2" height="3.2" rx="1.6" fill="#FFF7D6"/><rect x="12" y="14.2" width="2.4" height="2.8" rx="0.6" fill="#D9413A"/>` : ''}
      ${!isThar && !isGhost ? `<rect x="80" y="13.8" width="4.8" height="2.2" rx="1" fill="#FFF7D6" opacity="0.9"/><rect x="6.5" y="14.2" width="3" height="2.4" rx="0.8" fill="#D9413A" opacity="0.9"/>` : ''}
      <circle cx="${rearX}" cy="21" r="${wheelR}" fill="#18181A" stroke="rgba(255,255,255,0.1)" stroke-width="0.7"/>
      ${rimDetails(rearX)}
      <circle cx="${frontX}" cy="21" r="${wheelR}" fill="#18181A" stroke="rgba(255,255,255,0.1)" stroke-width="0.7"/>
      ${rimDetails(frontX)}
    </svg>`;
  }

  function createShowroom(canvas) {
    if (!canvas) return { setVehicle() {}, start() {}, stop() {} };
    const ctx = canvas.getContext('2d');
    let raf = 0, angle = 0.62, dragging = false, lastX = 0;
    let activeVehicle = VEHICLES[0], activeLivery = getLivery(VEHICLES[0].id), running = false;

    canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (!dragging) return; angle += (e.clientX - lastX) * 0.012; lastX = e.clientX; });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => canvas.addEventListener(ev, () => { dragging = false; }));

    function project(pt, w, h, yaw) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const pitch = -0.34;
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const x1 = pt[0] * cy - pt[2] * sy;
      const z1 = pt[0] * sy + pt[2] * cy;
      const y2 = pt[1] * cp - z1 * sp;
      const z2 = pt[1] * sp + z1 * cp + 8.6;
      const scale = Math.min(w, h * 1.6) * 1.28 / z2;
      return [w / 2 + x1 * scale, h * 0.64 - y2 * scale, z2];
    }

    function drawBoxFaces(minX, maxX, minY, maxY, minZ, maxZ, cTop, cSide, cFront, w, h) {
      const v = [
        [minX, minY, minZ], [maxX, minY, minZ], [maxX, minY, maxZ], [minX, minY, maxZ],
        [minX, maxY, minZ], [maxX, maxY, minZ], [maxX, maxY, maxZ], [minX, maxY, maxZ]
      ];
      return [
        { idx: [4, 5, 6, 7], col: cTop },
        { idx: [0, 1, 5, 4], col: cFront },
        { idx: [2, 3, 7, 6], col: cFront },
        { idx: [1, 2, 6, 5], col: cSide },
        { idx: [3, 0, 4, 7], col: cSide }
      ].map((f) => {
        const pts = f.idx.map((i) => project(v[i], w, h, angle));
        return { pts, depth: pts.reduce((a, p) => a + p[2], 0) / pts.length, col: f.col };
      });
    }

    function shadeHex(hex, f) {
      const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '#1C1D21');
      if (!m) return hex;
      const c = (n) => Math.max(0, Math.min(255, Math.round(n)));
      return `rgb(${c(parseInt(m[1], 16) * f)},${c(parseInt(m[2], 16) * f)},${c(parseInt(m[3], 16) * f)})`;
    }

    function frame() {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      if (!dragging) angle += 0.008;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(260, Math.round(rect.width || 420));
      const h = Math.max(180, Math.round(rect.height || 230));
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cs = getComputedStyle(document.documentElement);
      ctx.fillStyle = cs.getPropertyValue('--track-bg').trim() || '#EDE7DA';
      ctx.fillRect(0, 0, w, h);

      ctx.save();
      ctx.strokeStyle = cs.getPropertyValue('--border-strong').trim() || '#C4B9A6';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.69, Math.min(w * 0.37, 178), Math.min(h * 0.19, 40), 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.05)'; ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.69, Math.min(w * 0.25, 118), Math.min(h * 0.11, 22), 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fill();
      ctx.restore();

      const d = activeVehicle.dim3d;
      const hx = d.wid / 2, hz = d.len / 2;
      const paint = activeLivery.paint, accent = activeLivery.accent;
      let faces = [];

      const pushQuad = (pts3d, col, stroke = 'rgba(0,0,0,0.14)') => {
        const pts = pts3d.map((p) => project(p, w, h, angle));
        faces.push({ pts, depth: pts.reduce((a, p) => a + p[2], 0) / pts.length, col, stroke });
      };

      const pushWheel = (cx, cy, cz, r, thickness) => {
        const segs = 10;
        const innerX = cx > 0 ? cx - thickness : cx + thickness;
        const outerX = cx;
        const rimCol = activeLivery.rim === 'aero' ? '#c8ccd4' : activeLivery.rim === 'spoke' ? '#d9dce2' : '#adb3bd';
        for (let i = 0; i < segs; i++) {
          const a0 = (i / segs) * Math.PI * 2;
          const a1 = ((i + 1) / segs) * Math.PI * 2;
          const y0 = cy + Math.sin(a0) * r, z0 = cz + Math.cos(a0) * r;
          const y1 = cy + Math.sin(a1) * r, z1 = cz + Math.cos(a1) * r;
          pushQuad([[innerX, y0, z0], [outerX, y0, z0], [outerX, y1, z1], [innerX, y1, z1]], i % 2 === 0 ? '#1b1d22' : '#24272e', 'rgba(0,0,0,0.2)');
        }
        // Tire outer disc & alloy hub
        const disc = []; const hub = [];
        for (let i = 0; i < segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          disc.push([outerX + (cx > 0 ? 0.005 : -0.005), cy + Math.sin(a) * r, cz + Math.cos(a) * r]);
          hub.push([outerX + (cx > 0 ? 0.014 : -0.014), cy + Math.sin(a) * (r * 0.58), cz + Math.cos(a) * (r * 0.58)]);
        }
        pushQuad(disc, '#17191e', 'rgba(0,0,0,0.22)');
        pushQuad(hub, rimCol, 'rgba(0,0,0,0.25)');
      };

      const bodyBot = d.tall ? 0.34 : 0.20;
      const bodyTop = d.hgt * 0.62;
      // Lower chassis
      faces = faces.concat(drawBoxFaces(-hx, hx, bodyBot, bodyTop, -hz, hz, shadeHex(paint, 1.15), shadeHex(paint, 0.88), shadeHex(paint, 0.72), w, h));
      // Accent rocker/belt stripe
      faces = faces.concat(drawBoxFaces(-hx - 0.015, hx + 0.015, bodyBot + 0.10, bodyBot + 0.20, -hz * 0.92, hz * 0.92, accent, accent, accent, w, h));
      // Front bumper & splitter
      faces = faces.concat(drawBoxFaces(-hx * 1.01, hx * 1.01, bodyBot - 0.04, bodyBot + 0.14, -hz - 0.08, -hz + 0.08, '#1b1d22', '#23262e', '#121318', w, h));
      // Thar signature 5-slot upright front grille
      if (d.tall) {
        for (let s = -2; s <= 2; s++) {
          const sx = s * 0.22;
          faces = faces.concat(drawBoxFaces(sx - 0.055, sx + 0.055, bodyBot + 0.22, bodyTop - 0.10, -hz - 0.03, -hz + 0.01, '#111216', '#111216', '#111216', w, h));
        }
      }
      // Headlights & taillights
      const hlY0 = d.tall ? 0.64 : 0.38, hlY1 = d.tall ? 0.84 : 0.52;
      faces = faces.concat(drawBoxFaces(-hx * 0.82, -hx * 0.46, hlY0, hlY1, -hz - 0.035, -hz, '#fff7d6', '#fff7d6', '#fff7d6', w, h));
      faces = faces.concat(drawBoxFaces( hx * 0.46,  hx * 0.82, hlY0, hlY1, -hz - 0.035, -hz, '#fff7d6', '#fff7d6', '#fff7d6', w, h));
      faces = faces.concat(drawBoxFaces(-hx * 0.82, -hx * 0.46, hlY0 + 0.02, hlY1 + 0.02, hz, hz + 0.035, '#d9413a', '#d9413a', '#d9413a', w, h));
      faces = faces.concat(drawBoxFaces( hx * 0.46,  hx * 0.82, hlY0 + 0.02, hlY1 + 0.02, hz, hz + 0.035, '#d9413a', '#d9413a', '#d9413a', w, h));

      // Tapered greenhouse cabin (sloped windshield & tinted glass!)
      const chx = d.tall ? hx * 0.88 : hx * 0.80;
      const rTopX = d.tall ? chx * 0.94 : chx * 0.84;
      const cMinZ = -d.cabLen / 2 + d.cabZ, cMaxZ = d.cabLen / 2 + d.cabZ;
      const rMinZ = d.tall ? cMinZ + 0.14 : cMinZ + 0.52;
      const rMaxZ = d.tall ? cMaxZ - 0.06 : cMaxZ - 0.30;
      const roofY = d.hgt * 1.03;
      const roofCol = d.tall ? '#1c1f24' : shadeHex(paint, 1.24);
      // Roof
      pushQuad([[-rTopX, roofY, rMinZ], [rTopX, roofY, rMinZ], [rTopX, roofY, rMaxZ], [-rTopX, roofY, rMaxZ]], roofCol);
      // Front sloped windshield
      pushQuad([[-chx, bodyTop, cMinZ], [chx, bodyTop, cMinZ], [rTopX, roofY, rMinZ], [-rTopX, roofY, rMinZ]], 'rgba(54,74,96,0.92)');
      // Rear window
      pushQuad([[-chx, bodyTop, cMaxZ], [chx, bodyTop, cMaxZ], [rTopX, roofY, rMaxZ], [-rTopX, roofY, rMaxZ]], 'rgba(32,42,56,0.94)');
      // Side glass panels
      pushQuad([[chx, bodyTop, cMinZ], [chx, bodyTop, cMaxZ], [rTopX, roofY, rMaxZ], [rTopX, roofY, rMinZ]], 'rgba(40,56,74,0.90)');
      pushQuad([[-chx, bodyTop, cMaxZ], [-chx, bodyTop, cMinZ], [-rTopX, roofY, rMinZ], [-rTopX, roofY, rMaxZ]], 'rgba(40,56,74,0.90)');

      // Thar circular rear-mounted spare tire!
      if (d.spare) {
        const segs = 10, sr = 0.38, sy = 1.02, sz0 = hz + 0.01, sz1 = hz + 0.22;
        const cap = [];
        for (let i = 0; i < segs; i++) {
          const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
          const x0 = Math.cos(a0) * sr, y0 = sy + Math.sin(a0) * sr;
          const x1 = Math.cos(a1) * sr, y1 = sy + Math.sin(a1) * sr;
          pushQuad([[x0, y0, sz0], [x0, y0, sz1], [x1, y1, sz1], [x1, y1, sz0]], '#1a1c22', 'rgba(0,0,0,0.2)');
          cap.push([x0, y0, sz1]);
        }
        pushQuad(cap, '#23262d', 'rgba(255,255,255,0.08)');
      }

      // GT Rear Wing with dual struts
      if (activeLivery.spoiler === 'wing' && !d.spare) {
        faces = faces.concat(drawBoxFaces(-hx * 0.42, -hx * 0.34, bodyTop, d.hgt * 0.85, hz * 0.80, hz * 0.88, '#1b1d22', '#1b1d22', '#1b1d22', w, h));
        faces = faces.concat(drawBoxFaces( hx * 0.34,  hx * 0.42, bodyTop, d.hgt * 0.85, hz * 0.80, hz * 0.88, '#1b1d22', '#1b1d22', '#1b1d22', w, h));
        faces = faces.concat(drawBoxFaces(-hx * 0.90, hx * 0.90, d.hgt * 0.84, d.hgt * 0.91, hz * 0.72, hz * 0.95, accent, shadeHex(accent, 0.85), shadeHex(accent, 0.75), w, h));
      }

      // Round cylindrical wheels with alloy rim hubs
      const wr = d.tall ? 0.39 : 0.30;
      const wx = hx + 0.09, wz = hz * 0.62, wThick = d.tall ? 0.28 : 0.22;
      [[-wx, -wz], [wx, -wz], [-wx, wz], [wx, wz]].forEach(([cx, cz]) => pushWheel(cx, wr * 0.95, cz, wr, wThick));

      faces.sort((a, b) => b.depth - a.depth);
      faces.forEach((f) => {
        ctx.beginPath(); ctx.moveTo(f.pts[0][0], f.pts[0][1]);
        for (let i = 1; i < f.pts.length; i++) ctx.lineTo(f.pts[i][0], f.pts[i][1]);
        ctx.closePath(); ctx.fillStyle = f.col; ctx.fill();
        ctx.strokeStyle = f.stroke || 'rgba(0,0,0,0.14)'; ctx.lineWidth = 0.7; ctx.stroke();
      });

      ctx.fillStyle = cs.getPropertyValue('--text-subtle').trim() || '#8C8275';
      ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'right';
      ctx.fillText('Drag to rotate · 3D preview', w - 12, h - 10);
    }

    return {
      setVehicle(id, liv) { activeVehicle = vehicleById(id); activeLivery = Object.assign(getLivery(activeVehicle.id), liv || {}); },
      start() { if (!running) { running = true; frame(); } },
      stop() { running = false; if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    };
  }

  KD.Vehicles = { VEHICLES, PAINT_SWATCHES, ACCENT_SWATCHES, RIMS, SPOILERS, vehicleById, getLivery, computeUnlocked, renderVehicleSvg, createShowroom };
})(window.KeyDrift);
