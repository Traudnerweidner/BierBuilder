// ============================================================
// js/ui/style.js
// Zweck:    Stilwahl, gruppierte Auswahllisten und kg-basierte Stil-Standardwerte.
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
/** Summe der Malzmengen in kg. */
const sumKg=()=>state.grist.reduce((a,g)=>a+(+g.kg||0),0);
/** Die Rezeptoberflaeche ist dauerhaft kg-basiert; Stilwerte sind nur Richtwerte. */
function applyMode(){
  $('og').readOnly=true;
  $('og').classList.add('locked');
  $('scaleWrap').style.display='block';
  $('modeHint').textContent='Malzmengen in kg; Stammwürze, Farbe und IBU werden berechnet. Stilwerte sind Richtwerte.';
}
/**
 * Wechselt den Bierstil und laedt die Standardwerte. Bei einer bereits bestehenden kg-Schuettung
 * bleibt deren Gesamtmenge erhalten und wird nach den neuen Stilanteilen verteilt. Bei einer
 * leeren Schuettung werden die Stil-Standardmengen aus der Ziel-Stammwuerze abgeleitet.
 * Nur der Start kann malt/hops auf false setzen; dann bleibt der jeweilige Bereich leer.
 */
function setStyle(key,{malt=true,hops=true}={}){
  const prevTotal=sumKg();
  const hadKilograms=state.grist.length>0&&state.grist.every(g=>Number.isFinite(+g.kg));
  state.style=key; state.boil=null;
  const s=STYLES[key];
  $('style').value=key;
  $('og').value=s.og[2];
  $('ogRange').textContent=s.none?'':`(Stil: ${s.og[0]}–${s.og[1]} °P)`;
  if(malt) loadGrist(s.grist); else state.grist=[];
  loadAdds(key);
  if(malt){
    if(prevTotal>0&&hadKilograms){
      state.grist.forEach(g=>{ g.kg=Math.round(prevTotal*g.pct)/100; });
      state.free=true;
      calc();
    } else {
      // Nur zum Ableiten der Start-kg wird die alte Stilberechnung intern benutzt.
      // Danach ist das Rezept dauerhaft im kg-Modus.
      state.free=false;
      const r=calc();
      state.grist.forEach((g,i)=>{ g.kg=Math.round((r.parts[i]?r.parts[i].kg:0)*100)/100; });
      state.free=true;
      calc();
    }
  } else {
    state.free=true;
    calc();
  }
  if(hops) loadHops(key); else state.hops=[];
  waterAuto();
  state.yeast=0; state.fTemp=null; state.fStyle=null; state.lagerDays=null; state.mash=null; state.ibuTarget=null;
  applyMode();
  render();
}
/** Zeigt den Brauhinweis des Stils (STYLES.note) im Tab Rezept. */
function renderStyleNote(){ const e=$('styleNote'); if(!e) return; const n=STYLES[state.style].note; e.textContent=n||''; e.style.display=n?'':'none'; }
