'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

const full = () => loadApp({ full: true });

const PILS_XML = `<?xml version="1.0" encoding="ISO-8859-1"?>
<!-- exportiert aus BeerSmith -->
<RECIPES>
 <RECIPE>
  <NAME>Testpils &amp; Freunde</NAME><VERSION>1</VERSION><TYPE>All Grain</TYPE>
  <BATCH_SIZE>23.0</BATCH_SIZE><BOIL_SIZE>29</BOIL_SIZE><BOIL_TIME>90</BOIL_TIME><EFFICIENCY>72.0</EFFICIENCY>
  <OG>1.0480</OG><CARBONATION>2.5</CARBONATION><PRIMARY_TEMP>10.0</PRIMARY_TEMP>
  <STYLE><NAME>German Pils</NAME><VERSION>1</VERSION></STYLE>
  <FERMENTABLES>
   <FERMENTABLE><NAME>Carapils (Briess)</NAME><TYPE>Grain</TYPE><AMOUNT>0.15</AMOUNT><COLOR>1.5</COLOR></FERMENTABLE>
   <FERMENTABLE><NAME>Pilsner (2 Row) Ger</NAME><TYPE>Grain</TYPE><AMOUNT>4.5</AMOUNT><YIELD>81</YIELD><COLOR>2.0</COLOR></FERMENTABLE>
  </FERMENTABLES>
  <HOPS>
   <HOP><NAME>Hallertauer Magnum</NAME><ALPHA>12.5</ALPHA><AMOUNT>0.030</AMOUNT><USE>Boil</USE><TIME>60</TIME><FORM>Pellet</FORM></HOP>
   <HOP><NAME>Saaz</NAME><ALPHA>3.2</ALPHA><AMOUNT>0.040</AMOUNT><USE>Boil</USE><TIME>10</TIME><FORM>Leaf</FORM></HOP>
  </HOPS>
  <MISCS>
   <MISC><NAME>Whirlfloc Tablet</NAME><TYPE>Fining</TYPE><USE>Boil</USE><TIME>15</TIME><AMOUNT>0.001</AMOUNT><AMOUNT_IS_WEIGHT>TRUE</AMOUNT_IS_WEIGHT></MISC>
  </MISCS>
  <YEASTS><YEAST><NAME>SafLager West European Lager</NAME><TYPE>Lager</TYPE><FORM>Dry</FORM><LABORATORY>Fermentis</LABORATORY><PRODUCT_ID>W-34/70</PRODUCT_ID></YEAST></YEASTS>
  <MASH><NAME>Pils</NAME><MASH_STEPS>
   <MASH_STEP><NAME>Maltose</NAME><TYPE>Infusion</TYPE><STEP_TEMP>63</STEP_TEMP><STEP_TIME>45</STEP_TIME></MASH_STEP>
   <MASH_STEP><NAME>Verzuckerung</NAME><TYPE>Temperature</TYPE><STEP_TEMP>72</STEP_TEMP><STEP_TIME>20</STEP_TIME></MASH_STEP>
   <MASH_STEP><NAME><![CDATA[Abmaischen <78>]]></NAME><TYPE>Temperature</TYPE><STEP_TEMP>78</STEP_TEMP><STEP_TIME>10</STEP_TIME></MASH_STEP>
  </MASH_STEPS></MASH>
 </RECIPE>
</RECIPES>`;

test('parseXml: elements, entities, CDATA, comments; broken nesting throws', () => {
  const app = full();
  const doc = app.json(`parseXml(${JSON.stringify('<?xml version="1.0"?><!-- x --><A><B>1 &lt; 2 &#228;</B><C/><B><![CDATA[<x>]]></B></A>')})`);
  const a = doc.kids[0];
  assert.equal(a.tag, 'A');
  assert.deepEqual(a.kids.map(k => k.tag), ['B', 'C', 'B']);
  assert.equal(a.kids[0].text, '1 < 2 ä');
  assert.equal(a.kids[2].text, '<x>');
  assert.throws(() => app.ev(`parseXml('<A><B></A></B>')`));
  assert.throws(() => app.ev(`parseXml('<A><B>')`));
});

