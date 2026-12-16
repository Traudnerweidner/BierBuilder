'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { buildDist } = require('../scripts/dist');
const { indexScripts, ROOT } = require('./helpers/load');

const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('dist contains exactly the files for the web space', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'bierapp-dist-'));
  try {
    buildDist(out);
    for (const f of ['index.html', 'impressum.html', 'datenschutz.html', 'favicon.svg', '.htaccess', 'css/style.css', ...indexScripts()]) {
      assert.ok(fs.existsSync(path.join(out, f)), `missing ${f}`);
    }
    for (const f of ['tests', 'docs', 'scripts', 'README.md', 'package.json']) {
      assert.ok(!fs.existsSync(path.join(out, f)), `should not be deployed: ${f}`);
    }
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
});

test('dist refuses dangerous target folders', () => {
  assert.throws(() => buildDist(ROOT), /Projekt/);
  assert.throws(() => buildDist(path.dirname(ROOT)), /Projekt/);
  assert.throws(() => buildDist(path.join(ROOT, 'js', 'out')), /Quellordner/);
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'bierapp-dist-'));
  try {
    fs.writeFileSync(path.join(out, 'wichtig.txt'), 'x');
    assert.throws(() => buildDist(out), /fremde Dateien/);
    assert.ok(fs.existsSync(path.join(out, 'wichtig.txt')));
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
});

test('deployed pages work with the CSP (no inline scripts or event handlers)', () => {
  const pages = ['index.html', 'impressum.html', 'datenschutz.html'];
  for (const p of pages) {
    const html = read(p);
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i, `${p}: inline <script>`);
    assert.doesNotMatch(html, /\son[a-z]+\s*=/i, `${p}: inline event handler`);
    assert.doesNotMatch(html, /javascript:/i, p);
  }
  for (const f of indexScripts()) {
    const src = read(f);
    assert.doesNotMatch(src, /<[a-z][^>]*\son[a-z]+=["']/i, `${f}: generated inline event handler`);
    assert.doesNotMatch(src, /\beval\(|new Function\(/, `${f}: eval`);
  }
});

test('.htaccess sets HTTPS redirect and a strict CSP', () => {
  const ht = read('.htaccess');
  assert.match(ht, /RewriteRule \^ https:\/\/%\{HTTP_HOST\}/);
  const csp = ht.match(/Content-Security-Policy "([^"]+)"/)[1];
  assert.match(csp, /script-src 'self';/);
  assert.doesNotMatch(csp, /unsafe-eval/);
  // Service Worker braucht fetch() auf die eigene Adresse, fremde Server bleiben gesperrt
  assert.match(csp, /connect-src 'self';/);
  assert.match(ht, /X-Content-Type-Options "nosniff"/);
  assert.match(ht, /Options -Indexes/);
});

test('privacy policy describes a German host only (no US transfer)', () => {
  const ds = read('datenschutz.html');
  assert.doesNotMatch(ds, /GitHub|Variante [AB]|USA/);
  assert.match(ds, /Server stehen in Deutschland/);
  assert.match(ds, /Art\. 28 DSGVO/);
});

const { fillLegal, checkLegal } = require('../scripts/dist');
const LEGAL = {
  name: 'Erika <Muster>', strasse: 'Hauptstr. 1', plzOrt: '91325 Adelsdorf', email: 'erika@example.de',
  telefon: '', hoster: 'Beispiel Hosting GmbH, Musterweg 2, 12345 Musterstadt',
  logs: 'Die Server-Logdateien werden nach 7 Tagen automatisch gelöscht.',
};

test('legal pages in the repo are templates (personal data only via rechtstexte.local.json)', () => {
  for (const p of ['impressum.html', 'datenschutz.html']) {
    assert.match(read(p), /class="ph" data-ph="name"/, `${p} must keep its placeholders`);
  }
  assert.match(read('.gitignore'), /^rechtstexte\.local\.json$/m, 'local legal data must be ignored by git');
  const example = JSON.parse(read('docs/rechtstexte.beispiel.json'));
  assert.doesNotThrow(() => checkLegal(example));
});

test('dist fills the legal pages from the local data and leaves the sources untouched', () => {
  const before = ['impressum.html', 'datenschutz.html'].map(read);
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'bierapp-dist-'));
  try {
    const r = buildDist(out, LEGAL);
    assert.deepEqual(r.open, [], 'no placeholders or note boxes left');
    const imp = fs.readFileSync(path.join(out, 'impressum.html'), 'utf8');
    const ds = fs.readFileSync(path.join(out, 'datenschutz.html'), 'utf8');
    assert.match(imp, /Erika &lt;Muster&gt;<br>/, 'values are HTML-escaped');
    assert.match(imp, /© 2026 Erika &lt;Muster&gt;/);
    assert.doesNotMatch(imp, /Telefon:/, 'empty phone removes the line');
    assert.doesNotMatch(imp + ds, /AUSFUELLEN|data-ph|note-box/);
    assert.match(ds, /Beispiel Hosting GmbH, Musterweg 2/);
    assert.match(ds, /nach 7 Tagen automatisch gelöscht/);
    assert.deepEqual(['impressum.html', 'datenschutz.html'].map(read), before, 'sources unchanged');
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
});

test('dist without local data keeps placeholders and reports them; incomplete data is refused', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'bierapp-dist-'));
  try {
    assert.deepEqual(buildDist(out, null).open, ['impressum.html', 'datenschutz.html']);
    assert.throws(() => buildDist(out, { ...LEGAL, hoster: '' }), /fehlende Angaben: hoster/);
    assert.throws(() => checkLegal({ ...LEGAL, name: '[Vorname Nachname]' }), /fehlende Angaben: name/);
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
  assert.match(fillLegal(read('impressum.html'), { ...LEGAL, telefon: '0911 123' }), /Telefon: 0911 123/);
});
