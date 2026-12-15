// ============================================================
// js/features/brauzettel.js
// Zweck:    Brauzettel: Checkliste zum Abhaken fuer den Brautag, wird gedruckt.
// ============================================================
/** Baut das HTML des Brauzettels (Schuettung, Wasser, Maischen, Kochen, Gaerung, Abfuellen mit Kaestchen zum Abhaken und Feldern fuer Messwerte). */
function sheetHtml(){
  const r=calc(), m=mashPlan(), w=waterCalc(), f=fermCalc(), s=STYLES[state.style], W=state.water;
  const ibu=totalIbu(), dhs=state.hops.filter(h=>h.type==='dh'), name=esc($('rName').value||s.n);
  const t=rows=>`<table>${rows.map(x=>`<tr>${x.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
  const salts=Object.entries(W.salts).filter(([,g])=>g>0).map(([k,g])=>`${SALTS[k].n}: ${g} g`);
  return `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>${name}</title>
  <style>body{font-family:system-ui,sans-serif;max-width:800px;margin:1rem auto;font-size:13px}
  h1{font-size:20px;margin:0} h2{font-size:15px;border-bottom:1px solid #999;margin:14px 0 4px}
  table{border-collapse:collapse;width:100%} td{border-bottom:1px solid #ddd;padding:2px 6px}
  .box{display:inline-block;width:14px;height:14px;border:1px solid #333;margin-right:6px;vertical-align:middle}</style></head><body>
  <h1>${name}</h1>
  <p>${s.n} · ${esc(deviceName())} · ${r.og} °P (SG ${r.sg.toFixed(3)}) · ${r.ebc.toFixed(0)} EBC · ${ibu.toFixed(0)} IBU · ${f.abv.toFixed(1)} % vol. · Ausschlag ${$('vol').value} L</p>
  <h2>Schüttung (${r.totalKg.toFixed(2)} kg, Ausbeute ${$('eff').value} %)</h2>
  ${t(r.parts.map(p=>[MALTS[p.g.id].n,p.kg.toFixed(2)+' kg',p.g.pct.toFixed(1)+' %']))}
  ${(state.adds||[]).some(a=>ADJUNCTS[a.id])?`<h2>Zucker, Frucht &amp; Gewürze</h2>${t(state.adds.filter(a=>ADJUNCTS[a.id]).map(a=>[`<span class="box"></span>${esc(ADJUNCTS[a.id].n)}`,a.g+' g',esc(addWhenTxt(a))]))}`:''}
  <h2>Wasser (${state.device.sparge?`${m.vol.totalL.toFixed(1)} L: Hauptguss ${m.vol.mashL.toFixed(1)} L, Nachguss ${m.vol.spargeL.toFixed(1)} L`:`${m.vol.totalL.toFixed(1)} L, ohne Nachguss`})</h2>
  <p>Osmose-Anteil ${W.ro} % · ${salts.length?salts.join(' · '):'keine Salzzugaben'} · Sauermalz gesamt ${(w.sauerKg*1000).toFixed(0)} g${W.lac>0?` · ${w.acid.n} Maische ${W.lac} ml`:''} · Nachguss: ca. ${w.spargeLac.toFixed(1)} ml ${w.acid.n}<br>
  Berechneter Maische-pH ${w.ph==null?'–':w.ph.toFixed(2)} (Ziel ${W.ph}) → <span class="box"></span>gemessen: ______</p>
  <h2>Maischen</h2>
  <p>${strikeHint(m.first,m.strike)} (Formel: ${m.strike.toFixed(1)} °C)</p>
  ${t(m.rests.map(x=>[`<span class="box"></span>${esc(x[2])}`,x[0]+' °C',x[1]+' min']))}
  <h2>Kochen: ${m.boil} min</h2>
  ${t([...m.boilHops.map(h=>[`<span class="box"></span>${hopWhenTxt(h,m.boil)}`,HOPS[h.id].n,h.g+' g','α '+h.a+' %']),
       ...m.wpHops.map(h=>[`<span class="box"></span>Whirlpool ${h.t} min / ${$('wpTemp').value} °C`,HOPS[h.id].n,h.g+' g','α '+h.a+' %']),
       ...(state.adds||[]).filter(a=>ADJUNCTS[a.id]&&a.when==='boil').map(a=>[`<span class="box"></span>${a.t} min vor Ende`,esc(ADJUNCTS[a.id].n),a.g+' g',''])])}
  ${state.noChill?'<p>No-Chill: Würze heiß in einen geschlossenen Behälter füllen und langsam abkühlen lassen.</p>':''}
  <p>Stammwürze gemessen: ________ °P · Menge im Gärbehälter: ________ L</p>
  <h2>Gärung (${esc(f.y.n)}, ${esc(yeastShort(f))})</h2>
  ${t(fermPlan(fermProfile(f.y),f.y,dhs).map(x=>[`<span class="box"></span>Tag ${esc(x[0])}`,esc(rowDateTxt(x[0])),x[1]+' °C',esc(x[2])]))}
  ${(()=>{ const fa=(state.adds||[]).filter(a=>ADJUNCTS[a.id]&&a.when!=='boil'); return fa.length?`<p>Zugaben: ${fa.map(a=>`<span class="box"></span>${esc(ADJUNCTS[a.id].n)} ${a.g} g (${a.when==='bottle'?'beim Abfüllen':`ab Tag ${a.t}, ${esc(fmtDay(dayDate(+a.t||0)))}`})`).join(' · ')}</p>`:''; })()}
  <p>Erwartete Endvergärung ${f.fgP.toFixed(1)} °P · gemessen: ________ °P</p>
  <h2>Abfüllen</h2><p>${(()=>{ const ci=carbInfo(), bs=String(ci.bottleSz).replace('.',','); return `Ziel-CO₂ ${ci.co2g.toFixed(1)} g/l · Restkohlensäure bei ${ci.T} °C: ${ci.resid.toFixed(1)} g/l<br>
    <span class="box"></span>Haushaltszucker <b>${ci.sugarTot.toFixed(0)} g</b> für ${ci.bottleL.toFixed(1)} L (${ci.sugarGl.toFixed(1)} g/l, ${ci.sugarBottle.toFixed(1)} g pro ${bs}-L-Flasche) · ca. ${ci.bottles} Flaschen à ${bs} L<br>
    Oder Fass bei 3 °C: ca. ${ci.bar.toFixed(2)} bar Überdruck`; })()}</p>
  </body></html>`;
}

