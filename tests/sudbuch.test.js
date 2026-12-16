'use strict';
// Sudbuch (js/features/sudbuch.js): Sud anlegen, Ist-Werte, Berechnungen, Uebernehmen, Laden, Loeschen.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

const full = () => loadApp({ full: true });
const log = app => JSON.parse(app.store.get('bierapp-sudbuch') || '[]');
const near = (a, b, tol = 0.05) => assert.ok(Math.abs(a - b) <= tol, `${a} ≈ ${b}`);

/** Sud mit festen Planwerten (unabhaengig vom aktuellen Rezept). */
const ENTRY = { id: 'stest1', date: '2026-12-01', name: 'Testsud', style: 'Pils', device: 'Grainfather G30',
  plan: { og: 12, fermVol: 23, postVol: 24.5, preVol: 28, boilMin: 60, evap: 3.5, eff: 75, totalKg: 5, avgY: 0.8, fg: 2.4, abv: 5.1 },
  ist: { preVol: 28.5, postVol: 24.5, og: 12.5, fermVol: 22, fg: 2.5 }, notes: '', rating: 4, recipe: null };

test('a new brew takes the plan values and the recipe from the current recipe', () => {
  const app = full();
  app.ev(`startTemplate('pils',null); $('rName').value='Pils Dezember'; state.brewDate='2026-12-20';`);
  const id = app.ev('createLogEntry()');
  const e = log(app)[0];
  assert.equal(e.id, id);
  assert.equal(e.name, 'Pils Dezember');
  assert.equal(e.date, '2026-12-20');
  assert.equal(e.style, 'Pils');
  near(e.plan.og, app.ev('calc().og'));
  assert.equal(e.plan.fermVol, +app.el('vol').value);
  assert.equal(e.plan.boilMin, app.ev('boilMinutes()'));
  assert.equal(e.plan.evap, app.ev('state.device.evap'));
  assert.equal(e.recipe.style, 'pils');
  assert.deepEqual(e.ist, { preVol: null, postVol: null, og: null, fermVol: null, fg: null });
  app.ev(`state.brewDate=null; $('rName').value='';`);
  app.ev('createLogEntry()');
  assert.match(log(app)[0].date, /^\d{4}-\d{2}-\d{2}$/, 'no brew date: today');
  assert.equal(log(app)[0].name, 'Pils', 'no name: style name');
});

test('actual values: efficiency, evaporation, alcohol and attenuation from the measurements', () => {
  const app = full();
  app.ctx.__e = ENTRY;
  const a = app.json('logActual(sanitizeLogEntry(__e))');
  const ext = 24.5 * app.ev('plato2sg(12.5)') * 12.5 / 100;
  near(a.eff, ext / (5 * 0.8) * 100, 0.01);
  near(a.evap, 4, 0.001); // (28,5 - 24,5) L in 1 h
  near(a.abv, (app.ev('plato2sg(12.5)') - app.ev('plato2sg(2.5)')) * 131.25, 0.001);
  near(a.att, 80, 0.001);
  app.ctx.__e = { ...ENTRY, ist: { og: 12.5 } };
  assert.deepEqual(app.json('logActual(sanitizeLogEntry(__e))'), { eff: null, evap: null, abv: null, att: null });
});

test('missing or impossible measurements give no value instead of nonsense', () => {
  const app = full();
  for (const ist of [{}, { og: 12 }, { preVol: 20, postVol: 24 }, { og: 2, fg: 3 }]) {
    app.ctx.__e = { ...ENTRY, ist };
    const a = app.json('logActual(sanitizeLogEntry(__e))');
    if (!('postVol' in ist)) assert.equal(a.eff, null);
    assert.equal(a.evap, null, JSON.stringify(ist));
    assert.equal(a.abv, null, JSON.stringify(ist));
    if ('fg' in ist) assert.equal(a.att, null, 'final gravity above original gravity');
  }
});

