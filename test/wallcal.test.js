/* The wall calendar's dates. Run: node test/wallcal.test.js */
var fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), n = 0, bad = 0, ctx = { console: console }; ctx.window = ctx; vm.createContext(ctx);
['util', 'wallcal'].forEach(function (f) { vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8'), ctx); });
var S = function (y, m, d, due) { return ctx.Gaji.Wall.state(vm.runInContext('new Date(' + y + ',' + (m - 1) + ',' + d + ')', ctx), due); };
function t(name, fn) { n++; try { fn(); console.log('ok   ' + name); } catch (e) { bad++; console.log('FAIL ' + name + '\n     ' + e.message); } }
t('24 Dec: 12 days to 5 Jan, 21-23 Dec crossed', function () { var s = S(2026, 12, 24, false); assert.equal(s.left, 12); assert.equal(s.x, 3); assert.equal(s.days[0].iso, '2026-12-21'); assert.equal(s.key, '2027-01-05'); });
t('the payday sheet stays up until the payslip is saved, then the new one shows today', function () { var s = S(2026, 12, 24, true), n = S(2026, 12, 24, false); assert.equal(s.key, '2026-12-20'); assert.ok(s.gaji && s.due); assert.equal(s.left, 0); assert.equal(s.x, s.days.length - 1); assert.equal(n.key, '2027-01-05'); assert.ok(!n.gaji && n.key > s.key); });
t('on payday the sheet says GAJI until the payslip is saved', function () { var s = S(2027, 1, 5, true); assert.ok(s.gaji); assert.equal(s.left, 0); assert.equal(s.x, s.days.length - 1); s = S(2027, 1, 5, false); assert.ok(!s.gaji); assert.equal(s.left, 15); assert.equal(s.x, -1); });
t('the day after payday starts a new sheet', function () { var s = S(2027, 1, 6, false); assert.equal(s.key, '2027-01-20'); assert.equal(s.left, 14); assert.equal(s.x, 0); });
t('every day for three years: boxes fit in 16, left = boxes after today', function () { for (var i = 0; i < 1100; i++) { var d = new Date(2026, 0, 1 + i), s = S(d.getFullYear(), d.getMonth() + 1, d.getDate(), i % 2 === 0); assert.ok(s.days.length >= 13 && s.days.length <= 16, s.key); assert.equal(s.left, s.days.length - 1 - s.x, d.toDateString()); } });
console.log('\n' + (n - bad) + '/' + n + ' passed'); process.exit(bad ? 1 : 0);
