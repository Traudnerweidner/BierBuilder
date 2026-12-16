'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

const full = () => loadApp({ full: true });

test('sugar raises OG in free mode and replaces malt in style mode', () => {
  const app = full();
  app.ev(`startOwn(true); state.grist=[{id:'pils',pct:100,kg:5}]; render();`);
  const og0 = app.ev('calc().og');
  app.ev(`state.adds=[{id:'zucker',g:500,when:'boil',t:10}]; render();`);
  const og1 = app.ev('calc().og');
  const expect = 0.5 / (24.5 * 1.05) * 100;
  assert.ok(og1 - og0 > expect * 0.8 && og1 - og0 < expect * 1.2, `${og0} -> ${og1}`);
  const app2 = full();
  app2.ev(`setStyle('helles')`);
  const kg0 = app2.ev('calc().totalKg');
  app2.ev(`state.adds=[{id:'zucker',g:500,when:'boil',t:10}]; render();`);
  assert.equal(+app2.ev('calc().og').toFixed(1), 12, 'OG stays the style target');
  assert.ok(app2.ev('calc().totalKg') < kg0 - 0.5, 'less malt needed');
});

test('fermentability: sugar dries out, lactose stays sweet', () => {
  const app = full();
  app.ev(`setStyle('helles')`);
  const base = app.json('fermCalc()');
  app.ev(`state.adds=[{id:'dextrose',g:800,when:'boil',t:10}]; render();`);
  const sug = app.json('fermCalc()');
  assert.ok(sug.fgP < base.fgP && sug.attAll > base.att, 'sugar ferments completely');
  app.ev(`state.adds=[{id:'laktose',g:800,when:'boil',t:10}]; render();`);
  const lac = app.json('fermCalc()');
  assert.ok(lac.fgP > base.fgP + 0.5 && lac.abv < base.abv, 'lactose is unfermentable');
  app.ev(`state.adds=[{id:'koriander',g:20,when:'boil',t:5}]; render();`);
  assert.ok(Math.abs(app.ev('fermCalc().fgP') - base.fgP) < 1e-9, 'spices add no extract');
  app.ev(`state.adds=[{id:'candidunkel',g:1000,when:'boil',t:10}]; render();`);
  assert.ok(app.ev('calc().ebc') > app.ev('(()=>{ state.adds=[]; return calc().ebc; })()') + 3, 'dark candi syrup adds colour');
});

test('adjunct table, report, brew sheet and shopping list show the additions', () => {
  const app = full();
  app.ev(`setStyle('witbier')`);
  assert.deepEqual(app.json('state.adds.map(a=>a.id)'), ['koriander', 'orangebitter']);
  assert.match(app.el('mashOut').innerHTML, /Koriandersamen/);
  assert.match(app.ev('sheetHtml()'), /Koriandersamen/);
  assert.match(app.ev('shopText()'), /Zucker, Frucht & Gewürze[\s\S]*Koriandersamen/);
  app.el('addAdj').value = 'honig'; app.el('addAdj').onchange();
  assert.equal(app.ev(`state.adds.at(-1).when`), 'ferm');
  assert.match(app.el('addsInfo').innerHTML, /gemessen wird dort/);
  assert.match(app.el('fNotes').innerHTML, /Honig/);
});

test('new styles: notes, default additions and sour yeast', () => {
  const app = full();
  app.ev(`setStyle('tripel')`);
  assert.ok(app.ev(`state.adds.some(a=>a.id==='candihell')`));
  assert.match(app.el('styleNote').textContent, /Kandiszucker/);
  app.ev(`setStyle('berliner')`);
  assert.equal(app.ev('fermCalc().yk'), 'philly');
  assert.match(app.el('yInfo').innerHTML, /Milchsäure/);
  app.ev(`setStyle('helles')`);
  assert.equal(app.el('styleNote').style.display, 'none');
});

