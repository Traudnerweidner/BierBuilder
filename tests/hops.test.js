'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

const app = loadApp();

test('tinsethIbu matches a hand-calculated reference value', () => {
  const ibu = app.ev('tinsethIbu(5,30,25,1.050,60)');
  assert.ok(Math.abs(ibu - 13.84) < 0.05, `ibu ${ibu}`);
  assert.equal(app.ev('tinsethIbu(5,30,25,1.050,0)'), 0);
});

test('wpFactor interpolates between the support points', () => {
  assert.equal(app.ev('wpFactor(100)'), 1);
  assert.equal(app.ev('wpFactor(120)'), 1);
  assert.ok(Math.abs(app.ev('wpFactor(85)') - 0.45) < 1e-9);
  assert.equal(app.ev('wpFactor(60)'), 0.05);
  assert.equal(app.ev('wpFactor(20)'), 0.05);
});

test('dry hop gives no IBU, pellets add 10 %', () => {
  app.set('pellet', false);
  const base = app.ev(`ibuOne({type:'boil',a:5,g:30,t:60},1.050,25)`);
  app.set('pellet', true);
  const pel = app.ev(`ibuOne({type:'boil',a:5,g:30,t:60},1.050,25)`);
  assert.ok(Math.abs(pel / base - 1.1) < 1e-9);
  assert.equal(app.ev(`ibuOne({type:'dh',a:5,g:100,t:3},1.050,25)`), 0);
});

test('style templates: the bitter addition hits the middle of the style IBU range (or 0 g if others exceed it)', () => {
  const a = loadApp();
  for (const key of a.json('Object.keys(STYLES)')) {
    a.loadStyle(key);
    const bi = a.ev(`HOPSTYLE.${key}.sched.findIndex(x=>x[3]==null)`);
    if (bi < 0) continue;
    const rng = a.json(`HOPSTYLE.${key}.ibu`), target = (rng[0] + rng[1]) / 2, tot = a.ev('totalIbu()');
    const g = a.ev(`state.hops[${bi}].g`);
    if (g === 0) assert.ok(tot >= target - 2, `${key}: ${tot.toFixed(1)} vs ${target}`);
    else assert.ok(Math.abs(tot - target) < 2, `${key}: ${tot.toFixed(1)} vs ${target}`);
    assert.ok(g >= 0);
    assert.ok(!a.ev('state.hops.some(h=>"auto" in h)'), `${key}: no auto flag any more`);
  }
});

test('autoBitter (one-shot) respects an explicit ibuTarget', () => {
  const a = loadApp();
  a.loadStyle('pale');
  a.ev('state.ibuTarget=50; autoBitter();');
  assert.ok(Math.abs(a.ev('totalIbu()') - 50) < 2);
});

test('bitter addition = longest boil addition, else first wort, else whirlpool', () => {
  const a = loadApp();
  a.ev(`state.hops=[{id:'citra',a:12,type:'dh',t:4,g:50},{id:'cascade',a:6,type:'wp',t:20,g:30}]`);
  assert.equal(a.ev('bitterHopIndex()'), 1);
  a.ev(`state.hops.push({id:'magnum',a:13,type:'fwh',t:60,g:10})`);
  assert.equal(a.ev('bitterHopIndex()'), 2);
  a.ev(`state.hops.push({id:'saaz',a:3.5,type:'boil',t:10,g:20},{id:'magnum',a:13,type:'boil',t:60,g:15})`);
  assert.equal(a.ev('bitterHopIndex()'), 4);
  a.ev(`state.hops=[{id:'citra',a:12,type:'dh',t:4,g:50}]`);
  assert.equal(a.ev('bitterHopIndex()'), -1);
  assert.equal(a.ev('autoBitter()'), false);
  assert.equal(a.ev('state.hops[0].g'), 50, 'dry hop is never touched');
});

test('own boil time: overrides the 60/90 suggestion, is clamped and resets on style change', () => {
  const a = loadApp();
  a.loadStyle('pils');
  assert.equal(a.ev('boilMinutes()'), 90);
  a.ev('state.boil=75');
  assert.equal(a.ev('boilMinutes()'), 75);
  assert.equal(a.ev('autoBoilMinutes()'), 90);
  a.ev('state.boil=5');
  assert.equal(a.ev('boilMinutes()'), 15);
  a.ev('state.boil=0');
  assert.equal(a.ev('boilMinutes()'), 90);
  a.ev('state.boil=75; setStyle("pale")');
  assert.equal(a.ev('state.boil'), null);
  assert.equal(a.ev('boilMinutes()'), 60);
});

test('a boil addition longer than the boil time counts from the start of the boil', () => {
  const a = loadApp();
  a.loadStyle('pale');
  a.ev('state.boil=60');
  const at60 = a.ev(`ibuOne({type:'boil',a:5,g:30,t:60},1.050,25)`);
  assert.equal(a.ev(`ibuOne({type:'boil',a:5,g:30,t:90},1.050,25)`), at60);
  assert.equal(a.ev(`hopTooLong({type:'boil',t:90})`), true);
  assert.equal(a.ev(`hopTooLong({type:'boil',t:60})`), false);
  a.ev('state.boil=90');
  assert.ok(a.ev(`ibuOne({type:'boil',a:5,g:30,t:90},1.050,25)`) > at60);
  assert.equal(a.ev(`hopTooLong({type:'boil',t:90})`), false);
});
