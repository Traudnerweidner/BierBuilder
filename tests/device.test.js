'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

const close = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;

test('default device is the Grainfather G30 with the previous fixed values', () => {
  const app = loadApp();
  const D = app.json('state.device');
  assert.equal(D.id, 'g30');
  assert.deepEqual([D.maxKg, D.mashRatio, D.grainAbs, D.evap], [8, 3, 0.96, 3.5]);
});

test('waterVols with G30 equals the former hard-coded formula', () => {
  const app = loadApp();
  app.loadStyle('helles');
  app.ev('calc()');
  const v = app.json('waterVols(5)');
  const boil = app.ev('boilMinutes()');
  assert.ok(close(v.mashL, 15));
  assert.ok(close(v.totalL, 23 + 1.5 + 3.5 * boil / 60 + 0.96 * 5));
});

test('waterVols follows the device parameters', () => {
  const app = loadApp();
  app.loadStyle('helles'); app.ev('calc()');
  const before = app.json('waterVols(5)');
  app.ev('state.device.evap=5; state.device.mashRatio=4; state.device.grainAbs=1;');
  const after = app.json('waterVols(5)');
  const boil = app.ev('boilMinutes()');
  assert.ok(close(after.mashL, 20));
  assert.ok(close(after.totalL - before.totalL, 1.5 * boil / 60 + 0.04 * 5));
});

test('every device profile is complete and consistent', () => {
  const app = loadApp();
  const devices = app.json('DEVICES'), fields = app.json('DEVICE_FIELDS');
  assert.ok(devices[app.ev('DEFAULT_DEVICE')]);
  for (const [id, d] of Object.entries(devices)) {
    assert.equal(typeof d.n, 'string', id);
    for (const [k, , , [lo, hi]] of fields) assert.ok(typeof d[k] === 'number' && d[k] >= lo && d[k] <= hi, `${id}.${k}=${d[k]}`);
    for (const [k] of app.json('DEVICE_FLAGS')) assert.equal(typeof d[k], 'boolean', `${id}.${k}`);
    assert.equal(typeof d.basket, 'string', `${id}.basket`);
    assert.ok(d.vol <= d.maxVol, `${id}.vol`);
    assert.ok(d.strikeLo <= d.strikeHi, `${id}.strike`);
  }
});

test('sanitizeDevice: unknown profile -> default, values clamped, junk ignored', () => {
  const app = loadApp();
  assert.equal(app.ev(`sanitizeDevice({id:'nope'}).id`), 'g30');
  assert.equal(app.ev(`sanitizeDevice(null).id`), 'g30');
  assert.equal(app.ev(`sanitizeDevice({id:'__proto__'}).id`), 'g30');
  const d = app.json(`sanitizeDevice({id:'g40',evap:999,maxKg:'<b>',grainAbs:true,mashRatio:'3.5'})`);
  assert.equal(d.id, 'g40');
  assert.equal(d.evap, 30);
  assert.equal(d.maxKg, app.ev('DEVICES.g40.maxKg'));
  assert.equal(d.grainAbs, app.ev('DEVICES.g40.grainAbs'));
  assert.equal(d.mashRatio, 3.5);
});

test('recipes without device (older versions) load as G30, with device keep it', () => {
  const app = loadApp();
  const base = { style: 'helles', grist: [{ id: 'pils', pct: 100 }], hops: [] };
  assert.equal(app.ev(`sanitizeSnapshot(${JSON.stringify(base)}).device.id`), 'g30');
  const s = { ...base, device: { id: 'braumeister20', evap: 1.8 } };
  const d = app.json(`sanitizeSnapshot(${JSON.stringify(s)}).device`);
  assert.equal(d.id, 'braumeister20');
  assert.equal(d.evap, 1.8);
});

test('snapshot contains the device', () => {
  const app = loadApp();
  app.loadStyle('helles');
  app.ev(`state.device=deviceParams('g40');`);
  assert.equal(app.ev('snapshot().device.id'), 'g40');
});

test('setDevice applies defaults, scales the batch and keeps the target IBU', () => {
  const app = loadApp();
  app.loadStyle('pale');
  app.ev('waterAuto()');
  const ibu0 = app.ev('totalIbu()');
  const hops0 = app.json('state.hops'), salts0 = app.json('state.water.salts');
  app.ev(`setDevice('g40')`);
  const f = app.ev('DEVICES.g40.vol') / 23;
  assert.equal(app.ev('state.device.id'), 'g40');
  assert.equal(+app.el('vol').value, app.ev('DEVICES.g40.vol'));
  assert.equal(+app.el('eff').value, app.ev('DEVICES.g40.eff'));
  const hops1 = app.json('state.hops');
  hops0.forEach((h, i) => { if (!h.auto) assert.equal(hops1[i].g, Math.round(h.g * f)); });
  Object.entries(salts0).forEach(([k, g]) => assert.ok(Math.abs(app.ev(`state.water.salts.${k}`) - g * f) <= 0.05 + 1e-9, k));
  assert.ok(Math.abs(app.ev('totalIbu()') - ibu0) < 2);
  assert.equal(JSON.parse(app.store.get('bierapp-device')).id, 'g40');
});

test('device preference is restored and sanitized', () => {
  const app = loadApp();
  app.store.set('bierapp-device', JSON.stringify({ id: 'biab', evap: 4.4 }));
  const d = app.json('loadDevicePref()');
  assert.equal(d.id, 'biab'); assert.equal(d.evap, 4.4);
  app.store.set('bierapp-device', '{kaputt');
  assert.equal(app.ev('loadDevicePref().id'), 'g30');
});

test('strikeHint: regulated devices use the offset, others the formula value', () => {
  const app = loadApp();
  assert.match(app.ev('strikeHint(65,72.3)'), /67–68 °C/);
  assert.match(app.ev('strikeHint(65,72.3)'), /Grainfather G30/);
  app.ev(`state.device=deviceParams('biab')`);
  assert.match(app.ev('strikeHint(65,72.3)'), /72\.3 °C/);
});

test('deviceName marks changed parameters', () => {
  const app = loadApp();
  assert.equal(app.ev('deviceName()'), 'Grainfather G30');
  app.ev('state.device.evap=4');
  assert.equal(app.ev('deviceName()'), 'Grainfather G30 (angepasst)');
});
