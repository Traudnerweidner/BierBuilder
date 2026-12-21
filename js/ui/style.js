// ============================================================
// js/ui/style.js
// Zweck:    Stilwahl, gruppierte Auswahllisten und Schuettungsmodus (Stil/Frei).
// ============================================================
/**
 * Fuellt ein Stil-Dropdown mit optgroups. Optionale Leeroption fuer den Start;
 * 'eigen' erscheint nur auf ausdruecklichen Wunsch in einer eigenen Gruppe.
 * Neue, nicht in STYLE_GROUPS gefuehrte Stile bleiben unter 'Weitere Stile' sichtbar.
 */
function fillStyleSelect(sel,{empty=false,includeOwn=true}={}){
  if(empty) sel.add(new Option('– Bierstil wählen –',''));
  const assigned=new Set();
  const addGroup=(label,keys)=>{
    const available=keys.filter(k=>STYLES[k]&&!STYLES[k].none&&!assigned.has(k));
    if(!available.length) return;
    const og=document.createElement('optgroup'); og.label=label;
    available.forEach(k=>{ og.appendChild(new Option(STYLES[k].n,k)); assigned.add(k); });
    sel.appendChild(og);
  };
  STYLE_GROUPS.forEach(([label,keys])=>addGroup(label,keys));
  addGroup('Weitere Stile',Object.keys(STYLES).filter(k=>!assigned.has(k)&&!STYLES[k].none));
  if(includeOwn){
    const own=Object.keys(STYLES).filter(k=>STYLES[k].none);
    if(own.length){
      const og=document.createElement('optgroup'); og.label='Ohne Stilvorgabe';
      own.forEach(k=>og.appendChild(new Option(STYLES[k].n,k)));
      sel.appendChild(og);
    }
  }
}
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
 * Wechselt den Bierstil und setzt alles auf dessen Standardwerte zurueck:
 * Standardstammwuerze, Schuettung, Zusaetze, Hopfenplan, Wasser-Empfehlung, Hefe, Lagerzeit, Maischerasten, Ziel-IBU, Kochzeit.
 * Im freien Modus bleibt die Gesamtmenge erhalten und wird nach dem Stil neu aufgeteilt.
 * Nur der Start kann malt/hops auf false setzen; dann bleibt der jeweilige Bereich leer.
 */
function setStyle(key,{malt=true,hops=true}={}){
  const prevTotal=state.free?sumKg():0;
  state.style=key; state.boil=null;
  const s=STYLES[key];
  $('style').value=key;
  $('og').value=s.og[2];
  $('ogRange').textContent=s.none?'':`(Stil: ${s.og[0]}–${s.og[1]} °P)`;
  const needsDefault=state.free&&prevTotal<=0&&malt;
  // Bei einem leeren Freirezept gibt es keine Gesamtmenge zu erhalten. Dann die Stil-Standardmenge
  // inklusive Zusätze berechnen und anschließend in den freien Modus uebernehmen.
  if(needsDefault) state.free=false;
  if(malt) loadGrist(s.grist); else state.grist=[];
  if(needsDefault){
    loadAdds(key);
    const r=calc();
    state.grist.forEach((g,i)=>{ g.kg=Math.round((r.parts[i]?r.parts[i].kg:0)*100)/100; });
    state.free=true;
  } else {
    syncFree(prevTotal);
    loadAdds(key);
    calc();
  }
  if(hops) loadHops(key); else state.hops=[];
  waterAuto();
  state.yeast=0; state.fTemp=null; state.fStyle=null; state.lagerDays=null; state.mash=null; state.ibuTarget=null;
  render();
}
/** Zeigt den Brauhinweis des Stils (STYLES.note) im Tab Rezept. */
function renderStyleNote(){ const e=$('styleNote'); if(!e) return; const n=STYLES[state.style].note; e.textContent=n||''; e.style.display=n?'':'none'; }
/** true, wenn die Zusatzmalze zusammen mehr als 100 % ergeben (Basismalz waere negativ). */
const others100=r=>state.grist.slice(1).reduce((a,g)=>a+g.pct,0)>100;
