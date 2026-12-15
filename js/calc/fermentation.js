// ============================================================
// js/calc/fermentation.js
// Zweck:    Gaerung: Gaerplan (Tag fuer Tag), Lagerzeit, Hefedosierung, Alkohol, Karbonisierung.
// Benoetigt: data/yeast.js, data/lager.js, calc/mash.js, report/charts.js (dayNums)
// ============================================================
/**
 * Gaerplan ohne Lagerzeit. Liefert Zeilen [Tag, Grad C, Aufgabe].
 * Es gibt fuenf Profile (p):
 *  'lager'   kalte Hauptgaerung, Diacetylrast bei +5 Grad C, dann kuehlen
 *  'weizen'  warme Gaerung, Cold Crash, Flaschengaerung
 *  'neipa'   Dry Hop 1 bei ca. 50 % Vergaerung, Dry Hop 2 am Ende, Sauerstoff meiden
 *  'ale_dh'  Ale mit Dry Hop
 *  'ale'     einfache obergaerige Gaerung
 * Die Dry-Hop-Gaben (dhs) werden im Text der Aufgaben genannt.
 */
function fermPlanBase(p,y,dhs){
  const lo=y.t[0], mid=Math.round((y.t[0]+y.t[1])/2), hi=y.t[1];
  const dhTxt=dhs.length?dhs.map(h=>`${HOPS[h.id].n} ${h.g} g`).join(', '):'(keine Dry-Hop-Gabe im Hopfenmodul)';
  const dhDays=dhs.length?Math.max(...dhs.map(h=>h.t)):3;
  if(p==='lager') return [
    ['0',lo,'Würze auf Gärtemperatur kühlen, gut belüften, Hefe anstellen.'],
    ['1–7',lo,'Hauptgärung (Blasenbildung ab Tag 1–2). Temperatur halten.'],
    ['ca. 7–8',lo+5,'Bei ca. 2/3 Vergärung (Dichte messen!) auf 14–15 °C anheben, Diacetylrast, 2–3 Tage.'],
    ['ca. 10–11',lo+5,'Dichte an 2 Tagen gleich? Dann kühlen: 1 °C pro Tag bis 2 °C.'],
    ['ca. 15–35',2,'Lagerung bei 0–2 °C: Helles/Pils ca. 3–4 Wochen, Dunkel/Märzen 4–6 Wochen. Dann abfüllen.']];
  if(p==='weizen') return [
    ['0',mid-1,'Würze belüften, Hefe anstellen.'],
    ['1–3',mid-1,'Hauptgärung, kühler = mehr Nelke, wärmer = mehr Banane.'],
    ['4–7',hi,'Temperatur um 1–2 °C anheben, bis Dichte stabil.'],
    ['8–10',3,'Cold Crash 2 Tage (optional).'],
    ['10–14',20,'Abfüllen, Flaschengärung bei 20 °C ca. 1 Woche, dann kühl lagern.']];
  if(p==='neipa') return [
    ['0',mid,'Würze gut belüften, Hefe anstellen (Sauerstoff nur jetzt!).'],
    ['1–2',mid,'Hauptgärung läuft an.'],
    ['2–3',mid,`Dry Hop 1 bei ca. 50 % Vergärung: ca. 60 % der Menge. ${dhTxt}`],
    ['4–5',hi,'Temperatur auf '+hi+' °C anheben, Diacetylrast.'],
    ['6–7',hi,`Dry Hop 2 (restliche Menge), ${dhDays} Tage, mit CO₂-Spülung. Kein Sauerstoff!`],
    ['9–10',3,'Cold Crash auf 2–4 °C, ca. 2 Tage.'],
    ['11–12',3,'Geschlossen abfüllen oder ins Fass umdrücken (CO₂-gespült).']];
  if(p==='ale_dh') return [
    ['0',mid,'Würze belüften, Hefe anstellen.'],
    ['1–3',lo+1,'Hauptgärung.'],
    ['4–6',hi,'Temperatur anheben, Diacetylrast.'],
    ['5–7',hi,`Dry Hop, ${dhDays} Tage (nicht länger, sonst grasig): ${dhTxt}`],
    ['9–10',3,'Cold Crash auf 2–4 °C, 2 Tage.'],
    ['11–14',3,'Abfüllen mit Zucker (Menge siehe Karbonisierung).']];
  return [
    ['0',mid,'Würze belüften, Hefe anstellen.'],
    ['1–3',lo+1,'Hauptgärung.'],
    ['4–7',hi,'Temperatur anheben, bis Dichte stabil ist.'],
    ['8–10',hi,'Dichte an 2 Tagen gleich? Dann Cold Crash.'],
    ['10–12',3,'Cold Crash 2–4 °C, 2 Tage.'],
    ['12–14',3,'Abfüllen mit Zucker (Menge siehe Karbonisierung).']];
}
/** Lagerzeit [min, max] in Tagen: eigener Wert (state.lagerDays) oder Vorschlag aus LAGER. */
const lagerDaysRange=()=>{ const L=LAGER[state.style]; if(!L) return null; const c=+state.lagerDays; return c>0?[c,c]:L.d; };
/** Macht aus Tagen einen Text wie 'ca. 3-5 Wochen'. */
const weeksTxt=(a,b)=>{ const wa=Math.max(1,Math.round(a/7)), wb=Math.max(1,Math.round(b/7)); return wa===wb?`ca. ${wa} ${wa===1?'Woche':'Wochen'}`:`ca. ${wa}–${wb} Wochen`; };
/** Dauer (Tage) und Temperatur (Grad C) der warmen Flaschengaerung nach dem Abfuellen mit Zucker. */
const BOTTLE_COND_DAYS=14, BOTTLE_COND_T=20;
/**
 * Vollstaendiger Gaerplan mit Lagerung bzw. Reifung und Flaschengaerung. Rueckgabe {rows, ready}:
 *  - Lagerbiere ('lager'): Hauptgaerung -> kalte Lagerung VOR dem Abfuellen -> Abfuellen mit Zucker und
 *    warme Flaschengaerung (BOTTLE_COND_DAYS bei BOTTLE_COND_T) -> trinkfertig
 *  - Weizen ('weizen'): der Plan enthaelt die Flaschengaerung bereits, danach kuehle Reifung
 *  - andere Ales: Gaerung -> Abfuellen mit Zucker -> warme Flaschengaerung -> kuehle Reifung in Flasche/Fass
 *  ready = Tage ab Brautag bis zum Genuss {min, max} (mit der Lager-/Reifezeit [min, max]), null ohne LAGER-Eintrag.
 */
