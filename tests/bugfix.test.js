'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

const full = () => loadApp({ full: true });

test('yeast starter shows growth (Braukaiser model)', () => {
  const app = full();
  Object.entries({ stV: 23, stP: 12, stR: 0.75, stC: 100, stAge: 1, stL: 1.5, stPl: 1 }).forEach(([k, v]) => app.set(k, v));
  app.ev('runTools()');
  assert.match(app.el('stOut').innerHTML, /ergibt ca\. <b>289 Mrd\.<\/b>/);
  app.set('stL', 3); app.ev('runTools()');
  assert.match(app.el('stOut').innerHTML, /ergibt ca\. <b>499 Mrd\.<\/b>/);
  app.set('stPl', 0.5); app.ev('runTools()');
  assert.match(app.el('stOut').innerHTML, /ergibt ca\. <b>289 Mrd\.<\/b>/);
});

test('changing the yeast keeps the CO2 target, changing the style resets it', () => {
  const app = full();
  app.ev('state.fCo2=6.2; render();');
  app.ev('state.yeast=1; state.fTemp=null; render();');
  assert.equal(app.ev('state.fCo2'), 6.2);
  assert.ok(app.ev('state.fTemp') !== null);
  app.ev(`setStyle('pils')`);
  assert.equal(app.ev('state.fCo2'), app.ev('FSTYLE.pils.co2'));
  app.ev(`state.fCo2=6.2; setStyle('pils')`);
  assert.equal(app.ev('state.fCo2'), app.ev('FSTYLE.pils.co2'));
});

test('empty fermentation temperature falls back to the yeast default instead of 0 °C', () => {
  const app = full();
  app.el('fTemp').value = '';
  app.el('fTemp').oninput({ target: app.el('fTemp') });
  assert.equal(app.ev('state.fTemp'), app.ev('fermCalc().tmpDefault'));
});

test('onPress fires on mousedown after committing the focused input, keyboard via click', () => {
  const app = full();
  let n = 0, blurred = 0;
  app.ev('document').activeElement = { blur: () => { blurred++; } };
  const btn = app.el('pressTest');
  app.ctx.__fn = () => { n++; };
  app.ev(`onPress($('pressTest'), ()=>__fn())`);
  btn.onmousedown({ button: 0, preventDefault() {} });
  assert.equal(n, 1); assert.equal(blurred, 1);
  btn.onclick({ detail: 1 });
  assert.equal(n, 1, 'mouse click must not fire twice');
  btn.onclick({ detail: 0 });
  assert.equal(n, 2, 'keyboard activation');
  btn.onmousedown({ button: 2, preventDefault() {} });
  assert.equal(n, 2, 'right click ignored');
});

test('bitter button never touches a dry-hop addition and works once a boil addition exists', () => {
  const app = full();
  app.ev(`state.hops=[{id:Object.keys(HOPS)[0],a:5,type:'dh',t:4,g:50}]; render();`);
  app.el('autoBtn').onclick();
  assert.equal(app.ev('state.hops[0].g'), 50);
  assert.equal(app.alerts.length, 1);
  app.ev(`state.hops.push({id:Object.keys(HOPS)[0],a:5,type:'boil',t:60,g:0});`);
  app.el('autoBtn').onclick();
  assert.equal(app.ev('state.hops[0].g'), 50);
  assert.ok(app.ev('state.hops[1].g') > 0);
});

test('negative malt share cannot produce NaN colour', () => {
  const app = full();
  app.ev('state.grist[1].pct=-30;');
  const r = app.json('calc()');
  assert.ok(Number.isFinite(r.ebc) && r.ebc >= 0);
});

test('lbOz never shows 16 oz', () => {
  const app = full();
  assert.equal(app.ev('lbOz(0.4535)'), '1 lb 0.0 oz');
  assert.equal(app.ev('lbOz(1)'), '2 lb 3.3 oz');
});

test('mash chart with zero total time has no NaN', () => {
  const app = full();
  assert.doesNotMatch(app.ev(`svgMash([[65,0,'x']])`), /NaN|Infinity/);
});

test('import keeps big batches, lager 0 and clamps mash temperatures like the editor', () => {
  const app = full();
  const base = { style: 'helles', grist: [{ id: 'pils', pct: 100, kg: 150 }], hops: [] };
  const s = app.json(`sanitizeSnapshot(${JSON.stringify({ ...base, vol: 150, lagerDays: 0, mash: [[95, 10, 'heiß'], [20, 5, 'kalt']] })})`);
  assert.equal(s.vol, 150);
  assert.equal(s.grist[0].kg, 150);
  assert.equal(s.lagerDays, null);
  assert.deepEqual(s.mash.map(r => r[0]), [80, 30]);
  assert.equal(app.ev(`sanitizeSnapshot(${JSON.stringify({ ...base, lagerDays: 0.5 })}).lagerDays`), 0.5);
});

