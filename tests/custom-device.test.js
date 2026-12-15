'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

const full = () => loadApp({ full: true });

test('G30 keeps all former hard-coded values (water, brew-day times, ramp, bottling)', () => {
  const app = full();
  const ph = app.json('brewdayPhases(mashPlan())');
  assert.deepEqual(ph.filter(p => p.n !== 'Maischen' && p.n !== 'Kochen').map(p => p.min), [40, 45, 25, Math.max(0, ...app.json('mashPlan().wpHops').map(h => h.t), 15) + 30]);
  assert.equal(ph[2].n, 'Läutern & Nachguss');
  assert.equal(app.ev(`mashSeries([[62,30,'a'],[72,20,'b']]).total`), 30 + 10 + 20);
  assert.equal(app.ev('carbInfo().bottleL'), 22.5);
});

test('no-sparge device: all water is mash water, report and brew sheet say so', () => {
  const app = full();
  app.ev(`setDevice('biab')`);
  const v = app.json('waterVols(5)');
  assert.equal(v.spargeL, 0);
  assert.equal(v.mashL, v.totalL);
  assert.match(app.el('mashOut').innerHTML, /Läutern \(ohne Nachguss\)/);
  assert.match(app.el('mashOut').innerHTML, /Maischebeutel herausheben/);
  assert.match(app.ev('sheetHtml()'), /ohne Nachguss/);
});

test('dead space adds water, ramp rate and fermenter loss are used', () => {
  const app = full();
  const before = app.ev('waterVols(5).totalL');
  app.ev(`state.device.deadL=2; state.device.rampRate=0.5; state.device.fermLoss=1.5;`);
  assert.ok(Math.abs(app.ev('waterVols(5).totalL') - before - 2) < 1e-9);
  assert.equal(app.ev(`mashSeries([[62,30,'a'],[72,20,'b']]).total`), 30 + 20 + 20);
  assert.equal(app.ev('carbInfo().bottleL'), 21.5);
});

test('brew-day times come from the device', () => {
  const app = full();
  app.ev(`Object.assign(state.device,{heatMin:60,lauterMin:70,boilHeatMin:35,coolMin:50})`);
  const ph = app.json('brewdayPhases(mashPlan())');
  assert.equal(ph[0].min, 60); assert.equal(ph[2].min, 70); assert.equal(ph[3].min, 35);
  assert.ok(ph[5].min >= 65);
});

test('mash water is capped at the total water with sparging', () => {
  const app = full();
  app.ev('state.device.mashRatio=10;');
  const v = app.json('waterVols(8)');
  assert.ok(v.mashL <= v.totalL + 1e-9);
  assert.ok(v.spargeL >= 0);
});

test('create, rename, persist and delete a custom device', () => {
  const app = full();
  app.ev('state.device.evap=2.7;');
  app.set('devName', 'Meine Anlage');
  app.el('devSave').onclick();
  const id = app.ev('state.device.id');
  assert.match(id, /^c/);
  assert.equal(app.ev('deviceName()'), 'Meine Anlage');
  assert.equal(app.ev('state.device.evap'), 2.7);
  const stored = JSON.parse(app.store.get('bierapp-devices'));
  assert.equal(stored.length, 1); assert.equal(stored[0].name, 'Meine Anlage');
  app.set('devName', 'Garage');
  app.el('devName').onchange({ target: app.el('devName') });
  assert.equal(JSON.parse(app.store.get('bierapp-devices'))[0].name, 'Garage');
  app.el('dev_evap').value = '3.3';
  app.el('dev_evap').onchange({ target: app.el('dev_evap') });
  assert.equal(JSON.parse(app.store.get('bierapp-devices'))[0].evap, 3.3, 'edits are saved to the custom device');
  app.el('dev_sparge').checked = false;
  app.el('dev_sparge').onchange({ target: app.el('dev_sparge') });
  assert.equal(JSON.parse(app.store.get('bierapp-devices'))[0].sparge, false);

  const app2 = loadApp({ full: true });
  app2.store.set('bierapp-devices', app.store.get('bierapp-devices'));
  app2.store.set('bierapp-device', app.store.get('bierapp-device'));
  app2.ev('initDevice()');
  assert.equal(app2.ev('deviceName()'), 'Garage');
  assert.equal(app2.ev('state.device.sparge'), false);

  app.el('devDelete').onclick();
  assert.equal(app.ev('state.device.id'), 'g30');
  assert.equal(JSON.parse(app.store.get('bierapp-devices')).length, 0);
});

