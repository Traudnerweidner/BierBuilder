'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

const full = () => loadApp({ full: true });

test('adjunct extract raises the calculated OG in kg mode', () => {
  const app = full();
  app.ev(`state.grist=[{id:'pils',kg:5,pct:100}]; state.adds=[]; render();`);
  const baseOg = app.ev('calc().og');
  app.ev(`state.adds=[{id:'zucker',g:5000,when:'boil',t:10}]; render();`);
  const r = app.json('calc()'), f = app.json('fermCalc()');
  assert.equal(r.addKg, 5);
  assert.ok(r.og > baseOg, `actual OG ${r.og} vs ${baseOg}`);
  assert.equal(f.og, r.og, 'fermentation uses the same effective OG');
  assert.ok(Number.isFinite(f.abv));
});

test('scale button subtracts fixed adjunct extract before scaling malt', () => {
  const app = full();
  app.ev(`setStyle('helles'); const r=calc(); state.grist.forEach((g,i)=>g.kg=r.parts[i].kg); state.free=true; state.adds=[{id:'zucker',g:500,when:'boil',t:10}]; applyMode(); render();`);
  app.el('scaleBtn').onclick();
  const og = app.ev('calc().og');
  assert.ok(Math.abs(og - 12) < 0.05, `scaled OG ${og}`);
  assert.equal(app.ev('state.adds[0].g'), 500, 'fixed adjunct amount is not scaled');
});

test('scale button refuses an unreachable target instead of creating negative malt', () => {
  const app = full();
  app.ev(`setStyle('helles'); const r=calc(); state.grist.forEach((g,i)=>g.kg=r.parts[i].kg); state.free=true; state.adds=[{id:'zucker',g:5000,when:'boil',t:10}]; applyMode(); render();`);
  const before = app.json('state.grist.map(g=>g.kg)');
  app.el('scaleBtn').onclick();
  assert.deepEqual(app.json('state.grist.map(g=>g.kg)'), before);
  assert.match(app.alerts.at(-1), /bereits mindestens/);
});

test('negative volume cannot create negative yeast or non-finite results', () => {
  const app = full();
  app.set('vol', '-5'); app.ev('render()');
  assert.equal(app.ev('batchVol()'), 0);
  assert.ok(app.ev('fermCalc().gTot') >= 0);
  assert.ok(app.ev('fermCalc().cells') >= 0);
  for (const expr of ['calc().og', 'calc().sg', 'calc().totalKg', 'calc().ebc', 'fermCalc().abv']) {
    assert.ok(app.ev(`Number.isFinite(${expr})`), expr);
  }
  assert.match(app.el('warnings').innerHTML, /Ausschlagmenge/);
  app.el('vol').onchange();
  assert.equal(+app.el('vol').value, 0, 'leaving the field normalizes the value');
});

test('extreme OG is clamped before the Plato formula can produce Infinity or NaN', () => {
  const app = full();
  app.ev('state.free=false');
  app.set('og', String(258.6 / 0.8796)); app.ev('render()');
  assert.equal(app.ev('calc().og'), 40);
  for (const expr of ['calc().sg', 'calc().totalKg', 'calc().ebc', 'fermCalc().fgSg', 'fermCalc().abv']) {
    assert.ok(app.ev(`Number.isFinite(${expr})`), expr);
  }
  app.el('og').onchange();
  assert.equal(+app.el('og').value, 40);
});

test('free-mode OG saturation is explicit instead of silently returning 40', () => {
  const app = full();
  app.ev(`state.free=true; state.grist=[{id:'pils',kg:20,pct:100}]; $('vol').value=10; $('loss').value=0; render();`);
  const r = app.json('calc()');
  assert.equal(r.og, 40);
  assert.equal(r.ogSaturated, true);
  assert.match(app.el('warnings').innerHTML, /Obergrenze/);
});

test('kg-based grist normalizes percentages and row masses match the total', () => {
  const app = full();
  app.ev(`state.grist=[{id:'pils',kg:4,pct:80},{id:'carahell',kg:1,pct:20},{id:'carapils',kg:2,pct:40}]; render();`);
  const r = app.json('calc()');
  const pct = r.parts.reduce((a, p) => a + p.g.pct, 0);
  const kg = r.parts.reduce((a, p) => a + p.kg, 0);
  assert.ok(Math.abs(pct - 100) < 1e-9, `percentage sum ${pct}`);
  assert.ok(Math.abs(kg - r.totalKg) < 1e-9, `kg sum ${kg} vs total ${r.totalKg}`);
  r.parts.forEach(p => assert.equal(p.kg, p.g.kg));
});

test('empty free recipe loads style defaults when changing to a styled recipe', () => {
  const app = full();
  app.ev(`state.free=true; setStyle('eigen'); setStyle('helles');`);
  const r = app.json('calc()');
  assert.equal(app.ev('state.free'), true);
  assert.ok(r.totalKg > 1, `total kg ${r.totalKg}`);
  assert.ok(r.og > 11 && r.og < 13, `OG ${r.og}`);
  assert.ok(app.json('state.grist').every(g => g.kg > 0));
});