function fermSchedule(p,y,dhs){
  let rows=fermPlanBase(p,y,dhs); const L=LAGER[state.style]; if(!L) return {rows,ready:null};
  const [dmin,dmax]=lagerDaysRange(), dtxt=dmin===dmax?`${dmin} Tage`:`${dmin}–${dmax} Tage`;
  const D=BOTTLE_COND_DAYS, cond=(a,txt)=>[`ca. ${a}–${a+D}`,BOTTLE_COND_T,txt];
  if(p==='lager'){
    rows=rows.slice(0,-1);
    const s=dayNums(rows[rows.length-1][0])[1]+2;
    rows.push([`ca. ${s}–${s+dmax}`,L.t,`Lagerung bei ${L.t} °C: ${dtxt} (${weeksTxt(dmin,dmax)}). ${L.n}`]);
    rows.push(cond(s+dmax,`Abfüllen mit Zucker, Flaschengärung bei 18–20 °C ca. ${D/7} Wochen (im Fass: Zwangskarbonisierung 2–3 Tage), dann kühl stellen.`));
    return {rows,ready:{min:s+dmin+D,max:s+dmax+D}};
  }
  const e=dayNums(rows[rows.length-1][0])[1];
  if(p==='weizen'){
    rows.push([`ca. ${e}–${e+dmax}`,L.t,`Reifung (Flasche/Fass) bei ${L.t} °C: ${dtxt} (${weeksTxt(dmin,dmax)}). ${L.n}`]);
    return {rows,ready:{min:e+dmin,max:e+dmax}};
  }
  rows.push(cond(e,`Flaschengärung/Nachgärung bei 18–20 °C ca. ${D/7} Wochen (im Fass: Zwangskarbonisierung 2–3 Tage).`));
  rows.push([`ca. ${e+D}–${e+D+dmax}`,L.t,`Reifung (Flasche/Fass) bei ${L.t} °C: ${dtxt} (${weeksTxt(dmin,dmax)}). ${L.n}`]);
  return {rows,ready:{min:e+D+dmin,max:e+D+dmax}};
}
/** Gaerplan als Zeilen [Tag, Grad C, Aufgabe] (siehe fermSchedule). */
function fermPlan(p,y,dhs){ return fermSchedule(p,y,dhs).rows; }
/**
 * Profil des Gaerplans fuer Hefe y: das Profil des Stils (FSTYLE.p). Ohne Stilvorgabe richtet es sich nach der Hefe:
 * untergaerig -> 'lager', Weizenhefe -> 'weizen', sonst 'ale' (bzw. 'ale_dh' mit Dry-Hop-Gaben).
 */
