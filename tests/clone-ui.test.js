'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

test('style is empty by default, templates ask for a style, generating requires it', () => {
  const app = loadApp({ full: true });
  assert.equal(app.el('startStyle').value, '');
  assert.equal(app.el('startStyle').options[0].value, '');
  assert.equal(app.el('startStyleInfo').textContent, '');
  app.set('cbAbv', 5); app.set('cbEbc', 10); app.set('cbIbu', 20);
  app.el('startStyle').onchange();
  app.el('cbGo').onclick();
  assert.match(app.el('cbOut').innerHTML, /Bitte einen Bierstil wählen/);
  assert.equal(app.ev('state.style'), 'helles', 'nothing was replaced');
});

test('choosing a style fills empty target fields and shows the templates', () => {
  const app = loadApp({ full: true });
  app.set('startStyle', 'pils'); app.set('cbAbv', ''); app.set('cbEbc', '12'); app.set('cbIbu', '');
  app.el('startStyle').onchange();
  const t = app.json(`styleTargets('pils')`);
  assert.equal(+app.el('cbAbv').value, t.abv);
  assert.equal(app.el('cbEbc').value, '12', 'filled values are kept');
  assert.equal(+app.el('cbIbu').value, t.ibu);
  assert.match(app.el('startStyleInfo').textContent, /^Pils: Stammwürze/);
});

test('choosing a known beer sets and locks the style for templates and target values', () => {
  const app = loadApp({ full: true });
  const b = app.json('BEERS[0]');
  app.set('cbName', b.n); app.el('cbName').oninput();
  assert.equal(app.el('startStyle').value, b.style);
  assert.equal(app.el('startStyle').disabled, true);
  assert.equal(+app.el('cbAbv').value, b.abv);
  assert.match(app.el('cbStyleHint').textContent, /automatisch aus der Bierliste/);
  assert.match(app.el('startStyleInfo').textContent, new RegExp(app.ev(`STYLES['${b.style}'].n`)));
});

test('typing an own beer name after a listed beer unlocks the style and clears its values', () => {
  const app = loadApp({ full: true });
  const b = app.json('BEERS[0]');
  app.set('cbName', b.n); app.el('cbName').oninput();
  app.set('cbName', 'Mein Hausbier'); app.el('cbName').oninput();
  assert.equal(app.el('startStyle').disabled, false);
  assert.equal(app.el('startStyle').value, '');
  assert.equal(app.el('cbAbv').value, '');
  assert.match(app.el('cbStyleHint').textContent, /nicht in der Liste/);
  app.set('cbAbv', '6.1');
  app.set('cbName', 'Mein Hausbier 2'); app.el('cbName').oninput();
  assert.equal(app.el('cbAbv').value, '6.1', 'own values are kept while typing');
});

test('target values work without a beer name (own targets)', () => {
  const app = loadApp({ full: true });
  app.set('startStyle', 'pale'); app.el('startStyle').onchange();
  app.set('cbAbv', 5.8); app.set('cbEbc', 18); app.set('cbIbu', 40);
  app.el('cbGo').onclick();
  assert.equal(app.ev('state.style'), 'pale');
  assert.match(app.el('cbOut').innerHTML, /Vorschlag für Eigene Zielwerte/);
  assert.doesNotMatch(app.el('cbOut').innerHTML, /kein Originalrezept der Brauerei/);
  assert.match(app.el('originInfo').textContent, /eigenen Zielwerten \(American Pale Ale\)/);
});

test('clone: unchanged recipe is replaced without asking, changed recipe asks first', () => {
  const app = loadApp({ full: true });
  let asked = 0;
  app.ctx.confirm = () => { asked++; return false; };
  app.set('cbName', 'Test'); app.el('cbName').oninput();
  app.set('startStyle', 'weizen'); app.set('cbAbv', 5.4); app.set('cbEbc', 10); app.set('cbIbu', 14);
  app.el('cbGo').onclick();
  assert.equal(asked, 0);
  assert.equal(app.ev('state.style'), 'weizen');
  assert.match(app.el('cbOut').innerHTML, /Vorschlag für Test/);
  assert.equal(app.el('cbNext').style.display, '');
  assert.match(app.el('originInfo').textContent, /Nachbau „Test“/);

  app.ev('state.grist[1].pct=7; render();');
  app.set('startStyle', 'pils'); app.set('cbAbv', 4.9); app.set('cbEbc', 6); app.set('cbIbu', 35);
  app.el('cbGo').onclick();
  assert.equal(asked, 1);
  assert.equal(app.ev('state.style'), 'weizen', 'cancel keeps the changed recipe');
});
