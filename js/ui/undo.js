// ============================================================
// js/ui/undo.js
// Zweck:    Rueckgaengig fuer Loesch-Aktionen (Malz, Hopfen, Zusatz, Rast) und kurze Hinweise (Toast).
// Benoetigt: features/storage.js (snapshot, applySnapshot)
// ============================================================
/** Hoechstzahl gemerkter Schritte. */
const UNDO_MAX=20;
/** Gemerkte Zustaende vor einer Aktion: [{label, snap, name}]. */
state.undo=[];
/** Zeigt kurz einen Hinweis unten auf der Seite. html wird so eingesetzt (Aufrufer maskiert Texte). */
function showToast(html,ms=8000){
  const t=$('toast'); if(!t) return;
  t.innerHTML=html; t.classList.add('show');
  clearTimeout(showToast._t); showToast._t=setTimeout(()=>{ t.classList.remove('show'); },ms);
}
/**
 * Fuehrt fn aus (z. B. eine Zeile loeschen) und merkt vorher den Rezeptzustand. Danach erscheint ein Hinweis
 * mit Knopf 'Rueckgaengig'; Strg+Z (ausserhalb von Eingabefeldern) macht den letzten Schritt ebenfalls rueckgaengig.
 */
function undoable(label,fn){
  const entry={label,snap:snapshot(),name:$('rName').value};
  fn();
  state.undo.push(entry); if(state.undo.length>UNDO_MAX) state.undo.shift();
  showToast(`${esc(label)} <button type="button" id="undoBtn">Rückgängig</button>`);
  const b=$('undoBtn'); if(b) b.onclick=undo;
}
/** Vergisst alle gemerkten Schritte (nach Laden, Import oder Neustart eines Rezepts) und blendet den Hinweis aus. */
function clearUndo(){
  if(!state.undo.length) return;
  state.undo=[];
  const t=$('toast'); if(t&&$('undoBtn')){ clearTimeout(showToast._t); t.classList.remove('show'); }
}
/** Stellt den zuletzt gemerkten Zustand wieder her. */
function undo(){
  const u=state.undo.pop(); if(!u) return false;
  const base=state.baseline, origin=state.origin;
  applySnapshot(u.snap); $('rName').value=u.name;
  state.baseline=base; if(typeof setOrigin==='function') setOrigin(origin);
  if(typeof saveDraft==='function') saveDraft();
  showToast(`Rückgängig gemacht: ${esc(u.label)}`,4000);
  return true;
}
/** Strg+Z / Cmd+Z ausserhalb von Eingabefeldern = Rueckgaengig. */
function initUndo(){
  if(!document.addEventListener) return;
  document.addEventListener('keydown',e=>{
    if(!(e.ctrlKey||e.metaKey)||e.shiftKey||String(e.key).toLowerCase()!=='z') return;
    const t=e.target; if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    if(state.undo.length){ e.preventDefault(); undo(); }
  });
}
