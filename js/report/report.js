// ============================================================
// js/report/report.js
// Zweck:    Brautag-Ablauf: Uebersicht, sieben Abschnitte mit Diagrammen und der PDF-Export.
// Benoetigt: calc/*, report/charts.js, report/css.js
// ============================================================
/**
 * Baut das ganze Brautag-Dokument als HTML-Text:
 *  - Kopf mit Name und Datum, Kacheln (Stammwuerze, Alkohol, Farbe, Bittere, Schuettung, Hefe, Dauer, Bis zum Genuss)
 *  - Schuettungsbalken und Zeitplan des Brautags
 *  - 1 Wasser, 2 Maischen, 3 Laeutern, 4 Kochen und Hopfen, 5 Kuehlen, 6 Gaerung, 7 Abfuellen
 * Dient sowohl der Anzeige auf der Seite als auch dem PDF.
 */
function reportHtml(){
  const s=STYLES[state.style], m=mashPlan(), r=m.r, w=waterCalc(), f=fermCalc(), W=state.water, wt=WSTYLE[state.style];
  const ibu=totalIbu(), name=$('rName').value||s.n, ci=carbInfo();
  const dhs=state.hops.filter(h=>h.type==='dh'), plan=fermPlan(fermProfile(f.y),f.y,dhs), none=isNoStyle(state.style);
  const ph=brewdayPhases(m), phTot=ph.reduce((a,p)=>a+p.min,0);
  // V wie in hopVols() auf mindestens 0,1 L begrenzt: bei leerer Ausschlagmenge waere kettleVol()=0 und
  // tinsethIbu wuerde durch 0 teilen (Infinity -> NaN in den Diagrammen).
  const ms=mashSeries(m.rests), V=Math.max(0.1,kettleVol()), pre=preBoilVol(V,m.boil);
  const tile=(l,v,sub)=>`<div class="tile"><small>${l}</small><b>${v}</b>${sub?`<small>${sub}</small>`:''}</div>`;
  const sec=(n,t,c,b)=>`<div class="sec" style="--c:${c}"><h3>${n}. ${t}</h3>${b}</div>`;
  const salts=Object.entries(W.salts).filter(([,g])=>g>0).map(([k,g])=>`${SALTS[k].n}: <b>${g} g</b>`);
  const hopsAll=[...m.boilHops,...m.wpHops], sgOg=plato2sg(r.og);
  const ibuItems=hopsAll.map(h=>({l:`${HOPS[h.id].n} ${h.g} g (${h.type==='wp'?'WP '+h.t+' min':(h.type==='fwh'?'Vorderwürze':h.t+' min')})`,v:ibuOne(h,sgOg,V),c:h.type==='wp'?PAL.cool:PAL.boil,t:ibuOne(h,sgOg,V).toFixed(1)+' IBU'}));
  const swatch=`<span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${srmColor(r.srm)};border:1px solid ${PAL.edge};vertical-align:middle"></span>`;
  const adds=(state.adds||[]).filter(a=>ADJUNCTS[a.id]), boilAdds=adds.filter(a=>a.when==='boil'), fermAdds=adds.filter(a=>a.when!=='boil'), an=esc(w.acid.n);

  let h=`<h2>${esc(name)} <span class="note">· ${esc(s.n)} · ${esc(deviceName())} · ${new Date().toLocaleDateString('de-DE')}</span></h2>
  <div class="tiles">
    ${tile('Stammwürze',`${r.og.toFixed(1)} °P`,`SG ${r.sg.toFixed(3)}`)}
    ${tile('Alkohol',`${f.abv.toFixed(1)} %`,`Restextrakt ${f.fgP.toFixed(1)} °P`)}
    ${tile('Farbe',`${swatch} ${r.ebc.toFixed(0)} EBC`,`${r.srm.toFixed(1)} SRM`)}
    ${tile('Bittere',`${ibu.toFixed(0)} IBU`,`BU:GU ${buGu(ibu,sgOg).toFixed(2)}`)}
    ${tile('Schüttung',`${r.totalKg.toFixed(2)} kg`,`Ausbeute ${$('eff').value} %`)}
    ${tile('Ausschlag',`${$('vol').value} L`,`Wasser gesamt ${m.vol.totalL.toFixed(1)} L`)}
    ${tile('Hefe',esc(yeastShort(f)),esc(f.y.n.replace(/^(Fermentis|Lallemand|White Labs|Wyeast) /,'')))}
    ${tile('Brautag',`ca. ${(phTot/60).toFixed(1)} h`,'ohne Reinigung')}
    ${(()=>{ const rd=readyInfo(); return rd?tile('Bis zum Genuss',weeksTxt(rd.min,rd.max),'inkl. Gärung & Lagerung'):''; })()}
  </div>
  <h4>Schüttung</h4>${svgGrist(r)}
  <div class="legend">${r.parts.map(p=>`<span><i class="sw" style="background:${ebcColor(MALTS[p.g.id].ebc)}"></i>${esc(MALTS[p.g.id].n)} ${p.kg.toFixed(2)} kg</span>`).join('')}</div>
  ${adds.length?`<p>Zusätze: ${adds.map(a=>`<b>${esc(ADJUNCTS[a.id].n)} ${a.g} g</b> (${esc(addWhenTxt(a))})`).join(' · ')}</p>`:''}
  <h4>Zeitplan Brautag (Richtwerte)</h4>${svgPhases(ph)}
  <div class="legend">${ph.map(p=>`<span><i class="sw" style="background:${p.c}"></i>${p.n} ${p.min} min</span>`).join('')}</div>`;

  h+=sec(1,'Wasser vorbereiten',PAL.water,`<div class="cols"><div>
      <p>${state.device.sparge?`Hauptguss <b>${m.vol.mashL.toFixed(1)} L</b> · Nachguss <b>${m.vol.spargeL.toFixed(1)} L</b> · gesamt ${m.vol.totalL.toFixed(1)} L`:`Ohne Nachguss: gesamtes Wasser <b>${m.vol.totalL.toFixed(1)} L</b> als Hauptguss`}</p>
      <p>${W.ro>0?`Verschnitt: <b>${W.ro} %</b> Osmosewasser (${waterSplit(m.vol.totalL,W.ro).roL.toFixed(1)} L)<br>`:''}${salts.length?salts.join(' · '):'Keine Salzzugaben'}</p>
      <p>Sauermalz in der Schüttung: ${(w.sauerKg*1000).toFixed(0)} g${W.lac>0?` · ${an} Maische ${W.lac} ml`:''}<br>Nachguss ansäuern: ca. ${w.spargeLac.toFixed(1)} ml ${an}</p>
      <p>Maische-pH (berechnet) <b>${w.ph==null?'–':w.ph.toFixed(2)}</b>, Ziel ${W.ph} – nach 10 Min. messen!</p>
    </div><div>${svgIons(w,wt)}</div></div>`);

  h+=sec(2,'Maischen',PAL.mash,`<p>Einmaischen: Formel ${m.strike.toFixed(1)} °C · ${strikeHint(m.first,m.strike)}</p>
    ${svgMash(m.rests)}
    <table><thead><tr><th>Rast</th><th>°C</th><th>Minuten</th></tr></thead><tbody>${m.rests.map(x=>`<tr><td>${esc(x[2])}</td><td>${x[0]}</td><td>${x[1]}</td></tr>`).join('')}</tbody></table>
    <p class="note">Gesamtdauer inkl. Aufheizen ca. ${Math.round(ms.total)} min (${String(state.device.rampRate).replace('.',',')} °C/min angenommen). Jodprobe vor dem Abmaischen.</p>`);

  const D=state.device, bk=D.basket?esc(D.basket):'';
  h+=sec(3,D.sparge?'Läutern & Nachguss':'Läutern (ohne Nachguss)',PAL.lauter,`<p>${D.sparge
      ?`Langsam abläutern, mit <b>${m.vol.spargeL.toFixed(1)} L</b> Wasser (78 °C) nachgießen.`
      :`${bk?bk+' herausheben':'Treber abtrennen'} und gut abtropfen lassen, kein Nachguss.`} Ziel Vorderwürze ca. <b>${pre.toFixed(1)} L</b>.</p>
    ${svgBars([{l:'Wasser gesamt',v:m.vol.totalL,t:m.vol.totalL.toFixed(1)+' L',c:PAL.water},{l:'Vorderwürze (vor dem Kochen)',v:pre,t:pre.toFixed(1)+' L',c:PAL.lauter},{l:'Nach dem Kochen',v:V,t:V.toFixed(1)+' L',c:PAL.boil},{l:'Im Gärbehälter',v:+$('vol').value,t:(+$('vol').value).toFixed(1)+' L',c:PAL.ferm}],{labelW:200})}
    <p class="note">Verdampfung ${evapL(m.boil).toFixed(1)} L (${String(D.evap).replace('.',',')} L/h, ${esc(deviceName())})${D.deadL>0?`, Totraum ${D.deadL.toFixed(1)} L`:''}, Verlust Kessel → Gärbehälter ${(+$('loss').value).toFixed(1)} L.</p>`);

  h+=sec(4,'Kochen & Hopfen',PAL.boil,`<p>Kochen <b>${m.boil} min</b>${state.boil==null&&m.boil===90?' (Pilsner-Malz, DMS-Austreibung)':''}. Gesamt <b>${ibu.toFixed(0)} IBU</b>${none?'':` (Stil ${HOPSTYLE[state.style].ibu[0]}–${HOPSTYLE[state.style].ibu[1]})`}.</p>
    ${svgBoil(m)}
    ${ibuItems.length?`<h4>Bitterer Beitrag pro Gabe</h4>${svgBars(ibuItems,{labelW:260})}`:''}
    ${m.fwhHops.length?`<p>Vorderwürze: ${m.fwhHops.map(h=>`<b>${esc(HOPS[h.id].n)} ${h.g} g</b>`).join(', ')} schon beim Läutern in die Würze geben.</p>`:''}
    ${boilAdds.length?`<p>Zusätze im Kochen: ${boilAdds.map(a=>`<b>${esc(ADJUNCTS[a.id].n)} ${a.g} g</b> ${a.t} min vor Ende`).join(' · ')}</p>`:''}
    ${(()=>{ const ar=hopAroma(); return state.hops.length?`<p class="note">Hopfenaroma (Schätzung, ungenau): ${esc(ar.level.n)}${ar.profile.length?` – ${esc(aromaWords(ar.profile))}`:''} (Hopfenöl-Index ca. ${ar.ulL<10?ar.ulL.toFixed(1):ar.ulL.toFixed(0)} µl/L).</p>`:''; })()}
    ${state.noChill?'<p class="note">No-Chill: Würze heiß in einen geschlossenen, hitzefesten Behälter füllen und langsam abkühlen lassen.</p>':''}
    ${m.wpHops.length?`<p class="note">Whirlpool bei ${$('wpTemp').value} °C, anschließend kühlen.</p>`:''}`);

  h+=sec(5,'Kühlen & Anstellen',PAL.cool,`<p>Auf <b>${state.fTemp==null?f.tmpDefault:state.fTemp} °C</b> kühlen, in den Gärbehälter läutern, Stammwürze messen (Soll <b>${r.og.toFixed(1)} °P</b> / SG ${r.sg.toFixed(3)}), gut belüften.</p>
    <p>Hefe: <b>${esc(f.y.n)}</b> – <b>${esc(yeastAmountTxt(f))}</b> anstellen.</p>`);

  h+=sec(6,'Gärung',PAL.ferm,`${svgFerm(plan)}
    <table><thead><tr><th>Tag</th><th>Datum</th><th>°C</th><th>Aufgabe</th></tr></thead><tbody>${plan.map(x=>`<tr><td>${esc(x[0])}</td><td>${esc(rowDateTxt(x[0]))}</td><td>${x[1]}</td><td>${esc(x[2])}</td></tr>`).join('')}</tbody></table>
    ${fermAdds.length?`<p>Zugaben: ${fermAdds.map(a=>`<b>${esc(ADJUNCTS[a.id].n)} ${a.g} g</b> ${a.when==='bottle'?'beim Abfüllen':`ab Tag ${a.t} (${esc(fmtDay(dayDate(+a.t||0)))})`}`).join(' · ')}</p>`:''}
    <p class="note">Erwartet: Restextrakt ${f.fgP.toFixed(1)} °P (SG ${f.fgSg.toFixed(3)}), ${f.abv.toFixed(1)} % vol. Übergänge nach gemessener Dichte entscheiden. DH = Dry Hop.</p>`);

  h+=sec(7,'Abfüllen & Reifen',PAL.bottle,`<p>Ziel-CO₂ <b>${ci.co2g.toFixed(1)} g/l</b> (${ci.vols.toFixed(1)} Vol.). Flaschengärung: <b>${ci.sugarGl.toFixed(1)} g/l</b> Haushaltszucker = <b>${ci.sugarTot.toFixed(0)} g</b> für ${ci.bottleL.toFixed(1)} L (${ci.sugarBottle.toFixed(1)} g pro ${String(ci.bottleSz).replace('.',',')}-L-Flasche, ${ci.bottles} Flaschen).</p>
    <p>Fass bei 3 °C: ca. <b>${ci.bar.toFixed(2)} bar</b>. Bei Enddichte (2 Tage gleich) abfüllen, Flaschen ca. 2 Wochen bei 18–20 °C nachgären, dann kühl lagern.</p>`);
  return h;
}
/** Schreibt den Brautag-Ablauf in den Bereich der Seite. */
function renderMash(){ $('mashOut').innerHTML=reportHtml(); }
/**
 * PDF-Export: oeffnet ein neues Fenster mit der A4-Ansicht und startet den Druckdialog des Browsers
 * ('Als PDF speichern'). Die erste Ueberschrift wird mit dem Bier-Emoji als Logo in eine Kopfzeile gesetzt.
 */