test('"Sauermalz übernehmen" merges duplicate rows', () => {
  const app = full();
  app.ev(`state.grist.push({id:'sauer',pct:1},{id:'sauer',pct:2}); render();`);
  app.el('wApplySauer').onclick();
  assert.equal(app.ev(`state.grist.filter(g=>g.id==='sauer').length`), 1);
});

test('waterAuto with zero water volume stays finite', () => {
  const app = full();
  app.ev(`state.device.evap=0; state.device.grainAbs=0;`);
  app.set('vol', 0); app.set('loss', 0);
  app.ev('waterAuto()');
  Object.values(app.json('state.water.salts')).forEach(v => assert.ok(Number.isFinite(v)));
});

test('recipe name updates the brew-day view while typing', () => {
  const app = full();
  app.set('rName', 'Sommer-Helles');
  app.el('rName').oninput();
  assert.match(app.el('mashOut').innerHTML, /Sommer-Helles/);
});

test('evaporation "übernehmen" is clamped and saved; tool texts follow the device', () => {
  const app = full();
  Object.entries({ evV1: 100, evV2: 1, evT: 1 }).forEach(([k, v]) => app.set(k, v));
  app.ev('runTools()');
  app.el('evApply').onclick();
  assert.equal(app.ev('state.device.evap'), 30);
  assert.equal(JSON.parse(app.store.get('bierapp-device')).evap, 30);
  Object.entries({ skK: 5, skL: 15, skT: 65, skM: 20 }).forEach(([k, v]) => app.set(k, v));
  app.ev(`setDevice('biab')`);
  assert.match(app.el('skOut').innerHTML, /Topf/);
  assert.match(app.el('evOut').innerHTML, /Für Topf/);
});

test('alpha tool keeps the selected hop when another hop is deleted', () => {
  const app = full();
  app.ev(`setStyle('pale')`);
  assert.ok(app.ev('state.hops.length') >= 3);
  app.ev(`$('acSel')._hop=state.hops[2]; const h=state.hops[2]; state.hops.splice(0,1); renderAlpha(); globalThis.__h=h;`);
  assert.equal(app.ev(`state.hops[+$('acSel').value]===__h`), true);
});

test('free mode locks the OG field via CSS class, not a fixed inline colour (dark mode)', () => {
  const app = full();
  app.ev(`state.free=true; applyMode();`);
  assert.equal(app.el('og').readOnly, true);
  assert.ok(!app.el('og').style.background, 'no inline background');
  const css = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'css', 'style.css'), 'utf8');
  assert.match(css, /input\.locked\{[^}]*var\(--locked\)/);
  assert.match(css, /:root\[data-theme="dark"\]\{[^}]*--locked:/);
  assert.match(css, /:root\[data-theme="auto"\]\{[^}]*--locked:/);
});

test('Empfohlen range uses the same style range as the Stil-Check', () => {
  const app = full();
  app.ev(`setStyle('dunkel')`);
  const rg = app.json(`stRange('pils',STYLES.dunkel)`);
  if (rg) assert.match(app.ev(`stCheck('pils',${rg[0]},STYLES.dunkel).txt`), new RegExp(`${rg[0]}–${rg[1]}`));
});

test('draft: the current recipe survives a reload, broken drafts are ignored', () => {
  const app = full();
  app.ev(`startWithStyle('pils')`);
  app.set('rName', 'Mein Sud'); app.el('rName').oninput();
  app.ev('state.hops[1].g+=3; render();');
  const draft = app.store.get('bierapp-entwurf');
  assert.ok(draft, 'draft is written');
  const app2 = full();
  app2.store.set('bierapp-entwurf', draft);
  assert.equal(app2.ev('restoreDraft()'), true);
  assert.equal(app2.ev('state.style'), 'pils');
  assert.equal(app2.el('rName').value, 'Mein Sud');
  assert.match(app2.el('originInfo').textContent, /Stilstandard „Pils/);
  assert.deepEqual(app2.json('state.hops.map(h=>h.g)'), app.json('state.hops.map(h=>h.g)'));
  assert.equal(app2.ev('recipeChanged()'), true, 'unsaved changes are still detected');
  const app3 = full();
  app3.store.set('bierapp-entwurf', '{kaputt');
  assert.equal(app3.ev('restoreDraft()'), false);
  assert.equal(app3.ev('state.style'), 'helles');
  app3.store.set('bierapp-entwurf', JSON.stringify({ style: 'gibtsnicht', grist: [] }));
  assert.equal(app3.ev('restoreDraft()'), false);
  assert.equal(app3.ev('state.style'), 'helles');
});

