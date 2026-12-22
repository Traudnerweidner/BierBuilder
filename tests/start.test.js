'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadApp, ROOT } = require('./helpers/load');

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const section = id => {
  const a = html.indexOf(`<section class="panel" id="tab-${id}">`);
  return html.slice(a, html.indexOf('</section>', a));
};

test('Start: device, two visible ways and load+import at the end', () => {
  const tabs = [...html.matchAll(/data-tab="([a-z]+)"/g)].map(m => m[1]);
  assert.deepEqual(tabs, ['start', 'rezept', 'wasser', 'maischen', 'brautag', 'einkauf', 'braukasten', 'sudbuch']);
  const s = section('start');
  assert.match(s, /<h2>Braugerät<\/h2>/);
  assert.match(s, /id="device"/);
  assert.match(s, /<h2>Rezept beginnen<\/h2>/);
  assert.equal((s.match(/class="card"/g) || []).length, 2, 'one card for the device, one window for starting');
  assert.match(s, /id="startOwn"/);
  assert.match(s, /id="startStylePane"/);
  assert.match(s, /id="ownGo"/);
  assert.match(s, /id="startStyleGo"/);
  assert.match(s, /Selbst gestalten/);
  assert.match(s, /Mit Stilwerten starten/);
  assert.doesNotMatch(s, /id="startMode"|id="startTemplates"|id="cloneBox"|id="cbGo"|id="cbBeer"|data-start=/);
  assert.equal((s.match(/<select id="startStyle">/g) || []).length, 1);
  assert.match(s, /komplett leeren Rezept/);
  const saved = s.indexOf('Oder: gespeichertes Rezept öffnen');
  assert.ok(saved > s.indexOf('id="startOwn"') && saved > s.indexOf('id="startStylePane"'), 'load/import is at the end');
  for (const id of ['startList', 'startLoad', 'startImport']) assert.match(s, new RegExp(`id="${id}"`));
  assert.doesNotMatch(section('rezept'), /id="cloneBox"|id="device"/);
  assert.match(section('rezept'), /<h2>Hefe<\/h2>[\s\S]*id="fYeast"/, 'yeast is chosen in the recipe');
  assert.doesNotMatch(section('maischen'), /id="fYeast"/);
});

test('every tab has an intro and every section heading a short description', () => {
  for (const id of ['start', 'rezept', 'wasser', 'maischen', 'brautag', 'einkauf', 'braukasten', 'sudbuch']) {
    assert.match(section(id), /<p class="intro">/, `intro in ${id}`);
  }
  const h2 = [...html.matchAll(/<h2>([^<]+)<\/h2>\s*\n(.*)/g)].filter(m => !/Braukasten/.test(m[1]));
  assert.ok(h2.length >= 9);
  h2.forEach(m => assert.match(m[2], /class="sect-desc"/, `description after "${m[1]}"`));
  const tools = section('braukasten');
  const summaries = (tools.match(/<summary>/g) || []).length, descs = (tools.match(/<\/summary>\s*\n\s*<p class="sect-desc">/g) || []).length;
  assert.equal(descs, summaries, 'every calculator has a description');
});

test('style start without a selected style leaves the current recipe untouched', () => {
  const app = loadApp({ full: true });
  const before = app.ev('JSON.stringify(snapshot())');
  let asked = 0;
  app.ctx.confirm = () => { asked++; return true; };
  app.el('startStyle').value = '';
  app.el('startStyleGo').onclick();
  assert.equal(asked, 0, 'invalid start never asks to replace the recipe');
  assert.equal(app.ev('JSON.stringify(snapshot())'), before);
  assert.match(app.el('startStyleInfo').textContent, /Wähle einen Bierstil/);
});

test('style start loads only the standard grist, never a recipe variant', () => {
  const app = loadApp({ full: true });
  app.set('startStyle', 'helles'); app.ev('renderStartStyleInfo()');
  assert.match(app.el('startStyleInfo').textContent, /Helles Lager: Stammwürze 11–13 °P/);
  assert.equal(app.el('startWithMalt').checked, true, 'malt is included by default');
  assert.equal(app.el('startWithHops').checked, true, 'hops are included by default');
  app.set('startStyle', 'pils'); app.el('startStyleGo').onclick();
  assert.equal(app.ev('state.style'), 'pils');
  assert.ok(app.ev('state.hops.length') > 0, 'default start includes the style hops');
  const assertKgGrist = key => {
    const grist = app.json('state.grist');
    assert.deepEqual(grist.map(g => g.id), app.json(`STYLES.${key}.grist.map(g=>g[0])`));
    assert.ok(grist.every(g => g.kg > 0 && Math.abs(g.kg * 100 - Math.round(g.kg * 100)) < 1e-9), 'kg are rounded for editing');
    assert.ok(Math.abs(grist.reduce((sum, g) => sum + g.pct, 0) - 100) < 1e-9, 'percentages are normalized');
    const total = grist.reduce((sum, g) => sum + g.kg, 0);
    grist.forEach(g => assert.ok(Math.abs(g.pct - g.kg / total * 100) < 1e-9, 'percentages follow kg'));
  };
  assert.equal(app.ev('state.free'), true, 'style start uses the kg-first default');
  assertKgGrist('pils');
  assert.ok(app.json('STYLES.pils.recipes.length') > 0, 'test style has variants that must not be loaded');
  assert.equal(app.ev(`localStorage.getItem('bierapp-tab')`), 'rezept');
  assert.match(app.el('originInfo').textContent, /Stilstandard „Pils/);
  app.ev(`startWithStyle('stout')`);
  assertKgGrist('stout');
});