function exportPdf(){
  const win=window.open('','_blank'); if(!win){ alert('Pop-ups für diese Seite erlauben.'); return; }
  const name=$('rName').value||STYLES[state.style].n;
  const html=reportHtml(), hm=html.match(/^<h2>[\s\S]*?<\/h2>/);
  const head=hm?hm[0]:`<h2>${esc(name)}</h2>`, rest=hm?html.slice(hm[0].length):html;
  win.document.write(`<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><title>${esc(name)}</title><style>${REPORT_CSS}
    @page{size:A4;margin:12mm} body{margin:0;padding:1rem;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    .hdr{display:flex;align-items:center;justify-content:space-between;gap:1rem;border-bottom:1px solid #2a211a;padding-bottom:.6rem;margin-bottom:.8rem}
    .hdr h2{margin:0}
    .logo{flex:none;width:40px;height:40px}
    .bar{background:#f2e5d2;border:1px solid #cdbfa8;padding:.5rem 1rem;margin-bottom:1rem;border-radius:4px;font:13px system-ui,sans-serif}
    @media print{.bar{display:none}}</style></head><body>
    <div class="bar">Zum Speichern als PDF im Druckdialog <b>„Als PDF speichern“</b> als Drucker wählen. <button type="button" id="printBtn">Drucken / PDF</button></div>
    <div class="rp"><div class="hdr">${head}<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><path d="M9.6 11h12.8l-1.4 16.2H11z" fill="#8f4f1c"/><path d="M7.5 5h17l-2.2 24h-12.6z" fill="none" stroke="#2a211a" stroke-width="1.8" stroke-linejoin="round"/></svg></div>${rest}</div></body></html>`);
  win.document.close();
  const pb=win.document.getElementById('printBtn'); if(pb) pb.onclick=()=>win.print();
  win.focus(); setTimeout(()=>win.print(),400);
}