test('saving under an existing name asks before overwriting', () => {
  const app = full();
  let asked = 0, answer = false;
  app.ctx.confirm = () => { asked++; return answer; };
  app.set('rName', 'Hausbier');
  app.el('rSave').onclick();
  assert.equal(asked, 0, 'new name: no question');
  app.ev(`setStyle('pils')`);
  app.el('rSave').onclick();
  assert.equal(asked, 1);
  assert.equal(JSON.parse(app.store.get('brau-rezepte-g30')).Hausbier.style, 'helles', 'declined -> old recipe kept');
  answer = true;
  app.el('rSave').onclick();
  assert.equal(JSON.parse(app.store.get('brau-rezepte-g30')).Hausbier.style, 'pils');
});

test('hop amounts stay as entered when other hops, OG or volume change; the IBU target is only a hint', () => {
  const app = full();
  const grams = () => app.json('state.hops.map(h=>h.g)');
  const g0 = grams();
  app.ev('state.hops[1].g+=40; render();');
  assert.deepEqual(grams(), [g0[0], g0[1] + 40], 'changing the aroma hop does not touch the bitter hop');
  for (const [id, v] of [['og', 13], ['vol', 30], ['wpTemp', 90]]) {
    app.set(id, v); app.el(id).oninput();
    assert.deepEqual(grams(), [g0[0], g0[1] + 40], id);
  }
  const html = app.el('ibuSummary').innerHTML;
  assert.match(html, /Zusatzinfo: Für \d+ IBU \(Mitte des Stilbereichs\) bräuchte die Bittergabe Magnum ca\. <b>\d+ g<\/b> statt \d+ g/);
  const mid = app.ev('targetIbu()');
  app.el('bitterApply').onclick({ detail: 0 });
  assert.ok(Math.abs(app.ev('totalIbu()') - mid) < 1.5, 'applied on click');
  assert.doesNotMatch(app.el('ibuSummary').innerHTML, /Zusatzinfo/, 'hint disappears when the target is met');
});

test('hint: target exceeded even without the bitter addition', () => {
  const app = full();
  app.ev(`state.hops[1].g=400; render();`);
  assert.match(app.el('ibuSummary').innerHTML, /Auch ohne die Bittergabe Magnum liegt die Bittere über/);
});

test('no hint without a style and without an own IBU target', () => {
  const app = full();
  app.ev(`startOwn(false); state.hops=[{id:'magnum',a:13,type:'boil',t:60,g:5}]; render();`);
  assert.doesNotMatch(app.el('ibuSummary').innerHTML, /Zusatzinfo/);
});

test('Bohemian floor-malted Pilsner also gets the 90 min boil', () => {
  const app = full();
  app.ev(`state.grist=[{id:'bohempils',pct:100}]; calc();`);
  assert.equal(app.ev('boilMinutes()'), 90);
});

test('loading a recipe does not change the preferred device', () => {
  const app = full();
  app.ev(`setDevice('g30')`);
  app.ev(`applySnapshot({style:'helles',grist:[{id:'pils',pct:100}],hops:[],device:{id:'g70'}})`);
  assert.equal(app.ev('state.device.id'), 'g70', 'the recipe uses its device');
  assert.equal(JSON.parse(app.store.get('bierapp-device')).id, 'g30', 'preference unchanged');
});

test('bottle size is used in report, brew sheet and priming tool', () => {
  const app = full();
  app.set('shBottle', '0.33'); app.el('shBottle').onchange();
  assert.match(app.el('mashOut').innerHTML, /pro 0,33-L-Flasche/);
  const sheet = app.ev('sheetHtml()');
  assert.doesNotMatch(sheet, /siehe Gärführung/);
  assert.match(sheet, /Haushaltszucker <b>\d+ g<\/b>/);
  assert.match(sheet, /0,33-L-Flasche/);
  Object.entries({ pmV: 20, pmC: 5, pmT: 20, pmS: 1 }).forEach(([k, v]) => app.set(k, v));
  app.ev('runTools()');
  assert.match(app.el('pmOut').innerHTML, /Pro Flasche \(0,33 L\)/);
});

test('starting a new recipe clears the undo history; saving keeps it', () => {
  const app = full();
  app.ev(`setStyle('pale')`);
  app.ev(`undoable('x',()=>{ state.hops.splice(1,1); render(); })`);
  app.set('rName', 'Test'); app.el('rSave').onclick();
  assert.equal(app.ev('state.undo.length'), 1, 'save keeps undo');
  app.ev(`startWithStyle('ipa')`);
  assert.equal(app.ev('state.undo.length'), 0);
  assert.equal(app.ev('undo()'), false);
  assert.equal(app.ev('state.style'), 'ipa');
});

