'use strict';
// Lokaler Testserver: liefert die App unter http://localhost:8000 aus, so wie sie spaeter beim Hoster laeuft.
// - nur die Dateien, die auch "npm run dist" hochlaedt (DIST_FILES), alles andere ergibt 404
// - dieselben Sicherheits-Header wie die .htaccess (werden direkt daraus gelesen, damit beides gleich bleibt)
// - nur von diesem Rechner erreichbar (127.0.0.1), keine Pakete noetig
// - mit --lan im Heimnetz erreichbar (0.0.0.0), z. B. zum Testen auf dem Handy im selben WLAN
// Aufruf: npm start   (oder: node scripts/serve.js [Port])
//         npm run start:lan   (oder: node scripts/serve.js --lan [Port])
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

/** true, wenn child ein echter Datei-Nachfahre von parent ist (nicht parent selbst). */
function isWithin(parent, child) {
  const rel = path.relative(parent, child);
  return rel !== '' && rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
}

/** Wandelt eine URL in einen Dateipfad um, wenn sie zu den ausgelieferten Dateien gehoert; sonst null. */
function resolveFile(urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath.split('?')[0]); } catch { return null; }
  // Die App verwendet in URLs ausschliesslich '/'. Ein Backslash waere unter Windows ein Pfad-Trenner
  // und darf deshalb weder direkt noch URL-kodiert als Dateiname interpretiert werden.
  if (p.includes('\\') || p.includes('\0')) return null;
  if (p.endsWith('/')) p += 'index.html';
  const rel = path.posix.normalize(p).replace(/^\/+/, '');
  if (!rel || rel === '.' || rel === '..' || rel.startsWith('../') || rel.split('/').includes('..')) return null;
  const top = rel.split('/')[0];
  if (!DIST_FILES.includes(top) || top === '.htaccess') return null;
  const file = path.resolve(ROOT, rel);
  if (!isWithin(ROOT, file)) return null;
  try {
    // realpath verhindert zusätzlich, dass ein Symlink aus einem erlaubten Ordner herauszeigt.
    const rootReal = fs.realpathSync(ROOT), fileReal = fs.realpathSync(file);
    if (!isWithin(rootReal, fileReal)) return null;
    const realTop = path.relative(rootReal, fileReal).split(path.sep)[0];
    if (!DIST_FILES.includes(realTop) || realTop === '.htaccess') return null;
    return fs.statSync(fileReal).isFile() ? fileReal : null;
  } catch { return null; }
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

/** IPv4-Adressen dieses Rechners im lokalen Netz (ohne 127.x und automatische 169.254.x-Adressen). */
function lanAddresses(ifaces = require('node:os').networkInterfaces()) {
  return Object.values(ifaces).flat()
    .filter(a => a && (a.family === 'IPv4' || a.family === 4) && !a.internal && !a.address.startsWith('169.254.'))
    .map(a => a.address);
}

/** Liest die Aufrufparameter: [Port] und --lan (im Heimnetz erreichbar). */
function parseArgs(argv) {
  const lan = argv.includes('--lan');
  const port = Number(argv.find(a => /^\d+$/.test(a))) || 8000;
  return { lan, port, host: lan ? '0.0.0.0' : HOST };
}

if (require.main === module) {
  const { lan, port, host } = parseArgs(process.argv.slice(2));
  const server = createServer();
  server.on('error', e => {
    console.error(e.code === 'EADDRINUSE' ? `Port ${port} ist belegt. Anderen Port angeben: node scripts/serve.js ${lan ? '--lan ' : ''}8080` : e.message);
    process.exit(1);
  });
  server.listen(port, host, () => {
    console.log(`Brau-Tool laeuft auf http://localhost:${port}  (beenden mit Strg+C)`);
    if (!lan) return;
    const ips = lanAddresses();
    console.log(ips.length
      ? `Im Heimnetz (z. B. auf dem Handy im selben WLAN):\n${ips.map(ip => `  http://${ip}:${port}`).join('\n')}`
      : 'Keine Netzwerkadresse gefunden - ist der Rechner mit einem WLAN/LAN verbunden?');
    console.log('Hinweise: Fragt die Windows-Firewall nach, nur "Private Netzwerke" zulassen.\n' +
      '          Ueber http://<IP> fehlen Offline-Modus und "Bildschirm bleibt an" (nur mit https oder localhost).\n' +
      '          Nur in vertrauenswuerdigen Netzen verwenden, nicht im oeffentlichen WLAN.');
  });
}

module.exports = { createServer, readHtaccessHeaders, resolveFile, lanAddresses, parseArgs };
