'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

const full = () => loadApp({ full: true });

test('BeerXML imports and exports Cryo without converting it to pellets', () => {
  const app = full();
  const direct = app.json(`beerXmlToSnapshot(${JSON.stringify('<RECIPES><RECIPE><NAME>Cryo</NAME><HOPS><HOP><NAME>Citra</NAME><ALPHA>12</ALPHA><AMOUNT>0.02</AMOUNT><USE>Dry Hop</USE><TIME>4320</TIME><FORM>Cryo</FORM></HOP></HOPS></RECIPE></RECIPES>')})`);
  assert.equal(direct.snap.hops[0].form, 'cryo');
  app.ev(`setStyle('ipa'); state.hops=[{id:'citra',a:12,type:'dh',t:3,g:20,form:'cryo'}]; render();`);
  const xml = app.ev('recipeToBeerXml()');
  assert.match(xml, /<FORM>Cryo<\/FORM>/);
  const round = app.json(`beerXmlToSnapshot(${JSON.stringify(xml)})`);
  assert.equal(round.snap.hops[0].form, 'cryo');
});

test('BeerXML skips unknown-density volumes with notes but keeps weight amounts', () => {
  const app = full();
  const xml = `<RECIPES><RECIPE><NAME>Volumen</NAME><MISCS>
    <MISC><NAME>Vanille</NAME><TYPE>Spice</TYPE><USE>Secondary</USE><TIME>10080</TIME><AMOUNT>0.5</AMOUNT><AMOUNT_IS_WEIGHT>FALSE</AMOUNT_IS_WEIGHT></MISC>
    <MISC><NAME>Gypsum</NAME><TYPE>Water Agent</TYPE><USE>Mash</USE><AMOUNT>0.5</AMOUNT><AMOUNT_IS_WEIGHT>FALSE</AMOUNT_IS_WEIGHT></MISC>
    <MISC><NAME>Whirlfloc Tablet</NAME><TYPE>Fining</TYPE><USE>Boil</USE><TIME>15</TIME><AMOUNT>0.001</AMOUNT><AMOUNT_IS_WEIGHT>TRUE</AMOUNT_IS_WEIGHT></MISC>
  </MISCS></RECIPE></RECIPES>`;
  const res = app.json(`beerXmlToSnapshot(${JSON.stringify(xml)})`);
  assert.equal(res.snap.adds.length, 1);
  assert.deepEqual(res.snap.adds[0], { id: 'whirlfloc', g: 1, when: 'boil', t: 15 });
  assert.equal(res.waterSet, false, 'volume-based gypsum must not become grams of salt');
  assert.equal(res.notes.filter(n => n.includes('Dichte fehlt')).length, 2);
});

test('BeerXML round trip preserves boil, fermentation and bottling addition times', () => {
  const app = full();
  app.ev(`setStyle('helles'); state.adds=[
    {id:'zucker',g:100,when:'boil',t:7},
    {id:'honig',g:100,when:'ferm',t:10},
    {id:'dextrose',g:50,when:'bottle',t:0}
  ]; render();`);
  const before = app.json('state.adds');
  const xml = app.ev('recipeToBeerXml()');
  assert.match(xml, /Brau-Tool-Zugabe: when=boil; t=7/);
  assert.match(xml, /Brau-Tool-Zugabe: when=ferm; t=10/);
  assert.match(xml, /Brau-Tool-Zugabe: when=bottle; t=0/);
  const after = app.json(`beerXmlToSnapshot(${JSON.stringify(xml)}).snap.adds`);
  assert.deepEqual(after, before);
});

test('BeerXML round trip preserves recipe names longer than 100 characters', () => {
  const app = full(), name = 'x'.repeat(101) + ' Bier';
  app.el('rName').value = name;
  app.ev('render()');
  const xml = app.ev('recipeToBeerXml()');
  const res = app.json(`beerXmlToSnapshot(${JSON.stringify(xml)})`);
  assert.equal(res.snap.name, name);
});

test('BeerXML files without timing notes keep the legacy fallback', () => {
  const app = full();
  const xml = `<RECIPES><RECIPE><NAME>Alt</NAME><FERMENTABLES><FERMENTABLE><NAME>Honig</NAME><TYPE>Sugar</TYPE><AMOUNT>0.1</AMOUNT><ADD_AFTER_BOIL>TRUE</ADD_AFTER_BOIL></FERMENTABLE></FERMENTABLES></RECIPE></RECIPES>`;
  const res = app.json(`beerXmlToSnapshot(${JSON.stringify(xml)})`);
  assert.deepEqual(res.snap.adds, [{ id: 'honig', g: 100, when: 'ferm', t: 3 }]);
});
