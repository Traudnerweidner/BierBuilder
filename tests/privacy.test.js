'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('./helpers/load');

const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
  const p = path.join(dir, e.name);
  if (e.isDirectory()) return ['node_modules', 'tests', '.git', 'dist'].includes(e.name) ? [] : walk(p);
  return /\.(html|css|js)$/.test(e.name) ? [p] : [];
});
const files = walk(ROOT);
const rel = f => path.relative(ROOT, f).replace(/\\/g, '/');

test('no external resources are loaded (as stated in datenschutz.html)', () => {
  const allowed = new Set(['http://www.w3.org/2000/svg']);
  for (const f of files) {
    const urls = (fs.readFileSync(f, 'utf8').match(/(https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}[^\s"'`)<]*/gi) || [])
      .filter(u => !allowed.has(u));
    assert.deepEqual(urls, [], rel(f));
  }
});

test('no cookies, no network APIs', () => {
  for (const f of files.filter(f => f.endsWith('.js'))) {
    const src = fs.readFileSync(f, 'utf8');
    const isSw = rel(f) === 'sw.js';
    for (const pat of [/document\.cookie/, /\bfetch\(/, /XMLHttpRequest/, /sendBeacon/, /WebSocket/, /indexedDB/, /sessionStorage/]) {
      if (isSw && String(pat) === String(/\bfetch\(/)) continue;
      assert.doesNotMatch(src, pat, `${rel(f)}: ${pat}`);
    }
  }
});

test('service worker only fetches from its own origin', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.match(sw, /origin!==self\.location\.origin\) return;/);
  assert.equal((sw.match(/\bfetch\(/g) || []).length, 1);
  const privacy = fs.readFileSync(path.join(ROOT, 'datenschutz.html'), 'utf8');
  const cache = sw.match(/const CACHE='([^']+)'/)[1];
  assert.match(privacy, new RegExp(`<code>${cache}</code>`), 'cache name documented');
});

test('localStorage keys match the list in datenschutz.html', () => {
  const declared = new Set(['brau-rezepte-g30', 'bierapp-device', 'bierapp-tab', 'bierapp-devices', 'bierapp-entwurf', 'bierapp-wasser', 'bierapp-lager', 'bierapp-theme', 'bierapp-brautag', 'bierapp-sudbuch']);
  const privacy = fs.readFileSync(path.join(ROOT, 'datenschutz.html'), 'utf8');
  declared.forEach(k => assert.match(privacy, new RegExp(`<code>${k}</code>`), k));
  const js = files.filter(f => f.endsWith('.js')).map(f => fs.readFileSync(f, 'utf8')).join('\n');
  const keys = new Set([...js.matchAll(/localStorage\.(?:setItem|getItem)\(\s*'([^']+)'/g)].map(m => m[1]));
  [...js.matchAll(/const \w*STORE\s*=\s*'([^']+)'/g)].forEach(m => keys.add(m[1]));
  assert.ok(keys.has('bierapp-devices'), 'detection of STORE constants works');
  keys.forEach(k => assert.ok(declared.has(k), `undeclared localStorage key ${k}`));
});

test('no third-party image files (logo is a self-drawn SVG)', () => {
  const imgs = fs.readdirSync(ROOT, { recursive: true }).filter(f => !/^(dist|node_modules|\.git)[\\/]/.test(f) && /\.(png|jpe?g|gif|webp|ico|bmp)$/i.test(f));
  assert.deepEqual(imgs, []);
  for (const f of files) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /geier\.png/, rel(f));
});

test('legal pages exist and are linked from every page', () => {
  for (const page of ['impressum.html', 'datenschutz.html']) assert.ok(fs.existsSync(path.join(ROOT, page)), page);
  for (const page of ['index.html', 'impressum.html', 'datenschutz.html']) {
    const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
    if (page !== 'impressum.html') assert.match(html, /href="impressum\.html"/, page);
    if (page !== 'datenschutz.html') assert.match(html, /href="datenschutz\.html"/, page);
  }
});
