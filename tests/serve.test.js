'use strict';
// Prueft den lokalen Testserver (scripts/serve.js): gleiche Header wie die .htaccess, nur Upload-Dateien.
const test = require('node:test');
const assert = require('node:assert');
const { createServer, readHtaccessHeaders } = require('../scripts/serve');

async function withServer(fn) {
  const server = createServer();
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  try { await fn(base); } finally { await new Promise(r => server.close(r)); }
}

test('serve: headers come from the active lines of .htaccess', () => {
  const h = readHtaccessHeaders();
  assert.match(h['Content-Security-Policy'], /script-src 'self'/);
  assert.equal(h['X-Content-Type-Options'], 'nosniff');
  assert.equal(h['Strict-Transport-Security'], undefined, 'commented-out HSTS must not be used');
});

test('serve: delivers the app with security headers and correct types', async () => {
  await withServer(async base => {
    const r = await fetch(`${base}/`);
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type'), /^text\/html/);
    assert.match(r.headers.get('content-security-policy'), /default-src 'self'/);
    assert.equal(r.headers.get('x-frame-options'), 'DENY');
    for (const [f, type] of [['sw.js', /javascript/], ['css/style.css', /css/], ['manifest.webmanifest', /manifest/]]) {
      const x = await fetch(`${base}/${f}`);
      assert.equal(x.status, 200, f);
      assert.match(x.headers.get('content-type'), type, f);
    }
  });
});

test('serve: developer files and path tricks give 404', async () => {
  await withServer(async base => {
    for (const f of ['README.md', 'package.json', '.htaccess', '.git/config', 'tests/app.test.js', 'scripts/serve.js',
      'docs/architektur.html', 'js/%2e%2e/package.json', 'js/..%2fpackage.json', 'nope.html']) {
      const r = await fetch(`${base}/${f}`);
      assert.equal(r.status, 404, f);
    }
  });
});
