'use strict';
// Brautag-Modus (js/features/brewmode.js): Schritte aus dem Rezept, Timer, Gaben-Hinweise, Fortsetzen.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

const full = () => loadApp({ full: true });
const keys = app => app.json('brewSteps().map(s=>s.key)');
const stepIndex = (app, key) => keys(app).indexOf(key);
/** Setzt die Uhr des Modus auf t Sekunden und fuehrt einen Takt aus. */
const at = (app, t) => { app.ev(`brewNow=()=>${t * 1000}; bmTick();`); };

/** Rezept mit einer Vorderwuerze-, zwei Koch- und zwei Whirlpoolgaben. */
function hoppyApp() {
  const app = full();
  const id = app.ev('Object.keys(HOPS)[0]');
  app.ev(`state.boil=60; state.hops=[
    {id:'${id}',a:5,type:'fwh',t:60,g:10},
    {id:'${id}',a:5,type:'boil',t:60,g:20},
    {id:'${id}',a:5,type:'boil',t:10,g:30},
    {id:'${id}',a:5,type:'wp',t:20,g:40},
    {id:'${id}',a:5,type:'wp',t:5,g:50}]; render();`);
  return app;
}

test('steps follow the brew day: water, mash-in, every rest, lautering, boil, cooling, done', () => {
  const app = full();
  const rests = app.json('mashPlan().rests');
  const k = keys(app);
  assert.deepEqual(k, ['wasser', 'einmaischen', ...rests.map((_, i) => 'rast' + i), 'laeutern', 'kochen', 'anstellen', 'fertig']);
  const steps = app.json('brewSteps()');
  rests.forEach((r, i) => assert.equal(steps[2 + i].min, r[1], 'rest timer = rest duration'));
  assert.equal(steps[k.indexOf('kochen')].min, app.ev('mashPlan().boil'));
  assert.equal(steps[0].min, 0, 'water step has no timer');
  assert.match(steps[2].events[0].text, /Maische-pH messen/);
  assert.match(steps[k.indexOf('anstellen')].html, /°P/);
});

test('hop additions: boil events at the right second, first wort hops in lautering, whirlpool step', () => {
  const app = hoppyApp();
  const steps = app.json('brewSteps()'), k = steps.map(s => s.key);
  const boil = steps[k.indexOf('kochen')];
  assert.deepEqual(boil.events.map(e => e.at), [0, 50 * 60], '60 min = at start, 10 min before end = after 50 min');
  assert.match(boil.events[0].text, /20 g/);
  assert.deepEqual(boil.events.map(e => e.when), ['Kochbeginn', '10 min vor Ende']);
  assert.match(steps[k.indexOf('laeutern')].html, /Vorderwürze:.*10 g/s);
  assert.ok(!boil.events.some(e => /10 g/.test(e.text)), 'first wort hop is not a boil event');
  const wp = steps[k.indexOf('whirlpool')];
  assert.equal(wp.min, 20);
  assert.deepEqual(wp.events.map(e => [e.at, /40 g/.test(e.text) ? 40 : 50]), [[0, 40], [15 * 60, 50]]);
  assert.deepEqual(wp.events.map(e => e.when), ['20 min Kontaktzeit', '5 min Kontaktzeit']);
  assert.equal(full().json('brewSteps().map(s=>s.key)').includes('whirlpool'), false, 'no whirlpool step without whirlpool hops');
});

test('device without sparge and names from the user are handled (escaped)', () => {
  const app = full();
  app.ev(`setDevice('biab'); state.device.basket='<img src=x>'; render();`);
  const steps = app.json('brewSteps()');
  assert.match(steps[0].html, /ohne Nachguss/);
  const lauter = steps.find(s => s.key === 'laeutern');
  assert.equal(lauter.title, 'Läutern');
  assert.doesNotMatch(lauter.html, /nachgießen/);
  assert.match(lauter.html, /&lt;img src=x&gt;/);
  assert.doesNotMatch(JSON.stringify(steps), /<img/);
});

test('helpers: clock format, remaining time, due events', () => {
  const app = full();
  assert.equal(app.ev('fmtClock(0)'), '0:00');
  assert.equal(app.ev('fmtClock(65)'), '1:05');
  assert.equal(app.ev('fmtClock(3600)'), '1:00:00');
  assert.equal(app.ev('fmtClock(59.2)'), '1:00', 'rounds up so 0:00 means really done');
  const s = { min: 10, events: [{ at: 0 }, { at: 300 }, { at: 540 }] };
  app.ctx.__s = s;
  assert.equal(app.ev('brewRemaining(__s,120)'), 480);
  assert.equal(app.ev('brewRemaining(__s,9999)'), 0);
  assert.deepEqual(app.json('brewDueEvents(__s,300,[0])'), [1]);
  assert.deepEqual(app.json('brewDueEvents(__s,299,[])'), [0]);
});

