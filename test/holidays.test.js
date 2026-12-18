/* The user's own holiday list (More → Holidays). Run: node test/holidays.test.js */
var assert = require('assert');
var Gaji = require('./load')(['util.js', 'rules.js', 'store.js']);
var U = Gaji.U, R = Gaji.R, St = Gaji.St;
var fails = 0, n = 0;
function t(name, fn) { n++; try { fn(); console.log('ok   ' + name); } catch (e) { fails++; console.log('FAIL ' + name + '\n     ' + e.message); } }
function fresh(holidays) {
  var s = { settings: { basic: 3900, basicBefore: 3000, raiseFrom: '2026-08', skbbk: false, baseMode: 'day', alQuota: 8, alAsOf: '2026-10-19', alLeft: 0, tg: R.DEFAULT_TG }, months: {}, records: {}, targets: {}, plans: { days: {} }, meta: { stamps: {} } };
  if (holidays !== undefined) s.holidays = holidays;
  R.bind(s); return s;
}

t('a new list starts with the ten built-in days: three fixed ones repeat, four dated ones do not', function () {
  fresh(U.holidaySeed());
  ['2026-03-23', '2026-05-01', '2026-06-01', '2026-08-31', '2026-09-16', '2027-03-23', '2027-05-01', '2027-06-07', '2027-08-31', '2027-09-16'].forEach(function (d) { assert.ok(U.PH[d], d + ' should be a holiday'); });
  assert.ok(U.PH['2029-05-01'], 'Hari Pekerja repeats'); assert.ok(!U.PH['2028-03-23'], 'the Sultan of Johor date is not repeated'); assert.ok(!U.PH['2028-06-05'], 'the Agong date is not guessed');
});
t('state saved before the list existed gets the built-in days once; an empty list stays empty', function () {
  var a = St.merge({ settings: {}, months: {}, records: {}, targets: {}, meta: { stamps: {} } }, { settings: {}, months: {}, records: {}, targets: {}, meta: { stamps: {} } });
  assert.equal(Object.keys(a.holidays).length, 7);
  var b = St.merge({ settings: {}, months: {}, records: {}, targets: {}, holidays: {}, meta: { stamps: {} } }, { settings: {}, months: {}, records: {}, targets: {}, holidays: {}, meta: { stamps: {} } });
  assert.equal(Object.keys(b.holidays).length, 0);
});
t('worked on a listed day counts 8 h at 2×; not worked changes nothing', function () {
  fresh({ '2026-12-25': { date: '2026-12-25', name: 'Christmas', type: 'custom', yearly: false } });
  var c = R.dayCalc('2026-12', 25, { k: 'W', out: '17:30' }); assert.equal(c.ot2, 8); assert.equal(c.ph, 'Christmas');
  var none = R.dayCalc('2026-12', 25, null); assert.equal(none.ot2, 0); assert.equal(none.up, 0);
});
t('deleting a day makes it an ordinary working day again', function () {
  var s = fresh({ '2026-12-25': { date: '2026-12-25', name: 'Christmas', type: 'custom', yearly: false } });
  delete s.holidays['2026-12-25']; R.computeAL();
  var c = R.dayCalc('2026-12', 25, { k: 'W', out: '18:30' }); assert.equal(c.ot2, 0); assert.equal(c.ot, 1); assert.ok(!c.ph);
});
t('a yearly day can skip one year, and stops at the last supported year', function () {
  fresh({ '2026-05-01': { date: '2026-05-01', name: 'Hari Pekerja', type: 'labour', yearly: true, skip: ['2028'] } });
  assert.ok(U.PH['2027-05-01']); assert.ok(!U.PH['2028-05-01'], '2028 is skipped'); assert.ok(U.PH['2029-05-01']); assert.ok(!U.PH['2025-05-01'], 'not before its first year'); assert.ok(!U.PH[(U.HOLIDAY_LAST_YEAR + 1) + '-05-01']);
});
t('a listed day is not counted as a missed day', function () {
  fresh({ '2026-12-25': { date: '2026-12-25', name: 'Christmas', type: 'custom', yearly: false } });
  var miss = R.missingDays('2026-12-24', '2026-12-26'); assert.ok(miss.indexOf('2026-12-25') < 0); assert.ok(miss.indexOf('2026-12-24') >= 0);
});
t('sync merge: a day deleted here stays deleted, a day added here is kept', function () {
  var base = { settings: {}, months: {}, records: {}, targets: {}, holidays: U.holidaySeed(), meta: { stamps: {} } }, local = U.clone(base);
  delete local.holidays['2027-06-07']; local.meta.stamps['holidays/2027-06-07'] = '2026-12-18T10:00:00.000Z';
  local.holidays['2027-03-10'] = { date: '2027-03-10', name: 'Hari Raya', type: 'custom', yearly: false }; local.meta.stamps['holidays/2027-03-10'] = '2026-12-18T10:01:00.000Z';
  var out = St.merge(local, base);
  assert.ok(!out.holidays['2027-06-07']); assert.equal(out.holidays['2027-03-10'].name, 'Hari Raya'); assert.ok(out.holidays['2026-05-01']);
});

console.log('\n' + (n - fails) + '/' + n + ' passed');
process.exit(fails ? 1 : 0);