test('switching to a custom device applies its start values', () => {
  const app = full();
  app.ev(`state.device.vol=30; state.device.eff=68;`);
  app.set('devName', 'Groß'); app.el('devSave').onclick();
  const id = app.ev('state.device.id');
  app.ev(`setDevice('g30')`);
  assert.equal(String(app.el('vol').value), '23');
  app.ev(`setDevice(${JSON.stringify(id)})`);
  assert.equal(String(app.el('vol').value), '30');
  assert.equal(String(app.el('eff').value), '68');
});

test('recipe with a foreign custom device is imported and the device adopted', () => {
  const app = full();
  const snap = { style: 'helles', grist: [{ id: 'pils', pct: 100 }], hops: [],
    device: { id: 'cfremd1', name: 'Anlage von Max', evap: 2.2, sparge: false, maxKg: 7 } };
  app.ev(`applySnapshot(${JSON.stringify(snap)})`);
  assert.equal(app.ev('deviceName()'), 'Anlage von Max');
  assert.equal(app.ev('state.device.sparge'), false);
  assert.equal(app.ev(`state.customDevices.filter(d=>d.id==='cfremd1').length`), 1);
  app.ev(`applySnapshot(${JSON.stringify(snap)})`);
  assert.equal(app.ev(`state.customDevices.filter(d=>d.id==='cfremd1').length`), 1, 'not added twice');
});

test('custom device names and container names are escaped everywhere', () => {
  const app = full();
  app.ev(`state.device={...state.device,id:'cxss',name:'<img src=x onerror=alert(1)>',basket:'<b>x</b>',maxKg:0.5}; render();`);
  for (const html of [app.el('mashOut').innerHTML, app.el('warnings').innerHTML, app.ev('sheetHtml()'), app.el('mashInfo').innerHTML]) {
    assert.doesNotMatch(html, /<img src=x/);
    assert.doesNotMatch(html, /<b>x<\/b>/);
  }
});

test('sanitizeDevice: custom ids, names, flags, basket and strike order', () => {
  const app = full();
  const d = app.json(`sanitizeDevice({id:'cabc',name:'  '+'x'.repeat(60),sparge:'ja',regulated:false,basket:'Korb',strikeLo:4,strikeHi:1})`);
  assert.equal(d.id, 'cabc'); assert.equal(d.name.length, 40);
  assert.equal(d.sparge, true, 'non-boolean flag ignored');
  assert.equal(d.regulated, false);
  assert.equal(d.basket, 'Korb');
  assert.deepEqual([d.strikeLo, d.strikeHi], [1, 4]);
  assert.equal(app.ev(`sanitizeDevice({id:'g30',name:'Fake'}).name`), 'Grainfather G30', 'profile names cannot be overridden');
  assert.equal(app.ev(`isCustomDeviceId('g30')`), false);
  assert.equal(app.ev(`isCustomDeviceId('c<script>')`), false);
});

test('corrupt custom device storage is ignored', () => {
  const app = full();
  app.store.set('bierapp-devices', '{kaputt');
  assert.deepEqual(app.json('loadCustomDevices()'), []);
  app.store.set('bierapp-devices', JSON.stringify([{ id: 'c1', name: 'A' }, { id: 'c1', name: 'B' }, { id: 'g30' }, null]));
  assert.deepEqual(app.json('loadCustomDevices().map(d=>d.name)'), ['A']);
});
