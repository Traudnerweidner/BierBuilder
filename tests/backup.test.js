'use strict';
// Komplett-Sicherung (js/features/backup.js): sichern, pruefen, wiederherstellen.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load');

const full = () => loadApp({ full: true });
const tick = () => new Promise(r => setTimeout(r, 0));

const DEVICE = { id: 'cGarage', name: 'Garage', evap: 3.3, sparge: false };
const WATER = { wadels: { n: 'Adelsdorf', ca: 43.4, mg: 19.9, na: 77.4, cl: 31.5, so4: 67.8, hco3: 287 } };

/** App mit Daten in allen Bereichen: zwei gespeicherte Rezepte, eigenes Geraet, Wasserprofil, Lager, Farbschema. */
function appWithData() {
  const app = full();
  app.ev(`writeStore({'Mein Helles':snapshot()}); startWithStyle('pils'); const st=readStore(); st['Pils 2026']=snapshot(); writeStore(st);`);
  app.store.set('bierapp-devices', JSON.stringify([DEVICE]));
  app.store.set('bierapp-device', JSON.stringify({ id: 'g40' }));
  app.store.set('bierapp-wasser', JSON.stringify(WATER));
  app.store.set('bierapp-lager', JSON.stringify([{ t: 'malt', id: 'pils', amt: 5 }]));
  app.store.set('bierapp-theme', 'dark');
  app.store.set('bierapp-tab', 'wasser');
  app.ev('createLogEntry()');
  return app;
}

test('backup contains format, version, date and all parts (not the last open tab)', () => {
  const app = appWithData();
  const b = app.json(`buildBackup(new Date('2026-12-15T10:00:00Z'))`);
  assert.equal(b.format, 'bierapp-backup');
  assert.equal(b.version, 1);
  assert.equal(b.created, '2026-12-15T10:00:00.000Z');
  assert.deepEqual(Object.keys(b.data).sort(), ['entwurf', 'farbschema', 'geraet', 'geraete', 'lager', 'rezepte', 'sudbuch', 'wasser']);
  assert.deepEqual(Object.keys(b.data.rezepte).sort(), ['Mein Helles', 'Pils 2026']);
  assert.equal(b.data.entwurf.style, 'pils', 'current recipe is saved as draft first');
  assert.deepEqual(b.data.geraete, [DEVICE]);
  assert.deepEqual(b.data.wasser, WATER);
  assert.equal(b.data.farbschema, 'dark');
  assert.equal(app.ev(`backupFileName(new Date(2026,11,5))`), 'bierapp-sicherung-2026-12-05.json');
});

test('round trip: backup restored in an empty browser brings everything back', () => {
  const src = appWithData();
  const text = JSON.stringify(src.json('buildBackup()'));
  const dst = full();
  dst.ctx.__t = text;
  const res = dst.json('parseBackup(__t)');
  assert.deepEqual(res.counts, { rezepte: 2, geraete: 1, wasser: 1, lager: 1, sudbuch: 1, entwurf: true });
  assert.deepEqual(res.skipped, []);
  assert.equal(dst.ev('writeBackupData(parseBackup(__t).data)'), true);
  for (const k of ['brau-rezepte-g30', 'bierapp-entwurf', 'bierapp-device', 'bierapp-devices', 'bierapp-wasser', 'bierapp-lager', 'bierapp-sudbuch', 'bierapp-theme']) {
    assert.ok(dst.store.has(k), k);
  }
  // Neustart mit den wiederhergestellten Daten: alle Ladefunktionen finden ihre Daten.
  const after = loadApp({ full: true });
  for (const [k, v] of dst.store) after.store.set(k, v);
  assert.deepEqual(after.json('Object.keys(readStore()).sort()'), ['Mein Helles', 'Pils 2026']);
  assert.equal(after.json('loadCustomDevices()')[0].name, 'Garage');
  assert.equal(after.json('loadOwnWater()').wadels.n, 'Adelsdorf');
  assert.equal(after.json('loadStock()')[0].amt, 5);
  assert.equal(after.json('loadLog()').length, 1, 'brew log comes back');
  assert.equal(after.ev(`restoreDraft()`), true);
  assert.equal(after.ev('state.style'), 'pils');
});

