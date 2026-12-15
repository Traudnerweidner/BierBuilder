'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

test('sheetHtml escapes recipe name and mash step names', () => {
  const app = loadApp({ fields: { rName: '<script>alert(1)</script>' } });
  app.loadStyle('helles');
  app.ev(`state.fCo2=5; state.mash=[[63,45,'<img src=x onerror=alert(2)>'],[78,10,'Abmaischen']];`);
  const html = app.ev('sheetHtml()');
  assert.ok(!html.includes('<script>alert(1)'));
  assert.ok(!html.includes('<img src=x'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('&lt;img src=x onerror=alert(2)&gt;'));
});
