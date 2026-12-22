// ============================================================
// js/calc/recipe.js
// Zweck:    Kernberechnung des Rezepts: Schuettung, Stammwuerze, Farbe.
// Benoetigt: core/state.js, core/format.js, core/units.js (U.srm2lov), data/malts.js
// ============================================================
/**
 * Berechnet die Schuettung und die Biefarbe aus den Eingaben der Seite und state.grist.
 *
 * Rezepte werden aus den Malzmengen in kg berechnet:
 *      1. Prozentanteile aus den kg ableiten
 *      2. Extraktmenge = Summe(kg * Ausbeute * Sudhausausbeute)
 *      3. Stammwuerze per Intervallhalbierung finden (Plato, bis Volumen*SG*P/100 = Extrakt) und ins Feld 'og' schreiben
 * Der alte Stil-Zweig dient nur noch zum einmaligen Umrechnen importierter
 * Rezepte ohne kg und zum Ableiten von Stil-Startwerten; es gibt keinen Modus-Schalter.
 *
 * Farbe (Morey-Formel, Malzfarbe in Grad Lovibond):
 *      Lovibond = (EBC/1,97 + 0,76) / 1,3546
 *      MCU = Summe( kg * 2,20462 * Lovibond / Gallonen )   SRM = 1,4922 * MCU^0,6859   EBC = SRM * 1,97
 *    Die Formel stammt aus den USA und wurde in US-Einheiten an Messwerte angepasst: Die Konstanten 1,4922 und 0,6859
 *    gelten nur, wenn die MCU in lb * Lovibond / US-Gallone berechnet wird. Deshalb wird intern von kg und Liter
 *    umgerechnet; Ein- und Ausgabe der App bleiben metrisch (kg, Liter, EBC).
 *
 * Rueckgabe: {og, sg, totalKg, parts: [{g, kg, mcu}], mcu, srm, ebc, addKg,
 *   maltExtractKg, efficiency, ogSaturated, addClamped}. targetOg, excessAddKg und
 * gristNormalized bleiben nur fuer die alte Import-Umrechnung im Rueckgabewert.
 */
/** Zentrale, endliche Eingabe lesen. Leere und ungueltige Werte bekommen den angegebenen Fallback. */
const inputNum=(id,fallback=0)=>{ const el=$(id); if(!el) return fallback; const n=+el.value; return el.value===''||!Number.isFinite(n)?fallback:n; };
/** Zahl auf einen endlichen Bereich begrenzen. */
const clampNum=(v,min,max,fallback=0)=>{ const n=+v; return Number.isFinite(n)?Math.min(max,Math.max(min,n)):fallback; };
/** Eingabefeld beim Verlassen auf einen gueltigen Bereich normalisieren. */
function normalizeInput(id,min,max,fallback=0){ const el=$(id); if(!el) return fallback; const value=clampNum(inputNum(id,fallback),min,max,fallback); el.value=value; return value; }
const OG_MAX=40, MALT_KG_MAX=200, ADJUNCT_G_MAX=100000;
/** Ausschlag- und Verlustmenge sind nie negativ; die Importgrenzen dienen als obere Grenzen. */
const batchVol=()=>clampNum(inputNum('vol',0),0,1000,0);
const lossVol=()=>clampNum(inputNum('loss',0),0,50,0);
const safeOg=()=>clampNum(inputNum('og',0),0,OG_MAX,0);
const safeWpTemp=()=>clampNum(inputNum('wpTemp',0),0,100,0);
const safeEff=()=>{ const fallback=(state.device&&state.device.eff)||75, n=inputNum('eff',fallback); return n>0?Math.min(100,n):fallback; };
/** Kochvolumen nach dem Kochen in L: Ausschlag + Verlust Kessel -> Gaerbehaelter. */
const kettleVol=()=>batchVol()+lossVol();
/** Verdampfte Menge in L waehrend der Kochzeit (Minuten) mit der Verdampfungsrate des Geraets. */
const evapL=boilMin=>state.device.evap*boilMin/60;
/** Vorderwuerze vor dem Kochen in L: Kochvolumen + Verdampfung. */
const preBoilVol=(V,boilMin)=>V+evapL(boilMin);
/** Extrakt in kg fuer volL Liter Wuerze mit p Grad Plato: Volumen * SG * Plato / 100. */
const extractKg=(volL,p)=>volL*plato2sg(p)*p/100;
/** Umkehrung von extractKg mit fester Obergrenze; saturated zeigt an, dass Extrakt nicht voll abgebildet werden kann. */
function platoForExtract(volL,extKg){
  if(extKg===Infinity) return {og:OG_MAX,saturated:true};
  if(!(extKg>0)||!Number.isFinite(extKg)) return {og:0,saturated:false};
  let lo=0,hi=OG_MAX;
  if(extractKg(volL,hi)<extKg) return {og:OG_MAX,saturated:true};
  for(let i=0;i<50;i++){ const mid=(lo+hi)/2; if(extractKg(volL,mid)<extKg) lo=mid; else hi=mid; }
  return {og:(lo+hi)/2,saturated:false};
}
/** Gravity Points: (SG - 1) * 1000, z. B. 1.048 -> 48. */
const gravityPts=sg=>(sg-1)*1000;
/** Mittlere Malzausbeute (0..1) einer Schuettung [{id, pct}]: Summe(Anteil * Ausbeute). */
const avgYield=grist=>grist.reduce((a,g)=>a+g.pct/100*MALTS[g.id].y/100,0);
/** Sudhausausbeute in %: Extrakt / (Schuettung * mittlere Malzausbeute). */
const brewEff=(extKg,totalKg,avgY)=>extKg/(totalKg*avgY)*100;
/**
 * Malzfarbeinheiten (MCU) fuer kg Malz mit ebc auf gal US-Gallonen (Morey: lb * Lovibond / gal).
 * US-Einheiten sind Pflicht, weil moreySrm() mit diesen Einheiten angepasst wurde (siehe calc()).
 */
