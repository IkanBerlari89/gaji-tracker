/* More: Settings · Holidays · Sync · History · Backup · Rules */
(function (G) {
  'use strict';
  var Ga = G.Gaji, U = Ga.U, R = Ga.R, St = Ga.St, Sy = Ga.Sy;
  var fm = U.fm, fh = U.fh, esc = U.esc, MONTHS = U.MONTHS, MON3 = U.MON3, PH = U.PH;
  var V = Ga.V = Ga.V || {}, A = Ga.A = Ga.A || {};
  var SUB = [['rules', 'Rules'], ['settings', 'Settings'], ['sync', 'Sync'], ['history', 'History'], ['backup', 'Backup']];

  var MENU = [['settings', 'gear', 'Pay and leave', 'Basic pay, raise month, annual leave, tracker start'], ['holidays', 'bookmark-star', 'Holidays and special days', ''], ['sync', 'share', 'My private link', ''], ['history', 'clock-time', 'Versions', 'Go back to an earlier save'], ['backup', 'floppy-disk-save', 'Backup', 'Export for Excel, restore, clear this device'], ['rules', 'list', 'Rules and rates', 'How every ringgit is counted']];
  V.more = function (UI) {
    var sub = UI.sub, found = MENU.filter(function (m) { return m[0] === sub; })[0];
    if (!found) {
      var catOn = Ga.cat && Ga.cat.on();
      return '<div class="stack narrow"><section class="card menu">' + MENU.map(function (m) {
        var yr = U.today().y, nHol = m[0] === 'holidays' ? V.holidaysIn(yr).length : 0;
        var desc = m[0] === 'sync' ? (Sy.ready() ? 'GitHub · ' + esc(Sy.status.msg || 'connected') : (Sy.hasKey() ? 'Ready to copy' : 'Open your data anywhere, no login, no token')) : m[0] === 'holidays' ? nHol + ' day' + (nHol === 1 ? '' : 's') + ' in ' + yr + ' · worked = 2×' : m[3];
        return '<button class="mitem" data-sub="' + m[0] + '"><span class="mi"><i class="ic ic-' + m[1] + '"></i></span><span><b>' + m[2] + '</b><span>' + desc + '</span></span></button>';
      }).join('') + '</section>' +
        '<section class="card"><h2 style="margin-bottom:14px">Look and feel</h2><div class="stack" style="gap:14px">' +
        '<div class="row" style="justify-content:space-between"><b>Theme</b><div class="seg"><button data-theme="dark" aria-pressed="' + (Ga.theme() === 'dark') + '">Dark</button><button data-theme="light" aria-pressed="' + (Ga.theme() === 'light') + '">Light</button></div></div>' +
        '<div class="row" style="justify-content:space-between"><div><b>Pixel cat</b><p class="tiny muted">Walks along the bottom. Tap it.</p></div><div class="seg"><button data-cat="1" aria-pressed="' + !!catOn + '">On</button><button data-cat="0" aria-pressed="' + !catOn + '">Off</button></div></div></div></section></div>';
    }
    return '<div class="stack' + (sub === 'rules' ? '' : ' narrow') + '"><button class="back" data-sub="menu">' + Ga.IC.left + 'More</button>' +
      (sub === 'settings' ? settings(UI) : sub === 'holidays' ? holidays(UI) : sub === 'sync' ? sync(UI) : sub === 'history' ? history(UI) : sub === 'backup' ? backup(UI) : rules(UI)) + '</div>';
  };

  function rules(UI) {
    var ym = UI.ym, r = R.rates(ym), st = St.S.settings, p = U.parseYm(ym);
    var rowT = function (t, list) { return list.map(function (o) { var c = R.fromOut(t, o); return '<tr><td>' + o + (c.nr ? ' <span class="chip amber">NR</span>' : '') + (c.early ? ' <span class="chip bad">early</span>' : '') + '</td><td class="r">' + fh(c.paid) + (c.est ? '~' : '') + '</td><td class="r">' + fh(c.ot) + '</td><td class="r">' + fm(c.ot * r.r15) + '</td></tr>'; }).join(''); };
    var tbl = function (title, t, list) { return '<section class="card"><h2 style="margin-bottom:8px">' + title + '</h2><div class="tbl-wrap"><table><thead><tr><th>Clock out</th><th class="r">Paid h</th><th class="r">OT h</th><th class="r">OT RM</th></tr></thead><tbody>' + rowT(t, list) + '</tbody></table></div></section>'; };
    var h = '<section class="card"><div class="card-h"><h2>Rates · ' + MONTHS[p.m - 1] + ' ' + p.y + '</h2></div><dl class="kv">' +
      '<dt>Basic</dt><dd>RM' + fm(r.basic) + ' (RM' + fm(r.basic / 2) + ' each half)</dd><dt>Hourly (' + fm(r.basic) + ' ÷ 26 ÷ 8)</dt><dd>RM' + fm(r.hour) + '</dd><dt>OT 1.5× · weekday & Saturday</dt><dd>RM' + fm(r.r15) + '/h</dd><dt>OT 2× · Sunday & public holiday</dt><dd>RM' + fm(r.r20) + '/h</dd>' +
      '<dt>Public holiday worked</dt><dd>8.00h × 2× = RM' + fm(8 * r.r20) + '</dd><dt>Unpaid leave (÷ days in month)</dt><dd>RM' + fm(r.unpaid) + '/day</dd></dl></section>';
    h += '<div class="grid2">' + tbl('Mon–Thu (end 17:30)', 'MT', ['13:00', '17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30']) + tbl('Friday (end 17:30)', 'FR', ['17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00']) + tbl('Saturday (end 11:30)', 'SA', ['11:30', '12:30', '13:00', '15:00', '16:30', '17:00', '17:30']) +
      '<section class="card"><h2 style="margin-bottom:8px">How it counts</h2><div class="stack" style="gap:8px;font-size:14px">' +
      '<p>Every scan drops to the previous :00 or :30. 18:29 counts as 18:00.</p><p>Weekday OT = time after 17:30. Saturday OT = time after 11:30, minus a 30-minute break once you stay past 14:00.</p>' +
      '<p>Paid hours = normal hours + OT × 1.5 (Mon–Thu 8.50, Fri 7.50, Sat 3.50). Saturday paid hours are estimates (~).</p>' +
      '<p><b>NR</b> shows on the time card from 19:00. On an hourly-OT basic it is a label only; some pay structures get RM50 per NR day instead.</p>' +
      '<p>Unpaid leave (UPL, or AL with no balance) is charged per calendar day: weekday 1 day, Saturday ½ day, Sunday nothing (Sep 2026 payslip: Sat + Mon + Tue = 2.5 days).</p>' +
      '<p>The 1st half has no deductions. EPF, SOCSO, EIS and SKBBK all come off the 2nd half.</p></div></section></div>';
    h += '<section class="card"><h2 style="margin-bottom:8px">Deductions (monthly, 2nd half)</h2><dl class="kv"><dt>EPF 11%</dt><dd class="small">of (basic − unpaid), rounded up to the RM20 band</dd><dt>SOCSO 0.5%</dt><dd class="small">of the RM100 band midpoint of gross</dd><dt>EIS 0.2%</dt><dd class="small">same band as SOCSO</dd><dt>SKBBK 0.75%</dt><dd class="small">of gross' + (st.skbbk ? '' : ' · off') + '</dd><dt>PCB</dt><dd class="small">not included</dd></dl></section>';
    h += '<section class="card"><div class="card-h"><h2>Holidays in ' + p.y + '</h2><button class="btn ghost sm" data-sub="holidays">Edit my list</button></div><div class="tbl-wrap"><table><tbody>' + Object.keys(PH).filter(function (d) { return d.slice(0, 4) === String(p.y); }).map(function (d) { var q = d.split('-'); return '<tr><td>' + (+q[2]) + ' ' + MON3[+q[1] - 1] + ' ' + q[0] + '</td><td>' + PH[d] + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
    return h;
  }

  /* ---- Holidays and special days: the user's own list (S.holidays). Worked on one of these = 2×; not worked = normal pay. ---- */
  var HT = U.HOLIDAY_TYPES;
  function holType(t) { return HT.filter(function (x) { return x[0] === t; })[0] || HT[HT.length - 1]; }
  function holDay(iso) { var y = +iso.slice(0, 4), m = +iso.slice(5, 7), d = +iso.slice(8, 10); return { y: y, m: m, d: d, dow: new Date(y, m - 1, d).getDay() }; }
  function holNice(iso) { var q = holDay(iso); return U.DOWL[q.dow] + ', ' + q.d + ' ' + MON3[q.m - 1] + ' ' + q.y; }
  var isIso = function (s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || ''); };
  /* Every listed day that falls in one year, in date order: [{ iso, id, h }]. A yearly entry repeats from its own year on, minus skipped years. */
  V.holidaysIn = function (year) {
    var H = St.S.holidays || {}, out = [];
    Object.keys(H).forEach(function (id) {
      var h = H[id]; if (!h || !isIso(h.date)) return; var y0 = +h.date.slice(0, 4);
      if (h.yearly) { if (year >= y0 && !(h.skip && h.skip.indexOf(String(year)) >= 0)) out.push({ iso: year + h.date.slice(4), id: id, h: h }); }
      else if (y0 === year) out.push({ iso: h.date, id: id, h: h });
    });
    return out.sort(function (a, b) { return a.iso < b.iso ? -1 : a.iso > b.iso ? 1 : 0; });
  };
  function holForm(UI) {
    var f = UI.hol, year = f.year, have = {}, t = holType(f.type);
    V.holidaysIn(year).forEach(function (x) { have[x.h.type] = 1; });
    var clash = isIso(f.date) ? ((St.S.holidays[f.date] || {}).name || U.PH[f.date] || '') : '';
    var hint = f.type === 'agong' ? 'Usually the first Monday of June. Pick the date your company gives.' : f.type === 'state' ? 'Johor: usually 23 March. Pick the date your company gives.' : f.type === 'custom' ? 'Any name: Hari Raya, Christmas, a company day off, an event.' : 'Fixed date, the same every year.';
    var h = '<section class="card"><h2 style="margin-bottom:4px">Add a day</h2><p class="tiny muted" style="margin-bottom:12px">Nothing is added for you. Pick a kind, check the date, then add it.</p><div class="hol-types" role="group" aria-label="Kind of day">';
    HT.forEach(function (x) {
      h += '<button class="htype' + (x[0] !== 'custom' && have[x[0]] ? ' done' : '') + '" data-holtype="' + x[0] + '" aria-pressed="' + (f.type === x[0]) + '">' + (x[0] === 'custom' ? 'Custom' : esc(x[1])) +
        '<small>' + (x[0] === 'custom' ? 'your own name' : x[2] ? (+x[2].slice(3)) + ' ' + MON3[+x[2].slice(0, 2) - 1] : 'date varies') + (x[0] !== 'custom' && have[x[0]] ? ' · added for ' + year : '') + '</small></button>';
    });
    h += '</div><div class="row"><div class="field" style="flex:2 1 200px"><label for="hName">Name</label><input id="hName" value="' + esc(f.name) + '" placeholder="' + (f.type === 'custom' ? 'e.g. Hari Raya Aidilfitri' : esc(t[1])) + '" maxlength="40"></div>' +
      '<div class="field" style="flex:1 1 150px"><label for="hDate">Date</label><input id="hDate" type="date" value="' + esc(f.date) + '"></div></div>' +
      '<p class="tiny muted" style="margin:8px 0 12px">' + (isIso(f.date) ? '<b style="color:var(--ink)">' + holNice(f.date) + '</b> · ' : '') + (clash ? '<b style="color:var(--bad)">already in your list as ' + esc(clash) + '.</b> Tap it under My days to change it.' : hint) + '</p>' +
      '<div class="row" style="justify-content:space-between;flex-wrap:nowrap;margin-bottom:14px"><div><b>Every year</b><p class="tiny muted">Repeats on the same date each year.</p></div><div class="seg"><button data-holyearly="1" aria-pressed="' + !!f.yearly + '">On</button><button data-holyearly="0" aria-pressed="' + !f.yearly + '">Off</button></div></div>' +
      '<button class="btn primary block" data-act="holAdd"' + (clash ? ' disabled' : '') + '>Add to my list</button></section>';
    return h;
  }
  function holList(UI) {
    var year = UI.hol.year, list = V.holidaysIn(year), today = R.todayIso(), r = R.rates(today.slice(0, 7));
    var h = '<section class="card"><div class="card-h"><h2>My days</h2><div class="yr" role="group" aria-label="Year"><button data-holyear="-1" aria-label="Previous year"' + (year <= 2025 ? ' disabled' : '') + '>‹</button><b>' + year + '</b><button data-holyear="1" aria-label="Next year"' + (year >= U.HOLIDAY_LAST_YEAR ? ' disabled' : '') + '>›</button></div></div>';
    if (!list.length) h += '<div class="empty">No days in ' + year + ' yet. Add one above.</div>';
    else {
      h += '<div class="hol-list">';
      var nextIso = (list.filter(function (x) { return x.iso >= today; })[0] || {}).iso, t = holDay(today);
      list.forEach(function (x) {
        var q = holDay(x.iso), e = (St.S.months[x.iso.slice(0, 7)] || {})[x.iso.slice(8)], worked = e && (e.k === 'W' || e.k === 'X2'), past = x.iso < today;
        var away = Math.round((new Date(q.y, q.m - 1, q.d) - new Date(t.y, t.m - 1, t.d)) / 864e5);
        h += '<button class="hrow' + (x.iso < today ? ' past' : '') + '" data-holedit="' + esc(x.id) + '" data-holiso="' + x.iso + '" aria-label="' + esc(x.h.name) + ', ' + holNice(x.iso) + '. Edit or delete.">' +
          '<span class="hdate"><b>' + q.d + '</b><i>' + MON3[q.m - 1].toUpperCase() + '</i></span>' +
          '<span class="hinfo"><b>' + esc(x.h.name) + '</b><span>' + U.DOWL[q.dow] + (x.h.yearly ? ' · every year' : '') + (q.dow === 0 ? ' · a Sunday, already 2×' : '') + (past ? ' · passed' : '') + '</span>' +
          (worked ? '<span class="chip good">worked · 2×</span>' : x.iso === nextIso ? '<span class="chip accent">' + (away === 0 ? 'today' : away === 1 ? 'tomorrow' : 'next · in ' + away + ' days') + '</span>' : '') + '</span>' +
          '<span class="hedit">Edit</span></button>';
      });
      h += '</div>';
    }
    h += '<div class="note" style="margin-top:12px"><b>How these days count.</b> Not working: normal pay, nothing to fill in. Working: fill the day on Home and it counts as 8 h at 2× (RM' + fm(8 * r.r20) + '). The Calendar shows a flag on each one.</div></section>';
    return h;
  }
  function holidays(UI) {
    if (!UI.hol.yearSet) { UI.hol.yearSet = true; var t0 = R.todayIso(), y = +t0.slice(0, 4); if (!V.holidaysIn(y).some(function (x) { return x.iso >= t0; }) && V.holidaysIn(y + 1).length) UI.hol.year = y + 1; }
    return holList(UI) + holForm(UI);
  }   // the list comes first: checking it is the common job

  /* form state lives in UI.hol so a re-render keeps what was typed */
  A.holRead = function (UI) { var n = document.getElementById('hName'), d = document.getElementById('hDate'); if (n) UI.hol.name = n.value.trim(); if (d) UI.hol.date = d.value; };
  A.holPick = function (UI, type) {
    A.holRead(UI);
    var f = UI.hol, t = holType(type); f.type = t[0];
    if (t[0] !== 'custom') f.name = t[1]; else if (HT.some(function (x) { return x[1] === f.name; })) f.name = '';
    f.date = t[2] ? f.year + '-' + t[2] : (t[0] === 'custom' ? f.date : '');
    f.yearly = !!t[2];
    Ga.render();
    var el = document.getElementById(t[2] || f.name ? 'hDate' : 'hName'); if (el && !t[2]) el.focus();
  };
  A.holAdd = function (UI) {
    A.holRead(UI);
    var f = UI.hol, H = St.S.holidays;
    if (!f.name) { Ga.toast('Give the day a name first'); return; }
    if (!isIso(f.date)) { Ga.toast('Pick the date first'); return; }
    if (H[f.date]) { Ga.toast(holNice(f.date) + ' is already in your list: ' + H[f.date].name); return; }
    if (U.PH[f.date]) { Ga.toast(holNice(f.date) + ' is already ' + U.PH[f.date]); return; }
    H[f.date] = { date: f.date, name: f.name, type: f.type, yearly: !!f.yearly };
    St.touch('holidays/' + f.date, 'Holiday: ' + f.name + ' ' + f.date);
    f.year = +f.date.slice(0, 4); var added = holNice(f.date) + ' · ' + f.name;
    f.type = 'custom'; f.name = ''; f.date = ''; f.yearly = false;
    Ga.render(); Ga.toast('Added ' + added);
  };
  /* Edit or remove one listed day. iso is the occurrence that was tapped (matters for yearly entries). */
  A.openHoliday = function (UI, id, iso) {
    var H = St.S.holidays, h = H[id]; if (!h) return;
    var yearly = !!h.yearly, yr = iso.slice(0, 4), armed = false;
    Ga.sheet('<div class="sheet-h"><div><div class="eyebrow">' + holNice(iso) + '</div><h2 id="hoT" style="font-size:20px">' + esc(h.name) + '</h2></div><button class="icon-btn" data-close="1" aria-label="Close">' + Ga.IC.x + '</button></div><div class="stack">' +
      '<div class="row"><div class="field" style="flex:2 1 200px"><label for="heName">Name</label><input id="heName" value="' + esc(h.name) + '" maxlength="40"></div><div class="field" style="flex:1 1 150px"><label for="heDate">' + (yearly ? 'Date (first year)' : 'Date') + '</label><input id="heDate" type="date" value="' + esc(h.date) + '"></div></div>' +
      '<div class="row" style="justify-content:space-between"><div><b>Every year</b><p class="tiny muted">Repeats on the same date each year.</p></div><div class="seg" id="heYr"><button data-v="1" aria-pressed="' + yearly + '">On</button><button data-v="0" aria-pressed="' + !yearly + '">Off</button></div></div>' +
      (h.skip && h.skip.length ? '<p class="small muted">Skipped: ' + esc(h.skip.slice().sort().join(', ')) + ' · <button class="link" id="heUnskip">bring back</button></p>' : '') +
      '<div class="row"><button class="btn primary" id="heSave" style="flex:1">Save</button>' + (yearly ? '<button class="btn" id="heSkip">Skip ' + yr + ' only</button>' : '') + '<button class="btn danger" id="heDel">' + (yearly ? 'Delete all years' : 'Delete') + '</button></div></div>', 'hoT');
    document.getElementById('heYr').onclick = function (ev) { var b = ev.target.closest('[data-v]'); if (!b) return; yearly = b.dataset.v === '1'; this.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', (x.dataset.v === '1') === yearly); }); };
    document.getElementById('heSave').onclick = function () {
      var name = document.getElementById('heName').value.trim(), date = document.getElementById('heDate').value, paths = ['holidays/' + id];
      if (!name) { Ga.toast('Give the day a name'); return; }
      if (!isIso(date)) { Ga.toast('Pick the date'); return; }
      if (date !== id && H[date]) { Ga.toast(holNice(date) + ' is already in your list: ' + H[date].name); return; }
      var next = { date: date, name: name, type: h.type || 'custom', yearly: yearly };
      if (yearly && h.skip && h.skip.length && date === id) next.skip = h.skip;
      if (date !== id) { delete H[id]; paths.push('holidays/' + date); }
      H[date] = next; St.touch(paths, 'Holiday: ' + name + ' ' + date);
      UI.hol.year = yearly ? UI.hol.year : +date.slice(0, 4);
      Ga.closeLayer(); Ga.render(); Ga.toast('Saved ' + name);
    };
    var sk = document.getElementById('heSkip');
    if (sk) sk.onclick = function () { h.skip = (h.skip || []).filter(function (y) { return y !== yr; }).concat([yr]); St.touch('holidays/' + id, 'Holiday: skip ' + h.name + ' in ' + yr); Ga.closeLayer(); Ga.render(); Ga.toast(h.name + ' skipped for ' + yr); };
    var un = document.getElementById('heUnskip');
    if (un) un.onclick = function () { delete h.skip; St.touch('holidays/' + id, 'Holiday: ' + h.name + ' back in every year'); Ga.closeLayer(); Ga.render(); Ga.toast(h.name + ' is back in every year'); };
    var del = document.getElementById('heDel');
    del.onclick = function () { if (!armed) { armed = true; del.textContent = 'Tap again to delete'; return; } delete H[id]; St.touch('holidays/' + id, 'Holiday: delete ' + h.name); Ga.closeLayer(); Ga.render(); Ga.toast('Deleted ' + h.name); };
  };

  function settings(UI) {
    var st = St.S.settings;
    var h = '<section class="card"><h2 style="margin-bottom:12px">Pay</h2><div class="stack">' +
      '<div class="row"><div class="field"><label for="setBasic">Basic now (RM)</label><input id="setBasic" inputmode="decimal" value="' + st.basic + '"></div><div class="field"><label for="setFrom">Since</label><select id="setFrom">' + Ga.ymOptions(st.raiseFrom) + '</select></div><div class="field"><label for="setBefore">Basic before (RM)</label><input id="setBefore" inputmode="decimal" value="' + st.basicBefore + '"></div></div>' +
      '<div class="row"><div class="field"><label for="setStart">First month to show</label><select id="setStart">' + Ga.ymOptions(st.startYm, true) + '</select></div><div class="field"><label for="setTrack">Daily tracker counts missing days from</label><input id="setTrack" type="date" value="' + esc(Ga.trackFrom()) + '"></div></div>' +
      '<div class="row" style="justify-content:space-between"><div><b>SKBBK 0.75%</b><p class="tiny muted">Charged in Jun and Jul 2026; 0.00 on the Sep 2026 payslip. Turn off if it stays 0.</p></div><div class="seg"><button data-skbbk="1" aria-pressed="' + !!st.skbbk + '">On</button><button data-skbbk="0" aria-pressed="' + !st.skbbk + '">Off</button></div></div>' +
      '<div class="row" style="justify-content:space-between"><div><b>Day base shown in calendar</b><p class="tiny muted">Per day = basic ÷ 26. Per hour = basic ÷ the month’s scheduled hours.</p></div><div class="seg"><button data-base="day" aria-pressed="' + (st.baseMode === 'day') + '">Per day</button><button data-base="hour" aria-pressed="' + (st.baseMode === 'hour') + '">Per hour</button></div></div></div></section>';
    h += '<section class="card"><h2 style="margin-bottom:6px">Annual leave</h2><p class="tiny muted" style="margin-bottom:10px">AL added on or after the balance date uses up the balance. With no balance left, AL counts as an unpaid day. The balance resets to the yearly entitlement on 1 January.</p>' +
      '<div class="row"><div class="field"><label for="setAlLeft">AL left on</label><input id="setAlLeft" inputmode="numeric" value="' + st.alLeft + '"></div><div class="field"><label for="setAlAsOf">Balance date</label><input id="setAlAsOf" type="date" value="' + st.alAsOf + '"></div><div class="field"><label for="setAlQuota">AL per year</label><input id="setAlQuota" inputmode="numeric" value="' + st.alQuota + '"></div></div></section>';
    return h;
  }
  V.wireSettings = function () {
    var b = document.getElementById('setBasic'); if (!b) return;
    var save = function () { var st = St.S.settings, v = U.num(b.value), w = U.num(document.getElementById('setBefore').value); if (v > 0) st.basic = v; if (w != null && w >= 0) st.basicBefore = w; st.raiseFrom = document.getElementById('setFrom').value; st.startYm = document.getElementById('setStart').value; var tf = document.getElementById('setTrack').value; if (/^\d{4}-\d{2}-\d{2}$/.test(tf)) st.trackFrom = tf; St.touch('settings', 'Settings'); Ga.render(); Ga.toast('Settings saved'); };
    ['setBasic', 'setBefore', 'setFrom', 'setStart', 'setTrack'].forEach(function (id) { document.getElementById(id).onchange = save; });
    var al = function () { var st = St.S.settings, l = U.num(document.getElementById('setAlLeft').value), q = U.num(document.getElementById('setAlQuota').value), a = document.getElementById('setAlAsOf').value; if (l != null && l >= 0) st.alLeft = l; if (q != null && q >= 0) st.alQuota = q; if (/^\d{4}-\d{2}-\d{2}$/.test(a)) st.alAsOf = a; St.touch('settings', 'Annual leave settings'); Ga.render(); Ga.toast('Annual leave updated'); };
    ['setAlLeft', 'setAlQuota', 'setAlAsOf'].forEach(function (id) { document.getElementById(id).onchange = al; });
  };

  /* One link that opens the app with the user's data on any device. The key inside it is a GitHub token, set once and never typed again. */
  function sync(UI) {
    var c = Sy.cfg, s = Sy.status, h, local = !Sy.live ? '<div class="note"><b>This is the preview on localhost.</b> The page works, but it does not connect to GitHub from here.</div>' : '';
    if (Sy.hasKey() && !UI.linkNew) {
      var l = Sy.link(), bare = l.slice(0, l.indexOf('#k=') + 3), bad = s.state === 'error' && s.msg === 'Link stopped working';
      h = '<section class="card"><div class="card-h"><h2>My private link</h2><span class="chip ' + (bad ? 'bad' : Sy.ready() ? 'good' : '') + '">' + esc(Sy.ready() ? s.msg || 'Connected' : 'Not connected here') + '</span></div><div class="stack">' +
        (bad ? '<div class="note warn"><b>GitHub no longer accepts the key in this link.</b> Nothing is lost: your days are still on this device. Make a new link below.</div>' : '<p class="small">Open it on any phone or laptop and your data is there. Once is enough: that device stays connected.</p>') +
        '<div class="plink"><span>' + esc(bare) + '</span><b>••••••••••••</b></div>' +
        '<div class="row"><button class="btn primary" data-act="linkCopy" style="flex:1">Copy my link</button><button class="btn" data-act="linkShare">Send to my phone</button></div>' +
        '<div class="note warn"><b>Treat it like a house key.</b> Anyone who has this link can see and change your pay. Send it only to yourself.</div>' + local +
        (Sy.ready() ? '<div class="row"><button class="btn sm" data-act="syPull">Load the latest now</button>' + (St.dirty() ? '<button class="btn sm" data-act="syPush">Save changes now</button>' : '') + '</div>' : '') +
        '<p class="tiny muted">Link lost or shared by mistake? Delete the key called “Gaji Tracker” on <a href="https://github.com/settings/personal-access-tokens" target="_blank" rel="noopener">GitHub</a> and the link stops working everywhere, then <button class="link" data-act="linkNew">make a new one</button>.</p></div></section>';
      return h;
    }
    return '<section class="card"><h2 style="margin-bottom:6px">Make my private link</h2><p class="small muted" style="margin-bottom:12px">You do this once. After that you only ever use the link: no token to keep, nothing to renew.</p><div class="stack">' +
      '<div class="note"><b>1. Make a key on GitHub that never expires.</b><br><a href="https://github.com/settings/personal-access-tokens/new?name=Gaji+Tracker&expires_in=none&contents=write" target="_blank" rel="noopener">Open GitHub’s page</a>, then check: Expiration is <b>No expiration</b>; Repository access is <b>Only select repositories</b> → your private data repo; Permissions → Contents is <b>Read and write</b>. Press Generate and copy it.</div>' +
      '<div class="row"><div class="field"><label for="syOwner">GitHub username</label><input id="syOwner" autocapitalize="off" autocomplete="off" value="' + esc(c.owner) + '"></div><div class="field"><label for="syRepo">Private data repo</label><input id="syRepo" autocapitalize="off" autocomplete="off" value="' + esc(c.repo || 'gaji-data') + '"></div></div>' +
      '<div class="field"><label for="syToken">2. Paste the key here, one last time</label><input id="syToken" type="password" autocomplete="off" value="" placeholder="github_pat_…"></div>' +
      '<button class="btn primary block" data-act="sySave">Make my link</button>' + local + '</div></section>';
  }
  A.linkCopy = function () { var l = Sy.link(), ok = function () { Ga.toast('Link copied. Keep it to yourself.'); }; try { navigator.clipboard.writeText(l).then(ok, function () { A.linkShow(l); }); } catch (e) { A.linkShow(l); } };
  A.linkShare = function () { var l = Sy.link(); if (navigator.share) navigator.share({ title: 'Gaji Tracker', url: l }).catch(function () {}); else A.linkCopy(); };
  A.linkShow = function (l) { Ga.sheet('<div class="sheet-h"><h2>My private link</h2><button class="icon-btn" data-close="1" aria-label="Close">' + Ga.IC.x + '</button></div><p class="small muted" style="margin-bottom:8px">Copying was blocked here. Select the link and copy it.</p><textarea rows="4" readonly style="width:100%">' + esc(l) + '</textarea>'); };
  A.sySave = function () {
    var o = document.getElementById('syOwner').value.trim(), r = document.getElementById('syRepo').value.trim(), t = document.getElementById('syToken').value.trim();
    if (!o || !r || !t) { Ga.toast('Fill in all three boxes'); return; }
    Sy.saveCfg({ owner: o, repo: r, token: t }); Ga.UI.linkNew = false;
    if (!Sy.ready()) { Ga.render(); Ga.toast('Link made'); return; }
    Ga.toast('Checking…');
    Sy.test().then(function (x) { if (!x.priv) Ga.toast('Connected, but ' + x.name + ' is PUBLIC. Make it private.'); else Ga.toast('Link ready'); return Sy.pull(); }).then(function () { Ga.render(); }, function (e) { Ga.render(); Ga.toast('GitHub did not accept that key: ' + e.message); });
  };

  function history(UI) {
    if (!Sy.ready()) return '<section class="card"><h2>Versions</h2><p class="small muted" style="margin-top:6px">Set up sync first. Every save becomes a version you can restore.</p></section>';
    return '<section class="card"><div class="card-h"><h2>Versions</h2><button class="btn ghost sm" data-act="histReload">Reload</button></div><div id="histList"><p class="small muted">Loading…</p></div><p class="tiny muted" style="margin-top:8px">Restoring makes a new version with the old content; nothing is lost.</p></section>';
  }
  V.wireHistory = function () {
    var el = document.getElementById('histList'); if (!el) return;
    Sy.versions().then(function (list) {
      if (!list.length) { el.innerHTML = '<p class="small muted">No versions yet.</p>'; return; }
      el.innerHTML = '<div class="list">' + list.map(function (v, i) { return '<div class="item"><div><b>' + esc(v.msg) + '</b><span>' + U.fmtDate(v.at) + ' · ' + v.short + '</span></div>' + (i === 0 ? '<span class="chip good">Current</span>' : '<button class="btn sm" data-restore="' + v.sha + '">Restore</button>') + '</div>'; }).join('') + '</div>';
    }, function (e) { el.innerHTML = '<p class="small muted">Could not load: ' + esc(e.message) + '</p>'; });
  };
  A.restoreVersion = function (sha, btn) {
    if (!btn.dataset.armed) { btn.dataset.armed = '1'; btn.textContent = 'Tap again to restore'; return; }
    Ga.toast('Restoring…');
    Sy.restoreVersion(sha).then(function () { Ga.toast('Restored ' + sha.slice(0, 7)); Ga.render(); }, function (e) { Ga.toast('Restore failed: ' + e.message); });
  };

  function backup(UI) {
    return '<section class="card"><h2 style="margin-bottom:6px">Backup</h2><p class="small muted" style="margin-bottom:12px">Sync already keeps everything in GitHub. A backup file is still handy for Excel or for moving data from the old single-file app.</p>' +
      '<div class="stack"><button class="btn primary block" data-act="exJson">Backup · all data (.json)</button><button class="btn block" data-act="exCsv">Days + payslips for Excel (.csv)</button><button class="btn ghost block" data-act="exCopy">Copy backup as text</button>' +
      '<label class="btn block" for="bkIn">Restore a backup file (old app files work)</label><input type="file" id="bkIn" accept=".json,application/json" hidden>' +
      '<p class="tiny muted">On Android the share sheet opens so you can send the file to yourself on WhatsApp or Telegram.</p></div></section>' +
      '<section class="card"><h2 style="margin-bottom:6px">This device</h2><p class="small muted">Data cached in this browser: ' + Object.keys(St.S.months).length + ' months, ' + Object.keys(St.S.records).length + ' payslips' + (St.dirty() ? ' · unsynced changes' : '') + '.</p>' +
      '<div class="row" style="margin-top:10px"><button class="btn danger" data-act="wipe">Clear this device</button></div><p class="tiny muted" style="margin-top:6px">Removes the local copy and the token on this device only. Your GitHub repo is not touched.</p></section>';
  }
  V.wireBackup = function () { var bk = document.getElementById('bkIn'); if (bk) bk.onchange = function () { if (bk.files[0]) Ga.readFile(bk.files[0]); bk.value = ''; }; };
})(window);
