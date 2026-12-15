// ============================================================
// js/ui/ferment.js
// Zweck:    Zeichnet den Abschnitt Hefe (Tab Rezept) und den Abschnitt Gaerfuehrung (Plan, Karbonisierung).
// ============================================================
/** Kurzbeschreibung der Hefeart fuer die Anzeige. */
const yeastTypeTxt=y=>y.ty==='lager'?'untergärig (Lager)':'obergärig (Ale)';
/**
 * Fuellt die Hefe-Auswahl mit den Hefen des Stils, gruppiert nach YEAST_GROUPS (unter-/obergaerig, trocken/fluessig).
 * Der Wert jeder Option bleibt der Index in FSTYLE[style].y; die erste Hefe des Stils ist als Vorschlag markiert.
 */
function fillYeastSelect(sel,list){
  sel.innerHTML='';
  const groupOf=k=>{ const g=YEAST_GROUPS.find(([,ids])=>ids.includes(k)); return g?g[0]:(YEASTS[k].ty==='lager'?'Untergärig':'Obergärig'); };
  const order=[...YEAST_GROUPS.map(g=>g[0]),'Untergärig','Obergärig'];
  order.forEach(label=>{
    const items=list.map((k,i)=>[k,i]).filter(([k])=>groupOf(k)===label);
    if(!items.length) return;
    const og=document.createElement('optgroup'); og.label=label;
    items.forEach(([k,i])=>og.appendChild(new Option(YEASTS[k].n+(i===0?' (Vorschlag)':''),i)));
    sel.appendChild(og);
  });
}
/**
 * Abschnitt Hefe im Tab Rezept: Auswahl der Hefen des Stils, Art, Temperaturbereich, Vergaerungsgrad,
 * Hinweis der Hefe, Dosierung und erwarteter Restextrakt/Alkohol.
 */
function renderYeast(){
  const fs=FSTYLE[state.style];
  const sel=$('fYeast');
  fillYeastSelect(sel,fs.y);
  sel.value=Math.min(state.yeast,fs.y.length-1);
  const c=fermCalc(), e=$('yInfo'); if(!e) return;
  e.innerHTML=`<p><b>${esc(c.y.n)}</b> · ${yeastTypeTxt(c.y)}${c.liq?' · Flüssighefe':' · Trockenhefe'}<br>
    Gärtemperatur ${c.y.t[0]}–${c.y.t[1]} °C · scheinbarer Vergärungsgrad ca. ${c.att.toFixed(0)} %${Math.abs(c.attAll-c.att)>=0.5?` (mit Zusätzen ${c.attAll.toFixed(0)} %)`:''}</p>
    ${c.y.note?`<p class="note-box"><small>${esc(c.y.note)}</small></p>`:''}
    <p>Dosierung: <b>${esc(yeastAmountTxt(c))}</b>${c.liq?'':`, ${c.gl.toFixed(2)} g/l`}<br>
    <small>${c.liq?`Packungsangabe gilt für frische Hefe – ältere Packungen oder hohe Stammwürze: Starter im Braukasten berechnen.`:`Flüssighefe/Starter: ca. ${c.cells.toFixed(0)} Mrd. Zellen`} (${String(pitchRate(c.y)).replace('.',',')} Mio./ml/°P)</small></p>
    <p>Erwartet: Endvergärung <b>${c.fgP.toFixed(1)} °P</b> (SG ${c.fgSg.toFixed(3)}) · <b>${c.abv.toFixed(1)} % vol.</b></p>`;
}
/**
 * Abschnitt Gaerfuehrung: setzt Standardwerte fuer Gaertemperatur und CO2 beim Stilwechsel, zeigt die gewaehlte Hefe
 * (Auswahl im Tab Rezept), 'Bis zum Genuss', den Gaerplan als Tabelle und die Karbonisierung (Zucker fuer Flaschen, Fassdruck).
 */
