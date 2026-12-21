// ============================================================
// js/ui/start.js
// Zweck:    Tab "Start", Schritt 2 "Rezept beginnen": zwei sichtbare Wege
//             - Selbst gestalten: komplett leeres Rezept ohne Stilvorgabe
//             - Mit Stilwerten starten: Standardwerte, Malz und Hopfen optional getrennt
//           und am Ende "gespeichertes Rezept laden / Datei importieren". Ausserdem: Rueckfrage bei geaendertem
//           Rezept und Anzeige "Gestartet mit ..." im Tab Rezept.
// Benoetigt: ui/style.js (setStyle, loadGrist, applyMode), calc/*, features/storage.js, ui/nav.js (showTab)
// ============================================================
/**
 * Merkt den aktuellen Rezeptzustand als "unveraendert" (nach Start, Laden, Speichern).
 * confirmReplace() fragt nur nach, wenn sich das Rezept seitdem geaendert hat.
 * Ausser beim Speichern (keepUndo) wird die Rueckgaengig-Liste geleert, damit sie kein anderes Rezept zurueckholt.
 */
function markBaseline(keepUndo){
  state.baseline=JSON.stringify(snapshot());
  if(!keepUndo&&typeof clearUndo==='function') clearUndo();
  if(!keepUndo&&typeof showImportNotes==='function') showImportNotes([]);
  if(typeof saveDraft==='function') saveDraft();
}
/** true, wenn das Rezept seit markBaseline() geaendert wurde. */
const recipeChanged=()=>!!state.baseline&&JSON.stringify(snapshot())!==state.baseline;
/** Vor dem Ersetzen des Rezepts: bei Aenderungen nachfragen. Rueckgabe true = weitermachen. */
function confirmReplace(){
  return !recipeChanged()||confirm('Dein aktuelles Rezept hat ungespeicherte Änderungen und wird ersetzt.\nSpeichern kannst du es im Tab „Einkauf & Rezepte“. Trotzdem fortfahren?');
}
/** Zeigt im Tab Rezept, womit gestartet wurde (Text, kein HTML). Der Text wird fuer den Entwurf gemerkt (state.origin). */
function setOrigin(txt){ state.origin=txt||''; const e=$('originInfo'); if(e) e.textContent=txt?`Gestartet mit: ${txt}.`:''; }
/** Gemeinsamer Abschluss aller Startwege: Herkunft anzeigen, Zustand merken, in den Tab Rezept wechseln. */
function finishStart(origin){ setOrigin(origin); markBaseline(); showTab('rezept'); }

/** Laedt Stil-Standardwerte ohne Rezeptvarianten; malt/hops koennen getrennt leer bleiben. */
function startWithStyle(key,{malt=true,hops=true}={}){
  const s=STYLES[key];
  if(!s||s.none) return false;
  if(!confirmReplace()) return false;
  state.free=false; applyMode();
  setStyle(key,{malt,hops});
  const omitted=[!malt?'Malz':null,!hops?'Hopfen':null].filter(Boolean);
  finishStart(`Stilstandard „${s.n}“${omitted.length?` (ohne ${omitted.join(' und ')})`:''}`);
  return true;
}
/**
 * Selbst gestalten: komplett leeres Rezept ohne Stilvorgabe (NO_STYLE) - keine Malze, keine Hopfengaben.
 * Hefe, Rasten, Wasser und Gaerplan bekommen neutrale Startwerte. free = true: Malzmengen in kg.
 */
function startOwn(free){
  if(!confirmReplace()) return;
  state.free=false; applyMode();
  setStyle(NO_STYLE);
  state.grist=[]; state.hops=[]; state.ibuTarget=null;
  if(free){ state.free=true; applyMode(); }
  calc(); waterAuto(); render();
  finishStart('leerem Rezept (selbst gestaltet)');
}
/** Zeigt nur die Bereiche des gewaehlten Stils; es werden keine Rezeptvarianten erzeugt. */
function renderStartStyleInfo(){
  const key=$('startStyle').value, s=STYLES[key], info=$('startStyleInfo');
  if(!s||s.none){
    info.textContent='Wähle einen Bierstil für die Standardwerte.';
    return;
  }
  info.textContent=`${s.n}: Stammwürze ${s.og[0]}–${s.og[1]} °P · Farbe ${s.ebc[0]}–${s.ebc[1]} EBC`;
}

/** Laedt das gespeicherte Rezept name (Rueckfrage bei Aenderungen) und wechselt in den Tab Rezept. */
function loadSavedRecipe(name){
  const st=readStore(); if(!name||!st[name]) return false;
  if(!confirmReplace()) return false;
  try{
    applySnapshot(st[name]); $('rName').value=name; renderMash();
    setOrigin(`gespeichertem Rezept „${name}“`); markBaseline(); showTab('rezept');
    return true;
  }catch(err){ alert(`„${name}“ kann nicht geladen werden (${err.message}).`); return false; }
}
/**
 * Importiert eine Rezeptdatei aus dem Datei-Feld input (Rueckfrage bei Aenderungen):
 * JSON (Export dieser App) oder BeerXML (andere Brauprogramme, erkannt am '<' am Anfang).
 */
function importRecipeFile(input){
  const f=input.files&&input.files[0]; if(!f) return;
  if(!confirmReplace()){ input.value=''; return; }
  f.text().then(t=>{
    const xml=/^\s*</.test(t);
    try{
      let notes=[], name='';
      if(xml){ const res=applyBeerXml(t); notes=res.notes; name=res.s.name; }
      else {
        const o=JSON.parse(t);
        if(typeof isBackupFile==='function'&&isBackupFile(o)){
          alert('Das ist eine Komplett-Sicherung, kein einzelnes Rezept. Bitte im Tab „Einkauf & Rezepte“ unter „Datensicherung“ wiederherstellen.');
          return;
        }
        const s=applySnapshot(o); name=s.name;
      }
      if(name){ $('rName').value=name; renderMash(); }
      setOrigin(`importierter Datei „${f.name}“${xml?' (BeerXML)':''}`); markBaseline(); showTab('rezept');
      if(typeof showImportNotes==='function') showImportNotes(notes);
    }catch(err){ alert(xml?`BeerXML-Datei kann nicht gelesen werden (${err.message}).`:'Datei ist kein gültiges Rezept.'); }
  }).catch(()=>alert('Datei kann nicht gelesen werden.'));
  input.value='';
}

/** Fuellt die gruppierte Stil-Auswahl (ohne "ohne Stilvorgabe") und verbindet Start, Laden und Import. */
function initStart(){
  fillStyleSelect($('startStyle'),{empty:true,includeOwn:false});
  $('startStyle').onchange=renderStartStyleInfo;
  $('startWithMalt').checked=true;
  $('startWithHops').checked=true;
  $('startStyleGo').onclick=()=>startWithStyle($('startStyle').value,{
    malt:$('startWithMalt').checked,hops:$('startWithHops').checked,
  });
  $('ownGo').onclick=()=>startOwn($('ownFree').checked);
  $('startLoad').onclick=()=>loadSavedRecipe($('startList').value);
  $('startImport').onchange=e=>importRecipeFile(e.target);
  $('startStyle').value='';
  renderStartStyleInfo();
}
