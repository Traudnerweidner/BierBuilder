// ============================================================
// js/calc/hops.js
// Zweck:    Hopfenberechnung: Bittere (IBU nach Tinseth) und Vorschlag fuer die Bittergabe.
// Benoetigt: core/format.js, data/hops.js, calc/recipe.js
// ============================================================
/**
 * Ausnutzungsfaktor fuer Whirlpool-Hopfen relativ zum Kochen (100 Grad C = 1,0).
 * Linear zwischen den Stuetzpunkten 100/90/80/70/60 Grad C. Grobe Naeherung, keine Messwerte.
 */
function wpFactor(T){
  const P=[[100,1],[90,.6],[80,.3],[70,.12],[60,.05]];
  if(T>=100) return 1; if(T<=60) return .05;
  for(let i=1;i<P.length;i++) if(T>=P[i][0]){
    const [t1,f1]=P[i-1],[t0,f0]=P[i]; return f0+(f1-f0)*(T-t0)/(t1-t0);
  }
  return .05;
}
/** Kochvolumen (Ausschlag + Trubverlust, mindestens 0,1 L) und SG der Stammwuerze aus den Eingabefeldern. */
function hopVols(){ return {v:Math.max(0.1,kettleVol()||0), sg:plato2sg(+$('og').value)}; }
/** BU:GU-Verhaeltnis: IBU / Gravity Points (0, wenn SG <= 1). */
const buGu=(ibu,sg)=>sg>1?ibu/gravityPts(sg):0;
/** Hopfenmenge fuer gleiche Alphasaeure-Menge bei anderem Alphawert: g * Alpha_alt / Alpha_neu. */
const hopForAlpha=(g,aOld,aNew)=>g*aOld/aNew;
/** Anteil der Alphasaeure, der nach m Monaten Lagerung bleibt (Lagerfaktor k pro Monat): e^(-k * m). */
const alphaRemain=(k,months)=>Math.exp(-k*months);
/**
 * IBU nach Tinseth fuer alpha (%), grams (g), volL (L), sg und minutes (wirksame Kochzeit):
 *   Bigness = 1,65 * 0,000125^(SG-1)
 *   Zeitfaktor = (1 - e^(-0,04 * Minuten)) / 4,15
 *   IBU = Bigness * Zeitfaktor * (Alpha% / 100 * Gramm * 1000 / Volumen)
 */
function tinsethIbu(alpha,grams,volL,sg,minutes){
  const big=1.65*Math.pow(0.000125,sg-1);
  const f=(1-Math.exp(-0.04*minutes))/4.15;
  return big*f*(alpha/100*grams*1000/volL);
}
/**
 * Form einer Gabe: eigene Angabe (h.form aus HOP_FORMS) oder, falls keine, der Schalter 'Pellets'
 * (aeltere Rezepte und Gaben ohne eigene Form).
 */
const hopForm=h=>HOP_FORMS[h.form]?h.form:($('pellet').checked?'pellet':'leaf');
/**
 * Wirksame Kochzeit (Minuten) einer Gabe fuer die Bittere:
 *  - Kochen: Zeit vor Kochende, hoechstens die Kochzeit (boilMinutes); Vorderwuerze (fwh): ganze Kochzeit, danach * FWH_FACTOR auf die IBU
 *  - Whirlpool: Minuten * wpFactor(Temperatur)
 *  - No-Chill (state.noChill): + NOCHILL_MIN Minuten fuer Koch- und Vorderwuerzegaben, beim Whirlpool vor dem Temperaturfaktor
 */
function hopMinutes(h){
  const nc=state.noChill?NOCHILL_MIN:0;
  if(h.type==='wp') return (h.t+nc)*wpFactor(+$('wpTemp').value);
  if(h.type==='fwh') return boilMinutes()+nc;
  return Math.min(h.t,boilMinutes())+nc;
}
/** true, wenn eine Kochgabe laenger als die Kochzeit angesetzt ist (zaehlt dann ab Kochbeginn). */
const hopTooLong=h=>h.type==='boil'&&h.t>boilMinutes();
/**
 * IBU einer einzelnen Hopfengabe (tinsethIbu) mit wirksamer Kochzeit (hopMinutes), Formfaktor (HOP_FORMS.ibu:
 * Pellets/Cryo * 1,1) und bei Vorderwuerze * FWH_FACTOR. Dry Hop liefert keine IBU.
 */
