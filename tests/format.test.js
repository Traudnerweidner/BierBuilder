'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

const app = loadApp();

test('plato2sg: 12 °P ≈ SG 1.048', () => {
  assert.ok(Math.abs(app.ev('plato2sg(12)') - 1.0484) < 0.0005);
  assert.equal(app.ev('plato2sg(0)'), 1);
});

test('sg_to_plato is the inverse of plato2sg (5–22 °P)', () => {
  for (let p = 5; p <= 22; p++) {
    const back = app.ev(`sg_to_plato(plato2sg(${p}))`);
    assert.ok(Math.abs(back - p) < 0.1, `${p} °P -> ${back}`);
  }
});

test('esc escapes all HTML-special characters including quotes', () => {
  assert.equal(app.ev(`esc('<a href="x" title=\\'y\\'>&</a>')`), '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;');
  assert.equal(app.ev('esc(42)'), '42');
});