test('yeast selection is grouped (bottom/top fermenting), values stay the style index', () => {
  const app = full();
  const groups = app.json(`(()=>{ const out=[], sel={innerHTML:'',appendChild(og){ out.push({l:og.label,o:og.kids}); }};
    const ce=document.createElement; document.createElement=()=>({label:'',kids:[],appendChild(o){ this.kids.push([o.text,o.value]); }});
    fillYeastSelect(sel,FSTYLE.eigen.y); document.createElement=ce; return out; })()`);
  assert.deepEqual(groups.map(g => g.l), ['Untergärig (trocken)', 'Untergärig (flüssig)', 'Obergärig (trocken)', 'Obergärig (flüssig)']);
  const all = groups.flatMap(g => g.o);
  assert.equal(all.length, app.ev('FSTYLE.eigen.y.length'));
  assert.deepEqual(all.map(o => o[1]).sort((a, b) => a - b), all.map((_, i) => i));
  assert.match(all.find(o => o[1] === 0)[0], /US-05 \(Vorschlag\)/);
  for (const g of groups) for (const [, i] of g.o) {
    const ty = app.ev(`YEASTS[FSTYLE.eigen.y[${i}]].ty`);
    assert.equal(/^Untergärig/.test(g.l), ty === 'lager', `${g.l}: index ${i}`);
  }
});

test('liquid yeast is dosed in packs, not grams', () => {
  const app = full();
  app.ev(`setStyle('pils'); state.yeast=FSTYLE.pils.y.indexOf('wy2000'); render();`);
  const f = app.json('fermCalc()');
  assert.equal(f.liq, true);
  assert.equal(f.packs, Math.ceil(f.cells / 100));
  assert.match(app.el('yInfo').innerHTML, /Packung/);
  assert.match(app.ev('shopText()'), /Packung(en)? Flüssighefe/);
  assert.doesNotMatch(app.ev('shopText()'), /11,5 g Päckchen/);
});

test('first wort hopping, hop forms and no-chill change the bitterness', () => {
  const app = full();
  const one = h => app.ev(`ibuOne(${JSON.stringify(h)},1.048,24.5)`);
  const b60 = one({ type: 'boil', a: 10, g: 20, t: 60, form: 'pellet' });
  const fwh = one({ type: 'fwh', a: 10, g: 20, t: 0, form: 'pellet' });
  assert.ok(fwh > b60 * 1.08, 'FWH > 60 min boil');
  assert.ok(Math.abs(one({ type: 'boil', a: 10, g: 20, t: 60, form: 'leaf' }) * 1.1 - b60) < 1e-9, 'pellets +10 % over leaf');
  const late = one({ type: 'boil', a: 10, g: 20, t: 5, form: 'pellet' });
  app.ev('state.noChill=true');
  assert.ok(one({ type: 'boil', a: 10, g: 20, t: 5, form: 'pellet' }) > late * 2, 'no-chill boosts late additions');
  assert.equal(app.ev(`hopOilUl('citra',10,'dh',3,'cryo',80,false)/hopOilUl('citra',10,'dh',3,'pellet',80,false)`), 2, 'cryo has twice the oil');
});

test('hop oil comparison: Helles < Pale Ale < IPA < NEIPA, with uncertainty note', () => {
  const app = full();
  const ref = Object.fromEntries(app.json('oilReference().map(r=>[r.k,r.ulL])'));
  assert.ok(ref.helles < ref.pale && ref.pale < ref.ipa && ref.ipa < ref.neipa, JSON.stringify(ref));
  app.ev(`setStyle('neipa')`);
  const a = app.json('hopAroma()');
  assert.ok(a.ulL > 50);
  assert.equal(a.profile[0][0], 'tropisch');
  const html = app.el('aromaOut').innerHTML;
  assert.match(html, /Dein Rezept/);
  assert.match(html, /Helles Lager/);
  assert.match(html, /Ungenau/);
  assert.match(html, /Faktor 2–3/);
  app.ev(`setStyle('helles')`);
  assert.match(app.ev('hopAroma().level.n'), /kaum/);
});

