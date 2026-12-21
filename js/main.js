// ============================================================
// js/main.js
// Zweck:    Startpunkt. Haengt alle Eingabefelder und Knoepfe an die Funktionen und zeichnet die Seite zum ersten Mal.
// Wird als LETZTE Datei geladen, weil alles andere schon vorhanden sein muss.
// ============================================================
// ================= Event-Handler & Start =================
/**
 * Startfunktion (laeuft sofort einmal). Reihenfolge:
 *  1. Auswahllisten fuellen (Stile, Malze, Hopfen)
 *  2. Eingabefelder mit Funktionen verbinden (jede Aenderung ruft render() auf)
 *  3. Rezepte speichern/laden, Einkaufsliste, PDF, Braukasten
 *  4. Startrezept laden: setStyle('helles') -> render()
 */
(function init(){
  // --- Stil-Auswahl und Schuettung: Dropdowns fuellen, Malz hinzufuegen, Modus-Umschalter ---
  fillStyleSelect($('style'));
  // Fuellt eine Auswahlliste gruppiert (optgroup). Eintraege ohne Gruppe landen unter 'Sonstige'.
  const fillGrouped=(sel,db,groups,text,cmp)=>{
    const addGroup=(label,ids)=>{
      const og=document.createElement('optgroup'); og.label=label;
      ids.sort(cmp).forEach(k=>og.appendChild(new Option(text(db[k]),k)));
      sel.appendChild(og);
    };
    groups.forEach(([label,ids])=>addGroup(label,ids.filter(k=>db[k])));
    const ungrouped=Object.keys(db).filter(k=>!groups.some(([,ids])=>ids.includes(k)));
    if(ungrouped.length) addGroup('Sonstige',ungrouped);
  };
  const addM=$('addMalt'); addM.add(new Option('– Malz wählen –',''));
  fillGrouped(addM,MALTS,MALT_GROUPS,m=>`${m.n} (${m.ebc} EBC)`,(a,b)=>MALTS[a].ebc-MALTS[b].ebc);
  addM.onchange=()=>{ if(addM.value){ state.grist.push(state.free?{id:addM.value,pct:0,kg:0.1}:{id:addM.value,pct:2}); addM.value=''; render(); } };
  // Umschalter 'Im Stil bleiben' / 'Freie Malzmenge': beim Wechsel in den freien Modus werden die aktuellen kg uebernommen.
  document.querySelectorAll('#mode button').forEach(b=>b.onclick=()=>{
    const toFree=b.dataset.mode==='free';
    if(toFree&&!state.free){
      const r=calc();
      r.parts.forEach(p=>{ p.g.kg=Math.round(p.kg*100)/100; });
      state.free=true;
    } else if(!toFree&&state.free){
      state.free=false;
    }
    applyMode(); render();
  });
  // Skaliert im freien Modus die Malzmengen auf die Ziel-Stammwürze. Feste Zusatzextrakte bleiben unveraendert
  // und werden deshalb vor dem Faktor vom Ziel-Extrakt abgezogen.
  $('scaleBtn').onclick=()=>{
    const s=STYLES[state.style], vol=Math.max(0.1,kettleVol()), now=calc(), target=s.og[2];
    const required=extractKg(vol,target)-addExtract().kg;
    if(!(required>0)){
      alert('Die Zusätze liefern bereits mindestens die Ziel-Stammwürze. Reduziere die Zusätze oder erhöhe den Zielwert; die Malzmengen wurden nicht verändert.');
    } else if(!(now.maltExtractKg>0)){
      alert('Zum Skalieren wird zuerst eine Malzmenge größer als 0 kg benötigt.');
    } else {
      const f=required/now.maltExtractKg;
      if(Number.isFinite(f)&&f>0) state.grist.forEach(g=>{ g.kg=Math.round(clampNum(g.kg,0,MALT_KG_MAX,0)*f*100)/100; });
    }
    render();
  };

  // --- Hopfen: Hopfen hinzufuegen und Bittergabe einmalig auf die Ziel-IBU setzen ---
  const addH=$('addHop'); addH.add(new Option('– Hopfen wählen –',''));
  fillGrouped(addH,HOPS,HOP_GROUPS,h=>`${h.n} (${h.a} % α)`,(a,b)=>HOPS[a].n.localeCompare(HOPS[b].n,'de'));
  addH.onchange=()=>{ if(addH.value){ state.hops.push({id:addH.value,a:HOPS[addH.value].a,type:'boil',t:10,g:20,form:$('pellet').checked?'pellet':'leaf'}); addH.value=''; render(); } };
  $('autoBtn').onclick=()=>{
    if(!autoBitter()){ alert('Für die Bittergabe zuerst eine Koch-, Vorderwürze- oder Whirlpool-Gabe hinzufügen.'); return; }
    render();
  };

  // --- Alphasaeure-Rechner: Umrechnung und Anwenden auf eine Hopfengabe ---
  ['acG','acA0','acA1'].forEach(id=>$(id).oninput=renderAlpha);
  $('acSel').onchange=e=>{ e.target._hop=state.hops[+e.target.value]||null; renderAlpha(); };
  $('acApply').onclick=()=>{
    const h=state.hops[+$('acSel').value], n=+$('acNew').value;
    if(!h||!(n>0)) return;
    if(h.type!=='dh') h.g=Math.round(hopForAlpha(h.g,h.a,n)*10)/10;
    h.a=n;
    $('acNew').value='';
    render();
  };

  // --- Grundwerte des Rezepts: jede Aenderung rechnet alles neu ---
  $('style').onchange=e=>{
    if(!confirmReplace()){ e.target.value=state.style; return; }
    setStyle(e.target.value); setOrigin(`Stilstandard „${STYLES[state.style].n}“`); markBaseline();
  };
  ['og','vol','loss','eff','wpTemp'].forEach(id=>$(id).oninput=render);
  $('og').onchange=()=>{ normalizeInput('og',0,OG_MAX,0); render(); };
  $('vol').onchange=()=>{ normalizeInput('vol',0,1000,0); render(); };
  $('loss').onchange=()=>{ normalizeInput('loss',0,50,0); render(); };
  $('wpTemp').onchange=()=>{ normalizeInput('wpTemp',0,100,0); render(); };
  $('eff').onchange=e=>{ const v=+e.target.value; e.target.value=v>0?Math.min(100,v):((state.device&&state.device.eff)||75); render(); };
  // Schalter 'Pellets fuer alle Gaben': setzt die Form aller Pellet-/Dolden-Gaben (Cryo bleibt).
  $('pellet').onchange=()=>{ const f=$('pellet').checked?'pellet':'leaf'; state.hops.forEach(h=>{ if(h.form!=='cryo') h.form=f; }); render(); };
  $('noChill').onchange=e=>{ state.noChill=!!e.target.checked; render(); };
  // Kochzeit: leer = Vorschlag (60/90 min), sonst eigene Angabe.
  $('boilMin').oninput=e=>{ state.boil=e.target.value===''?null:+e.target.value; render(); };
  $('boilMin').onchange=e=>{ if(state.boil!=null){ state.boil=+state.boil>0?boilMinutes():null; e.target.value=state.boil==null?'':state.boil; } render(); };
  $('rName').oninput=()=>{ renderMash(); renderShop(); saveDraft(); };

  // --- Wasser: Eingabefelder fuer Ionen und Salze erzeugen und verbinden ---
  $('wIons').innerHTML=ION_KEYS.map(k=>`<label>${ION_LBL[k]}</label><input id="w_${k}" type="number" step="1" min="0">`).join('');
  $('wSalts').innerHTML=Object.entries(SALTS).map(([k,s])=>`<label>${s.n}</label><input id="s_${k}" type="number" step="0.1" min="0">`).join('');
  const W=state.water;
  // Zahl aus einem Eingabefeld, auf [min,max] begrenzt; leer/ungueltig = fallback.
  const numIn=(v,min,max,fallback)=>{ if(v===''||v==null) return fallback; const n=+v; return isFinite(n)?Math.min(max,Math.max(min,n)):fallback; };
  ION_KEYS.forEach(k=>{ const el=$('w_'+k); el.oninput=e=>{ W[k]=numIn(e.target.value,0,5000,0); render(); }; el.onchange=e=>{ e.target.value=W[k]; }; });
  Object.keys(SALTS).forEach(k=>{ const el=$('s_'+k); el.oninput=e=>{ W.salts[k]=numIn(e.target.value,0,1000,0); render(); }; el.onchange=e=>{ e.target.value=W.salts[k]; }; });
  $('wRO').oninput=e=>{ W.ro=numIn(e.target.value,0,100,0); render(); };
  $('wRO').onchange=e=>{ e.target.value=W.ro; };
  $('wPH').oninput=e=>{ W.ph=numIn(e.target.value,4,7,W.ph); render(); };
  $('wPH').onchange=e=>{ e.target.value=W.ph; };
  $('wLac').oninput=e=>{ W.lac=numIn(e.target.value,0,1000,0); render(); };
  $('wLac').onchange=e=>{ e.target.value=W.lac; };
  $('wAuto').onclick=()=>{ waterAuto(); render(); };
  $('wExpert').onchange=render;

  // --- Gaerfuehrung und Maischerasten ---
  $('fYeast').onchange=e=>{ state.yeast=+e.target.value; state.fTemp=null; render(); };
  $('fTemp').oninput=e=>{ state.fTemp=e.target.value===''?null:+e.target.value; render(); };
  $('fCo2').oninput=e=>{ state.fCo2=e.target.value===''?null:Math.max(0,+e.target.value); render(); };
  $('fLager').oninput=e=>{ state.lagerDays=e.target.value===''?null:+e.target.value; render(); };
  $('brewDate').onchange=e=>{ state.brewDate=/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)?e.target.value:null; render(); };
  $('icsBtn').onclick=downloadIcs;
  $('mashAdd').onclick=()=>{ const rr=ownRests(), last=rr[rr.length-1]; rr.splice(last[0]>=75?rr.length-1:rr.length,0,[70,15,'Neue Rast']); render(); };
  $('mashReset').onclick=()=>{ state.mash=null; render(); };

  // --- Rezepte: speichern, laden, loeschen, Export/Import (JSON), Brauzettel drucken ---
  $('rSave').onclick=()=>{
    const name=$('rName').value.trim(); if(!name){ alert('Bitte Rezeptnamen eingeben.'); return; }
    const st=readStore();
    if(Object.prototype.hasOwnProperty.call(st,name)&&!confirm(`Es gibt schon ein gespeichertes Rezept „${name}“. Überschreiben?`)) return;
    st[name]=snapshot(); if(writeStore(st)){ refreshList(name); markBaseline(true); }
  };
  $('rLoad').onclick=()=>loadSavedRecipe($('rList').value);
  $('rDel').onclick=()=>{ const n=$('rList').value, st=readStore(); if(n&&confirm(`„${n}“ löschen?`)){ delete st[n]; if(writeStore(st)) refreshList(); } };
  $('rExport').onclick=()=>{
    const data=JSON.stringify({name:$('rName').value||'Rezept',...snapshot()},null,2);
    const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));
    a.download=exportFileName($('rName').value); a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };
  $('rImport').onchange=e=>importRecipeFile(e.target);
  $('rExportXml').onclick=exportBeerXml;
  $('bkExport').onclick=exportBackup;
  $('bkImport').onchange=e=>importBackupFile(e.target);
  $('rPrint').onclick=()=>{
    const win=window.open('','_blank'); if(!win){ alert('Pop-ups für diese Seite erlauben.'); return; }
    win.document.write(sheetHtml()); win.document.close(); win.focus(); win.print();
  };

  // --- Braukasten und Einkaufshilfe ---
  ['cvVal','cvUnit'].forEach(id=>$(id).oninput=convert);
  ['meVal','meUnit','meVol'].forEach(id=>$(id).oninput=measured);

  refreshList();
  ['shZ','shPack','shStock'].forEach(id=>{ $(id).oninput=renderShop; $(id).onchange=renderShop; });
  $('shBottle').oninput=$('shBottle').onchange=()=>{ render(); runTools(); };
  const rst=document.createElement('style'); rst.textContent=REPORT_CSS; document.head.appendChild(rst);
  $('pdfBtn').onclick=exportPdf;
  initBrewMode();
  initLog();
  $('shCopy').onclick=()=>{
    const t=shopText();
    const fb=()=>{ const ta=document.createElement('textarea'); ta.value=t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); alert('Liste kopiert.'); };
    if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(()=>alert('Liste kopiert.'),fb); else fb();
  };
  $('shPrint').onclick=()=>{
    const win=window.open('','_blank'); if(!win){ alert('Pop-ups für diese Seite erlauben.'); return; }
    win.document.write(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>Einkaufsliste</title><style>body{font-family:system-ui,sans-serif;font-size:14px;max-width:700px;margin:1rem auto}pre{white-space:pre-wrap;font:inherit}</style></head><body><pre>${esc(shopText())}</pre></body></html>`);
    win.document.close(); win.focus(); win.print();
  };
  document.querySelectorAll('#tools input,#tools select').forEach(el=>{ el.addEventListener('input',runTools); el.addEventListener('change',runTools); });
  runTools();
  applyMode();
  // Farbschema, Zusaetze, Wasserprofile, Zutatenlager, Rueckgaengig und Braukasten-Vorbelegung einrichten.
  initTheme();
  initAdds();
  initWaterUi();
  initStock();
  initUndo();
  initToolFill();
  initOffline();
  // Navigation (Tabs) einrichten, dann Startrezept laden und erstmals zeichnen.
  initNav();
  initDevice();
  setStyle('helles');
  initStart();
  setOrigin('Stilstandard „Helles Lager“ (Voreinstellung)');
  markBaseline();
  // Zuletzt bearbeitetes Rezept (Entwurf) wiederherstellen; ab hier wird jede Aenderung automatisch gemerkt.
  restoreDraft();
  { const nc=$('noChill'); if(nc) nc.checked=!!state.noChill; }
  // Braukasten mit den Werten des Rezepts vorbelegen, Beschriftungen und Tabs fuer Tastatur/Screenreader verknuepfen.
  fillTool('all');
  initA11y();
})();
