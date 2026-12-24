/* A pixel cat that lives on the page. It walks, sits, sleeps and eats on its own, and you can play with it:
   tap = pet, double-tap = throw it a fish, drag = pick it up by the scruff, let go while moving = throw it.
   It also reacts to each day saved on Home (Cat.react): overtime, leave, unpaid and so on each get their own scene.
   Decorative; can be turned off in More. Every pose is drawn on a 44×38 grid in shaded, outlined layers.
   It can stand on the top edge of any card, not only on the ground. */
(function (G) {
  'use strict';
  var Ga = G.Gaji, St = Ga.St, U = Ga.U;
  var W = 44, H = 38, SC = (G.devicePixelRatio || 1) >= 2 && G.innerWidth < 700 ? 1.5 : 2, CW = W * SC, CH = H * SC, KEY = 'gaji-cat', TIPKEY = 'gaji-cat-tip';
  var host, el, cv, ctx, timer = null, raf = 0, lastT = 0, lastFrame = 0, sayT = null, reduced = false, g = [];
  var C = { x: 30, top: 0, vx: 0, vy: 0, rot: 0, spin: 0, hit: 0, dir: 1, state: 'sit', frame: 0, until: 0, target: 0, mood: '', pose: '', opt: null, dance: false, speed: 0, on: null, leap: false };
  var drag = null, lastTap = 0, fish = null;
  var PAL = { a: '#FFC47A', b: '#F7A84F', c: '#DB8432', d: '#C46A1F', q: '#E6CDAE', i: '#6E4FA8', w: '#FFF1DC', o: '#4A2E1B', k: '#2B2233', s: '#FFFFFF', p: '#F58CA0', r: '#FBB7A8', m: '#B5475B', u: '#6C9BE8', v: '#3F6FBE', f: '#B9703F', y: '#8FB8F0', x: '#FF6B8B', h: '#FFC2D0', t: '#F6C343', g: '#57D496', c: '#AEB8C4', e: '#A8D08D' };
  function rnd(n) { return Math.floor(Math.random() * n); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---- drawing: a 44×38 grid. Every part is its own layer with shading and an outline, so the head reads in front of the body ---- */
  var L = [];
  function clear() { g = []; for (var y = 0; y < H; y++) { var row = []; for (var x = 0; x < W; x++) row.push(''); g.push(row); } }
  function set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < H) L[y * W + x] = c; }
  function on(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < W && y >= 0 && y < H && L[y * W + x]) L[y * W + x] = c; }
  function rect(x, y, w, h, c) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) set(x + i, y + j, c); }
  function disc(cx, cy, rx, ry, c, mask) { for (var y = Math.ceil(cy - ry); y <= cy + ry; y++) for (var x = Math.ceil(cx - rx); x <= cx + rx; x++) { var a = (x - cx) / rx, b = (y - cy) / ry; if (a * a + b * b <= 1.02) (mask ? on : set)(x, y, c); } }
  function limb(x0, y0, x1, y1, r, c) { var n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) + 1; for (var i = 0; i <= n; i++) disc(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, r, r, c); }
  function layer(fn) {
    L = new Array(W * H); fn();
    var at = function (x, y) { return x >= 0 && x < W && y >= 0 && y < H ? L[y * W + x] : 0; }, sh = {}, x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { var k = at(x, y); if (k === 'b') { if (!at(x, y + 1) || !at(x, y + 2) || (!at(x + 1, y) && !at(x, y + 4))) sh[y * W + x] = 'c'; else if (!at(x, y - 1)) sh[y * W + x] = 'a'; } else if (k === 'w' && (!at(x, y + 1))) sh[y * W + x] = 'q'; }
    Object.keys(sh).forEach(function (i) { L[i] = sh[i]; });
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) g[y][x] = 'o';
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (at(x, y)) g[y][x] = at(x, y);
  }
  function put(x, y, w, h, c) { for (var j = 0; j < h; j++) for (var i = 0; i < w; i++) { var a = Math.round(x) + i, b = Math.round(y) + j; if (a >= 0 && a < W && b >= 0 && b < H) g[b][a] = c; } }
  function tail(x, y, dir, f, up, sp) { layer(function () { for (var i = 0; i <= 13; i++) { var s = Math.sin(f * (sp || 0.35) - i * 0.32) * i * 0.2, c = i > 11 || i % 5 === 3 ? 'd' : 'b'; disc(x + dir * (up ? Math.min(i, 5) * 0.8 : i * 0.75) + s, y - (up ? i * 1.05 : Math.max(0, i - 3) * 1.1), 1.7, 1.7, c); } }); }

  /* mode: open | blink | happy | meow | yawn | wide | dizzy | coin | shades | sick | sad | cry0 | cry1 | hunt.  o: droop, tw (ear twitch) */
  function head(cx, cy, mode, o) {
    o = o || {}; var D = o.droop, i, j, s;
    layer(function () {
      if (D) { [-1, 1].forEach(function (d) { for (i = 0; i < 6; i++) disc(cx + d * (10 + i * 0.8), cy - 4 + i, 2, 1.6, 'b'); for (i = 1; i < 5; i++) set(cx + d * (11 + i * 0.7), cy - 4 + i, 'p'); }); }
      else [-1, 1].forEach(function (d) { var tw = o.tw && d > 0 ? 1 : 0; for (j = 0; j < 9; j++) for (i = 0; i <= j * 0.85 + 0.6; i++) { set(cx + d * (10 - i + (j < 3 ? tw : 0)), cy - 14 + j + tw, i > 0 && i < j * 0.85 - 0.6 && j > 2 ? 'p' : 'b'); } });
      disc(cx, cy, 11.3, 8.6, 'b');
      disc(cx, cy + 5, 6.2, 3.5, 'w', 1);
      [-3, 0, 3].forEach(function (x) { rect(cx + x, cy - 8, 1, x ? 3 : 4, 'd'); });
      [-1, 1].forEach(function (d) { on(cx + d * 11, cy, 'd'); on(cx + d * 10, cy, 'd'); on(cx + d * 11, cy + 2, 'd'); on(cx + d * 10, cy + 2, 'd'); });
      [-1, 1].forEach(function (d) { on(cx + d * 8, cy + 4, mode === 'sick' ? 'e' : 'r'); on(cx + d * 9, cy + 4, mode === 'sick' ? 'e' : 'r'); });
    });
    var lx = cx - 7, rx = cx + 4, ey = cy - 1, m = 'w';
    var arc = function (x, up) { put(x, ey + (up ? 2 : 1), 1, 1, 'k'); put(x + 1, ey + (up ? 1 : 2), 2, 1, 'k'); put(x + 3, ey + (up ? 2 : 1), 1, 1, 'k'); };
    if (mode === 'blink' || mode === 'sick' || mode === 'yawn') { arc(lx, false); arc(rx, false); if (mode === 'yawn') m = 'Y'; if (mode === 'sick') m = 'n'; }
    else if (mode === 'happy') { arc(lx, true); arc(rx, true); m = 'S'; }
    else if (mode === 'dizzy') { [lx, rx].forEach(function (x) { put(x, ey, 1, 1, 'k'); put(x + 3, ey, 1, 1, 'k'); put(x + 1, ey + 1, 2, 2, 'k'); put(x, ey + 3, 1, 1, 'k'); put(x + 3, ey + 3, 1, 1, 'k'); }); m = 'o'; }
    else if (mode === 'wide') { [lx, rx].forEach(function (x) { put(x, ey - 1, 4, 6, 's'); put(x + 1, ey + 1, 2, 2, 'k'); }); m = 'o'; }
    else if (mode === 'coin') { [lx, rx].forEach(function (x) { put(x, ey - 1, 4, 6, 'f'); put(x, ey, 4, 4, 't'); put(x + 1, ey, 1, 4, 's'); }); m = 'Y'; }
    else if (mode === 'shades') { put(lx - 1, ey, 6, 3, 'k'); put(rx - 1, ey, 6, 3, 'k'); put(cx - 2, ey, 5, 1, 'k'); put(lx, ey, 1, 1, 's'); put(rx, ey, 1, 1, 's'); m = 'S'; }
    else if (mode === 'sad' || mode === 'cry0' || mode === 'cry1') {
      [lx, rx].forEach(function (x) { put(x, ey + 1, 4, 3, 'k'); put(x + 1, ey + 1, 1, 1, 's'); put(x + 1, ey + 3, 2, 1, 'i'); });
      put(lx, ey - 1, 2, 1, 'o'); put(lx + 2, ey - 2, 2, 1, 'o'); put(rx + 2, ey - 1, 2, 1, 'o'); put(rx, ey - 2, 2, 1, 'o');
      if (mode !== 'sad') { s = mode === 'cry0' ? 3 : 5; put(lx, ey + 4, 2, s, 'u'); put(rx + 2, ey + 4, 2, s, 'u'); } m = 'n';
    }
    else { [lx, rx].forEach(function (x) { put(x, ey, 4, 5, 'k'); put(x, ey, 1, 1, 'b'); put(x + 3, ey, 1, 1, 'b'); put(x, ey + 4, 1, 1, 'b'); put(x + 3, ey + 4, 1, 1, 'b'); put(x + 1, ey, 2, 2, 's'); put(x + 1, ey + 3, 2, 1, 'i'); }); if (mode === 'meow') m = 'O'; if (mode === 'hunt') { put(lx, ey, 4, 1, 'o'); put(rx, ey, 4, 1, 'o'); } }
    put(cx - 1, cy + 3, 3, 1, 'p'); put(cx, cy + 4, 1, 1, 'p');
    if (m === 'O') { put(cx - 1, cy + 5, 3, 3, 'm'); put(cx, cy + 7, 1, 1, 'p'); }
    else if (m === 'Y') { put(cx - 2, cy + 4, 5, 5, 'm'); put(cx - 1, cy + 7, 3, 2, 'p'); put(cx - 2, cy + 4, 1, 1, 's'); put(cx + 2, cy + 4, 1, 1, 's'); }
    else if (m === 'o') put(cx, cy + 6, 1, 2, 'm');
    else if (m === 'n') { put(cx - 1, cy + 6, 3, 1, 'o'); put(cx - 2, cy + 7, 1, 1, 'o'); put(cx + 2, cy + 7, 1, 1, 'o'); }
    else { put(cx - 3, cy + 5, 1, 1, 'o'); put(cx - 2, cy + 6, 2, 1, 'o'); put(cx, cy + 5, 1, 1, 'o'); put(cx + 1, cy + 6, 2, 1, 'o'); put(cx + 3, cy + 5, 1, 1, 'o'); if (m === 'S') put(cx, cy + 6, 1, 2, 'p'); }
  }
  function whisk(cx, cy, l, r) { if (l) { put(cx - 15, cy + 3, 3, 1, 'o'); put(cx - 15, cy + 6, 3, 1, 'o'); } if (r) { put(cx + 13, cy + 3, 3, 1, 'o'); put(cx + 13, cy + 6, 3, 1, 'o'); } }
  function eyes(f, m) { return m || (f % 34 < 2 ? 'blink' : 'open'); }

  /* sitting, seen from the front. opt.prop: wave | crown | thermo | lick | marker | carry */
  function sit(f, mode, opt) {
    opt = opt || {}; var cx = 19, br = Math.sin(f * 0.22) * 0.5, P = opt.prop, a = Math.floor(f / 2) % 2, carry = P === 'carry', hy = 15 + (carry ? 2 : 0) + (br > 0.25 ? 0 : 1);
    if (mode === 'cry') mode = 'cry' + a;
    tail(cx + 8, 34, 1, f);
    if (carry) layer(function () { [-1, 1].forEach(function (d) { limb(cx + d * 5, 33, cx + d * 5, 35 - ((a ? 1 : 0) === (d > 0 ? 1 : 0) ? 2 : 0), 2, 'b'); }); });
    layer(function () { disc(cx, 29, 8.8 + br * 0.6, 7.6, 'b'); if (!carry) { disc(cx - 7, 33, 4.2, 3.4, 'b'); disc(cx + 7, 33, 4.2, 3.4, 'b'); } disc(cx, 28, 5, 6.4, 'w', 1); [-1, 1].forEach(function (d) { on(cx + d * 8, 27, 'd'); on(cx + d * 7, 27, 'd'); on(cx + d * 8, 30, 'd'); on(cx + d * 7, 30, 'd'); }); });
    if (!carry) layer(function () { disc(cx - 3, 35, 2.5, 1.6, 'w'); disc(cx + 3, 35, 2.5, 1.6, 'w'); });
    head(cx + (P === 'lick' ? -1 : 0), hy, P === 'lick' ? 'blink' : eyes(f, mode), { droop: opt.droop, tw: f % 40 > 36 }); whisk(cx, hy, P !== 'wave' && !carry, !carry && P !== 'marker');
    if (P === 'wave') layer(function () { limb(cx - 8, 28, cx - 13, 22 - a * 3, 2, 'b'); disc(cx - 13, 21 - a * 3, 2.5, 2.3, 'w'); });
    if (P === 'lick') { layer(function () { limb(cx - 7, 29, cx - 5, 24 - a, 2, 'b'); disc(cx - 5, 22 - a, 2.6, 2.4, 'w'); }); put(cx - 2, hy + 6, 2, 2, 'p'); }
    if (carry) layer(function () { [-1, 1].forEach(function (d) { limb(cx + d * 8, 27, cx + d * 14, 9, 2, 'b'); disc(cx + d * 14, 7, 2.6, 2.2, 'w'); }); });
    if (P === 'marker') { put(cx + 15, 10 - a, 3, 7, 'x'); put(cx + 16, 7 - a, 1, 3, 'k'); put(cx + 14, 9 - a, 1, 9, 'o'); put(cx + 18, 9 - a, 1, 9, 'o'); layer(function () { limb(cx + 8, 28, cx + 15, 19 - a, 2, 'b'); disc(cx + 15.5, 18 - a, 2.6, 2.3, 'w'); }); }
    if (P === 'crown') { put(cx - 4, hy - 11, 9, 3, 't'); [-4, 0, 4].forEach(function (x) { put(cx + x, hy - 13, 1, 2, 't'); }); put(cx, hy - 10, 1, 1, 'x'); put(cx - 4, hy - 8, 9, 1, 'f'); }
    if (P === 'thermo') { for (var i = 0; i < 6; i++) put(cx + 3 + i, hy + 6 + i * 0.6, 1, 2, i > 3 ? 'x' : 's'); }
  }
  /* side view with four legs that really step */
  function legs(f, amp, spd, y) {
    [[9, 0.6, 1], [23, 3.6, 1], [12, 3.7, 0], [26, 0.5, 0]].forEach(function (q) { var p = f * spd + q[1], fx = q[0] + Math.sin(p) * amp, ly = Math.max(0, Math.cos(p)) * amp * 0.75; layer(function () { limb(q[0], 28, fx, y - ly, 1.9, q[2] ? 'c' : 'b'); disc(fx + 0.6, y + 0.6 - ly, 2.3, 1.4, q[2] ? 'q' : 'w'); }); if (q[1] === 3.6) trunk(f, amp, spd); });
  }
  function trunk(f, amp, spd) { var by = Math.sin(f * spd * 2) * (amp ? 0.6 : 0.3); layer(function () { disc(17, 25 + by, 12.5, 6.2, 'b'); disc(17, 30 + by, 8, 2.4, 'w', 1); [8, 12, 16].forEach(function (x) { for (var j = 0; j < 4; j++) on(x, 19 + by + j, 'd'); }); }); }
  function walk(f, mood) { var by = Math.round(Math.sin(f * 1.5) * 0.7); tail(5, 23, -1, f, true); legs(f, 3.2, 0.75, 34.5); head(30, 16 + by, eyes(f, mood), { tw: f % 40 > 37 }); whisk(30, 16 + by, false, true); }
  function run(f, mood) { var by = Math.round(Math.sin(f * 2.2) * 1.3); tail(6, 22, -1, f, false, 0.9); legs(f, 5.4, 1.15, 34); head(31, 16 + by, eyes(f, mood || 'happy')); }
  function eat(f, mood) {
    var bob = f % 6 < 3 ? 0 : 1; tail(5, 23, -1, f, true, 0.6); legs(0, 0, 0, 34.5); head(29, 21 + bob, 'blink');
    if (mood === 'fish') { var gone = Math.min(9, Math.floor(f / 3)); ['.yyyyy..y', 'ykyyyyyyy', '.yyyyy..y'].forEach(function (r, j) { for (var i = gone; i < 9; i++) { var ch = r.charAt(i); if (ch !== '.') put(34 + i, 33 + j, 1, 1, ch); } }); }
    else { put(27, 32, 15, 4, 'u'); put(27, 35, 15, 1, 'v'); put(29, 30, 11, 2, 'f'); put(26, 32, 1, 4, 'o'); put(42, 32, 1, 4, 'o'); put(27, 36, 15, 1, 'o'); }
  }
  function sleep(f, mode) {
    var br = Math.sin(f * 0.16) * 0.8;
    layer(function () { disc(18, 29 - br * 0.4, 14.5, 7.2 + br * 0.5, 'b'); [7, 11, 15].forEach(function (x) { for (var j = 0; j < 4; j++) on(x, 23 - br + j, 'd'); }); });
    head(28, 25, mode || 'blink'); layer(function () { for (var i = 0; i < 16; i++) disc(5 + i * 1.3, 34 + Math.sin(i * 0.25) * 0.8, 1.8, 1.7, i > 13 || i % 5 === 2 ? 'd' : 'b'); });
  }
  function loaf(f, mode) { var br = Math.sin(f * 0.2) * 0.4; tail(27, 34, 1, f, false, 0.2); layer(function () { disc(19, 30, 12.5 + br, 6.6, 'b'); [-1, 1].forEach(function (d) { on(19 + d * 11, 28, 'd'); on(19 + d * 10, 28, 'd'); on(19 + d * 12, 30, 'd'); on(19 + d * 11, 30, 'd'); }); }); layer(function () { disc(16, 35, 2.4, 1.3, 'w'); disc(22, 35, 2.4, 1.3, 'w'); }); head(19, 21, eyes(f, mode), { tw: f % 40 > 36 }); whisk(19, 21, true, true); }
  function stretch(f) {
    var k = Math.min(1, f / 7); tail(4, 17, -1, f, true, 0.5);
    layer(function () { limb(7, 24, 7, 34, 2, 'c'); limb(12, 24, 12, 34, 2, 'b'); disc(12, 35, 2.3, 1.3, 'w'); });
    layer(function () { limb(9, 20, 24, 27 + k * 2, 6, 'b'); [8, 12, 16].forEach(function (x) { for (var j = 0; j < 4; j++) on(x, 14 + (x - 8) * 0.4 + j, 'd'); }); });
    layer(function () { limb(26, 33, 34 + k * 6, 35, 1.8, 'b'); disc(36 + k * 6, 35, 2.4, 1.5, 'w'); }); head(27, 23 + k * 2, 'yawn');
  }
  function crouch(f) { tail(5, 30, -1, f, false, 1); layer(function () { disc(15 + (f % 2), 30, 12, 5.6, 'b'); [7, 11, 15].forEach(function (x) { for (var j = 0; j < 3; j++) on(x, 25 + j, 'd'); }); }); layer(function () { disc(26, 35, 2.6, 1.5, 'w'); disc(33, 35, 2.6, 1.5, 'w'); }); head(29, 24, 'hunt'); }
  function jump(f, mode) { tail(5, 27, -1, f, false, 0.7); layer(function () { limb(8, 28, 3, 34, 2, 'c'); limb(26, 26, 36, 31, 2, 'c'); }); layer(function () { limb(8, 25, 24, 21, 6, 'b'); [9, 13, 17].forEach(function (x) { for (var j = 0; j < 4; j++) on(x, 17 - (x - 9) * 0.25 + j, 'd'); }); }); layer(function () { limb(11, 29, 7, 35, 2, 'b'); limb(28, 26, 39, 28, 2, 'b'); disc(40, 28, 2, 2, 'w'); }); head(29, 14, mode || 'open'); }
  /* held by the scruff: body hangs, legs paddle */
  function hang(f) {
    var a = Math.sin(f * 0.9) * 2; tail(28, 33, 1, f, false, 0.9);
    layer(function () { limb(17, 32, 15 + a, 36, 2, 'b'); limb(25, 32, 27 + a, 36, 2, 'b'); }); layer(function () { disc(21, 27, 7, 8, 'b'); disc(21, 27, 4, 6.5, 'w', 1); });
    layer(function () { limb(15, 24, 10, 26 + a, 2, 'b'); disc(9, 27 + a, 2.3, 2, 'w'); limb(27, 24, 32, 26 - a, 2, 'b'); disc(33, 27 - a, 2.3, 2, 'w'); }); head(21, 14, 'wide'); whisk(21, 14, true, true);
  }
  function compose(pose, f, mood, opt) {
    clear();
    if (pose === 'walk') walk(f, mood); else if (pose === 'run') run(f, mood); else if (pose === 'sleep') sleep(f, mood); else if (pose === 'loaf') loaf(f, mood);
    else if (pose === 'eat') eat(f, mood); else if (pose === 'stretch') stretch(f); else if (pose === 'crouch') crouch(f); else if (pose === 'jump') jump(f, mood);
    else if (pose === 'hang' || pose === 'air') hang(f); else if (pose === 'dizzy') sit(f, 'dizzy', opt); else if (pose === 'pet') sit(f, 'happy', opt);
    else if (pose === 'lick') sit(f, mood, { prop: 'lick' }); else if (pose === 'yawn') sit(f, 'yawn', opt);
    else sit(f, pose === 'meow' ? (mood || 'meow') : mood, opt);
  }
  /* coats for the cat gang; the first is the usual orange one */
  var COATS = [{}, { a: '#9AA7B8', b: '#7C8A9C', c: '#5E6B7D', d: '#4A5666', o: '#262D38' }, { a: '#4A4A58', b: '#35353F', c: '#26262E', d: '#26262E', o: '#121217' }, { a: '#FFFFFF', b: '#F4EFE6', c: '#D8CDBB', d: '#E59A4C', o: '#5A4A3A' }, { a: '#D9B38C', b: '#C0946A', c: '#9C734C', d: '#7A5636', o: '#3A2716' }];
  function paint(c2, flip, coat) {
    c2.clearRect(0, 0, W, H); var T = COATS[coat || 0] || {};
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var c = g[y][x]; if (c) { c2.fillStyle = T[c] || PAL[c]; c2.fillRect(flip ? W - 1 - x : x, y, 1, 1); } }
  }
  /* small pixel props: heart, star, fish */
  var HEART = ['.xx.xx.', 'xhxxxxx', 'xxxxxxx', '.xxxxx.', '..xxx..', '...x...'], STAR = ['..t..', '.ttt.', 'ttttt', '.ttt.', '..t..'], FISH = ['..yyy...y', '.yyyyy.yy', 'ykyyyyyy.', '.yyyyy.yy', '..yyy...y'];
  function pix(rows, scale, cls) {
    var c = document.createElement('canvas'), x2; c.width = rows[0].length; c.height = rows.length; x2 = c.getContext('2d');
    rows.forEach(function (r, y) { for (var x = 0; x < r.length; x++) { var ch = r.charAt(x); if (ch !== '.') { x2.fillStyle = PAL[ch]; x2.fillRect(x, y, 1, 1); } } });
    c.style.width = c.width * scale + 'px'; c.style.height = c.height * scale + 'px'; c.className = cls; return c;
  }

  /* ---- where it can go: the ground above the navigation, or the top edge of a card (C.on) ---- */
  function ground() {
    var nav = document.querySelector('.nav'), l = 0, fl = G.innerHeight;
    if (nav) { var r = nav.getBoundingClientRect(); if (G.innerWidth >= 1000) l = Math.max(0, r.right); else fl = r.top; }
    return { l: l, r: Math.max(l, G.innerWidth - CW), floor: fl - CH + SC };
  }
  function ledges() {
    var b = ground(), out = [];
    document.querySelectorAll('.card,.jar-card').forEach(function (n) { var r = n.getBoundingClientRect(); if (r.width > CW * 1.6 && r.top - CH > 34 && r.top < b.floor + CH - 60) out.push({ n: n, l: r.left, r: r.right - CW, floor: r.top - CH + SC * 1.5 }); });
    return out;
  }
  function bounds() {
    var b = ground(); if (!C.on) return b;
    if (!C.on.isConnected) { var same = ledges().filter(function (q) { return Math.abs(q.floor - C.top) < 14; })[0]; C.on = same ? same.n : null; if (!C.on) return b; }
    var r = C.on.getBoundingClientRect(); return { l: r.left, r: Math.max(r.left, r.right - CW), floor: r.top - CH + SC * 1.5 };
  }
  /* hop to a ledge or back to the ground */
  function leapTo(q) {
    var tx = clamp(C.x + (Math.random() - 0.5) * 220, q.l + 6, q.r - 6), rise = Math.max(0, C.top - q.floor) + 34, vy = -Math.sqrt(2 * 0.0028 * rise), fall = Math.max(1, q.floor - (C.top - rise)), t = -vy / 0.0028 + Math.sqrt(2 * fall / 0.0028);
    C.dir = tx > C.x ? 1 : -1; C.goal = q.n || null; launch((tx - C.x) / t, vy, false, true);
  }
  function place() {
    el.style.transform = 'translate(' + Math.round(C.x) + 'px,' + Math.round(C.top) + 'px)';
    cv.style.transform = C.rot ? 'rotate(' + Math.round(C.rot) + 'deg)' : '';
  }
  function draw() { compose(C.pose || C.state, C.frame, C.mood, C.opt); paint(ctx, C.dir < 0); place(); }

  /* ---- behaviour ---- */
  function set2(state, ms, mood) {
    C.state = state; C.until = Date.now() + ms; C.frame = 0; C.mood = mood || '';
    C.pose = ''; C.opt = null; C.dance = false; C.speed = 0; if (cv) cv.className = 'cat-body';
    var z = el.querySelector('.cat-z');
    if (state === 'sleep' && !z) { z = document.createElement('span'); z.className = 'cat-z'; z.textContent = 'z'; el.appendChild(z); }
    if (state !== 'sleep' && z) z.remove();
    var stars = el.querySelectorAll('.cat-star');
    if (state === 'dizzy' && !stars.length) { el.appendChild(pix(STAR, 2, 'cat-star')); el.appendChild(pix(STAR, 2, 'cat-star')); }
    if (state !== 'dizzy') stars.forEach(function (s) { s.remove(); });
  }
  function chase() {
    var b = bounds(), right = fish.x > C.x + CW / 2;
    C.dir = right ? 1 : -1; C.target = clamp(right ? fish.x - CW * 0.72 : fish.x - CW * 0.05, b.l, b.r); set2('walk', 60000);
  }
  function pick() {
    if (fish && fish.ready) { chase(); return; }
    var r = Math.random(), b = bounds();
    if (!C.on && !reduced) {   // not on top of something you may want to tap
      var under = document.elementsFromPoint(C.x + CW / 2, C.top + CH * 0.6).some(function (n) { return n.closest && n.closest('main button,main select,main input'); });
      if (under) { if (ledges().length && Math.random() < 0.7) C.hop = true; else r = 0; }
    }
    if (C.hop) { C.hop = false; var g0 = ground(), L2 = ledges().filter(function (q) { return q.n !== C.on; }); if (C.on) L2.push({ n: null, l: g0.l, r: g0.r, floor: g0.floor }); if (L2.length) { leapTo(L2[rnd(L2.length)]); return; } }
    if (reduced) { set2(r < 0.5 ? 'sit' : 'sleep', 10000 + rnd(15000)); return; }
    if (r < 0.34) { C.target = b.l + 4 + Math.random() * Math.max(1, b.r - b.l - 8); C.dir = C.target > C.x ? 1 : -1; set2('walk', 60000); }
    else if (r < 0.52) { set2('crouch', 800); C.hop = true; }
    else if (r < 0.60) set2('sit', 2500 + rnd(3000));
    else if (r < 0.70) set2('lick', 3200 + rnd(1600));
    else if (r < 0.77) set2('loaf', 5000 + rnd(6000));
    else if (r < 0.81) set2('yawn', 1300);
    else if (r < 0.90) set2('sleep', 8000 + rnd(12000));
    else if (r < 0.96) set2('eat', 4200);
    else { set2('meow', 1500); say(['meow', 'mrrp', 'meow?'][rnd(3)], 1400); }
  }
  function tick() {
    if (document.hidden || !el) return;
    C.frame++;
    if (C.state === 'hang') { C.rot *= 0.75; draw(); return; }
    if (C.state === 'air') {
      /* if the browser is not giving animation frames (throttled tab), keep the fall going from this timer */
      if (Date.now() - lastFrame > 300) for (var i = 0; i < 5 && C.state === 'air'; i++) step(30);
      draw(); return;
    }
    var b = bounds();
    if (C.on && (b.floor < 26 || b.floor > ground().floor)) { C.on = null; launch(0, 0, false, true); return; }   // its card scrolled away
    C.top = b.floor; C.x = clamp(C.x, b.l, b.r);
    if (C.state === 'react' && C.dance) C.dir = (C.frame >> 1) % 2 ? -1 : 1;   // dancing: turn left and right
    if (C.state === 'walk') {
      C.x += C.dir * (C.speed || 2);
      if ((C.dir > 0 && C.x >= C.target) || (C.dir < 0 && C.x <= C.target)) {
        C.x = C.target;
        if (fish && fish.ready) { fish.el.remove(); fish = null; set2('eat', 2700, 'fish'); } else set2('sit', 1800 + rnd(2500));
      }
    } else if (Date.now() > C.until) {
      if (C.state === 'eat' && C.mood === 'fish') { set2('meow', 1500, 'happy'); say('nyam!', 1300); hearts(2); } else pick();
    }
    draw();
  }
  function keepIn(node) {
    var r = node.getBoundingClientRect(), w = G.innerWidth;
    if (r.left < 4) node.style.marginLeft = Math.round(4 - r.left) + 'px'; else if (r.right > w - 4) node.style.marginLeft = Math.round(w - 4 - r.right) + 'px';
    return node;
  }
  function say(text, ms) {
    if (!el) return;
    var b = el.querySelector('.cat-say'); if (b) b.remove();
    b = document.createElement('span'); b.className = 'cat-say'; b.textContent = text; el.appendChild(b); keepIn(b);
    clearTimeout(sayT); sayT = setTimeout(function () { b.remove(); }, ms || 2200);
  }
  function hearts(n) {
    for (var i = 0; i < n; i++) (function (i) {
      var h = pix(HEART, 2, 'cat-heart'); h.style.left = (8 + i * 18 + rnd(8)) + 'px'; h.style.setProperty('--dx', (rnd(21) - 10) + 'px'); h.style.animationDelay = (i * 130) + 'ms';
      el.appendChild(h); setTimeout(function () { h.remove(); }, 1300 + i * 130);
    })(i);
  }
  function petLine() {
    try {
      var n = Ga.missing().length;
      if (n && Math.random() < 0.5) return n + ' day' + (n === 1 ? '' : 's') + ' to fill, meow';
      if (!St.isSetUp()) return 'set your pay first';
    } catch (e) {}
    return ['purr', 'purrr~', 'mrrp', 'more pets', 'nice work'][rnd(5)];
  }

  /* ---- playing with it ---- */
  function pet() {
    set2('pet', 1700, 'happy'); hearts(3); say(petLine(), 1900); draw();
    if (!St.lsGet(TIPKEY)) { St.lsSet(TIPKEY, '1'); setTimeout(function () { say('drag me · double-tap = fish', 3600); }, 2100); }
  }
  /* a fish drops near the cat; it walks over and eats it */
  function feed() {
    if (fish || C.state === 'hang' || C.state === 'air' || C.state === 'dizzy') return;
    var b = bounds(), mid = C.x + CW / 2, side = mid < (b.l + b.r + CW) / 2 ? 1 : -1, fx = clamp(mid + side * (70 + rnd(50)), b.l + 4, b.r + CW - 24);
    var f = pix(FISH, 2, 'cat-fish'); f.style.left = Math.round(fx) + 'px'; f.style.top = '-24px'; host.appendChild(f);
    fish = { el: f, x: fx, ready: false };
    f.getBoundingClientRect(); f.style.top = (b.floor + CH - 13) + 'px';
    C.dir = fx > mid ? 1 : -1; set2('meow', 700, 'happy'); say('fish!', 900); draw();
    setTimeout(function () { if (!fish) return; fish.ready = true; if (el && C.state !== 'hang' && C.state !== 'air') { chase(); draw(); } }, 650);
  }
  function tap() {
    var now = Date.now(), dbl = now - lastTap < 380; lastTap = now;
    if (dbl) { feed(); return; }
    if (C.state === 'dizzy') return;
    if (C.state === 'sleep') { set2('sit', 2600); say('...mrow?', 1500); draw(); return; }
    pet();
  }
  function land() {
    C.rot = 0; C.vx = 0; C.vy = 0;
    if (C.leap) { C.leap = false; set2('sit', 900 + rnd(1800)); draw(); return; }
    if (C.hit > 1.15) { set2('dizzy', 1900); say('@_@', 1500); } else { set2('meow', 1100, 'happy'); say(['oof', 'mrrp!', 'again!'][rnd(3)], 1100); }
    draw();
  }
  function fly(ts) {
    if (!el || C.state !== 'air') return;
    var dt = lastT ? Math.min(34, ts - lastT) : 16; lastT = ts; lastFrame = Date.now();
    if (step(dt)) raf = G.requestAnimationFrame(fly);
  }
  /* one physics step; false once the cat has landed */
  function step(dt) {
    var b = ground(), was = C.top;
    C.vy += 0.0028 * dt; C.x += C.vx * dt; C.top += C.vy * dt; C.rot += C.spin * dt;
    if (C.x < b.l) { C.x = b.l; C.vx = -C.vx * 0.55; C.spin = -C.spin * 0.6; }
    if (C.x > b.r) { C.x = b.r; C.vx = -C.vx * 0.55; C.spin = -C.spin * 0.6; }
    if (C.top < 0) { C.top = 0; C.vy = Math.abs(C.vy) * 0.4; }
    if (C.vy > 0) { var hitL = ledges().filter(function (q) { return was <= q.floor + 2 && C.top >= q.floor && C.x > q.l - CW * 0.4 && C.x < q.r + CW * 0.4 && (!C.leap || !C.goal || C.goal === q.n || C.goal === null); })[0]; if (hitL && !(C.leap && C.goal === null)) { C.top = hitL.floor; C.hit = Math.max(C.hit, C.vy); C.on = hitL.n; if (C.vy > 0.7 && !C.leap) { C.on = null; C.vy = -C.vy * 0.4; C.vx *= 0.7; C.spin *= 0.6; } else { land(); return false; } } }
    if (C.top >= b.floor) {
      C.top = b.floor; C.hit = Math.max(C.hit, C.vy);
      if (C.vy > 0.5) { C.vy = -C.vy * 0.42; C.vx *= 0.7; C.spin *= 0.6; } else { land(); return false; }
    }
    place(); return true;
  }
  function launch(vx, vy, thrown, leap) {
    C.on = null; if (!leap) C.goal = null;
    if (fish) fish.el.style.top = (ground().floor + CH - 13) + 'px';
    C.vx = vx; C.vy = vy; C.spin = thrown ? clamp(vx * 0.55, -1.1, 1.1) : 0; C.hit = 0; if (!thrown) C.rot = 0;
    set2('air', 600000); C.leap = !!leap; if (leap) C.pose = 'jump'; lastT = 0; lastFrame = Date.now(); G.cancelAnimationFrame(raf); raf = G.requestAnimationFrame(fly); draw();
  }
  function onDown(e) {
    if (e.button) return;
    e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (x) {}
    G.cancelAnimationFrame(raf);
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: e.clientX - C.x, oy: e.clientY - C.top, moved: false, hist: [] };
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved) {
      if (dx * dx + dy * dy < 49) return;
      drag.moved = true; C.on = null; C.leap = false; el.classList.add('held'); set2('hang', 600000); say(['mew?!', 'put me down!', 'wheee'][rnd(3)], 1100);
    }
    var b = bounds(), nx = clamp(e.clientX - drag.ox, b.l, b.r), ny = clamp(e.clientY - drag.oy, 0, ground().floor), now = G.performance.now(), last = drag.hist[drag.hist.length - 1];
    if (last && now > last.t && !reduced) C.rot = clamp(C.rot * 0.7 - ((nx - last.x) / (now - last.t)) * 16, -30, 30);   // the body swings behind the hand
    C.x = nx; C.top = ny; drag.hist.push({ t: now, x: nx, y: ny }); if (drag.hist.length > 6) drag.hist.shift();
    place();
  }
  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag; drag = null; el.classList.remove('held'); try { el.releasePointerCapture(e.pointerId); } catch (x) {}
    if (!d.moved) { if (C.state === 'air') launch(0, 0, false); else tap(); return; }
    var h = d.hist, a = h[0], z = h[h.length - 1], dt = a && z ? z.t - a.t : 0, vx = 0, vy = 0;
    if (dt > 0 && G.performance.now() - z.t < 90) { vx = clamp((z.x - a.x) / dt, -2.6, 2.6); vy = clamp((z.y - a.y) / dt, -2.8, 2.8); }
    launch(vx, vy, !reduced && Math.sqrt(vx * vx + vy * vy) > 0.45);
  }

  /* ---- reactions to what was filled in on Home ---- */
  var COIN = ['.ttt.', 'tsttf', 'ttttf', 'ttttf', '.fff.'], SUN = ['...t...', '.t.t.t.', '..ttt..', 'ttttttt', '..ttt..', '.t.t.t.', '...t...'], CLOUD = ['..ccc....', '.ccccccc.', 'ccccccccc', 'ccccccccc', '.ccccccc.'],
    CROSS = ['..g..', '..g..', 'ggggg', '..g..', '..g..'], CHECK = ['......g', '.....gg', 'g...gg.', 'gg.gg..', '.ggg...', '..g....'], LOCK = ['..ccc..', '.c...c.', '.c...c.', 'ttttttt', 'tttkttt', 'tttkttt', 'ttttttt'];
  var CONF = ['#35C7DD', '#F6C343', '#FF7B63', '#57D496', '#A9AAF6', '#F58CA0'];
  function later(node, ms) { setTimeout(function () { node.remove(); }, ms); return node; }
  function label(text, cls) { var s = document.createElement('span'); s.className = cls; s.textContent = text; return s; }
  /* something small shown above the cat for a moment */
  function above(node, ms) { el.appendChild(node); return later(node, ms); }
  function moneyText(text, neg, big) { later(keepIn(el.appendChild(label(text, 'cat-rm' + (neg ? ' neg' : '') + (big ? ' big' : '')))), 1900); }
  /* a few sprites pop out of the cat */
  function pop(rows, n) {
    for (var i = 0; i < n; i++) {
      var c = pix(rows, 2, 'cat-fx cat-pop'); c.style.left = (24 + rnd(12)) + 'px'; c.style.top = '8px';
      c.style.setProperty('--dx', (rnd(81) - 40) + 'px'); c.style.setProperty('--dy', -(28 + rnd(26)) + 'px'); c.style.animationDelay = (i * 70) + 'ms';
      el.appendChild(c); later(c, 1100 + i * 70);
    }
  }
  /* sprites fall from the top of the screen to the ground */
  function rain(make, n) {
    var b = bounds(), fall = b.floor + CH + 16, wid = Math.max(60, G.innerWidth - b.l - 20);
    for (var i = 0; i < n; i++) {
      var c = make(i), d = rnd(900), t = 900 + rnd(700); c.classList.add('cat-fx', 'cat-rain');
      c.style.left = Math.round(b.l + 4 + Math.random() * wid) + 'px'; c.style.top = '-26px';
      c.style.setProperty('--fall', fall + 'px'); c.style.setProperty('--t', t + 'ms'); c.style.setProperty('--d', d + 'ms');
      host.appendChild(c); later(c, d + t + 80);
    }
  }
  function confetti(n) { rain(function (i) { var d = document.createElement('i'), s = 4 + rnd(2) * 2; d.style.width = s + 'px'; d.style.height = s + 'px'; d.style.background = CONF[i % CONF.length]; return d; }, n); }
  /* o: { pose, mood, ms, droop, prop, anim, dance, say } */
  function act(o) {
    var ms = o.ms || 1800;
    set2('react', ms, o.mood); C.pose = o.pose || ''; C.opt = { droop: !!o.droop, prop: o.prop || '' }; C.dance = !!o.dance;
    cv.className = 'cat-body' + (o.anim ? ' ' + o.anim : '');
    if (o.say) say(o.say, ms - 100);
    draw();
  }

  var Cat = {};
  /* The cat answers what was just saved for a day.
     kind: normal | ot | bigot | x2 | al | mc | leave | uph | upl | early | clear | locked
     o.rm: money gained (+) or lost (−) that day; o.left: missed days still to fill; o.allDone: that was the last missed day. */
  Cat.react = function (kind, o) {
    o = o || {};
    if (!host) return;
    var rm = o.rm || 0, money = rm ? (rm > 0 ? '+RM' : '−RM') + U.fm(Math.abs(rm)) : '';
    if (!el) { if (money) later(host.appendChild(label(money, 'cat-rm loose' + (rm < 0 ? ' neg' : ''))), 1900); return; }   // cat switched off: only the figure
    if (C.state === 'hang' || C.state === 'air') return;
    el.querySelectorAll('.cat-fx,.cat-rm').forEach(function (n) { n.remove(); });   // a new reaction replaces what is left of the last one
    if (o.allDone) { act({ mood: 'happy', dance: true, anim: 'hop2', ms: 2800, say: 'semua siap!' }); confetti(36); }
    else if (kind === 'normal') { act({ pose: 'stretch', ms: 1900, say: 'balik awal~' }); hearts(1); }
    else if (kind === 'ot') { act({ mood: 'happy', anim: 'hop', ms: 1700, say: 'nice!' }); pop(COIN, 4); }
    else if (kind === 'bigot') { act({ mood: 'coin', anim: 'hop2', ms: 2300, say: 'kaya!' }); rain(function () { return pix(COIN, 2, ''); }, 18); }
    else if (kind === 'x2') { act({ mood: 'happy', prop: 'crown', dance: true, ms: 2500, say: '2×!!' }); rain(function (i) { return pix(i % 3 ? COIN : STAR, 2, ''); }, 24); }
    else if (kind === 'al') { act({ pose: 'sleep', mood: 'shades', ms: 2700, say: 'cuti~' }); above(pix(SUN, 2, 'cat-fx cat-sun'), 2700); }
    else if (kind === 'mc') { act({ mood: 'sick', droop: true, prop: 'thermo', ms: 2400, say: 'rehat ye' }); above(pix(CROSS, 2, 'cat-fx cat-cross'), 1700); }
    else if (kind === 'leave') { act({ mood: 'happy', prop: 'wave', ms: 1700, say: 'ok!' }); }
    else if (kind === 'uph') { act({ mood: 'sad', droop: true, ms: 2000, say: 'aduh' }); above(pix(COIN, 2, 'cat-fx cat-gone'), 1300); }
    else if (kind === 'upl') {
      act({ mood: 'cry', droop: true, ms: 2700, say: 'sedih...' }); above(pix(CLOUD, 2, 'cat-fx cat-cloud'), 2700);
      for (var i = 0; i < 3; i++) { var dr = document.createElement('i'); dr.className = 'cat-fx cat-drop'; dr.style.left = (26 + i * 6) + 'px'; dr.style.animationDelay = (i * 160) + 'ms'; above(dr, 2700); }
    }
    else if (kind === 'early') {
      var b = bounds(), dir = C.x + CW / 2 < (b.l + b.r + CW) / 2 ? 1 : -1;
      C.dir = dir; C.target = clamp(C.x + dir * 80, b.l, b.r); set2('walk', 60000); C.speed = 1; say('shh...', 1700); draw();
    }
    else if (kind === 'clear') { act({ prop: 'wave', anim: 'tilt', ms: 1600, say: 'eh?' }); above(label('?', 'cat-fx cat-q'), 1600); }
    else if (kind === 'locked') { act({ mood: 'blink', anim: 'shake', ms: 1300, say: 'kunci tu' }); above(pix(LOCK, 2, 'cat-fx cat-lock'), 1300); }
    else return;
    if (money) moneyText(money, rm < 0, kind === 'bigot' || kind === 'x2');
    if (!o.allDone && o.left) { say('tinggal ' + o.left + ' lagi', 1900); above(pix(CHECK, 2, 'cat-fx cat-check'), 1500); }
  };
  Cat.on = function () { return St.lsGet(KEY) !== '0'; };
  Cat.set = function (on) { St.lsSet(KEY, on ? '1' : '0'); Cat.init(); };
  Cat.cheer = function () { if (!el || C.state === 'sleep' || C.state === 'hang' || C.state === 'air' || C.state === 'dizzy') return; set2('meow', 1600, 'happy'); hearts(2); say(['nice!', 'purr', 'saved'][rnd(3)], 1500); draw(); };
  /* play one behaviour on demand */
  Cat.wake = function () { if (!el) Cat.set(true); if (C.state === 'air' || C.state === 'hang') { G.cancelAnimationFrame(raf); C.leap = false; C.rot = 0; C.vx = C.vy = 0; C.on = null; } if (fish) { fish.el.remove(); fish = null; } set2('sit', 1200); };
  Cat.play = function (k) {
    if (!host) return; Cat.wake(); var b = bounds(), r = C.x < (b.l + b.r) / 2 ? 1 : -1;
    if (k === 'pet') pet(); else if (k === 'feed') feed(); else if (k === 'throw') launch(r * 1.3, -1.5, true); else if (k === 'hang') act({ pose: 'hang', mood: 'wide', ms: 1700, say: 'put me down!' }); else if (k === 'party') { act({ mood: 'happy', dance: true, anim: 'hop2', ms: 2400 }); confetti(44); }
    else if (k === 'hop') { var l = ledges().filter(function (q) { return q.n !== C.on; }); if (l.length) leapTo(l[rnd(l.length)]); else { var g0 = ground(); leapTo({ n: null, l: g0.l, r: g0.r, floor: g0.floor }); } }
    else if (k === 'walk' || k === 'run') { C.target = clamp(C.x + r * 190, b.l, b.r); C.dir = r; set2('walk', 60000); if (k === 'run') { C.pose = 'run'; C.speed = 7; } }
    else if (k === 'meow') { set2('meow', 1500); say('meow', 1400); } else if (k === 'dizzy') { set2('dizzy', 2200); say('@_@', 1600); }
    else set2(k, { sleep: 5000, loaf: 3500, lick: 3200, yawn: 1500, eat: 4200 }[k] || 2200);
    if (el) draw();
  };
  Cat.say = say;
  /* Draw one pose onto any 44×38 canvas (used by the cat gang around the jar). */
  Cat.sprite = function (canvas, pose, f, mood, opt, flip, coat) { compose(pose, f || 0, mood, opt); paint(canvas.getContext('2d'), flip, coat); };
  Cat.W = W; Cat.H = H; Cat.SC = SC; Cat.party = function () { if (host) confetti(44); };
  Cat.init = function () {
    host = document.getElementById('cat'); if (!host) return;
    clearInterval(timer); timer = null; G.cancelAnimationFrame(raf); host.innerHTML = ''; el = null; fish = null; drag = null;
    if (!Cat.on()) return;
    try { reduced = G.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    el = document.createElement('div'); el.className = 'cat'; el.style.setProperty('--cw', CW + 'px'); el.style.setProperty('--ch', CH + 'px'); C.on = null;
    cv = document.createElement('canvas'); cv.className = 'cat-body'; cv.width = W; cv.height = H; el.appendChild(cv); ctx = cv.getContext('2d');
    host.appendChild(el);
    el.addEventListener('pointerdown', onDown); el.addEventListener('pointermove', onMove); el.addEventListener('pointerup', onUp); el.addEventListener('pointercancel', onUp);
    el.addEventListener('dragstart', function (e) { e.preventDefault(); }); el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    var b = bounds(); C.x = clamp(b.l + 24 + rnd(60), b.l, b.r); C.top = b.floor; C.rot = 0; C.dir = 1; set2('sit', 2500); draw();
    timer = setInterval(tick, 100);
    if (!Cat._sc) { Cat._sc = 1; G.addEventListener('scroll', function () { if (el && C.on && C.state !== 'air' && C.state !== 'hang') { C.top = bounds().floor; place(); } }, { passive: true }); }
  };
  Ga.cat = Cat;
})(window);
