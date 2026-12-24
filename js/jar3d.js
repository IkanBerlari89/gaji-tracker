/* The money room on Home: a full-page 3D scene in the pixel look (engine.js draws it).
   Left: a glass jar with marker writing = one half. Right, in its own corner: a treasure chest with a sign = the whole month. The camera walks between them, zooms and pans.
   Money falls in from above with comic lettering; money lost goes up in smoke. The cats who live here are in pets.js.
   It only shows what it is given: Jar.show(data, dataOfTheOtherPlace), Jar.ceremony(...). Pay rules live elsewhere.
   data = { id, top, total, normal, ot, h: OT hours, otH, otRm, x2H, x2Rm, month, list: [{ k: key, t: 'silver'|'half'|'bronze'|'gold'|'ruby'|'bar' }] } */
(function (G) {
  'use strict';
  var Ga = G.Gaji, U = Ga.U, T = G.THREE, X = Ga.Models, Eng = Ga.Eng, K = X && X.kit, J = { speed: 1 }, P = Ga.Pets;
  var CX = Ga.Room ? Ga.Room.TX : 14, CSC = 0.94, H1 = 2.85, R1 = 1.45, UNIT = 67.2, PI = Math.PI, E = Eng.ease, TAN = Math.tan(14 * PI / 180);
  var root, LJ, LC, tag, note, fx, scene, cam, small, chest, ray, wall, W = 0, H = 0, tick = 0, key, reduced = false, seq = 0, busy = false, D = { half: null, month: null }, mode = 'half', queued = null;
  var tweens = [], rot = 0, rotOn = 'half', spin = 0, down = null, ptrs = {}, pinch = 0, show = 0, stage = 0, trip = null, zm = 1, ox = 0, oy = 0, d0 = 13, cats = [], hold = null, base = null, demoed = false, loose = null, shake = 0, clock = 0, parts = [], stars = [], smokes = [], see = null, free = null, ptr = { x: 0, y: 0, sx: 0, sy: 0 }, pace = 1, prepped = false;
  function hash(n) { var x = Math.sin(n * 91.7 + 13.1) * 43758.5; return x - Math.floor(x); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function dim(v) { Eng.pix.u.dm.value = v; if (Ga.Wall) Ga.Wall.dim(v); }
  function tw(ms, fn, ease, delay) { return new Promise(function (res) { tweens.push({ t: -(delay || 0), ms: Math.max(1, ms), fn: fn, e: ease || E.io, res: res }); }); }
  /* like tw, but it survives an interrupted jar scene (used by the postman) */
  function ktw(ms, fn, ease, delay) { var p = tw(ms, fn, ease, delay); tweens[tweens.length - 1].keep = true; return p; }
  function wait(ms) { return tw(ms, function () {}); }
  function $(id) { return document.getElementById(id); }

  /* ---------- where things rest ---------- */
  function slotJar(i) {
    var per = 7, L = Math.floor(i / per), k = i % per, r = k ? 0.92 : 0, a = k ? (k - 1) / 6 * 6.283 + L * 0.47 : L, j = hash(i + 3), q = hash(i + 57); r = Math.max(0, r - q * 0.12);
    return { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 0.26 + L * 0.2 + j * 0.05, rx: (j - 0.5) * 0.62, rz: (q - 0.5) * 0.62, ry: a + j };
  }
  function slotChest(i) {
    var j = hash(i + 3), q = hash(i + 57), L, k, cap = 15;
    if (i < 60) { L = Math.floor(i / cap); k = i % cap; return { x: (k % 5 - 2) * 0.56 + (j - 0.5) * 0.16, z: (Math.floor(k / 5) - 1) * 0.54 + (q - 0.5) * 0.12, y: 0.52 + L * 0.21 + j * 0.05, rx: (j - 0.5) * 0.7, rz: (q - 0.5) * 0.7, ry: j * 6 }; }
    var n = i - 60, cs = [8, 6, 4, 3], y = 1.4; for (L = 0; L < 4; L++) { if (n < cs[L]) { var a = n / cs[L] * 6.283 + L; return { x: Math.cos(a) * (1.02 - L * 0.24), z: Math.sin(a) * (0.55 - L * 0.12), y: y + L * 0.2 + j * 0.05, rx: (j - 0.5) * 0.8, rz: (q - 0.5) * 0.8, ry: a }; } n -= cs[L]; }
    return { x: (n % 2 ? 1 : -1) * (1.95 + j * 0.45), z: 0.7 + q * 0.9, y: 0.09 + Math.floor(n / 14) * 0.15, rx: 0, rz: 0, ry: j * 6 };   // a full chest spills on the table
  }
  /* bars always lie on top of the coins, where you can see them */
  function slotBar(i, coins, isChest) { var top = 0.3 + (coins ? (isChest ? slotChest(coins - 1).y : slotJar(coins - 1).y) : 0.02), P = [[0, 0.28, 0, 0.22], [0.1, -0.46, 0, -0.18], [0.02, -0.08, 0.46, 0.5], [0, 0.1, 0.92, -0.3]][i % 4]; return { x: P[0], z: P[1], y: Math.min(top, isChest ? 2 : 2.1) + P[2] + Math.floor(i / 4) * 1.3, rx: 0.1, rz: 0.03, ry: P[3] }; }
  function layout(list, isChest) { var n = list.filter(function (c) { return c.t !== 'bar'; }).length, a = 0, b = 0; return list.map(function (c) { return c.t === 'bar' ? slotBar(b++, n, isChest) : isChest ? slotChest(a++) : slotJar(a++); }); }
  function pose(g, s) { g.position.set(s.x, s.y, s.z); g.rotation.set(s.rx, s.ry, s.rz); }
  function dress(g, t) { while (g.children.length) g.remove(g.children[0]); g.userData.t = t; g.add(X.coin(t)); g.scale.setScalar(t === 'bar' || t === 'half' ? 1 : t === 'silver' ? 1.02 : 0.9); }

  /* ---------- the month's treasure chest, with a sign behind it ---------- */
  function makeChest() {
    var g = new T.Group(), body = new T.Group(), w = 3.2, h = 1.3, d = 1.95, i, A = 0x9a5a2c, B = 0x733f1e, IN = 0x2e180b, wd = [], ir = [], lw = [], li = [], sg = [], bx = K.box, wood = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }), iron = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.95 }), Y = 0xf0b63a;
    wd.push([bx(w - 0.1, 0.12, d - 0.1), IN, 0, 0.12, 0], [bx(w, 0.1, d), B, 0, 0.05, 0]);
    for (i = 0; i < 3; i++) { var y = h / 6 + i * h / 3, bh = h / 3 - 0.035; wd.push([bx(w, bh, 0.13), i % 2 ? B : A, 0, y, d / 2], [bx(w, bh, 0.13), B, 0, y, -d / 2], [bx(0.13, bh, d), i % 2 ? A : B, w / 2, y, 0], [bx(0.13, bh, d), i % 2 ? A : B, -w / 2, y, 0]); }
    [-1.2, 1.2].forEach(function (x) { ir.push([bx(0.24, h + 0.04, 0.2), Y, x, h / 2, d / 2 + 0.01]); [0.8, 0.2].forEach(function (q) { ir.push([new T.SphereGeometry(0.06, 8, 6), 0xfff0b0, x, h * q, d / 2 + 0.13]); }); });
    ir.push([bx(w + 0.14, 0.14, 0.22), Y, 0, h, d / 2], [bx(0.22, 0.14, d), Y, w / 2, h, 0], [bx(0.22, 0.14, d), Y, -w / 2, h, 0], [bx(0.54, 0.58, 0.14), 0xffd05a, 0, h * 0.72, d / 2 + 0.1]); wd.push([bx(0.12, 0.22, 0.06), IN, 0, h * 0.66, d / 2 + 0.18], [new T.CylinderGeometry(0.09, 0.09, 0.06, 10), IN, 0, h * 0.8, d / 2 + 0.18, PI / 2]);
    K.mesh(K.merge(wd), wood, body); K.mesh(K.merge(ir), iron, body);
    /* curved lid on a hinge */
    var lid = new T.Group(); lid.position.set(0, h + 0.04, -d / 2); for (i = 0; i < 6; i++) { var a = (i + 0.5) / 6 * PI, ly = Math.sin(a) * 0.66, lz = d / 2 - Math.cos(a) * d / 2; lw.push([bx(w, 0.13, 0.55), i % 2 ? B : A, 0, ly, lz, a - PI / 2]); [-1.2, 1.2].forEach(function (x) { li.push([bx(0.24, 0.17, 0.58), Y, x, ly * 1.02, lz, a - PI / 2]); }); } [-1, 1].forEach(function (s) { lw.push([bx(0.1, 0.62, d * 0.8), B, s * (w / 2 - 0.05), 0.28, d / 2]); }); K.mesh(K.merge(lw), wood, lid); K.mesh(K.merge(li), iron, lid); body.add(lid);
    /* the sign: marker writing goes on this board */
    var sign = new T.Group(); [-1.35, 1.35].forEach(function (x) { sg.push([bx(0.18, 4.5, 0.18), B, x, 2.25, -1.55]); }); sg.push([bx(3.75, 2.15, 0.14), 0x3a2212, 0, 3.5, -1.45]); [2.42, 4.58].forEach(function (y) { sg.push([bx(3.98, 0.18, 0.24), 0xb06a36, 0, y, -1.42]); }); [-1.9, 1.9].forEach(function (x) { sg.push([bx(0.18, 2.3, 0.24), 0xb06a36, x, 3.5, -1.42]); }); K.mesh(K.merge(sg), wood, sign); body.add(sign);
    var coins = new T.Group(); body.add(coins); g.add(body); var o = { g: g, body: body, coins: coins, H: h, items: [], lab: { y: 3.52, r: 0, z: -1.35 }, mouth: h + 0.2, lid: lid, sign: sign, chest: true };
    o.open = function (t) { lid.rotation.x = -t * 1.95; }; o.open(1); return o;
  }

  /* ---------- cats: moving about ---------- */
  function face(o, dx) { o.g.rotation.y = dx > 0 ? 1.15 : dx < 0 ? -1.15 : 0; }
  function go(o, x, z, ms, p, delay) { var a = o.g.position.x, b = o.g.position.z, y = o.g.position.y; return tw(ms, function (t) { o.pose = p || 'run'; face(o, x - a); o.g.position.x = lerp(a, x, t); o.g.position.z = lerp(b, z, t); if (y && !o.y0) o.g.position.y = y * Math.max(0, 1 - t * 4); if (o.pose === 'run' && Math.random() < 0.12) puff(o.g.position.x, 0.08, o.g.position.z, 1, 0xd8c3a5, 0.4); }, E.lin, delay).then(function () { o.pose = 'idle'; o.g.rotation.y = 0; }); }
  function hop(o, x, y, z, ms, high, end) { var a = o.g.position.clone(); o.sq = 0.7; face(o, Math.abs(x - a.x) > 0.3 ? x - a.x : 0); return tw(ms, function (t) { o.pose = end === 'up' || end === 'carry' ? 'up' : 'air'; o.g.position.set(lerp(a.x, x, t), lerp(a.y, y, t) + Math.sin(t * PI) * high, lerp(a.z, z, t)); }, E.lin).then(function () { o.sq = 1; o.pose = end || 'idle'; o.g.rotation.y = 0; puff(x, y + 0.05, z, 5, 0xe8d9c0, 1); }); }
  function makeCat(b, x, y, z) { var o = X.cat(b); o.g.position.set(x, y || 0, z); scene.add(o.g); cats.push(o); return o; }
  function dropCat(o) { scene.remove(o.g); cats = cats.filter(function (q) { return q !== o; }); }
  function dayNo() { var t = U.today(); return Math.round(new Date(t.y, t.m - 1, t.d) / 864e5); }
  function say(o, t, ms) { if (!o) return; var q = project(o.g.position.x, o.g.position.y + (o.top + 0.55) * o.sc, o.g.position.z); bubble(t, q.x, q.y - 34, ms || 1700); }
  J.react = function (kind, o) {
    o = o || {}; if (!root || busy === 'ceremony') return; var bad = /^(uph|upl|early|clear|locked)$/.test(kind), ps = bad ? 'sad' : kind === 'x2' || kind === 'bigot' || o.allDone ? 'dance' : kind === 'al' || kind === 'mc' || kind === 'leave' ? 'loaf' : 'cheer';
    var c = P.react(ps, !bad, 2300); if (kind === 'locked') say(c, 'Kunci tu!', 2000);   // no words while money comes or goes: the amount is the only text
  };

  /* ---------- sparks, dust, smoke, stars ---------- */
  function puff(x, y, z, n, col, pow, big) { var g = K.once('bit', function () { return new T.BoxGeometry(0.09, 0.09, 0.09); }), mt = K.once('bitM' + col, function () { return new T.MeshBasicMaterial({ color: K.lin(col), toneMapped: false }); }); for (var i = 0; i < n; i++) { var m = new T.Mesh(g, mt), a = Math.random() * 6.283; m.position.set(x, y, z); scene.add(m); parts.push({ m: m, s: big || 1, vx: Math.cos(a) * (0.4 + Math.random()) * pow, vy: (0.6 + Math.random() * 1.6) * pow, vz: Math.sin(a) * (0.4 + Math.random()) * pow, l: 1 }); } }
  function sprite(k, draw) { return K.once(k, function () { var s = document.createElement('canvas'); s.width = s.height = 9; draw(s.getContext('2d')); var t = new T.CanvasTexture(s); t.magFilter = t.minFilter = T.NearestFilter; return t; }); }
  function star(x, y, z, sz, col) { var m = new T.Sprite(new T.SpriteMaterial({ map: sprite('starT', function (x) { x.fillStyle = '#fff'; x.fillRect(4, 0, 1, 9); x.fillRect(0, 4, 9, 1); x.fillRect(3, 3, 3, 3); }), color: K.lin(col || 0xffffff), transparent: true, depthTest: false, toneMapped: false })); m.position.set(x, y, z); m.renderOrder = 9; scene.add(m); stars.push({ m: m, l: 1, s: sz || 0.5 }); }
  function heart(x, y, z) { var m = new T.Sprite(new T.SpriteMaterial({ map: sprite('heT', function (x) { x.fillStyle = '#1B1420'; [[1, 1, 3, 1], [5, 1, 3, 1], [0, 2, 9, 3], [1, 5, 7, 1], [2, 6, 5, 1], [3, 7, 3, 1], [4, 8, 1, 1]].forEach(function (q) { x.fillRect(q[0], q[1], q[2], q[3]); }); x.fillStyle = '#FF5C8A'; [[1, 2, 3, 2], [5, 2, 3, 2], [1, 3, 7, 2], [2, 5, 5, 1], [3, 6, 3, 1], [4, 7, 1, 1]].forEach(function (q) { x.fillRect(q[0], q[1], q[2], q[3]); }); }), transparent: true, depthTest: false, toneMapped: false })); m.position.set(x, y, z); m.renderOrder = 9; scene.add(m); stars.push({ m: m, l: 1.3, s: 0.42, z: 1 }); }
  function zed(o) { var m = new T.Sprite(new T.SpriteMaterial({ map: sprite('zT', function (x) { x.fillStyle = '#fff'; x.fillRect(1, 1, 7, 2); x.fillRect(5, 3, 2, 1); x.fillRect(4, 4, 2, 1); x.fillRect(2, 5, 2, 1); x.fillRect(1, 6, 7, 2); }), transparent: true, depthTest: false, toneMapped: false })); m.position.set(o.g.position.x + 0.45, o.g.position.y + 1.1 * o.sc, o.g.position.z + 0.3); m.renderOrder = 9; scene.add(m); stars.push({ m: m, l: 1.6, s: 0.34, z: 1 }); }
  /* cartoon smoke: solid balls that swell, rise and shrink away */
  function smoke(x, y, z, sz, delay, up) { if (smokes.length > 90) return; var m = new T.Mesh(K.once('smk', function () { return new T.IcosahedronGeometry(1, 2); }), K.once('smkM' + (smokes.length % 2), function () { return K.std(smokes.length % 2 ? 0xcfd3de : 0xf4f2ee, 0.95, 0, { emissive: K.lin(0x4a4a55) }); })); m.position.set(x, y, z); m.scale.setScalar(0.001); scene.add(m); smokes.push({ m: m, t: -(delay || 0), s: sz, up: up || 1, dx: (Math.random() - 0.5) * 0.5, dz: (Math.random() - 0.5) * 0.4, ms: 750 + Math.random() * 450 }); }
  function bits(dt) {
    var d = dt * 0.001; parts = parts.filter(function (p) { p.l -= d * 1.5; if (p.l <= 0) { scene.remove(p.m); return false; } p.vy -= d * 5; p.m.position.x += p.vx * d; p.m.position.y = Math.max(0.05, p.m.position.y + p.vy * d); p.m.position.z += p.vz * d; p.m.scale.setScalar(p.s * Math.min(1, p.l * 2)); p.m.rotation.x += d * 5; return true; });
    stars = stars.filter(function (p) { p.l -= d * (p.z ? 0.8 : 1.8); if (p.l <= 0) { scene.remove(p.m); p.m.material.dispose(); return false; } if (p.z) { p.m.position.y += d * 0.5; p.m.position.x += Math.sin(p.l * 6) * d * 0.3; p.m.scale.setScalar(p.s * Math.min(1, p.l * 1.5)); return true; } var k = Math.sin(p.l * PI) * p.s; p.m.scale.set(k, k, k); return true; });
    smokes = smokes.filter(function (p) { p.t += dt; if (p.t < 0) return true; var k = p.t / p.ms; if (k >= 1) { scene.remove(p.m); return false; } var s = k < 0.25 ? E.out(k / 0.25) : Math.pow(1 - (k - 0.25) / 0.75, 0.7); p.m.scale.setScalar(Math.max(0.001, p.s * s)); p.m.position.y += d * 1.5 * p.up * (1 - k * 0.6); p.m.position.x += p.dx * d; p.m.position.z += p.dz * d; return true; });
    /* gold bars keep twinkling */
    if (tick % 9 === 0 && !reduced) [small, chest].forEach(function (j) { if (!j.g.visible) return; j.items.forEach(function (it) { if (it.t === 'bar' && it.g.visible && Math.random() < 0.5) { var v = new T.Vector3((Math.random() - 0.5) * 1.3, 0.25, (Math.random() - 0.2) * 0.7); it.g.localToWorld(v); star(v.x, v.y, v.z, 0.28 + Math.random() * 0.3, Math.random() < 0.5 ? 0xffffff : 0xffe48a); } }); });
  }

  /* ---------- the one small line of text when money comes in or goes out: plain, nothing behind it ---------- */
  function amount(text, x, y, kind) {
    var e = document.createElement('b'), ms = 2100 / Math.max(0.05, J.speed), l = free ? free.l : 0, r = free ? free.r : W; e.className = 'amt ' + kind; e.textContent = text; e.style.left = clamp(x, l + 70, Math.max(l + 70, r - 70)) + 'px'; e.style.top = clamp(y, (free ? free.t : 0) + (W < 600 ? 62 : 34), H - 60) + 'px'; e.style.setProperty('--ms', Math.round(ms) + 'ms'); fx.appendChild(e); setTimeout(function () { e.remove(); }, ms + 60);
  }
  function rm(v) { return 'RM' + U.fm(Math.abs(v)).replace(/\.00$/, ''); }
  /* money in, as one total (base + OT). One day touched: what that whole day is worth, without a plus when part of it was already in the jar */
  function dayOf(k) { return k.replace(/[nox]\d*$/, ''); }
  function cameIn(d, days, diff) { var v = days.length === 1 && d.day ? d.day[days[0]] : null; return v > diff + 0.05 ? rm(v) : '+' + rm(diff); }
  function above(j) { return j.chest ? project(CX, (j.lab.y + 1.35) * CSC, j.lab.z * CSC) : project(j.g.position.x + 0.1, j.mouth + 0.75, 0.6); }   // over the jar, or over the chest's sign

  /* ---------- the marker writing ---------- */
  function svgText(p, id, y, size, sag, extra) { return '<path id="' + p + 'p' + id + '" d="M-25 ' + y + ' Q115 ' + (y + sag) + ' 255 ' + y + '" fill="none"/><g class="jw" id="' + p + 'g' + id + '"><text font-size="' + size + '" ' + (extra || '') + '><textPath href="#' + p + 'p' + id + '" startOffset="50%" text-anchor="middle" id="' + p + 't' + id + '"></textPath></text></g>'; }
  /* two pieces of writing: on the glass (prefix jl) and on the chest's sign (prefix cl) */
  function labHtml(p) { var f = p === 'cl' ? 12 : 0, k = f ? 0 : 1; return '<svg class="jar-lab" id="' + p + '" width="230" height="170" viewBox="0 0 230 170" role="img">' + svgText(p, 1, 25 + f, 21, 10 * k) + svgText(p, 2, 69 + f, 38, 10 * k, 'class="big"') + svgText(p, 3, 102 + f, 21, 10 * k) + svgText(p, 4, 132 + f, 21, 10 * k, 'class="otw"') + '</svg>'; }
  function Lab(p, j) { return { p: p, el: root.querySelector('#' + p), j: j, num: { total: 0, normal: 0, ot: 0, h: 0 }, a: 1, d: null }; }
  function lb(j) { return j.chest ? LC : LJ; }
  /* a long line gets a smaller letter so that it stays on the glass or the sign; measured once per length */
  function fit(L, i, s) { var t = $(L.p + 't' + i), x = t.parentNode, k = i + ':' + s.length; t.textContent = s; L.fs = L.fs || {}; if (!L.fs[k]) { var z = i === 2 ? 38 : 21; x.setAttribute('font-size', z); var w = x.getComputedTextLength(); if (!w) return; L.fs[k] = Math.min(z, z * 206 / w); } x.setAttribute('font-size', L.fs[k].toFixed(1)); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { [LJ, LC].forEach(function (L) { if (L && L.d) { L.fs = null; fit(L, 1, L.d.top); paintNum(L); } }); });
  function write(L, d) { L.d = d; fit(L, 1, d.top); paintNum(L); }
  function paintNum(L) { var n = L.num, shut = L.d && L.d.closed, h = Math.round(n.h * 2) / 2; fit(L, 2, 'RM' + U.fm(n.total)); fit(L, 3, shut ? 'Both payslips' : 'Base RM' + U.fm(n.normal)); fit(L, 4, shut ? 'No days saved' : 'OT ' + U.fh1(h) + ' h · RM' + U.fm(n.ot)); L.el.setAttribute('aria-label', (L.d ? L.d.top + ': ' : '') + 'RM' + U.fm(n.total) + (shut ? '' : ', base RM' + U.fm(n.normal) + ', OT ' + h + ' hours RM' + U.fm(n.ot))); }
  function setNum(L, d) { L.num = { total: d.total, normal: d.normal, ot: d.ot, h: d.h || 0 }; paintNum(L); }
  function zero(L) { setNum(L, { total: 0, normal: 0, ot: 0, h: 0 }); }
  function countTo(L, d, ms, delay) { var a; return tw(ms, function (t) { a = a || L.num; setNum(L, { total: lerp(a.total, d.total, t), normal: lerp(a.normal, d.normal, t), ot: lerp(a.ot, d.ot, t), h: lerp(a.h, d.h || 0, t) }); }, E.out, delay).then(function () { setNum(L, d); }); }
  function reveal(L, id, v) { $(L.p + 'g' + id).style.clipPath = 'inset(-20% ' + (100 - v * 100) + '% -40% 0)'; }
  function revealAll(L, v) { [1, 2, 3, 4].forEach(function (i) { reveal(L, i, v); }); }
  function fade(L, to, ms) { var a = L.a; return tw(ms || 250, function (t) { L.a = lerp(a, to, t); }); }
  function project(x, y, z) { var v = new T.Vector3(x, y, z).project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H }; }
  function bubble(text, x, y, ms) { note.textContent = text; note.hidden = false; note.style.left = clamp(x, 70, W - 70) + 'px'; note.style.top = clamp(y, 6, H - 40) + 'px'; clearTimeout(note._t); note._t = setTimeout(function () { note.hidden = true; }, ms / Math.max(0.05, J.speed * pace)); }

  /* ---------- filling and changing ---------- */
  function fresh(j, list) { while (j.coins.children.length) j.coins.remove(j.coins.children[0]); var s = layout(list, j.chest); j.items = list.map(function (c, i) { var g = new T.Group(); dress(g, c.t); pose(g, s[i]); j.coins.add(g); return { k: c.k, t: c.t, g: g, s: s[i] }; }); }
  function fall(it, from, delay, ms, land) {
    var g = it.g, s = it.s, sx = 5 + hash(from.x * 9 + s.x) * 6, hit = false; g.position.set(from.x, from.y, from.z); g.visible = false;
    return tw(ms || 520, function (t) { g.visible = true; var c = 0.66, y; if (t < c) { var q = t / c; y = lerp(from.y, s.y, q * q); } else if (t < 0.88) { var b = (t - c) / (0.88 - c); y = s.y + Math.sin(b * PI) * 0.24; } else y = s.y + Math.sin((t - 0.88) / 0.12 * PI) * 0.06; if (t >= c && !hit) { hit = true; if (land) land(it); } var x = Math.min(1, t / 0.88); g.position.set(lerp(from.x, s.x, x), y, lerp(from.z, s.z, x)); g.rotation.set(s.rx + (1 - x) * sx, s.ry, s.rz + (1 - x) * sx * 0.6); }, E.lin, delay).then(function () { pose(g, s); });
  }
  function rainIn(j, step) { return Promise.all(j.items.map(function (it, i) { return fall(it, { x: (hash(i) - 0.5) * 0.9, y: j.mouth + 2.6, z: (hash(i + 9) - 0.5) * 0.7 }, i * step, 460); })); }
  function nudge(v) { if (!reduced) shake = Math.max(shake, v); }
  function hopAll(j, skip, v) { j.items.forEach(function (it, i) { if (it === skip || !it.g.visible) return; var s = it.s, h = (it.t === 'bar' ? 0.06 : 0.1 + hash(i) * 0.2) * v; tw(300, function (t) { it.g.position.y = s.y + Math.sin(t * PI) * h; }, E.lin, hash(i + 4) * 60).then(function () { pose(it.g, it.s); }); }); }
  function at0(m) { return m === 'month' ? chest : small; }
  function same(a, b) { return !!a && !!b && a.id === b.id && Math.abs(a.total - b.total) < 0.005 && !!a.closed === !!b.closed && JSON.stringify(a.list) === JSON.stringify(b.list); }
  /* fills one of the two places without any show */
  function put(m, d) { if (!d) return; var j = at0(m), L = lb(j); D[m] = d; fresh(j, d.list); L.a = 1; write(L, d); setNum(L, d); revealAll(L, 1); if (j.chest) chest.open(d.closed ? 0 : 1); }
  function settle() {
    tweens = tweens.filter(function (w) { return w.keep; }); var cer = busy === 'ceremony' || P.crewed; busy = false; show = 0; pace = 1; view.cap = 0; ray.visible = false; note.hidden = true; fx.innerHTML = ''; dim(0); shake = 0; hold = null; smokes.forEach(function (p) { scene.remove(p.m); }); smokes = []; root.parentNode && root.parentNode.parentNode && root.parentNode.parentNode.classList.remove('movie');
    cats.slice().forEach(dropCat); if (cer) { P.crewed = false; P.release(); }
    small.g.position.set(0, 0, 0); small.g.scale.setScalar(1); small.body.rotation.set(0, 0, 0); chest.g.position.set(CX, 0, -0.1); chest.g.scale.setScalar(CSC); chest.g.rotation.set(0, 0, 0); rot = 0; put('half', D.half); put('month', D.month);
  }
  /* d is what the picked place shows, other is what lies in the other corner of the room */
  J.show = function (d, other) {
    if (!root) return; if (busy === 'ceremony') { queued = [d, other]; return; } var m = d.month ? 'month' : 'half', o = m === 'month' ? 'half' : 'month', old;
    if (demoed) { demoed = false; seq++; D[mode] = base; settle(); }
    if (other && !same(D[o], other)) { if (busy && mode === o) settle(); put(o, other); }
    if (!D[m]) { mode = m; seq++; D[m] = d; fill(d); return; }
    old = D[m]; if (m !== mode) { walk(m, old, d); return; }
    if (same(old, d)) return; if (busy) settle(); seq++; if (reduced) { put(m, d); return; }
    if (old.id === d.id && !old.closed === !d.closed) change(old, d); else if (d.month) swap(d); else fill(d);
  };
  J.mode = function () { return mode; };
  /* to the other corner of the room: right to the chest, left to the jar */
  function walk(m, old, d) {
    if (busy) settle(); seq++; mode = m; zm = 1; ox = oy = 0; if (see) trip = { a: { x: see.x, y: see.y, up: see.up, d: see.d, fx: see.fx, fy: see.fy }, t: 0, ms: reduced ? 1 : 1050 }; if (!reduced) P.follow(m === 'month' ? CX : 0.6);
    var ch = old.id === d.id && !same(old, d) && !reduced; if (!same(old, d) && !ch) put(m, d); if (reduced) return; busy = true; var me = seq, j = at0(m), shut = D[m].closed; if (m === 'month' && !shut) chest.open(0);
    wait(760).then(async function () { if (m === 'month' && !shut) { await tw(420, function (t) { chest.open(t); }, E.back); nudge(0.3); for (var i = 0; i < 5; i++) star(CX + (Math.random() - 0.5) * 2.6, 1.5 + Math.random() * 0.9, 1, 0.6, 0xffe48a); } hopAll(j, null, 0.7); if (me !== seq) return; if (ch) await change(old, d); else { await wait(320); busy = false; } });
  }
  function fill(d) {
    settle(); if (reduced) return; var j = at0(mode), L = lb(j); busy = true; zero(L); countTo(L, d, 800); if (d.closed) chest.open(0); else if (d.month) { chest.open(0); tw(520, function (t) { chest.open(t); }, E.back, 100); } rainIn(j, d.month ? 9 : 26).then(function () { busy = false; });
  }
  /* another month: this chest shuts, vanishes in smoke, and that month's chest stands there */
  async function swap(d) {
    var o0 = D.month.closed ? 0 : 1, i; busy = true; P.shoo('chest'); if (o0) await tw(190, function (t) { chest.open(1 - t); }, E.inn); for (i = 0; i < 16; i++) smoke(CX + (Math.random() - 0.5) * 3, 0.3 + Math.random() * 1.3, 0.4 + Math.random() * 0.9, 0.42 + Math.random() * 0.3, i * 12, 0.5); await tw(210, function (t) { chest.g.scale.set(CSC * (1 + t * 0.1), CSC * (1 - t * 0.35), CSC); }, E.inn);
    put('month', d); chest.open(0); await tw(330, function (t) { chest.g.scale.set(CSC * (1.1 - t * 0.1), CSC * (0.65 + t * 0.35), CSC); }, E.back); nudge(0.5); if (!d.closed) { await tw(380, function (t) { chest.open(t); }, E.back); hopAll(chest, null, 0.5); } busy = false;
  }
  async function change(old, d) {
    D[mode] = d; busy = true; var j = at0(mode), L = lb(j), diff = d.total - old.total, was = {}, fin = [], add = [], S = layout(d.list, j.chest); P.shoo(j.chest ? 'chest' : 'jar');
    j.items.forEach(function (it) { was[it.k] = it; });
    d.list.forEach(function (c, i) { var it = was[c.k]; if (it && (it.t === 'bar') === (c.t === 'bar')) { delete was[c.k]; if (it.t !== c.t) { dress(it.g, c.t); it.t = c.t; var v = it.g.getWorldPosition(new T.Vector3()); star(v.x, v.y + 0.1, v.z, 0.7, 0xffffff); } it.s2 = S[i]; } else { it = { k: c.k, t: c.t, g: new T.Group(), s: S[i], s2: S[i], n: 1 }; dress(it.g, c.t); it.g.visible = false; j.coins.add(it.g); add.push(it); } fin.push(it); });
    var gone = Object.keys(was).map(function (k) { return was[k]; }), days = {}, txt; old.list.concat(d.list).forEach(function (c) { days[dayOf(c.k)] = 1; }); days = Object.keys(days).filter(function (q) { var of = function (l) { return JSON.stringify(l.filter(function (c) { return dayOf(c.k) === q; })); }; return of(old.list) !== of(d.list); }); txt = cameIn(d, days, diff); j.items = fin; write(L, d);
    if (gone.length || (!add.length && diff < -0.005)) await poof(j, gone, d, diff);
    await shuffle(fin);
    var bars = add.filter(function (it) { return it.t === 'bar'; }), coins = add.filter(function (it) { return it.t !== 'bar'; });
    if (coins.length) await dropIn(j, coins, d, bars.length || diff < 0.005 ? '' : txt);
    if (bars.length) await goldIn(j, bars, d, diff > 0.005 ? txt : ''); else if (!coins.length && diff > 0.005) { amount(txt, above(j).x, above(j).y, 'in'); await countTo(L, d, 500); }
    setNum(L, d); busy = false;
  }
  function shuffle(list) { var mv = list.filter(function (it) { return !it.n && it.s2 && (it.s.x !== it.s2.x || it.s.y !== it.s2.y); }); list.forEach(function (it) { it.n = 0; }); if (!mv.length) return Promise.resolve(); return Promise.all(mv.map(function (it) { var a = it.s, b = it.s2; it.s = b; return tw(260, function (t) { it.g.position.set(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t)); it.g.rotation.set(lerp(a.rx, b.rx, t), lerp(a.ry, b.ry, t), lerp(a.rz, b.rz, t)); }); })); }

  /* ---------- money in: it simply drops from above, then one total ---------- */
  var SPARK = { silver: 0xe8f0ff, half: 0xe8f0ff, bronze: 0xffb27a, gold: 0xffe07a, ruby: 0xff7a9c };
  async function dropIn(j, coins, d, txt) {
    var gap = clamp(1500 / coins.length, 80, 230); countTo(lb(j), d, coins.length * gap + 350, 300);
    await Promise.all(coins.map(function (it, i) {
      return fall(it, { x: (hash(i + clock) - 0.5) * 0.8, y: j.mouth + 4.2, z: 0.2 + (hash(i + 5) - 0.5) * 0.5 }, i * gap, 680, function () { var v = it.g.getWorldPosition(new T.Vector3()); nudge(0.35); puff(v.x, v.y + 0.12, v.z, 4, SPARK[it.t] || 0xffffff, 0.9); star(v.x, v.y + 0.15, v.z + 0.2, 0.5, SPARK[it.t]); });
    }));
    if (txt) { var a = above(j); amount(txt, a.x, a.y, 'in'); nudge(0.5); hopAll(j, null, 0.6); await wait(350); }
  }
  /* a day at 2×: the room goes dark, one gold bar comes down in a beam of light */
  async function goldIn(j, bars, d, txt) {
    var a, gx = j.g.position.x; for (var k = 0; k < bars.length; k++) {
      var it = bars[k], s = it.s; ray.visible = true; ray.position.set(j.g.position.x, j.mouth + 2.4, 0); it.g.visible = true;
      tw(420, function (t) { dim(t); ray.material.opacity = 0.15 * t; }); await tw(1500, function (t) { it.g.position.set(s.x * t, lerp(j.mouth + 5.4, j.mouth + 0.7, t), s.z * t); it.g.rotation.set(0.25 * (1 - t), s.ry + (1 - t) * 9, 0); if (Math.random() < 0.3) star(gx + (Math.random() - 0.5) * 1.8, it.g.position.y + Math.random(), 0.6, 0.45, 0xffe48a); }, E.out);
      await tw(230, function (t) { it.g.position.y = lerp(j.mouth + 0.7, s.y, t * t); it.g.rotation.set(s.rx * t, s.ry, s.rz * t); }, E.lin); pose(it.g, s); nudge(2); hopAll(j, it, 1.4); puff(gx + s.x, s.y + 0.2, 0.8, 14, 0xffd84a, 1.6); for (var i = 0; i < 6; i++) star(gx + (Math.random() - 0.5) * 2.4, s.y + Math.random() * 1.6, 1, 0.8, 0xffe48a);
    }
    a = above(j); if (txt) amount(txt, a.x, a.y, 'in'); await countTo(lb(j), d, 700); await tw(520, function (t) { dim(1 - t); ray.material.opacity = 0.15 * (1 - t); }); ray.visible = false;
  }
  /* ---------- money out: it shivers and goes up in smoke ---------- */
  async function poof(j, gone, d, diff) {
    var P = gone.map(function (it) { return it.g.position.clone(); }), g0 = j.g.position; if (gone.length) await tw(380, function (t) { gone.forEach(function (it, i) { it.g.position.set(P[i].x + Math.sin(t * 60 + i) * 0.06 * t, P[i].y + t * 0.12, P[i].z); it.g.rotation.z = it.s.rz + Math.sin(t * 50 + i * 2) * 0.4 * t; }); }, E.lin);
    var step = Math.min(70, 420 / Math.max(1, gone.length)); nudge(0.8); countTo(lb(j), d, 600, 100);
    gone.forEach(function (it, i) { tw(1, function () {}, E.lin, i * step).then(function () { var v = it.g.getWorldPosition(new T.Vector3()); if (it.g.parent) it.g.parent.remove(it.g); var n = it.t === 'bar' ? 7 : gone.length > 6 ? 2 : 4; for (var k = 0; k < n; k++) smoke(v.x + (Math.random() - 0.5) * 0.5, v.y + 0.1, v.z + (Math.random() - 0.5) * 0.4, 0.2 + Math.random() * 0.2, k * 50, 1 + Math.random()); }); });
    for (var m = 0; m < 8; m++) smoke(g0.x + (Math.random() - 0.5) * 1.3, j.mouth - 0.3 + Math.random() * 0.3, (Math.random() - 0.5) * 0.9, 0.24 + Math.random() * 0.2, 260 + m * 60, 0.8);
    await wait(760); if (diff < -0.005) { var a = above(j); amount('−' + rm(diff), a.x, a.y, 'out'); await wait(420); }
  }

  /* ---------- payday: the cats carry the half's jar across the room to the treasure corner, stack up, tip it into the month's chest,
     carry the empty jar home and write a new label. p = { half, before: the month without this half, month: with it, next: the new jar, after: the chest to show afterwards } */
  J.ceremony = function (p, done) {
    if (!root) { if (done) done(); return; }
    seq++; var end = function () { var q = queued; queued = null; D.half = p.next; D.month = p.after || p.month; mode = 'half'; settle(); if (done) done(); if (q) J.show(q[0], q[1]); };
    demoed = false; mode = 'half'; zm = 1; ox = oy = 0; trip = null; D.half = p.half; D.month = p.before; settle(); if (reduced) { end(); return; } busy = 'ceremony'; view.cap = 160; J._end = function () { seq++; end(); };
    scenePay(p).then(function () { var q = queued; queued = null; busy = false; P.crewed = false; P.release(); show = 0; pace = 1; view.cap = 0; root.parentNode.parentNode.classList.remove('movie'); if (p.after && !same(p.after, D.month)) put('month', p.after); if (done) done(); if (q) J.show(q[0], q[1]); });
  };
  async function scenePay(p) {
    var B = CX, X0 = CX - 3.5, CS = 0.74, Z = 0.35, dn = dayNo(), crew = P.crew(), used = crew.map(function (o) { return o.breed; }), spare = [1, 2, 3, 4, 5, 6, 7].filter(function (b) { return used.indexOf(b) < 0; }), guest = function (x, z) { var o = makeCat(spare.shift() || 1, x, 0, z); o.sc = 1; return o; }, a, b, c, d; P.crewed = true; pace = 1.65; root.parentNode.parentNode.classList.add('movie'); show = 1; stage = 0.3; dn = null;
    crew.sort(function (u, v) { return Math.abs(u.g.position.x) - Math.abs(v.g.position.x); }); c = crew[0] || guest(-6, 1.6); a = crew[1] || guest(-7.5, 1.4); b = guest(-9, 1.9); d = guest(CX + 2.75, 0.75); d.pose = 'sit'; d.g.rotation.y = -0.5; chest.open(0);
    [a, c].forEach(function (o) { var s0 = o.sc; tw(400, function (t) { o.sc = lerp(s0, 1, t); }); }); bubble('Gaji masuk!', W / 2, H * 0.14, 1700); var all = [a, b, c], ta = a.top, tb = a.top + b.top;
    /* one steps under the jar, the other two run ahead */
    tw(800, function (t) { small.g.scale.setScalar(lerp(1, CS, t)); }); var ahead = function (o, x, delay) { return go(o, 1.5, 2.1, 700, 'run', delay).then(function () { return go(o, 10, 1.7, 1750, 'run'); }).then(function () { return go(o, x, Z, 420, 'run'); }); }, tower = Promise.all([ahead(a, X0, 100), ahead(b, X0 - 1.25, 500)]).then(async function () { a.pose = 'up'; await hop(b, X0, ta, Z, 460, 0.7, 'idle'); b.pose = 'up'; });
    await go(c, 0, 1.55, 800, 'run'); c.pose = 'crouch'; await wait(180); await tw(420, function (t) { small.g.position.y = lerp(0, c.top, t); small.g.position.z = lerp(0, 0.35, t); c.g.position.z = lerp(1.55, 0.35, Math.min(1, t * 1.4)); c.pose = 'up'; }, E.back); c.sq = 0.6; hold = c; await wait(160);
    /* across the room; the camera walks along */
    tw(2450, function (t) { stage = lerp(0.3, CX - 1.5, t); }); await go(c, 1.4, 1.75, 420, 'carry'); await go(c, 9.7, 1.75, 1900, 'carry'); await tower; await go(c, X0 + 0.05, Z + 0.1, 380, 'carry'); c.pose = 'up'; d.pose = 'cheer'; tw(480, function (t) { chest.open(t); }, E.back);
    tw(4600, function (t) { var w = Math.sin(t * 24) * 0.05; if (a.pose !== 'up') return; a.lean = w * 0.3; b.lean = w * 0.5; c.lean = w * 0.6; b.g.position.x = X0 + w * 0.5; if (c.g.position.y > ta) c.g.position.x = X0 + w * 1.4; }, E.lin); a.sq = 0.4;
    await hop(c, X0, tb, Z, 620, 1.5, 'up'); a.sq = 1; b.sq = 1; nudge(0.7); await wait(320);
    for (var i = 1; i < 4; i++) { bubble(i < 3 ? String(i) : '3, tuang!', project(X0 - 1.8, 0, 0).x, H * 0.2, 320); a.sq = 0.35; b.sq = 0.35; c.sq = 0.35; await wait(300); }
    /* tip it: the jar turns on the top cat's head and everything pours into the chest */
    pace = 1.2; fade(LJ, 0, 250); await tw(560, function (t) { small.body.rotation.z = -1.95 * t; }, E.io); scene.updateMatrixWorld(true);
    var its = small.items.slice(), n0 = p.before.list.length, S = layout(p.before.list.concat(p.half.list), true); small.items = []; chest.items.forEach(function (it, k) { it.s2 = S[k]; }); shuffle(chest.items);
    its.sort(function (u, v) { return v.s.y - u.s.y; }); var gapT = Math.min(60, 1700 / Math.max(1, its.length));
    tw(its.length * gapT + 300, function (t) { small.body.rotation.z = -1.95 - 0.2 * t + Math.sin(t * its.length * 0.9) * 0.05; }, E.lin); write(LC, p.month); countTo(LC, p.month, its.length * gapT + 700, 500);
    await Promise.all(its.map(function (it, k) { var idx = p.half.list.findIndex(function (q) { return q.k === it.k; }), s = S[n0 + idx]; it.s = s; return tw(700, function (t) {
      if (!it.mv) { it.mv = 1; it.g.parent.updateMatrixWorld(true); chest.coins.attach(it.g); it.a = it.g.position.clone(); it.r = it.g.rotation.clone(); it.w = chest.coins.worldToLocal(small.body.localToWorld(new T.Vector3((hash(k) - 0.5) * 0.8, H1 + 0.1, (hash(k + 3) - 0.5) * 0.7))); }
      var e = 0.38, A = it.a, w = it.w; if (t < e) { var q = t / e; it.g.position.set(lerp(A.x, w.x, q), lerp(A.y, w.y, q), lerp(A.z, w.z, q)); } else { var u = (t - e) / (1 - e); it.g.position.set(lerp(w.x, s.x, u), lerp(w.y, s.y, u * u) + Math.sin(u * PI) * 0.12, lerp(w.z, s.z, u)); } it.g.rotation.set(lerp(it.r.x, s.rx + 6, t), lerp(it.r.y, s.ry, t), lerp(it.r.z, s.rz + 5, t)); }, E.lin, k * gapT).then(function () { it.g.scale.setScalar(it.t === 'bar' || it.t === 'half' ? 1 : it.t === 'silver' ? 1.02 : 0.9); pose(it.g, s); chest.items.push(it); if (k % 3 === 0) star(B + s.x, 1.9, 1, 0.45, 0xffe48a); }); }));
    D.month = p.month; var m0 = above(chest); amount('+' + rm(p.half.total), m0.x, m0.y, 'in'); d.pose = 'dance'; hopAll(chest, null, 0.6); await tw(420, function (t) { small.body.rotation.z = -2.15 * (1 - t); }, E.back); await wait(1900);
    /* down they come, and the empty jar goes home */
    pace = 1.75; a.pose = 'idle'; await hop(c, X0 + 0.2, 0, 1.5, 620, 0.9, 'up'); b.lean = c.lean = a.lean = 0; hop(b, X0 - 1.3, 0, Z + 0.4, 480, 0.6, 'cheer'); a.pose = 'cheer'; d.pose = 'wave'; await wait(420);
    var z = 2.0, sc = 0.6, x0 = -1.32, x1 = 0.72, back = function (o, x, delay) { return go(o, 9.6, 2.2, 380, 'run', delay).then(function () { return go(o, 2.4, 2.3, 1800, 'run'); }).then(function () { return go(o, x, 2.3, 500, 'run'); }); }, two = Promise.all([back(a, x0 - 0.6, 250), back(b, x0 - 1.6, 80)]);
    tw(2350, function (t) { stage = lerp(CX - 1.5, 0.3, t); }).then(function () { dropCat(d); }); await go(c, 9.6, 1.75, 330, 'carry'); await go(c, 1.2, 1.75, 1800, 'carry'); await go(c, 0, 1.3, 300, 'carry'); c.pose = 'up'; hold = null; var p0 = small.g.position.clone(); show = 0; tw(900, function (t) { small.g.scale.setScalar(lerp(CS, 1, t)); }, E.io, 120);
    await tw(420, function (t) { small.g.position.set(lerp(p0.x, 0, t), lerp(p0.y, 0, t * t), lerp(p0.z, 0, t)); c.g.position.z = lerp(1.3, 2.4, t); }, E.lin); small.g.position.set(0, 0, 0); c.pose = 'idle'; nudge(0.9); puff(-1.2, 0.05, 0.9, 6, 0xd8c3a5, 1); puff(1.2, 0.05, 0.9, 6, 0xd8c3a5, 1); await two;
    /* the tower again, in front of the glass, writing the new label */
    pace = 1.45; LJ.a = 1; revealAll(LJ, 0); LJ.d = p.next; fit(LJ, 1, p.next.top); all.forEach(function (k) { tw(300, function (t) { k.sc = lerp(1, sc, t); }); });
    await Promise.all([go(a, x0, z, 420, 'run'), go(b, x0 - 0.9, z, 420, 'run'), go(c, x0 + 1, z + 0.2, 420, 'run')]); await hop(b, x0, ta * sc, z, 360, 0.5, 'idle'); await hop(c, x0, tb * sc, z, 480, 0.9, 'idle'); a.sq = 0.8; b.sq = 0.6; c.marker = true; c.pose = 'write'; c.g.rotation.y = 2.6; await wait(180); a.pose = 'carry'; b.pose = 'up';
    await tw(1650, function (t) { var x = lerp(x0, x1, t), w = Math.sin(t * 24) * 0.04; a.g.position.x = x; b.g.position.x = x + w; c.g.position.x = x + w * 2.2; c.lean = -w; reveal(LJ, 1, clamp((t - 0.02) / 0.96, 0, 1)); }, E.lin); reveal(LJ, 1, 1); c.marker = false; c.g.rotation.y = 0; c.pose = 'cheer'; a.pose = 'up'; await wait(620);
    hop(c, x1 + 0.9, 0, z + 0.3, 380, 0.4, 'run').then(function () { return go(c, 2.9, 1.3, 500, 'run'); }); await hop(b, x1 - 0.9, 0, z + 0.3, 330, 0.3, 'run'); go(a, -2.4, 1.5, 700, 'run'); go(b, -12, z + 0.6, 1900, 'run').then(function () { dropCat(b); });
    D.half = p.next; fresh(small, p.next.list); zero(LJ); write(LJ, p.next); [1, 2, 3, 4].forEach(function (i) { reveal(LJ, i, 1); }); countTo(LJ, p.next, 900, 200); await rainIn(small, 28); await wait(1100);
  }
  /* gets the room and the payday guests ready while he is on the Import tab, a piece at a time, so the scene starts the moment a payslip is saved */
  J.prep = function () {
    if (prepped || !T || !K) return; prepped = true; var used = P.cast(dayNo()), l = [1, 2, 3, 4, 5, 6, 7].filter(function (b) { return used.indexOf(b) < 0; }).slice(0, 2), jobs = (root ? [] : [0].concat(used)).concat(l), later = function (f) { if (G.requestIdleCallback) G.requestIdleCallback(f, { timeout: 1200 }); else setTimeout(f, 60); };
    (function next() { if (jobs.length) { X.cat(jobs.shift()); later(next); } else warm(l); })();
  };
  /* draws the room a few times out of sight: the slow part of a first picture is over before anyone looks */
  function warm(l) {
    if (root && root.isConnected) return; var o = document.createElement('div'), h = document.createElement('div'), own = []; o.className = 'room3'; o.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none;z-index:-1'; h.className = 'jar-hold'; o.appendChild(h); document.body.appendChild(o);
    if (J.mount(h)) { if (!D.half) { fresh(small, ['silver', 'half', 'bronze', 'gold', 'ruby', 'bar'].map(function (t) { return { k: t, t: t }; })); } own = l.map(function (b, i) { return makeCat(b, i * 1.2 - 0.6, 0, 1.6); }); }
    setTimeout(function () { own.forEach(dropCat); if (root && root.parentNode === h) { if (!D.half) fresh(small, []); see = null; h.removeChild(root); } o.remove(); }, 900);
  }
  J.playing = function () { return busy === 'ceremony'; };

  /* ---------- camera: the jar (or chest) and the calendar always fill what the panels leave free ---------- */
  var VIEW = { phone: { x: -0.62, y: 2.12, w: 6.3, h: 5.2, up: 1.75 }, half: { x: -0.55, y: 2.08, w: 7.4, h: 5.7, up: 1.75 }, month: { x: CX + 0.05, y: 2.3, w: 5.4, h: 5.9, up: 2.7 }, show: { x: 0.35, y: 3.62, w: 9.3, h: 8.3, up: 1.6 } };
  function measure() {
    var r = root.getBoundingClientRect(), f = { l: 0, t: 0, r: W, b: H }, z = r.width / root.clientWidth || 1; if (!show) root.parentNode.parentNode.querySelectorAll('[data-edge]').forEach(function (p) { var b = p.getBoundingClientRect(); if (!b.width || !b.height) return; if (p.dataset.edge === 'right') f.r = Math.min(f.r, (b.left - r.left) / z); else if (p.dataset.edge === 'top') f.t = Math.max(f.t, (b.bottom - r.top) / z); else f.b = Math.min(f.b, (b.top - r.top) / z); }); free = f;
  }
  function goal() {
    var V = show ? VIEW.show : mode === 'month' ? VIEW.month : (free.r - free.l) < 600 ? VIEW.phone : VIEW.half, f = free, w = Math.max(120, f.r - f.l), h = Math.max(120, f.b - f.t), d = Math.max(V.h * H / h, V.w * H / w) / (2 * TAN), spare = h - V.h * H / (2 * TAN * d), g = { x: V.x, y: V.y, up: V.up, d: d, fx: (f.l + f.r) / 2, fy: (f.t + f.b) / 2 + spare * 0.36 };   // room to spare goes to the wall, not to the table front
    d0 = d; if (show) g.x = stage; else { g.d = d / zm; g.x += ox; g.y += oy + (zm < 1 ? V.h / 2 * (1 / zm - 1) * 0.72 : 0); } return g;   // zooming out shows more wall, not more table front
  }
  /* your own zoom and pan, on top of that. Limits keep the end of the wall out of sight */
  function limits() { var far = Math.max(d0, Math.min(28, 21 / (TAN * W / H) - 4.5)), bx = mode === 'month' ? VIEW.month.x : VIEW.half.x, by = VIEW.half.y; zm = clamp(zm, d0 / far, Math.max(1, d0 / 4.4)); ox = clamp(ox, -10.5 - bx, CX + 5 - bx); oy = clamp(oy, 0.4 - by, 6 - by); }
  function zoomAt(q, k) { if (!free || show) return; var g = goal(), u0 = H / (2 * TAN * g.d), z0 = zm; zm *= k; limits(); var u1 = u0 * zm / z0; ox += (q.x - g.fx) * (1 / u0 - 1 / u1); oy -= (q.y - g.fy) * (1 / u0 - 1 / u1); limits(); trip = null; }
  function panBy(dx, dy) { if (!see) return; var u = H / (2 * TAN * see.d); ox -= dx / u; oy += dy / u; limits(); trip = null; }
  J.zoom = function (k) { if (show || !free) return; if (!k) { zm = 1; ox = oy = 0; return; } zoomAt({ x: (free.l + free.r) / 2, y: (free.t + free.b) / 2 }, k > 0 ? 1.4 : 1 / 1.4); };
  J.moved = function () { return Math.abs(zm - 1) > 0.02 || Math.abs(ox) > 0.05 || Math.abs(oy) > 0.05; };
  J.refit = function () { free = null; };
  function aimCam(dt) {
    if (!free || tick % 12 === 0) measure(); var t = goal(), k = see ? 1 - Math.exp(-dt / (busy === 'ceremony' ? 330 : down ? 45 : 130)) : 1; see = see || t;
    if (trip) { trip.t += dt; var e = Math.min(1, trip.t / trip.ms), q = E.io(e); ['x', 'y', 'up', 'd', 'fx', 'fy'].forEach(function (n) { see[n] = lerp(trip.a[n], t[n], q); }); see.d += Math.sin(e * PI) * 1.6; if (e >= 1) trip = null; } else ['x', 'y', 'up', 'd', 'fx', 'fy'].forEach(function (q) { see[q] = lerp(see[q], t[q], k); });
    ptr.sx = lerp(ptr.sx, reduced || down ? ptr.sx : ptr.u || 0, 0.05); var jx = shake > 1 ? (Math.random() - 0.5) * shake * 0.05 : 0, up = see.up * see.d / 13; cam.position.set(see.x + jx + ptr.sx * 0.35, see.y + up, see.d); cam.lookAt(see.x + jx, see.y, 0); cam.aspect = W / H; cam.setViewOffset(W, H, W / 2 - see.fx, H / 2 - see.fy, W, H); cam.updateMatrixWorld();
    var kx = Math.round(see.x * 2) / 2; if (key.target.position.x !== kx) { key.position.x = kx - 4.5; key.target.position.x = kx; key.target.updateMatrixWorld(); }   // the light walks along, so shadows stay sharp in both corners
  }
  /* from a point on the screen into the room */
  function rayTo(q) { var v = new T.Vector3(q.x / W * 2 - 1, 1 - q.y / H * 2, 0.5).unproject(cam); return { o: cam.position, d: v.sub(cam.position) }; }
  function onPlane(q, z) { var r = rayTo(q), t = (z - r.o.z) / r.d.z; return { x: r.o.x + r.d.x * t, y: r.o.y + r.d.y * t, z: z }; }
  function ground(q) { var r = rayTo(q), t = -r.o.y / r.d.y, z = r.o.z + r.d.z * t; if (t > 0 && z > -3.6) { z = Math.min(2.9, z); return { x: r.o.x + r.d.x * t, y: 0.05, z: z }; } var w = onPlane(q, -3.9); w.y = clamp(w.y, 0.05, 7); return w; }

  /* ---------- frame ---------- */
  function idle() { return !tweens.length && !down && !trip && !P.moving() && !parts.length && !stars.length && !smokes.length && shake < 0.01 && Math.abs(spin) < 0.001 && !(Ga.Wall && Ga.Wall.busy()); }
  function frame(dt) {
    tick++; dt *= J.speed * pace; clock += dt; var run = tweens; tweens = []; run.forEach(function (w) { w.t += dt; if (w.t < 0) { tweens.push(w); return; } var k = Math.min(1, w.t / w.ms); w.fn(w.e(k)); if (k < 1) tweens.push(w); else w.res(); });
    if (!(down && down.spin)) { rot += spin * dt; spin *= 0.94; if (Math.abs(spin) < 0.0004) { spin = 0; var hm = Math.round(rot / 6.2832) * 6.2832; rot += (hm - rot) * Math.min(1, dt * 0.004); } }
    shake *= Math.pow(0.9935, dt); var cer = busy === 'ceremony', sway = reduced || cer ? 0 : Math.sin(clock / 1900) * 0.07; small.body.rotation.y = sway + (rotOn === 'half' ? rot : 0); chest.body.rotation.y = cer ? 0 : sway * 0.8 + (rotOn === 'month' ? rot : 0); if (!cer) small.body.rotation.z = Math.sin(clock / 26) * shake * 0.022; small.body.position.y = Math.abs(Math.sin(clock / 30)) * shake * 0.035;
    if (P.held() && down) { var hq = down.q, ed = hq.x < free.l + 46 ? -1 : hq.x > free.r - 46 ? 1 : 0; if (ed) { ox += ed * dt * 0.0065 * (see.d / 12); limits(); P.move(hq); } }
    P.frame(dt); cats.forEach(function (o) { X.catFrame(o, dt); }); if (hold) { var hp = hold.g.position; small.g.position.set(hp.x - Math.sin(hold.lean) * hold.top, hp.y + hold.top * hold.sc * (1 - hold.sq * 0.3) + hold.body.position.y, hp.z); }
    if (ray.visible) ray.rotation.y = clock / 900; bits(dt); wall.update(dt);
    var nb = 0; small.items.forEach(function (it) { if (it.t === 'bar' && it.g.visible) nb++; }); small.gold.value += ((nb ? 0.6 + Math.sin(clock / 420) * 0.25 : 0) - small.gold.value) * 0.08;
    aimCam(dt); if (Ga.Wall) Ga.Wall.frame(dt); if (Eng.pix.u.dm.value) { var sp = project(mode === 'month' ? CX : 0, 2, 0); Eng.pix.u.sp.value.set(sp.x / W, 1 - sp.y / H, 0.42); }
    [LJ, LC].forEach(function (L) {
      var j = L.j, l = j.lab, sc = j.g.scale.y, ay = j.body.rotation.y, m = new T.Vector3(Math.sin(ay) * (l.r + (l.z || 0)), l.y, Math.cos(ay) * (l.r + (l.z || 0))).applyEuler(new T.Euler(0, 0, j.body.rotation.z)).multiplyScalar(sc).add(j.g.position), q = project(m.x, m.y, m.z), off = q.x < -300 || q.x > W + 300, front = Math.cos(ay), s; L.el.style.visibility = off || front < 0.12 || L.a < 0.02 ? 'hidden' : 'visible'; if (off) return;
      s = (q.y - project(m.x, m.y + 1, m.z).y) / UNIT * sc * (j.chest ? 1.06 : 0.82); L.el.style.opacity = L.a * Math.min(1, front * 1.6); L.el.style.transform = 'translate(' + (q.x - 115).toFixed(1) + 'px,' + (q.y - 85).toFixed(1) + 'px) rotate(' + (-j.body.rotation.z * 57.3).toFixed(1) + 'deg) scale(' + (s * Math.max(0.05, front)).toFixed(3) + ',' + s.toFixed(3) + ')';
    });
    /* the paper note pinned to the chest */
    var ty = chest.body.rotation.y, tv = new T.Vector3(Math.sin(ty) * 1.2 + Math.cos(ty) * 0.76, 0.62, Math.cos(ty) * 1.2 - Math.sin(ty) * 0.76).multiplyScalar(CSC).add(chest.g.position), tq = project(tv.x, tv.y, tv.z), tf = Math.cos(ty), ts = (tq.y - project(tv.x, tv.y + 1, tv.z).y) / 96, hid = tf < 0.2 || cer || tq.x < -80 || tq.x > W + 80; tag.style.visibility = hid ? 'hidden' : 'visible'; if (!hid) tag.style.transform = 'translate(' + (tq.x - 48).toFixed(1) + 'px,' + (tq.y - 48).toFixed(1) + 'px) scale(' + (ts * tf).toFixed(3) + ',' + (ts * chest.g.scale.y / CSC).toFixed(3) + ') rotate(4deg)';
    Eng.render(scene, cam);
  }
  var view = { frame: frame, idle: idle, resize: function (w, h) { W = w; H = h; free = null; } };
  J.mount = function (holder) {
    if (!Eng.start()) { holder.innerHTML = '<p class="jar-off">The 3D room needs an internet connection the first time.</p>'; return false; }
    if (!root) { try { build(); } catch (e) { G.console.error(e); root = null; holder.innerHTML = '<p class="jar-off">This device could not draw the 3D room.</p>'; return false; } }
    holder.appendChild(root); view.root = root; Eng.use(view, LJ.el); free = null; return true;
  };
  function build() {
    root = document.createElement('div'); root.className = 'jar-stage'; root.innerHTML = (Ga.Wall ? Ga.Wall.html : '') + labHtml('jl') + labHtml('cl') + '<button type="button" class="chest-note" data-act="chestNote" aria-label="What is in this chest: open the breakdown of the month"><i></i><b>What’s inside?</b><s></s><s></s><s></s><u>tap to read</u></button><div class="jar-fx" aria-hidden="true"></div><div class="jar-note" hidden></div>';
    note = root.querySelector('.jar-note'); fx = root.querySelector('.jar-fx'); document.body.appendChild(root); reduced = !!Eng.calm;
    scene = new T.Scene(); cam = new T.PerspectiveCamera(28, 1, 0.5, 90); var L = X.lights(scene, Eng.env, 11); key = L.key; scene.add(key.target); wall = Ga.Room.make(scene, L);
    small = X.jar(R1, H1); chest = makeChest(); chest.g.position.set(CX, 0, -0.1); chest.g.scale.setScalar(CSC); scene.add(small.g); scene.add(chest.g); LJ = Lab('jl', small); LC = Lab('cl', chest); tag = root.querySelector('.chest-note');
    P.init({ scene: scene, kit: K, project: project, onPlane: onPlane, ground: ground, say: say, puff: puff, star: star, heart: heart, zed: zed, nudge: nudge, jingle: function () { jingle('month'); }, reduced: reduced, E: E, tw: ktw, busy: function () { return busy; }, ptr: function () { return ptr; }, cx: function () { return see ? see.x : 0; }, range: function () { if (!see || !free) return [-4, 4]; return [onPlane({ x: free.l, y: see.fy }, 1).x, onPlane({ x: free.r, y: see.fy }, 1).x]; } });
    if (Ga.Wall) Ga.Wall.init({ T: T, scene: scene, cam: cam, root: root, reduced: reduced, E: E, tw: ktw, puff: puff, project: project, catFrame: X.catFrame, postman: function () { var o = X.postman(X.cat(0)); scene.add(o.g); return o; }, say: function (o, t) { if (!busy) say(o, t); } });
    ray = new T.Mesh(new T.ConeGeometry(1.9, 9.4, 12, 1, true), new T.MeshBasicMaterial({ color: K.lin(0xffdf7a), transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false })); ray.visible = false; scene.add(ray);
    wire(); setTimeout(function () { P.limit(Eng.level > 1 ? 2 : 4); P.fill(dayNo()); }, 250);
    Eng.onLevel = function (l) { L.key.shadow.mapSize.setScalar(l > 1 ? 512 : 1024); if (L.key.shadow.map) { L.key.shadow.map.dispose(); L.key.shadow.map = null; } if (l > 1) P.limit(2); };
  }
  function at(e) { var b = root.getBoundingClientRect(), z = b.width / root.clientWidth || 1; return { x: (e.clientX - b.left) / z, y: (e.clientY - b.top) / z }; }
  /* ---------- your finger: drag a cat, the yarn ball, the jar (spins) or the room (pans); two fingers or the wheel zoom ---------- */
  function onPlace(q, m) { var x = m === 'month' ? CX : 0, c = project(x, 1.4, 0), u = Math.abs(project(x + 1, 1.4, 0).x - c.x); return Math.abs(q.x - c.x) < u * (m === 'month' ? 1.8 : 1.5) && q.y < c.y + u * 1.6 && q.y > c.y - u * (m === 'month' ? 3.2 : 1.7); }
  function what(q) { var p; if (P.lit) return { k: 'laser' }; if (P.hitBall(q)) return { k: 'ball' }; if ((p = P.hit(q))) return { k: 'cat', p: p }; if (Ga.Wall && Ga.Wall.hit(q.x, q.y)) return { k: 'wall' }; return { k: onPlace(q, 'half') ? 'half' : onPlace(q, 'month') ? 'month' : 'floor' }; }
  function letGo() { if (!down) return; if (down.on && down.k === 'cat') P.drop(); if (down.on && down.k === 'ball') P.dropBall(); down = null; }
  function wire() {
    var two = function () { var k = Object.keys(ptrs), a = ptrs[k[0]], b = ptrs[k[1]]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) }; };
    root.addEventListener('pointerdown', function (e) {
      if (busy === 'ceremony' || e.button > 0 || e.target.closest('.chest-note')) return; var q = at(e); ptrs[e.pointerId] = q; try { root.setPointerCapture(e.pointerId); } catch (z) {}
      if (Object.keys(ptrs).length === 2) { letGo(); pinch = two(); return; } if (pinch) return; var h = what(q); down = { id: e.pointerId, k: h.k, p: h.p, q: q, q0: q, lx: q.x, lt: e.timeStamp, r: rot }; if (h.k === 'laser') P.point(q);
    });
    root.addEventListener('pointermove', function (e) {
      var q = at(e); ptr.u = clamp(q.x / W * 2 - 1, -1, 1); if (cam && see) ptr.x = onPlane(q, 1).x; if (P.lit) P.point(q);
      if (pinch) { if (!ptrs[e.pointerId]) return; ptrs[e.pointerId] = q; if (Object.keys(ptrs).length < 2) return; var n = two(); panBy(n.x - pinch.x, n.y - pinch.y); zoomAt(n, n.d / pinch.d); pinch = n; return; }
      if (!down) { if (e.pointerType === 'mouse' && busy !== 'ceremony' && tick % 3 === 0) { var h = what(q).k; root.style.cursor = h === 'cat' || h === 'ball' || h === 'half' && mode === 'half' || h === 'month' && mode === 'month' ? 'grab' : h === 'laser' ? 'crosshair' : h === 'floor' ? '' : 'pointer'; } return; }
      if (e.pointerId !== down.id) return; var dx = q.x - down.q.x, dy = q.y - down.q.y; down.q = q;
      if (!down.on) { if (Math.hypot(q.x - down.q0.x, q.y - down.q0.y) < 6) return; down.on = true; if (down.k === 'cat') P.grab(down.p, q); if (down.k === 'half' || down.k === 'month') { if (down.k === mode) { down.spin = true; if (rotOn !== mode) { rotOn = mode; rot = 0; } down.r = rot; down.q0 = q; } else down.k = 'floor'; } root.style.cursor = 'grabbing'; }
      if (down.k === 'cat') P.move(q); else if (down.k === 'ball') P.moveBall(q); else if (down.spin) { rot = down.r + (q.x - down.q0.x) / 105; spin = clamp((q.x - down.lx) / 105 / Math.max(8, e.timeStamp - down.lt), -0.02, 0.02); down.lx = q.x; down.lt = e.timeStamp; } else if (down.k === 'floor' || down.k === 'wall') panBy(dx, dy);
    });
    var up = function (e) {
      delete ptrs[e.pointerId]; if (pinch) { if (!Object.keys(ptrs).length) pinch = 0; return; } if (!down || e.pointerId !== down.id) return; var d = down, q = at(e); root.style.cursor = ''; if (d.on || e.type === 'pointercancel') { letGo(); return; } down = null; spin = 0;
      if (d.k === 'cat') P.tap(d.p); else if (d.k === 'ball') P.kickBall(); else if (d.k === 'wall') Ga.Wall.open(); else if (d.k === 'half' || d.k === 'month') { if (d.k === mode) jingle(); else if (J.onPlace) J.onPlace(d.k); } else if (d.k === 'floor') P.call(ground(q));
    };
    root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
    root.addEventListener('wheel', function (e) { if (busy === 'ceremony') return; e.preventDefault(); zoomAt(at(e), Math.exp(-clamp(e.deltaY * (e.deltaMode ? 18 : 1), -160, 160) * 0.0017)); }, { passive: false });
    root.addEventListener('dblclick', function () { if (busy === 'ceremony' && J._end) J._end(); });
  }
  function jingle(m) { if (busy || reduced || !D[m || mode]) return; nudge(0.8); at0(m || mode).items.forEach(function (it, i) { var s = it.s, h = it.t === 'bar' ? 0.05 : 0.08 + hash(i) * 0.22 * (0.4 + s.y / 2); tw(360, function (t) { it.g.position.y = s.y + Math.sin(t * PI) * h; it.g.rotation.x = s.rx + Math.sin(t * 6.283) * 0.3; }, E.lin, hash(i + 4) * 70).then(function () { if (!busy) pose(it.g, it.s); }); }); }
  J.skip = function () { if (busy === 'ceremony' && J._end) J._end(); };
  J.data = function () { return D[mode]; };
  J.ready = function () { return !!(root && root.isConnected); };
  J.busy = function () { return busy; };
  Ga.Jar = J;
  /* on Home the cats in the room answer; on the other tabs the pixel cat does */
  if (Ga.cat) ['react', 'cheer', 'party'].forEach(function (k) { var f = Ga.cat[k]; Ga.cat[k] = function (a, b) { if (Ga.UI && Ga.UI.tab === 'home' && J.ready()) { if (k === 'react') J.react(a, b); } else if (f) f(a, b); }; });
})(window);