test('BeerXML import maps a typical BeerSmith Pils onto the app databases', () => {
  const app = full();
  const res = app.json(`beerXmlToSnapshot(${JSON.stringify(PILS_XML)})`);
  const s = res.snap;
  assert.equal(s.style, 'pils');
  assert.equal(s.name, 'Testpils & Freunde');
  assert.equal(s.free, true);
  assert.equal(s.vol, 23); assert.equal(s.eff, 72); assert.equal(s.boil, 90);
  assert.deepEqual(s.grist.map(g => g.id), ['pils', 'carapils'], 'base malt first');
  assert.equal(s.grist[0].kg, 4.5);
  assert.deepEqual(s.hops.map(h => [h.id, h.type, h.t, h.g, h.a, h.form]), [['magnum', 'boil', 60, 30, 12.5, 'pellet'], ['saaz', 'boil', 10, 40, 3.2, 'leaf']]);
  assert.equal(app.ev(`FSTYLE.pils.y[${s.yeast}]`), 'w3470');
  assert.deepEqual(s.mash, [[63, 45, 'Maltose'], [72, 20, 'Verzuckerung'], [78, 10, 'Abmaischen <78>']]);
  assert.equal(s.fTemp, 10);
  assert.equal(s.fCo2, 4.9);
  assert.deepEqual(s.adds, [{ id: 'whirlfloc', g: 1, when: 'boil', t: 15 }]);
  assert.deepEqual(res.notes, []);
});

test('BeerXML import applies the recipe (free mode, kg kept, current device kept)', () => {
  const app = full();
  app.ev(`setDevice('g70')`);
  const notes = app.json(`applyBeerXml(${JSON.stringify(PILS_XML)}).notes`);
  assert.equal(app.ev('state.style'), 'pils');
  assert.equal(app.ev('state.free'), true);
  assert.equal(app.ev('state.device.id'), 'g70');
  assert.ok(Math.abs(app.ev('calc().totalKg') - 4.65) < 0.01);
  assert.equal(app.ev('fermCalc().yk'), 'w3470');
  assert.equal(app.ev('state.hops.length'), 2);
  assert.ok(Array.isArray(notes));
});