const mcuOf=(kg,ebc,gal)=>U.kg2lb(kg)*U.srm2lov(U.ebc2srm(ebc))/gal;
/** Bierfarbe in SRM aus MCU (Morey): 1,4922 * MCU^0,6859. */
const moreySrm=mcu=>1.4922*Math.pow(mcu,0.6859);
/**
 * Extrakt und Farbe der Zusaetze (state.adds, data/adjuncts.js). Zucker & Co. kommen ohne Sudhausausbeute
 * komplett in die Wuerze: Extrakt (kg) = Gramm / 1000 * ext / 100. Rueckgabe {kg, items:[{a, d, kg, ext}], clamped}.
 */
function addExtract(){
  let clamped=false;
  const items=(state.adds||[]).filter(a=>ADJUNCTS[a.id]).map(a=>{
    const d=ADJUNCTS[a.id], raw=+a.g, grams=Number.isFinite(raw)?clampNum(raw,0,ADJUNCT_G_MAX,0):0;
    if(!Number.isFinite(raw)||raw<0||raw>ADJUNCT_G_MAX) clamped=true;
    const kg=grams/1000; return {a,d,kg,ext:kg*d.ext/100};
  });
  return {kg:items.reduce((s,x)=>s+x.ext,0),items,clamped};
}
function calc(){
  const vol=Math.max(0.1,kettleVol()), eff=safeEff()/100;
  const ad=addExtract();
  let og=safeOg(), totalKg=0, avgY=0, maltExtractKg=0;
  const targetOg=state.free?null:og;
  let freeKilograms=null;
  let excessAddKg=0, ogSaturated=false, gristNormalized=false;
  if(state.free){
    const kilograms=state.grist.map(g=>clampNum(g.kg,0,MALT_KG_MAX,0));
    const rawTotal=kilograms.reduce((a,kg)=>a+kg,0);
    totalKg=rawTotal;
    freeKilograms=kilograms;
    state.grist.forEach((g,i)=>{ g.kg=kilograms[i]; });
    if(rawTotal>0){
      state.grist.forEach((g,i)=>{ g.pct=kilograms[i]/rawTotal*100; });
      avgY=avgYield(state.grist);
      maltExtractKg=kilograms.reduce((sum,kg,i)=>sum+kg*eff*MALTS[state.grist[i].id].y/100,0);
    }else{
      // Auch ohne kg bleibt der sekundäre Prozentwert auf 100 % normiert.
      const sumPct=state.grist.reduce((sum,g)=>sum+clampNum(g.pct,0,100,0),0);
      if(sumPct>0){
        state.grist.forEach(g=>{ g.pct=clampNum(g.pct,0,100,0)*100/sumPct; });
      }else if(state.grist.length){
        const share=100/state.grist.length;
        state.grist.forEach(g=>{ g.pct=share; });
      }
      avgY=0;
      maltExtractKg=0;
    }
    const solved=platoForExtract(vol,maltExtractKg+ad.kg);
    og=solved.og; ogSaturated=solved.saturated;
    $('og').value=og.toFixed(2); og=+$('og').value;
  } else {
    const targetExtract=extractKg(vol,og);
    if(state.grist.length){
      state.grist.forEach(g=>{ g.pct=clampNum(g.pct,0,100,0); });
      const others=state.grist.slice(1).reduce((a,g)=>a+g.pct,0);
      if(others>100){
        // Ungueltige Summe nicht still stehen lassen: Anteile proportional normieren, damit kg und % zusammenpassen.
        gristNormalized=true;
        const factor=100/others;
        state.grist.slice(1).forEach(g=>{ g.pct*=factor; });
        state.grist[0].pct=0;
      } else state.grist[0].pct=100-others;
      avgY=avgYield(state.grist);
    }
    if(ad.kg>targetExtract){
      // Die Ziel-Stammwürze ist mit nicht-negativer Malzmenge nicht mehr erreichbar.
      // Zielfeld bleibt unveraendert; gerechnet wird mit dem tatsaechlichen Zusatzextrakt.
      excessAddKg=ad.kg-targetExtract;
      const solved=platoForExtract(vol,ad.kg);
      og=solved.og; ogSaturated=solved.saturated; totalKg=0;
    } else if(state.grist.length){
      const maltExt=Math.max(0,targetExtract-ad.kg);
      totalKg=avgY>0?maltExt/(eff*avgY):0;
    }
    maltExtractKg=totalKg*eff*avgY;
  }
  const sg=plato2sg(og);
  const gal=U.l2gal(vol);
  const parts=state.grist.map((g,i)=>{ const kg=freeKilograms?freeKilograms[i]:totalKg*g.pct/100; return {g,kg,mcu:mcuOf(kg,MALTS[g.id].ebc,gal)}; });
  const addMcu=ad.items.reduce((a,x)=>a+(x.d.ebc>0?mcuOf(x.kg,x.d.ebc,gal):0),0);
  const mcu=Math.max(0,parts.reduce((a,p)=>a+p.mcu,0)+addMcu);
  const srm=moreySrm(mcu);
  return {og,targetOg,sg,totalKg,parts,mcu,srm,ebc:U.srm2ebc(srm),addKg:ad.kg,addMcu,maltExtractKg,efficiency:eff,
    excessAddKg,ogSaturated,gristNormalized,addClamped:ad.clamped};
}
/** Text zum Zeitpunkt eines Zusatzes, z. B. '10 min vor Kochende' oder 'Gärung ab Tag 5'. */
const addWhenTxt=a=>a.when==='boil'?`${a.t} min vor Kochende`:(a.when==='bottle'?'beim Abfüllen':`Gärung/Reifung ab Tag ${a.t}`);
/** Laedt die Standard-Zusaetze eines Stils (STYLES.adds: [ID, g pro Liter, Zeitpunkt, Zeit]) fuer die aktuelle Ausschlagmenge. */
function loadAdds(key){
  const L=batchVol(), s=STYLES[key];
  state.adds=((s&&s.adds)||[]).filter(x=>ADJUNCTS[x[0]]).map(x=>({id:x[0],g:Math.round(x[1]*L*10)/10,when:x[2]||ADJUNCTS[x[0]].when,t:x[3]!=null?x[3]:ADJUNCTS[x[0]].t}));
}
/** Malze, die als Pilsner Malz zaehlen (viele DMS-Vorstufen). */
const PILS_MALTS=['pils','bohempils'];
/** Grenzen fuer eine eigene Kochzeit in Minuten. */
const BOIL_MIN=[15,240];
/**
 * Vorgeschlagene Kochzeit in Minuten: 90, wenn Pilsner Malz (PILS_MALTS) mindestens 50 % der Schuettung ausmacht
 * (DMS-Vorstufen muessen ausgetrieben werden), sonst 60.
 */
function autoBoilMinutes(){
  const pils=state.grist.filter(g=>PILS_MALTS.includes(g.id)).reduce((a,g)=>a+(+g.pct||0),0);
  return pils>=50?90:60;
}
/** Kochzeit in Minuten: eigene Angabe (state.boil) oder der Vorschlag (autoBoilMinutes). */
function boilMinutes(){
  const b=+state.boil;
  return state.boil!=null&&isFinite(b)&&b>0?Math.min(BOIL_MIN[1],Math.max(BOIL_MIN[0],b)):autoBoilMinutes();
}

