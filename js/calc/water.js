// ============================================================
// js/calc/water.js
// Zweck:    Wasserberechnung: Mengen, Ionen, Restalkalitaet, Maische-pH, Saeurebedarf.
// Benoetigt: data/water.js, calc/recipe.js
// ============================================================
/**
 * Wassermengen fuer eine Schuettung von kg Kilogramm, mit den Werten des Braugeraets (state.device):
 *   Gesamtwasser = Kochvolumen + Verdampfung (evap L/h * Kochzeit) + grainAbs L pro kg (bleibt im Treber) + Totraum (deadL)
 *   Mit Nachguss:  Hauptguss = mashRatio Liter pro kg (hoechstens Gesamtwasser), Nachguss = Rest
 *   Ohne Nachguss: Hauptguss = Gesamtwasser, Nachguss = 0
 */
function waterVols(kg){
  const D=state.device, v=kettleVol();
  const totalL=v+evapL(boilMinutes())+D.grainAbs*kg+D.deadL;
  const mashL=D.sparge?Math.min(kg*D.mashRatio,totalL):totalL;
  return {mashL,totalL,spargeL:Math.max(0,totalL-mashL)};
}
/** Aufteilung des Gesamtwassers in Osmose- und Leitungswasser (L) bei ro % Osmose-Anteil. */
const waterSplit=(totalL,ro)=>({roL:totalL*ro/100,tapL:totalL*(1-ro/100)});
/** Aequivalentgewicht von CaCO3 (mg pro mEq) fuer Restalkalitaet und Alkalinitaet. */
const CACO3_EQ=50.04;
/** Restalkalitaet von mEq/l in mg/l CaCO3 bzw. Grad dH. */
const raCaCO3=ra=>ra*CACO3_EQ;
const raDh=ra=>U.ppm2dh(raCaCO3(ra));
/** Saeurebeitrag eines Malzes in mEq (positiv = saeuert an): kg * (5,75 - Basis-pH des Malzes) * Pufferkapazitaet. */
const maltAcidMeq=(id,kg)=>kg*(5.75-MALT_PH[id])*BUF;
/**
 * Ionen (mg/l) des fertigen Brauwassers: Leitungswasser wird um den Osmose-Anteil verduennt,
 * danach kommen die Salze dazu (g Salz * Ion pro g / Gesamtwasser).
 */
function ionsAfter(W,totalL){
  const f=1-W.ro/100, ion={};
  ION_KEYS.forEach(k=>ion[k]=W[k]*f);
  Object.entries(W.salts).forEach(([s,g])=>ION_KEYS.forEach(k=>{ if(SALTS[s][k]) ion[k]+=g*SALTS[s][k]/totalL; }));
  return ion;
}
/**
 * Wasserbilanz fuer das aktuelle Rezept.
 *  1. Ionen des Brauwassers (ionsAfter)
 *  2. Restalkalitaet (Kolbach): HCO3/1,22 - Ca/1,4 - Mg/1,7 (als CaCO3), in mEq/l
 *  3. Basis-pH aus den Malzen (gewichtetes Mittel von MALT_PH, Sauermalz zaehlt nicht)
 *  4. Maische-pH = Basis-pH + (Restalkalitaet pro kg - vorhandene Saeure pro kg) / Pufferkapazitaet
 *  5. Zusaetzlicher Saeurebedarf bis zum Ziel-pH: zuerst Sauermalz (maximal 5 % der Schuettung), Rest als gewaehlte Saeure
 *  6. Nachguss ansaeuern: Ziel ca. 1 mEq/l Alkalinitaet (mit derselben Saeure)
 * Saeure: state.water.acid (ACIDS: Milchsaeure 80 % oder Phosphorsaeure 10/75/85 %), W.lac = ml dieser Saeure in der Maische.
 * Rueckgabe: Ionen, Restalkalitaet, pH (null ohne Schuettung), Empfehlungen (sauerAdd, lacAdd = ml Saeure, spargeLac = ml Saeure), acid = Saeure-Eintrag
 */
const acidOf=W=>ACIDS[W&&W.acid]||ACIDS.lac80;
function waterCalc(){
  const r=calc(), kg=r.totalKg, kgD=Math.max(kg,1e-6), W=state.water, vol=waterVols(kg), ion=ionsAfter(W,Math.max(0.1,vol.totalL));
  const acid=acidOf(W), M=acid.meq;
  const alk=ion.hco3/61.02;
  const ra=(ion.hco3/1.22-ion.ca/1.4-ion.mg/1.7)/CACO3_EQ;
  const nonS=r.parts.filter(p=>p.g.id!=='sauer'&&p.kg>0);
  const pctSum=nonS.reduce((a,p)=>a+p.g.pct,0);
  const di=pctSum>0?nonS.reduce((a,p)=>a+p.g.pct*MALT_PH[p.g.id],0)/pctSum:5.75;
  const sauerKg=r.parts.filter(p=>p.g.id==='sauer').reduce((a,p)=>a+p.kg,0);
  const raKg=ra*vol.mashL/kgD;
  const acidHave=(sauerKg*ACID_SAUER+W.lac*M)/kgD;
  const ph=kg>0?di+(raKg-acidHave)/BUF:null;
  const needTot=Math.max(0,((raKg+(di-W.ph)*BUF)-acidHave)*kg);
  const sauerAdd=Math.max(0,Math.min(needTot/ACID_SAUER,0.05*kg-sauerKg));
  const lacAdd=Math.max(0,(needTot-sauerAdd*ACID_SAUER)/M);
  const spargeLac=Math.max(0,(alk-1)*vol.spargeL/M);
  return {r,kg,vol,ion,alk,ra,di,ph,sauerKg,sauerAdd,lacAdd,spargeLac,acid};
}
/**
 * Setzt die Wasser-Empfehlung zum Stil: Osmose-Anteil so, dass HCO3 im Zielbereich liegt,
 * danach Gips (Sulfat) und Calciumchlorid (Chlorid) auf die Stilziele auffuellen.
 */
function waterAuto(){
  const t=WSTYLE[state.style], W=state.water, r=calc(), vol=waterVols(r.totalKg), L=Math.max(0.1,vol.totalL);
  W.ro=Math.round(Math.max(0,Math.min(100,(1-t.hco3/Math.max(1,W.hco3))*100)));
  W.ph=t.ph; W.lac=0;
  Object.keys(W.salts).forEach(k=>W.salts[k]=0);
  const base=ionsAfter(W,L);
  W.salts.gyps=Math.round(Math.max(0,(t.so4-base.so4)/SALTS.gyps.so4)*L*10)/10;
  W.salts.cacl2=Math.round(Math.max(0,(t.cl-base.cl)/SALTS.cacl2.cl)*L*10)/10;
}