test('BeerXML import: unknown ingredients are replaced and reported', () => {
  const app = full();
  const xml = `<RECIPES><RECIPE><NAME>Exot</NAME><BATCH_SIZE>20</BATCH_SIZE><BOIL_TIME>60</BOIL_TIME>
    <STYLE><NAME>Experimental Beer</NAME></STYLE>
    <FERMENTABLES>
      <FERMENTABLE><NAME>Golden Base X</NAME><TYPE>Grain</TYPE><AMOUNT>4</AMOUNT><COLOR>3</COLOR></FERMENTABLE>
      <FERMENTABLE><NAME>Crystal 60</NAME><TYPE>Grain</TYPE><AMOUNT>0.3</AMOUNT><COLOR>60</COLOR></FERMENTABLE>
      <FERMENTABLE><NAME>Weird Roast</NAME><TYPE>Grain</TYPE><AMOUNT>0.1</AMOUNT><COLOR>450</COLOR></FERMENTABLE>
      <FERMENTABLE><NAME>Corn Sugar</NAME><TYPE>Sugar</TYPE><AMOUNT>0.2</AMOUNT><COLOR>0</COLOR></FERMENTABLE>
      <FERMENTABLE><NAME>Light Dry Extract</NAME><TYPE>Dry Extract</TYPE><AMOUNT>0.5</AMOUNT><COLOR>4</COLOR></FERMENTABLE>
    </FERMENTABLES>
    <HOPS>
      <HOP><NAME>Mystery Hop</NAME><ALPHA>7.5</ALPHA><AMOUNT>0.02</AMOUNT><USE>First Wort</USE><TIME>60</TIME></HOP>
      <HOP><NAME>Citra</NAME><ALPHA>12</ALPHA><AMOUNT>0.05</AMOUNT><USE>Dry Hop</USE><TIME>4320</TIME></HOP>
      <HOP><NAME>Mosaic</NAME><ALPHA>11</ALPHA><AMOUNT>0.03</AMOUNT><USE>Aroma</USE><TIME>20</TIME></HOP>
    </HOPS>
    <MISCS>
      <MISC><NAME>Gypsum</NAME><TYPE>Water Agent</TYPE><USE>Mash</USE><AMOUNT>0.004</AMOUNT><AMOUNT_IS_WEIGHT>TRUE</AMOUNT_IS_WEIGHT></MISC>
      <MISC><NAME>Lactic Acid 80%</NAME><TYPE>Water Agent</TYPE><USE>Mash</USE><AMOUNT>0.002</AMOUNT><AMOUNT_IS_WEIGHT>FALSE</AMOUNT_IS_WEIGHT></MISC>
      <MISC><NAME>Unicorn Dust</NAME><TYPE>Spice</TYPE><USE>Boil</USE><AMOUNT>0.001</AMOUNT></MISC>
    </MISCS>
    <YEASTS><YEAST><NAME>American Ale</NAME><LABORATORY>Wyeast Labs</LABORATORY><PRODUCT_ID>1056</PRODUCT_ID><TYPE>Ale</TYPE><FORM>Liquid</FORM></YEAST></YEASTS>
  </RECIPE></RECIPES>`;
  const res = app.json(`beerXmlToSnapshot(${JSON.stringify(xml)})`);
  const s = res.snap, notes = res.notes.join('\n');
  assert.equal(s.style, 'eigen');
  assert.match(notes, /Experimental Beer/);
  assert.match(notes, /Golden Base X/);
  assert.match(notes, /Weird Roast/);
  assert.match(notes, /Mystery Hop/);
  assert.match(notes, /Unicorn Dust/);
  assert.match(notes, /1056/);
  assert.ok(s.grist.find(g => g.id === 'caramuench3'), 'Crystal 60 L ~ 158 EBC -> Caramünch III');
  assert.deepEqual(s.adds.map(a => a.id).sort(), ['dextrose', 'dmehell']);
  const hops = Object.fromEntries(s.hops.map(h => [h.id, h]));
  assert.equal(hops.citra.type, 'dh'); assert.equal(hops.citra.t, 3);
  assert.equal(hops.mosaic.type, 'wp'); assert.equal(hops.mosaic.t, 20);
  assert.equal(s.hops[0].type, 'fwh'); assert.equal(s.hops[0].a, 7.5);
  assert.equal(app.ev(`FSTYLE.eigen.y[${s.yeast}]`), 'wlp001');
  assert.equal(res.waterSet, true);
  assert.equal(s.water.salts.gyps, 4);
  assert.equal(s.water.lac, 2);
});

test('BeerXML import keeps the yeast: a yeast outside the style list loads without style', () => {
  const app = full();
  const xml = PILS_XML.replace(/<YEASTS>[\s\S]*<\/YEASTS>/, '<YEASTS><YEAST><NAME>SafAle US-05</NAME><TYPE>Ale</TYPE></YEAST></YEASTS>');
  const res = app.json(`beerXmlToSnapshot(${JSON.stringify(xml)})`);
  assert.equal(res.snap.style, 'eigen');
  assert.equal(app.ev(`FSTYLE.eigen.y[${res.snap.yeast}]`), 'us05');
  assert.match(res.notes.join(' '), /US-05/);
});

