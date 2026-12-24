/* One 3D canvas for the whole app: renderer, pixel look, frame loop, and a quality step-down for slow devices.
   A view = { root, frame(dt), resize(w, h) }. Eng.use(view, holder) puts the canvas inside that view and starts it. */
(function (G) {
  'use strict';
  var Ga = G.Gaji, T = G.THREE, X = Ga.Models, E = { W: 0, H: 0, px: 2, level: 0 }; Ga.Eng = E;
  var cv, view = null, last = 0, lastRaf = 0, slow = 0, seen = 0;
  E.start = function () {
    if (E.ren) return true; if (!T || !X) return false;
    try { cv = document.createElement('canvas'); cv.className = 'eng-cv'; E.ren = X.renderer(cv); E.env = X.env(E.ren); E.pix = X.pixel(E.ren); } catch (e) { G.console.error(e); E.ren = null; return false; }
    try { E.calm = G.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    /* the browser's own frame rate when it gives one; a slow timer keeps things moving if it does not */
    (function loop() { lastRaf = Date.now(); tick(); G.requestAnimationFrame(loop); })(); setInterval(function () { if (Date.now() - lastRaf > 150) tick(true); }, 40);
    G.addEventListener('resize', function () { if (view) E.size(true); }); return true;
  };
  /* one art pixel = a whole number of screen pixels, about 2 CSS pixels on a laptop and 1.5 on a phone */
  function pixel() { var r = G.devicePixelRatio || 1, want = G.innerWidth < 700 ? (r > 1.4 ? 1.5 : 2) : 2; return Math.max(1, Math.round(want * r)) / r * [1, 1, 1.34][E.level]; }
  E.size = function (force) {
    var r = view.root, w = r.clientWidth, h = r.clientHeight; if (!w || !h || (!force && w === E.W && h === E.H)) return; E.W = w; E.H = h; E.px = pixel(); var a = Math.ceil(w / E.px), b = Math.ceil(h / E.px);
    E.ren.setSize(a, b, false); cv.style.width = a * E.px + 'px'; cv.style.height = b * E.px + 'px'; E.w = a * E.px; E.h = b * E.px; if (view.resize) view.resize(E.w, E.h);
  };
  E.use = function (v, before) { if (cv.parentNode !== v.root) v.root.insertBefore(cv, before || null); if (view !== v) { view = v; E.W = 0; last = 0; } E.size(); };
  E.render = function (scene, cam) { E.pix.render(scene, cam, cv.width, cv.height); };
  function tick(timer) {
    if (!view || !view.root.isConnected || document.hidden) { last = 0; return; } var t = G.performance.now(); if (last && view.idle && view.idle() && t - last < 30) return;
    var dt = last ? t - last : 16; last = t; if (E.W !== view.root.clientWidth || E.H !== view.root.clientHeight) E.size(); view.frame(Math.min(view.cap || 70, dt));   // a view may ask for bigger steps, so a slow phone does not play its scene in slow motion
    if (!timer && dt < 200) { seen++; if (dt > 38) slow++; if (seen >= 90) { if (slow > 55 && E.level < 2) { E.level++; if (E.onLevel) E.onLevel(E.level); E.size(true); } seen = slow = 0; } }
  }
  /* small tween list; every view keeps its own */
  E.ease = { io: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }, out: function (t) { return 1 - Math.pow(1 - t, 3); }, inn: function (t) { return t * t; }, back: function (t) { var c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }, lin: function (t) { return t; } };
})(window);
