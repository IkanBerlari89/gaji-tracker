/* The cats who live in the money room: what they do by themselves, and what happens when you touch them.
   Each cat has a list of steps (walk there, hop up, groom, sleep…). When the list is empty it picks something new, by its breed's character.
   The postman is not one of them (wallcal.js), and the payday scene borrows them through P.crew(). */
(function (G) {
  'use strict';
  var Ga = G.Gaji, T = G.THREE, X = Ga.Models, P = { list: [], day: 0 }; if (!T || !X || !Ga.Room) return; Ga.Pets = P;
  var K, TX = Ga.Room.TX, PI = Math.PI, clock = 0, ball = null, bowl = null, dot = null, held = null, away = false, limit = 4;
  function rnd(a, b) { return a + Math.random() * (b - a); } function pick(l) { return l[Math.floor(Math.random() * l.length)]; } function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hash(n) { var x = Math.sin(n * 91.7 + 13.1) * 43758.5; return x - Math.floor(x); }
  /* character: lazy, playful, climbs. Breed 0 is the postman */
  var TR = { 1: [0.35, 0.7, 0.7], 2: [0.15, 1, 0.1], 3: [0.95, 0.15, 0.15], 4: [0.2, 0.8, 0.9], 5: [0.7, 0.4, 0.4], 6: [0.3, 0.85, 0.6], 7: [0.4, 0.6, 1] };
  /* things on the table to walk around: x, z, radius */
  var OBS = [[0, 0, 1.6, 'jar'], [TX - 1.1, -0.1, 1.15], [TX, -0.1, 1.15], [TX + 1.1, -0.1, 1.15], [8.3, -0.9, 1.15, 'box'], [-5, -1.9, 0.8], [-6.7, -2.6, 0.7], [4.35, -2.75, 0.5], [5.6, -1.7, 0.7], [2.95, -1.75, 0.95, 'cushion'], [-8, -0.7, 0.5], [-10, -2.4, 1.25, 'tree'], [TX + 3.75, -2.7, 0.75, 'barrel'], [TX + 5.35, -2.5, 0.65], [TX - 3.5, -2.5, 0.4]];
  /* places to be: the spot, where to jump from, how wide it is, and whether a cat goes there by itself */
  var PER = [
    { id: 'cushion', x: 2.95, y: 0.3, z: -1.75, bx: 2.95, bz: -0.35, w: 0.9, ry: -0.2, own: 1 }, { id: 'sill', x: 3.3, y: 1.13, z: -4.0, bx: 3.6, bz: -3.2, w: 0.7, ry: -0.2, own: 1 }, { id: 'sill2', x: 5.1, y: 1.13, z: -4.0, bx: 5.0, bz: -3.1, w: 0.7, ry: -0.3, own: 1 },
    { id: 'shelf', x: -6.3, y: 3.1, z: -4.0, bx: -5.7, bz: -3.1, w: 0.7, ry: 0.35, own: 1 }, { id: 'tree1', x: -10.65, y: 1.7, z: -2.35, bx: -10.9, bz: -0.7, w: 0.8, ry: 0.3, own: 1 }, { id: 'tree2', x: -9.4, y: 2.98, z: -2.35, bx: -9.1, bz: -0.7, w: 0.8, ry: 0.3, own: 1 },
    { id: 'box', x: 8.3, y: 0.06, z: -0.85, bx: 8.3, bz: 0.75, w: 0.9, ry: 0, own: 1, box: 1 }, { id: 'barrel', x: TX + 3.75, y: 1.53, z: -2.7, bx: TX + 3.6, bz: -1.4, w: 0.6, ry: -0.35, own: 1 },
    { id: 'jar', x: 0, y: 2.9, z: 0, bx: 2.1, bz: 1.0, w: 1.0, ry: 0 }, { id: 'chest', x: TX + 0.2, y: 1.72, z: 0.15, bx: TX + 2.4, bz: 1.2, w: 1.2, ry: 0 }, { id: 'books', x: -5.1, y: 0.74, z: -1.75, bx: -5, bz: -0.7, w: 0.5, ry: 0.3 }];
  function per(id) { return PER.filter(function (q) { return q.id === id; })[0]; }
  function pos(p) { return p.o.g.position; }
  function top(p) { return p.o.top * p.o.sc * (p.o.pose === 'loaf' || p.o.pose === 'sleep' ? 0.75 : 1); }
  function awake(p) { return p.o.pose !== 'sleep' && !p.held && !p.fall && !p.on; }
  /* the postman stands where he works; nobody sits on him */
  var MAN = [-99, 0, 0.75]; OBS.push(MAN);
  /* the stretch of table on screen right now */
  function range() { var r = K.range(); return [clamp(r[0] + 0.8, -11.5, 18), clamp(r[1] - 0.8, -10.5, 19.5)]; }

  /* ---------- finding a way ---------- */
  function hitObs(ax, az, bx, bz) { var dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1e-6, best = null, bt = 2; OBS.forEach(function (o) { var t = clamp(((o[0] - ax) * dx + (o[1] - az) * dz) / L, 0, 1), d = Math.hypot(ax + dx * t - o[0], az + dz * t - o[1]); if (d < o[2] + 0.3 && t < bt && Math.hypot(bx - o[0], bz - o[1]) > o[2] + 0.2 && Math.hypot(ax - o[0], az - o[1]) > o[2] + 0.2) { bt = t; best = o; } }); return best; }
  function path(ax, az, bx, bz, n) {
    var o = (n || 0) < 4 && hitObs(ax, az, bx, bz); if (!o) return [[bx, bz]]; var dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1, s = ((o[0] - ax) * dz - (o[1] - az) * dx) / L, side = s > 0 ? -1 : 1, R = o[2] + 0.5, nx = dz / L, nz = -dx / L;
    if (o[3] === 'jar') { if (nz * side > 0) side = -side; } else if (o[1] + nz * side * R < -3.3) side = -side;   // behind the glass, so the writing stays readable; never into the wall
    var wx = o[0] + nx * side * R, wz = clamp(o[1] + nz * side * R, -3.4, 2.7); if (Math.hypot(wx - ax, wz - az) < 0.15) return [[bx, bz]]; return path(ax, az, wx, wz, (n || 0) + 2).concat(path(wx, wz, bx, bz, (n || 0) + 1));
  }
  function push(g, r) { OBS.forEach(function (o) { var dx = g.x - o[0], dz = g.z - o[1], d = Math.hypot(dx, dz), m = o[2] + r; if (d < m) { d = d || 0.01; g.x = o[0] + dx / d * m; g.z = o[1] + dz / d * m; } }); g.z = clamp(g.z, -3.3, 2.75); g.x = clamp(g.x, -12.5, 20.5); }
  function spot(p, lo, hi) {
    var r = range(), a = lo == null ? r[0] : lo, b = hi == null ? r[1] : hi; for (var i = 0; i < 50; i++) { var wide = i > 20 ? (i - 20) * 0.12 : 0, x = clamp(rnd(a - wide, b + wide), -12, 20), z = rnd(-1.4, 2.3); if (Math.abs(x) < 2.1 && z > -0.5) continue; if (Math.abs(x - TX) < 1.9 && z > -0.5) continue; if (MAN[0] > -50 && Math.abs(x - MAN[0]) < 1.15 && z > MAN[1] - 0.4) continue; if (OBS.some(function (o) { return Math.hypot(x - o[0], z - o[1]) < o[2] + 0.55; })) continue; if (P.list.some(function (q) { var g = pos(q), t = q.to || [g.x, g.z]; return q !== p && Math.hypot(x - t[0], z - t[1]) < 1.35; })) continue; return [x, z]; } return [rnd(a, b), 1.6];
  }

  /* ---------- steps ---------- */
  function go(x, z, fast) { return { k: 'go', x: x, z: z, run: fast }; }
  function doit(pose, ms, ry, f) { return { k: 'do', pose: pose, ms: ms, ry: ry, f: f }; }
  function hop(x, y, z, high) { return { k: 'hop', x: x, y: y, z: z, h: high || 0.7 }; }
  function fn(f) { return { k: 'fn', f: f }; }
  function toPerch(p, q, fast) { q.by = p; return [go(q.bx, q.bz, fast), hop(q.x, q.y, q.z, 0.5 + q.y * 0.12), fn(function () { p.per = q; })]; }
  function free(p) { PER.forEach(function (q) { if (q.by === p) q.by = null; }); }
  /* drop everything and do this instead */
  function set(p, l) {
    var g = pos(p); if (p.held) return; if (p.on) { p.on.under = null; p.on = null; } p.s = null; p.to = null; var q = p.per; p.per = null; free(p); p.o.look = 0;
    if (q) l = [hop(q.bx, 0, q.bz, 0.35)].concat(l); else if (g.y > 0.05) { p.fall = { v: 0, y: 0 }; p.q = l; return; } p.q = l;
  }
  function turn(p, ry, dt) { var r = p.o.g.rotation, d = ry - r.y; d = Math.atan2(Math.sin(d), Math.cos(d)); r.y += d * Math.min(1, dt * 0.012); }
  function step(p, dt) {
    var o = p.o, g = o.g.position, s = p.s, d, dx, dz, v;
    if (p.held) { o.pose = 'held'; return; }
    if (p.on) { var b = p.on, h = pos(b); if (b.held || b.fall || P.list.indexOf(b) < 0) { p.on.under = null; p.on = null; p.fall = { v: 0, y: 0 }; } else { g.set(h.x, h.y + b.o.top * b.o.sc * (1 - b.o.sq * 0.3) + b.o.body.position.y, h.z); p.onT -= dt; if (p.onT < 0) { p.on.under = null; p.on = null; p.q = [hop(h.x + (h.x > K.cx() ? -1.3 : 1.3), 0, clamp(h.z + 0.4, -2, 2.4), 0.5), doit('cheer', 700, 0)]; p.s = null; } return; } }
    if (p.fall) { var f = p.fall; f.v += dt * 0.026; o.pose = 'air'; o.lean *= 0.9; g.x += (f.vx || 0) * dt * 0.001; if (f.tx != null) { g.x += (f.tx - g.x) * Math.min(1, dt * 0.012); g.z += (f.tz - g.z) * Math.min(1, dt * 0.012); } g.y -= f.v * dt * 0.001 * 1.0; if (g.y <= f.y) { g.y = f.y; if (f.tx != null) { g.x = f.tx; g.z = f.tz; } else push(g, 0.5); p.fall = null; o.sq = 1; o.lean = 0; o.pose = 'idle'; K.puff(g.x, g.y + 0.06, g.z, 6, 0xe8d9c0, 1); if (f.then) f.then(); } return; }
    if (!s) { s = p.s = p.q.shift(); if (!s) { if (!away) decide(p); else { o.pose = 'sit'; turn(p, 0, dt); } return; } s.t = 0; }
    s.t += dt; var end = function () { p.s = null; p.to = null; };
    if (s.k === 'fn') { s.f(); end(); }
    else if (s.k === 'do') { o.pose = s.pose; if (s.ry != null) turn(p, s.ry, dt); if (s.f) s.f(s.t, dt); if (s.t >= s.ms) end(); }
    else if (s.k === 'go') {
      if (!s.path) { s.path = path(g.x, g.z, s.x, s.z); p.to = [s.x, s.z]; } var w = s.path[0]; dx = w[0] - g.x; dz = w[1] - g.z; d = Math.hypot(dx, dz); v = (s.run ? 4.7 : 1.55) * (p.b === 3 ? 0.8 : p.b === 2 && s.run ? 1.15 : 1) * dt * 0.001; o.pose = s.run ? 'run' : 'walk';
      if (d <= v + 0.02) { g.x = w[0]; g.z = w[1]; s.path.shift(); if (!s.path.length) { end(); o.pose = 'idle'; } } else { g.x += dx / d * v; g.z += dz / d * v; turn(p, Math.atan2(dx, dz), dt); } if (s.run && Math.random() < 0.08) K.puff(g.x, 0.08, g.z, 1, 0xd8c3a5, 0.4); if (s.t > 14000) end();
    }
    else if (s.k === 'hop') {
      if (!s.a) { s.a = g.clone(); s.ms = 260 + Math.hypot(s.x - g.x, s.z - g.z) * 70 + Math.abs(s.y - g.y) * 90; } if (s.t < 130) { o.pose = 'crouch'; turn(p, Math.atan2(s.x - s.a.x, s.z - s.a.z) * 0.6, dt); return; }
      d = Math.min(1, (s.t - 130) / s.ms); o.pose = 'air'; g.set(s.a.x + (s.x - s.a.x) * d, s.a.y + (s.y - s.a.y) * d + Math.sin(d * PI) * (s.h + Math.max(0, s.a.y - s.y) * 0.1), s.a.z + (s.z - s.a.z) * d); if (d >= 1) { g.set(s.x, s.y, s.z); o.sq = 0.9; o.pose = 'idle'; end(); }
    }
    else if (s.k === 'chase') {
      var at = s.at(); if (!at || s.t > s.ms) { end(); return; } dx = at[0] - g.x; dz = at[1] - g.z; d = Math.hypot(dx, dz); turn(p, Math.atan2(dx, dz), dt); if (d < s.r) { o.pose = 'bat'; if (!s.near || s.t - s.near > 380) { s.near = s.t; if (s.hit(d) === false) end(); } return; }
      v = (s.v || 4.4) * dt * 0.001; o.pose = 'run'; g.x += dx / d * Math.min(v, d); g.z += dz / d * Math.min(v, d); push(g, 0.35);
    }
  }

  /* ---------- by itself ---------- */
  function lookOut(p) { return doit('sit', rnd(3500, 8000), clamp(-pos(p).x * 0.02, -0.3, 0.3), function () { p.o.look = clamp((K.ptr().x - pos(p).x) * 0.12, -0.5, 0.5); }); }
  function calm(p) { var r = rnd(-0.45, 0.45), l = [lookOut(p), doit('groom', rnd(3000, 6000), r), doit('loaf', rnd(5000, 11000), r), doit('yawn', 2600, r), doit('idle', rnd(1500, 3000), r)]; if (!p.per) l.push(doit('roll', rnd(2500, 4500), 0)); return pick(l); }
  function decide(p) {
    var t = p.tr, r = Math.random(), g = pos(p), rg = range(), seen = g.x > rg[0] - 0.5 && g.x < rg[1] + 0.5; p.o.look = 0;
    if (p.per) { if (p.per.box && r < 0.5) { p.q = [doit('crouch', rnd(1500, 3000), 0), doit('cheer', 900, 0), doit('crouch', rnd(1200, 2600), 0)]; return; } if (r < 0.3 + t[0] * 0.4) p.q = [doit('yawn', 2400, p.per.ry), doit('sleep', rnd(9000, 22000) * (0.6 + t[0]), p.per.ry)]; else if (r < 0.7) p.q = [calm(p)]; else set(p, []); return; }
    if (!seen && Math.random() < 0.75) { var c = spot(p); p.q = [go(c[0], c[1], true)]; return; }
    var pals = P.list.filter(function (q) { return q !== p && !q.per && awake(q) && !q.on && !q.under; });
    if (r < 0.2 * t[2] + 0.1) { var l = PER.filter(function (q) { return q.own && !q.by && q.x > rg[0] - 1 && q.x < rg[1] + 1 && (t[2] > 0.3 || q.y < 1.2); }); if (l.length) { p.q = toPerch(p, pick(l)).concat([calm(p)]); return; } }
    if (r < 0.16 + 0.34 * t[1]) {
      var kind = Math.random(); if (kind < 0.4 && pals.length) { chase(p, pick(pals)); return; } if (kind < 0.6 && !away && 0 > rg[0] && 0 < rg[1]) { var sd = g.x > 0 ? 1 : -1; p.q = [go(sd * 2.05, 0.35, false), doit('bat', 1700, -sd * 1.45, function (ms) { if (Math.floor(ms / 480) !== p.tap) { p.tap = Math.floor(ms / 480); K.nudge(0.22); } }), doit('sit', 1600, 0)]; return; }
      if (kind < 0.8) { p.q = [0, 1, 2].map(function () { var c = spot(p); return go(c[0], c[1], true); }).concat([doit('roll', 1800, 0)]); return; } p.q = [doit('crouch', 700, 0), hop(clamp(g.x + rnd(-1.2, 1.2), rg[0], rg[1]), 0, clamp(g.z + rnd(-0.5, 0.5), -1.5, 2.3), 0.8), doit('bat', 900, 0), calm(p)]; return;
    }
    if (r < 0.62 - 0.2 * t[0]) { var s = spot(p); p.q = [go(s[0], s[1], false), calm(p)]; return; }
    p.q = [calm(p)]; if (t[0] > 0.6 && Math.random() < 0.4) p.q = [doit('yawn', 2400, 0), doit('sleep', rnd(8000, 18000), 0.2)];
  }
  /* one runs, the other goes after it, and they end up in a heap */
  function chase(a, b) {
    var pts = [0, 1, 2].map(function () { return spot(b); }), fin = false; set(b, pts.map(function (c) { return go(c[0], c[1], true); }).concat([fn(function () { fin = true; }), doit('bat', 1100, 0), doit('dance', 1200, 0)]));
    set(a, [doit('crouch', 450, null), { k: 'chase', ms: 9000, r: 0.95, v: 4.3, at: function () { var g = pos(b); return b.held || b.per ? null : [g.x, g.z]; }, hit: function () { return !fin; } }, doit('bat', 900, null), doit('cheer', 900, 0)]);
  }

  /* ---------- your hand ---------- */
  P.hit = function (q) {
    var best = null, bd = 1e9; P.list.forEach(function (p) { var o = p.o, g = o.g.position, low = o.pose === 'loaf' || o.pose === 'sleep' || o.pose === 'roll', c = K.project(g.x, g.y + (low ? 0.5 : 0.95) * o.sc, g.z + 0.3), e = K.project(g.x + 0.72 * o.sc, g.y, g.z + 0.3), u = Math.max(22, Math.abs(e.x - K.project(g.x, g.y, g.z + 0.3).x)), d = Math.hypot(q.x - c.x, (q.y - c.y) * (low ? 1 : 0.72)); if (d < u && d - g.z * 4 < bd) { bd = d - g.z * 4; best = p; } }); return best;
  };
  var HI = ['Eh!', 'Wuu~', 'Turunkan aku!', 'Hehe', 'Tinggi ni bro'];
  P.grab = function (p, q) { if (p.on) { p.on.under = null; p.on = null; } if (p.under) p.under.onT = 0; free(p); p.per = null; p.s = null; p.q = []; p.fall = null; p.held = true; held = p; p.vx = p.vy = 0; p.hz = clamp(pos(p).z, 0.9, 1.7); p.o.look = 0; p.liftY = pos(p).y; P.move(q, 0); if (Math.random() < 0.6) K.say(p.o, pick(HI), 1200); };
  P.move = function (q) { if (!held) return; var w = K.onPlane(q, held.hz), t = performance.now(), dt = Math.max(8, t - (held.ht || t - 16)); held.ht = t; var nx = clamp(w.x, -12.5, 20.5), ny = clamp(w.y - 1.25 * held.o.sc, 0, 7); held.vx = held.vx * 0.6 + (nx - (held.tx == null ? nx : held.tx)) / dt * 1000 * 0.4; held.tx = nx; held.ty = ny; };
  /* letting go: onto whatever is under the paws: a shelf, the jar, another cat, or the table */
  P.drop = function () {
    var p = held; if (!p) return; held = null; p.held = false; var g = pos(p), o = p.o; if (p.tx != null) { g.x = p.tx; g.y = p.ty; g.z = p.hz; } var f = K.project(g.x, g.y + 0.15, g.z), hit = null, bd = 1e9; p.tx = null;
    P.list.forEach(function (b) { if (b === p || b.on || b.under || b.fall || b.held || b.o.pose === 'sleep') return; var h = pos(b), c = K.project(h.x, h.y + top(b), h.z), d = Math.abs(c.x - f.x), u = Math.abs(K.project(h.x + 0.6, h.y, h.z).x - K.project(h.x, h.y, h.z).x); if (d < u && f.y < c.y + u * 0.7 && c.y - f.y < u * 2.4 && d < bd) { bd = d; hit = b; } });
    if (hit) { hit.q = [doit('up', 4600, 0), doit('yawn', 1500, 0)]; hit.s = null; hit.under = p; p.on = hit; p.onT = 4200; o.pose = 'cheer'; p.o.lean = 0; o.sq = hit.o.sq = 0.8; o.g.rotation.y = 0; K.say(hit.o, pick(['Berat la!', 'Aduh…', 'Kuat aku ni']), 1500); setTimeout(function () { if (p.on) o.pose = 'cheer'; }, 60); return; }
    var q = null; bd = 1e9; PER.forEach(function (e) { if (e.by && e.by !== p || (e.id === 'jar' || e.id === 'chest') && K.busy()) return; var c = K.project(e.x, e.y, e.z), u = Math.abs(K.project(e.x + e.w, e.y, e.z).x - c.x), d = Math.abs(c.x - f.x); var far = Math.abs(c.y - f.y) + d; if (d < u * 1.1 && f.y < c.y + u * 0.85 && c.y - f.y < u * 2.6 && far < bd) { bd = far; q = e; } });
    if (q) { q.by = p; p.fall = { v: 0.4, y: q.y, tx: q.x, tz: q.z, then: function () { p.per = q; if (q.id === 'jar') K.nudge(0.8); if (q.id === 'chest') K.jingle(); p.q = [q.box ? doit('crouch', 1400, 0) : doit('sit', 1200, q.ry), doit(q.id === 'chest' ? 'roll' : pick(['loaf', 'groom', 'wave']), 4200, q.ry)]; if (q.id === 'chest') K.say(o, 'Kaya!', 1300); } }; if (g.y < q.y) g.y = q.y + 0.05; return; }
    var high = g.y; p.fall = { v: 0.2, y: 0, vx: clamp(p.vx, -7, 7), then: function () { p.q = high > 2.6 ? [doit('sad', 900, 0), doit('cheer', 700, 0)] : [doit(pick(['wave', 'cheer', 'groom', 'sit']), 1500, 0)]; if (Math.abs(p.vx) > 3.5) { var c = spot(p); p.q = [go(c[0], c[1], true), doit('dance', 1300, 0)]; } } };
  };
  P.held = function () { return held; };
  /* a tap is a stroke; too many and it has had enough */
  var PET = [['cheer', 1300], ['roll', 2600], ['wave', 1500], ['groom', 2200], ['dance', 1600], ['yawn', 2400]];
  P.tap = function (p) {
    var o = p.o, g = o.g.position; if (away || p.held || p.fall) return; p.taps = clock - (p.last || -9e9) < 1300 ? p.taps + 1 : 1; p.last = clock; o.sq = 0.6;
    if (p.taps >= 7) { p.taps = 0; K.say(o, 'Cukup la!', 1300); var c = spot(p); set(p, [go(c[0], c[1], true), doit('sad', 1600, 0)]); return; }
    for (var i = 0; i < 2; i++) K.heart(g.x + rnd(-0.4, 0.4), g.y + top(p) * 0.9 + i * 0.25, g.z + 0.5); if (o.pose === 'sleep') { p.s = null; p.q = [doit('yawn', 1800, 0), doit('loaf', 4000, 0)]; K.say(o, 'Hmm?', 1100); return; } if (p.on || p.under) return;
    var a = PET[(p.pn = (p.pn || 0) + 1 + Math.floor(Math.random() * 2)) % PET.length]; if (p.per && a[0] === 'roll') a = PET[0]; p.s = null; p.q = [doit(a[0], a[1], 0), lookOut(p)]; if (p.taps === 1) K.say(o, p.pn % 3 === 0 ? 'Purr…' : p.pn % 3 === 1 ? 'Meow!' : o.name, 1200);
  };
  /* tapping the empty table calls the nearest cat */
  P.call = function (w) { if (away || w.z < -3 || w.z > 2.9) return; var l = P.list.filter(function (p) { return awake(p) && !p.under; }).sort(function (a, b) { return Math.hypot(pos(a).x - w.x, pos(a).z - w.z) - Math.hypot(pos(b).x - w.x, pos(b).z - w.z); })[0]; if (!l) return; var g = { x: w.x, z: clamp(w.z, -2.4, 2.4) }; push(g, 0.45); K.star(g.x, 0.25, g.z, 0.5, 0xffffff); set(l, [go(g.x, g.z, Math.hypot(g.x - pos(l).x, g.z - pos(l).z) > 3), doit('sit', 2600, 0)]); };

  /* ---------- toys ---------- */
  function yarn() { var g = new T.Group(), m = K.kit.std(0xe8506a, 0.85), d = K.kit.std(0xb8324c, 0.85); K.kit.ball(0.3, 0.3, 0.3, m, 0, 0, 0, g); [[0, 0], [1.1, 0.3], [0.5, 1.2], [2.1, 0.8]].forEach(function (r) { var t = K.kit.mesh(new T.TorusGeometry(0.285, 0.035, 6, 22), d, g); t.rotation.set(r[0], r[1], 0); }); return g; }
  P.ball = function (at) { if (!ball) { ball = { g: yarn(), v: new T.Vector3(), left: 0 }; K.scene.add(ball.g); } var r = range(), side = Math.random() < 0.5 ? -1 : 1, x = at ? at.x : side < 0 ? r[0] + 0.5 : r[1] - 0.5; ball.held = false; ball.left = 45000; ball.kick = 0; ball.g.visible = true; ball.g.position.set(x, 3.4, 1.6); ball.g.scale.setScalar(1); ball.v.set(-side * rnd(3, 5), 1.5, rnd(-1.6, 0.4)); fetch(); };
  function fetch() { P.list.forEach(function (p) { if (away || p.held || p.on || p.under || p.fall) return; if (p.o.pose === 'sleep' && p.tr[0] > 0.6 || Math.random() > 0.35 + p.tr[1]) return; setTimeout(function () { if (p.held || !ball || !ball.left) return; set(p, [{ k: 'chase', ms: rnd(9000, 17000), r: 0.85, v: rnd(3.8, 4.9), at: function () { return ball.left > 0 && !ball.held ? [ball.g.position.x, ball.g.position.z] : null; }, hit: function () { if (ball.g.position.y > 1.6) return; var a = rnd(0, 6.28), s = rnd(2.5, 5); ball.v.set(Math.cos(a) * s, rnd(1.5, 3.6), Math.sin(a) * s * 0.5); ball.kick++; if (Math.random() < 0.22) return false; } }, doit(pick(['cheer', 'dance', 'roll']), 1500, 0)]); }, rnd(100, 700)); }); }
  P.hitBall = function (q) { if (!ball || ball.left <= 0) return false; var g = ball.g.position, c = K.project(g.x, g.y, g.z), u = Math.abs(K.project(g.x + 0.45, g.y, g.z).x - c.x); return Math.hypot(q.x - c.x, q.y - c.y) < Math.max(24, u); };
  P.moveBall = function (q) { var w = K.onPlane(q, 1.3), t = performance.now(), g = ball.g.position, dt = Math.max(8, t - (ball.ht || t - 16)); ball.ht = t; ball.held = true; ball.left = 45000; w.y = Math.max(0.3, w.y); ball.v.x = ball.v.x * 0.5 + clamp((w.x - g.x) / dt * 1000, -14, 14) * 0.5; ball.v.y = ball.v.y * 0.5 + clamp((w.y - g.y) / dt * 1000, -9, 9) * 0.5; g.set(clamp(w.x, -12, 20), w.y, 1.3); };
  P.kickBall = function () { ball.v.set((Math.random() - 0.5) * 9, 6, (Math.random() - 0.5) * 3); ball.left = 45000; fetch(); };
  P.dropBall = function () { ball.held = false; ball.v.z = -Math.min(3, Math.abs(ball.v.x) * 0.25); fetch(); };
  function roll(dt) {
    if (!ball || ball.left <= 0) return; ball.left -= dt; if (ball.left <= 0) { K.puff(ball.g.position.x, 0.3, ball.g.position.z, 8, 0xe8506a, 1); ball.g.visible = false; return; } if (ball.held) return; var g = ball.g.position, v = ball.v, d = dt * 0.001, R = 0.3;
    v.y -= 15 * d; g.x += v.x * d; g.y += v.y * d; g.z += v.z * d; if (g.y < R) { g.y = R; if (v.y < -1.2) v.y *= -0.55; else v.y = 0; var k = Math.pow(0.55, d); v.x *= k; v.z *= k; } if (g.z < -3.6) { g.z = -3.6; v.z = Math.abs(v.z) * 0.7; } if (g.z > 2.9) { g.z = 2.9; v.z = -Math.abs(v.z) * 0.7; } if (g.x < -12) { g.x = -12; v.x = Math.abs(v.x) * 0.7; } if (g.x > 20) { g.x = 20; v.x = -Math.abs(v.x) * 0.7; }
    if (g.y < 2) OBS.forEach(function (o) { var dx = g.x - o[0], dz = g.z - o[1], e = Math.hypot(dx, dz), m = o[2] * 0.92 + R; if (e < m && e > 0.01) { dx /= e; dz /= e; var n = v.x * dx + v.z * dz; g.x = o[0] + dx * m; g.z = o[1] + dz * m; if (n < 0) { v.x -= 1.7 * n * dx; v.z -= 1.7 * n * dz; if (o[3] === 'jar' && n < -1.5) K.nudge(0.5); } } }); ball.g.rotation.z -= v.x * d / R; ball.g.rotation.x += v.z * d / R;
  }
  P.feed = function () {
    if (bowl || away) return; for (var c, n = 0; n < 60; n++) { c = [K.cx() + rnd(-4.2, 4.2), rnd(0.4, 1.3)]; if (!OBS.some(function (o) { return Math.hypot(c[0] - o[0], c[1] - o[1]) < o[2] + 1.45; })) break; } var g = new T.Group(), k = K.kit; k.mesh(new T.CylinderGeometry(0.62, 0.5, 0.3, 22), k.std(0x3f8fd0, 0.4), g, 0, 0.15, 0); var food = k.mesh(new T.SphereGeometry(0.52, 14, 8), k.std(0x8a5230, 0.9), g, 0, 0.28, 0); food.scale.y = 0.45; for (var i = 0; i < 9; i++) k.ball(0.07, 0.05, 0.07, k.std(i % 2 ? 0xc98a4a : 0x6e3f22, 0.9), Math.cos(i * 2.4) * 0.3, 0.46 + (i % 3) * 0.03, Math.sin(i * 2.4) * 0.3, g);
    g.position.set(c[0], 5, Math.max(0, c[1])); K.scene.add(g); bowl = { g: g, t: 0, food: food }; K.tw(420, function (t) { g.position.y = 5 * (1 - t); }, K.E.inn).then(function () { K.puff(g.position.x, 0.1, g.position.z, 8, 0xe8d9c0, 1); K.nudge(0.3); });
    var a = [[-1.05, 0.05, 1.4], [1.05, 0.05, -1.4], [-0.6, -0.95, 0.6], [0.6, -0.95, -0.6]]; P.list.forEach(function (p, i) { if (p.held || p.on || p.under) return; setTimeout(function () { set(p, (p.o.pose === 'sleep' ? [doit('yawn', 900, 0)] : []).concat([go(g.position.x + a[i][0], g.position.z + a[i][1], true), doit('eat', rnd(4200, 5600), a[i][2]), fn(function () { K.heart(pos(p).x, pos(p).y + top(p), pos(p).z + 0.4); }), doit('groom', 2600, 0)])); }, 250 + i * 140); }); K.say(P.list[0] ? P.list[0].o : null, 'Makan!', 1300);
  };
  P.laser = function (on) { if (on === !!P.lit) return; P.lit = on; if (!dot) { dot = new T.Group(); [[0.11, 1, 0xff2a3c], [0.24, 0.35, 0xff6a78]].forEach(function (q) { var m = new T.Mesh(new T.SphereGeometry(q[0], 10, 8), new T.MeshBasicMaterial({ color: K.kit.lin(q[2]), transparent: true, opacity: q[1], depthWrite: false, toneMapped: false })); m.scale.y = 0.5; dot.add(m); }); K.scene.add(dot); dot.position.set(K.cx(), 0.05, 1.5); } dot.visible = on; P.idleT = 0; if (on) P.list.forEach(function (p, i) { if (p.held || p.on || p.under) return; hunt(p, i); }); };
  P.point = function (q) { if (!P.lit) return; var w = K.ground(q); dot.position.set(clamp(w.x, -12, 20), w.y, w.z); P.idleT = 0; };
  function hunt(p, i) { var a = i * 1.6; set(p, [{ k: 'chase', ms: 60000, r: 0.62, v: 3.6 + p.tr[1] * 1.6, at: function () { return P.lit ? [dot.position.x + Math.cos(a) * 0.5, clamp(dot.position.z, -3.1, 2.6) + Math.sin(a) * 0.3] : null; }, hit: function () { p.o.sq = 0.6; if (dot.position.y > 0.6 || Math.random() < 0.3) { p.q = [hop(pos(p).x, 0, pos(p).z, clamp(dot.position.y - 0.9, 0.5, 2.6)), fn(function () { if (P.lit) hunt(p, i); })]; return false; } } }]); }

  /* ---------- reactions, the payday scene, coming and going ---------- */
  P.react = function (ps, both, ms) { if (away) return null; var c = K.cx(), l = P.list.filter(function (p) { return awake(p) && !p.on && !p.under; }).sort(function (a, b) { return Math.abs(pos(a).x - c) - Math.abs(pos(b).x - c); }).slice(0, both ? 4 : 2); l.forEach(function (p, i) { setTimeout(function () { if (p.held || p.fall || away || p.s && (p.s.k === 'hop')) return; p.s = null; p.q = [doit(ps, ms || 2200, 0)]; }, i * 120); }); return l[0] ? l[0].o : null; };
  P.shoo = function (id) { P.list.forEach(function (p) { if (p.per && p.per.id === id) set(p, [doit('cheer', 900, 0)]); }); };
  /* some of them come along when the view moves to the other corner */
  P.follow = function (x) { P.list.forEach(function (p, i) { if (p.held || p.on || p.under || away || p.o.pose === 'sleep' && p.tr[0] > 0.5 || Math.random() < 0.15) return; setTimeout(function () { if (p.held || away) return; var c = spot(p, x - 3, x + 3.4); set(p, [go(c[0], c[1], true), calm(p)]); }, i * 220); }); };
  P.crew = function () { P.laser(false); held = null; away = true; if (ball) { ball.left = 0; ball.g.visible = false; } if (bowl) { K.scene.remove(bowl.g); bowl = null; } PER.forEach(function (q) { q.by = null; }); return P.list.map(function (p) { if (p.fall || p.held || p.on || p.s && p.s.k === 'hop') { pos(p).y = 0; push(pos(p), 0.4); } if (p.o.pose !== 'sleep' && p.o.pose !== 'loaf') p.o.pose = 'sit'; p.q = []; p.s = p.per = p.on = p.under = p.fall = p.to = null; p.held = false; p.crew = true; p.o.look = 0; p.o.lean = 0; return p.o; }); };
  P.release = function () { away = false; P.list.forEach(function (p) { var g = pos(p); p.crew = false; p.o.lean = 0; p.o.marker = false; p.o.sc = X.BREEDS[p.b].sc || 1; p.q = []; p.s = null; if (g.y > 0.05) p.fall = { v: 0, y: 0 }; else push(g, 0.4); }); };
  P.moving = function () { return !!held || !!P.lit || ball && ball.left > 0 && ball.v.length() > 0.1 || P.list.some(function (p) { return p.fall || p.s && p.s.k !== 'do'; }); };
  function breedOf(i, d) { return (d * 3 + i * 2) % 7 + 1; }
  P.fill = function (dayNo) {
    P.list.forEach(function (p) { K.scene.remove(p.o.g); }); P.list = []; PER.forEach(function (q) { q.by = null; }); held = null; var i = 0, first = ['cushion', null, 'sill', 'shelf'];
    (function next() { if (i >= limit) return; if (away) { setTimeout(next, 1500); return; } var b = breedOf(i, dayNo + P.day), o = X.cat(b), p = { o: o, b: b, tr: TR[b], q: [], s: null, taps: 0, pn: i }, q = first[i] && per(first[i]), rg = range(); if (q && (q.x < rg[0] - 0.6 || q.x > rg[1] + 0.6)) q = null; K.scene.add(o.g); if (q && !q.by) { q.by = p; p.per = q; o.g.position.set(q.x, q.y, q.z); o.g.rotation.y = q.ry; p.q = [doit(i === 1 ? 'sit' : pick(['sleep', 'loaf', 'sit']), rnd(4000, 9000), q.ry)]; } else { var c0 = spot(p); o.g.position.set(c0[0], 0, c0[1]); p.q = [lookOut(p)]; } o.sq = 0.7; P.list.push(p); i++; setTimeout(next, 60); })();
  };
  /* the breeds that live here today */
  P.cast = function (dayNo) { var o = []; for (var i = 0; i < limit; i++) o.push(breedOf(i, dayNo + P.day)); return o; };
  P.limit = function (n) { limit = n; P.list.splice(n).forEach(function (p) { free(p); K.scene.remove(p.o.g); }); };
  P.act = function (k) { var p = P.list.filter(function (q) { return awake(q) && !q.per; })[0] || P.list[0], q; if (!p) return; if (k === 'chase') { q = P.list.filter(function (z) { return z !== p; })[0]; if (q) chase(p, q); } else if (k === 'zoom') P.list.forEach(function (z) { set(z, [0, 1, 2, 3].map(function () { var c = spot(z); return go(c[0], c[1], true); }).concat([doit('roll', 2000, 0)])); }); else if (k === 'climb') { q = PER.filter(function (z) { return z.own && !z.by && z.y > 1 && Math.abs(z.x - K.cx()) < 8; }).sort(function (a, b) { return Math.abs(a.x - K.cx()) - Math.abs(b.x - K.cx()); })[0]; if (q) { free(p); var l = toPerch(p, q, true).concat([doit('groom', 3000, q.ry)]); set(p, l); q.by = p; } } else if (k === 'box') { q = per('box'); if (!q.by) { set(p, []); p.q = p.q.concat(toPerch(p, q, true)); } } else if (k === 'nap') P.list.forEach(function (z) { if (!z.per) set(z, [doit('yawn', 2000, 0), doit('sleep', 9000, 0.2)]); }); };
  P.init = function (kit) { K = kit; };
  P.frame = function (dt) {
    var mp = Ga.Wall && Ga.Wall.at && Ga.Wall.at(); MAN[0] = mp ? mp.x : -99; MAN[1] = mp ? mp.z : 0; clock += dt; if (held) { var g = pos(held); g.x += (held.tx - g.x) * Math.min(1, dt * 0.03); g.y += (held.ty - g.y) * Math.min(1, dt * 0.03); g.z += (held.hz - g.z) * Math.min(1, dt * 0.02); held.vx *= 0.93; held.o.lean += (clamp(held.vx * 0.07, -0.7, 0.7) - held.o.lean) * Math.min(1, dt * 0.012); turn(held, 0, dt); }
    P.list.forEach(function (p, i) { if (!p.crew) step(p, dt); X.catFrame(p.o, dt); if (p.on) p.o.pose = 'cheer'; if (!p.crew && p.o.pose === 'sleep' && !K.reduced && Math.random() < dt / 2600) K.zed(p.o); });
    roll(dt); if (bowl) { bowl.t += dt; bowl.food.scale.y = 0.45 * clamp(1.6 - bowl.t / 6500, 0.05, 1); if (bowl.t > 8800) { K.puff(bowl.g.position.x, 0.25, bowl.g.position.z, 8, 0x3f8fd0, 1); K.scene.remove(bowl.g); bowl = null; } }
    if (P.lit) { P.idleT += dt; dot.children[1].scale.setScalar(1 + Math.sin(clock / 90) * 0.2); if (P.idleT > 25000) { P.laser(false); if (P.onLaser) P.onLaser(false); } }
  };
})(window);
