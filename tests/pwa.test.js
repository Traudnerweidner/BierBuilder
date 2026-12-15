'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { indexScripts, loadApp, ROOT } = require('./helpers/load');
const { DIST_FILES } = require('../scripts/dist');

const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const swFiles = () => {
  const src = read('sw.js');
  return [...src.match(/const FILES=\[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
};

test('service worker caches every page, script and asset (and only existing files)', () => {
  const files = swFiles();
  for (const f of indexScripts()) assert.ok(files.includes(f), `sw.js FILES fehlt ${f}`);
  for (const f of DIST_FILES.filter(f => !fs.statSync(path.join(ROOT, f)).isDirectory() && !['.htaccess', 'sw.js'].includes(f))) {
    assert.ok(files.includes(f), `sw.js FILES fehlt ${f}`);
  }
  assert.ok(files.includes('css/style.css'));
  for (const f of files.filter(f => f !== './')) assert.ok(fs.existsSync(path.join(ROOT, f)), `${f} existiert nicht`);
});

test('manifest is valid and linked; icons exist', () => {
  const man = JSON.parse(read('manifest.webmanifest'));
  assert.equal(man.display, 'standalone');
  assert.equal(man.start_url, './index.html');
  assert.ok(man.icons.length >= 1);
  for (const i of man.icons) assert.ok(fs.existsSync(path.join(ROOT, i.src)), i.src);
  assert.ok(man.icons.some(i => i.purpose === 'maskable'));
  const html = read('index.html');
  assert.match(html, /<link rel="manifest" href="manifest\.webmanifest">/);
  assert.match(html, /<meta name="theme-color"/);
  assert.match(read('.htaccess'), /AddType application\/manifest\+json \.webmanifest/);
});

test('service worker is registered only over https or localhost', () => {
  const app = loadApp({ full: true });
  assert.equal(app.ev('offlineSupported()'), false, 'no serviceWorker in test sandbox');
  let registered = null;
  app.ctx.navigator.serviceWorker = { register: f => { registered = f; return Promise.resolve(); } };
  app.ctx.location.protocol = 'file:'; app.ctx.location.hostname = '';
  app.ev('initOffline()');
  assert.equal(registered, null, 'file:// -> no registration');
  app.ctx.location.protocol = 'https:'; app.ctx.location.hostname = 'brau.example';
  app.ev('initOffline()');
  assert.equal(registered, 'sw.js');
  app.ctx.location.protocol = 'http:'; app.ctx.location.hostname = 'localhost';
  assert.equal(app.ev('offlineSupported()'), true);
});
