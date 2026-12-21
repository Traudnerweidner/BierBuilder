// ============================================================
// js/ui/grist.js
// Zweck:    Schuettung: Kennzahlen (Stammwuerze, Alkohol, Farbe), Warnungen, Tabelle und Stil-Check.
// ============================================================
/**
 * Typischer Bereich [lo, hi] in % fuer ein Malz im Stil s: min/max aus den Stildaten, sonst Standardanteil
 * +/- 10 Prozentpunkte. Malze, die nur in Vorlagen vorkommen, stehen in s.opt als [Malz-ID, min, max].
 * null, wenn das Malz im Stil nicht vorgesehen ist.
 */
function stRange(id,s){
  const d=s.grist.find(x=>x[0]===id);
  if(!d){ const o=(s.opt||[]).find(x=>x[0]===id); return o?[o[1],o[2]]:null; }
  return [d[2]!=null?d[2]:Math.max(0,d[1]-10), d[3]!=null?d[3]:Math.min(100,d[1]+10)];
}
/**
 * Prueft den Anteil eines Malzes gegen den Stil. Rueckgabe {st, txt}:
 *   'ok' = im typischen Bereich (stRange), 'low'/'high' = darunter/darueber, 'odd' = fuer den Stil untypisch,
 *   'neutral' = Sauermalz bis 5 % (Wasserkorrektur).
 */
function stCheck(id,pct,s){
  const rg=stRange(id,s);
  if(!rg){
    if(id==='sauer'&&pct<=5) return {st:'neutral',txt:'Wasserkorrektur, in kleiner Menge unkritisch'};
    return {st:'odd',txt:`untypisch für ${s.n}`};
  }
  const [lo,hi]=rg;
  if(pct<lo-1e-9) return {st:'low',txt:`unter dem typischen Bereich (${lo}–${hi} %)`};
  if(pct>hi+1e-9) return {st:'high',txt:`über dem typischen Bereich (${lo}–${hi} %)`};
  return {st:'ok',txt:`typisch (${lo}–${hi} %)`};
}
/** Kleine farbige Anzeige zum Stil-Check (Haken, Pfeil oder Fragezeichen). Ohne Stilvorgabe leer. */
function stCheckHtml(id,pct,s){
  if(s.none) return '';
  const c=stCheck(id,pct,s), cls={ok:'ok',neutral:'',low:'warn',high:'bad',odd:'warn'}[c.st], sym={ok:'✓',neutral:'–',low:'↓',high:'↑',odd:'?'}[c.st];
  return `<small class="${cls}">${sym} ${c.txt}</small>`;
}
/**
 * Zeichnet den oberen Bereich der Seite und die Schuettungstabelle:
 *  - Farbfeld (EBC) mit Bewertung gegen den Stilbereich
 *  - Kacheln Stammwuerze und Alkohol (Schaetzung +/- 0,3 %) mit Stilbereich
 *  - Warnungen (Schuettung/Ausschlag ueber dem Maximum des Braugeraets, Malz ueber Maximalanteil, Stammwuerze ausserhalb des Stils)
 *  - Tabelle: im Stil-Modus Anteil in % bearbeitbar, im freien Modus die Menge in kg
 *  - Stil-Check: typische Bereiche und fehlende Pflichtmalze
 * Ohne Stilvorgabe (s.none) entfallen Stilbereiche und Stil-Check; bei leerer Schuettung erscheint ein Hinweis.
 */
