/* Coin colours follow the hours he really works; pay is not touched. Run: node test/coins.test.js */
global.window = global; global.localStorage = { getItem: function () { return null; }, setItem: function () {} };
const fs = require('fs'), path = require('path'), assert = require('assert');
['util', 'rules', 'store'].forEach(f => (0, eval)(fs.readFileSync(path.join(__dirname, '../js/' + f + '.js'), 'utf8')));
const R = Gaji.R; Gaji.St.load();
const tier = (ym, d, out) => { const c = R.dayCalc(ym, d, { k: 'W', out }); return c.ot ? R.coinTier(c.ot, c.t) + ' ' + c.ot : 'none'; };
const T = [
  ['weekday', 21, { '17:30': 'none', '17:46': 'none', '18:00': 'bronze 0.5', '18:17': 'bronze 0.5', '18:30': 'gold 1', '18:32': 'gold 1', '19:00': 'gold 1.5', '20:00': 'gold 2.5' }],
  ['Friday', 18, { '17:30': 'none', '18:00': 'bronze 0.5', '18:30': 'gold 1' }],
  ['Saturday', 19, { '11:38': 'none', '13:01': 'bronze 1.5', '15:00': 'gold 3', '16:30': 'gold 4.5', '17:00': 'ruby 5', '17:21': 'ruby 5', '18:00': 'ruby 6' }]];
let n = 0; T.forEach(([name, d, m]) => { Object.keys(m).forEach(t => assert.strictEqual(tier('2026-12', d, t), m[t], name + ' ' + t)); n++; console.log('ok', name); });
console.log(n + ' passed');