test('stored entries are checked: bad ids dropped, numbers clamped, broken recipe removed', () => {
  const app = full();
  app.store.set('bierapp-sudbuch', JSON.stringify([
    { ...ENTRY, id: 'sgood', rating: 9, notes: 'x'.repeat(6000), ist: { og: 99, fg: 'abc' }, recipe: { style: 'gibtsnicht' } },
    { ...ENTRY, id: 'sgood' },
    { ...ENTRY, id: '<script>' },
    null, 'text',
  ]));
  const l = app.json('loadLog()');
  assert.equal(l.length, 1);
  assert.equal(l[0].rating, 5);
  assert.equal(l[0].notes.length, 5000);
  assert.equal(l[0].ist.og, 40);
  assert.equal(l[0].ist.fg, null);
  assert.equal(l[0].recipe, null);
  app.store.set('bierapp-sudbuch', '{kaputt');
  assert.deepEqual(app.json('loadLog()'), []);
});

test('tab: list (escaped), open a brew, enter measurements, rating and notes are saved', () => {
  const app = full();
  app.store.set('bierapp-sudbuch', JSON.stringify([{ ...ENTRY, name: '<img src=x>', ist: {} }]));
  app.ev('renderLog()');
  assert.match(app.el('logList').innerHTML, /&lt;img src=x&gt;/);
  assert.doesNotMatch(app.el('logList').innerHTML, /<img/);
  assert.equal(app.el('logDetail').style.display, 'none', 'nothing opened yet');
  app.ev(`logOpen='stest1'; renderLog();`);
  assert.equal(app.el('logDetail').style.display, '');
  assert.match(app.el('logDetail').innerHTML, /Plan und Ist/);
  app.el('lg_og').onchange({ target: { value: '12.5' } });
  app.el('lg_preVol').onchange({ target: { value: '28.5' } });
  app.el('lg_postVol').onchange({ target: { value: '24.5' } });
  app.el('lgRating').onchange({ target: { value: '3' } });
  app.el('lgNotes').oninput({ target: { value: 'Schön klar' } });
  const e = log(app)[0];
  assert.deepEqual([e.ist.og, e.ist.preVol, e.ist.postVol, e.rating, e.notes], [12.5, 28.5, 24.5, 3, 'Schön klar']);
  assert.match(app.el('logList').innerHTML, /12\.0 \/ <b>12\.5<\/b>/);
  assert.match(app.el('logDetail').innerHTML, /Verdampfung 4,0 L\/h ins aktuelle Gerät übernehmen/);
});

test('apply measured efficiency to the recipe and evaporation to the device', () => {
  const app = full();
  app.store.set('bierapp-sudbuch', JSON.stringify([ENTRY]));
  app.ev(`logOpen='stest1'; renderLog();`);
  const eff = Math.round(app.ev('logActual(loadLog()[0]).eff'));
  app.el('lgEff').onclick();
  assert.equal(+app.el('eff').value, eff);
  app.el('lgEvap').onclick();
  assert.equal(app.ev('state.device.evap'), 4);
  assert.equal(JSON.parse(app.store.get('bierapp-device')).evap, 4, 'device setting is saved');
});

test('load the recipe of a brew, delete a brew (with confirmation)', () => {
  const app = full();
  app.ev(`startTemplate('weizen',null); $('rName').value='Weizen 1';`);
  const id = app.ev('createLogEntry()');
  app.ev(`startTemplate('stout',null); markBaseline();`);
  app.ev(`logOpen='${id}'; renderLog();`);
  app.el('lgLoad').onclick();
  assert.equal(app.ev('state.style'), 'weizen');
  assert.equal(app.el('rName').value, 'Weizen 1');
  assert.match(app.el('originInfo').textContent, /Sudbuch „Weizen 1“/);
  let asked = 0;
  app.ctx.confirm = () => { asked++; return false; };
  app.ev(`logOpen='${id}'; renderLog();`);
  app.el('lgDel').onclick();
  assert.equal(log(app).length, 1, 'cancel keeps the brew');
  app.ctx.confirm = () => true;
  app.el('lgDel').onclick();
  assert.equal(log(app).length, 0);
  assert.equal(asked, 1);
});

test('brew mode: the last step can enter the brew into the log', () => {
  const app = full();
  app.ev('openBrewMode(); bmGo(BM.steps.length-1);');
  assert.match(app.el('bmText').innerHTML, /Im Sudbuch eintragen/);
  app.el('bmLog').onclick();
  assert.equal(log(app).length, 1);
  assert.equal(app.el('bmLog').disabled, true, 'only once');
  app.ev('closeBrewMode()');
});
