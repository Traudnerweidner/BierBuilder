'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

const full = () => loadApp({ full: true });

test('Morey colour uses malt colour in °Lovibond (reference value)', () => {
  const app = loadApp();
  app.ev(`state.free=true; state.grist=[{id:'pils',pct:100,kg:5}];`);
  app.set('vol', 23); app.set('loss', 1.5);
  const lov = (3.5 / 1.97 + 0.76) / 1.3546, mcu = 5 * 2.20462 * lov / (24.5 / 3.78541);
  const ebc = 1.4922 * Math.pow(mcu, 0.6859) * 1.97;
  assert.ok(Math.abs(app.ev('calc().ebc') - ebc) < 1e-6);
  app.ev(`state.grist=[{id:'pale',pct:95,kg:4.75},{id:'carafa',pct:5,kg:0.25}];`);
  const lovC = (1150 / 1.97 + 0.76) / 1.3546;
  assert.ok(lovC < 1150 / 1.97, 'dark malts count less than with SRM');
});

test('every default grist and every template fits its own style', () => {
  const app = full();
  for (const k of app.json('Object.keys(STYLES).filter(k=>!STYLES[k].none)')) {
    const s = app.json(`STYLES.${k}`);
    for (const [name, g] of [['Standard', s.grist], ...s.recipes.map(r => [r.n, r.grist])]) {
      assert.equal(g.reduce((a, x) => a + x[1], 0), 100, `${k}/${name}: sum`);
      app.ev(`state.style='${k}'; state.free=false; $('og').value=STYLES.${k}.og[2];
        loadGrist(${JSON.stringify(g)}.map(x=>{ const d=STYLES.${k}.grist.find(y=>y[0]===x[0])||[]; return [x[0],x[1],d[2],d[3]]; }));`);
      const ebc = app.ev('calc().ebc');
      assert.ok(ebc >= s.ebc[0] && ebc <= s.ebc[1], `${k}/${name}: ${ebc.toFixed(1)} EBC vs ${s.ebc}`);
      const bad = app.json(`state.grist.map(x=>[x.id,stCheck(x.id,x.pct,STYLES.${k})]).filter(x=>['high','low','odd'].includes(x[1].st)).map(x=>x[0]+': '+x[1].txt)`);
      assert.deepEqual(bad, [], `${k}/${name}`);
    }
  }
});

test('ale plans: warm bottle conditioning before cold maturation, ready time includes it', () => {
  const app = loadApp();
  app.loadStyle('pale');
  const sch = app.json(`fermSchedule('ale_dh',fermCalc().y,state.hops.filter(h=>h.type==='dh'))`);
  const n = sch.rows.length, cond = sch.rows[n - 2], mat = sch.rows[n - 1];
  assert.equal(cond[1], 20); assert.match(cond[2], /Flaschengärung/);
  assert.ok(mat[1] < 10); assert.match(mat[2], /Reifung/);
  const L = app.json('LAGER.pale.d'), bottled = 14;
  assert.deepEqual(sch.ready, { min: bottled + 14 + L[0], max: bottled + 14 + L[1] });
  assert.deepEqual(app.json('readyInfo()'), sch.ready);
});

test('lager plans: lagering, then bottling with warm conditioning', () => {
  const app = loadApp();
  app.loadStyle('helles');
  const sch = app.json(`fermSchedule('lager',fermCalc().y,[])`);
  const n = sch.rows.length;
  assert.match(sch.rows[n - 2][2], /^Lagerung/);
  assert.equal(sch.rows[n - 1][1], 20);
  assert.match(sch.rows[n - 1][2], /Abfüllen mit Zucker, Flaschengärung/);
  const L = app.json('LAGER.helles.d');
  assert.equal(sch.ready.max - sch.ready.min, L[1] - L[0]);
  assert.ok(sch.ready.min >= 13 + L[0] + 14);
});

test('weizen plan keeps its built-in bottle conditioning (no double row)', () => {
  const app = loadApp();
  app.loadStyle('weizen');
  const rows = app.json(`fermPlan('weizen',fermCalc().y,[])`);
  assert.equal(rows.filter(r => /Flaschengärung/.test(r[2])).length, 1);
});
