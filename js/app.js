/* Gaji Tracker v2 — shell: routing, rendering, sheets, sync pill, first-run setup. */
(function (G) {
  'use strict';
  var Ga = G.Gaji, U = Ga.U, R = Ga.R, St = Ga.St, Sy = Ga.Sy, V = Ga.V, A = Ga.A;
  var esc = U.esc, MONTHS = U.MONTHS;

  Ga.IC = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 4l9 6.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    imp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5"/><path d="M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></svg>',
    plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V9m6 10V5m6 14v-7m4 7H2"/></svg>',
    more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>',
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>',
    auto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/></svg>',
    flag: '<svg class="flag" viewBox="0 0 24 24" fill="currentColor"><path d="M5 21V4h11l-1.5 3.5L16 11H7v10z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'
  };
  var TABS = [['home', 'Home', 'home'], ['cal', 'Calendar', 'calendar-dots'], ['graph', 'Graph', 'graph'], ['imp', 'Import', 'arrow-down-to-bracket'], ['plan', 'Plan', 'horizontal-sliders-lines'], ['more', 'More', 'dots-horizontal']];

  var t0 = U.today(), cur = U.ymOf(t0.y, t0.m);
  var UI = Ga.UI = { tab: 'home', jar: 'half', sub: 'menu', calList: false, plOpen: cur, exArm: false, paint: false, legend: false, folds: {}, ym: cur, brush: 'edit', heroScope: 'half', chartScope: 'half', otScope: 'half', trackDate: null, trkType: null, trkOut: null, plStart: cur, plN: 3, plTgYm: cur, plFillOpen: false, plClearArm: false, cmpOpen: false, planYm: cur,
    planA: { mt: '17:30', fr: '17:30', sa: '11:30', ph: 'rest' }, planB: { mt: '18:30', fr: '18:30', sa: '17:00', ph: 'rest' },
    hol: { type: 'custom', name: '', date: '', yearly: false, year: t0.y }, promptYm: cur, promptHalf: t0.d <= 15 ? 1 : 2, pending: null, clearArm: false, targetOpen: false, rulesOpen: false };

  /* ---- helpers shared by views ---- */
  Ga.ymOptions = function (sel, wide, endYm) {
    var out = '', start = wide ? '2025-01' : (St.S.settings.startYm || '2026-01'), end = endYm || U.addYm(cur, 2);
    if (sel && sel < start) start = sel; if (sel && sel > end) end = sel;
    for (var ym = start; ym <= end; ym = U.addYm(ym, 1)) { var p = U.parseYm(ym); out = '<option value="' + ym + '"' + (ym === sel ? ' selected' : '') + '>' + MONTHS[p.m - 1] + ' ' + p.y + '</option>' + out; }
    return out;
  };
  var toastT;
  Ga.toast = function (msg) {
    var l = document.getElementById('toast'); if (!l) { l = document.createElement('div'); l.id = 'toast'; l.className = 'toast'; l.setAttribute('role', 'status'); document.body.appendChild(l); }
    l.textContent = msg; l.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { l.hidden = true; }, 2800);
  };
  Ga.sheet = function (inner, labelId) { document.getElementById('layer').innerHTML = '<div class="scrim" data-close="1"><div class="sheet" role="dialog" aria-modal="true"' + (labelId ? ' aria-labelledby="' + labelId + '"' : '') + '><div class="grab"></div>' + inner + '</div></div>'; };
  Ga.closeLayer = function () { document.getElementById('layer').innerHTML = ''; };
  Ga.go = function (tab) { if (tab !== UI.tab) { UI.paint = false; UI.brush = 'edit'; } UI.tab = tab; UI.clearArm = false; UI.exArm = false; UI.plClearArm = false; UI.enter = true; Ga.render(); window.scrollTo(0, 0); };
  /* Plays the eraser animation on a button, then runs the action. */
  Ga.eraseFx = function (btn, done) {
    var reduced = false; try { reduced = G.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    if (!btn || reduced) { done(); return; }
    btn.classList.add('erasing'); btn.disabled = true; setTimeout(done, 950);
  };
  Ga.fold = function (id) { return UI.folds[id] ? ' open' : ''; };
  Ga.readFile = function (f) { var rd = new FileReader(); rd.onload = function () { A.handleText(UI, String(rd.result)); }; rd.onerror = function () { Ga.toast('Could not read that file.'); }; rd.readAsText(f); };
  Ga.saveFile = function (name, text, mime) {
    var blob = new Blob([text], { type: mime });
    try { var f = new File([blob], name, { type: mime }); if (navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: name }).then(function () { Ga.toast('Shared ' + name); }, function (e) { if (e && e.name !== 'AbortError') download(blob, name); }); return; } } catch (e) {}
    download(blob, name);
  };
  function download(blob, name) { try { var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1500); Ga.toast('Downloaded ' + name); } catch (e) { showText(name, ''); } }
  function showText(title, t) { Ga.sheet('<div class="sheet-h"><h2>' + esc(title) + '</h2><button class="icon-btn" data-close="1" aria-label="Close">' + Ga.IC.x + '</button></div><p class="small muted" style="margin-bottom:8px">Saving files did not work here. Select this text, copy it and keep it somewhere safe.</p><pre class="prompt-box">' + esc(t) + '</pre>'); }

  /* ---- theme ---- */
  var theme = St.lsGet('gaji-theme') === 'light' ? 'light' : 'dark';
  Ga.theme = function () { return theme; };
  function applyTheme() { var r = document.documentElement; if (theme === 'light') r.setAttribute('data-theme', 'light'); else r.removeAttribute('data-theme'); var b = document.getElementById('themeBtn'); b.innerHTML = theme === 'dark' ? Ga.IC.moon : Ga.IC.sun; b.title = 'Theme: ' + theme; var mt = document.querySelector('meta[name=theme-color]'); if (mt) mt.content = theme === 'dark' ? '#15191F' : '#FFFFFF'; }
  Ga.setTheme = function (t) { theme = t === 'light' ? 'light' : 'dark'; St.lsSet('gaji-theme', theme); applyTheme(); };
  document.getElementById('themeBtn').onclick = function () { Ga.setTheme(theme === 'dark' ? 'light' : 'dark'); if (UI.tab === 'more') Ga.render(); };

  /* ---- sync pill ---- */
  function pill(s) {
    var el = document.getElementById('sync'); if (!el) return;
    el.className = 'sync ' + s.state;
    el.lastChild.textContent = s.state === 'synced' ? 'Synced ' + U.fmtTime(s.at) : s.msg || s.state;
    el.title = s.error || s.msg || '';
    if (s.state === 'error' && s.msg === 'Link stopped working' && !UI.tokenWarned) { UI.tokenWarned = true; Ga.toast('Sync stopped: GitHub no longer accepts the key. Your data is safe here. Open More → My private link.'); }
  }
  Sy.on(pill);
  document.getElementById('sync').onclick = function () { if (!Sy.ready()) { UI.sub = 'sync'; Ga.go('more'); return; } if (St.dirty()) Sy.push().catch(function () {}); else Sy.pull().then(function (r) { Ga.toast(r === 'updated' || r === 'merged' ? 'Updated from GitHub' : 'Up to date'); }, function () {}); };

  Ga.render = function () {
    R.computeAL();
    document.getElementById('nav').innerHTML = TABS.map(function (t) { return '<button data-tab="' + t[0] + '"' + (UI.tab === t[0] ? ' aria-current="page"' : '') + '>' + '<i class="ic ic-' + t[2] + '"></i><span>' + t[1] + '</span></button>'; }).join('');
    var m = document.getElementById('main');
    m.className = UI.enter ? 'enter' : ''; UI.enter = false;
    document.body.dataset.tab = UI.tab; document.documentElement.style.setProperty('--nav-h', document.querySelector('.nav').offsetHeight + 'px'); m.innerHTML = UI.tab === 'home' ? V.home(UI) : UI.tab === 'graph' ? V.graph(UI) : UI.tab === 'cal' ? V.cal(UI) : UI.tab === 'imp' ? V.imp(UI) : UI.tab === 'plan' ? V.plan(UI) : V.more(UI);
    if (UI.tab === 'imp') { V.wireImport(UI); if (Ga.Jar) Ga.Jar.prep(); }
    var selB = m.querySelector('.brush[aria-pressed="true"]'); if (selB) selB.parentNode.scrollLeft = selB.offsetLeft - selB.parentNode.clientWidth / 2 + selB.offsetWidth / 2;
    if (UI.tab === 'home') V.wireHome(m); if (UI.tab === 'graph') V.wireGraph(m);
    if (UI.tab === 'more') { V.wireSettings(); V.wireHistory(); V.wireBackup(); }
    var tabName = TABS.filter(function (t) { return t[0] === UI.tab; })[0][1], rate = St.isSetUp() ? 'Basic RM' + U.fm(R.rates(cur).basic) + ' · OT RM' + U.fm(R.rates(cur).r15) + '/h' : 'Set your basic pay in More';
    document.getElementById('pageTitle').textContent = tabName; document.getElementById('sub').textContent = rate; document.getElementById('sideFoot').textContent = rate;
    try { location.hash = UI.tab; } catch (e) {}
  };

  /* ---- daily tracker ---- */
  A.parseIso = function (s) { return { y: +s.slice(0, 4), m: +s.slice(5, 7), d: +s.slice(8, 10), ym: s.slice(0, 7) }; };
  A.shiftIso = function (s, k) { var p = A.parseIso(s), d = new Date(p.y, p.m - 1, p.d + k); return U.iso(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
  /* One tap on a clock-out chip saves the tracked day. Filling a missed day moves on to the next missed one. */
  A.trkQuick = function (UI, q) {
    var S = St.S, p = A.parseIso(UI.trackDate), e = (S.months[p.ym] || {})[U.pad(p.d)];
    if (e && e.real) { Ga.toast('From the time card · locked. Tap View to unlock it.'); if (Ga.cat && Ga.cat.react) Ga.cat.react('locked'); return; }
    var ent = q.indexOf('t:') === 0 ? { k: 'W', out: q.slice(2) } : { k: q }, wasMiss = Ga.missing().indexOf(UI.trackDate) >= 0;
    A.setDay(p.ym, p.d, ent, 'Tracker ' + UI.trackDate + ' ' + (ent.out || ent.k));
    var miss = Ga.missing(), sameHalf = function (k) { return k.slice(0, 7) === UI.trackDate.slice(0, 7) && (+k.slice(8) <= 15) === (+UI.trackDate.slice(8) <= 15); }, next = wasMiss ? miss.filter(sameHalf)[0] || null : null;
    Ga.toast('Saved ' + p.d + ' ' + U.MON3[p.m - 1] + ' · ' + (ent.out || U.LEAVES[ent.k] || ent.k) + (next ? ' · next: ' + (+next.slice(8, 10)) + ' ' + U.MON3[+next.slice(5, 7) - 1] : wasMiss && !miss.length ? ' · all days filled' : ''));
    if (next) UI.trackDate = next;
    Ga.render();
  };
  A.trkSave = function (UI) {
    var S = St.S, p = A.parseIso(UI.trackDate), e = (S.months[p.ym] || {})[U.pad(p.d)], ty = U.dayType(p.y, p.m, p.d);
    var isReal = !!(e && e.real);
    if (isReal && UI.trkUnlocked !== UI.trackDate) { Ga.toast('From the time card · locked. Tap Unlock to correct it.'); if (Ga.cat && Ga.cat.react) Ga.cat.react('locked'); return; }
    var type = UI.trkType != null ? UI.trkType : (e ? (e.k === 'W' ? 'W' : e.k) : ''), out = UI.trkOut || (e && e.out) || (ty === 'SA' ? '13:00' : '18:00'), ent;
    if (type === '') ent = null; else if (type === 'W') ent = { k: 'W', out: out }; else ent = { k: type };
    if (isReal && ent) ent = Object.assign({ real: 1, 'in': e['in'] || null, remark: e.remark || null }, ent, { edited: 1 });
    A.setDay(p.ym, p.d, ent, 'Tracker ' + UI.trackDate + ' ' + (ent ? (ent.out || ent.k) : 'clear') + (isReal ? ' (unlocked edit)' : ''));
    UI.trkUnlocked = null; UI.trkConfirm = null;
    var miss = Ga.missing(), next = miss.filter(function (k) { return k > UI.trackDate; })[0] || miss[0];
    UI.trkType = null; UI.trkOut = null;
    Ga.toast('Saved ' + p.d + ' ' + U.MON3[p.m - 1] + (next ? ' · next: ' + (+next.slice(8, 10)) + ' ' + U.MON3[+next.slice(5, 7) - 1] : miss.length ? '' : ' · all days filled'));
    if (next) UI.trackDate = next;
    Ga.render();
  };

  /* ---- payslip sheet ---- */
  A.openSlip = function (key) {
    var S = St.S, isNew = !key, r = key ? S.records[key] : null, ps = r && r.payslip || {}, cp = U.currentPeriod(), ym = key ? key.slice(0, 7) : cp.ym, hf = key ? +key.slice(8) : cp.h;
    var h = '<div class="sheet-h"><h2 id="slT">' + (isNew ? 'Add payslip' : U.periodName(ym, hf)) + '</h2><button class="icon-btn" data-close="1" aria-label="Close">' + Ga.IC.x + '</button></div><div class="stack">';
    if (isNew) h += '<div class="row"><div class="field"><label for="sYm">Month</label><select id="sYm">' + Ga.ymOptions(ym) + '</select></div><div class="field" style="flex:0 0 auto"><label for="sH">Half</label><select id="sH"><option value="1"' + (hf === 1 ? ' selected' : '') + '>1–15</option><option value="2"' + (hf === 2 ? ' selected' : '') + '>16–end</option></select></div></div>';
    h += '<div class="row"><div class="field"><label for="sNet">Net pay (RM)</label><input id="sNet" inputmode="decimal" value="' + (ps.net != null ? ps.net : '') + '"></div><div class="field"><label for="sOt">OT 1.5× hours</label><input id="sOt" inputmode="decimal" value="' + (ps.ot15_hours != null ? ps.ot15_hours : '') + '"></div></div>';
    if (!isNew) {
      var keys = ['basic', 'ot15_amount', 'ot20_hours', 'ot20_amount', 'unpaid_days', 'unpaid_amount', 'total_earnings', 'epf', 'socso', 'eis', 'skbbk', 'pcb', 'advance', 'total_deductions'], any = keys.some(function (k) { return ps[k] != null; });
      if (any) h += '<dl class="kv">' + keys.filter(function (k) { return ps[k] != null; }).map(function (k) { return '<dt>' + k.replace(/_/g, ' ').replace('ot15', 'OT 1.5×').replace('ot20', 'OT 2×') + '</dt><dd>' + U.fm(ps[k]) + '</dd>'; }).join('') + '</dl>';
      var est = R.recEstimate(key); h += '<div class="note">Calculator estimate for this half: <b>RM' + U.fm(est) + '</b>' + (ps.net != null ? ' · difference ' + (ps.net - est >= 0 ? '+' : '−') + 'RM' + U.fm(Math.abs(ps.net - est)) : '') + '</div>';
    }
    h += '<div class="row"><button class="btn primary" id="sSave" style="flex:1">Save</button>' + (isNew ? '' : '<button class="btn" data-viewcal="' + ym + '">Calendar</button><button class="btn danger" id="sDel">Delete</button>') + '</div></div>';
    Ga.sheet(h, 'slT');
    document.getElementById('sSave').onclick = function () {
      var k = isNew ? document.getElementById('sYm').value + '-' + document.getElementById('sH').value : key;
      var rr = U.clone(S.records[k] || { source: 'manual', payslip: {} }); rr.payslip = rr.payslip || {}; rr.payslip.net = U.num(document.getElementById('sNet').value); rr.payslip.ot15_hours = U.num(document.getElementById('sOt').value);
      S.records[k] = rr; St.touch('records/' + k, 'Payslip ' + k); Ga.closeLayer(); Ga.render(); Ga.toast('Payslip saved');
    };
    var del = document.getElementById('sDel'); if (del) { var armed = false; del.onclick = function () { if (!armed) { armed = true; del.textContent = 'Tap again to delete'; return; } delete S.records[key]; St.touch('records/' + key, 'Delete payslip ' + key); Ga.closeLayer(); Ga.render(); Ga.toast('Deleted'); }; }
  };

  /* ---- first run ---- */
  function setupSheet() {
    var st = St.S.settings;
    Ga.sheet('<div class="sheet-h"><div><div class="eyebrow">Welcome</div><h2 id="suT">Set up your pay</h2></div></div><div class="stack">' +
      '<p class="small muted">These numbers drive every estimate. You can change them later in More → Settings. If you already use the app on another device, set up Sync instead and everything comes across.</p>' +
      '<div class="row"><div class="field"><label for="suBasic">Basic salary now (RM/month)</label><input id="suBasic" inputmode="decimal" placeholder="e.g. 2000"></div></div>' +
      '<div class="row"><div class="field"><label for="suFrom">Since</label><select id="suFrom">' + Ga.ymOptions(cur, true) + '</select></div><div class="field"><label for="suBefore">Basic before (RM, optional)</label><input id="suBefore" inputmode="decimal" placeholder="e.g. 1800"></div></div>' +
      '<div class="row"><div class="field"><label for="suStart">First month to track</label><select id="suStart">' + Ga.ymOptions(U.addYm(cur, -5), true) + '</select></div></div>' +
      '<div class="row"><div class="field"><label for="suAl">Annual leave left today</label><input id="suAl" inputmode="numeric" value="' + st.alLeft + '"></div><div class="field"><label for="suAlQ">AL per year</label><input id="suAlQ" inputmode="numeric" value="' + st.alQuota + '"></div></div>' +
      '<div class="row"><button class="btn primary" id="suGo" style="flex:1">Start</button><button class="btn" id="suSync">I have a sync repo</button></div></div>', 'suT');
    document.getElementById('suGo').onclick = function () {
      var b = U.num(document.getElementById('suBasic').value); if (!(b > 0)) { Ga.toast('Type your basic salary first'); return; }
      st.basic = b; st.basicBefore = U.num(document.getElementById('suBefore').value) || b; st.raiseFrom = document.getElementById('suFrom').value; st.startYm = document.getElementById('suStart').value;
      st.alLeft = U.num(document.getElementById('suAl').value) || 0; st.alQuota = U.num(document.getElementById('suAlQ').value) || 8; var t = U.today(); st.alAsOf = U.iso(t.y, t.m, t.d); st.trackFrom = st.alAsOf;
      St.touch('settings', 'First setup'); Ga.closeLayer(); Ga.render(); Ga.toast('Ready. Tap a day in the calendar to begin.');
    };
    document.getElementById('suSync').onclick = function () { Ga.closeLayer(); UI.sub = 'sync'; Ga.go('more'); };
  }

  /* ---- events ---- */
  document.getElementById('nav').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (!b) return; if (b.dataset.tab === 'more') UI.sub = 'menu'; if (b.dataset.tab === 'cal') { UI.calList = false; UI.ym = cur; } if (b.dataset.tab === 'plan') UI.plOpen = cur; Ga.go(b.dataset.tab); });
  document.getElementById('layer').addEventListener('click', function (e) {
    if (e.target.dataset && e.target.dataset.close || e.target.closest('button[data-close]')) Ga.closeLayer();
    var b = e.target.closest('[data-viewcal]'); if (b) { UI.ym = b.dataset.viewcal; UI.calList = false; Ga.closeLayer(); Ga.go('cal'); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') Ga.closeLayer(); });
  document.getElementById('main').addEventListener('click', function (e) {
    if (e.target.closest('summary') && e.target.closest('#tgDet')) { UI.rulesOpen = !document.getElementById('tgDet').open; return; }
    var sm = e.target.closest('summary'); if (sm) { if (sm.parentNode.id) UI.folds[sm.parentNode.id] = !sm.parentNode.open; return; }
    if (e.target.closest('summary') && e.target.closest('#tgOuter')) { UI.targetOpen = !document.getElementById('tgOuter').open; return; }
    if (e.target.closest('summary') && e.target.closest('#plFillDet')) { UI.plFillOpen = !document.getElementById('plFillDet').open; return; }
    if (e.target.closest('summary') && e.target.closest('#cmpDet')) { UI.cmpOpen = !document.getElementById('cmpDet').open; return; }
    if (e.target.closest('label.chk,label.pill,label.drop,label.btn')) return;
    var t = e.target.closest('button,[data-day]'); if (!t) return; var ds = t.dataset, S = St.S;
    if (ds.hero) { UI.heroScope = ds.hero; Ga.render(); }
    else if (ds.chartScope) { UI.chartScope = ds.chartScope; Ga.render(); }
    else if (ds.otScope) { UI.otScope = ds.otScope; Ga.render(); }
    else if (ds.trk) { var t1 = U.today(), tI = U.iso(t1.y, t1.m, t1.d), nd = ds.trk === 'today' ? tI : A.shiftIso(UI.trackDate, +ds.trk); if (nd > tI) { Ga.toast('The tracker stops at today. Use Plan for days ahead.'); return; } UI.trackDate = nd; UI.trkType = null; UI.trkOut = null; UI.trkUnlocked = null; UI.trkConfirm = null; Ga.render(); }
    else if (ds.jump) { UI.trackDate = ds.jump; UI.trkType = null; UI.trkOut = null; UI.trkUnlocked = null; UI.trkConfirm = null; Ga.go('home'); }
    else if (ds.trkq != null) A.trkQuick(UI, ds.trkq);
    else if (ds.act === 'trkOther') { var po = A.parseIso(UI.trackDate); A.openDay(UI, po.d, po.ym); }
    else if (ds.act === 'trkPick') { var di = document.getElementById('trkDate'); try { di.showPicker(); } catch (err) { di.focus(); } }
    else if (ds.act === 'trkSave') A.trkSave(UI);
    else if (ds.act === 'trkUnlock') { UI.trkConfirm = UI.trackDate; Ga.render(); }
    else if (ds.act === 'trkUnlockYes') { UI.trkUnlocked = UI.trackDate; UI.trkConfirm = null; UI.trkType = null; UI.trkOut = null; Ga.render(); }
    else if (ds.act === 'trkUnlockNo') { UI.trkUnlocked = null; UI.trkConfirm = null; UI.trkType = null; UI.trkOut = null; Ga.render(); }
    else if (ds.act === 'trkClear') { var pc = A.parseIso(UI.trackDate); A.setDay(pc.ym, pc.d, null, 'Tracker clear ' + UI.trackDate); UI.trkType = null; UI.trkOut = null; Ga.render(); Ga.toast('Cleared ' + pc.d + ' ' + U.MON3[pc.m - 1]); }
    else if (ds.goym) { UI.ym = ds.goym; UI.calList = false; if (ds.go) Ga.go(ds.go); else { Ga.render(); window.scrollTo(0, 0); } }
    else if (ds.plstep) { UI.plN = Math.min(48, Math.max(1, UI.plN + +ds.plstep)); UI.plClearArm = false; Ga.render(); }
    else if (ds.act === 'plFill') A.plFill(UI);
    else if (ds.act === 'plClear') { if (!UI.plClearArm) { UI.plClearArm = true; Ga.render(); return; } UI.plClearArm = false; Ga.eraseFx(t, function () { A.plClear(UI); }); }
    else if (ds.go) Ga.go(ds.go);
    else if (ds.sub) { UI.sub = ds.sub; Ga.render(); }
    else if (ds.mon) { UI.ym = U.addYm(UI.ym, +ds.mon); UI.clearArm = false; Ga.render(); }
    else if (ds.brush) { UI.brush = ds.brush; Ga.render(); }
    else if (ds.day) { if (UI.tab === 'plan') A.planBrush(UI, +ds.day, ds.ym); else A.applyBrush(UI, +ds.day, ds.ym); }
    else if (ds.slip) A.openSlip(ds.slip);
    else if (ds.imp) A.openPastImport(UI, ds.imp);
    else if (ds.restore) A.restoreVersion(ds.restore, t);
    else if (ds.ph) { UI.promptHalf = +ds.ph; Ga.render(); }
    else if (ds.skbbk) { S.settings.skbbk = ds.skbbk === '1'; St.touch('settings', 'Settings'); Ga.render(); }
    else if (ds.base) { S.settings.baseMode = ds.base; St.touch('settings', 'Settings'); Ga.render(); }
    else if (ds.theme) { Ga.setTheme(ds.theme); Ga.render(); }
    else if (ds.today != null) { var td = U.today(), v = ds.today, ent = v === '' ? null : v.indexOf('t:') === 0 ? { k: 'W', out: v.slice(2) } : { k: v }; var old = (S.months[UI.ym] || {})[U.pad(td.d)]; if (ent && old && old.real) ent = Object.assign({}, old, ent); A.setDay(U.ymOf(td.y, td.m), td.d, ent, 'Today ' + (ent ? (ent.out || ent.k) : 'cleared')); Ga.render(); }
    else if (ds.act === 'addSlip') A.openSlip(null);
    else if (ds.holtype) A.holPick(UI, ds.holtype);
    else if (ds.holyearly != null) { A.holRead(UI); UI.hol.yearly = ds.holyearly === '1'; Ga.render(); }
    else if (ds.holyear) { A.holRead(UI); UI.hol.year = Math.min(U.HOLIDAY_LAST_YEAR, Math.max(2025, UI.hol.year + +ds.holyear)); Ga.render(); }
    else if (ds.act === 'holAdd') A.holAdd(UI);
    else if (ds.holedit) A.openHoliday(UI, ds.holedit, ds.holiso);
    else if (ds.act === 'questSkip') { St.lsSet('gaji-quest-skip', ds.key); St.lsDel('gaji-quest-wait'); Ga.render(); }
    else if (ds.jar) { UI.jar = ds.jar; Ga.render(); }
    else if (ds.act === 'dueNet') { if (Ga.Jar) Ga.Jar.prep(); A.openSlip(ds.key); var dn = document.getElementById('sNet'); if (dn) dn.focus(); }
    else if (ds.chest) Ga.chestPick(ds.chest);
    else if (ds.cstep) Ga.chestStep(+ds.cstep);
    else if (ds.act === 'sums') Ga.sums();
    else if (ds.act === 'chestNote') Ga.monthNote();
    else if (ds.fold) Ga.foldPanel(ds.fold);
    else if (ds.act === 'tools') { UI.tools = !UI.tools; Ga.render(); }
    else if (ds.zoom) Ga.Jar.zoom(+ds.zoom);
    else if (ds.toy) { if (Ga.Jar.playing()) return; if (ds.toy === 'ball') Ga.Pets.ball(); else if (ds.toy === 'fish') Ga.Pets.feed(); else { Ga.Pets.laser(!Ga.Pets.lit); t.setAttribute('aria-pressed', !!Ga.Pets.lit); } }
    else if (ds.grend) { UI.grEnd = ds.grend; Ga.render(); }
    else if (ds.act === 'jarSkip') Ga.Jar.skip();
    else if (ds.tower) Ga.towerInfo(ds.tower);
    else if (ds.act === 'calToday') { UI.ym = cur; Ga.render(); }
    else if (ds.act === 'paint') { UI.paint = !UI.paint; UI.brush = UI.paint ? 't:18:00' : 'edit'; Ga.render(); }
    else if (ds.act === 'legend') { UI.legend = !UI.legend; Ga.render(); }
    else if (ds.plopen) { UI.plOpen = UI.plOpen === ds.plopen ? null : ds.plopen; UI.plClearArm = false; UI.paint = false; UI.brush = 'edit'; UI.enter = true; Ga.render(); window.scrollTo(0, 0); }
    else if (ds.act === 'plBack') { UI.plOpen = null; UI.plClearArm = false; UI.paint = false; UI.brush = 'edit'; UI.enter = true; Ga.render(); window.scrollTo(0, 0); }
    else if (ds.plnav) { UI.plOpen = U.addYm(UI.plOpen, +ds.plnav); UI.plClearArm = false; Ga.render(); }
    else if (ds.calopen) { var wasList = UI.calList; UI.ym = ds.calopen; UI.calList = false; UI.clearArm = false; UI.exArm = false; UI.enter = wasList; Ga.render(); if (wasList) window.scrollTo(0, 0); }
    else if (ds.act === 'calBack') { UI.calList = true; UI.clearArm = false; UI.exArm = false; UI.enter = true; Ga.render(); window.scrollTo(0, 0); }
    else if (ds.cat) { Ga.cat.set(ds.cat === '1'); Ga.render(); }
    else if (ds.act === 'extract') {
      /* Extract = the Plan for this month becomes a clean copy of the real calendar: whatever was planned there is erased first. */
      var exYm = UI.ym, exKeys = Object.keys(S.plans.days[exYm] || {});
      if (exKeys.length && !UI.exArm) { UI.exArm = true; Ga.render(); return; }
      UI.exArm = false;
      Ga.eraseFx(t, function () {
        if (exKeys.length) { delete S.plans.days[exYm]; St.touch(exKeys.map(function (k) { return 'plans/' + exYm + '/' + k; }), 'Extract ' + exYm + ' to Plan (erase ' + exKeys.length + ' planned days)'); }
        var inRange = false; for (var xi = 0; xi < UI.plN; xi++) if (U.addYm(UI.plStart, xi) === exYm) inRange = true;
        if (!inRange) UI.plStart = exYm;
        UI.plOpen = exYm; UI.plTgYm = exYm; Ga.go('plan');
        Ga.toast(U.MONTHS[U.parseYm(exYm).m - 1] + ' copied to Plan' + (exKeys.length ? ' · ' + exKeys.length + ' planned days erased' : ' · clean'));
      });
    }
    else if (ds.act === 'impSave') A.commitImport(UI);
    else if (ds.act === 'impCancel') { UI.pending = null; Ga.render(); }
    else if (ds.act === 'tgGo') A.tgGo(UI);
    else if (ds.act === 'tgApply') A.tgApply(UI);
    else if (ds.act === 'tgReset') A.tgReset(UI);
    else if (ds.act === 'tgClear') A.tgClear(UI);
    else if (ds.act === 'clearMonth') { if (!UI.clearArm) { UI.clearArm = true; Ga.render(); return; } UI.clearArm = false; var mm2 = S.months[UI.ym] || {}, ds2 = Object.keys(mm2).filter(function (d) { return !mm2[d].real; }); ds2.forEach(function (d) { delete mm2[d]; }); if (!Object.keys(mm2).length) delete S.months[UI.ym]; if (!ds2.length) { Ga.toast('Nothing to clear'); Ga.render(); return; } St.touch(ds2.map(function (d) { return 'months/' + UI.ym + '/' + d; }), 'Clear ' + UI.ym); Ga.render(); Ga.toast(ds2.length + ' days cleared'); }
    else if (ds.act === 'sySave') A.sySave();
    else if (ds.act === 'linkCopy') A.linkCopy();
    else if (ds.act === 'linkShare') A.linkShare();
    else if (ds.act === 'linkNew') { UI.linkNew = true; Ga.render(); }
    else if (ds.act === 'syPull') { Ga.toast('Pulling…'); Sy.pull().then(function (r) { Ga.toast(r === 'updated' || r === 'merged' ? 'Updated from GitHub' : 'Up to date'); Ga.render(); }, function (e) { Ga.toast(e.message); Ga.render(); }); }
    else if (ds.act === 'syPush') { Sy.push('Manual push').then(function () { Ga.toast('Pushed'); Ga.render(); }, function (e) { Ga.toast(e.message); Ga.render(); }); }
    else if (ds.act === 'histReload') V.wireHistory();
    else if (ds.act === 'exJson') Ga.saveFile('gaji-backup-' + U.nowIso().slice(0, 10) + '.json', St.backupText(), 'application/json');
    else if (ds.act === 'exCsv') Ga.saveFile('gaji-days-' + U.nowIso().slice(0, 10) + '.csv', St.csvText(), 'text/csv');
    else if (ds.act === 'exCopy') { var tx = St.backupText(); try { navigator.clipboard.writeText(tx).then(function () { Ga.toast('Backup copied'); }, function () { showText('Backup', tx); }); } catch (err) { showText('Backup', tx); } }
    else if (ds.act === 'wipe') { if (!t.dataset.armed) { t.dataset.armed = '1'; t.textContent = 'Tap again to clear this device'; return; } ['gaji-tracker-v2', 'gaji-dirty', 'gaji-sync', 'gaji-sync-sha', 'gaji-tracker-v1', 'gaji-quest-wait', 'gaji-quest-skip', 'gaji-cal', 'gaji-fold'].forEach(St.lsDel); location.reload(); }
  });
  document.getElementById('main').addEventListener('change', function (e) {
    var id = e.target.id, v = e.target.value;
    if (e.target.dataset.pd) { A.editPending(UI, e.target.dataset.pd, e.target.dataset.pf, v); return; }
    if (e.target.dataset.tgr || e.target.dataset.tgdow) { V.readTgRules(UI); return; }
    if (id === 'trkDate') { if (/^\d{4}-\d{2}-\d{2}$/.test(v)) { var tt = U.today(), tI2 = U.iso(tt.y, tt.m, tt.d); if (v > tI2) { Ga.toast('The tracker stops at today.'); Ga.render(); return; } UI.trackDate = v; UI.trkType = null; UI.trkOut = null; Ga.render(); } }
    else if (id === 'hDate' || id === 'hName') { A.holRead(UI); if (id === 'hDate') Ga.render(); }
    else if (id === 'plTgYm') { UI.plTgYm = v; Ga.render(); }
    else if (id === 'trkType') { UI.trkType = v; Ga.render(); }
    else if (id === 'trkOut') { UI.trkOut = v; UI.trkType = 'W'; Ga.render(); }
    else if (id === 'planYm') { UI.planYm = v; Ga.render(); }
    else if (id === 'plStart') { UI.plStart = v; Ga.render(); }
    else if (id === 'plN') { var nn = Math.min(48, Math.max(1, Math.round(+v) || 1)); UI.plN = nn; UI.plClearArm = false; Ga.render(); }
    else if (/^p[aAbB](mt|fr|sa|ph)$/.test(id)) { (id[1].toLowerCase() === 'a' ? UI.planA : UI.planB)[id.slice(2)] = v; if (/^p[AB]/.test(id)) UI.cmpOpen = true; Ga.render(); }
  });

  document.getElementById('layer').addEventListener('change', function (e) {
    var id = e.target.id; if (id !== 'asWk' && id !== 'asSa') return; var asm = St.S.settings.assume = Object.assign({}, R.DEFAULT_ASSUME, St.S.settings.assume || {}); asm[id === 'asWk' ? 'wk' : 'sa'] = e.target.value; St.touch('settings', 'Assumed clock-out'); Ga.render(); Ga.sums(); document.getElementById(id).focus();
  });
  var wasWide = G.innerWidth >= 640; G.addEventListener('resize', function () { var w = G.innerWidth >= 640; document.documentElement.style.setProperty('--nav-h', document.querySelector('.nav').offsetHeight + 'px'); if (w !== wasWide) { wasWide = w; if (UI.tab === 'home' || UI.tab === 'graph') Ga.render(); } });

  /* ---- boot ---- */
  St.load(); Sy.init(); applyTheme(); UI.enter = true;
  if (location.hash) { var hh = location.hash.slice(1); if (TABS.some(function (x) { return x[0] === hh; })) UI.tab = hh; }
  Ga.render(); pill(Sy.status); if (Ga.cat) Ga.cat.init();
  if (Sy.opened && Sy.ready()) { UI.tab = 'home'; Ga.render(); Ga.toast('Opening your data…'); }
  if (Sy.ready()) Sy.pull().then(function (r) { if (Sy.opened) { Ga.render(); Ga.toast('Your data is here. This device stays connected.'); } }).catch(function () {});
  else if (!St.isSetUp()) setupSheet();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') { navigator.serviceWorker.register('sw.js').catch(function () {}); }
  G.__gaji = Ga;
})(window);