function ibuOne(h,sg,v){
  if(h.type==='dh') return 0;
  return tinsethIbu(h.a,h.g,v,sg,hopMinutes(h))*HOP_FORMS[hopForm(h)].ibu*(h.type==='fwh'?FWH_FACTOR:1);
}
/** Summe der IBU aller Hopfengaben. */
function totalIbu(){ const {v,sg}=hopVols(); return state.hops.reduce((a,h)=>a+ibuOne(h,sg,v),0); }
/** Ziel-Bittere in IBU: eigene Vorgabe (state.ibuTarget, z. B. aus 'Bier nachbrauen') oder Mitte des Stilbereichs. */
function targetIbu(){
  const hs=HOPSTYLE[state.style];
  return state.ibuTarget>0?state.ibuTarget:(hs.ibu[0]+hs.ibu[1])/2;
}
/** Index der Bittergabe: laengste Kochgabe, sonst Vorderwuerze, sonst Whirlpool; -1 = keine passende Gabe. */
function bitterHopIndex(){
  let best=-1;
  state.hops.forEach((h,i)=>{ if(h.type==='boil'&&(best<0||h.t>state.hops[best].t)) best=i; });
  if(best<0) best=state.hops.findIndex(h=>h.type==='fwh');
  if(best<0) best=state.hops.findIndex(h=>h.type==='wp');
  return best;
}
/** Gramm fuer die Gabe i, damit die Gesamt-IBU target ergeben: (Ziel - IBU der anderen Gaben) / IBU pro Gramm, nie negativ. */
function bitterGrams(i,target){
  const {v,sg}=hopVols(), h=state.hops[i];
  if(!h||h.type==='dh') return null;
  const others=state.hops.reduce((a,x,j)=>a+(j===i?0:ibuOne(x,sg,v)),0);
  const per=ibuOne({...h,g:1},sg,v);
  return per>0?Math.max(0,Math.round((target-others)/per)):0;
}
/**
 * Vorschlag fuer die Bittergabe (nur Information, aendert nichts):
 * {i: Index, g: vorgeschlagene Gramm, now: aktuelle Gramm, target: Ziel-IBU} oder null ohne passende Gabe.
 */
function bitterSuggestion(){
  const i=bitterHopIndex(); if(i<0) return null;
  const target=targetIbu();
  return {i,g:bitterGrams(i,target),now:state.hops[i].g,target};
}
/**
 * Setzt die Bittergabe EINMALIG auf die Ziel-IBU (Knopf 'Bittergabe auf Ziel-IBU setzen', Vorlagen, Nachbrauen).
 * Spaetere Aenderungen an anderen Gaben, Stammwuerze oder Menge passen sie nicht mehr an. Rueckgabe true bei Erfolg.
 */
function autoBitter(){
  const s=bitterSuggestion(); if(!s) return false;
  state.hops[s.i].g=s.g; return true;
}
/**
 * Laedt den Standard-Hopfenplan eines Stils (HOPSTYLE) in state.hops. Die Gabe ohne feste Menge (Bittergabe)
 * wird einmalig so bemessen, dass die Bittere in der Mitte des Stilbereichs liegt.
 */
function loadHops(key){
  const L=+$('vol').value, hs=HOPSTYLE[key], sched=hs.sched;
  state.hops=sched.map(x=>({id:x[0],a:HOPS[x[0]].a,type:x[1],t:x[2],g:x[3]?Math.round(x[3]*L):0}));
  const bi=sched.findIndex(x=>x[3]==null);
  if(bi>=0) state.hops[bi].g=bitterGrams(bi,(hs.ibu[0]+hs.ibu[1])/2)||0;
}

/**
 * ---------- Hopfenoele und Aroma (grobes Modell, nur zum Vergleichen) ----------
 * Anteil des zugegebenen Hopfenoels, der im fertigen Bier ankommt (0..1), je Gabe:
 *  - Kochen t min:      0,25 * e^(-t/10)        (60 min ~ 0, 15 min ~ 5 %, 5 min ~ 15 %)
 *  - Vorderwuerze:      0,02
 *  - Whirlpool T, t:    (0,40 - 0,15 * Anteil ueber 70 Grad C bis 100 Grad C) * e^(-t/120)   (kuehler = mehr Oel)
 *  - Dry Hop:           0,60
 *  Heisse Gaben verlieren in der Gaerung zusaetzlich die Haelfte (CO2 treibt Oel aus): * 0,5.
 *  No-Chill: heisse Gaben * 0,6 (langes heisses Abkuehlen).
 * Ergebnis in Mikroliter Oel pro Liter Bier ('Hopfenoel-Index'). Das ist ein Modellwert und keine Messung:
 * echte Werte koennen um den Faktor 2-3 abweichen (Ernte, Lagerung, Hefe, Kontaktzeit, Temperatur).
 */
