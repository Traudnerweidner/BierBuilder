// ============================================================
// js/features/stock.js
// Zweck:    Zutatenlager: Bestand an Malz (kg), Hopfen (g), Hefe (Paeckchen/Packungen) und Zusaetzen (g).
//           Die Einkaufsliste zieht den Bestand ab; nach dem Brauen werden die Rezeptmengen abgebucht.
// Speicher: localStorage 'bierapp-lager'
// ============================================================
/** Schluessel im localStorage fuer das Zutatenlager. */
const STOCK_STORE='bierapp-lager';
/** Arten im Lager: Datenbank, Anzeigename und Einheit. */
const STOCK_TYPES={
  malt:{n:'Malz',db:()=>MALTS,unit:()=>'kg',step:0.05},
  hop:{n:'Hopfen',db:()=>HOPS,unit:()=>'g',step:1},
  yeast:{n:'Hefe',db:()=>YEASTS,unit:id=>YEASTS[id]&&YEASTS[id].liq?'Packungen':`Päckchen (${String(DRY_SACHET_G).replace('.',',')} g)`,step:1},
  add:{n:'Zusatz',db:()=>ADJUNCTS,unit:()=>'g',step:1},
};
/** Liest das Lager [{t, id, amt}] und verwirft ungueltige Eintraege. */
function loadStock(){
  try{
    const a=JSON.parse(localStorage.getItem(STOCK_STORE)); if(!Array.isArray(a)) return [];
    const seen=new Set();
    return a.filter(x=>x&&STOCK_TYPES[x.t]&&typeof x.id==='string'&&Object.prototype.hasOwnProperty.call(STOCK_TYPES[x.t].db(),x.id)&&!seen.has(x.t+':'+x.id)&&seen.add(x.t+':'+x.id))
      .slice(0,500).map(x=>({t:x.t,id:x.id,amt:Math.min(100000,Math.max(0,+x.amt||0))}));
  }catch(e){ return []; }
}
/** Speichert das Lager. */
function saveStock(){ try{ localStorage.setItem(STOCK_STORE,JSON.stringify(state.stock)); return true; }catch(e){ alert('Lager kann nicht gespeichert werden (Browser-Speicher voll oder gesperrt).'); return false; } }
/** Bestand einer Zutat (0, wenn nicht im Lager). */
const stockAmt=(t,id)=>{ const x=(state.stock||[]).find(s=>s.t===t&&s.id===id); return x?x.amt:0; };
/**
 * Bedarf des aktuellen Rezepts je Zutat: {'t:id': {t, id, need}} - Malz in kg (aus calc), Hopfen in g (Summe je Sorte),
 * Hefe in Paeckchen bzw. Packungen (fermCalc), Zusaetze in g (Summe je Zusatz).
 */
