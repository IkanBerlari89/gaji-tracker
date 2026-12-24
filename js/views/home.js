/* Home: the 3D money room fills the page; the pay estimate and the one-tap daily tracker sit inside it. The chart and the payslips live in the Graph tab. */
(function (G) {
  'use strict';
  var Ga = G.Gaji, U = Ga.U, R = Ga.R, St = Ga.St;
  var fm = U.fm, fh = U.fh, fh1 = U.fh1, pad = U.pad, esc = U.esc, MON3 = U.MON3, MONTHS = U.MONTHS;
  var V = Ga.V = Ga.V || {};
  var IC = function () { return Ga.IC; };

  function nextPayday(cp) {
    var p = U.parseYm(cp.ym), t = U.today(), d;
    if (cp.h === 1) d = new Date(p.y, p.m - 1, 20); else d = new Date(p.y, p.m, 5);
    var days = Math.round((d - new Date(t.y, t.m - 1, t.d)) / 864e5);
    return { label: d.getDate() + ' ' + MON3[d.getMonth()], days: days };
  }
  function daysLeft(cp) { var p = U.parseYm(cp.ym), t = U.today(), end = cp.h === 1 ? 15 : U.daysIn(p.y, p.m), n = 0; for (var d = t.d; d <= end; d++) if (U.dayType(p.y, p.m, d) !== 'SU') n++; return n; }
  function parseIso(s) { return { y: +s.slice(0, 4), m: +s.slice(5, 7), d: +s.slice(8, 10), ym: s.slice(0, 7) }; }
  function shortDate(s) { var p = parseIso(s); return U.DOW3[new Date(p.y, p.m - 1, p.d).getDay()] + ' ' + p.d + ' ' + MON3[p.m - 1]; }
  function niceDate(s) { var p = parseIso(s); return U.DOW3[new Date(p.y, p.m - 1, p.d).getDay()] + ', ' + p.d + ' ' + MON3[p.m - 1] + (p.y === U.today().y ? '' : ' ' + p.y); }
  Ga.trackFrom = function () { var tf = St.S.settings.trackFrom; if (/^\d{4}-\d{2}-\d{2}$/.test(tf || '')) return tf; var t = U.today(); return U.iso(t.y, t.m, 1); };
  Ga.missing = function () { return R.missingDays(Ga.trackFrom(), R.yesterdayIso()); };

  /* which panels are folded: { pay, trk, all } */
  function folds() { try { return JSON.parse(St.lsGet('gaji-fold') || '{}'); } catch (e) { return {}; } }
  Ga.foldPanel = function (k) { var o = folds(); o[k] = o[k] ? 0 : 1; St.lsSet('gaji-fold', JSON.stringify(o)); Ga.render(); };
  var svg = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var IK = { up: svg('<path d="m6 15 6-6 6 6"/>'), down: svg('<path d="m6 9 6 6 6-6"/>'), eye: svg('<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M14 4v16"/>'), paw: svg('<circle cx="7" cy="10" r="1.6"/><circle cx="12" cy="7" r="1.6"/><circle cx="17" cy="10" r="1.6"/><path d="M12 12c-2.6 0-4.6 2.6-4.6 4.6 0 3 3 1.800 4.600 1.800s4.600 1.200 4.600-1.800c0-2-2-4.600-4.600-4.600z"/>'),
    ball: svg('<circle cx="12" cy="12" r="8"/><path d="M5 9c5 0 10 4 11 10M8 5c4 1 9 5 12 10M4.500 14c3 0 5 2 6 5.500"/>'), fish: svg('<path d="M3 12c3-5 9-6 13-2l4-3v10l-4-3c-4 4-10 3-13-2z"/><path d="M7.500 11v.1"/>'), laser: svg('<circle cx="12" cy="12" r="2.500" fill="currentColor"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>'), minus: svg('<path d="M5 12h14"/>'), plus: svg('<path d="M5 12h14M12 5v14"/>'), fit: svg('<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>') };
  function foldBtn(k) { return '<button class="fold" data-fold="' + k + '" aria-label="Minimise this panel" title="Minimise">' + IK.up + '</button>'; }
  function seg(month) { return '<div class="seg" role="group" aria-label="Jar or chest"><button data-jar="half" aria-pressed="' + !month + '">Half</button><button data-jar="month" aria-pressed="' + month + '">Month</button></div>'; }
  function tools() { var b = function (a, l, i, c) { return '<button class="icon-btn"' + a + ' aria-label="' + l + '" title="' + l + '">' + IK[i] + '</button>'; }; return '<div class="tools' + (Ga.UI.tools ? ' on' : '') + '" role="group" aria-label="Toys and view">' + b(' data-toy="ball"', 'Throw a yarn ball', 'ball') + b(' data-toy="fish"', 'Feed the cats', 'fish') + b(' data-toy="laser" aria-pressed="' + !!(Ga.Pets && Ga.Pets.lit) + '"', 'Laser pointer', 'laser') + '<span></span>' + b(' data-zoom="-1"', 'Zoom out', 'minus') + b(' data-zoom="1"', 'Zoom in', 'plus') + b(' data-zoom="0"', 'Reset the view', 'fit') + '</div>'; }

  V.home = function (UI) {
    var t = U.today(), todayIso = U.iso(t.y, t.m, t.d);
    if (!UI.trackDate || UI.trackDate > todayIso) UI.trackDate = todayIso;
    var td = parseIso(UI.trackDate), cp = { ym: td.ym, h: td.d <= 15 ? 1 : 2 }, M = R.assumedMoney(cp.ym), miss = Ga.missing();
    var wide = G.innerWidth >= 640, month = UI.jar === 'month';
    var F = folds(), cyc = payCycle(), pf = F.pay, tf = F.trk, thin = wide && pf && tf, edge = function (e, off) { return off ? '' : ' data-edge="' + e + '"'; };
    return '<div class="room3' + (cyc.claim ? ' has-due' : '') + (F.all ? ' bare' : thin ? ' thin' : '') + '"><div id="jarHold" class="jar-hold"></div><div class="hud-btns">' + (F.all ? seg(month) : '') + '<button class="icon-btn paw" data-act="tools" aria-pressed="' + !!UI.tools + '" aria-label="Toys and view">' + IK.paw + '</button><button class="icon-btn" data-fold="all" aria-pressed="' + !!F.all + '" aria-label="' + (F.all ? 'Show' : 'Hide') + ' the panels" title="' + (F.all ? 'Show' : 'Hide') + ' the panels">' + IK.eye + (F.all && cyc.claim ? '<i class="dot"></i>' : '') + '</button>' + '</div>' + tools() + '<button class="btn sm skip" data-act="jarSkip">Skip</button>' +
      (F.all ? '' : '<div class="hud"><div class="hud-t"' + edge(wide ? 'right' : 'top', wide && pf && tf) + '>' + payCard(UI, pf) + '</div><div class="hud-b"' + edge(wide ? 'right' : 'bottom', wide && tf) + '>' + (tf ? foldedBar(UI, month) : month ? chestStrip(chestYm(UI)) : trackerCard(UI, todayIso, miss)) + '</div></div>') + '</div>';
  };

  function foldedBar(UI, month) { var p = parseIso(UI.trackDate), e = (St.S.months[p.ym] || {})[pad(p.d)], y = month ? chestYm(UI) : null; return '<section class="card barc"><button class="un" data-fold="trk" aria-label="Open this panel"><span>' + (month ? 'Months' : shortDate(UI.trackDate)) + '</span><b>' + (month ? MONTHS[U.parseYm(y).m - 1] : e ? 'RM' + fm(dayMoney(p.ym, p.d, e).total) : 'Not filled') + '</b>' + IK.down + '</button></section>'; }

  /* ---- what is in the jar ----
     One silver coin per paid normal day (worth half the basic ÷ working days in that half, so a full half adds up to exactly half the basic),
     one coin per 30 minutes of OT coloured by when he left (R.coinTier), one gold bar per day worked at 2×. */
  var tier = Ga.coinTier = R.coinTier;
  function rangeName(ym, h) { var p = U.parseYm(ym); return (h === 1 ? '1–15 ' : '16–' + U.daysIn(p.y, p.m) + ' ') + MON3[p.m - 1]; }
  /* a normal day in the jar: half the basic ÷ the working days of that half */
  function dayBase(ym, h) { var p = U.parseYm(ym), z = h === 1 ? 15 : U.daysIn(p.y, p.m), n = 0; for (var d = h === 1 ? 1 : 16; d <= z; d++) if (U.dayType(p.y, p.m, d) !== 'SU') n++; return R.rates(ym).basic / 2 / Math.max(1, n); }
  function dayMoney(ym, d, e) { var c = R.dayCalc(ym, d, e), r = R.rates(ym), b = c.t === 'SU' ? 0 : dayBase(ym, d <= 15 ? 1 : 2) - c.up * r.unpaid, o = c.ot * r.r15, x = c.ot2 * r.r20; return { base: b, ot: o, x2: x, otH: c.ot, x2H: c.ot2, total: b + o + x }; }
  function halfCoins(ym, h) {
    var p = U.parseYm(ym), n = U.daysIn(p.y, p.m), a = h === 1 ? 1 : 16, z = h === 1 ? 15 : n, t0 = R.todayIso(), m = St.S.months[ym] || {}, r = R.rates(ym), work = 0, days = 0, up = 0, ot = 0, x2 = 0, list = [], day = {}, d;
    for (d = a; d <= z; d++) if (U.dayType(p.y, p.m, d) !== 'SU') work++;
    for (d = a; d <= z; d++) {
      var iso = U.iso(p.y, p.m, d), e = m[pad(d)], c = R.dayCalc(ym, d, e), sun = c.t === 'SU'; if (iso > t0 || (!e && !(c.ph && !sun))) continue; day[iso] = dayMoney(ym, d, e).total;
      if (!sun) { days++; up += c.up; if (e && (e.k === 'UPL' || c.over)) { /* a day without pay leaves no coin */ } else list.push({ k: iso + 'n', t: c.up ? 'half' : 'silver' }); }
      ot += c.ot; x2 += c.ot2; for (var i = 0; i < Math.round(c.ot * 2); i++) list.push({ k: iso + 'o' + i, t: tier(c.ot, c.t) }); if (c.ot2) list.push({ k: iso + 'x', t: 'bar' });
    }
    var normal = r.basic / 2 * days / Math.max(1, work) - up * r.unpaid, extra = U.r2(ot * r.r15) + U.r2(x2 * r.r20);
    return { id: ym + '-' + h, top: rangeName(ym, h) + (h === 1 ? ' · 1st' : ' · 2nd'), normal: normal, ot: extra, total: normal + extra, h: ot + x2, otH: ot, otRm: U.r2(ot * r.r15), x2H: x2, x2Rm: U.r2(x2 * r.r20), up: up, list: list, day: day };
  }
  function monthCoins(ym, upTo) {
    var a = halfCoins(ym, 1), b = upTo === 1 ? null : halfCoins(ym, 2), p = U.parseYm(ym), add = function (k) { return (upTo === 0 ? 0 : a[k]) + (b ? b[k] : 0); }; if (upTo === 0) b = null;
    return { id: 'm' + ym, month: true, top: MONTHS[p.m - 1] + ' ' + p.y, normal: add('normal'), ot: add('ot'), total: add('total'), h: add('h'), otH: add('otH'), otRm: add('otRm'), x2H: add('x2H'), x2Rm: add('x2Rm'), up: add('up'), list: (upTo === 0 ? [] : a.list).concat(b ? b.list : []), day: Object.assign({}, a.day, b ? b.day : {}) };
  }
  function todayHalf() { var cp = U.currentPeriod(); return halfCoins(cp.ym, cp.h); }
  /* the payslip scene for one half, e.g. "2026-12-1" */
  function ceremonyFor(key) { var ym = key.slice(0, 7), h = +key.slice(8), half = halfCoins(ym, h); return { half: half, before: monthCoins(ym, h === 2 ? 1 : 0), month: monthCoins(ym, h), next: todayHalf(), after: chestData(chestYm(Ga.UI)) }; }

  /* ---- the chests: every month that has days or both payslips can be opened again ---- */
  function chestList() {
    var cur = U.currentPeriod().ym, o = {}; Object.keys(St.S.months).forEach(function (ym) { if (ym <= cur && Object.keys(St.S.months[ym]).length) o[ym] = 1; }); Object.keys(St.S.records).forEach(function (k) { var ym = k.slice(0, 7); if (ym <= cur && slipNet(ym + '-1') != null && slipNet(ym + '-2') != null) o[ym] = 1; }); o[cur] = 1; return Object.keys(o).sort();
  }
  /* the picked month holds until another day is chosen or saved in the tracker */
  function dayMark(UI) { return UI.trackDate + JSON.stringify((St.S.months[UI.trackDate.slice(0, 7)] || {})[UI.trackDate.slice(8)] || 0); }
  function chestYm(UI) { if (UI.jarYm && UI.jarMark === dayMark(UI)) return UI.jarYm; UI.jarYm = null; return UI.trackDate.slice(0, 7); }
  function chestData(ym) {
    if (Object.keys(St.S.months[ym] || {}).length) return monthCoins(ym); var p = U.parseYm(ym), t = (slipNet(ym + '-1') || 0) + (slipNet(ym + '-2') || 0);
    return { id: 'm' + ym, month: true, closed: true, top: MONTHS[p.m - 1] + ' ' + p.y, normal: 0, ot: 0, h: 0, total: t, list: [] };
  }
  Ga.chestPick = function (ym) { var UI = Ga.UI; UI.jar = 'month'; UI.jarYm = ym; UI.jarMark = dayMark(UI); Ga.render(); };
  Ga.chestStep = function (d) { var l = chestList(), i = l.indexOf(chestYm(Ga.UI)) + d; if (l[i]) Ga.chestPick(l[i]); };
  function chestStrip(ym) {
    var l = chestList(), i = l.indexOf(ym), none = !Object.keys(St.S.months[ym] || {}).length; return '<section class="card strip">' + foldBtn('trk') + '<button class="icon-btn" data-cstep="-1" aria-label="Older month"' + (i > 0 ? '' : ' disabled') + '>' + IC().left + '</button><div class="chests" id="chests" role="group" aria-label="Months">' + l.map(function (k) { var p = U.parseYm(k), d = chestData(k); return '<button data-chest="' + k + '" aria-pressed="' + (k === ym) + '"><i class="mc' + (d.closed ? ' shut' : '') + '"></i><span><b>' + MON3[p.m - 1] + (p.y !== U.today().y ? ' ' + String(p.y).slice(2) : '') + '</b><small>RM' + Math.round(d.total).toLocaleString('en-US') + '</small></span></button>'; }).join('') + '</div><button class="icon-btn" data-cstep="1" aria-label="Newer month"' + (i < l.length - 1 ? '' : ' disabled') + '>' + IC().right + '</button>' + (none ? '<p class="small muted">Only the payslips are saved for this month, so the chest stays shut.</p>' : '') + '</section>';
  }
  /* the half or month the jar is showing */
  function shown(UI) { var td = parseIso(UI.trackDate), cp = { ym: td.ym, h: td.d <= 15 ? 1 : 2 }, cym = chestYm(UI); if (UI.jar === 'month' && cym !== cp.ym) { var p = U.parseYm(cym); cp = { ym: cym, h: 2 }; td = { y: p.y, m: p.m, d: 16, ym: cym }; } return { cp: cp, td: td, M: R.assumedMoney(cp.ym) }; }
  /* earnings of a half before deductions: from the payslip when it says so */
  Ga.slipGross = slipGross; function slipGross(key) { var r = St.S.records[key], q = r && r.payslip, ym = key.slice(0, 7); if (!q || q.net == null) return null; if (q.total_earnings != null) return q.total_earnings; if (key.slice(8) === '1') return q.net; return q.total_deductions != null ? q.net + q.total_deductions : Object.keys(St.S.months[ym] || {}).length ? U.r2(q.net + R.monthMoney(ym).ded) : null; }
  function payCard(UI, folded) {
    var S = St.S, c = payCycle(), wait = St.lsGet(QWAIT); if (c.claim) { if (wait !== c.due.key) St.lsSet(QWAIT, c.due.key); } else if (wait) { if (slipNet(wait) != null) { won = { key: wait }; UI.jar = 'half'; } St.lsDel(QWAIT); }
    var month = UI.jar === 'month', q = shown(UI), cp = q.cp, td = q.td, M = q.M, rec = S.records[cp.ym + '-' + cp.h], paid = rec && rec.payslip && rec.payslip.net, pay = nextPayday(cp), s1 = slipNet(cp.ym + '-1'), s2 = slipNet(cp.ym + '-2'), both = s1 != null && s2 != null, h = '';
    if (c.claim) h += '<div class="jar-due"><p><b>Payday: ' + rangeName(c.due.ym, c.due.h) + '</b></p><button class="btn primary sm" data-go="imp">Import</button><button class="btn sm" data-act="dueNet" data-key="' + c.due.key + '">Type it</button><button class="link" data-act="questSkip" data-key="' + c.due.key + '" aria-label="Later">Later</button></div>';
    /* deductions belong to the month: the half shows what was earned */
    var g = month ? null : slipGross(cp.ym + '-' + cp.h), val = month ? (both ? s1 + s2 : M.net) : g != null ? g : cp.h === 1 ? M.earn1 : M.earn2, cur = cp.ym + '-' + cp.h, sg2 = slipGross(cp.ym + '-2'), ded = both && sg2 != null ? sg2 - s2 : M.ded;
    if (folded) return h + '<section class="card barc"><button class="un" data-fold="pay" aria-label="Open the pay panel"><span>' + (month ? MONTHS[td.m - 1] : rangeName(cp.ym, cp.h)) + '</span><b>RM' + fm(val) + '</b>' + IK.down + '</button>' + seg(month) + '</section>';
    return h + '<section class="card payc"><button class="sum" data-act="' + (month ? 'chestNote' : 'sums') + '"><span>' + (month ? MONTHS[td.m - 1] + (td.y !== U.today().y ? ' ' + td.y : '') + (both ? ', both payslips paid' : ', both payslips') : paid != null ? 'Paid on ' + pay.label : 'Payslip ' + pay.label + (pay.days > 0 ? ', in ' + pay.days + ' day' + (pay.days === 1 ? '' : 's') : '')) + '</span><b>RM' + fm(val) + '</b><u>' + (month ? '− RM' + fm(ded) + ' deductions' : 'How it adds up') + '</u></button>' + seg(month) + foldBtn('pay') + '</section>';
  }
  /* "How it adds up": slides in at the side on a wide screen, from the bottom on a phone */
  Ga.sums = function () {
    var q = shown(Ga.UI), cp = q.cp, td = q.td, M = q.M, S = St.S, H = M.H, hh = H[cp.h], rec = S.records[cp.ym + '-' + cp.h], as = S.settings.assume || R.DEFAULT_ASSUME, upRm = cp.h === 1 ? M.u1 : M.u2, al = R.alLeft(td.y), mon = MONTHS[td.m - 1];
    var kv = function (a, b, cls) { return '<dt' + (cls ? ' class="' + cls + '"' : '') + '>' + a + '</dt><dd' + (cls ? ' class="' + cls + '"' : '') + '>' + b + '</dd>'; }, opt = function (l, v) { return l.map(function (x) { return '<option value="' + x + '"' + (x === v ? ' selected' : '') + '>' + x + '</option>'; }).join(''); }, key = function (t, a, b) { return '<div><i class="cn ' + t + '"></i><b>' + a + '</b><span>' + b + '</span></div>'; };
    if (Ga.UI.jar === 'month') { Ga.monthNote(cp.ym); return; }
    Ga.sheet('<div class="sheet-h"><h2 id="sumT">How it adds up</h2><button class="icon-btn" data-close="1" aria-label="Close">' + IC().x + '</button></div><dl class="kv">' +
      kv('Basic · ' + U.halfLabel(cp.h), fm(M.r.basic / 2)) + kv('OT 1.5× · ' + fh(hh.ot) + ' h', '+' + fm(cp.h === 1 ? M.o1 : M.o2)) +
      (hh.ot2 ? kv('OT 2× · ' + fh(hh.ot2) + ' h', '+' + fm(cp.h === 1 ? M.x1 : M.x2)) : '') + (hh.up ? kv('Unpaid · ' + hh.up + ' d', '−' + fm(upRm)) : '') +
      '<div class="sep"></div>' + kv(rangeName(cp.ym, cp.h), fm(cp.h === 1 ? M.earn1 : M.earn2), 'big') + (cp.h === 2 ? kv('Deductions', 'shown in Month') : '') +
      (slipGross(cp.ym + '-' + cp.h) != null ? kv('On the payslip', fm(slipGross(cp.ym + '-' + cp.h))) : '') +
      '<div class="sep"></div>' + kv('Work days left this half', daysLeft(U.currentPeriod())) + kv('Annual leave left ' + td.y, al === null ? '—' : al) + '</dl>' +
      '<h3 style="margin:18px 0 8px">Coins</h3><div class="coinkey">' + key('silver', 'Normal day', 'one coin a day') + key('bronze', 'Out 18:00', 'Saturday to 13:30') + key('gold', 'Out 18:30 or later', 'Saturday afternoon') + key('ruby', 'Saturday full day', 'out 17:00 or later') + key('bar', 'Worked at 2×', 'Sunday or holiday') + '</div><p class="tiny muted" style="margin-top:8px">One OT coin every 30 minutes.</p>' +
      '<div class="assume">Days ahead counted as weekday out <select id="asWk" aria-label="Assumed weekday clock-out">' + opt(['17:30', '18:00', '18:30', '19:00', '19:30', '20:00'], as.wk) + '</select>, Saturday out <select id="asSa" aria-label="Assumed Saturday clock-out">' + opt(['11:30', '12:30', '13:00', '15:00', '16:30', '17:00'], as.sa) + '</select></div>', 'sumT');
    document.querySelector('#layer .scrim').classList.add('side');
  };

  /* the note on the chest: everything about one month, deductions included */
  Ga.monthNote = function (ym) {
    ym = ym || chestYm(Ga.UI); var S = St.S, p = U.parseYm(ym), D = chestData(ym), cur = ym === U.currentPeriod().ym, has = Object.keys(S.months[ym] || {}).length > 0, M = cur ? R.assumedMoney(ym) : R.monthMoney(ym), HH = M.H || R.halves(ym), s1 = slipNet(ym + '-1'), s2 = slipNet(ym + '-2'), l = chestList(), i = l.indexOf(ym), m = S.months[ym] || {}, n = { W: 0, X: 0 }, t0 = R.todayIso(), k;
    for (k in m) { var c = R.dayCalc(ym, +k, m[k]); if (ym + '-' + k > t0) continue; if (c.ot2) n.X++; else if (m[k].k === 'W') n.W++; else if (m[k].k !== 'OFF') n[m[k].k] = (n[m[k].k] || 0) + 1; }
    var kv = function (a, b, cls) { return '<dt' + (cls ? ' class="' + cls + '"' : '') + '>' + a + '</dt><dd' + (cls ? ' class="' + cls + '"' : '') + '>' + b + '</dd>'; }, big = function (v, t) { return '<div><b>' + v + '</b><span>' + t + '</span></div>'; }, leave = Object.keys(n).filter(function (q) { return q !== 'W' && q !== 'X'; }).map(function (q) { return n[q] + ' ' + (q === 'UPH' ? 'UPL half' : q); }).join(', ');
    var h = '<div class="sheet-h"><h2 id="mnT">' + MONTHS[p.m - 1] + ' ' + p.y + '</h2><button class="icon-btn" data-note="' + (l[i - 1] || '') + '" aria-label="Older month"' + (i > 0 ? '' : ' disabled') + '>' + IC().left + '</button><button class="icon-btn" data-note="' + (l[i + 1] || '') + '" aria-label="Newer month"' + (i < l.length - 1 ? '' : ' disabled') + '>' + IC().right + '</button><button class="icon-btn" data-close="1" aria-label="Close">' + IC().x + '</button></div>';
    if (has) {
      h += '<div class="mn3">' + big(n.W + n.X, 'days worked') + big(U.fh1(D.otH || 0) + ' h', 'OT 1.5×') + big(U.fh1(D.x2H || 0) + ' h', 'OT 2×') + '</div>' + (leave ? '<p class="small muted" style="margin:-4px 0 12px">Leave: ' + leave + '</p>' : '');
      if (cur) h += '<h3>In the chest so far</h3><dl class="kv">' + kv('Base', fm(D.normal)) + kv('<i class="cn gold"></i> OT 1.5× · ' + fh(D.otH) + ' h', '+' + fm(D.otRm)) + (D.x2H ? kv('<i class="cn bar"></i> OT 2× · ' + fh(D.x2H) + ' h', '+' + fm(D.x2Rm)) : '') + kv('So far', 'RM' + fm(D.total), 'big') + '</dl><h3>The whole month</h3><p class="small muted" style="margin:-4px 0 6px">Days ahead counted with your usual hours.</p>';
      h += '<dl class="kv">' + kv('Basic', fm(M.r.basic)) + kv('OT 1.5× · ' + fh(M.ot) + ' h', '+' + fm(M.o1 + M.o2)) + (M.ot2 ? kv('OT 2× · ' + fh(M.ot2) + ' h', '+' + fm(M.x1 + M.x2)) : '') + (M.up ? kv('Unpaid · ' + M.up + ' d', '−' + fm(M.u1 + M.u2)) : '') + kv('Earned', fm(M.gross)) + '<div class="sep"></div>' + kv('EPF', '−' + fm(M.epf)) + kv('SOCSO', '−' + fm(M.socso)) + kv('EIS', '−' + fm(M.eis)) + (M.skbbk ? kv('SKBBK', '−' + fm(M.skbbk)) : '') + kv('Deductions', '−' + fm(M.ded)) + '<div class="sep"></div>' + kv('Take home', 'RM' + fm(M.net), 'big') + kv('1st half', fm(M.half1)) + kv('2nd half, after deductions', fm(M.half2)) + '</dl>';
    } else { var o = [1, 2].reduce(function (t, q) { var r = S.records[ym + '-' + q]; return r && r.payslip && r.payslip.ot15_hours != null ? (t || 0) + r.payslip.ot15_hours : t; }, null); h += '<p class="small muted">The days of this month are not saved, only its payslips.</p>' + (o != null ? '<dl class="kv">' + kv('OT hours on the payslips', fh(o) + ' h') + '</dl>' : ''); }
    if (s1 != null || s2 != null) h += '<h3>Payslips paid</h3><dl class="kv">' + (s1 != null ? kv('1st half', fm(s1)) : '') + (s2 != null ? kv('2nd half', fm(s2)) : '') + (s1 != null && s2 != null ? kv('Paid', 'RM' + fm(s1 + s2), 'big') : '') + '</dl>';
    Ga.sheet('<div class="mnote">' + h + '</div>', 'mnT'); document.querySelector('#layer .scrim').classList.add('side'); document.querySelectorAll('#layer [data-note]').forEach(function (b) { b.onclick = function () { if (b.dataset.note) { Ga.chestPick(b.dataset.note); Ga.monthNote(b.dataset.note); } }; });
  };

  /* Daily tracker: one tap on a clock-out saves the day. Anything else (leave, unpaid, exact time, unlock) is behind Other. */
  function trackerCard(UI, todayIso, miss) {
    var S = St.S, iso = UI.trackDate, p = parseIso(iso), e = (S.months[p.ym] || {})[pad(p.d)], c = R.dayCalc(p.ym, p.d, e), ty = c.t, isToday = iso === todayIso, isReal = !!(e && e.real), isMiss = miss.indexOf(iso) >= 0;
    var rest = ty === 'SU' || !!c.ph, often = rest ? [] : ty === 'SA' ? ['11:30', '13:00', '17:00'] : ['17:30', '18:00', '18:30'], dm = e ? dayMoney(p.ym, p.d, e) : null;
    var cur = e && e.k === 'W' && U.tmin(e.out) != null ? U.mtime(U.tmin(e.out) - U.tmin(e.out) % 30) : null, status, tone = '';
    if (!e) { status = rest ? (c.ph ? esc(c.ph) : 'Sunday') + ' · rest day' : 'What time did you leave?'; tone = isMiss ? ' bad' : ''; }
    else if (e.k === 'W' || e.k === 'X2') { status = (e.out ? 'Out ' + esc(e.out) : 'Worked') + (c.ot2 ? ' · ' + c.ot2 + ' h at 2×' : c.ot ? ' · OT ' + fh1(c.ot) + ' h' : c.half ? ' · half day' : c.early ? ' · left early' : ' · on time'); tone = ' good'; }
    else { status = c.over ? 'Annual leave · no balance, unpaid' : (U.LEAVES[e.k] || e.k); tone = c.up ? ' bad' : ' blue'; }
    var h = '<section class="card trk"><div class="trk-head"><button class="icon-btn" data-trk="-1" aria-label="Previous day">' + IC().left + '</button>' +
      '<button class="trk-date" data-act="trkPick" aria-label="Pick a date"><span class="eyebrow">' + (isToday ? 'Today' : 'Daily tracker') + '</span><b>' + niceDate(iso) + '</b></button>' +
      '<input type="date" id="trkDate" class="trk-pick" value="' + iso + '" max="' + todayIso + '" tabindex="-1" aria-hidden="true">' +
      '<button class="icon-btn" data-trk="1" aria-label="Next day"' + (isToday ? ' disabled' : '') + '>' + IC().right + '</button>' + foldBtn('trk') + '</div>';
    h += '<div class="trk-status"><span class="st' + tone + '">' + status + (isReal ? ' · time card' : '') + '</span>' + (e ? '<b>RM' + fm(dm.total) + '</b>' : '') + '</div>' + (e && (dm.otH || dm.x2H) ? '<p class="trk-sum">Base ' + fm(dm.base) + (dm.otH ? ' + OT ' + fh1(dm.otH) + ' h ' + fm(dm.ot) : '') + (dm.x2H ? ' + 2× ' + fh1(dm.x2H) + ' h ' + fm(dm.x2) : '') + '</p>' : '');
    /* the hours he usually leaves are big, leave is one tap below them; every other time and the rest is under Other */
    var chip = function (x) { var o = R.dayCalc(p.ym, p.d, { k: 'W', out: x }); return '<button data-trkq="t:' + x + '" aria-pressed="' + (cur === x) + '"' + (isReal ? ' disabled' : '') + '><b>' + x + '</b><small>' + (o.ot ? '<i class="cn ' + tier(o.ot, ty) + '"></i>+' + Math.round(o.otAmt) : '<i class="cn silver"></i>no OT') + '</small></button>'; }, odd = cur && often.indexOf(cur) < 0 && !rest, oth = '<button class="other" data-act="trkOther" aria-pressed="' + (!!odd || !!e && ['CL', 'OFF'].indexOf(e.k) >= 0) + '"><b>' + (isReal ? 'View' : odd ? cur : 'Other') + '</b><small>' + (isReal ? 'locked' : 'more') + '</small></button>', left = R.alLeft(p.y);
    var lv = function (k, t, s) { return '<button data-trkq="' + k + '" aria-pressed="' + (!!e && e.k === k) + '"' + (isReal ? ' disabled' : '') + '><b>' + t + '</b><small>' + s + '</small></button>'; }, cost = function (k) { return '−' + Math.round(R.dayCalc(p.ym, p.d, { k: k }).upAmt); };
    h += rest ? '<div class="chips"><button data-trkq="X2" aria-pressed="' + (!!e && (e.k === 'X2' || e.k === 'W')) + '"' + (isReal ? ' disabled' : '') + '><b>I worked</b><small><i class="cn bar"></i>+' + Math.round(8 * R.rates(p.ym).r20) + '</small></button>' + oth + '</div>' : '<div class="chips big">' + often.map(chip).join('') + '</div><div class="chips more">' + lv('AL', 'AL', left == null ? 'paid' : left > 0 ? left + ' left' : '0 left') + lv('UPH', 'UPL half', cost('UPH')) + lv('UPL', 'UPL full', cost('UPL')) + lv('MC', 'MC', 'paid') + oth + '</div>';
    if (isReal || !isToday) h += '<p class="tiny muted trk-hint">' + (isReal ? 'From the time card and locked. View lets you unlock it.' : '') + (isToday ? '' : ' <button class="link" data-trk="today">Back to today</button>') + '</p>';
    if (miss.length) h += '<div class="trk-miss"><b>' + miss.length + ' not filled</b><div class="quick">' + miss.slice(0, 12).map(function (s) { return '<button data-jump="' + s + '" aria-pressed="' + (s === iso) + '">' + shortDate(s) + '</button>'; }).join('') + '</div></div>';
    return h + '</section>';
  }

  /* Payday cycle. The 20th pays that month's 1st half; the 5th pays the previous month's 2nd half.
     A payday that has arrived stays open until its payslip is saved (import or by hand); saving it starts the cat scene. */
  var QWAIT = 'gaji-quest-wait', QSKIP = 'gaji-quest-skip', won = null;
  function payDays() {
    var t = U.today(), out = [];
    for (var k = -2; k <= 2; k++) [5, 20].forEach(function (dd) {
      var d = new Date(t.y, t.m - 1 + k, dd), ym = U.ymOf(d.getFullYear(), d.getMonth() + 1), h = 1;
      if (dd === 5) { ym = U.addYm(ym, -1); h = 2; }
      out.push({ date: d, ym: ym, h: h, key: ym + '-' + h });
    });
    return out;
  }
  Ga.slipNet = slipNet; function slipNet(key) { var r = St.S.records[key]; return r && r.payslip && r.payslip.net != null ? r.payslip.net : null; }
  function halfName(ym, h) { return MON3[U.parseYm(ym).m - 1] + ' ' + (h === 1 ? '1st' : '2nd'); }
  function payCycle() {
    var t = U.today(), now = new Date(t.y, t.m - 1, t.d), list = payDays();
    var past = list.filter(function (p) { return p.date <= now; }), due = past[past.length - 1], before = past[past.length - 2];
    var claim = slipNet(due.key) == null && St.lsGet(QSKIP) !== due.key, q = claim ? due : list.filter(function (p) { return p.date > now; })[0], prev = claim ? before : due;
    var total = Math.round((q.date - prev.date) / 864e5), done = claim ? total : Math.round((now - prev.date) / 864e5), M = R.assumedMoney(q.ym);
    return { q: q, due: due, claim: claim, total: total, done: done, left: total - done, loot: q.h === 1 ? M.half1 : M.half2 };
  }
  /* The half whose payday has arrived and whose payslip is still missing, e.g. "2026-11-1"; null when nothing is waiting. */
  Ga.questDue = function () { if (!St.isSetUp()) return null; var c = payCycle(); return c.claim ? c.due.key : null; };
  V.wireHome = function (root) {
    var hold = root.querySelector('#jarHold'), UI = Ga.UI, td = parseIso(UI.trackDate);
    if (hold && Ga.Jar && Ga.Jar.mount(hold)) {
      if (Ga.Jar.playing()) hold.parentNode.classList.add('movie');
      if (won) { var w = won; won = null; Ga.Jar.ceremony(ceremonyFor(w.key), function () { Ga.Jar.react('bigot'); if (Ga.Wall) { Ga.Wall.show(); } }); }   // the money first, then the postman tears the sheet off
      else { var hd = halfCoins(td.ym, td.d <= 15 ? 1 : 2), cd = chestData(chestYm(UI)); if (UI.jar === 'month') Ga.Jar.show(cd, hd); else Ga.Jar.show(hd, cd); }
      Ga.Jar.refit(); Ga.Jar.onPlace = function (m) { UI.jar = m; Ga.render(); }; if (Ga.Pets) Ga.Pets.onLaser = function (on) { var b = document.querySelector('[data-toy="laser"]'); if (b) b.setAttribute('aria-pressed', on); };
      if (Ga.Wall) Ga.Wall.show();
    }
    var hb = root.querySelector('.hud-btns'), ht = root.querySelector('.hud-t'); var rm3 = root.querySelector('.room3'); rm3.style.setProperty('--ht', ht ? ht.offsetTop + ht.offsetHeight + 'px' : '0px');
    var cs = root.querySelector('#chests'); if (cs) { var sel = cs.querySelector('[aria-pressed="true"]'); if (sel) cs.scrollLeft = sel.offsetLeft - (cs.clientWidth - sel.offsetWidth) / 2; }
    var mq = root.querySelector('.trk-miss .quick [aria-pressed="true"]'); if (mq) mq.parentNode.scrollLeft = mq.offsetLeft - 60;
  };
})(window);
