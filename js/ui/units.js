// ============================================================
// js/ui/units.js
// Zweck:    Braukasten-Teile: Einheiten-Uebersicht, Dichte-Umrechner, Ausbeute aus Messwerten.
// ============================================================
/** Tabelle mit den Rezeptwerten in mehreren Einheiten (Plato/SG/Brix, EBC/SRM/Lovibond, Liter/Gallonen, kg/lb, g/oz, Grad C/F). */
function renderUnits(){
  const r=calc(), m=mashPlan(), f=fermCalc(), c=waterCalc(), L=+$('vol').value;
  const tr=(a,b)=>`<tr><td>${a}</td><td>${b}</td></tr>`;
  const r1=x=>Math.round(x*10)/10;
  const hopG=r1(state.hops.reduce((a,h)=>a+h.g,0)), dhG=r1(state.hops.filter(h=>h.type==='dh').reduce((a,h)=>a+h.g,0));
  $('unitOut').innerHTML=`<table><tbody>
    ${tr('Stammwürze',allGravity(r.og))}
    ${tr('Endvergärung (erwartet)',allGravity(f.fgP))}
    ${tr('Farbe',`${r.ebc.toFixed(1)} EBC · ${r.srm.toFixed(1)} SRM · ${U.srm2lov(r.srm).toFixed(1)} °L (Lovibond)`)}
    ${tr('Ausschlagmenge',`${L.toFixed(1)} L · ${U.l2gal(L).toFixed(2)} US-Gal`)}
    ${tr('Wasser gesamt',`${m.vol.totalL.toFixed(1)} L · ${U.l2gal(m.vol.totalL).toFixed(2)} US-Gal (Hauptguss ${U.l2gal(m.vol.mashL).toFixed(2)}, Nachguss ${U.l2gal(m.vol.spargeL).toFixed(2)})`)}
    ${tr('Schüttung',`${r.totalKg.toFixed(2)} kg · ${lbOz(r.totalKg)}`)}
    ${tr('Hopfen gesamt',`${hopG} g · ${U.g2oz(hopG).toFixed(2)} oz (davon Dry Hop ${dhG} g · ${U.g2oz(dhG).toFixed(2)} oz)`)}
    ${tr('Maischerasten',m.rests.map(x=>`${x[0]} °C / ${U.c2f(x[0]).toFixed(0)} °F`).join(' · '))}
    ${tr('Gärtemperatur',`${state.fTemp} °C · ${U.c2f(state.fTemp).toFixed(0)} °F`)}
    ${tr('Alkohol (erwartet)',`${f.abv.toFixed(1)} % vol.`)}
    ${tr('Restalkalität',`${raCaCO3(c.ra).toFixed(0)} mg/l CaCO₃ · ${raDh(c.ra).toFixed(1)} °dH`)}
  </tbody></table>`;
  convert(); measured();
}
/** Umrechner: Dichtewert eingeben und in Plato, SG und Brix anzeigen. */
function convert(){
  const p=toPlato(+$('cvVal').value,$('cvUnit').value);
  $('cvOut').innerHTML=isFinite(p)&&p>0?`= <b>${allGravity(p)}</b><br><small>Brix ↔ °P: Näherung über Faktor 1,04. Bei vergorener Würze ist eine Alkoholkorrektur nötig.</small>`:'';
}
/**
 * Tatsaechliche Sudhausausbeute aus Messwerten:
 *   Extrakt = gemessenes Volumen * SG * Plato / 100;  Ausbeute = Extrakt / (Schuettung * mittlere Malzausbeute)
 * Der Knopf uebernimmt den Wert als neue Ausbeute fuer das Rezept.
 */
function measured(){
  const v=+$('meVal').value, vol=+$('meVol').value, out=$('meOut');
  if(!v||!vol){ out.innerHTML='<small>Messwerte eintragen, um die tatsächliche Ausbeute zu berechnen.</small>'; return; }
  const p=toPlato(v,$('meUnit').value), r=calc();
  const extKg=extractKg(vol,p);
  const avgY=avgYield(r.parts.map(x=>x.g));
  if(!(r.totalKg>0)||!(avgY>0)||!isFinite(p)||p<=0){ out.innerHTML='<small>Für die Ausbeute braucht das Rezept eine Schüttung und einen gültigen Messwert.</small>'; return; }
  const eff=brewEff(extKg,r.totalKg,avgY), dev=p-r.og;
  out.innerHTML=`Gemessen: <b>${allGravity(p)}</b> bei ${vol} L (${U.l2gal(vol).toFixed(2)} Gal) · Ziel ${allGravity(r.og)} (Differenz ${dev>=0?'+':''}${dev.toFixed(1)} °P)<br>
    Tatsächliche Sudhausausbeute: <b class="${Math.abs(eff-(+$('eff').value))<=3?'ok':'warn'}">${eff.toFixed(0)} %</b> (eingestellt: ${$('eff').value} %)
    <button id="meApply" type="button">Als Ausbeute übernehmen</button><br>
    <small>Brewhouse-Effizienz inkl. Verlusten. Mehrere Sude mitteln.${eff>100?' <b class="warn">Über 100 % ist unrealistisch – Messwerte prüfen.</b>':''}</small>`;
  $('meApply').onclick=()=>{ $('eff').value=Math.min(100,Math.max(1,Math.round(eff))); render(); };
}

