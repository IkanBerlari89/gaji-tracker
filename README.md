# Gaji Tracker

A salary and overtime tracker for a fixed-basic-plus-hourly-OT pay structure (Malaysian EPF/SOCSO/EIS deductions, twice-monthly pay). Static site, no build step, works offline, syncs between phone and laptop through a private GitHub repo.

## Use it

Open the hosted page and add it to your home screen (Android Chrome: menu → *Add to Home screen*; it installs as an app).

Tabs: **Home** (a 3D room: the jar holds the current half, the chest holds the month; today's clock-out in one tap) · **Calendar** (real days, month summary) · **Graph** (coin towers built from the saved days, payslip list) · **Import** (AI prompt → JSON → preview → save) · **Plan** (what-ifs) · **More** (rules, settings, private link, versions, backup).

## Sync between devices

Data is stored in a **private** GitHub repo (for example `gaji-data`) as `state.json`. Each save is a commit.

1. Create a private repo on GitHub (empty is fine).
2. In the app: More → My private link. Follow the steps there to make a fine-grained token (Contents: read and write, only that repo, no expiration) and paste it once.
3. The app gives you one private link. Open it once on each device and that device stays connected. Anyone who has the link can see and change the data, so keep it to yourself.

The app loads from the local cache first, then pulls from GitHub in the background. Changes made offline are queued and pushed when the connection is back. If two devices changed different days, the newer change per day wins.

## Local development

```bash
node test/serve.js 8765     # static server at http://localhost:8765/
node test/coins.test.js     # coin colours
node test/wallcal.test.js   # payday calendar dates
node test/link.test.js      # private link against a fake GitHub API
node test/make-icons.js     # regenerate PWA icons
```

Files: `index.html`, `css/app.css`, `js/util.js` (helpers, public holidays), `js/rules.js` (pay rules, pure), `js/store.js` (state, local cache, merge), `js/sync.js` (GitHub Contents API, private link), `js/models.js`, `js/cats3d.js`, `js/engine.js`, `js/room.js`, `js/jar3d.js`, `js/pets.js`, `js/wallcal.js`, `js/graph3d.js` (3D room and towers), `js/views/*.js`, `js/app.js` (shell), `sw.js` (offline shell cache). The 3D parts use three.js r128 from cdnjs, checked by hash and cached for offline use.

No personal data lives in this repo. Pay settings and payslips exist only in your private data repo and in your browser.

Icons: [Atlas Icons](https://github.com/Vectopus/Atlas-icons-font) basic-ui pack, MIT licence (see fonts/ATLAS-ICONS-LICENSE.txt).
