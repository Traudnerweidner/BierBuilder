'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

const app = loadApp();
const keys = app.json('Object.keys(STYLES)');

test('every style has an entry in all per-style tables', () => {
  for (const table of ['ABV_RANGE', 'HOPSTYLE', 'WSTYLE', 'FSTYLE', 'MASH']) {
    for (const k of keys) assert.ok(app.ev(`!!${table}[${JSON.stringify(k)}]`), `${table}.${k} missing`);
  }
});

test('all malts referenced by styles exist and have a pH value', () => {
  for (const id of app.json('Object.keys(MALTS)')) assert.ok(app.ev(`MALT_PH[${JSON.stringify(id)}]!=null`), `MALT_PH.${id}`);
  const refs = app.json('Object.values(STYLES).flatMap(s=>[...s.grist,...s.recipes.flatMap(r=>r.grist)].map(g=>g[0]))');
  refs.forEach(id => assert.ok(app.ev(`!!MALTS[${JSON.stringify(id)}]`), `malt ${id}`));
});

test('every malt is in exactly one dropdown group', () => {
  const ids = app.json('Object.keys(MALTS)');
  const grouped = app.json('MALT_GROUPS.flatMap(g=>g[1])');
  ids.forEach(id => assert.equal(grouped.filter(g => g === id).length, 1, `MALT_GROUPS ${id}`));
  grouped.forEach(id => assert.ok(ids.includes(id), `unknown malt ${id} in MALT_GROUPS`));
});

test('every hop is in exactly one dropdown group and has a plausible alpha value', () => {
  const ids = app.json('Object.keys(HOPS)');
  const grouped = app.json('HOP_GROUPS.flatMap(g=>g[1])');
  ids.forEach(id => assert.equal(grouped.filter(g => g === id).length, 1, `HOP_GROUPS ${id}`));
  grouped.forEach(id => assert.ok(ids.includes(id), `unknown hop ${id} in HOP_GROUPS`));
  ids.forEach(id => { const a = app.ev(`HOPS[${JSON.stringify(id)}].a`); assert.ok(a >= 0.1 && a <= 30, `alpha ${id}`); });
});

test('all hops and yeasts referenced by styles exist', () => {
  app.json('Object.values(HOPSTYLE).flatMap(h=>h.sched.map(x=>x[0]))')
    .forEach(id => assert.ok(app.ev(`!!HOPS[${JSON.stringify(id)}]`), `hop ${id}`));
  app.json('Object.values(FSTYLE).flatMap(f=>f.y)')
    .forEach(id => assert.ok(app.ev(`!!YEASTS[${JSON.stringify(id)}]`), `yeast ${id}`));
});

test('commercial beers reference existing styles', () => {
  const beers = app.json('BEERS');
  assert.ok(beers.length > 0);
  beers.forEach(b => assert.ok(keys.includes(b.style), `${b.name}: ${b.style}`));
});

test('commercial beers: no two entries produce the same recipe', () => {
  const beers = app.json('BEERS');
  const names = beers.flatMap(b => b.n.split(' / '));
  assert.equal(new Set(names).size, names.length, 'jeder Biername nur einmal');
  const seen = new Map();
  for (const b of beers) {
    const k = [b.style, b.abv, b.ebc, b.ibu].join('|');
    assert.ok(!seen.has(k), `${b.n} hat dieselben Werte wie ${seen.get(k)} – zu einem Eintrag 'A / B' zusammenlegen`);
    seen.set(k, b.n);
  }
});
