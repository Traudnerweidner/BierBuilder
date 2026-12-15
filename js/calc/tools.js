// ============================================================
// js/calc/tools.js
// Zweck:    Formeln der Hilfsrechner im Braukasten (Messwerte, Verduennen, Hefestarter, Verdampfung).
// Benoetigt: core/format.js (plato2sg), core/units.js, calc/recipe.js (gravityPts)
// Genutzt von: features/tools.js
// ============================================================
/** Dichte von Wasser relativ zu 15,6 Grad C (Polynom in Fahrenheit) fuer die Araeometer-Korrektur. */
const hydroFactor=C=>{ const T=U.c2f(C); return 1.00130346-0.000134722*T+2.04052e-6*T*T-2.3282e-9*T*T*T; };
/** Araeometer-Messwert sg bei tMeas Grad C auf die Kalibriertemperatur tCal umrechnen. */
const hydroCorrect=(sg,tMeas,tCal)=>sg*hydroFactor(tMeas)/hydroFactor(tCal);
/** Restextrakt-SG nach Terrill aus Refraktometer-Brix vor (bi) und nach (bf) der Gaerung (bereits WCF-korrigiert). */
const terrillFg=(bi,bf)=>1.0-0.0044993*bi+0.011774*bf+0.00027581*bi*bi-0.0012717*bf*bf-0.00000728*bi*bi*bi+0.000063293*bf*bf*bf;
/** Scheinbarer Vergaerungsgrad in % aus Stammwuerze- und Restextrakt-SG. */
const appAttSg=(og,fg)=>(og-fg)/(og-1)*100;
/** Vergaerungsgrad in % aus Stammwuerze oe und Extrakt e (beide Grad Plato). */
const attPct=(oe,e)=>(oe-e)/oe*100;
/**
 * Alkohol nach Balling aus Stammwuerze oe und scheinbarem Restextrakt ae (Grad Plato):
 *   wahrer Extrakt = 0,1808 * oe + 0,8192 * ae;  Gew.-% = (oe - wahrer Extrakt) / (2,0665 - 0,010665 * oe);  % vol. = Gew.-% * SG / 0,7893
 */
function balling(oe,ae){
  const re=0.1808*oe+0.8192*ae, abw=(oe-re)/(2.0665-0.010665*oe);
  return {re,abw,abv:abw*plato2sg(ae)/0.7893};
}
/** Wasser in L, um v Liter von p1 auf p2 Grad Plato zu verduennen (ueber Gravity Points). */
const dilutionL=(v,p1,p2)=>v*(gravityPts(plato2sg(p1))/gravityPts(plato2sg(p2))-1);
/** Gramm Trockenmalzextrakt (367 Punkte) bzw. Haushaltszucker (384 Punkte), um v Liter von p1 auf p2 Grad Plato aufzustaerken. */
function gravityBoostG(v,p1,p2){
  const pts=(gravityPts(plato2sg(p2))-gravityPts(plato2sg(p1)))*v;
  return {dme:pts/367*1000,sugar:pts/384*1000};
}
/** Vitalitaet (0,1..1) einer Fluessighefe nach age Monaten: 21 % Verlust pro Monat. */
const yeastViability=age=>Math.max(0.1,1-0.21*age);
/**
 * Hefestarter nach Braukaiser: L Liter Starter mit 100 g Extrakt pro Liter, start = Zellen beim Anstellen (Mrd.),
 * stir = Faktor fuer Ruehrplatte (1) bzw. ohne (0,5). Wachstum: 1,4 Mrd./g bis 1,4 Mrd./g Startdichte, darueber 2,33 - 0,67 * Startdichte.
 * Rueckgabe {ext: g Extrakt, end: Zellen am Ende (Mrd.)}.
 */
function starterGrowth(start,L,stir){
  const ext=L*100, ir=start/ext, perG=ir<1.4?1.4:Math.max(0,2.33-0.67*ir);
  return {ext,end:start+perG*ext*stir};
}
/** Verdampfungsrate in L/h aus Volumen vor (v1) und nach (v2) dem Kochen und Kochzeit (Minuten). */
const evapRate=(v1,v2,min)=>(v1-v2)/(min/60);