function fermProfile(y){
  if(!isNoStyle(state.style)) return FSTYLE[state.style].p;
  if(y.ty==='lager') return 'lager';
  if(/Weizen/i.test(y.n)) return 'weizen';
  return state.hops.some(h=>h.type==='dh')?'ale_dh':'ale';
}
/** Zeitraum bis zum Genuss in Tagen ab Brautag {min, max}, inklusive Lagerung/Reifung und Flaschengaerung. */
function readyInfo(){
  const f=fermCalc();
  return fermSchedule(fermProfile(f.y),f.y,state.hops.filter(h=>h.type==='dh')).ready;
}
/**
 * Gaerwerte fuer das aktuelle Rezept.
 *  - Hefemenge: Lager 1,0 g/l, Ale 0,6 g/l, skaliert mit der Stammwuerze (Grundwert bei 12 Grad P), maximal 1,8 g/l
 *  - Zellbedarf (Mrd.): 1,5 (Lager) bzw. 0,75 (Ale) Mio. Zellen pro ml und Grad P; Fluessighefe: Packungen zu YEAST_PACK_CELLS Mrd.
 *  - Vergaerung mit Zusaetzen: Der Extraktanteil jedes Zusatzes vergaert mit seinem eigenen Grad (ADJUNCTS.f,
 *    Zucker 100 %, Laktose 0 %, Malzextrakt wie die Wuerze); der Rest mit dem Vergaerungsgrad der Hefe (attEff).
 *      attAll = (1 - Anteil Zusaetze) * att + Summe(Anteil_i * f_i)
 *  - Restextrakt: SG_Ende = 1 + (SG_Start - 1) * (1 - attAll)
 *  - Alkohol: (SG_Start - SG_Ende) * 131,25 (vereinfachte Formel)
 */
