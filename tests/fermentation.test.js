'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

test('residualCo2 ≈ 1.8 g/l at 18 °C and rises when colder', () => {
  const app = loadApp();
  const r18 = app.ev('residualCo2(18)');
  assert.ok(Math.abs(r18 - 1.81) < 0.02, `r18 ${r18}`);
  assert.ok(app.ev('residualCo2(10)') > r18);
});

test('primingSugarGl is never negative', () => {
  const app = loadApp();
  assert.equal(app.ev('primingSugarGl(0,18)'), 0);
  const gl = app.ev('primingSugarGl(5,18)');
  assert.ok(Math.abs(gl - (5 - app.ev('residualCo2(18)')) / 0.514) < 1e-9);
});

test('carbonation uses the highest temperature after fermentation (plan), at least fTemp', () => {
  const app = loadApp();
  app.loadStyle('helles');
  app.ev('state.fCo2=5; state.fTemp=10;');
  const lo = app.ev('fermCalc().y.t[0]');
  assert.equal(app.ev('planMaxTemp()'), lo + 5, 'lager: diacetyl rest');
  assert.equal(app.ev('carbInfo().T'), lo + 5);
  app.ev('state.fTemp=0;');
  assert.equal(app.ev('carbInfo().T'), lo + 5, '0 °C is valid but lower than the plan maximum');
  app.ev('state.fTemp=null;');
  assert.equal(app.ev('carbInfo().T'), lo + 5);
  app.ev('state.fTemp=18;');
  assert.equal(app.ev('carbInfo().T'), 18, 'a warmer fermentation wins');
});

test('carbonation reference values: Helles 5 g/l on 22.5 L', () => {
  const app = loadApp();
  app.loadStyle('helles');
  app.ev('state.fCo2=5; state.fTemp=10;');
  const c = app.json('carbInfo()');
  assert.ok(Math.abs(c.resid - 2.06) < 0.02, `resid ${c.resid}`);
  assert.ok(Math.abs(c.sugarTot - 128.6) < 1, `sugar ${c.sugarTot}`);
  const old = app.ev('primingSugarGl(5,10)*22.5');
  assert.ok(c.sugarTot - old > 10, 'about 13 g more than with the main fermentation temperature');
});

test('ale and weizen plans: maximum is the end-of-fermentation temperature, not bottle conditioning', () => {
  const app = loadApp();
  app.loadStyle('weizen');
  const y = app.json('fermCalc().y');
  assert.equal(app.ev('planMaxTemp()'), y.t[1]);
  app.loadStyle('pale');
  assert.equal(app.ev('planMaxTemp()'), app.ev('fermCalc().y.t[1]'));
});

test('fermCalc gives plausible ABV for every style', () => {
  const app = loadApp();
  for (const key of app.json('Object.keys(STYLES)')) {
    app.loadStyle(key);
    const f = app.json('fermCalc()'), rng = app.json(`ABV_RANGE.${key}`);
    assert.ok(f.fgSg > 1 && f.fgSg < f.sg, key);
    assert.ok(f.abv >= rng[0] - 1 && f.abv <= rng[1] + 1, `${key}: ${f.abv.toFixed(2)} vs ${rng}`);
  }
});

test('attEff: lower mash temperature means higher attenuation, clamped to 60–92 %', () => {
  const app = loadApp();
  app.loadStyle('helles');
  app.ev(`state.mash=[[62,60,'Maltose']];`); const dry = app.ev('attEff({att:80})');
  app.ev(`state.mash=[[72,60,'Verzuckerung']];`); const sweet = app.ev('attEff({att:80})');
  assert.ok(dry > sweet);
  assert.equal(app.ev('attEff({att:99})'), 92);
});

test('attEff weights all saccharification rests by duration (reference values)', () => {
  const app = loadApp();
  app.loadStyle('helles');
  app.ev(`state.mash=[[63,45,'a'],[72,20,'b'],[78,10,'Abmaischen']];`);
  assert.ok(Math.abs(app.ev('effMashTemp()') - (63 * 45 + 72 * 20) / 65) < 1e-9, 'mash-out at 78 °C does not count');
  assert.ok(Math.abs(app.ev('attEff({att:82})') - (82 + (66.5 - (63 * 45 + 72 * 20) / 65) * 0.75)) < 1e-9);
  app.ev(`state.mash=[[66.5,60,'x']];`);
  assert.equal(app.ev('attEff({att:82})'), 82, 'manufacturer value applies at the reference temperature');
  app.ev(`state.mash=[[58,90,'x']];`);
  assert.equal(app.ev('attEff({att:82})'), 87, 'adjustment capped at +5');
  app.ev(`state.mash=[[45,15,'Ferula'],[78,10,'Abmaischen']];`);
  assert.equal(app.ev('attEff({att:82})'), 82, 'no saccharification rest -> no adjustment');
});

test('every style default lands in its alcohol range (no red ABV tile)', () => {
  const app = loadApp();
  for (const key of app.json('Object.keys(STYLES)')) {
    app.loadStyle(key);
    const abv = app.ev('fermCalc().abv'), r = app.json(`ABV_RANGE.${key}`);
    assert.ok(abv >= r[0] - 0.2 && abv <= r[1] + 0.2, `${key}: ${abv.toFixed(2)} vs ${r}`);
  }
});

test('fermPlan returns rows [day, °C, text] for every style', () => {
  const app = loadApp();
  for (const key of app.json('Object.keys(STYLES)')) {
    app.loadStyle(key);
    const rows = app.json(`fermPlan(FSTYLE.${key}.p, fermCalc().y, state.hops.filter(h=>h.type==='dh'))`);
    assert.ok(rows.length >= 3, key);
    rows.forEach(r => { assert.equal(r.length, 3); assert.ok(Number.isFinite(r[1]), `${key} ${r}`); });
  }
});