test('style start includes malt and hops independently', () => {
  const cases = [
    { malt: true, hops: true, suffix: '' },
    { malt: false, hops: true, suffix: ' (ohne Malz)' },
    { malt: true, hops: false, suffix: ' (ohne Hopfen)' },
    { malt: false, hops: false, suffix: ' (ohne Malz und Hopfen)' },
  ];
  for (const c of cases) {
    const app = loadApp({ full: true });
    app.set('startStyle', 'pils');
    app.el('startWithMalt').checked = c.malt;
    app.el('startWithHops').checked = c.hops;
    app.el('startStyleGo').onclick();
    assert.equal(app.ev('state.grist.length>0'), c.malt, `malt=${c.malt}`);
    assert.equal(app.ev('state.hops.length>0'), c.hops, `hops=${c.hops}`);
    assert.equal(app.ev('state.style'), 'pils');
    assert.equal(app.el('originInfo').textContent, `Gestartet mit: Stilstandard „Pils“${c.suffix}.`);
  }
});

test('omitting malt and hops keeps other style values and recalculates water and draft', () => {
  const app = loadApp({ full: true });
  app.set('startStyle', 'gose');
  app.el('startWithMalt').checked = false;
  app.el('startWithHops').checked = false;
  app.ev('state.draftOn=true');
  app.el('startStyleGo').onclick();
  assert.equal(app.ev('state.grist.length'), 0);
  assert.equal(app.ev('state.hops.length'), 0);
  assert.equal(app.ev('state.adds.length'), app.json('STYLES.gose.adds.length'));
  assert.equal(app.ev('state.yeast'), 0);
  assert.equal(app.ev('state.mash'), null);
  assert.equal(app.ev('state.water.ph'), app.json('WSTYLE.gose.ph'));
  assert.equal(app.json('waterCalc().kg'), 0);
  assert.deepEqual(app.json('waterCalc().vol'), app.json('waterVols(0)'));
  const draft = JSON.parse(app.store.get('bierapp-entwurf'));
  assert.equal(draft.grist.length, 0);
  assert.equal(draft.hops.length, 0);
  assert.equal(draft.adds.length, app.json('STYLES.gose.adds.length'));
  for (const id of ['summary', 'wOut', 'mashOut', 'shopOut']) {
    assert.doesNotMatch(app.el(id).innerHTML, /NaN|Infinity|undefined/, id);
  }
});

test('Selbst gestalten: completely empty recipe without style, everything still renders', () => {
  const app = loadApp({ full: true });
  app.ev('startOwn()');
  assert.equal(app.ev('state.style'), 'eigen');
  assert.equal(app.ev('isNoStyle(state.style)'), true);
  assert.equal(app.ev('state.grist.length'), 0);
  assert.equal(app.ev('state.hops.length'), 0);
  assert.equal(app.el('og').readOnly, true);
  assert.match(app.el('originInfo').textContent, /leerem Rezept/);
  assert.equal(app.ev(`localStorage.getItem('bierapp-tab')`), 'rezept');
  assert.match(app.el('warnings').innerHTML, /Leeres Rezept/);
  assert.match(app.el('ibuSummary').innerHTML, /Noch keine Hopfengaben/);
  assert.equal(app.el('ogRange').textContent, '');
  for (const id of ['summary', 'colorInfo', 'mashOut', 'wOut', 'yInfo', 'fInfo', 'shopOut']) {
    assert.doesNotMatch(app.el(id).innerHTML, /NaN|Infinity|undefined/, id);
  }
  assert.doesNotMatch(app.el('summary').innerHTML, /Stil \d/, 'no style ranges');
  assert.doesNotMatch(app.ev('sheetHtml()'), /NaN|Infinity/);
});

test('Selbst gestalten: adding malts and hops works with kg and no style check', () => {
  const app = loadApp({ full: true });
  app.ev('startOwn()');
  app.ev(`state.grist.push({id:'pale',pct:0,kg:4}); state.grist.push({id:'caramuench',pct:0,kg:1}); render();`);
  const r = app.json('calc()');
  assert.equal(r.parts[0].g.pct, 80);
  assert.ok(r.totalKg > 3 && r.ebc > 10);
  assert.match(app.el('gristCheck').innerHTML, /keinen Stil-Check/);
  app.ev(`state.hops.push({id:'magnum',a:13,type:'boil',t:60,g:20,auto:false}); render();`);
  assert.match(app.el('ibuSummary').innerHTML, /IBU/);
  assert.doesNotMatch(app.el('ibuSummary').innerHTML, /Stil \d/);
  app.ev('startOwn()');
  assert.equal(app.el('og').readOnly, true);
  assert.equal(app.ev('state.grist.length'), 0);
});

