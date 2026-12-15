// ============================================================
// js/calc/mash.js
// Zweck:    Maischen: welche Rasten gelten, Verzuckerungstemperatur und Einfluss auf den Vergaerungsgrad.
// Benoetigt: data/mash.js, calc/recipe.js, calc/water.js
// ============================================================
/** Liefert die gueltigen Rasten: eigene (state.mash) oder, wenn keine gesetzt sind, die des Stils (MASH). */
function getRests(){ return (state.mash&&state.mash.length)?state.mash:MASH[state.style]; }
/**
 * Temperatur der Haupt-Verzuckerungsrast: unter den Rasten zwischen 58 und 73 Grad C diejenige mit der
 * laengsten Dauer. Rueckgabe null, wenn es keine solche Rast gibt. (Nur fuer die Anzeige.)
 */
function mainMashTemp(){
  const c=getRests().filter(r=>r[0]>=58&&r[0]<=73&&r[1]>0);
  if(!c.length) return null;
  return c.reduce((a,b)=>b[1]>a[1]?b:a)[0];
}
/**
 * Wirksame Verzuckerungstemperatur: Mittel der Rasten zwischen 58 und 73 Grad C, gewichtet mit ihrer Dauer.
 * Beispiel Hochkurz 63 Grad C / 45 min + 72 Grad C / 20 min -> 65,8 Grad C. Rueckgabe null ohne solche Rast.
 */
function effMashTemp(){
  const c=getRests().filter(r=>r[0]>=58&&r[0]<=73&&r[1]>0), m=c.reduce((a,r)=>a+r[1],0);
  return m>0?c.reduce((a,r)=>a+r[0]*r[1],0)/m:null;
}
/** Bezugstemperatur, fuer die die Herstellerangabe zum Vergaerungsgrad gilt (uebliche Infusion). */
const ATT_REF_TEMP=66.5;
/** Aenderung des Vergaerungsgrads in Prozentpunkten pro Grad C Abweichung von ATT_REF_TEMP. */
const ATT_PER_DEG=0.75;
/** Groesste Anpassung des Vergaerungsgrads durch das Maischen (+/- Prozentpunkte). */
const ATT_MAX_ADJ=5;
/**
 * Scheinbarer Vergaerungsgrad der Hefe, angepasst an das Maischverfahren.
 * Die Herstellerangabe gilt fuer eine uebliche Infusion um 66,5 Grad C. Massgeblich ist die wirksame
 * Verzuckerungstemperatur (effMashTemp, nach Dauer gewichtet): pro Grad C darunter +0,75 Prozentpunkte
 * (trockener), darueber entsprechend weniger. Anpassung hoechstens +/- 5, Ergebnis 60 bis 92 %.
 */
function attEff(y){
  const t=effMashTemp();
  const adj=t==null?0:Math.max(-ATT_MAX_ADJ,Math.min(ATT_MAX_ADJ,(ATT_REF_TEMP-t)*ATT_PER_DEG));
  return Math.max(60,Math.min(92,y.att+adj));
}
/**
 * Fasst den Maischeplan fuer Anzeige und Export zusammen.
 *  - Einmaischtemperatur nach Formel: Tw = 0,41 / (Liter pro kg) * (Rast - Malztemp.) + Rast, Malz mit 20 Grad C
 *  - Rasten, Kochzeit, Hopfengaben (Kochen/Whirlpool) und Gesamtdauer der Maische
 */
/** Einmaischtemperatur (Grad C): 0,41 / (Liter pro kg) * (Rast - Malztemperatur) + Rast. */
const strikeTemp=(lPerKg,rest,grainT)=>0.41/lPerKg*(rest-grainT)+rest;
function mashPlan(){
  const r=calc(), vol=waterVols(r.totalKg), rests=getRests(), first=rests[0][0];
  const strike=strikeTemp(r.totalKg>0?vol.mashL/r.totalKg:state.device.mashRatio,first,20);
  const boil=boilMinutes(), bt=h=>h.type==='fwh'?boil+1:h.t;
  return {r,vol,rests,first,strike,boil,
    boilHops:state.hops.filter(h=>h.type==='boil'||h.type==='fwh').sort((a,b)=>bt(b)-bt(a)),
    fwhHops:state.hops.filter(h=>h.type==='fwh'),
    wpHops:state.hops.filter(h=>h.type==='wp'), mashMin:rests.reduce((a,x)=>a+x[1],0)};
}
/** Text zum Zeitpunkt einer Koch- oder Vorderwuerzegabe fuer Bericht und Brauzettel. */
const hopWhenTxt=(h,boil)=>h.type==='fwh'?'Vorderwürze (beim Läutern)':(h.t>=boil?'Kochbeginn':h.t+' min vor Ende');
