/* The 3D cats. One skeleton, many breeds: head, ears, body, legs and tail are sculpted from each breed's own numbers, then painted.
   o = Models.cat(breed, helper) → { g, body, head, er (ears), ey, ar, lg, pose, sc, sq, lean, top, name }; Models.catFrame(o, dt) moves it. */
(function (G) {
  'use strict';
  var Ga = G.Gaji, T = G.THREE, X = Ga.Models; if (!T || !X) return;
  var K = X.kit, PI = Math.PI, abs = Math.abs, max = Math.max, min = Math.min, sqrt = Math.sqrt, sm = K.sm, ell = K.ell, cap = K.cap, smin = K.smin, smax = K.smax, mix = K.mix, rgb = K.rgb, mesh = K.mesh, once = K.once, std = K.std;
  var GREEN = ['#D8F27A', '#6FA82E', '#2F5A12'], AMBER = ['#FFE08A', '#E09A22', '#7A4708'], BLUE = ['#C8F0FF', '#3FA2E8', '#12457F'], COPPER = ['#FFC46A', '#D8701E', '#6E2C08'], YELLOW = ['#FFF6A0', '#E8C824', '#7A6208'];
  /* hw/hh head width/height, ck cheeks, mz how far the muzzle sticks out, ear [height, width, tilt], bw body width, leg length, tail [length, thickness, fluff], fluff = tufts and ruff
     coat: base, dark, white, plus how the colours are laid: tabby, points, patches (big blobs), socks, bib */
  var B = X.BREEDS = [
    { name: 'Kucing kampung', hw: 1, hh: 1, ck: 1, mz: 0, ear: [1, 1, 0], bw: 1, leg: 1, tail: [0.62, 0.95, 0], kink: 1, iris: GREEN, base: 0xee8420, dark: 0xa3420c, white: 0xfff1dd, tabby: 1, bib: 1, socks: 1 },
    { name: 'Tuxedo', hw: 1, hh: 1, ck: 1.02, mz: 0, ear: [1.02, 0.95, 0], bw: 0.96, leg: 1, tail: [1.05, 0.85, 0], iris: YELLOW, base: 0x35353f, dark: 0x1f1f27, white: 0xf6f6f6, bib: 1, socks: 1 },
    { name: 'Munchkin', hw: 1.04, hh: 0.98, ck: 1.06, mz: 0, ear: [0.92, 1, -0.05], bw: 1.06, leg: 0.42, tail: [0.95, 1.05, 0.3], iris: GREEN, base: 0xfbf3e6, dark: 0x3c343c, white: 0xffffff, patch: [0xe8862e, 0x3f373f] },
    { name: 'Persian', hw: 1.12, hh: 0.98, ck: 1.14, mz: -0.055, flat: 1, ear: [0.62, 0.92, -0.32], bw: 1.16, leg: 0.72, tail: [0.8, 1.75, 1], fluff: 1.15, iris: COPPER, base: 0xf7e6cb, dark: 0xe3bb84, white: 0xfffaf0, shade: 1 },
    { name: 'Siamese', hw: 0.92, hh: 0.96, ck: 0.84, mz: 0.045, ear: [1.22, 1.16, -0.2], bw: 0.82, leg: 1.14, tail: [1.2, 0.68, 0], iris: BLUE, base: 0xf0dfc4, dark: 0x4a2f24, white: 0xf0dfc4, points: 1 },
    { name: 'Scottish Fold', hw: 1.08, hh: 1.04, ck: 1.1, mz: -0.01, ear: [1, 1, 0], fold: 1, bw: 1.08, leg: 0.86, tail: [0.9, 1.15, 0.3], iris: AMBER, big: 1.12, base: 0x93a0b4, dark: 0x5d6a80, white: 0xdfe5ee, tabby: 0.55 },
    { name: 'Sphynx', hw: 0.9, hh: 0.95, ck: 0.88, mz: 0.02, ear: [1.4, 1.3, -0.28], bw: 0.88, leg: 1.06, tail: [1.15, 0.5, 0], bald: 1, iris: BLUE, big: 1.06, base: 0xe9b39c, dark: 0xc47f6c, white: 0xf6cfbd, bib: 0.6 },
    { name: 'Maine Coon', hw: 1.04, hh: 1, ck: 1.04, mz: 0.03, ear: [1.24, 0.98, 0.04], tuft: 1, bw: 1.14, leg: 1.08, tail: [1.25, 1.9, 1], fluff: 1, sc: 1.1, iris: GREEN, base: 0xa8764a, dark: 0x5a3820, white: 0xf6e4cc, tabby: 1, bib: 1 }
  ];

  /* ---------- shapes ---------- */
  function headF(P) {
    var w = P.hw, h = P.hh, c = P.ck, m = P.mz, f = P.fluff || 0, my = P.flat ? 0.1 : 0.075, eg = P.big || 1;
    return function (x, y, z) {
      var a = abs(x), d = ell(a, y, z, 0, 0.25, 0, 0.55 * w, 0.44 * h, 0.43); d = smin(d, ell(a, y, z, 0.25 * w, 0.09, 0.12, 0.29 * c, 0.22 * c, 0.28), 0.14);
      if (f) { d = smin(d, cap(a, y, z, [0.42 * w, 0.12, 0.02], [0.7 * w, -0.06, -0.02], 0.15, 0.015), 0.09); d = smin(d, cap(a, y, z, [0.38 * w, 0.0, 0.05], [0.55 * w, -0.2, 0.02], 0.15, 0.015), 0.09); }
      d = smin(d, ell(a, y, z, 0.085, my, 0.375 + m, 0.125, 0.098, 0.105), 0.055); d = smin(d, ell(a, y, z, 0, my - 0.105, 0.33 + m, 0.1, 0.06, 0.08), 0.05);
      if (P.bald) d += 0.011 * Math.sin(y * 62) * sm(0.4, 0.5, y) * sm(0, 0.15, z) + 0.008 * Math.sin((a + y) * 58) * sm(0.38, 0.46, a);
      return smax(d, -ell(a, y, z, 0.215, 0.245, 0.47, 0.13 * eg, 0.15 * eg, 0.09), 0.05);
    };
  }
  function earF(P) {
    var h = P.ear[0], w = P.ear[1];
    if (P.fold) return function (x, y, z) { var d = ell(x, y, z, 0.0, 0.0, 0.0, 0.2, 0.17, 0.12); return smin(d, cap(x, y, z * 1.5, [0.0, 0.12, 0.05], [0.06, -0.01, 0.25], 0.12, 0.045), 0.05); };
    return function (x, y, z) { var q = z * 1.7, d = cap(x, y, q, [0, 0, 0], [0.14, 0.38 * h, 0], 0.215 * w, 0.035); if (P.tuft) d = smin(d, cap(x, y, q, [0.13, 0.36 * h, 0], [0.18, 0.36 * h + 0.16, 0], 0.035, 0.006), 0.03); return smax(d, -cap(x, y, (z - 0.155) * 1.7, [0.01, 0.02, 0], [0.115, 0.3 * h, -0.14], 0.145 * w, 0.045), 0.025); };
  }
  function bodyF(P) {
    var w = P.bw, f = P.fluff || 0;
    return function (x, y, z) { var a = abs(x), d = ell(a, y, z, 0, 0.55, 0, 0.33 * w, 0.4, 0.28 * w); d = smin(d, ell(a, y, z, 0, 0.32, -0.01, 0.37 * w, 0.27, 0.33 * w), 0.2); d = smin(d, ell(a, y, z, 0.19 * w, 0.27, 0.02, 0.19, 0.2, 0.22), 0.08);
      if (f) { var t = Math.atan2(x, z), r = ell(a, y, z, 0, 0.72, 0.05, 0.4, 0.24, 0.37); d = smin(d, r - 0.035 * abs(Math.sin(t * 5.5)) * sm(0.8, 0.56, y), 0.07); }
      if (P.bald) d += 0.009 * Math.sin(y * 48) * sm(0.55, 0.65, y); return d; };
  }
  function legF(x, y, z) { var d = cap(x, y, z, [0, 0.02, 0], [0, -0.14, 0.01], 0.13, 0.108); d = smin(d, ell(x, y, z, 0, -0.195, 0.07, 0.128, 0.078, 0.17), 0.07); d += 0.016 * sm(0.014, 0, abs(abs(x) - 0.042)) * sm(0.13, 0.2, z); return smax(d, -0.262 - y, 0.02); }
  function armF(x, y, z) { var d = cap(x, y, z, [0, 0, 0], [0, -0.28, 0], 0.112, 0.088); d = smin(d, ell(x, y, z, 0, -0.34, 0.015, 0.112, 0.1, 0.122), 0.06); return d + 0.014 * sm(0.013, 0, abs(abs(x) - 0.037)) * sm(-0.35, -0.4, y) * sm(-0.02, 0.04, z); }

  /* ---------- colours ---------- */
  var HEADP = [[0.36, 0.42, 0.1, 0.27, 0], [-0.34, 0.46, 0.02, 0.29, 1], [0.05, 0.4, -0.38, 0.24, 0]], BODYP = [[0.28, 0.5, -0.12, 0.23, 0], [-0.26, 0.34, -0.2, 0.24, 1], [-0.3, 0.66, 0.05, 0.15, 0], [0.12, 0.25, -0.3, 0.18, 1]];
  function blobs(P, L, x, y, z, c) { L.forEach(function (q) { var d = Math.hypot(x - q[0], y - q[1], z - q[2]) + 0.03 * Math.sin(x * 17 + y * 13); c = mix(c, rgb(P.patch[q[4]]), sm(q[3], q[3] - 0.035, d)); }); return c; }
  function headPaint(P) {
    var base = rgb(P.base), dark = rgb(P.dark), white = rgb(P.white), eg = P.big || 1;
    return function (x, y, z) {
      var a = abs(x), c = base, w, j = (K.noise(Math.round(x * 60), Math.round(y * 24), Math.round(z * 60)) - 0.5) * (P.bald ? 0.02 : 0.05);
      if (P.tabby) { w = sm(0.042, 0.022, abs(a - 0.13 - (y - 0.45) * 0.25)) * sm(0.4, 0.47, y) * sm(-0.3, -0.1, z); w = max(w, sm(0.044, 0.024, a) * sm(0.44, 0.52, y)); [0.02, 0.15].forEach(function (q) { w = max(w, sm(0.036, 0.018, abs(y - q - (a - 0.45) * 0.35)) * sm(0.38, 0.45, a) * sm(0.5, 0.3, z)); }); c = mix(c, dark, w * 0.92 * P.tabby); }
      if (P.patch) c = blobs(P, HEADP, x, y, z, c);
      if (P.shade) c = mix(c, dark, sm(0.34, 0.6, y) * 0.55);
      if (P.points) c = mix(c, dark, sm(0.05, -0.07, ell(a, y, z, 0, 0.16, 0.38, 0.33, 0.27, 0.26)) * 0.94);
      if (P.bib || P.patch || P.shade || P.tabby) { w = sm(0.05, -0.05, ell(a, y, z, 0, 0.03, 0.36, 0.24, 0.15, 0.24)); if (P.bib === 1) w = max(w, sm(0.05, 0.02, a + (y - 0.2) * 0.14) * sm(0.48, 0.3, y) * sm(0.2, 0.3, z)); c = mix(c, white, w); }
      c = mix(c, rgb(0xf58a80), sm(0.1, 0.02, Math.hypot(a - 0.36, (y - 0.09) * 1.3)) * sm(0.1, 0.25, z) * (P.points ? 0.1 : 0.45));
      c = mix(c, [0.03, 0.015, 0.012], sm(0.012, -0.002, ell(a, y, z, 0.215, 0.245, 0.38, 0.12 * eg, 0.146 * eg, 0.11)) * 0.9); return [c[0] * (1 + j), c[1] * (1 + j), c[2] * (1 + j)];
    };
  }
  function earPaint(P, side) { var base = rgb(P.patch ? P.patch[side > 0 ? 0 : 1] : P.points ? P.dark : P.shade ? P.dark : P.base), dark = rgb(P.dark), pink = rgb(P.points ? 0x8a5a50 : P.bald ? 0xf09a8c : 0xf09aa0), h = P.ear[0]; return function (x, y, z) { var c = mix(base, dark, P.tuft || P.tabby ? sm(0.24 * h, 0.36 * h, y) * 0.7 : 0); return P.fold ? c : mix(c, pink, sm(0.014, -0.004, cap(x, y, (z - 0.155) * 1.7, [0.01, 0.02, 0], [0.115, 0.3 * h, -0.14], 0.145 * P.ear[1], 0.045))); }; }
  function bodyPaint(P) { var b = rgb(P.base), d = rgb(P.dark), w = rgb(P.white); return function (x, y, z) { var a = abs(x), c = b; if (P.tabby) c = mix(c, d, sm(0.034, 0.014, abs((y + a * 0.25) % 0.17 - 0.085)) * max(sm(0.17, 0.26, a), sm(0.05, -0.05, z)) * 0.9 * P.tabby); if (P.patch) c = blobs(P, BODYP, x, y, z, c); if (P.shade) c = mix(c, d, sm(0.1, -0.2, z) * 0.45); if (P.points) return mix(c, d, sm(0.34, 0.1, y) * 0.4 + sm(0, -0.3, z) * 0.2); return mix(c, w, sm(0.05, -0.05, ell(a, y, z, 0, P.fluff ? 0.62 : 0.5, 0.32, 0.23, P.fluff ? 0.27 : 0.37, 0.22)) * (P.bib || 1)); }; }
  function limbPaint(P, cut, n) { var base = P.patch && n % 2 ? rgb(P.patch[n > 1 ? 0 : 1]) : rgb(P.base), dark = rgb(P.dark), white = rgb(P.points ? P.dark : P.white), all = P.socks || P.points || P.patch || P.fluff; return function (x, y, z) { var c = base; if (P.tabby) c = mix(c, dark, sm(0.024, 0.012, abs((y + 0.4) % 0.12 - 0.06)) * sm(0.03, -0.05, z) * 0.85 * P.tabby); return mix(c, white, all ? sm(cut + (P.points ? 0.12 : 0.03), cut - 0.02, y + (z > 0 ? 0 : 0.03)) : 0); }; }
  function eyeTex(I) { return K.cv(128, 128, function (x) {
    x.scale(0.5, 0.5); var g = x.createRadialGradient(128, 150, 20, 128, 128, 118); g.addColorStop(0, I[0]); g.addColorStop(0.62, I[1]); g.addColorStop(1, I[2]); x.fillStyle = '#0d0709'; x.fillRect(0, 0, 256, 256); x.fillStyle = g; x.beginPath(); x.ellipse(128, 130, 112, 114, 0, 0, 7); x.fill();
    x.fillStyle = '#0a0608'; x.beginPath(); x.ellipse(128, 130, 60, 84, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(94, 84, 32, 36, -0.3, 0, 7); x.fill(); x.globalAlpha = 0.85; x.beginPath(); x.ellipse(164, 174, 16, 18, 0, 0, 7); x.fill();
    x.globalAlpha = 0.5; x.lineWidth = 26; x.strokeStyle = '#000'; x.beginPath(); x.arc(128, 150, 130, 3.4, 6.02); x.stroke(); }); }

  /* ---------- putting one together ---------- */
  X.cat = function (k) {
    var n = ((k % B.length) + B.length) % B.length, P = B[n], id = 'b' + n, by = -0.262 * (1 - P.leg), g = new T.Group(), body = new T.Group(), head = new T.Group(), HF = once('hf' + id, function () { return headF(P); });
    var o = { g: g, body: body, head: head, breed: n, name: P.name, pose: 'idle', ph: k * 1.7, sq: 0, lean: 0, sc: P.sc || 1, by: by, flat: 0, top: 0.98 + 0.25 + 0.43 * P.hh + by, hd: true };
    var fur = once('fur' + id, function () { return K.paintMat(P.bald ? 0.55 : 0.82, P.base, 0.2); }), ink = once('ink', function () { return std(0x4a2320, 0.5); }), hair = once('wh', function () { return std(P.points || n === 1 ? 0xffffff : 0xffffff, 0.4, 0, { emissive: K.lin(0x555555) }); });
    g.add(body); mesh(once('cb' + id, function () { return K.net(bodyF(P), [-0.58, -0.06, -0.52], [0.58, 1.05, 0.56], 0.028, bodyPaint(P)); }), fur, body);
    head.position.set(0, 0.98, 0.03); body.add(head); mesh(once('ch' + id, function () { return K.net(HF, [-0.86, -0.28, -0.5], [0.86, 0.76, 0.6], 0.0215, headPaint(P)); }), fur, head);
    o.er = [-1, 1].map(function (s) { var e = new T.Group(), f = new T.Group(); e.position.set(s * (P.fold ? 0.3 : 0.31) * P.hw, (P.fold ? 0.56 : 0.5) * P.hh, -0.03); f.scale.x = s; f.rotation.z = s * P.ear[2] * -1; f.position.y = 0; mesh(once('ce' + id + (P.patch ? s : ''), function () { return K.net(earF(P), [-0.32, -0.3, -0.2], [0.44, 0.38 * P.ear[0] + 0.32, 0.28], 0.019, earPaint(P, s)); }), fur, f); e.add(f); head.add(e); return e; });
    var eyeM = once('ey' + P.iris[0], function () { var t = eyeTex(P.iris); return new T.MeshStandardMaterial({ map: t, roughness: 0.15, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.22 }); }), eg = P.big || 1;
    o.ey = [-1, 1].map(function (s) { var e = new T.Group(); e.position.set(s * 0.215, 0.245, 0.35); e.rotation.y = s * 0.14; if (P.points) e.rotation.z = s * 0.28; var b = mesh(K.EYE, eyeM, e); b.scale.set(0.118 * eg, 0.142 * eg * (P.points ? 0.86 : 1), 0.082); head.add(e); return e; });
    o.lid = [-1, 1].map(function (s) { var e = new T.Group(); e.position.set(s * 0.215, 0.24, 0.345); e.rotation.y = s * 0.2; K.ball(0.14 * eg, 0.158 * eg, 0.082, once('lid' + id, function () { return std(P.points ? P.dark : P.base, 0.8); }), 0, 0, 0, e); K.string([[-0.085 * eg, 0.0, 0.066], [-0.045 * eg, -0.045, 0.082], [0.045 * eg, -0.045, 0.082], [0.085 * eg, 0.0, 0.066]], 0.013, ink, e, 8); e.visible = false; head.add(e); return e; });
    var ny = P.flat ? 0.185 : 0.15, nz = K.front(HF, 0, ny - 0.015); mesh(once('cn', function () { return K.net(function (x, y, z) { var a = abs(x); return smin(ell(a, y, z, 0.026, 0.012, 0, 0.034, 0.024, 0.03), ell(a, y, z, 0, -0.014, 0, 0.024, 0.022, 0.028), 0.025); }, [-0.09, -0.06, -0.05], [0.09, 0.06, 0.05], 0.012); }), P.points ? once('nose2', function () { return std(0x24140f, 0.28); }) : once('nose', function () { return std(0xe8677a, 0.28); }), head, 0, ny, nz + 0.012);
    var dy = P.flat ? 0.026 : 0, at = function (x, y) { return [x, y + dy, K.front(HF, x, y + dy) + 0.005]; }; K.string([at(0, 0.128), at(0, 0.1), at(0, 0.072)], 0.0095, ink, head, 5); [-1, 1].forEach(function (s) { K.string([at(0, 0.074), at(s * 0.03, 0.048), at(s * 0.075, 0.044), at(s * 0.115, 0.068)], 0.0095, ink, head, 8);
      if (!P.bald) [0.1, 0.05].forEach(function (y, i) { var p = at(s * 0.15, y); K.string([p, [s * 0.36, y + 0.03 - i * 0.04, p[2] - 0.03], [s * (0.6 + (P.fluff ? 0.12 : 0)), y + 0.05 - i * 0.11, p[2] - 0.14]], 0.0085, hair, head, 6).castShadow = false; }); });
    o.jaw = new T.Group(); o.jaw.position.set(0, 0.035 + dy, K.front(HF, 0, 0.035 + dy) - 0.012); K.ball(0.052, 0.05, 0.022, once('mouth', function () { return std(0x5c1420, 0.6); }), 0, 0, 0, o.jaw); K.ball(0.034, 0.024, 0.016, once('tongue', function () { return std(0xf07f8c, 0.4); }), 0, -0.018, 0.013, o.jaw); o.jaw.scale.setScalar(0.001); head.add(o.jaw);
    var limb = function (key, F, lo, hi, cut, i, x, y, len) { var l = new T.Group(), m = mesh(once(key + id + (P.patch ? i : ''), function () { return K.net(F, lo, hi, 0.0195, limbPaint(P, cut, i)); }), fur, l); m.scale.y = len; l.position.set(x, y, 0.02); body.add(l); return l; };
    o.lg = [-1, 1].map(function (s, i) { return limb('cl', legF, [-0.17, -0.3, -0.18], [0.17, 0.19, 0.28], -0.12, i, s * 0.17 * P.bw, 0.26, P.leg); }); o.ar = [-1, 1].map(function (s, i) { return limb('ca', armF, [-0.16, -0.48, -0.16], [0.16, 0.15, 0.18], -0.24, i + 2, s * 0.29 * P.bw, 0.74, P.leg < 0.6 ? 0.8 : 1); });
    /* collar and bell */
    if (!P.fluff) { var cl = mesh(once('colG', function () { return new T.TorusGeometry(0.272, 0.034, 8, 28); }), once('col' + (n % 4), function () { return std([0xc9242f, 0x2f7fd6, 0x2fa66a, 0x8a49c8][n % 4], 0.42); }), body, 0, 0.765, 0.02); cl.rotation.x = PI / 2 + 0.16; cl.scale.y = 0.95; }
    o.bell = new T.Group(); o.bell.position.set(0, 0.685, P.fluff ? 0.42 : 0.315); K.ball(0.062, 0.062, 0.062, once('au', function () { return std(0xffc53a, 0.22, 1); }), 0, 0, 0, o.bell); body.add(o.bell);
    /* tail: one bendy tube */
    var R = 20, S = 8, tg = new T.BufferGeometry(), tp = new Float32Array(R * S * 3), tn = new Float32Array(R * S * 3), tc = new Float32Array(R * S * 3), ti = [], i, j, cb = rgb(P.base), cd = rgb(P.dark), cw = rgb(P.white); for (i = 0; i < R; i++) for (j = 0; j < S; j++) { var t = i / (R - 1), c = mix(cb, cd, P.tabby ? sm(0.35, 0.65, abs(t * 5 % 1 - 0.5) * 2) * 0.85 * P.tabby : P.points ? sm(0.1, 0.4, t) : P.shade ? 0.3 + t * 0.4 : 0); if (P.patch) c = t > 0.5 ? rgb(P.patch[0]) : rgb(P.patch[1]); if (P.bib && !P.bald && !P.tuft) c = mix(c, cw, sm(0.8, 0.88, t)); tc.set(c, (i * S + j) * 3); if (i < R - 1) { var a = i * S + j, b = i * S + (j + 1) % S; ti.push(a, a + S, b, b, a + S, b + S); } }
    tg.setIndex(ti); tg.setAttribute('position', new T.BufferAttribute(tp, 3)); tg.setAttribute('normal', new T.BufferAttribute(tn, 3)); tg.setAttribute('color', new T.BufferAttribute(tc, 3)); o.tail = mesh(tg, fur, body); o.tail.frustumCulled = false; o.curl = 0;
    var LEN = P.tail[0], TH = P.tail[1], FL = P.tail[2];
    o.wag = function (p) { var Q = [], i, j, wg = o.calm ? 0.35 : 1; for (i = 0; i < R; i++) { var u = i / (R - 1) * 7 * LEN, w = Math.sin(p * 1.2 - u * 0.5) * u * 0.036 * wg; if (P.kink) w += sm(3.1, 4.2, u) * 0.16; Q.push([w + o.curl * Math.sin(u / 7 * 2.6) * 0.62, (0.27 + u * u * 0.0145 + u * 0.03) * (1 - o.curl) + o.curl * 0.09, -0.24 - u * 0.082 + u * u * 0.0052 + o.curl * u * u * 0.014]); } for (i = 0; i < R; i++) { var a = Q[max(0, i - 1)], b = Q[min(R - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = sqrt(dx * dx + dy * dy + dz * dz) || 1, t = i / (R - 1), r = (0.075 + 0.014 * Math.sin(t * PI)) * (FL ? 0.6 + (TH - 0.6) * Math.sin(Math.min(1, t * 1.15) * PI * 0.62) : TH) * (t > 0.87 ? sqrt(max(0, 1 - Math.pow((t - 0.87) / 0.13, 2))) : 1); if (FL > 0.8) r *= 1 + 0.1 * (i % 3 - 1); dx /= l; dy /= l; dz /= l; for (j = 0; j < S; j++) { var h = j / S * 2 * PI, ca = Math.cos(h), sa = Math.sin(h), q = (i * S + j) * 3, nx = ca, ny = -sa * dz, nz = sa * dy; tn[q] = nx; tn[q + 1] = ny; tn[q + 2] = nz; tp[q] = Q[i][0] + nx * r; tp[q + 1] = Q[i][1] + ny * r; tp[q + 2] = Q[i][2] + nz * r; } } tg.attributes.position.needsUpdate = tg.attributes.normal.needsUpdate = true; };
    o.pen = new T.Group(); mesh(new T.CylinderGeometry(0.05, 0.05, 0.4, 10), once('penR', function () { return std(0xe0303c, 0.3); }), o.pen); mesh(new T.CylinderGeometry(0.02, 0.048, 0.09, 10), ink, o.pen, 0, 0.24, 0); o.pen.position.set(0, -0.36, 0.1); o.pen.rotation.x = PI / 2 + 0.5; o.pen.visible = false; o.ar[1].add(o.pen);
    o.wag(0); return o;
  };

  /* ---------- poses ---------- */
  var SPEED = { run: 17, carry: 11, cheer: 12, push: 9, dance: 9, sleep: 1.6, loaf: 2, walk: 9, groom: 7, eat: 9, bat: 13, held: 5, roll: 6, yawn: 2.4 };
  X.catFrame = function (o, dt) {
    o.ph += dt * 0.001 * (SPEED[o.pose] || 4); var p = o.ph, s = Math.sin(p), c = Math.cos(p), P = o.pose, B = o.body, A = o.ar, L = o.lg, H = o.head, y = 0, blink = (p * 0.7 + 1) % 5 < 0.16 ? 0.08 : 1, jaw = 0, flat = 0, curl = 0, legs = true;
    B.rotation.set(0, 0, 0); B.scale.set(1, 1, 1); H.rotation.set(0, 0, 0); H.position.set(0, 0.98, 0.03); A[0].rotation.set(0, 0, -0.2); A[1].rotation.set(0, 0, 0.2); L[0].rotation.set(0, 0, 0); L[1].rotation.set(0, 0, 0);
    if (P === 'run') { y = abs(s) * 0.13; B.rotation.x = 0.3; L[0].rotation.x = s * 1.1; L[1].rotation.x = -s * 1.1; A[0].rotation.x = -s * 1.2; A[1].rotation.x = s * 1.2; H.rotation.x = -0.2; flat = 0.25; }
    else if (P === 'walk') { y = abs(s) * 0.045; B.rotation.z = s * 0.045; L[0].rotation.x = s * 0.62; L[1].rotation.x = -s * 0.62; A[0].rotation.x = -s * 0.5; A[1].rotation.x = s * 0.5; H.rotation.z = -s * 0.05; }
    else if (P === 'held') { A[0].rotation.set(-0.25, 0, -1.35 + s * 0.06); A[1].rotation.set(-0.25, 0, 1.35 - s * 0.06); L[0].rotation.x = -0.35 + s * 0.28; L[1].rotation.x = -0.35 - s * 0.28; B.scale.y = 1.07; flat = 0.55; H.rotation.x = 0.08; }
    else if (P === 'eat') { B.rotation.x = 0.5; A[0].rotation.x = A[1].rotation.x = -0.75; H.rotation.x = 0.22 + max(0, s) * 0.3; jaw = max(0, -s) * 0.9; blink = 0.6; }
    else if (P === 'bat') { B.rotation.x = 0.16; A[0].rotation.set(-1.3 - max(0, s) * 1.1, 0, 0.1); A[1].rotation.set(-1.3 - max(0, -s) * 1.1, 0, -0.1); H.rotation.x = -0.05; y = abs(s) * 0.03; }
    else if (P === 'roll') { B.rotation.z = 1.32 + Math.sin(p * 0.5) * 0.2; y = 0.32; A[0].rotation.set(-1.2 + s * 0.5, 0, -0.3); A[1].rotation.set(-1.2 - s * 0.5, 0, 0.3); L[0].rotation.x = -0.9 + c * 0.45; L[1].rotation.x = -0.9 - c * 0.45; jaw = 0.5; }
    else if (P === 'yawn') { var yw = max(0, s); B.scale.y = 1 + yw * 0.09; H.rotation.x = -0.42 * yw; jaw = yw * 1.7; if (yw > 0.3) blink = 0.06; A[0].rotation.set(0.3 * yw, 0, -0.2 - yw * 0.9); A[1].rotation.set(0.3 * yw, 0, 0.2 + yw * 0.9); flat = yw * 0.6; }
    else if (P === 'groom') { y = -0.115 * (o.lg[0].children[0].scale.y); L[0].rotation.set(-1.25, 0, -0.3); L[1].rotation.set(-1.25, 0, 0.3); A[0].rotation.set(-0.42, 0, 0.12); A[1].rotation.set(-2.2 + s * 0.22, 0, -0.42); H.rotation.set(0.16 + s * 0.1, 0.1, 0.2); jaw = max(0, s) * 0.7; blink = 0.4; }
    else if (P === 'carry' || P === 'up') { var m = P === 'carry' ? 1 : 0; A[0].rotation.set(0.1, 0, -2.62 + s * 0.02); A[1].rotation.set(0.1, 0, 2.62 - s * 0.02); L[0].rotation.x = s * 0.75 * m; L[1].rotation.x = -s * 0.75 * m; y = m ? abs(s) * 0.05 : 0; flat = 1; }
    else if (P === 'push') { B.rotation.x = 0.45; A[0].rotation.x = A[1].rotation.x = -1.75; L[0].rotation.x = s * 0.8 - 0.2; L[1].rotation.x = -s * 0.8 - 0.2; H.rotation.x = -0.35; flat = 0.4; }
    else if (P === 'cheer') { y = abs(s) * 0.3; A[0].rotation.set(-0.5, 0, -1.95 + c * 0.35); A[1].rotation.set(-0.5, 0, 1.95 - c * 0.35); L[0].rotation.x = c * 0.4; L[1].rotation.x = -c * 0.4; jaw = 1; }
    else if (P === 'dance') { B.rotation.z = s * 0.16; y = abs(c) * 0.1; A[0].rotation.set(-0.6, 0, -1.3 + s * 0.8); A[1].rotation.set(-0.6, 0, 1.3 + s * 0.8); L[0].rotation.x = -max(0, s) * 0.7; L[1].rotation.x = -max(0, -s) * 0.7; H.rotation.z = -s * 0.18; jaw = 0.7; }
    else if (P === 'write') { A[1].rotation.set(-2.5 + Math.sin(p * 6) * 0.13, 0, 0.1 + Math.cos(p * 5) * 0.16); A[0].rotation.set(0, 0, -0.9); H.rotation.x = -0.25; }
    else if (P === 'letter') { A[0].rotation.set(-1.05, 0, 0.12); A[1].rotation.set(-1.05, 0, -0.12); y = abs(Math.sin(p * 0.9)) * 0.03; H.rotation.set(0.05, Math.sin(p * 0.5) * 0.12, Math.sin(p * 0.6) * 0.08); }
    else if (P === 'wave') { A[1].rotation.set(-0.4, 0, 1.95 + Math.sin(p * 3.4) * 0.4); H.rotation.z = -0.12; jaw = 0.6; }
    else if (P === 'crouch') { B.scale.y = 0.8; A[0].rotation.x = A[1].rotation.x = 0.8; flat = 0.5; }
    else if (P === 'air') { A[0].rotation.set(0, 0, -2.1); A[1].rotation.set(0, 0, 2.1); L[0].rotation.x = 0.6; L[1].rotation.x = -0.5; jaw = 0.7; }
    else if (P === 'sit' || P === 'sad') { y = -0.115 * (o.lg[0].children[0].scale.y); L[0].rotation.set(-1.25, 0, -0.3); L[1].rotation.set(-1.25, 0, 0.3); A[0].rotation.set(-0.42, 0, 0.12); A[1].rotation.set(-0.42, 0, -0.12); B.scale.y = 0.97 + s * 0.008; if (P === 'sad') { H.rotation.set(0.34, Math.sin(p * 0.6) * 0.14, 0); flat = 0.8; blink = 0.55; } else H.rotation.set(0, Math.sin(p * 0.23) * 0.4 + (o.look || 0), Math.sin(p * 0.4) * 0.07); }
    else if (P === 'loaf' || P === 'sleep') { y = -0.25 + s * 0.006; legs = false; B.scale.set(1.12, 0.78, 1.18); H.position.set(0, P === 'sleep' ? 0.62 : 0.8, 0.2); A[0].rotation.set(-1.45, 0, 0.35); A[1].rotation.set(-1.45, 0, -0.35); curl = 1; if (P === 'sleep') { H.rotation.set(0.32, 0.25, 0.3); blink = 0.06; flat = 0.35; } else { blink = min(blink, 0.6); H.rotation.y = Math.sin(p * 0.35) * 0.25; } }
    else { y = s * 0.008; H.rotation.z = Math.sin(p * 0.6) * 0.06; H.rotation.y = o.look || 0; }
    B.position.y = y + (legs ? o.by : 0); L[0].visible = L[1].visible = legs; o.curl += (curl - o.curl) * min(1, dt * 0.008); o.flat += (flat - o.flat) * min(1, dt * 0.012);
    var tw = (p * 0.31) % 3 < 0.12 ? 0.22 : 0; o.er[0].rotation.z = o.flat * 1.05 + tw; o.er[1].rotation.z = -o.flat * 1.05; o.er[0].rotation.x = o.er[1].rotation.x = -o.flat * 0.35;
    o.jaw.scale.setScalar(max(0.001, jaw)); o.bell.rotation.z = s * 0.25; o.sq *= Math.pow(0.988, dt); var q = 1 - o.sq * 0.35; o.g.scale.set(o.sc / sqrt(q), o.sc * q, o.sc / sqrt(q)); var shut = blink < 0.3; o.ey.forEach(function (e) { e.scale.y = blink; e.visible = !shut; }); o.lid.forEach(function (e) { e.visible = shut; }); o.pen.visible = !!o.marker; o.calm = P === 'sleep'; o.wag(p); o.g.rotation.z = o.lean;
  };
})(window);