test('restore replaces: parts missing in the backup are removed', () => {
  const app = appWithData();
  app.ctx.__t = JSON.stringify({ format: 'bierapp-backup', version: 1, data: { rezepte: {}, farbschema: 'light' } });
  assert.equal(app.ev('writeBackupData(parseBackup(__t).data)'), true);
  assert.equal(app.store.has('brau-rezepte-g30'), false);
  assert.equal(app.store.has('bierapp-devices'), false);
  assert.equal(app.store.has('bierapp-lager'), false);
  assert.equal(app.store.get('bierapp-theme'), 'light');
  assert.equal(app.store.get('bierapp-tab'), 'wasser', 'last open tab is not part of the backup');
});

test('invalid recipes are skipped and reported, odd names stay plain entries', () => {
  const app = full();
  const good = app.json('snapshot()');
  // "__proto__" muss als Text in die Datei: im JS-Objektliteral wuerde es den Prototyp setzen statt einen Eintrag anlegen.
  app.ctx.__t = JSON.stringify({ format: 'bierapp-backup', version: 1, data: {
    rezepte: { 'Gut': good, 'PROTO': good, 'Kaputt': { style: 'gibtsnicht' }, 'Leer': null },
    geraete: 'kein Array', wasser: [1, 2], lager: { a: 1 }, farbschema: 'pink', entwurf: { style: 'gibtsnicht' } } })
    .replace('"PROTO"', '"__proto__"');
  const res = app.json('parseBackup(__t)');
  assert.deepEqual(res.skipped.sort(), ['Kaputt', 'Leer']);
  assert.equal(res.counts.rezepte, 2);
  assert.equal(app.ev(`Object.keys(parseBackup(__t).data.rezepte).includes('__proto__')`), true);
  assert.equal(app.ev('({}).style'), undefined, 'no prototype pollution');
  assert.equal(res.data.geraete, null);
  assert.equal(res.data.wasser, null);
  assert.equal(res.data.lager, null);
  assert.equal(res.data.farbschema, null);
  assert.equal(res.data.entwurf, null);
});

test('files that are not a backup are rejected with a clear message', () => {
  const app = full();
  const err = t => { app.ctx.__t = t; try { app.ev('parseBackup(__t)'); return ''; } catch (e) { return e.message; } };
  assert.match(err('kein json'), /keine JSON-Datei/);
  assert.match(err(JSON.stringify(app.json('snapshot()'))), /keine Sicherung dieser App/);
  assert.match(err(JSON.stringify({ format: 'bierapp-backup', version: 99, data: {} })), /neueren Version/);
  assert.match(err(JSON.stringify({ format: 'bierapp-backup', version: 1 })), /keine Daten/);
  assert.match(err(JSON.stringify({ format: 'bierapp-backup', version: 'x', data: {} })), /Unbekannte Version/);
});

test('backup preserves long recipe names without collisions', () => {
  const app = full();
  app.ev(`setStyle('helles')`);
  const helles = app.json('snapshot()');
  app.ev(`setStyle('pils')`);
  const pils = app.json('snapshot()');
  const prefix = 'x'.repeat(100), first = prefix + 'A', second = prefix + 'B';
  app.ctx.__t = JSON.stringify({ format: 'bierapp-backup', version: 1, data: { rezepte: { [first]: helles, [second]: pils } } });
  const result = app.ev('parseBackup(__t)');
  assert.equal(result.counts.rezepte, 2);
  assert.equal(result.skipped.length, 0);
  assert.equal(result.data.rezepte[first].style, 'helles');
  assert.equal(result.data.rezepte[second].style, 'pils');
  assert.equal(app.ev(`sanitizeSnapshot(${JSON.stringify({ ...helles, name: first })}).name`), first);
});

test('backup does not silently drop recipes after 1000', () => {
  const app = full(), good = app.json('snapshot()'), recipes = {};
  for (let i = 0; i < 1001; i++) recipes[`Rezept ${i}`] = good;
  app.ctx.__t = JSON.stringify({ format: 'bierapp-backup', version: 1, data: { rezepte: recipes } });
  const result = app.ev('parseBackup(__t)');
  assert.equal(result.counts.rezepte, 1001);
  assert.equal(result.skipped.length, 0);
  assert.ok(result.data.rezepte['Rezept 1000']);
});