const OIL_FERM_LOSS=0.5, OIL_NOCHILL=0.6;
function oilRetention(type,t,wpT,noChill){
  if(type==='dh') return 0.6;
  let r;
  if(type==='fwh') r=0.02;
  else if(type==='wp') r=(0.40-0.15*Math.min(1,Math.max(0,(wpT-70)/30)))*Math.exp(-Math.max(0,t)/120);
  else r=0.25*Math.exp(-Math.max(0,t)/10);
  return r*OIL_FERM_LOSS*(noChill?OIL_NOCHILL:1);
}
/** Oel einer Gabe im Bier in Mikroliter (ul): g * Oel (ml/100 g) / 100 * Formfaktor * Anteil * 1000. */
const hopOilUl=(id,g,type,t,form,wpT,noChill)=>{ const o=HOP_OIL[id]; return o?g*o[0]/100*(HOP_FORMS[form]||HOP_FORMS.pellet).oil*oilRetention(type,t,wpT,noChill)*1000:0; };
/**
 * Hopfenoel und Aromaprofil des aktuellen Rezepts.
 * Rueckgabe {ulL: ul Oel pro Liter Bier, parts:[{h, ul}], profile:[[Kategorie, Anteil 0..1]] absteigend, level:{n, i}}.
 * Aromaprofil: Oel jeder Gabe wird auf die Kategorien ihrer Sorte verteilt (Gewichte 1, 0,6, 0,4).
 */
function hopAroma(){
  const L=Math.max(0.1,+$('vol').value||0), wpT=+$('wpTemp').value;
  const parts=state.hops.map(h=>({h,ul:hopOilUl(h.id,h.g,h.type,h.t,hopForm(h),wpT,state.noChill)}));
  const tot=parts.reduce((a,p)=>a+p.ul,0), cat={};
  parts.forEach(p=>{ const o=HOP_OIL[p.h.id]; if(!o||!(p.ul>0)) return; const tags=o.slice(1), w=[1,0.6,0.4], ws=tags.reduce((a,_,i)=>a+(w[i]||0.3),0);
    tags.forEach((c,i)=>{ cat[c]=(cat[c]||0)+p.ul*(w[i]||0.3)/ws; }); });
  const sum=Object.values(cat).reduce((a,v)=>a+v,0);
  const profile=Object.entries(cat).map(([k,v])=>[k,sum>0?v/sum:0]).sort((a,b)=>b[1]-a[1]);
  return {ulL:tot/L,parts,profile,level:oilLevel(tot/L)};
}
/** Einstufung des Hopfenoel-Index (ul/L) in Worte. */
const OIL_LEVELS=[[1,'kaum Hopfenaroma'],[5,'dezentes Hopfenaroma'],[20,'deutliches Hopfenaroma'],[60,'starkes Hopfenaroma'],[Infinity,'sehr starkes, intensives Hopfenaroma']];
const oilLevel=v=>{ const i=OIL_LEVELS.findIndex(x=>v<x[0]); return {i,n:OIL_LEVELS[i][1]}; };
/**
 * Vergleichswerte: Hopfenoel-Index der Standard-Hopfenplaene einiger Stile (aus HOPSTYLE, g pro Liter,
 * Pellets, Whirlpool 80 Grad C, Bittergaben ohne Aroma-Beitrag). Gleiches Modell wie hopAroma().
 */
const OIL_REF_STYLES=['helles','pils','kolsch','saison','pale','ipa','nepa','neipa'];
function oilReference(){
  return OIL_REF_STYLES.filter(k=>HOPSTYLE[k]).map(k=>{
    const ul=HOPSTYLE[k].sched.reduce((a,x)=>a+(x[3]?hopOilUl(x[0],x[3],x[1],x[2],'pellet',80,false):0),0);
    return {k,n:STYLES[k].n,ulL:ul,level:oilLevel(ul)};
  });
}
