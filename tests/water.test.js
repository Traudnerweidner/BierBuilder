'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

test('Nürnberg zones: N-ERGIE values are plausible (ion balance) and Zentral is the default', () => {
  const app = loadApp();
  const zones = app.json('NBG_ZONES');
  assert.deepEqual(Object.keys(zones).sort(), ['nord', 'ost', 'sued', 'zentral']);
  for (const [k, z] of Object.entries(zones)) {
    const cat = z.ca / 20.04 + z.mg / 12.15 + z.na / 22.99;
    const an = z.cl / 35.45 + z.so4 / 48.03 + z.hco3 / 61.02;
    assert.ok(Math.abs(cat - an) / an < 0.1, `${k}: Kationen ${cat.toFixed(2)} vs Anionen ${an.toFixed(2)} mEq/l`);
  }
  assert.deepEqual(app.json('NBG'), { ca: 61, mg: 22, na: 9.1, cl: 20, so4: 18, hco3: 251 });
  assert.equal(app.ev('state.water.hco3'), 251);
  for (const id of ['nbg', 'nbg_nord', 'nbg_sued', 'nbg_ost', 'adelsdorf']) assert.equal(app.ev(`WATER_PROFILES.${id}.cur`), true, id);
});

test('ionsAfter: 100 % RO without salts gives pure water', () => {
  const app = loadApp();
  const ion = app.json(`ionsAfter({...NBG,ro:100,salts:{gyps:0}},30)`);
  Object.values(ion).forEach(v => assert.equal(v, 0));
});

test('ionsAfter: 1 g gypsum in 1 L adds the tabulated Ca and SO4', () => {
  const app = loadApp();
  const ion = app.json(`ionsAfter({...NBG,ro:100,salts:{gyps:1}},1)`);
  assert.ok(Math.abs(ion.ca - 232.8) < 1e-9);
  assert.ok(Math.abs(ion.so4 - 557.7) < 1e-9);
});

test('waterAuto moves the mash pH close to the style target', () => {
  const app = loadApp();
  for (const key of ['helles', 'pils', 'pale', 'stout']) {
    app.loadStyle(key);
    app.ev('waterAuto()');
    const w = app.json('waterCalc()'), target = app.ev('state.water.ph');
    const lacPh = w.ph - (w.sauerAdd * app.ev('ACID_SAUER') + w.lacAdd * app.ev('ACID_LAC')) / w.kg / app.ev('BUF');
    assert.ok(Math.abs(lacPh - target) < 0.05, `${key}: ${lacPh.toFixed(2)} vs ${target}`);
  }
});

test('waterVols: sparge water is never negative', () => {
  const app = loadApp({ fields: { vol: 1, loss: 0 } });
  app.loadStyle('helles');
  assert.ok(app.ev('waterVols(20).spargeL') >= 0);
});
