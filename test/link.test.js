/* The private link: made once, opens the data anywhere, leaves no key in the address bar. Run: node test/link.test.js */
var fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert'), n = 0, bad = 0;
function device(url, mode, server) {
  var u = new URL(url), ls = {}, ctx = { console: console, setTimeout: setTimeout, clearTimeout: clearTimeout, URL: URL, navigator: { onLine: true, userAgent: 'Android' }, document: { addEventListener: function () {} }, btoa: function (s) { return Buffer.from(s, 'latin1').toString('base64'); }, atob: function (s) { return Buffer.from(s, 'base64').toString('latin1'); }, escape: escape, unescape: unescape };
  ctx.localStorage = { getItem: function (k) { return k in ls ? ls[k] : null; }, setItem: function (k, v) { ls[k] = String(v); }, removeItem: function (k) { delete ls[k]; } };
  ctx.location = { origin: u.origin, hostname: u.hostname, pathname: u.pathname, search: u.search, hash: u.hash }; ctx.history = { replaceState: function (a, b, to) { ctx.location.hash = to.slice(to.indexOf('#')); } };
  ctx.addEventListener = function () {}; ctx.GAJI_MODE = mode; ctx.window = ctx; ctx.globalThis = ctx; vm.createContext(ctx);
  ['util', 'rules', 'store', 'sync'].forEach(function (f) { vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8'), ctx); });
  var calls = []; ctx.Gaji.Sy._setFetch(function (url, o) { calls.push({ url: url, auth: o.headers.Authorization, method: o.method }); return Promise.resolve(server(url, o)); }); ctx.Gaji.St.load(); ctx.Gaji.Sy.init(); return { G: ctx.Gaji, ls: ls, loc: ctx.location, calls: calls };
}
function t(name, fn) { n++; return Promise.resolve().then(fn).then(function () { console.log('ok   ' + name); }, function (e) { bad++; console.log('FAIL ' + name + '\n     ' + e.message); }); }
var APP = 'https://example.github.io/gaji-tracker/', KEY = 'test-key-not-real', STATE = JSON.stringify({ settings: { basic: 2000 }, months: { '2026-12': { '01': { k: 'W', out: '18:00' } } }, records: {}, targets: {}, plans: { days: {} }, holidays: {}, meta: { stamps: {}, updatedAt: '2026-12-24T00:00:00Z' } });
var good = function () { var body = JSON.stringify({ sha: 'abc', path: 'state.json', content: Buffer.from(STATE).toString('base64') }); return { ok: true, status: 200, text: function () { return Promise.resolve(body); } }; };
(async function () {
  var a = device(APP, 'mine', good); a.G.Sy.saveCfg({ owner: 'me', repo: 'gaji-data', token: KEY }); var link = a.G.Sy.link();
  await t('the link carries everything after the #, where web servers cannot see it', function () { assert.ok(link.indexOf(APP + '#k=') === 0); assert.ok(link.indexOf(KEY) < 0, 'key is not readable at a glance'); });
  var b = device(link, 'mine', good);
  await t('a new device opened with the link is connected and the key leaves the address bar', function () { assert.ok(b.G.Sy.opened && b.G.Sy.ready()); assert.equal(b.G.Sy.cfg.token, KEY); assert.equal(b.loc.hash, '#home'); });
  await t('it loads the data without any other step', async function () { await b.G.Sy.pull(); assert.equal(b.G.St.S.settings.basic, 2000); assert.equal(b.G.St.S.months['2026-12']['01'].out, '18:00'); assert.equal(b.calls[0].auth, 'Bearer ' + KEY); });
  await t('later visits with the plain address stay connected', function () { var c = device(APP, 'mine', good); Object.assign(c.ls, b.ls); c.G.Sy.loadCfg(); assert.ok(c.G.Sy.ready()); });
  await t('a broken link connects nothing', function () { var c = device(APP + '#k=abc', 'mine', good); assert.ok(!c.G.Sy.opened && !c.G.Sy.hasKey()); });
  await t('a preview on localhost never reaches GitHub', async function () { var d = device(link.replace(APP, 'http://localhost:8933/'), 'mine', good); await d.G.Sy.pull(); await d.G.Sy.push('x'); assert.equal(d.calls.length, 0); });
  await t('a deleted key gives a clear state and keeps the local days', async function () { var c = device(link, 'mine', function () { return { ok: false, status: 401, text: function () { return Promise.resolve('{"message":"Bad credentials"}'); } }; }); c.G.St.S.settings.basic = 1234; await c.G.Sy.pull().catch(function () {}); assert.equal(c.G.Sy.status.msg, 'Link stopped working'); assert.equal(c.G.St.S.settings.basic, 1234); });
  console.log('\n' + (n - bad) + '/' + n + ' passed'); process.exit(bad ? 1 : 0);
})();
