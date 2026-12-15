'use strict';
// Stellt im Ordner dist/ genau die Dateien zusammen, die auf den Webspace hochgeladen werden.
// Aufruf: npm run dist   (oder: node scripts/dist.js [Zielordner])
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const DIST_FILES = ['index.html', 'impressum.html', 'datenschutz.html', 'favicon.svg', 'icon-maskable.svg', 'manifest.webmanifest', 'sw.js', '.htaccess', 'css', 'js'];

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

function buildDist(outDir = path.join(ROOT, 'dist')) {
  outDir = path.resolve(outDir);
  checkTarget(outDir);
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  DIST_FILES.forEach(f => fs.cpSync(path.join(ROOT, f), path.join(outDir, f), { recursive: true }));
  const open = ['impressum.html', 'datenschutz.html']
    .filter(f => /class="ph"|class="note-box"/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
  return { outDir, open };
}

if (require.main === module) {
  let result;
  try {
    result = buildDist(process.argv[2] ? path.resolve(process.argv[2]) : undefined);
  } catch (e) {
    console.error(`Abbruch: ${e.message}`);
    process.exit(1);
  }
  const { outDir, open } = result;
  console.log(`Fertig: ${outDir}`);
  console.log('Inhalt dieses Ordners per (S)FTP in das Web-Verzeichnis des Hosters hochladen.');
  if (open.length) {
    console.warn(`\nACHTUNG: In ${open.join(' und ')} stehen noch Platzhalter oder Hinweis-Kaesten. Vor dem Veroeffentlichen ausfuellen!`);
    process.exitCode = 1;
  }
}

module.exports = { buildDist, DIST_FILES };