/** Anstellrate in Mrd. Zellen pro Liter und Grad Plato (lager 1,5, sonst 0,75). */
const pitchRate=y=>y.ty==='lager'?1.5:0.75;
/** Zellbedarf in Mrd.: Anstellrate * Liter * Grad Plato. */
const cellsNeeded=(rate,L,p)=>rate*L*p;
/** Alkohol in % vol. aus Stammwuerze- und Restextrakt-SG (vereinfachte Formel). */
const abvFromSg=(og,fg)=>(og-fg)*131.25;
/** Restextrakt-SG aus Stammwuerze-SG und Vergaerungsgrad (%). */
const fgFromAtt=(sg,attPct)=>1+(sg-1)*(1-attPct/100);
/** Stammwuerze-SG, die bei Vergaerungsgrad att (0..1) abv % vol. ergibt (Umkehrung von abvFromSg). */
const sgForAbv=(abv,att)=>1+abv/(131.25*att);
/** Inhalt eines Trockenhefe-Paeckchens in g und Anzahl Paeckchen fuer g Gramm. */
const DRY_SACHET_G=11.5;
const drySachets=g=>Math.ceil(g/DRY_SACHET_G-1e-9);
/** Anzahl Flaschen fuer L Liter bei Flaschengroesse sz (L). */
const bottleCount=(L,sz)=>Math.ceil(L/sz-1e-9);
function fermCalc(){
  const fs=FSTYLE[state.style], yk=fs.y[Math.min(state.yeast,fs.y.length-1)], y=YEASTS[yk];
  const og=+$('og').value, sg=plato2sg(og), L=+$('vol').value;
  const base=y.ty==='lager'?1.0:0.6;
  const gl=Math.min(1.8,Math.max(base*0.8,base*og/12));
  const cells=cellsNeeded(pitchRate(y),L,og);
  const att=attEff(y);
  const V=Math.max(0.1,kettleVol()||0), Etot=extractKg(V,og), ad=typeof addExtract==='function'?addExtract():{items:[]};
  let shareAll=0, shareF=0;
  ad.items.forEach(x=>{ if(!(x.ext>0)||!(Etot>0)) return; const s=x.ext/Etot; shareAll+=s; shareF+=s*(x.d.f==null?att/100:x.d.f); });
  if(shareAll>1){ shareF/=shareAll; shareAll=1; }
  const attAll=((1-shareAll)*att/100+shareF)*100;
  const fgSg=fgFromAtt(sg,attAll);
  const packs=Math.max(1,Math.ceil(cells/YEAST_PACK_CELLS-1e-9));
  return {fs,yk,y,att,attAll,addShare:shareAll,og,sg,L,gl,gTot:gl*L,cells,liq:!!y.liq,packs,fgSg,fgP:sg_to_plato(fgSg),abv:abvFromSg(sg,fgSg),
          tmpDefault:y.ty==='lager'?y.t[0]+1:Math.round((y.t[0]+y.t[1])/2)};
}
/** Hefemenge als Text: Trockenhefe in g und Paeckchen, Fluessighefe in Packungen und Zellen. */
function yeastAmountTxt(f){
  return f.liq?`${f.packs} Packung${f.packs===1?'':'en'} Flüssighefe (je ca. ${YEAST_PACK_CELLS} Mrd. Zellen, frisch) oder ein Starter – Bedarf ca. ${f.cells.toFixed(0)} Mrd. Zellen`
    :`${f.gTot.toFixed(0)} g Trockenhefe (${(f.gTot/DRY_SACHET_G).toFixed(1)} Päckchen à ${String(DRY_SACHET_G).replace('.',',')} g)`;
}
/** Kurzform der Hefemenge fuer Kacheln: '23 g' bzw. '2 Pkg.'. */
const yeastShort=f=>f.liq?`${f.packs} Pkg.`:`${f.gTot.toFixed(0)} g`;
/** Brautag als Date (12 Uhr, vermeidet Zeitzonen-Spruenge): state.brewDate oder heute. */
function brewDay(){
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(state.brewDate||'');
  const d=m?new Date(+m[1],+m[2]-1,+m[3],12):new Date();
  d.setHours(12,0,0,0); return d;
}
/** Datum n Tage nach dem Brautag. */
const dayDate=n=>{ const d=brewDay(); d.setDate(d.getDate()+n); return d; };
/** Datum kurz deutsch, z. B. 'Mi 14.01.'. */
const fmtDay=d=>d.toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit'});
/** Datumsbereich einer Gaerplan-Zeile ('ca. 7–8' -> 'Mi 14.01.–Do 15.01.'). */
function rowDateTxt(dayStr){ const [a,b]=dayNums(dayStr); return a===b?fmtDay(dayDate(a)):`${fmtDay(dayDate(a))}–${fmtDay(dayDate(b))}`; }
/**
 * Ueberdruck in bar fuer die Zwangskarbonisierung bei gegebener Temperatur (Grad C) und CO2-Volumen.
 * Polynom in Fahrenheit/psi, danach in bar umgerechnet.
 */
