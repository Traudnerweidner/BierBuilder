// ============================================================
// js/ui/adds.js
// Zweck:    Tabelle 'Zucker, Frucht & Gewuerze' (state.adds) im Tab Rezept.
// Benoetigt: data/adjuncts.js, calc/recipe.js (addExtract), calc/fermentation.js (fermCalc)
// ============================================================
/**
 * Zeichnet die Zusatz-Tabelle: Zeitpunkt, Zeit, Menge (g) und Wirkung je Zusatz
 * (Beitrag zur Stammwuerze in Grad P, Vergaerbarkeit, g/L mit typischer Dosierung).
 * Aenderungen schreiben in state.adds und loesen render() aus.
 */
function renderAdds(){
  const tb=$('adds'); if(!tb) return;
  const V=Math.max(0.1,kettleVol()), L=Math.max(0.1,batchVol()), og=calc().og;
  const Etot=extractKg(V,og), ad=addExtract(), f=fermCalc();
  tb.innerHTML='';
  state.adds.forEach((a,i)=>{
    const d=ADJUNCTS[a.id]; if(!d) return;
    const x=ad.items.find(y=>y.a===a), share=Etot>0&&x?x.ext/Etot:0, gl=(+a.g||0)/L, n=esc(d.n);
    const eff=[];
    if(d.ext>0) eff.push(`≈ ${(share*og).toFixed(2)} °P${d.f===0?', unvergärbar':(d.f!=null&&d.f<0.5?', kaum vergärbar':'')}`);
    eff.push(`${gl.toFixed(gl<1?2:1)} g/L`+(d.dose?` (üblich ${d.dose[0]}–${d.dose[1]})`:''));
    const warn=d.dose&&gl>d.dose[1]*1.5?' <b class="warn">viel</b>':'';
    const tr=document.createElement('tr');
    tr.innerHTML=`<td>${n}<br><small>${esc(d.hint||'')}</small></td>
      <td><select data-f="when" aria-label="Zeitpunkt ${n}">${Object.entries(ADD_WHEN).map(([k,t])=>`<option value="${k}"${k===a.when?' selected':''}>${t}</option>`).join('')}</select></td>
      <td>${a.when==='bottle'?'–':`<input data-f="t" type="number" min="0" value="${a.t}" aria-label="Zeit ${n}"> <small>${a.when==='boil'?'min':'Tag'}</small>`}</td>
      <td><input data-f="g" type="number" min="0" step="0.1" value="${a.g}" aria-label="Menge ${n} in g"></td>
      <td><small>${eff.join(' · ')}</small>${warn}</td>
      <td><button type="button" aria-label="${n} löschen">✕</button></td>`;
    tr.querySelectorAll('[data-f]').forEach(el=>el.onchange=()=>{
      const k=el.dataset.f;
      if(k==='when') a.when=ADD_WHEN[el.value]?el.value:'boil';
      else a[k]=clampNum(el.value,0,k==='g'?ADJUNCT_G_MAX:600,0);
      render();
    });
    onPress(tr.querySelector('button'),()=>undoable(`${d.n} gelöscht`,()=>{ state.adds.splice(i,1); render(); }));
    tb.appendChild(tr);
  });
  const ferm=state.adds.filter(a=>ADJUNCTS[a.id]&&a.when!=='boil'&&ADJUNCTS[a.id].ext>0);
  $('addsInfo').innerHTML=!state.adds.length?'<small>Keine Zusätze – optional, z. B. Zucker für ein trockeneres Starkbier, Laktose für einen Milk Stout oder Koriander für ein Witbier.</small>'
    :`Extrakt aus Zusätzen: <b>${ad.kg.toFixed(2)} kg</b> (${(Etot>0?ad.kg/Etot*100:0).toFixed(0)} % des Extrakts) · Vergärungsgrad gesamt ca. <b>${f.attAll.toFixed(0)} %</b>`+
      (ferm.length?`<br><small>Zusätze in der Gärung sind in der Stammwürze eingerechnet, aber am Brautag noch nicht in der Würze: gemessen wird dort ca. ${(og-ferm.reduce((s,a)=>{ const y=ad.items.find(z=>z.a===a); return s+(y&&Etot>0?y.ext/Etot*og:0); },0)).toFixed(1)} °P.</small>`:'');
}
/** Fuellt die Auswahl 'Zusatz hinzufuegen' (gruppiert) und haengt das Hinzufuegen an. */
function initAdds(){
  const sel=$('addAdj'); if(!sel) return;
  sel.add(new Option('– Zusatz wählen –',''));
  ADJUNCT_GROUPS.forEach(([label,ids])=>{
    const og=document.createElement('optgroup'); og.label=label;
    ids.filter(k=>ADJUNCTS[k]).forEach(k=>og.appendChild(new Option(ADJUNCTS[k].n,k)));
    sel.appendChild(og);
  });
  sel.onchange=()=>{
    const d=ADJUNCTS[sel.value]; if(!d) return;
    const L=batchVol()||20, g=Math.round(((d.dose[0]+d.dose[1])/2)*L*10)/10;
    state.adds.push({id:sel.value,g,when:d.when,t:d.t}); sel.value=''; render();
  };
}