test('phosphoric acid, new salts and water profiles', () => {
  const app = full();
  app.ev(`setStyle('pale'); state.water.ro=0; state.water.lac=0; Object.keys(state.water.salts).forEach(k=>state.water.salts[k]=0); render();`);
  const lac = app.json('waterCalc()');
  app.ev(`state.water.acid='phos10'; render();`);
  const ph = app.json('waterCalc()');
  assert.ok(Math.abs(ph.lacAdd / lac.lacAdd - 10.66 / 1.07) < 0.01);
  assert.match(app.el('wOut').innerHTML, /Phosphorsäure 10 %/);
  const ion = app.json(`ionsAfter({...NBG,ro:100,salts:{mgcl2:1,caco3:1}},1)`);
  assert.ok(Math.abs(ion.mg - 119.6) < 1e-9 && Math.abs(ion.cl - 348.8) < 1e-9 && Math.abs(ion.hco3 - 1219.3) < 1e-9);
  app.ev(`applyWaterProfile('pilsen')`);
  assert.equal(app.ev('state.water.hco3'), 15);
  assert.match(app.el('wProfileInfo').textContent, /Richtwerte/);
  app.set('wProfileName', 'Mein Wasser'); app.ev('state.water.ca=42'); app.el('wProfileSave').onclick();
  const own = JSON.parse(app.store.get('bierapp-wasser'));
  const id = Object.keys(own)[0];
  assert.equal(own[id].ca, 42);
  app.ev('state.water.ca=1'); app.ev(`applyWaterProfile(${JSON.stringify(id)})`);
  assert.equal(app.ev('state.water.ca'), 42);
  const snap = app.json('sanitizeSnapshot(snapshot())');
  assert.equal(snap.water.acid, 'phos10');
});

test('calendar export: valid iCalendar with dates from the brew day', () => {
  const app = full();
  app.ev(`setStyle('pale'); state.brewDate='2026-03-01'; state.adds.push({id:'himbeere',g:2000,when:'ferm',t:6}); render();`);
  const ics = app.ev('icsText()');
  assert.match(ics, /^BEGIN:VCALENDAR\r\nVERSION:2\.0\r\n/);
  assert.match(ics, /END:VCALENDAR\r\n$/);
  assert.match(ics, /DTSTART;VALUE=DATE:20260301/);
  assert.match(ics, /Himbeeren/);
  assert.match(ics, /trinkfertig/);
  const ev = (ics.match(/BEGIN:VEVENT/g) || []).length;
  assert.equal(ev, (ics.match(/END:VEVENT/g) || []).length);
  assert.ok(ev >= 6);
  for (const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line, 'utf8') <= 75, line);
  assert.match(app.el('fPlan').innerHTML, /01\.03\./);
});

test('stock: shopping list subtracts the stock, booking deducts the recipe', () => {
  const app = full();
  app.ev(`setStyle('pils')`);
  app.set('shStock', true);
  app.el('stockAdd').value = 'malt:pils'; app.set('stockAmt', 10); app.el('stockAddBtn').onclick();
  app.el('stockAdd').value = 'hop:saaz'; app.set('stockAmt', 5); app.el('stockAddBtn').onclick();
  const kg = app.ev(`calc().parts.find(p=>p.g.id==='pils').kg`);
  assert.match(app.ev('shopText()'), /\[x\] Pilsner Malz: vorrätig/);
  assert.match(app.ev('shopText()'), /Saaz: \d+ g.*Lager 5 g/);
  app.el('stockBook').onclick();
  const st = JSON.parse(app.store.get('bierapp-lager'));
  assert.ok(Math.abs(st.find(s => s.id === 'pils').amt - (10 - kg)) < 0.01);
  assert.equal(st.find(s => s.id === 'saaz').amt, 0);
  app.store.set('bierapp-lager', JSON.stringify([{ t: 'malt', id: 'gibtsnicht', amt: 1 }, { t: 'hop', id: 'citra', amt: -5 }, null]));
  assert.deepEqual(app.json('loadStock()'), [{ t: 'hop', id: 'citra', amt: 0 }]);
});