test('hop and yeast name matching', () => {
  const app = full();
  const hop = n => app.ev(`bxHopId(${JSON.stringify(n)})`);
  assert.equal(hop('Hallertauer Mittelfrüh'), 'hmf');
  assert.equal(hop('Hallertau'), 'hmf');
  assert.equal(hop('Hallertauer Tradition'), 'htrad');
  assert.equal(hop('Hallertau Blanc'), 'hblanc');
  assert.equal(hop('Tettnang (US)'), 'tettn');
  assert.equal(hop('East Kent Goldings'), 'ekg');
  assert.equal(hop('Cascade'), 'cascade');
  assert.equal(hop('Nelson Sauvin'), 'nelson');
  assert.equal(hop('Gibts nicht'), null);
  const y = (n, l = '', p = '') => app.ev(`bxYeastId(${JSON.stringify(n)},${JSON.stringify(l)},${JSON.stringify(p)})`);
  assert.equal(y('Safale US-05'), 'us05');
  assert.equal(y('Weihenstephan Weizen', 'Wyeast Labs', '3068'), 'wy3068');
  assert.equal(y('California Ale', 'White Labs', 'WLP001'), 'wlp001');
  assert.equal(y('Irgendwas 2000'), null, 'bare numbers only count for Wyeast');
});

test('BeerXML export -> import round trip keeps malts, hops, yeast and rests', () => {
  const app = full();
  app.ev(`setStyle('ipa'); $('rName').value='Rundreise IPA'; state.mash=[[66,60,'Verzuckerung'],[78,10,'Abmaischen']]; render();`);
  const before = app.json(`({kg:calc().parts.map(p=>[p.g.id,Math.round(p.kg*1000)]),hops:state.hops.map(h=>[h.id,h.type,h.g]),yk:fermCalc().yk})`);
  const xml = app.ev('recipeToBeerXml()');
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(xml, /<NAME>Rundreise IPA<\/NAME>/);
  app.ev(`setStyle('helles')`);
  const res = app.json(`applyBeerXml(${JSON.stringify(xml)}).s`);
  assert.equal(res.style, 'ipa');
  const after = app.json(`({kg:calc().parts.map(p=>[p.g.id,Math.round(p.kg*1000)]),hops:state.hops.map(h=>[h.id,h.type,h.g]),yk:fermCalc().yk})`);
  assert.deepEqual(after.kg, before.kg);
  assert.deepEqual(after.hops, before.hops);
  assert.equal(after.yk, before.yk);
  assert.deepEqual(app.json('state.mash'), [[66, 60, 'Verzuckerung'], [78, 10, 'Abmaischen']]);
});

test('BeerXML export escapes special characters', () => {
  const app = full();
  app.ev(`$('rName').value='Bier <&> "Test"'; render();`);
  const xml = app.ev('recipeToBeerXml()');
  assert.match(xml, /<NAME>Bier &lt;&amp;&gt; "Test"<\/NAME>/);
  assert.doesNotThrow(() => app.ev(`parseXml(${JSON.stringify(xml)})`));
});

test('BeerXML import rejects files without a recipe', () => {
  const app = full();
  assert.throws(() => app.ev(`beerXmlToSnapshot('<HOPS><HOP><NAME>Citra</NAME></HOP></HOPS>')`), /kein BeerXML-Rezept/);
  assert.throws(() => app.ev(`beerXmlToSnapshot('')`));
});

test('file import detects BeerXML and shows notes in the recipe tab', async () => {
  const app = full();
  const xml = PILS_XML.replace('<NAME>Saaz</NAME>', '<NAME>Unbekannter Hopfen</NAME>');
  const input = { files: [{ name: 'pils.xml', text: () => Promise.resolve(xml) }], value: 'x' };
  app.ctx.__input = input;
  app.ev('importRecipeFile(__input)');
  await new Promise(r => setTimeout(r, 0));
  assert.equal(app.el('rName').value, 'Testpils & Freunde');
  assert.equal(app.ev('state.style'), 'pils');
  assert.match(app.el('importNotes').innerHTML, /Unbekannter Hopfen/);
  assert.equal(app.el('importNotes').style.display, '');
  assert.deepEqual(app.alerts, []);
  app.ev(`startTemplate('helles',null)`);
  assert.equal(app.el('importNotes').style.display, 'none', 'notes disappear with the next recipe');
});