function recipeNeeds(){
  const out={}, put=(t,id,v)=>{ const k=t+':'+id; (out[k]=out[k]||{t,id,need:0}).need+=v; };
  calc().parts.forEach(p=>{ if(p.kg>0.0005) put('malt',p.g.id,p.kg); });
  state.hops.forEach(h=>{ if(h.g>0) put('hop',h.id,h.g); });
  const f=fermCalc(); put('yeast',f.yk,f.liq?f.packs:drySachets(f.gTot));
  (state.adds||[]).forEach(a=>{ if(ADJUNCTS[a.id]&&a.g>0) put('add',a.id,+a.g); });
  return out;
}
/** Zahl passend zur Einheit formatieren. */
const stockFmt=(t,v)=>t==='malt'?(Math.round(v*100)/100).toFixed(2):String(Math.round(v*10)/10);
/** Zeichnet die Lagertabelle (Bestand editierbar, Bedarf des Rezepts, fehlende Menge). */
function renderStock(){
  const tb=$('stockTable'); if(!tb) return;
  if(!Array.isArray(state.stock)) state.stock=[];
  const need=recipeNeeds();
  tb.innerHTML='';
  if(!state.stock.length){ const tr=document.createElement('tr'); tr.innerHTML='<td colspan="6"><small>Das Lager ist leer. Unten eine Zutat aufnehmen oder alle Rezeptzutaten übernehmen.</small></td>'; tb.appendChild(tr); }
  state.stock.forEach((s,i)=>{
    const T=STOCK_TYPES[s.t], d=T.db()[s.id], n=esc(d.n), nd=need[s.t+':'+s.id];
    const miss=nd?Math.max(0,nd.need-s.amt):0;
    const tr=document.createElement('tr');
    tr.innerHTML=`<td>${n}</td><td><small>${T.n}</small></td>
      <td><input type="number" min="0" step="${T.step}" value="${stockFmt(s.t,s.amt)}" aria-label="Bestand ${n}"></td><td><small>${esc(T.unit(s.id))}</small></td>
      <td>${nd?`${stockFmt(s.t,nd.need)} ${miss>0?`<b class="warn">fehlt ${stockFmt(s.t,miss)}</b>`:'<b class="ok">reicht</b>'}`:'<small>–</small>'}</td>
      <td><button type="button" aria-label="${n} aus dem Lager löschen">✕</button></td>`;
    tr.querySelector('input').onchange=e=>{ s.amt=Math.max(0,+e.target.value||0); saveStock(); renderStock(); renderShop(); };
    onPress(tr.querySelector('button'),()=>{ state.stock.splice(i,1); saveStock(); renderStock(); renderShop(); });
    tb.appendChild(tr);
  });
}
/** Nimmt eine Zutat ins Lager auf bzw. erhoeht den Bestand. */
function stockPut(t,id,amt){
  if(!STOCK_TYPES[t]||!STOCK_TYPES[t].db()[id]) return;
  const x=state.stock.find(s=>s.t===t&&s.id===id);
  if(x) x.amt=Math.max(0,x.amt+amt); else state.stock.push({t,id,amt:Math.max(0,amt)});
}
/** Bucht die Rezeptmengen vom Lager ab (nach Rueckfrage). Fehlende Zutaten bleiben bei 0. */
function stockBook(){
  const need=Object.values(recipeNeeds()).filter(n=>state.stock.some(s=>s.t===n.t&&s.id===n.id));
  if(!need.length){ alert('Keine Rezeptzutat ist im Lager – nichts abzubuchen.'); return; }
  if(!confirm(`Rezeptmengen von ${need.length} Zutat(en) vom Lager abbuchen?`)) return;
  need.forEach(n=>{ const s=state.stock.find(x=>x.t===n.t&&x.id===n.id); s.amt=Math.max(0,Math.round((s.amt-n.need)*1000)/1000); });
  saveStock(); renderStock(); renderShop();
  if(typeof showToast==='function') showToast('Rezeptmengen vom Lager abgebucht.',4000);
}
/** Fuellt die Auswahl 'Zutat ins Lager aufnehmen' und verbindet die Knoepfe. */
function initStock(){
  state.stock=loadStock();
  const sel=$('stockAdd'); if(!sel) return;
  sel.add(new Option('– Zutat wählen –',''));
  const grp=(label,t,ids,db)=>{ const og=document.createElement('optgroup'); og.label=label; ids.filter(k=>db[k]).forEach(k=>og.appendChild(new Option(db[k].n,t+':'+k))); sel.appendChild(og); };
  MALT_GROUPS.forEach(([l,ids])=>grp('Malz · '+l,'malt',ids,MALTS));
  HOP_GROUPS.forEach(([l,ids])=>grp('Hopfen · '+l,'hop',ids,HOPS));
  YEAST_GROUPS.forEach(([l,ids])=>grp('Hefe · '+l,'yeast',ids,YEASTS));
  ADJUNCT_GROUPS.forEach(([l,ids])=>grp('Zusatz · '+l,'add',ids,ADJUNCTS));
  /** Zeigt die Einheit der gewaehlten Zutat an der Mengen-Beschriftung und passt Schrittweite und Platzhalter an. */
  const showUnit=()=>{
    const [t,id]=(sel.value||'').split(':'), T=STOCK_TYPES[t], amt=$('stockAmt'), lbl=$('stockAmtLbl');
    if(lbl) lbl.textContent=T?`Menge in ${T.unit(id)}`:'Menge (erst Zutat wählen)';
    amt.step=T?String(T.step):'0.01';
    amt.placeholder=T?(t==='malt'?'z. B. 5':(t==='yeast'?'z. B. 2':'z. B. 100')):'';
    $('stockInfo').textContent=T?`Einheit für ${T.db()[id].n}: ${T.unit(id)}.`:'Einheiten: Malz in kg, Hopfen und Zusätze in g, Trockenhefe in Päckchen (11,5 g), Flüssighefe in Packungen.';
  };
  sel.onchange=showUnit;
  $('stockAddBtn').onclick=()=>{
    const [t,id]=(sel.value||'').split(':'), amt=+$('stockAmt').value;
    if(!STOCK_TYPES[t]){ alert('Bitte eine Zutat wählen.'); return; }
    if(!(amt>=0)||$('stockAmt').value===''){ alert(`Bitte eine Menge in ${STOCK_TYPES[t].unit(id)} eintragen.`); return; }
    stockPut(t,id,amt); saveStock(); sel.value=''; $('stockAmt').value=''; showUnit(); renderStock(); renderShop();
  };
  $('stockFromRecipe').onclick=()=>{ Object.values(recipeNeeds()).forEach(n=>stockPut(n.t,n.id,0)); saveStock(); renderStock(); renderShop(); };
  $('stockBook').onclick=stockBook;
}
