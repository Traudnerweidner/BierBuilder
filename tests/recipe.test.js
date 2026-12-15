'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

test('style mode: base malt gets the remainder to 100 %', () => {
  const app = loadApp();
  app.loadStyle('helles');
  const r = app.json('calc()');
  const sum = r.parts.reduce((a, p) => a + p.g.pct, 0);
  assert.ok(Math.abs(sum - 100) < 1e-9);
  assert.ok(r.totalKg > 3 && r.totalKg < 8, `totalKg ${r.totalKg}`);
});

test('style mode: higher OG needs more malt', () => {
  const app = loadApp();
  app.loadStyle('helles');
  app.set('og', 11); const lo = app.ev('calc().totalKg');
  app.set('og', 13); const hi = app.ev('calc().totalKg');
  assert.ok(hi > lo);
});

test('every style default lands in its own colour range ±3 EBC', () => {
  const app = loadApp();
  for (const key of app.json('Object.keys(STYLES)')) {
    app.loadStyle(key);
    const ebc = app.ev('calc().ebc'), rng = app.json(`STYLES.${key}.ebc`);
    assert.ok(ebc >= rng[0] - 3 && ebc <= rng[1] + 3, `${key}: ${ebc.toFixed(1)} EBC vs ${rng}`);
  }
});

test('free mode reproduces the OG of the style-mode grist', () => {
  const app = loadApp();
  app.loadStyle('helles');
  app.ev('calc().parts.forEach(p=>{ p.g.kg=p.kg; }); state.free=true;');
  const og = app.ev('calc().og');
  assert.ok(Math.abs(og - 12) < 0.05, `og ${og}`);
});

test('zero volume or efficiency does not produce Infinity/NaN', () => {
  for (const fields of [{ vol: 0, loss: 0 }, { eff: 0 }, { vol: '', loss: '', eff: '' }]) {
    const app = loadApp({ fields });
    app.loadStyle('helles');
    const r = app.json('calc()');
    for (const k of ['og', 'sg', 'totalKg', 'mcu', 'srm', 'ebc']) assert.ok(Number.isFinite(r[k]), `${JSON.stringify(fields)} ${k}=${r[k]}`);
    assert.ok(Number.isFinite(app.ev('totalIbu()')));
    assert.ok(Number.isFinite(app.ev('waterCalc().ph')));
    assert.ok(Number.isFinite(app.ev('mashPlan().strike')));
  }
});

test('additional malts above 100 % do not crash (base malt 0)', () => {
  const app = loadApp();
  app.loadStyle('helles');
  app.ev(`state.grist[1].pct=80; state.grist[2].pct=40;`);
  const r = app.json('calc()');
  assert.equal(r.parts[0].g.pct, 0);
  assert.ok(Number.isFinite(r.totalKg));
});

test('boilMinutes: 90 min with ≥50 % Pilsner malt, otherwise 60', () => {
  const app = loadApp();
  app.loadStyle('helles'); app.ev('calc()');
  assert.equal(app.ev('boilMinutes()'), 90);
  app.loadStyle('stout'); app.ev('calc()');
  assert.equal(app.ev('boilMinutes()'), 60);
});
