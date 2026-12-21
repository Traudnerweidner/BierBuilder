// ============================================================
// sw.js – Service Worker fuer die Offline-Nutzung (PWA)
// Zweck:    Legt alle Dateien der Seite im Cache des Browsers ab, damit das Brau-Tool auch ohne Internet
//           (z. B. am Braukessel) funktioniert. Es werden nur eigene Dateien derselben Adresse geladen,
//           keine Daten verschickt.
// Strategie: zuerst das Netz (Updates kommen sofort an), bei Fehler oder nach 4 s der Cache.
// Neue Dateien in index.html muessen auch in FILES stehen (prueft tests/pwa.test.js).
// ============================================================
const CACHE='brau-tool-v6';
const FILES=[
  './','index.html','impressum.html','datenschutz.html','favicon.svg','icon-maskable.svg','manifest.webmanifest','css/style.css',
  'css/fonts/SourceSerif4-Semibold.woff2',
  'js/core/state.js','js/core/format.js','js/core/color.js','js/core/units.js',
  'js/data/malts.js','js/data/adjuncts.js','js/data/styles.js','js/data/abv-ranges.js','js/data/beers.js','js/data/hops.js',
  'js/data/water.js','js/data/yeast.js','js/data/lager.js','js/data/mash.js','js/data/devices.js',
  'js/calc/recipe.js','js/calc/hops.js','js/calc/water.js','js/calc/mash.js','js/calc/fermentation.js','js/calc/tools.js',
  'js/ui/hops.js','js/ui/aroma.js','js/ui/adds.js','js/ui/water.js','js/ui/ferment.js','js/ui/mash-edit.js','js/ui/units.js',
  'js/ui/style.js','js/ui/device.js','js/ui/grist.js','js/ui/alpha.js','js/ui/start.js','js/ui/undo.js',
  'js/ui/theme.js','js/ui/a11y.js','js/ui/render.js',
  'js/report/css.js','js/report/charts.js','js/report/report.js',
  'js/features/storage.js','js/features/brauzettel.js','js/features/shop.js','js/features/stock.js','js/features/calendar.js',
  'js/features/tools.js','js/features/beerxml.js','js/features/backup.js','js/features/brewmode.js','js/features/sudbuch.js','js/features/offline.js',
  'js/ui/nav.js','js/main.js',
];
const NET_TIMEOUT_MS=4000;

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys()
    .then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim()));
});

/** Antwort aus dem Cache; Seitenaufrufe ohne Treffer bekommen index.html. */
function fromCache(req){
  return caches.match(req,{ignoreSearch:true}).then(r=>r||(req.mode==='navigate'?caches.match('index.html'):undefined));
}
/** Netz zuerst (Antwort wird im Cache aktualisiert), sonst Cache. */
function networkFirst(req){
  return new Promise(resolve=>{
    let done=false;
    const finish=r=>{ if(!done&&r){ done=true; resolve(r); } };
    const timer=setTimeout(()=>{ fromCache(req).then(finish); },NET_TIMEOUT_MS);
    fetch(req).then(res=>{
      if(res&&res.ok&&res.type==='basic'){ const copy=res.clone(); caches.open(CACHE).then(c=>c.put(req,copy)); }
      clearTimeout(timer); finish(res);
    }).catch(()=>{
      clearTimeout(timer);
      fromCache(req).then(r=>{ finish(r||Response.error()); });
    });
  });
}
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin) return;
  e.respondWith(networkFirst(req));
});
