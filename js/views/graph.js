/* Graph tab: pay as coin towers (graph3d.js draws them), four numbers, and the payslip list.
   A tower is built from the real days: one silver coin per normal day, gold bars for days at 2×, small OT coins (one per 30 min) in the colour of the hour he left.
   Solid = a payslip is saved. Glass = estimate, no payslip yet. Half = before deductions, Month = take home: deductions belong to the month only. */
(function (G) {
  'use strict';
  var Ga = G.Gaji, U = Ga.U, R = Ga.R, St = Ga.St, V = Ga.V = Ga.V || {}, fm = U.fm, fh = U.fh, fh1 = U.fh1, esc = U.esc, MON3 = U.MON3, MONTHS = U.MONTHS;
  function n0(v) { return Math.round(v).toLocaleString('en-US'); }
  function sign(v) { return (v >= 0 ? '▲ +' : '▼ −') + fm(Math.abs(v)); }
  /* every bar there is, oldest first: { key, act, est, name, ym, h } */
  /* the coins of one half (h = 1 or 2) or of the month (h = 0), counted from the days */
  function coins(ym, h) {
    var p = U.parseYm(ym), cur = ym === U.currentPeriod().ym, days = cur ? R.assumedDays(ym) : St.S.months[ym] || {}, r = R.rates(ym), M = cur ? R.assumedMoney(ym) : R.monthMoney(ym), c = { silver: 0, half: 0, bronze: 0, gold: 0, ruby: 0, bar: 0 }, hr = { bronze: 0, gold: 0, ruby: 0 }, up = 0, miss = 0, t0 = R.todayIso(), n = U.daysIn(p.y, p.m);
    for (var d = h === 2 ? 16 : 1; d <= (h === 1 ? 15 : n); d++) { var e = days[U.pad(d)], q = R.dayCalc(ym, d, e), sun = q.t === 'SU'; if (!e && !q.ph && !sun && ym + '-' + U.pad(d) <= t0) miss++; up += q.up; if (!sun && !(e && (e.k === 'UPL' || q.over))) c[q.up ? 'half' : 'silver']++; if (q.ot) { var t = R.coinTier(q.ot, q.t); c[t] += Math.round(q.ot * 2); hr[t] += q.ot; } if (q.ot2) c.bar++; }
    var ot = hr.bronze + hr.gold + hr.ruby, x2 = c.bar * 8; return { n: c, miss: miss, hr: hr, up: up, ot: ot, x2: x2, r15: r.r15, basic: r.basic / (h ? 2 : 1), upRm: U.r2(up * r.unpaid), otRm: U.r2(ot * r.r15), x2Rm: U.r2(x2 * r.r20), ded: h ? 0 : M.ded, M: M, cur: cur };
  }
  /* the lines of a breakdown: [coin icon, text, RM] */
  function rows(p) {
    var l = [], c = p.c; if (!c) { l.push(['silver', 'Days not saved', p.v]); if (p.oth != null) l.push(['', 'OT on the payslip', null, fh(p.oth) + ' h']); return l; }
    var nd = c.n.silver + c.n.half; l.push(['silver', 'Base · ' + nd + ' day' + (nd === 1 ? '' : 's') + (c.miss ? ', ' + c.miss + ' not filled' : ''), c.basic]); [['bronze', 'OT'], ['gold', 'OT, left later'], ['ruby', 'OT, Saturday full']].forEach(function (t) { if (c.hr[t[0]]) l.push([t[0], t[1] + ' · ' + fh1(c.hr[t[0]]) + ' h', U.r2(c.hr[t[0]] * c.r15)]); });
    if (c.n.bar) l.push(['bar', '2× · ' + c.n.bar + ' day' + (c.n.bar === 1 ? '' : 's') + ', ' + c.x2 + ' h', c.x2Rm]); if (c.upRm) l.push(['', 'Unpaid · ' + c.up + ' d', -c.upRm]); if (c.ded) l.push(['', 'Deductions', -(p.act != null && p.ded != null ? p.ded : c.ded)]); return l;
  }
  Ga.towerRows = rows;
  function bars(byMonth) {
    var cp = U.currentPeriod(), yms = {}, out = []; Object.keys(St.S.months).forEach(function (m) { if (m <= cp.ym && Object.keys(St.S.months[m]).length) yms[m] = 1; }); Object.keys(St.S.records).forEach(function (k) { if (Ga.slipNet(k) != null) yms[k.slice(0, 7)] = 1; }); yms[cp.ym] = 1;
    Object.keys(yms).sort().forEach(function (ym) {
      var a1 = Ga.slipNet(ym + '-1'), a2 = Ga.slipNet(ym + '-2'), g2 = Ga.slipGross(ym + '-2'), any = Object.keys(St.S.months[ym] || {}).length > 0, has = any || ym === cp.ym, hrs = function (l) { return l.reduce(function (t, h) { var r = St.S.records[ym + '-' + h], v = r && r.payslip && r.payslip.ot15_hours; return v == null ? t : (t || 0) + v; }, null); }, M = ym === cp.ym ? R.assumedMoney(ym) : R.monthMoney(ym), q = U.parseYm(ym);
      if (byMonth) { var both = a1 != null && a2 != null; if (has || both) out.push({ key: ym, act: both ? a1 + a2 : null, est: has ? M.net : null, name: MONTHS[q.m - 1] + ' ' + q.y, ym: ym, c: has ? coins(ym, 0) : null, oth: hrs([1, 2]), ded: both && g2 != null ? U.r2(g2 - a2) : null }); }
      else [1, 2].forEach(function (h) { if (ym === cp.ym && h > cp.h) return; var act = h === 1 ? a1 : g2 != null ? g2 : a2; if (has || act != null) out.push({ key: ym + '-' + h, act: act, est: has ? (h === 1 ? M.earn1 : M.earn2) : null, name: U.periodName(ym, h), ym: ym, h: h, c: has ? coins(ym, h) : null, oth: hrs([h]), net: h === 2 && g2 == null && a2 != null }); });
    });
    /* a half is compared with the same half of the month before. An old 2nd half that only has its take-home is left out: it cannot be compared */
    var prev = {}; out.forEach(function (p) { p.v = p.act != null ? p.act : p.est; var q = prev[p.h || 0]; if (p.act != null && !p.net) { if (q) { p.delta = p.act - q.act; p.prev = q.name; } prev[p.h || 0] = p; } }); return out;
  }
  function pick(UI) {
    var byMonth = UI.chartScope === 'month', all = bars(byMonth), yms = [], N = G.innerWidth < 600 ? (byMonth ? 6 : 3) : G.innerWidth < 1200 ? (byMonth ? 8 : 5) : (byMonth ? 10 : 6); all.forEach(function (p) { if (yms.indexOf(p.ym) < 0) yms.push(p.ym); });
    var end = yms.indexOf(UI.grEnd); if (end < 0) end = yms.length - 1; end = Math.max(Math.min(N, yms.length) - 1, end); var on = yms.slice(Math.max(0, end - N + 1), end + 1);
    return { byMonth: byMonth, all: all, groups: on.map(function (ym) { var q = U.parseYm(ym); return { ym: ym, label: MON3[q.m - 1] + (q.y !== U.today().y ? ' ' + String(q.y).slice(2) : ''), bars: all.filter(function (p) { return p.ym === ym; }) }; }), older: end - N >= 0 ? yms[end - 1] : null, newer: end < yms.length - 1 ? yms[end + 1] : null };
  }
  V.graph = function (UI) {
    var g = pick(UI), real = g.all.filter(function (p) { return p.act != null && !p.net; }), old = [].concat.apply([], g.groups.map(function (q) { return q.bars; })).filter(function (p) { return !p.c; }), y = String(U.today().y), last = real[real.length - 1], top = real.slice().sort(function (a, b) { return b.act - a.act; })[0], sum = 0, unit = g.byMonth ? 'month' : 'half'; Object.keys(St.S.records).forEach(function (k) { if (k.slice(0, 4) === y) sum += Ga.slipNet(k) || 0; });
    var tile = function (a, b, c, cls) { return '<div class="card gt"><span>' + a + '</span><b' + (cls ? ' class="' + cls + '"' : '') + '>' + b + '</b><small>' + c + '</small></div>'; };
    return '<div class="graph"><section class="gr-room" aria-label="Net pay per ' + unit + '"><div id="grHold"></div><div class="gr-top"><div class="gr-ctl"><button class="icon-btn" data-grend="' + (g.older || '') + '" aria-label="Older"' + (g.older ? '' : ' disabled') + '>' + Ga.IC.left + '</button><div class="seg" role="group" aria-label="Towers"><button data-chart-scope="half" aria-pressed="' + !g.byMonth + '">Half</button><button data-chart-scope="month" aria-pressed="' + g.byMonth + '">Month</button></div><button class="icon-btn" data-grend="' + (g.newer || '') + '" aria-label="Newer"' + (g.newer ? '' : ' disabled') + '>' + Ga.IC.right + '</button></div></div>' +
      '</section><div class="gr-foot"><div class="gr-key"><span><i class="cn silver"></i>Normal day</span><span><i class="cn bronze"></i><i class="cn gold"></i><i class="cn ruby"></i>OT</span><span><i class="cn bar"></i>2×</span><span><i class="cn est"></i>Estimate</span><span><i class="lt"></i>Payslips</span></div><p class="gr-note">' + (g.byMonth ? 'Month: take home, after deductions.' : 'Half: before deductions. They are in Month.') + (old.length ? ' Plain silver towers: only the payslip is saved for those, not the days' + (old.some(function (p) { return p.net; }) ? ', and their 2nd half is the amount after deductions' : '') + '.' : '') + '</p></div>' +
      (real.length ? '<div class="gts">' + tile('Highest ' + unit, 'RM' + fm(top.act), esc(top.name)) + tile('Average ' + unit, 'RM' + fm(real.reduce(function (s, p) { return s + p.act; }, 0) / real.length), real.length + (g.byMonth ? ' month' : ' payslip') + (real.length === 1 ? '' : 's')) + (last.delta != null ? tile('Latest change', sign(last.delta), esc((MON3[+last.key.slice(5, 7) - 1] + (last.h ? (last.h === 1 ? ' 1st' : ' 2nd') : '')) + ' against ' + last.prev), last.delta >= 0 ? 'good' : 'bad') : '') + tile('Total ' + y, 'RM' + fm(sum), 'take home, all payslips') + '</div>' : '<div class="card"><div class="empty">No payslips yet. Import one, or add it by hand below.</div></div>') + slips() + '</div>';
  };
  function slips() {
    var S = St.S, keys = Object.keys(S.records).sort().reverse(), h = '<section class="card"><div class="card-h"><h2>Payslips</h2><button class="btn sm" data-act="addSlip">+ Add by hand</button></div>'; if (!keys.length) return h + '<div class="empty">None yet. Import a time card with its payslip, or add one by hand.</div></section>';
    return h + '<div class="slips">' + keys.map(function (k) {
      var r = S.records[k], p = k.split('-'), ym = p[0] + '-' + p[1], net = r.payslip && r.payslip.net, hasDays = !!(S.months[ym] && Object.keys(S.months[ym]).length), diff = net != null && hasDays ? net - R.recEstimate(k) : null;
      return '<button class="slip" data-slip="' + k + '"><div class="slip-ic">' + MON3[+p[1] - 1] + '</div><div class="slip-t"><b>' + U.periodName(ym, +p[2]) + '</b><span>' + (r.payslip && r.payslip.ot15_hours != null ? 'OT ' + fh(r.payslip.ot15_hours) + ' h' : r.source === 'history' ? 'Earlier payslip' : 'No OT line') + '</span></div><div class="slip-v"><b>' + (net != null ? 'RM' + fm(net) : '—') + '</b>' + (diff != null ? '<span class="chip ' + (Math.abs(diff) < 1 ? 'good' : 'bad') + '">' + (Math.abs(diff) < 1 ? 'Matches' : (diff > 0 ? '+' : '−') + fm(Math.abs(diff))) + '</span>' : '') + '</div></button>';
    }).join('') + '</div></section>';
  }
  V.wireGraph = function (root) { var h = root.querySelector('#grHold'); if (h && Ga.Towers) Ga.Towers.show(h, pick(Ga.UI)); };
  Ga.graphN0 = n0; Ga.graphSign = sign;
  /* what one tower is made of */
  Ga.towerInfo = function (key) {
    var p = bars(key.length === 7).filter(function (q) { return q.key === key; })[0]; if (!p) return; var has = p.est != null, kv = function (a, b, c) { return '<dt' + (c ? ' class="' + c + '"' : '') + '>' + a + '</dt><dd' + (c ? ' class="' + c + '"' : '') + '>' + b + '</dd>'; }, h = '<div class="sheet-h"><h2 id="twT">' + esc(p.name) + '</h2><button class="icon-btn" data-close="1" aria-label="Close">' + Ga.IC.x + '</button></div><dl class="kv">';
    h += p.act != null ? kv('Payslip', 'RM' + fm(p.act), 'big') : kv('Estimate, no payslip yet', 'RM' + fm(p.est), 'big'); if (p.act != null && has) h += kv('Estimate from your days', fm(p.est)) + kv('Difference', (p.act - p.est >= 0 ? '+' : '−') + fm(Math.abs(p.act - p.est))); if (p.delta != null) h += kv('Against ' + esc(p.prev), sign(p.delta));
    h += '<div class="sep"></div>' + rows(p).map(function (r) { return kv((r[0] ? '<i class="cn ' + r[0] + '"></i> ' : '') + r[1], r[2] == null ? r[3] : (r[2] < 0 ? '−' : '') + fm(Math.abs(r[2]))); }).join(''); if (p.h === 2) h += kv('Deductions', 'shown in Month'); if (p.net) h += kv('This amount', 'after deductions');
    h += '</dl><div class="row" style="margin-top:16px">' + (p.h && St.S.records[key] ? '<button class="btn" id="twS" style="flex:1">Payslip</button>' : '') + '<button class="btn" data-viewcal="' + p.ym + '" style="flex:1">Calendar</button></div>'; Ga.sheet(h, 'twT'); var b = document.getElementById('twS'); if (b) b.onclick = function () { Ga.A.openSlip(key); };
  };
})(window);