function renderFerm(){
  const fs=FSTYLE[state.style];
  const c=fermCalc();
  if(state.fStyle!==state.style){ state.fTemp=c.tmpDefault; state.fCo2=fs.co2; state.fStyle=state.style; }
  else {
    if(state.fTemp==null) state.fTemp=c.tmpDefault;
    if(state.fCo2==null) state.fCo2=fs.co2;
  }
  const setv=(id,val)=>{ const e=$(id); if(document.activeElement!==e) e.value=val; };
  setv('fTemp',state.fTemp); setv('fCo2',state.fCo2);
  setv('fLager',state.lagerDays||'');
  setv('brewDate',state.brewDate||'');
  { const L=LAGER[state.style]; if(L) $('fLager').placeholder=`Vorschlag: ${L.d[0]}–${L.d[1]}`; }
  const dhs=state.hops.filter(h=>h.type==='dh');
  $('fInfo').innerHTML=`<p>Hefe: <b>${esc(c.y.n)}</b> (${yeastTypeTxt(c.y)}) <button type="button" class="link-btn" id="fYeastGo">im Rezept ändern</button><br>
    Empfohlene Gärtemperatur <b>${c.y.t[0]}–${c.y.t[1]} °C</b>${state.fTemp!=null&&(+state.fTemp<c.y.t[0]||+state.fTemp>c.y.t[1])?' · <b class="warn">eingestellte Temperatur außerhalb des Bereichs</b>':''}<br>
    Erwartet: ${c.fgP.toFixed(1)} °P Restextrakt · ${c.abv.toFixed(1)} % vol.</p>${(()=>{ const r=readyInfo(); return r?`<p>Bis zum Genuss: <b>${weeksTxt(r.min,r.max)}</b> <small>(${r.min}–${r.max} Tage ab Brautag, ca. ${esc(fmtDay(dayDate(r.min)))}–${esc(fmtDay(dayDate(r.max)))}, inkl. Lagerung)</small></p>`:''; })()}`;
  { const b=$('fYeastGo'); if(b) b.onclick=()=>showTab('rezept'); }
  $('fPlan').innerHTML=fermPlan(fermProfile(c.y),c.y,dhs).map(r=>`<tr><td>${esc(r[0])}</td><td><small>${esc(rowDateTxt(r[0]))}</small></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('');
  const fa=state.adds.filter(a=>ADJUNCTS[a.id]&&a.when!=='boil');
  const {co2g,vols,T,resid,sugarGl,bottleL,sugarTot,bar}=carbInfo();
  $('fNotes').innerHTML=`<p><b>Karbonisierung:</b> Ziel ${co2g.toFixed(1)} g/l (${vols.toFixed(1)} Vol.) · Restkohlensäure bei ${T} °C: ${resid.toFixed(1)} g/l
    <small>(höchste Temperatur nach der Gärung laut Plan, z. B. Diacetylrast – danach geht CO₂ verloren)</small><br>
    Flaschengärung: <b>${sugarGl.toFixed(1)} g/l</b> Haushaltszucker ≈ <b>${sugarTot.toFixed(0)} g</b> für ${bottleL} L (in Wasser lösen, vorsichtig unterrühren; Traubenzucker ca. 10 % mehr)<br>
    Fass (Zwangskarbonisierung) bei 3 °C: ca. <b>${bar.toFixed(2)} bar</b> Überdruck</p>
    <p><small>Immer bei Enddichte (an 2 Tagen gleich) abfüllen.</small></p>`+
    (fa.length?`<p><b>Zugaben in Gärung/Reifung:</b> ${fa.map(a=>`${esc(ADJUNCTS[a.id].n)} ${a.g} g – ${a.when==='bottle'?'beim Abfüllen':`ab Tag ${a.t} (${esc(fmtDay(dayDate(+a.t||0)))})`}`).join(' · ')}</p>`:'');
}

