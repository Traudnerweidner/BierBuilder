// ============================================================
// js/features/offline.js
// Zweck:    Offline-Nutzung und Installation als App (PWA). Meldet den Service Worker (sw.js) an und zeigt
//           in der Fusszeile einen Knopf "Als App installieren", wenn der Browser das anbietet.
// Hinweis:  Service Worker laufen nur ueber https:// oder http://localhost, nicht beim Oeffnen per Doppelklick (file://).
// ============================================================
/** true, wenn der Browser hier einen Service Worker erlaubt. */
function offlineSupported(){
  if(typeof navigator==='undefined'||!navigator.serviceWorker||typeof location==='undefined') return false;
  return location.protocol==='https:'||/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname||'');
}
/** Meldet sw.js an und verbindet den Installieren-Knopf. */
function initOffline(){
  const info=$('offlineInfo'), btn=$('installBtn');
  if(offlineSupported()){
    navigator.serviceWorker.register('sw.js').then(()=>{ if(info) info.textContent='Offline verfügbar.'; }).catch(()=>{});
  }
  if(!btn||typeof window==='undefined'||!window.addEventListener) return;
  let prompt=null;
  window.addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); prompt=e; btn.style.display=''; });
  window.addEventListener('appinstalled',()=>{ prompt=null; btn.style.display='none'; });
  btn.onclick=()=>{
    if(!prompt) return;
    prompt.prompt();
    if(prompt.userChoice) prompt.userChoice.finally(()=>{ prompt=null; btn.style.display='none'; });
  };
}
