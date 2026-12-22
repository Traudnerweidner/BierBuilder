'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadApp, indexScripts, ROOT } = require('./helpers/load');

test('index.html references only existing scripts, main.js last', () => {
  const files = indexScripts();
  files.forEach(f => assert.ok(fs.existsSync(path.join(ROOT, f)), f));
  assert.equal(files[files.length - 1], 'js/main.js');
});

test('the whole app starts and renders without errors (G30 default)', () => {
  const app = loadApp({ full: true });
  assert.equal(app.ev('state.style'), 'helles');
  assert.equal(app.ev('state.device.id'), 'g30');
  assert.equal(String(app.el('vol').value), '23');
  assert.match(app.el('mashOut').innerHTML, /Grainfather G30/);
  assert.equal(app.alerts.length, 0);
});

test('every device and every style renders without errors', () => {
  const app = loadApp({ full: true });
  for (const id of app.json('Object.keys(DEVICES)')) {
    app.ev(`setDevice(${JSON.stringify(id)})`);
    for (const key of app.json('Object.keys(STYLES)')) {
      assert.doesNotThrow(() => app.ev(`setStyle(${JSON.stringify(key)})`), `${id}/${key}`);
    }
    assert.match(app.el('mashOut').innerHTML, new RegExp(app.ev(`DEVICES[${JSON.stringify(id)}].n`).replace(/[()]/g, '\\$&')));
  }
});

test('grist warning uses the device limit', () => {
  const app = loadApp({ full: true });
  app.ev(`setDevice('braumeister20'); setStyle('bock'); state.grist.forEach(g=>g.kg=20); render();`);
  assert.match(app.el('warnings').innerHTML, /Speidel Braumeister 20 L/);
  app.ev(`setDevice('g70'); state.grist.forEach(g=>g.kg=1);`); app.set('vol', 20); app.ev('render()');
  assert.doesNotMatch(app.el('warnings').innerHTML, /Schüttung über/);
});

test('saved recipe round trip restores the device', () => {
  const app = loadApp({ full: true });
  app.ev(`setDevice('g40'); setStyle('pils');`);
  const snap = app.ev('JSON.stringify(snapshot())');
  app.ev(`setDevice('g30');`);
  app.ev(`applySnapshot(${snap})`);
  assert.equal(app.ev('state.device.id'), 'g40');
  assert.equal(app.ev('state.style'), 'pils');
});
