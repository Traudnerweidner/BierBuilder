'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

const valid = () => ({
  name: 'Mein Helles', style: 'helles', og: 12, vol: 23, loss: 1.5, eff: 75, wpTemp: 80, pellet: true, free: false,
  grist: [{ id: 'pils', pct: 94 }, { id: 'carahell', pct: 4, min: 0, max: 5 }],
  hops: [{ id: 'HOP', a: 4, type: 'boil', t: 60, g: 20, auto: true }],
  water: { ca: 85, mg: 20, na: 10, cl: 20, so4: 60, hco3: 240, ro: 50, ph: 5.4, lac: 0, salts: { gyps: 1, cacl2: 2, epsom: 0, nacl: 0, nahco3: 0 } },
  yeast: 0, fTemp: 10, fCo2: 5, lagerDays: null, mash: [[63, 45, 'Maltose'], [72, 20, 'Verzuckerung']], ibuTarget: null,
});

const withHop = app => { const s = valid(); s.hops[0].id = app.ev('Object.keys(HOPS)[0]'); return s; };
const sanitize = (app, s) => app.json(`sanitizeSnapshot(${JSON.stringify(s)})`);
const throws = (app, s) => assert.throws(() => app.ev(`sanitizeSnapshot(${JSON.stringify(s)})`));

test('sanitizeSnapshot accepts a valid snapshot unchanged in substance', () => {
  const app = loadApp();
  const s = withHop(app), out = sanitize(app, s);
  assert.equal(out.style, 'helles');
  assert.equal(out.og, 12);
  assert.equal(out.grist.length, 2);
  assert.equal(out.hops[0].g, 20);
  assert.equal(out.water.salts.cacl2, 2);
  assert.deepEqual(out.mash, s.mash);
  assert.equal(out.name, 'Mein Helles');
});

test('sanitizeSnapshot rejects unknown style, malt or hop and missing grist', () => {
  const app = loadApp();
  throws(app, null);
  throws(app, { ...withHop(app), style: 'nope' });
  throws(app, { ...withHop(app), style: '__proto__' });
  throws(app, { ...withHop(app), grist: [] });
  throws(app, { ...withHop(app), grist: [{ id: 'nope', pct: 100 }] });
  const s = withHop(app); s.hops[0].id = 'nope'; throws(app, s);
});

test('sanitizeSnapshot strips markup and invalid numbers', () => {
  const app = loadApp();
  const s = withHop(app);
  s.hops[0].a = '"><img src=x onerror=alert(1)>';
  s.hops[0].type = '<script>';
  s.grist[1].pct = '"><b>';
  s.og = 'abc';
  s.water.salts.evil = 5;
  s.water.ro = 500;
  const out = sanitize(app, s);
  assert.equal(out.hops[0].a, app.ev(`HOPS[${JSON.stringify(s.hops[0].id)}].a`));
  assert.equal(out.hops[0].type, 'boil');
  assert.equal(out.grist[1].pct, 0);
  assert.equal(out.og, undefined);
  assert.equal(out.water.ro, 100);
  assert.ok(!('evil' in out.water.salts));
});

test('sanitizeSnapshot keeps fTemp 0 and coerces mash names to strings', () => {
  const app = loadApp();
  const s = withHop(app); s.fTemp = 0; s.mash = [[63, 45, { x: 1 }], ['bad'], [72, 20, null]];
  const out = sanitize(app, s);
  assert.equal(out.fTemp, 0);
  assert.equal(out.mash.length, 2);
  out.mash.forEach(r => assert.equal(typeof r[2], 'string'));
});

test('exportFileName keeps umlauts and replaces other characters', () => {
  const app = loadApp();
  assert.equal(app.ev(`exportFileName('Märzen Öko-Bräu 2026!')`), 'Märzen_Öko_Bräu_2026.json');
  assert.equal(app.ev(`exportFileName('')`), 'rezept.json');
  assert.equal(app.ev(`exportFileName('***')`), 'rezept.json');
  assert.equal(app.ev(`exportFileName('../../etc')`), 'etc.json');
});

test('readStore tolerates corrupt data; writeStore reports failures', () => {
  const app = loadApp();
  app.store.set('brau-rezepte-g30', '{kaputt');
  assert.deepEqual(app.json('readStore()'), {});
  app.store.set('brau-rezepte-g30', '[1,2]');
  assert.deepEqual(app.json('readStore()'), {});
  assert.equal(app.ev(`writeStore({a:1})`), true);
  app.ev(`localStorage.setItem=()=>{ throw new Error('QuotaExceeded'); }`);
  assert.equal(app.ev(`writeStore({a:1})`), false);
  assert.equal(app.alerts.length, 1);
});

test('refreshList does not crash on recipes with unknown style', () => {
  const app = loadApp();
  app.store.set('brau-rezepte-g30', JSON.stringify({ alt: { style: 'geloescht' }, kaputt: null, ok: { style: 'helles' } }));
  assert.doesNotThrow(() => app.ev('refreshList()'));
});

test('percentage-only snapshots are converted to editable kg', () => {
  const app = loadApp({ full: true });
  const oldRecipe = {
    style: 'helles', og: 12, vol: 23, loss: 1.5, eff: 75,
    grist: [{ id: 'pils', pct: 94 }, { id: 'carahell', pct: 4 }, { id: 'melano', pct: 2 }],
    hops: [], adds: [],
  };
  app.ev(`applySnapshot(${JSON.stringify(oldRecipe)})`);
  const grist = app.json('state.grist');
  assert.ok(grist.every(g => Number.isFinite(g.kg) && g.kg > 0), 'old percentages become kg');
  assert.equal(app.ev('state.free'), true);
  assert.equal(app.el('og').readOnly, true);
  assert.ok(Math.abs(app.ev('calc().og') - 12) < 0.05);
});