test('empty recipe on a no-sparge device gives no mash pH instead of absurd values', () => {
  const app = full();
  app.ev(`setDevice('biab'); startOwn(false)`);
  assert.equal(app.ev('waterCalc().ph'), null);
  assert.doesNotMatch(app.el('wOut').innerHTML, /NaN|Infinity|\d{3,}\.\d\d<\/b>/);
  assert.doesNotMatch(app.ev('sheetHtml()'), /Maische-pH (NaN|\d{3,})/);
});

test('recipes named like Object.prototype members are saved and loaded', () => {
  const app = full();
  for (const name of ['__proto__', 'constructor']) {
    app.set('rName', name); app.el('rSave').onclick();
    assert.ok(Object.prototype.hasOwnProperty.call(JSON.parse(app.store.get('brau-rezepte-g30')), name), name);
    assert.equal(app.ev(`loadSavedRecipe(${JSON.stringify(name)})`), true, name);
  }
});

test('empty or out-of-range water and efficiency inputs are ignored or clamped', () => {
  const app = full();
  const ph = app.ev('state.water.ph');
  app.set('wPH', ''); app.el('wPH').oninput({ target: app.el('wPH') });
  assert.equal(app.ev('state.water.ph'), ph);
  app.set('wPH', '2'); app.el('wPH').oninput({ target: app.el('wPH') });
  assert.equal(app.ev('state.water.ph'), 4);
  app.set('wLac', '-5'); app.el('wLac').oninput({ target: app.el('wLac') });
  assert.equal(app.ev('state.water.lac'), 0);
  app.set('w_ca', '-10'); app.el('w_ca').oninput({ target: app.el('w_ca') });
  assert.equal(app.ev('state.water.ca'), 0);
  const kg = app.ev('calc().totalKg');
  app.set('eff', ''); app.el('eff').oninput();
  assert.ok(Math.abs(app.ev('calc().totalKg') - kg) < 0.01, 'empty efficiency falls back to the device value');
  app.el('eff').onchange({ target: app.el('eff') });
  assert.equal(+app.el('eff').value, app.ev('state.device.eff'));
});

test('shopping list: items marked as in stock can be unchecked and checked again', () => {
  const app = full();
  app.ev(`setStyle('pils')`);
  app.set('shStock', true);
  app.el('stockAdd').value = 'malt:pils'; app.set('stockAmt', 10); app.el('stockAddBtn').onclick();
  const key = app.ev(`(()=>{ const [t,items]=shopItems().find(([t])=>t.startsWith('Malz')); return t+'|'+items.find(x=>x.startsWith('✓ ')); })()`);
  const cbs = [];
  app.el('shopOut').querySelectorAll = () => cbs.splice(0);
  const toggle = checked => { const cb = { dataset: { k: key }, checked }; cbs.push(cb); app.ev('renderShop()'); cb.onchange(); };
  const isChecked = () => app.el('shopOut').innerHTML.includes(`data-k="${app.ev(`esc(${JSON.stringify(key)})`)}" checked`);
  app.ev('renderShop()');
  assert.ok(isChecked(), 'in stock = checked by default');
  toggle(false);
  assert.ok(!isChecked(), 'stays unchecked');
  toggle(true);
  assert.ok(isChecked(), 'can be checked again');
});

test('measured efficiency with an empty grist shows a hint instead of NaN', () => {
  const app = full();
  app.ev('startOwn(false)');
  app.set('meVal', 12); app.set('meVol', 23); app.set('meUnit', 'p');
  app.ev('measured()');
  assert.doesNotMatch(app.el('meOut').innerHTML, /NaN|Infinity/);
  assert.match(app.el('meOut').innerHTML, /Schüttung/);
});

test('empty batch volume with zero loss gives no NaN/Infinity in the brew day report', () => {
  const app = full();
  app.loadStyle('helles');
  app.set('vol', ''); app.set('loss', '0');
  const html = app.ev('reportHtml()');
  assert.doesNotMatch(html, /NaN|Infinity/, 'report must not contain NaN or Infinity');
});

test('svgBars never writes NaN or Infinity into SVG attributes', () => {
  const app = full();
  const svg = app.ev('svgBars([{l:"a",v:Infinity,t:"x"},{l:"b",v:NaN},{l:"c",v:5,t:"5.0"}])');
  assert.doesNotMatch(svg, /NaN|Infinity/);
  assert.match(svg, /<rect/);
});
