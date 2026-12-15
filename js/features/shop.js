// ============================================================
// js/features/shop.js
// Zweck:    Einkaufshilfe: Liste aus dem aktuellen Rezept mit Abhaken, Kopieren und Drucken.
// ============================================================
/** Menge der bereits abgehakten Positionen (nur fuer die laufende Sitzung). */
state.shopDone=new Set();
/** Positionen mit '✓ vorraetig', die der Nutzer wieder abgewaehlt hat (nur fuer die laufende Sitzung). */
state.shopUndone=new Set();
/**
 * Erstellt die Einkaufsliste als Kategorien [[Titel, [Zeilen]]]:
 * Malz (mit Sicherheitszuschlag, auf 50 g aufgerundet), Hopfen (summiert pro Sorte, auf Packungsgroesse gerundet),
 * Hefe (Paeckchen bzw. Packungen Fluessighefe), Zusaetze, Wasser, Abfuellen (Flaschen, Zucker), Sonstiges.
 * Ist 'Lagerbestand abziehen' an (shStock), wird der Bestand aus dem Zutatenlager (features/stock.js) abgezogen;
 * vorhandene Zutaten erscheinen mit '✓ vorraetig'.
 */
function shopItems(){
  const r=calc(), w=waterCalc(), f=fermCalc(), W=state.water;
  const z=1+Math.max(0,+$('shZ').value||0)/100, pack=+$('shPack').value||1, bsz=bottleSize();
  const useStock=!!($('shStock')&&$('shStock').checked)&&Array.isArray(state.stock)&&state.stock.length>0;
  const st=(t,id)=>useStock?stockAmt(t,id):0;
  const up=(x,s)=>Math.ceil(x/s-1e-9)*s;
  const have=(t,id,unit,fmt)=>{ const a=st(t,id); return a>0?` · Lager ${fmt(a)} ${unit}`:''; };
  const cats=[];
  const malts={}; r.parts.filter(p=>p.kg>0.0005).forEach(p=>{ malts[p.g.id]=(malts[p.g.id]||0)+p.kg; });
  cats.push(['Malz (schroten lassen)', Object.entries(malts).map(([id,kg])=>{
    const buy=Math.max(0,kg*z-st('malt',id));
    return buy<=1e-9?`✓ ${MALTS[id].n}: vorrätig (Rezept ${kg.toFixed(2)} kg${have('malt',id,'kg',v=>v.toFixed(2))})`
      :`${MALTS[id].n}: ${up(buy,0.05).toFixed(2)} kg (Rezept ${kg.toFixed(2)} kg${have('malt',id,'kg',v=>v.toFixed(2))})`; })]);
  const agg={};
  state.hops.forEach(h=>{ if(h.g<=0) return; const o=agg[h.id]||(agg[h.id]={g:0,as:new Set()}); o.g+=h.g; o.as.add(h.a); });
  cats.push(['Hopfen', Object.entries(agg).map(([id,o])=>{
    const need=Math.max(0,o.g-st('hop',id)), buy=pack>1?Math.ceil(need/pack-1e-9)*pack:need;
    if(need<=1e-9) return `✓ ${HOPS[id].n}: vorrätig (Rezept ${o.g.toFixed(0)} g${have('hop',id,'g',v=>v.toFixed(0))})`;
    return `${HOPS[id].n}: ${need.toFixed(0)} g${pack>1?` (${buy/pack} × ${pack} g)`:''}, α ca. ${[...o.as].join('/')} %${have('hop',id,'g',v=>v.toFixed(0))}`; })]);
  const yNeed=f.liq?f.packs:drySachets(f.gTot), yBuy=Math.max(0,yNeed-st('yeast',f.yk));
  cats.push(['Hefe', [yBuy<=0?`✓ ${f.y.n}: vorrätig (${yNeed} ${f.liq?'Packungen':'Päckchen'}${have('yeast',f.yk,'',v=>v)})`
    :(f.liq?`${f.y.n}: ${yBuy} Packung${yBuy===1?'':'en'} Flüssighefe (Bedarf ca. ${f.cells.toFixed(0)} Mrd. Zellen, sonst Starter)${have('yeast',f.yk,'',v=>v)}`
      :`${f.y.n}: ${yBuy} × ${String(DRY_SACHET_G).replace('.',',')} g Päckchen (Bedarf ${f.gTot.toFixed(0)} g)${have('yeast',f.yk,'',v=>v)}`)]]);
  const adds={}; (state.adds||[]).forEach(a=>{ if(ADJUNCTS[a.id]&&a.g>0) adds[a.id]=(adds[a.id]||0)+(+a.g); });
  if(Object.keys(adds).length) cats.push(['Zucker, Frucht & Gewürze', Object.entries(adds).map(([id,g])=>{
    const buy=Math.max(0,g-st('add',id));
    return buy<=1e-9?`✓ ${ADJUNCTS[id].n}: vorrätig (Rezept ${g} g${have('add',id,'g',v=>v)})`:`${ADJUNCTS[id].n}: ${Math.ceil(buy)} g${have('add',id,'g',v=>v)}`; })]);
  const wat=[];
  if(W.ro>0){ const ws=waterSplit(w.vol.totalL,W.ro); wat.push(`Osmose-/demineralisiertes Wasser: ca. ${ws.roL.toFixed(1)} L (Leitungswasser ${ws.tapL.toFixed(1)} L)`); }
  Object.entries(W.salts).filter(([k,g])=>g>0&&SALTS[k]).forEach(([k,g])=>wat.push(`${SALTS[k].n}: ${g} g`));
  const lac=W.lac+w.spargeLac+w.lacAdd;
  if(lac>=0.5) wat.push(`${w.acid.n}: ca. ${Math.ceil(lac)} ml (Maische ${(W.lac+w.lacAdd).toFixed(1)} ml, Nachguss ${w.spargeLac.toFixed(1)} ml)`);
  if(w.sauerAdd>0.001) wat.push(`Sauermalz zusätzlich: ca. ${(w.sauerAdd*1000).toFixed(0)} g (siehe Wasser-Empfehlung)`);
  if(wat.length) cats.push(['Wasser & Zusätze', wat]);
  const {bottleL,sugarTot:sugar}=carbInfo();
  cats.push(['Abfüllen', [
    `Flaschen ${bsz} L: ${bottleCount(bottleL,bsz)} Stück (+ ca. 10 % Reserve = ${bottleCount(bottleL*1.1,bsz)}), Kronkorken in gleicher Anzahl`,
    `Zucker zum Karbonisieren: ca. ${sugar.toFixed(0)} g Haushaltszucker`]]);
  cats.push(['Sonstiges (Vorrat prüfen)', ['Reinigungs-/Desinfektionsmittel','Jod-Lösung für die Jodprobe','Aräometer/Refraktometer, ggf. Teststreifen/pH-Meter',...((state.adds||[]).some(a=>a.id==='whirlfloc')?[]:['Whirlfloc oder Irish Moss (optional)'])]]);
  return cats;
}
/** Zeichnet die Liste mit Haekchen. Abgehakte Zeilen werden durchgestrichen. */
function renderShop(){
  const cats=shopItems();
  $('shopOut').innerHTML=cats.map(([t,items])=>`<h3 style="font-size:1rem;margin:.8rem 0 .2rem">${esc(t)}</h3>`+
    items.map(x=>{ const k=t+'|'+x, done=x.startsWith('✓ ')?!state.shopUndone.has(k):state.shopDone.has(k); return `<label style="display:flex;gap:.5rem;align-items:center;margin:.1rem 0;color:var(--ink);font-size:.95rem">
      <input type="checkbox" style="width:auto" data-k="${esc(k)}"${done?' checked':''}>
      <span${done?' style="text-decoration:line-through;color:var(--muted)"':''}>${esc(x)}</span></label>`; }).join('')).join('');
  $('shopOut').querySelectorAll('input[type=checkbox]').forEach(cb=>cb.onchange=()=>{
    const k=cb.dataset.k, stock=k.slice(k.indexOf('|')+1).startsWith('✓ ');
    if(stock){ if(cb.checked) state.shopUndone.delete(k); else state.shopUndone.add(k); }
    else if(cb.checked) state.shopDone.add(k); else state.shopDone.delete(k);
    renderShop(); });
}
/** Liefert die Liste als reinen Text (zum Kopieren und Drucken). */
function shopText(){
  return `Einkaufsliste ${$('rName').value||STYLES[state.style].n}\n\n`+shopItems().map(([t,items])=>`${t}\n`+items.map(x=>x.startsWith('✓ ')?`  [x] ${x.slice(2)}`:`  [ ] ${x}`).join('\n')).join('\n\n');
}

