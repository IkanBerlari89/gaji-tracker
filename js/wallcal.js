/* The paper calendar on the wall behind the jar, and the postman cat who looks after it.
   One sheet = the days from the day after a payday up to the next payday (5th and 20th). Days that have passed are crossed off by themselves:
   a cross only means the day is over, it says nothing about work. The first visit of a new day shows the cat crossing off what is new.
   On payday the sheet says GAJI! and stays up until the payslip is saved (or put off with Later); then, after the money scene, it is torn off.
   The paper is ordinary HTML lying BEHIND the 3D canvas and seen through a hole cut in the wall, so its text stays sharp and anything can pass in front. */
(function (G) {
  'use strict';
  var Ga = G.Gaji, U = Ga.U, C = {}, LS = 'gaji-cal', DAY = 864e5;
  var DW = 210, DH = 325, CX = -3.12, TOP = 4.46, WZ = -4.4;                     // paper size in design pixels (100 = 1 unit) and its place on the wall
  var HOME = [-3.05, -2.9], FRONT = [-2.25, 1.35], SC = 0.8, PAW = 1.12;

  /* ---------- dates ---------- */
  function iso(d) { return U.iso(d.getFullYear(), d.getMonth() + 1, d.getDate()); }
  function add(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function gap(a, b) { return Math.round((b - a) / DAY); }
  function paydays(d) { var o = []; for (var k = -2; k <= 2; k++) o.push(new Date(d.getFullYear(), d.getMonth() + k, 5), new Date(d.getFullYear(), d.getMonth() + k, 20)); return o; }
  /* the sheet that ends on payday `end` */
  function sheetTo(end) { var p = paydays(end).filter(function (q) { return q < end; }).pop(), days = []; for (var d = add(p, 1); d <= end; d = add(d, 1)) days.push({ iso: iso(d), n: d.getDate() }); return { key: iso(end), end: end, days: days }; }
  /* what the wall shows on `t`; due = a payslip whose payday has come is still missing */
  C.state = function (t, due) {
    var l = paydays(t), last = l.filter(function (q) { return q <= t; }).pop(), next = l.filter(function (q) { return q > t; })[0], pay = !!due, s = sheetTo(pay ? last : next);
    s.gaji = s.due = pay; s.x = Math.min(s.days.length - 1, s.days.filter(function (q) { return q.iso < iso(t); }).length); s.left = Math.max(0, gap(t, s.end)); if (iso(t) < s.days[0].iso) s.x = -1;   // payday itself, already paid: the new sheet starts tomorrow
    return s;
  };
  function today() { var t = U.today(); return new Date(t.y, t.m - 1, t.d); }
  C.now = function () { return C.state(today(), !!(Ga.questDue && Ga.questDue())); };

  /* ---------- the paper ---------- */
  function html(s, x) {
    var left = s.days.length - 1 - x, gaji = s.gaji, near = gaji || left <= 3;
    return '<div class="wc-top">Gaji ' + s.end.getDate() + ' ' + U.MON3[s.end.getMonth()] + '</div>' + (gaji ? '<div class="wc-n near pay">GAJI!</div>' : '<div class="wc-n' + (near ? ' near' : '') + '"><b>' + left + '</b><span>hari<br>lagi</span></div>') +
      '<div class="wc-g">' + s.days.map(function (d, i) { var end = i === s.days.length - 1; return '<i class="' + (end ? 'end' : '') + (i < x ? ' x' : i === x ? ' now' : '') + '" style="--r:' + ((i * 37) % 13 - 6) + 'deg">' + d.n + '<svg viewBox="0 0 20 20"><path d="M3.5 4.5Q10 9 16.5 16"/><path d="M16 3.5Q10 10 4 16.5"/></svg></i>'; }).join('') + '</div>';
  }
  function count(s, x) { var n = el.querySelector('.wc-n'), left = s.days.length - 1 - x; if (n && !s.gaji) { n.querySelector('b').textContent = left; n.classList.toggle('near', left <= 3); } [].forEach.call(el.querySelectorAll('.wc-g i'), function (c, i) { c.classList.toggle('now', i === x); }); }
  function label(s) { return s.gaji ? 'Payday, payslip not saved yet. Open the calendar.' : (s.days.length - 1 - s.x) + ' days to payday, ' + s.end.getDate() + ' ' + U.MON3[s.end.getMonth()] + '. Open the calendar.'; }

  /* ---------- on the wall ---------- */
  var K = null, T, el, pin, paper, cat, env, shown = null, want = null, running = false, quad = '', reduced = false, front = false, clock = 0;
  C.html = '<button class="wcal" type="button" aria-label="Calendar"></button>';
  function flat(h) { return new T.MeshBasicMaterial({ color: new T.Color(h).convertSRGBToLinear(), toneMapped: false }); }
  C.init = function (kit) {
    K = kit; T = K.T; el = K.root.querySelector('.wcal'); reduced = K.reduced; el.addEventListener('click', function () { C.open(); });
    pin = new T.Group(); pin.position.set(CX, TOP, WZ); K.scene.add(pin);
    paper = new T.Mesh(new T.PlaneGeometry(DW / 100 + 0.08, DH / 100 + 0.08), flat(0xfff8e6)); paper.position.set(0, -DH / 200, 0); pin.add(paper);
    var edge = new T.Mesh(new T.PlaneGeometry(DW / 100 + 0.16, DH / 100 + 0.16), flat(0x2b2030)); edge.position.set(0.05, -DH / 200 - 0.05, -0.02); pin.add(edge);
    var hole = new T.Mesh(new T.PlaneGeometry(DW / 100, DH / 100), new T.ShaderMaterial({ vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(0.);}', blending: T.NoBlending })); hole.position.set(0, -DH / 200, 0.02); pin.add(hole);
    [-0.8, 0.8].forEach(function (x, i) { var t = new T.Mesh(new T.PlaneGeometry(0.5, 0.2), flat(0xf0c860)); t.position.set(x, 0.0, 0.05); t.rotation.z = i ? -0.5 : 0.5; pin.add(t); });
    makePostman();
  };
  function makePostman() { cat = K.postman(); cat.sc = SC; cat.g.visible = false; env = cat.env; env.visible = false; }
  /* maps the HTML paper exactly onto the hole, perspective included */
  function lay() {
    var p = [[0, 0], [DW, 0], [DW, DH], [0, DH]].map(function (q) { var v = pin.localToWorld(new T.Vector3((q[0] - DW / 2) / 100, -q[1] / 100, 0.02)); return K.project(v.x, v.y, v.z); });
    var a = p[0], b = p[1], c = p[2], d = p[3], x1 = b.x - c.x, x2 = d.x - c.x, sx = a.x - b.x + c.x - d.x, y1 = b.y - c.y, y2 = d.y - c.y, sy = a.y - b.y + c.y - d.y, den = x1 * y2 - x2 * y1, g = (sx * y2 - x2 * sy) / den, h = (x1 * sy - sx * y1) / den;
    var m = [(b.x - a.x + g * b.x) / DW, (b.y - a.y + g * b.y) / DW, 0, g / DW, (d.x - a.x + h * d.x) / DH, (d.y - a.y + h * d.y) / DH, 0, h / DH, 0, 0, 1, 0, a.x, a.y, 0, 1].map(function (n) { return +n.toFixed(7); }).join(',');
    if (m !== quad) { quad = m; el.style.transform = 'matrix3d(' + m + ')'; } C.quad = p;
  }
  C.frame = function (dt) {
    clock += dt; pin.rotation.z = reduced ? 0 : Math.sin(clock / 1500) * 0.009; pin.updateMatrixWorld(true); lay(); if (!cat.g.visible) return;
    if (!running && !reduced) {   // waiting: breathes, looks at the sheet now and then, hops about when payday is close
      var near = shown && (shown.gaji || shown.due || shown.days.length - 1 - shown.x <= 3), t = clock % 5200; if (front) cat.pose = 'letter'; else { cat.pose = near && t < 1900 ? 'cheer' : 'idle'; cat.g.rotation.y = !near && t > 3600 && t < 4700 ? 2.5 : 0.25; }
    }
    K.catFrame(cat, dt);
  };
  C.busy = function () { return running; };
  C.dim = function (v) { if (el) el.style.filter = v ? 'brightness(' + (1 - v * 0.7).toFixed(2) + ')' : ''; };
  C.at = function () { return cat && cat.g.visible ? cat.g.position : null; };
  C.hit = function (x, y) { if (!C.quad) return false; var q = C.quad; return x > Math.min(q[0].x, q[3].x) - 4 && x < Math.max(q[1].x, q[2].x) + 4 && y > q[0].y - 4 && y < q[3].y + 4; };

  /* ---------- the postman ---------- */
  function run(x, z, ms) {
    var a = cat.g.position.x, b = cat.g.position.z, far = Math.abs(x - a) + Math.abs(z - b); if (far < 0.05) return Promise.resolve(); cat.g.rotation.y = Math.atan2(x - a, z - b);
    return K.tw(ms || Math.min(1300, 260 + far * 210), function (t) { cat.pose = 'run'; cat.g.position.x = a + (x - a) * t; cat.g.position.z = b + (z - b) * t; if (Math.random() < 0.1) K.puff(cat.g.position.x, 0.06, cat.g.position.z, 1, 0xd8c3a5, 0.4); }, K.E.lin).then(function () { cat.pose = 'idle'; });
  }
  /* wall point → where the cat has to be in its own plane so that the paw covers it on screen */
  function aim(wx, wy) { var c = K.cam.position, k = (c.z - HOME[1]) / (c.z - WZ); return { x: c.x + (wx - c.x) * k, y: c.y + (wy - c.y) * k }; }
  async function jump(q, dx, ms, then) {
    var x0 = cat.g.position.x, x1 = q.x + dx, y1 = Math.max(0.12, q.y - PAW * SC); cat.pose = 'crouch'; cat.sq = 0.6; await K.tw(110, function () {}); cat.body.scale.y = 1;
    await K.tw(ms, function (t) { cat.pose = 'write'; cat.g.position.y = y1 * t; cat.g.position.x = x0 + (x1 - x0) * t; }, K.E.out); await then();
    await K.tw(210, function (t) { cat.pose = 'air'; cat.g.position.y = y1 * (1 - t); }, K.E.inn); cat.sq = 0.9; cat.pose = 'idle'; K.puff(cat.g.position.x, 0.05, cat.g.position.z, 3, 0xd8c3a5, 0.5);
  }
  async function cross(i) {
    var c = el.querySelectorAll('.wc-g i')[i]; if (!c) return; var g = c.parentNode, q = aim(CX + (g.offsetLeft + c.offsetLeft + c.offsetWidth / 2 - DW / 2) / 100, TOP - (g.offsetTop + c.offsetTop + c.offsetHeight / 2) / 100);
    await run(q.x + 0.2, HOME[1], 240); cat.g.rotation.y = Math.PI; cat.marker = true;
    await jump(q, 0.2, 230, async function () { c.classList.add('go'); await K.tw(340, function (t) { cat.g.position.x = q.x + 0.2 + Math.sin(t * 12) * 0.07; }, K.E.lin); c.classList.remove('go'); c.classList.add('x'); }); cat.marker = false;
  }
  /* pulls the old sheet off: a paper copy of it tumbles down while the new sheet is already underneath */
  async function tear(old, next) {
    var cv = document.createElement('canvas'), x = cv.getContext('2d'), i; cv.width = 63; cv.height = 97; x.fillStyle = '#FFF8E6'; x.fillRect(0, 0, 63, 97); x.fillStyle = '#C8303A'; x.fillRect(0, 0, 63, 12); x.fillRect(14, 20, 35, 12); for (i = 0; i < old.days.length; i++) { var a = 4 + (i % 4) * 14, b = 42 + (i >> 2) * 13; x.fillStyle = '#E8DDC2'; x.fillRect(a, b, 12, 11); x.fillStyle = '#C8303A'; for (var k = 0; k < 7; k++) { x.fillRect(a + 2 + k, b + 2 + k, 2, 1); x.fillRect(a + 9 - k, b + 2 + k, 2, 1); } }
    var tx = new T.CanvasTexture(cv); tx.magFilter = T.NearestFilter; var fly = new T.Group(), m = new T.Mesh(new T.PlaneGeometry(DW / 100, DH / 100), new T.MeshBasicMaterial({ map: tx, side: T.DoubleSide })); m.position.y = -DH / 200; fly.add(m); fly.position.set(CX, TOP, WZ + 0.08); fly.visible = false; K.scene.add(fly);
    var q = aim(CX, TOP - 2.7); await run(q.x + 0.2, HOME[1]); cat.g.rotation.y = Math.PI; await jump(q, 0.2, 230, async function () { await K.tw(120, function () {}); fly.visible = true; el.innerHTML = html(next, Math.min(0, next.x)); });
    K.tw(1150, function (t) { var s = Math.max(0, t - 0.12) / 0.88; fly.rotation.z = -0.5 * Math.min(1, t * 6) - Math.sin(s * 9) * 0.45; fly.rotation.x = s * 1.1; fly.position.set(CX + s * 0.9 + Math.sin(s * 9) * 0.35, TOP - s * s * 4.6, WZ + 0.1 + s * 2.6); fly.scale.setScalar(1 - s * 0.35); }, K.E.lin).then(function () { K.scene.remove(fly); tx.dispose(); });
    cat.g.rotation.y = 0; cat.pose = 'cheer'; await K.tw(900, function () { cat.pose = 'cheer'; });
  }
  function save(s, x) { Ga.St.lsSet(LS, JSON.stringify({ key: s.key, x: x })); }
  function dress(s, x) { el.innerHTML = html(s, x); el.setAttribute('aria-label', label(s)); }
  async function play(s, demo) {
    var x = shown && shown.key === s.key ? Math.min(shown.x, s.x) : Math.min(0, s.x);
    if (reduced) { dress(s, s.x); shown = s; if (!demo) save(s, s.x); cat.g.visible = true; cat.g.position.set(HOME[0], 0, HOME[1]); cat.pose = 'idle'; return; }
    if (!cat.g.visible) { cat.g.visible = true; cat.g.position.set(-7.5, 0, HOME[1]); }
    if (front && !s.due) { front = false; env.visible = false; }
    if (shown && shown.key > s.key) { dress(s, s.x); x = s.x; }   // the payslip was taken away again: the old sheet is back
    else if (shown && shown.key !== s.key) { if (!demo) save(s, 0); await tear(shown, s); x = Math.min(0, s.x); }
    else if (!shown || shown.gaji !== s.gaji) dress(s, x);
    if (s.x - x > 5) { x = s.x - 5; dress(s, x); } if (!demo) save(s, s.x); el.setAttribute('aria-label', label(s)); var fresh = s.x > Math.max(0, x);
    if (fresh) { if (front) { env.visible = false; front = false; } for (; x < s.x; x++) { count(s, x); await cross(x); count(s, x + 1); } }
    shown = s;
    if (s.due) { if (!front) { await run(FRONT[0], FRONT[1]); front = true; cat.g.rotation.y = 0.2; cat.pose = 'letter'; env.visible = true; cat.sq = 0.8; K.say(cat, 'Gaji sampai!'); } }
    else { await run(HOME[0], HOME[1]); cat.g.rotation.y = 0.25; if (fresh) K.say(cat, s.days.length - 1 - s.x + ' hari lagi!'); }
  }
  async function go() { if (running) return; running = true; while (want) { var w = want; want = null; try { await play(w.s, w.demo); } catch (e) { G.console.error(e); } } running = false; }
  /* the letter is delivered: out of the way of the scene, back to the wall */
  async function stepBack() { if (!front || running) return; running = true; front = false; env.visible = false; await run(HOME[0], HOME[1]); cat.g.rotation.y = 0.25; running = false; if (want) go(); }
  /* called on every Home draw; does nothing when the wall already shows today */
  C.show = function () {
    if (!K) return; var s = C.now(); if (!shown) { var o = null; try { o = JSON.parse(Ga.St.lsGet(LS)); } catch (e) {}
      if (o && o.key === s.key) { shown = Object.assign({}, s, { x: Math.min(o.x, s.x) }); } else if (o && /^\d{4}-\d{2}-\d{2}$/.test(o.key) && o.key < s.key) { var p = o.key.split('-'); shown = sheetTo(new Date(+p[0], p[1] - 1, +p[2])); shown.x = shown.days.length - 1; shown.gaji = true; } else { shown = Object.assign({}, s, { x: Math.min(s.x, Math.max(0, s.x - 1)) }); } shown.due = false; dress(shown, shown.x); cat.g.visible = false; }
    if (Ga.Jar && Ga.Jar.playing()) { stepBack(); return; }   // the money scene comes first; Home calls again when it is over
    if (!C.demoed && shown.key === s.key && shown.x === s.x && shown.gaji === s.gaji && shown.due === s.due && cat.g.visible) return; if (C.demoed) { C.demoed = false; shown = s; want = null; dress(s, s.x); front = s.due; }
    want = { s: s }; go();
  };

  /* ---------- the whole month, big ---------- */
  C.open = function (ym) {
    var t = U.today(), T0 = U.iso(t.y, t.m, t.d), now = C.now(), p, n, lead, h, i, hol = []; ym = ym || U.ymOf(t.y, t.m); p = U.parseYm(ym); n = U.daysIn(p.y, p.m); lead = (new Date(p.y, p.m - 1, 1).getDay() + 6) % 7;
    h = '<div class="sheet-h bc-h"><button class="icon-btn" data-wcal="' + U.addYm(ym, -1) + '" aria-label="Month before">' + Ga.IC.left + '</button><h2 id="wcT">' + U.MONTHS[p.m - 1] + ' ' + p.y + '</h2><button class="icon-btn" data-wcal="' + U.addYm(ym, 1) + '" aria-label="Month after">' + Ga.IC.right + '</button><button class="icon-btn" data-close="1" aria-label="Close">' + Ga.IC.x + '</button></div>';
    h += '<p class="bc-c">' + (now.gaji ? '<b>GAJI!</b>' : '<b>' + now.left + '</b> hari lagi ke gaji ' + now.end.getDate() + ' ' + U.MON3[now.end.getMonth()]) + '</p><div class="bc">' + ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (d) { return '<span>' + d + '</span>'; }).join('');
    for (i = 0; i < lead; i++) h += '<i class="no"></i>';
    for (i = 1; i <= n; i++) { var d = U.iso(p.y, p.m, i), ph = U.PH[d]; if (ph) hol.push(i + ' ' + U.MON3[p.m - 1] + ' · ' + U.esc(ph)); h += '<i class="' + (i === 5 || i === 20 ? 'end' : '') + (d < T0 ? ' x' : d === T0 ? ' now' : '') + (ph ? ' ph' : '') + ((lead + i) % 7 === 0 ? ' su' : '') + '" style="--r:' + ((i * 37) % 13 - 6) + 'deg">' + i + '<svg viewBox="0 0 20 20"><path d="M3.5 4.5Q10 9 16.5 16"/><path d="M16 3.5Q10 10 4 16.5"/></svg></i>'; }
    h += '</div><div class="bc-k"><span><i class="end"></i>Payday</span><span><i class="ph"></i>Holiday</span><span><i class="now"></i>Today</span></div>' + (hol.length ? '<p class="small" style="margin-top:8px">' + hol.join('<br>') + '</p>' : '') + '<p class="tiny muted" style="margin-top:8px">A cross means the day has passed. Your work days are in the Calendar tab.</p>';
    Ga.sheet(h, 'wcT');
  };
  if (G.document && document.addEventListener) document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-wcal]'); if (b) C.open(b.dataset.wcal); });
  Ga.Wall = C;
})(typeof window !== 'undefined' ? window : globalThis);
