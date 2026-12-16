'use strict';
// Stellt im Ordner dist/ genau die Dateien zusammen, die auf den Webspace hochgeladen werden.
// Aufruf: npm run dist   (oder: node scripts/dist.js [Zielordner])
//
// Rechtstexte: impressum.html und datenschutz.html sind im Repository nur Vorlagen mit Platzhaltern
// (<span class="ph" data-ph="name">). Die echten Angaben stehen in der lokalen Datei rechtstexte.local.json
// (steht in .gitignore, Vorlage: docs/rechtstexte.beispiel.json). Beim Bauen werden sie in die Kopien in
// dist/ eingesetzt; die Quelldateien bleiben unveraendert, persoenliche Daten landen so nie im Repository.
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DIST_FILES = ['index.html', 'impressum.html', 'datenschutz.html', 'favicon.svg', 'icon-maskable.svg', 'manifest.webmanifest', 'sw.js', '.htaccess', 'css', 'js'];
const LEGAL_PAGES = ['impressum.html', 'datenschutz.html'];
const LEGAL_FILE = path.join(ROOT, 'rechtstexte.local.json');
/** Pflichtangaben in rechtstexte.local.json; "telefon" ist optional (leer = Zeile entfaellt). */
const LEGAL_KEYS = ['name', 'strasse', 'plzOrt', 'email', 'hoster', 'logs'];

const isWithin = (parent, child) => {
  const rel = path.relative(parent, child);
  return !rel.startsWith('..') && !path.isAbsolute(rel);
};

function checkTarget(outDir) {
  if (isWithin(outDir, ROOT)) throw new Error(`Zielordner ${outDir} ist das Projekt oder enthaelt es.`);
  if (DIST_FILES.some(f => isWithin(path.join(ROOT, f), outDir))) throw new Error(`Zielordner ${outDir} liegt in einem Quellordner.`);
  if (!fs.existsSync(outDir)) return;
  if (!fs.statSync(outDir).isDirectory()) throw new Error(`Ziel ${outDir} ist kein Ordner.`);
  const foreign = fs.readdirSync(outDir).filter(f => !DIST_FILES.includes(f));
  if (foreign.length) throw new Error(`Zielordner ${outDir} enthaelt fremde Dateien (${foreign.slice(0, 5).join(', ')}). Bitte leeren Ordner angeben.`);
}

const escHtml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Liest rechtstexte.local.json; null, wenn es die Datei nicht gibt. Prueft die Pflichtangaben. */
function readLegal(file = LEGAL_FILE) {
  if (!fs.existsSync(file)) return null;
  let data;
  try { data = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) { throw new Error(`${path.basename(file)} ist kein gueltiges JSON (${e.message}).`); }
  return checkLegal(data, path.basename(file));
}

function checkLegal(data, label = 'Rechtstexte') {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error(`${label}: erwartet ein Objekt mit den Angaben.`);
  const missing = LEGAL_KEYS.filter(k => typeof data[k] !== 'string' || !data[k].trim() || /^\[.*\]$/.test(data[k].trim()));
  if (missing.length) throw new Error(`${label}: fehlende Angaben: ${missing.join(', ')}.`);
  if (data.telefon != null && typeof data.telefon !== 'string') throw new Error(`${label}: "telefon" muss Text sein.`);
  return data;
}

/**
 * Setzt die Angaben in eine Rechtstext-Seite ein: Platzhalter ersetzen, leere Telefon-Zeile entfernen,
 * Ausfuell-Kommentar und Hinweis-Kasten loeschen.
 */
function fillLegal(html, data) {
  if (!(data.telefon || '').trim()) html = html.replace(/<br>\s*Telefon:\s*<span class="ph" data-ph="telefon">[^<]*<\/span>/, '');
  html = html.replace(/<span class="ph" data-ph="([A-Za-z]+)">[\s\S]*?<\/span>/g, (m, key) => {
    if (typeof data[key] !== 'string') throw new Error(`Platzhalter "${key}" hat keinen Wert in den Rechtstext-Angaben.`);
    return escHtml(data[key].trim());
  });
  html = html.replace(/[ \t]*<!--\s*AUSFUELLEN[\s\S]*?-->\r?\n?/g, '');
  html = html.replace(/[ \t]*<p class="note-box">[\s\S]*?<\/p>\r?\n?/g, '');
  return html;
}

/**
 * Baut dist/. legal: Angaben fuer die Rechtstexte; undefined = aus rechtstexte.local.json lesen,
 * null = Vorlagen unveraendert kopieren. Ergebnis: open = Seiten, in denen noch Platzhalter stehen.
 */
function buildDist(outDir = path.join(ROOT, 'dist'), legal) {
  outDir = path.resolve(outDir);
  checkTarget(outDir);
  if (legal === undefined) legal = readLegal();
  else if (legal !== null) legal = checkLegal(legal);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  DIST_FILES.forEach(f => fs.cpSync(path.join(ROOT, f), path.join(outDir, f), { recursive: true }));
  if (legal) LEGAL_PAGES.forEach(f => {
    const p = path.join(outDir, f);
    fs.writeFileSync(p, fillLegal(fs.readFileSync(p, 'utf8'), legal));
  });
  const open = LEGAL_PAGES.filter(f => /class="ph"|class="note-box"/.test(fs.readFileSync(path.join(outDir, f), 'utf8')));
  return { outDir, open, legal: !!legal };
}

if (require.main === module) {
  let result;
  try {
    result = buildDist(process.argv[2] ? path.resolve(process.argv[2]) : undefined);
  } catch (e) {
    console.error(`Abbruch: ${e.message}`);
    process.exit(1);
  }
  const { outDir, open, legal } = result;
  console.log(`Fertig: ${outDir}`);
  if (legal) console.log('Rechtstexte aus rechtstexte.local.json eingesetzt.');
  console.log('Inhalt dieses Ordners per (S)FTP in das Web-Verzeichnis des Hosters hochladen.');
  if (open.length) {
    console.warn(`\nACHTUNG: In ${open.join(' und ')} stehen noch Platzhalter oder Hinweis-Kaesten.`);
    if (!legal) console.warn('Angaben in rechtstexte.local.json eintragen (Vorlage: docs/rechtstexte.beispiel.json), dann erneut bauen.');
    process.exitCode = 1;
  }
}

module.exports = { buildDist, fillLegal, checkLegal, readLegal, DIST_FILES, LEGAL_KEYS };
