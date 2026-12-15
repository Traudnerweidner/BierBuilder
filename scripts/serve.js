'use strict';
// Lokaler Testserver: liefert die App unter http://localhost:8000 aus, so wie sie spaeter beim Hoster laeuft.
// - nur die Dateien, die auch "npm run dist" hochlaedt (DIST_FILES), alles andere ergibt 404
// - dieselben Sicherheits-Header wie die .htaccess (werden direkt daraus gelesen, damit beides gleich bleibt)
// - nur von diesem Rechner erreichbar (127.0.0.1), keine Pakete noetig
// Aufruf: npm start   (oder: node scripts/serve.js [Port])
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { DIST_FILES } = require('./dist');

const ROOT = path.join(__dirname, '..');
const HOST = '127.0.0.1';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.png': 'image/png',
};

/** Liest die aktiven Zeilen 'Header always set Name "Wert"' aus der .htaccess (auskommentierte Zeilen nicht). */
function readHtaccessHeaders(file = path.join(ROOT, '.htaccess')) {
  const headers = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*Header\s+always\s+set\s+([\w-]+)\s+"([^"]*)"/i);
    if (m) headers[m[1]] = m[2];
  }
  return headers;
}

/** Wandelt eine URL in einen Dateipfad um, wenn sie zu den ausgelieferten Dateien gehoert; sonst null. */
function resolveFile(urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath.split('?')[0]); } catch { return null; }
  if (p.endsWith('/')) p += 'index.html';
  const rel = path.posix.normalize(p).replace(/^\/+/, '');
  if (rel.startsWith('..') || rel.includes('\0')) return null;
  const top = rel.split('/')[0];
  if (!DIST_FILES.includes(top) || top === '.htaccess') return null;
  const file = path.join(ROOT, rel);
  return fs.existsSync(file) && fs.statSync(file).isFile() ? file : null;
}

function createServer() {
  const security = readHtaccessHeaders();
  return http.createServer((req, res) => {
    const file = req.method === 'GET' || req.method === 'HEAD' ? resolveFile(req.url) : null;
    const headers = { ...security, 'Cache-Control': 'no-cache' };
    if (!file) {
      res.writeHead(404, { ...headers, 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 – nicht gefunden');
    }
    res.writeHead(200, { ...headers, 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

if (require.main === module) {
  const port = Number(process.argv[2]) || 8000;
  const server = createServer();
  server.on('error', e => {
    console.error(e.code === 'EADDRINUSE' ? `Port ${port} ist belegt. Anderen Port angeben: node scripts/serve.js 8080` : e.message);
    process.exit(1);
  });
  server.listen(port, HOST, () => {
    console.log(`Brau-Tool laeuft auf http://localhost:${port}  (beenden mit Strg+C)`);
  });
}

module.exports = { createServer, readHtaccessHeaders, resolveFile };
