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
  app.set('cbBeer', '0'); app.el('cbBeer').onchange();
  assert.equal(app.el('cbName').value, b.n, 'beer name is used for the suggestion');
  assert.equal(app.el('cbName').style.display, 'none', 'name field only for other beers');
  assert.equal(app.el('startStyle').value, b.style);
  assert.equal(app.el('startStyle').disabled, true);
  assert.equal(+app.el('cbAbv').value, b.abv);
  assert.match(app.el('cbStyleHint').textContent, /automatisch aus der Bierliste/);
  assert.match(app.el('startStyleInfo').textContent, new RegExp(app.ev(`STYLES['${b.style}'].n`)));
});

test('"Anderes Bier" after a listed beer unlocks the style, clears its values and shows the name field', () => {
  const app = loadApp({ full: true });
  app.set('cbBeer', '0'); app.el('cbBeer').onchange();
  app.set('cbBeer', 'own'); app.el('cbBeer').onchange();
  assert.equal(app.el('startStyle').disabled, false);
  assert.equal(app.el('startStyle').value, '');
  assert.equal(app.el('cbAbv').value, '');
  assert.equal(app.el('cbName').value, '');
  assert.equal(app.el('cbName').style.display, '');
  assert.match(app.el('cbStyleHint').textContent, /nicht in der Liste/);
  app.set('cbAbv', '6.1');
  app.set('cbBeer', ''); app.el('cbBeer').onchange();
  assert.equal(app.el('cbAbv').value, '6.1', 'own values are kept when no listed beer was involved');
  assert.equal(app.el('cbName').style.display, 'none');
});

test('beer list is grouped by style in style order, alphabetical inside, every beer exactly once', () => {
  const app = loadApp({ full: true });
  const groups = app.json('beerGroups()');
  const order = app.json('Object.keys(STYLES)');
  const keys = groups.map(g => g[0]);
  assert.deepEqual(keys, order.filter(k => keys.includes(k)), 'groups follow STYLES order');
  const ids = groups.flatMap(g => g[1]);
  assert.equal(ids.length, app.ev('BEERS.length'));
  assert.equal(new Set(ids).size, ids.length);
  for (const [k, list] of groups) {
    const names = list.map(i => app.ev(`BEERS[${i}].n`));
    assert.ok(list.every(i => app.ev(`BEERS[${i}].style`) === k), k);
    assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, 'de')), k);
  }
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
  app.set('cbBeer', 'own'); app.el('cbBeer').onchange(); app.set('cbName', 'Test');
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