function renderGrist(r,s){
  const none=!!s.none, empty=!state.grist.length;
  $('swatch').style.background=empty?'var(--surface-2)':srmColor(r.srm);
  $('swatch').textContent=empty?'– EBC':r.ebc.toFixed(0)+' EBC';
  const inRange=r.ebc>=s.ebc[0]&&r.ebc<=s.ebc[1];
  const cls=inRange?'ok':(r.ebc<s.ebc[0]?'warn':'bad');
  const txt=inRange?'im Stilbereich':(r.ebc<s.ebc[0]?'zu hell':'zu dunkel');
  $('colorInfo').innerHTML=empty?'Farbe: noch keine Malze in der Schüttung.'
    :`Farbe: <b>${r.ebc.toFixed(1)} EBC</b> (${r.srm.toFixed(1)} SRM)`+(none?'':` – Stil ${s.ebc[0]}–${s.ebc[1]} EBC, <b class="${cls}">${txt}</b>`);
  const fc=fermCalc(), ar=ABV_RANGE[state.style], lo=fc.abv-0.3, hi=fc.abv+0.3;
  const abvCls=none?'':(fc.abv>=ar[0]-0.2&&fc.abv<=ar[1]+0.2?'ok':(fc.abv<ar[0]?'warn':'bad'));
  const ogCls=none?'':(r.og>=s.og[0]&&r.og<=s.og[1]?'ok':'warn');
  $('summary').innerHTML=`<div style="display:flex;gap:1rem;flex-wrap:wrap;margin-bottom:.4rem">
      <div style="flex:1;min-width:130px;border:1px solid var(--line);border-radius:var(--radius);padding:.5rem .7rem;background:var(--surface-2)">
        <small>Stammwürze</small><br><b style="font-size:1.4rem" class="${ogCls}">${+r.og.toFixed(1)} °P</b><br>
        <small>SG ${r.sg.toFixed(3)}${none?'':` · Stil ${s.og[0]}–${s.og[1]} °P`}</small></div>
      <div style="flex:1;min-width:130px;border:1px solid var(--line);border-radius:var(--radius);padding:.5rem .7rem;background:var(--surface-2)">
        <small>Alkohol (Schätzung)</small><br><b style="font-size:1.4rem" class="${abvCls}">${fc.abv.toFixed(1)} % vol.</b><br>
        <small>ca. ${lo.toFixed(1)}–${hi.toFixed(1)} %${none?'':` · Stil ${ar[0]}–${ar[1]} %`}</small></div>
    </div>
    Gesamtschüttung: <b>${r.totalKg.toFixed(2)} kg</b><br>
    <small>Basis: ${r.totalKg.toFixed(2)} kg Malz${r.addKg>0?` + ${r.addKg.toFixed(2)} kg Extrakt aus Zusätzen`:''} → ${r.og.toFixed(2)} °P${r.excessAddKg>0?` (Ziel ${r.targetOg.toFixed(1)} °P)`:''}, Hefe ${esc(fc.y.n.replace(/^(Fermentis|Lallemand|White Labs|Wyeast) /,''))} mit ca. ${fc.att.toFixed(0)} % Vergärung${Math.abs(fc.attAll-fc.att)>=0.5?` (mit Zusätzen ${fc.attAll.toFixed(0)} %)`:''} → Restextrakt ${fc.fgP.toFixed(1)} °P</small>`;
  const w=[];
  const D=state.device, dn=esc(deviceName()), vol=batchVol();
  if(empty) w.push(none?'Leeres Rezept: Füge unten unter „Schüttung“ dein erstes Malz hinzu – das erste Malz ist das Basismalz.':'Die Schüttung ist leer: unten ein Malz hinzufügen.');
  if(vol<=0) w.push('Die Ausschlagmenge ist 0 L. Für die Berechnung werden mindestens 0,1 L angenommen; bitte eine positive Menge eingeben.');
  if(r.excessAddKg>0) w.push(`Die Zusätze liefern mehr Extrakt als die eingestellte Stammwürze von ${r.targetOg.toFixed(1)} °P erlaubt. Gerechnet wird mit den tatsächlichen ${r.og.toFixed(1)} °P; reduziere die Zusätze oder erhöhe den Zielwert.`);
  if(r.ogSaturated) w.push(`Die Stammwürze erreicht die rechnerische Obergrenze von ${OG_MAX} °P. Die eingegebene Extraktmenge kann nicht vollständig abgebildet werden; bitte Mengen reduzieren.`);
  if(r.gristNormalized) w.push('Die Malzanteile ergaben mehr als 100 % und wurden proportional auf 100 % normiert.');
  if(r.addClamped) w.push('Eine Zusatzmenge war ungültig oder außerhalb des erlaubten Bereichs und wurde begrenzt.');
  if(r.totalKg>D.maxKg) w.push(`Schüttung über ca. ${D.maxKg} kg: zu viel für ${dn}${D.basket?` (${esc(D.basket)})`:''}. Malzmenge bzw. Stammwürze senken oder Ausbeute prüfen.`);
  if(vol>D.maxVol) w.push(`Ausschlagmenge ${vol} L liegt über ca. ${D.maxVol} L, dem Maximum für ${dn}.`);
  r.parts.forEach(p=>{ const m=MALTS[p.g.id]; if(p.g.pct>m.max) w.push(`${m.n}: ${p.g.pct.toFixed(1)} % liegt über dem empfohlenen Maximum von ${m.max} %.`); });
  if(!state.free&&!r.gristNormalized&&others100(r)) w.push('Der Anteil der Zusatzmalze ist über 100 %, das Basismalz ist 0.');
  if(!none&&!empty&&state.free&&(r.og<s.og[0]-0.05||r.og>s.og[1]+0.05)) w.push(`Stammwürze ${r.og.toFixed(1)} °P liegt außerhalb des Stilbereichs (${s.og[0]}–${s.og[1]} °P). Mit „Menge auf Stil-Stammwürze skalieren“ passt du sie an.`);
  $('warnings').innerHTML=w.map(t=>`<p class="${empty&&t===w[0]?'warn':'bad'}">⚠ ${t}</p>`).join('');
  const tb=$('grist'); tb.innerHTML='';
  r.parts.forEach((p,i)=>{
    const m=MALTS[p.g.id];
    const [lo,hi]=stRange(p.g.id,s)||[0,m.max];
    const rec=(i===0&&!state.free)?'(Rest)':(i===0?'(Basismalz)':`${lo}–${hi} % = ${(r.totalKg*lo/100).toFixed(2)}–${(r.totalKg*hi/100).toFixed(2)} kg`);
    const share=r.mcu?p.mcu/r.mcu*100:0;
    const tr=document.createElement('tr');
    const pctCell=(state.free||i===0)?p.g.pct.toFixed(1):`<input data-f="pct" type="number" step="0.5" min="0" max="100" value="${p.g.pct}" aria-label="Anteil ${esc(m.n)} in %">`;
    const kgCell=state.free?`<input data-f="kg" type="number" step="0.05" min="0" value="${(+p.g.kg||0).toFixed(2)}" aria-label="Menge ${esc(m.n)} in kg">`:`<b>${p.kg.toFixed(2)}</b>`;
    tr.innerHTML=`<td>${m.n}${i===0?' <small>(Basismalz)</small>':''}</td><td>${m.ebc}</td>
      <td>${pctCell}</td>
      <td>${kgCell}</td><td><small>${rec}</small></td><td>${share.toFixed(0)} %</td>
      <td>${stCheckHtml(p.g.id,p.g.pct,s)}</td>
      <td>${i?`<button type="button" aria-label="${esc(m.n)} löschen">✕</button>`:''}</td>`;
    const pi=tr.querySelector('[data-f="pct"]'); if(pi) pi.onchange=e=>{ state.grist[i].pct=clampNum(e.target.value,0,100,0); render(); };
    const ki=tr.querySelector('[data-f="kg"]'); if(ki) ki.onchange=e=>{ state.grist[i].kg=clampNum(e.target.value,0,MALT_KG_MAX,0); render(); };
    const bt=tr.querySelector('button'); if(bt) onPress(bt,()=>undoable(`${m.n} aus der Schüttung gelöscht`,()=>{ state.grist.splice(i,1); render(); }));
    tb.appendChild(tr);
  });
  if(none){
    $('gristCheck').innerHTML=empty?'':'<small>Ohne Stilvorgabe gibt es keinen Stil-Check. „Empfohlen“ zeigt den üblichen Höchstanteil des Malzes.</small>';
    return;
  }
  const miss=s.grist.filter(d=>(d[2]||0)>0&&!state.grist.some(g=>g.id===d[0]&&g.pct>=d[2]-1e-9));
  const probs=state.grist.map(g=>({g,c:stCheck(g.id,g.pct,s)})).filter(x=>x.c.st==='high'||x.c.st==='low'||x.c.st==='odd');
  const lines=[];
  probs.forEach(x=>lines.push(`${MALTS[x.g.id].n}: ${x.c.txt}`));
  miss.forEach(d=>{ if(!probs.some(x=>x.g.id===d[0])) lines.push(`${MALTS[d[0]].n} fehlt oder ist zu gering (typisch ab ${d[2]} %)`); });
  $('gristCheck').innerHTML=lines.length
    ?`<b class="warn">Stil-Check ${s.n}:</b><br>`+lines.map(t=>`<span class="warn">• ${t}</span>`).join('<br>')
    :`<b class="ok">Schüttung passt zum Stil ${s.n}.</b>`;
}
