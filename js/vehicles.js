/* ══════════════════════════════════════════════════════════════
   KeyDrift v2.0.0 — js/vehicles.js
   8 distinct racing vehicles across Sports, Supercars, Drift &
   Special categories, live customization (paint/accent/rims/wing),
   shared SVG renderer (appears live on Drift Track + Leaderboard!),
   and lightweight 3D-projected rotating Canvas showroom viewer.
   ══════════════════════════════════════════════════════════════ */
window.KeyDrift = window.KeyDrift || {};

(function (KD) {
  'use strict';

  const PAINT_SWATCHES = [
    { id: 'ink',        name: 'Obsidian Ink',      hex: '#1F1D1B' },
    { id: 'chalk',      name: 'Chalk White',       hex: '#EAE6DE' },
    { id: 'terracotta', name: 'Racing Terracotta', hex: '#C4552D' },
    { id: 'brg',        name: 'British Green',     hex: '#28523B' },
    { id: 'slate',      name: 'Nordic Slate',      hex: '#46586D' },
    { id: 'ochre',      name: 'Ochre Gold',        hex: '#C49228' },
    { id: 'oxblood',    name: 'Deep Oxblood',      hex: '#7A2525' },
    { id: 'crimson',    name: 'Track Crimson',     hex: '#C93A34' }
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
      id: 'apex-hatch', name: 'Apex Hatch', category: 'sports', defaultUnlocked: true,
      unlockLabel: 'Starter', unlockRule: () => true,
      defaultPaint: '#1F1D1B', defaultAccent: '#C4552D', defaultRim: 'classic', defaultSpoiler: 'clean',
      stats: { aero: 68, balance: 82, drift: 70 },
      desc: 'Crisp compact hot-hatch built for clean rhythm and nimble lane control.',
      chassis: 'hatch',
      bodyPath: 'M8 19 L11 12 L18 7 C24 5 38 5 48 5 L62 11 L79 13 C83 14 84 18 82 20 L76 21 L10 21 C7 21 6 20 8 19Z',
      glassPath: 'M20 7.5 L46 7.5 L57 12 L17 12 Z',
      dim3d: { len: 3.7, wid: 1.76, hgt: 1.38, cabLen: 2.1, cabZ: 0.25, wing: false }
    },
    {
      id: 'kuro-s14', name: 'Kuro S14', category: 'drift', defaultUnlocked: true,
      unlockLabel: 'Starter', unlockRule: () => true,
      defaultPaint: '#46586D', defaultAccent: '#D4A14A', defaultRim: 'spoke', defaultSpoiler: 'wing',
      stats: { aero: 74, balance: 78, drift: 90 },
      desc: 'Balanced JDM drift coupe tuned for smooth sideways holds at 60+ WPM.',
      chassis: 'coupe',
      bodyPath: 'M7 19 L12 12 L25 7 C32 5 44 5 52 6 L64 11 L82 14 C85 15 86 19 83 20.5 L77 21 L9 21 C6 21 6 20 7 19Z',
      glassPath: 'M27 7.2 L49 7.2 L59 12 L23 12 Z',
      dim3d: { len: 4.35, wid: 1.84, hgt: 1.24, cabLen: 1.9, cabZ: 0.1, wing: true }
    },
    {
      id: 'solara-gt', name: 'Solara GT', category: 'sports', defaultUnlocked: false,
      unlockLabel: 'Complete 1 Race', unlockRule: (s) => (s.totalRaces || 0) >= 1,
      defaultPaint: '#28523B', defaultAccent: '#D4A14A', defaultRim: 'classic', defaultSpoiler: 'clean',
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
      defaultPaint: '#EAE6DE', defaultAccent: '#C93A34', defaultRim: 'spoke', defaultSpoiler: 'wing',
      stats: { aero: 86, balance: 84, drift: 96 },
      desc: 'Wide-fender rotary drift icon engineered for dramatic angles and rapid pace.',
      chassis: 'drift',
      bodyPath: 'M6 19 L11 11.5 L24 6.5 C32 4.6 46 4.6 55 6.2 L67 11.2 L84 14.2 C86.5 15.2 86.5 19.5 84 20.5 L77 21 L8 21 C5 21 5 20 6 19Z',
      glassPath: 'M26 6.8 L51 6.8 L61 12 L22 12 Z',
      dim3d: { len: 4.35, wid: 1.96, hgt: 1.16, cabLen: 1.75, cabZ: 0.12, wing: true }
    },
    {
      id: 'aurelia-v10', name: 'Aurelia V10', category: 'supercar', defaultUnlocked: false,
      unlockLabel: '65 WPM or 5 Races', unlockRule: (s) => (s.bestWpm || 0) >= 65 || (s.totalRaces || 0) >= 5,
      defaultPaint: '#C49228', defaultAccent: '#1F1D1B', defaultRim: 'aero', defaultSpoiler: 'wing',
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
      defaultPaint: '#1F1D1B', defaultAccent: '#D4A14A', defaultRim: 'aero', defaultSpoiler: 'wing',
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

  function escAttr(s) {
    return String(s || '').replace(/[^#a-zA-Z0-9(),.\s-]/g, '');
  }

  /**
   * Renders the exact customized racing vehicle as crisp SVG markup.
   * Reused everywhere: Drift Track player car, Garage cards, Results, Leaderboard #1!
   */
  function renderVehicleSvg(vehicleId, customObj, opts = {}) {
    const v = vehicleById(vehicleId);
    const liv = Object.assign({
      paint: v.defaultPaint,
      accent: v.defaultAccent,
      rim: v.defaultRim,
      spoiler: v.defaultSpoiler
    }, customObj || {});
    const isGhost = !!opts.ghost;
    const body = isGhost ? 'var(--ghost-body)' : escAttr(liv.paint);
    const accent = isGhost ? 'var(--border-strong)' : escAttr(liv.accent);
    const glass = isGhost ? 'var(--bg)' : 'rgba(18,22,28,0.68)';
    const w = opts.width || 72;
    const h = opts.height || 23;
    const cls = opts.className || 'race-car';

    const spoilerSvg = (liv.spoiler === 'wing' && !isGhost)
      ? `<path d="M10 12 L4 7 L14 8.5 Z" fill="${accent}"/><rect x="3" y="6.2" width="11" height="2" rx="0.8" fill="${body}" stroke="${accent}" stroke-width="0.6"/>`
      : '';

    const rimDetails = (cx) => {
      if (liv.rim === 'aero') return `<circle cx="${cx}" cy="21" r="2.7" fill="${accent}" opacity="0.9"/><circle cx="${cx}" cy="21" r="1.1" fill="#181818"/>`;
      if (liv.rim === 'spoke') return `<circle cx="${cx}" cy="21" r="2.5" fill="none" stroke="${accent}" stroke-width="0.9"/><line x1="${cx - 2.3}" y1="21" x2="${cx + 2.3}" y2="21" stroke="${accent}" stroke-width="0.7"/><line x1="${cx}" y1="18.7" x2="${cx}" y2="23.3" stroke="${accent}" stroke-width="0.7"/>`;
      return `<circle cx="${cx}" cy="21" r="2.2" fill="${accent}"/>`;
    };

    return `<svg class="${cls}" viewBox="0 0 92 28" width="${w}" height="${h}" aria-hidden="true">
      ${spoilerSvg}
      <path d="${v.bodyPath}" fill="${body}" stroke="${isGhost ? 'var(--border-strong)' : 'rgba(0,0,0,0.28)'}" stroke-width="0.9"/>
      <path d="M11 16.5 L82 16.5 L80 18.2 L10 18.2 Z" fill="${accent}" opacity="${isGhost ? '0.45' : '0.92'}"/>
      <path d="${v.glassPath}" fill="${glass}" opacity="${isGhost ? '0.4' : '1'}"/>
      ${!isGhost ? `<rect x="81" y="13.8" width="4.8" height="2.2" rx="1" fill="#FFF7D6" opacity="0.9"/>` : ''}
      ${!isGhost ? `<rect x="6.5" y="14.2" width="3" height="2.4" rx="0.8" fill="#D9413A" opacity="0.9"/>` : ''}
      <circle cx="22" cy="21" r="5" fill="#18181A" stroke="rgba(255,255,255,0.08)" stroke-width="0.6"/>
      ${rimDetails(22)}
      <circle cx="68" cy="21" r="5" fill="#18181A" stroke="rgba(255,255,255,0.08)" stroke-width="0.6"/>
      ${rimDetails(68)}
    </svg>`;
  }

  /**
   * Lightweight 3D-Projected Rotating Showroom Canvas (Zero CDN, 100% offline!).
   * Supports drag-to-orbit + smooth auto-rotation of the selected customized vehicle.
   */
  function createShowroom(canvas) {
    if (!canvas) return { setVehicle() {}, start() {}, stop() {} };
    const ctx = canvas.getContext('2d');
    let raf = 0;
    let angle = 0.55;
    let dragging = false;
    let lastX = 0;
    let activeVehicle = VEHICLES[0];
    let activeLivery = getLivery(VEHICLES[0].id);
    let running = false;

    canvas.addEventListener('pointerdown', (e) => {
      dragging = true; lastX = e.clientX;
      canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      angle += (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => canvas.addEventListener(ev, () => { dragging = false; }));

    function project(pt, w, h, yaw) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const pitch = -0.34; // Elevated 3/4 camera looking DOWN at the car!
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const x1 = pt[0] * cy - pt[2] * sy;
      const z1 = pt[0] * sy + pt[2] * cy;
      const y2 = pt[1] * cp - z1 * sp;
      const z2 = pt[1] * sp + z1 * cp + 8.6;
      const scale = Math.min(w, h * 1.6) * 1.28 / z2;
      return [w / 2 + x1 * scale, h * 0.63 - y2 * scale, z2];
    }

    function drawBoxFaces(minX, maxX, minY, maxY, minZ, maxZ, colorTop, colorSide, colorFront, w, h, alpha = 1) {
      const v = [
        [minX, minY, minZ], [maxX, minY, minZ], [maxX, minY, maxZ], [minX, minY, maxZ],
        [minX, maxY, minZ], [maxX, maxY, minZ], [maxX, maxY, maxZ], [minX, maxY, maxZ]
      ];
      const faces = [
        { idx: [4, 5, 6, 7], col: colorTop },
        { idx: [0, 1, 5, 4], col: colorFront },
        { idx: [2, 3, 7, 6], col: colorFront },
        { idx: [1, 2, 6, 5], col: colorSide },
        { idx: [3, 0, 4, 7], col: colorSide }
      ];
      return faces.map((f) => {
        const pts = f.idx.map((i) => project(v[i], w, h, angle));
        const depth = pts.reduce((a, p) => a + p[2], 0) / pts.length;
        return { pts, depth, col: f.col, alpha };
      });
    }

    function shadeHex(hex, factor) {
      const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || '#1F1D1B');
      if (!m) return hex;
      const clamp255 = (n) => Math.max(0, Math.min(255, Math.round(n)));
      const r = clamp255(parseInt(m[1], 16) * factor);
      const g = clamp255(parseInt(m[2], 16) * factor);
      const b = clamp255(parseInt(m[3], 16) * factor);
      return `rgb(${r},${g},${b})`;
    }

    function frame() {
      if (!running) return;
      raf = requestAnimationFrame(frame);
      if (!dragging) angle += 0.008;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(260, Math.round(rect.width || 420));
      const h = Math.max(180, Math.round(rect.height || 220));
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr; canvas.height = h * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cs = getComputedStyle(document.documentElement);
      const bg = cs.getPropertyValue('--track-bg').trim() || '#EDE7DA';
      const border = cs.getPropertyValue('--border-strong').trim() || '#C4B9A6';
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle turntable ring & soft contact shadow
      ctx.save();
      ctx.strokeStyle = border;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.68, Math.min(w * 0.37, 178), Math.min(h * 0.19, 40), 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.05)';
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(w / 2, h * 0.68, Math.min(w * 0.25, 118), Math.min(h * 0.11, 22), 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.fill();
      ctx.restore();

      const d = activeVehicle.dim3d;
      const hx = d.wid / 2, hz = d.len / 2;
      const paint = activeLivery.paint;
      const accent = activeLivery.accent;

      let allFaces = [];
      // Lower chassis skirt + main body
      allFaces = allFaces.concat(drawBoxFaces(-hx, hx, 0.22, d.hgt * 0.62, -hz, hz, shadeHex(paint, 1.15), shadeHex(paint, 0.88), shadeHex(paint, 0.72), w, h));
      // Accent side stripe band
      allFaces = allFaces.concat(drawBoxFaces(-hx - 0.02, hx + 0.02, 0.34, 0.44, -hz * 0.94, hz * 0.94, accent, accent, accent, w, h));
      // Front splitter & headlights (-Z front)
      allFaces = allFaces.concat(drawBoxFaces(-hx * 0.98, hx * 0.98, 0.18, 0.28, -hz - 0.08, -hz + 0.1, '#181a1f', '#1f2228', '#121318', w, h));
      allFaces = allFaces.concat(drawBoxFaces(-hx * 0.84, -hx * 0.44, 0.42, 0.56, -hz - 0.04, -hz, '#fff6d6', '#fff6d6', '#fff6d6', w, h));
      allFaces = allFaces.concat(drawBoxFaces( hx * 0.44,  hx * 0.84, 0.42, 0.56, -hz - 0.04, -hz, '#fff6d6', '#fff6d6', '#fff6d6', w, h));
      // Taillights (+Z rear)
      allFaces = allFaces.concat(drawBoxFaces(-hx * 0.84, -hx * 0.42, 0.44, 0.57, hz, hz + 0.04, '#d9413a', '#d9413a', '#d9413a', w, h));
      allFaces = allFaces.concat(drawBoxFaces( hx * 0.42,  hx * 0.84, 0.44, 0.57, hz, hz + 0.04, '#d9413a', '#d9413a', '#d9413a', w, h));
      // Cabin greenhouse
      const chx = hx * 0.78, cMinZ = -d.cabLen / 2 + d.cabZ, cMaxZ = d.cabLen / 2 + d.cabZ;
      allFaces = allFaces.concat(drawBoxFaces(-chx, chx, d.hgt * 0.62, d.hgt * 1.05, cMinZ, cMaxZ, shadeHex(paint, 1.22), 'rgba(22,28,36,0.88)', 'rgba(18,22,28,0.94)', w, h));
      // Rear GT Wing
      if (activeLivery.spoiler === 'wing') {
        allFaces = allFaces.concat(drawBoxFaces(-hx * 0.9, hx * 0.9, d.hgt * 0.84, d.hgt * 0.92, hz * 0.74, hz * 0.95, accent, shadeHex(accent, 0.85), shadeHex(accent, 0.75), w, h));
        allFaces = allFaces.concat(drawBoxFaces(-hx * 0.58, -hx * 0.46, d.hgt * 0.62, d.hgt * 0.86, hz * 0.78, hz * 0.88, '#1a1c22', '#1a1c22', '#1a1c22', w, h));
        allFaces = allFaces.concat(drawBoxFaces( hx * 0.46,  hx * 0.58, d.hgt * 0.62, d.hgt * 0.86, hz * 0.78, hz * 0.88, '#1a1c22', '#1a1c22', '#1a1c22', w, h));
      }
      // 4 Wheels seated solidly beneath body arches
      const wx = hx + 0.02, wz = hz * 0.62;
      [[-wx, -wz], [wx, -wz], [-wx, wz], [wx, wz]].forEach(([cx, cz]) => {
        allFaces = allFaces.concat(drawBoxFaces(cx - 0.14, cx + 0.14, 0, 0.56, cz - 0.34, cz + 0.34, '#1b1d22', '#262a32', '#121418', w, h));
      });

      allFaces.sort((a, b) => b.depth - a.depth);
      allFaces.forEach((f) => {
        ctx.beginPath();
        ctx.moveTo(f.pts[0][0], f.pts[0][1]);
        for (let i = 1; i < f.pts.length; i++) ctx.lineTo(f.pts[i][0], f.pts[i][1]);
        ctx.closePath();
        ctx.fillStyle = f.col;
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.14)';
        ctx.lineWidth = 0.7;
        ctx.stroke();
      });

      // Helper label
      ctx.fillStyle = cs.getPropertyValue('--text-subtle').trim() || '#8C8275';
      ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'right';
      ctx.fillText('Drag to rotate · 3D preview', w - 12, h - 10);
    }

    return {
      setVehicle(id, livery) {
        activeVehicle = vehicleById(id);
        activeLivery = Object.assign(getLivery(activeVehicle.id), livery || {});
      },
      start() {
        if (running) return;
        running = true;
        frame();
      },
      stop() {
        running = false;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
      }
    };
  }

  KD.Vehicles = {
    VEHICLES,
    PAINT_SWATCHES,
    ACCENT_SWATCHES,
    RIMS,
    SPOILERS,
    vehicleById,
    getLivery,
    computeUnlocked,
    renderVehicleSvg,
    createShowroom
  };
})(window.KeyDrift);