test('timer: start, hop alert at the right minute, pause keeps time, end alarm', () => {
  const app = hoppyApp();
  at(app, 1000);
  app.ev('openBrewMode()');
  assert.equal(app.el('bm').hidden, false);
  app.ev(`bmGo(${stepIndex(app, 'kochen')})`);
  app.ev('bmToggle()');                                   // Start bei t=1000 s
  at(app, 1000);
  assert.match(app.el('bmAlert').innerHTML, /20 g/, 'addition at boil start is announced at once');
  assert.deepEqual(app.json('BM.fired'), [0]);
  at(app, 1000 + 49 * 60);
  assert.deepEqual(app.json('BM.fired'), [0], 'not yet');
  assert.match(app.el('bmClock').innerHTML, /11:00/);
  assert.match(app.el('bmClock').innerHTML, /nächste Gabe in 1:00/);
  app.ev('bmToggle()');                                   // Pause bei 49 min
  at(app, 1000 + 120 * 60);
  assert.match(app.el('bmClock').innerHTML, /11:00.*pausiert/s, 'paused time does not count');
  app.ev('bmToggle()');                                   // weiter
  at(app, 1000 + 120 * 60 + 60);
  assert.deepEqual(app.json('BM.fired'), [0, 1]);
  assert.match(app.el('bmAlert').innerHTML, /30 g/);
  at(app, 1000 + 120 * 60 + 11 * 60);
  assert.equal(app.ev('BM.done'), true);
  assert.match(app.el('bmAlert').innerHTML, /Zeit abgelaufen/);
  assert.equal(app.ev('BM.run'), null, 'timer stops at 0:00');
  app.ev('closeBrewMode()');
});

test('progress is saved and resumed after reload; a changed recipe starts fresh', () => {
  const app = hoppyApp();
  at(app, 5000);
  app.ev('openBrewMode()');
  const k = stepIndex(app, 'kochen');
  app.ev(`bmGo(${k}); bmToggle();`);
  at(app, 5000 + 600);
  app.ev('closeBrewMode()');
  const saved = JSON.parse(app.store.get('bierapp-brautag'));
  assert.equal(saved.i, k);
  assert.equal(saved.run, 5000 * 1000);

  const again = hoppyApp();
  again.store.set('bierapp-brautag', app.store.get('bierapp-brautag'));
  again.ev(`brewNow=()=>${(5000 + 1200) * 1000}`);
  again.ev('openBrewMode()');
  assert.equal(again.ev('BM.i'), k, 'resumes at the same step');
  assert.equal(Math.round(again.ev('bmElapsed()')), 1200, 'timer kept running while the page was closed');
  assert.match(again.el('bmAlert').innerHTML, /Fortgesetzt|20 g/);
  again.ev('closeBrewMode()');

  const other = hoppyApp();
  other.ev('state.boil=90; render();');
  other.store.set('bierapp-brautag', app.store.get('bierapp-brautag'));
  other.ev(`brewNow=()=>${(5000 + 1200) * 1000}`);
  other.ev('openBrewMode()');
  assert.equal(other.ev('BM.i'), 0, 'different recipe: start at step 1');
  other.ev('closeBrewMode()');

  const old = hoppyApp();
  old.store.set('bierapp-brautag', app.store.get('bierapp-brautag'));
  old.ev(`brewNow=()=>${(5000 + 3 * 24 * 3600) * 1000}`);
  old.ev('openBrewMode()');
  assert.equal(old.ev('BM.i'), 0, 'progress older than 2 days is ignored');
  old.ev('closeBrewMode()');
});

test('switching steps asks while the timer runs; finishing clears the progress', () => {
  const app = full();
  let asked = 0;
  app.ctx.confirm = () => { asked++; return false; };
  app.ev('openBrewMode()');
  app.ev(`bmGo(2); bmToggle();`);
  app.ev('bmGo(3)');
  assert.equal(asked, 1);
  assert.equal(app.ev('BM.i'), 2, 'cancel keeps the step');
  app.ctx.confirm = () => true;
  app.ev(`bmGo(BM.steps.length-1)`);
  assert.equal(app.el('bmNext').textContent, 'Brautag abschließen');
  app.ev('bmNext()');
  assert.equal(app.ev('BM.open'), false);
  assert.equal(app.store.has('bierapp-brautag'), false);
  assert.equal(app.el('bm').hidden, true);
});
