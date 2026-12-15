// ============================================================
// js/ui/style.js
// Zweck:    Stilwahl, Schuettungsmodus (Stil/Frei) und Rezeptvorlagen.
// ============================================================
/** Setzt state.grist aus einer Liste [[Malz-ID, %, min, max], ...]. */
function loadGrist(list){ state.grist=list.map(x=>({id:x[0],pct:x[1],min:x[2],max:x[3]})); }
/** Im freien Modus: rechnet die Prozentanteile mit einer Gesamtmenge in kg um, damit sie beim Stilwechsel erhalten bleibt. */
function syncFree(prevTotal){ if(state.free&&prevTotal>0) state.grist.forEach(g=>{ g.kg=Math.round(prevTotal*g.pct)/100; }); }
/** Summe der Malzmengen in kg (freier Modus). */
const sumKg=()=>state.grist.reduce((a,g)=>a+(+g.kg||0),0);
/** Aktualisiert den Umschalter 'Im Stil bleiben / Freie Malzmenge', sperrt das Stammwuerze-Feld im freien Modus und zeigt den Hinweistext. */
function applyMode(){
  document.querySelectorAll('#mode button').forEach(b=>b.classList.toggle('active',(b.dataset.mode==='free')===!!state.free));
  $('og').readOnly=state.free;
  $('og').classList.toggle('locked',!!state.free);
  $('scaleWrap').style.display=state.free?'block':'none';
  $('modeHint').textContent=state.free
    ?'Du gibst die Malzmenge (kg) in der Schüttung selbst ein, die Stammwürze wird daraus berechnet.'
    :'Die Stammwürze (Stil) bestimmt die Malzmenge, Anteile in % einstellbar.';
}
/**
 * Wechselt den Bierstil und setzt alles darauf zurueck (Grundrezept des Stils):
 * Standardstammwuerze, Schuettung, Zusaetze, Hopfenplan, Wasser-Empfehlung, Hefe, Lagerzeit, Maischerasten, Ziel-IBU, Kochzeit.
 * Im freien Modus bleibt die Gesamtmenge erhalten und wird nach dem Stil neu aufgeteilt.
 * Rezeptvorlagen des Stils werden im Tab Start angeboten (ui/start.js).
 */
function setStyle(key){
  const prevTotal=state.free?sumKg():0;
  state.style=key; state.boil=null;
  const s=STYLES[key];
  $('style').value=key;
  $('og').value=s.og[2];
  $('ogRange').textContent=s.none?'':`(Stil: ${s.og[0]}–${s.og[1]} °P)`;
  loadGrist(s.grist);
  syncFree(prevTotal);
  loadAdds(key);
  calc();
  loadHops(key);
  waterAuto();
  state.yeast=0; state.fTemp=null; state.fStyle=null; state.lagerDays=null; state.mash=null; state.ibuTarget=null;
  render();
}
/** Zeigt den Brauhinweis des Stils (STYLES.note) im Tab Rezept. */
function renderStyleNote(){ const e=$('styleNote'); if(!e) return; const n=STYLES[state.style].note; e.textContent=n||''; e.style.display=n?'':'none'; }
/** true, wenn die Zusatzmalze zusammen mehr als 100 % ergeben (Basismalz waere negativ). */
const others100=r=>state.grist.slice(1).reduce((a,g)=>a+g.pct,0)>100;