const barAt=(vols,T)=>{ const Tf=U.c2f(T); const psi=-16.6999-0.0101059*Tf+0.00116512*Tf*Tf+0.173354*Tf*vols+4.24267*vols-0.0684226*vols*vols; return U.psi2bar(Math.max(0,psi)); };
/** Im Bier geloeste Rest-Kohlensaeure in g/l nach der Gaerung bei T Grad C (Polynom in Fahrenheit, Vol. * 1,977). */
const residualCo2=T=>{ const tF=U.c2f(T); return U.co2vol2g(3.0378-0.050062*tF+0.00026555*tF*tF); };
/** Haushaltszucker in g/l fuer Ziel-CO2 co2g (g/l) bei Gaertemperatur T: (Ziel - Rest) / 0,514, nie negativ. */
const primingSugarGl=(co2g,T)=>Math.max(0,(co2g-residualCo2(T))/0.514);
/**
 * Hoechste Temperatur im Gaerplan vor dem Abfuellen (z. B. Diacetylrast bei Lagerbieren, Temperaturanstieg
 * am Ende der Ale-Gaerung). Die letzte Zeile von fermPlanBase ist das Abfuellen bzw. die Lagerung und zaehlt nicht.
 * Rueckgabe null, wenn kein Plan bestimmt werden kann.
 */
function planMaxTemp(){
  const fs=FSTYLE[state.style]; if(!fs) return null;
  const y=fermCalc().y;
  const rows=fermPlanBase(fermProfile(y),y,state.hops.filter(h=>h.type==='dh')).slice(0,-1).map(r=>+r[1]).filter(isFinite);
  return rows.length?Math.max(...rows):null;
}
/**
 * Temperatur fuer die Rest-Kohlensaeure: Massgeblich ist die hoechste Temperatur, die das Bier nach der Gaerung
 * hatte (danach entweicht CO2, beim Abkuehlen loest sich nicht mehr nach). Das ist die hoechste Temperatur im
 * Gaerplan (planMaxTemp), mindestens aber die eingegebene Gaertemperatur. Ohne Angaben 18 Grad C.
 */
const carbTemp=()=>{
  const f=(state.fTemp==null||!isFinite(+state.fTemp))?null:+state.fTemp, p=planMaxTemp();
  if(p==null) return f==null?18:f;
  return f==null?p:Math.max(f,p);
};
/**
 * Karbonisierung fuer die Flaschengaerung:
 *  - Restkohlensaeure bei der hoechsten Temperatur nach der Gaerung (carbTemp) abziehen
 *  - Zucker (g/l) = (Ziel-CO2 - Rest-CO2) / 0,514   (0,514 g CO2 pro g Haushaltszucker)
 *  - Menge fuer die Flaschen = g/l * (Ausschlag - Verlust im Gaerbehaelter des Geraets); dazu Fassdruck bei 3 Grad C
 *  - Flaschengroesse (bottleSz, L) aus der Einkaufsliste (Feld 'shBottle', Standard 0,5 L), Zucker pro Flasche, Flaschenzahl
 */
function bottleSize(){ const e=$('shBottle'), v=e?+e.value:0; return v>0&&isFinite(v)?v:0.5; }
function carbInfo(){
  const f=fermCalc(), co2g=+state.fCo2||0, vols=U.co2g2vol(co2g), T=carbTemp();
  const resid=residualCo2(T), sugarGl=primingSugarGl(co2g,T), bottleL=Math.max(0,Math.round((f.L-state.device.fermLoss)*10)/10);
  const bottleSz=bottleSize();
  return {co2g,vols,T,resid,sugarGl,bottleL,sugarTot:sugarGl*bottleL,bar:barAt(vols,3),
    bottleSz,sugarBottle:sugarGl*bottleSz,bottles:bottleCount(bottleL,bottleSz)};
}