test('Selbst gestalten: fermentation plan follows the chosen yeast', () => {
  const app = loadApp({ full: true });
  app.ev('startOwn(false)');
  assert.equal(app.ev('fermProfile(fermCalc().y)'), 'ale');
  const lagerIdx = app.ev(`FSTYLE.eigen.y.indexOf('w3470')`);
  app.ev(`state.yeast=${lagerIdx}; state.fTemp=null; render();`);
  assert.equal(app.ev('fermProfile(fermCalc().y)'), 'lager');
  assert.match(app.el('fPlan').innerHTML, /Lagerung/);
});

test('empty recipe can be saved, loaded and imported', () => {
  const app = loadApp({ full: true });
  app.ev('startOwn(false)');
  const snap = app.ev('JSON.stringify(snapshot())');
  app.ev(`startWithStyle('pils')`);
  app.ev(`applySnapshot(${snap})`);
  assert.equal(app.ev('state.style'), 'eigen');
  assert.equal(app.ev('state.grist.length'), 0);
  assert.throws(() => app.ev(`sanitizeSnapshot({style:'helles',grist:[],hops:[]})`), 'normal styles still need a grist');
});

test('load from the Start window and the saved-recipe list there', () => {
  const app = loadApp({ full: true });
  app.ev(`startWithStyle('pils')`);
  app.store.set('brau-rezepte-g30', JSON.stringify({ 'Mein Pils': JSON.parse(app.ev('JSON.stringify(snapshot())')) }));
  app.ev(`startWithStyle('stout'); refreshList();`);
  assert.ok(app.el('startList').options.some(o => o.value === 'Mein Pils'));
  app.el('startList').value = 'Mein Pils';
  app.el('startLoad').onclick();
  assert.equal(app.ev('state.style'), 'pils');
  assert.equal(app.el('rName').value, 'Mein Pils');
  assert.match(app.el('originInfo').textContent, /gespeichertem Rezept „Mein Pils“/);
  app.store.delete('brau-rezepte-g30'); app.ev('refreshList()');
  assert.match(app.el('startList').options.at(-1).text, /noch keine gespeicherten Rezepte/);
});

test('both creation ways are visible without a preset mode', () => {
  const app = loadApp({ full: true });
  assert.equal(app.ev('typeof setStartMode'), 'undefined');
  assert.notEqual(app.el('startOwn').style.display, 'none');
  assert.notEqual(app.el('startStylePane').style.display, 'none');
});

test('starting asks only when the current recipe was changed', () => {
  const app = loadApp({ full: true });
  let asked = 0;
  app.ctx.confirm = () => { asked++; return false; };
  app.ev(`startWithStyle('pils')`);
  assert.equal(asked, 0); assert.equal(app.ev('state.style'), 'pils');
  app.ev('state.hops[0].auto=false; state.hops[0].g+=5; render();');
  app.ev('startOwn(false)');
  assert.equal(asked, 1); assert.equal(app.ev('state.style'), 'pils', 'declined -> nothing replaced');
  app.ctx.confirm = () => { asked++; return true; };
  app.ev('startOwn(false)');
  assert.equal(app.ev('state.style'), 'eigen');
});

test('style dropdown in Rezept also asks when the recipe was changed', () => {
  const app = loadApp({ full: true });
  app.ctx.confirm = () => false;
  app.ev('state.hops[0].auto=false; state.hops[0].g+=5; render();');
  app.el('style').value = 'stout';
  app.el('style').onchange({ target: app.el('style') });
  assert.equal(app.ev('state.style'), 'helles');
  assert.equal(app.el('style').value, 'helles', 'selection is reset');
});

test('first visit opens the Start tab', () => {
  const app = loadApp({ full: true });
  assert.equal(app.ev(`localStorage.getItem('bierapp-tab')`), 'start');
});

test('nav: header hides when scrolling down and returns when scrolling up (mobile)', () => {
  const app = loadApp({ full: true });
  const d = (y, last, h) => app.ev(`navHideDecision(${y},${last},${h})`);
  assert.equal(d(30, 0, 80), false, 'near the top the header is always shown');
  assert.equal(d(400, 300, 80), true, 'scrolling down hides it');
  assert.equal(d(300, 400, 80), false, 'scrolling up shows it again');
  assert.equal(d(403, 400, 80), null, 'tiny movements change nothing');
  const css = fs.readFileSync(path.join(ROOT, 'css/style.css'), 'utf8');
  assert.match(css, /@media \(max-width:760px\)\{[^@]*\.topbar\.nav-hidden\{transform:translateY\(-100%\)\}/,
    'hiding only applies on narrow screens');
});
