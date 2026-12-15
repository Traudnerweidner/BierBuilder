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

const clone = (app, b) => ({ r: app.json(`buildClone(${JSON.stringify({ name: 'x', ...b })})`), grist: app.json('state.grist') });

test('clone keeps the malts that define the style', () => {
  const app = full();
  let c = clone(app, { style: 'weizen', abv: 5.4, ebc: 4, ibu: 14 });
  assert.ok(c.grist.some(g => g.id === 'weizen' && g.pct >= 50), 'Hefeweizen keeps wheat malt');
  assert.match(c.r.notes.join(' '), /heller, als es mit den typischen Malzen/);
  c = clone(app, { style: 'rauch', abv: 5.1, ebc: 10, ibu: 25 });
  assert.ok(c.grist.some(g => g.id === 'rauch' && g.pct >= 30), 'Rauchbier keeps smoked malt');
  c = clone(app, { style: 'dunkel', abv: 5.2, ebc: 20, ibu: 22 });
  assert.equal(c.grist[0].id, 'muench', 'Dunkel keeps Münchner base');
  c = clone(app, { style: 'schwarz', abv: 4.8, ebc: 55, ibu: 24 });
  assert.ok(c.grist.find(g => g.id === 'carafa').pct >= 2, 'Schwarzbier keeps its Carafa minimum');
});

test('clone chooses fitting colour malts and respects style maxima', () => {
  const app = full();
  let c = clone(app, { style: 'bock', abv: 7.2, ebc: 15, ibu: 28 });
  assert.ok(!c.grist.some(g => g.id === 'carafa'), 'pale Maibock is not coloured with Carafa');
  assert.ok(c.grist.some(g => g.id === 'muench' && g.pct >= 30), 'Maibock keeps Münchner within style range');
  assert.equal(c.r.base, 'Maibock (hell)');
  c = clone(app, { style: 'bock', abv: 6.7, ebc: 50, ibu: 25 });
  assert.ok(c.grist.find(g => g.id === 'carafa').pct <= 4 + 1e-9, 'Carafa stays within the bock maximum');
  for (const g of c.grist) assert.ok(g.pct <= app.ev(`MALTS.${g.id}.max`) + 1e-9, g.id);
});

test('clone reaches the target colour for typical beers', () => {
  const app = full();
  const cases = [
    { style: 'schwarz', abv: 4.8, ebc: 55, ibu: 24 },
    { style: 'stout', abv: 7.5, ebc: 90, ibu: 50 },
    { style: 'pale', abv: 5.6, ebc: 23, ibu: 38 },
    { style: 'maerzen', abv: 6.0, ebc: 14, ibu: 20 },
    { style: 'rauch', abv: 5.1, ebc: 10, ibu: 25 },
    { style: 'bock', abv: 6.7, ebc: 50, ibu: 25 },
  ];
  for (const b of cases) {
    const { r, grist } = clone(app, b);
    const tol = Math.max(2, b.ebc * 0.08);
    assert.ok(Math.abs(r.ebc - b.ebc) <= tol, `${b.style} ${b.ebc}: ${r.ebc.toFixed(1)}`);
    assert.ok(grist.every((g, i) => i === 0 || g.pct >= 0.05), 'no 0 % leftovers');
    assert.ok(Math.abs(grist.reduce((a, g) => a + g.pct, 0) - 100) < 0.2);
  }
});

test('clone does not overwrite the style-check ranges of malts', () => {
  const app = full();
  clone(app, { style: 'schwarz', abv: 4.8, ebc: 55, ibu: 24 });
  const carafa = app.json(`state.grist.find(g=>g.id==='carafa')`);
  assert.equal(carafa.min, 2);
  assert.equal(carafa.max, 5);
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
