// ============================================================
// js/ui/start.js
// Zweck:    Tab "Start", Schritt 2 "Rezept beginnen": ein Fenster mit zwei Wegen
//             - Nach Vorlage: Bierstil oder Vorbild-Bier -> fertige Vorlage (hier) oder Zielwerte (ui/clone.js)
//             - Selbst gestalten: komplett leeres Rezept ohne Stilvorgabe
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

/**
 * Nach Vorlage: Grundrezept (idx = null) oder Rezeptvorlage idx des Stils key laden.
 * Vorlagen ersetzen die Schuettung des Grundrezepts; Hopfen, Hefe und Rasten kommen aus dem Stil.
 */
function startTemplate(key,idx){
  if(!confirmReplace()) return;
  state.free=false; applyMode();
  setStyle(key);
  const s=STYLES[key];
  let name=`Grundrezept „${s.n}“`;
  if(idx!=null&&s.recipes[idx]){
    const r=s.recipes[idx];
    loadGrist(r.grist.map(x=>{ const d=s.grist.find(g=>g[0]===x[0])||[]; return [x[0],x[1],d[2],d[3]]; }));
    calc(); waterAuto(); render();
    name=`Vorlage „${r.n}“ (${s.n})`;
  }
  finishStart(name);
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
/** Zeigt Eckdaten des gewaehlten Stils und die Knoepfe fuer Grundrezept und Vorlagen. */
function renderStartTemplates(){
  const key=$('startStyle').value, s=STYLES[key], box=$('startTemplates');
  box.innerHTML='';
  if(!s){
    $('startStyleInfo').textContent='';
    const p=document.createElement('p'); p.className='sect-desc'; p.textContent='Wähle oben zuerst einen Bierstil oder ein Vorbild-Bier.';
    box.appendChild(p);
    return;
  }
  const t=typeof styleTargets==='function'?styleTargets(key):null;
  $('startStyleInfo').textContent=`${s.n}: Stammwürze ${s.og[0]}–${s.og[1]} °P · Farbe ${s.ebc[0]}–${s.ebc[1]} EBC`+(t?` · ca. ${t.abv} % Alkohol · ca. ${t.ibu} IBU`:'');
  const add=(label,sub,idx)=>{
    const b=document.createElement('button'); b.type='button'; b.className='recipe';
    b.textContent=label+(sub?` – ${sub}`:'');
    b.onclick=()=>startTemplate(key,idx);
    box.appendChild(b);
  };
  add(`Grundrezept ${s.n}`,'Standardschüttung des Stils',null);
  s.recipes.forEach((r,i)=>add(r.n,r.grist.map(x=>`${MALTS[x[0]].n} ${x[1]} %`).join(', '),i));
}
/** Schaltet zwischen den Wegen "Nach Vorlage" ('tpl') und "Selbst gestalten" ('own') um. */
function setStartMode(m){
  $('startTpl').style.display=m==='own'?'none':'';
  $('startOwn').style.display=m==='own'?'':'none';
  document.querySelectorAll('#startMode button').forEach(b=>b.classList.toggle('active',b.dataset.start===m));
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

/** Fuellt die Stil-Auswahl (ohne den Zustand "ohne Stilvorgabe"), verbindet Umschalter, Knoepfe und Laden/Import. */
function initStart(){
  $('startStyle').add(new Option('– Bierstil wählen –',''));
  Object.entries(STYLES).filter(([,s])=>!s.none).forEach(([k,s])=>$('startStyle').add(new Option(s.n,k)));
  $('startStyle').onchange=()=>{ renderStartTemplates(); if(typeof cloneStyleChanged==='function') cloneStyleChanged(); };
  document.querySelectorAll('#startMode button').forEach(b=>b.onclick=()=>setStartMode(b.dataset.start));
  $('ownGo').onclick=()=>startOwn($('ownFree').checked);
  $('startLoad').onclick=()=>loadSavedRecipe($('startList').value);
  $('startImport').onchange=e=>importRecipeFile(e.target);
  $('startStyle').value='';
  setStartMode('tpl');
  renderStartTemplates();
}