test('rollback errors are returned instead of being hidden', () => {
  const app = appWithData(), key = 'brau-rezepte-g30', old = app.store.get(key);
  const original = app.ctx.localStorage.setItem;
  let phase = 'write';
  app.ctx.localStorage.setItem = (k, v) => {
    if (phase === 'write' && k === 'bierapp-device') { phase = 'rollback'; throw new Error('voll'); }
    if (phase === 'rollback' && k === key && v === old) throw new Error('rollback voll');
    return original(k, v);
  };
  const result = app.ev(`writeBackupDataDetailed({rezepte:{Neu:snapshot()},entwurf:null,geraet:{id:'g30'}})`);
  assert.equal(result.ok, false);
  assert.ok(result.rollbackErrors.length > 0);
  assert.ok(result.rollbackErrors.some(e => e.includes(key)));
  assert.notEqual(app.store.get(key), old, 'the test must exercise a real partial restore');
  app.ctx.localStorage.setItem = original;
});

test('restore alert warns when rollback fails', async () => {
  const app = full();
  const text = JSON.stringify({ format: 'bierapp-backup', version: 1, data: { rezepte: {} } });
  app.ctx.writeBackupDataDetailed = () => ({ ok: false, error: new Error('voll'), rollbackErrors: ['brau-rezepte-g30: voll'] });
  app.ctx.confirm = () => true;
  app.ctx.location.reload = () => { throw new Error('must not reload'); };
  app.ctx.__input = { files: [{ name: 'b.json', text: () => Promise.resolve(text) }], value: 'x' };
  app.ev('importBackupFile(__input)');
  await tick();
  assert.equal(app.alerts.length, 1);
  assert.match(app.alerts[0], /Rückrollen/);
  assert.doesNotMatch(app.alerts[0], /Es wurde nichts verändert/);
});

test('failed write (storage full) restores the previous state', () => {
  const app = appWithData();
  const before = new Map(app.store);
  app.ctx.__t = JSON.stringify(app.json('buildBackup()'));
  const orig = app.ctx.localStorage.setItem;
  let n = 0;
  app.ctx.localStorage.setItem = (k, v) => { if (++n === 3) throw new Error('voll'); orig(k, v); };
  assert.equal(app.ev(`writeBackupData({rezepte:null,entwurf:null,geraet:null,geraete:[],wasser:{},lager:[],farbschema:'auto'})`), false);
  app.ctx.localStorage.setItem = orig;
  for (const [k, v] of before) assert.equal(app.store.get(k), v, k);
});

test('restore via file field: asks first, writes and reloads; cancel changes nothing', async () => {
  const src = appWithData();
  const text = JSON.stringify(src.json('buildBackup()'));
  const app = full();
  let reloads = 0, question = '';
  app.ctx.location.reload = () => { reloads++; };
  app.ctx.confirm = q => { question = q; return false; };
  app.ctx.__input = { files: [{ name: 'b.json', text: () => Promise.resolve(text) }], value: 'x' };
  app.ev('importBackupFile(__input)');
  await tick();
  assert.match(question, /2 gespeicherte Rezepte, das aktuelle Rezept, 1 eigenes Gerät, 1 eigenes Wasserprofil, 1 Lagerposten, 1 Sud im Sudbuch/);
  assert.match(question, /ersetzt/);
  assert.equal(reloads, 0);
  assert.equal(app.store.has('bierapp-devices'), false, 'cancel writes nothing');
  app.ctx.confirm = () => true;
  app.ctx.__input = { files: [{ name: 'b.json', text: () => Promise.resolve(text) }], value: 'x' };
  app.ev('importBackupFile(__input)');
  await tick();
  assert.equal(reloads, 1);
  assert.equal(app.ev('state.draftOn'), false, 'current recipe cannot overwrite the restored draft before reload');
  assert.equal(JSON.parse(app.store.get('bierapp-devices'))[0].name, 'Garage');
});

test('recipe import recognises a backup file and points to the right place', async () => {
  const src = appWithData();
  const text = JSON.stringify(src.json('buildBackup()'));
  const app = full();
  const style = app.ev('state.style');
  app.ctx.__input = { files: [{ name: 'b.json', text: () => Promise.resolve(text) }], value: 'x' };
  app.ev('importRecipeFile(__input)');
  await tick();
  assert.match(app.alerts.join(' '), /Komplett-Sicherung.*Datensicherung/);
  assert.equal(app.ev('state.style'), style, 'recipe unchanged');
});