test('undo restores a deleted hop addition', () => {
  const app = full();
  app.ev(`setStyle('pale')`);
  const n = app.ev('state.hops.length');
  app.ev(`undoable('x',()=>{ state.hops.splice(1,1); render(); })`);
  assert.equal(app.ev('state.hops.length'), n - 1);
  assert.match(app.el('toast').innerHTML, /Rückgängig/);
  assert.equal(app.ev('undo()'), true);
  assert.equal(app.ev('state.hops.length'), n);
  assert.equal(app.ev('undo()'), false);
});

test('tools are prefilled from the recipe', () => {
  const app = full();
  app.ev(`setStyle('bock'); fillTool('all');`);
  assert.equal(+app.el('stV').value, +app.el('vol').value);
  assert.equal(+app.el('stP').value, 17);
  assert.equal(app.el('stR').value, '1.5');
  assert.equal(+app.el('abO').value, 17);
  assert.ok(+app.el('skK').value > 0);
});

test('theme buttons switch directly and are remembered', () => {
  const app = full();
  app.ev(`setTheme('dark')`);
  assert.equal(app.store.get('bierapp-theme'), 'dark');
  app.ev(`setTheme('light')`);
  assert.equal(app.store.get('bierapp-theme'), 'light');
  app.ev(`setTheme('quatsch')`);
  assert.equal(app.store.get('bierapp-theme'), 'auto');
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');
  for (const t of ['auto', 'light', 'dark']) assert.match(html, new RegExp(`data-theme-set="${t}"`));
});

test('snapshot round trip keeps additions, hop forms, no-chill, boil time and brew date', () => {
  const app = full();
  app.ev(`setStyle('ipa'); state.hops[1].form='cryo'; state.hops[1].type='fwh'; state.noChill=true; state.brewDate='2026-05-02';
    state.boil=75; state.adds=[{id:'dextrose',g:300,when:'boil',t:15}]; render();`);
  const snap = app.ev('JSON.stringify(snapshot())');
  app.ev(`setStyle('helles')`);
  app.ev(`applySnapshot(${snap})`);
  assert.equal(app.ev('state.boil'), 75);
  assert.equal(app.json(`sanitizeSnapshot({style:'helles',grist:[{id:'pils',pct:100}],boil:'x'}).boil`), null);
  assert.equal(app.ev('state.hops[1].form'), 'cryo');
  assert.equal(app.ev('state.hops[1].type'), 'fwh');
  assert.equal(app.ev('state.noChill'), true);
  assert.equal(app.ev('state.brewDate'), '2026-05-02');
  assert.deepEqual(app.json('state.adds'), [{ id: 'dextrose', g: 300, when: 'boil', t: 15 }]);
  const s = app.json(`sanitizeSnapshot({style:'helles',grist:[{id:'pils',pct:100}],hops:[],adds:[{id:'gift',g:1},{id:'zucker',g:-5,when:'evil'}],brewDate:'<x>'})`);
  assert.deepEqual(s.adds, [{ id: 'zucker', g: 0, when: 'boil', t: 0 }]);
  assert.equal(s.brewDate, null);
});

test('legal pages follow the remembered colour scheme', () => {
  const fs = require('node:fs'), path = require('node:path');
  for (const page of ['impressum.html', 'datenschutz.html']) {
    const html = fs.readFileSync(path.join(__dirname, '..', page), 'utf8');
    assert.match(html, /<html[^>]*data-theme="auto"/, page);
    const head = html.slice(0, html.indexOf('</head>'));
    assert.match(head, /<script src="js\/ui\/theme\.js"><\/script>/, page);
  }
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'ui', 'theme.js'), 'utf8');
  assert.match(src, /^try\{ applyTheme\(localStorage\.getItem\(THEME_STORE\)/m);
});
