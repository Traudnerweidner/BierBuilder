// ============================================================
// js/calc/clone.js
// Zweck:    "Bier nachbrauen": aus Zielwerten (Stil, Alkohol, Farbe, Bittere) einen Rezeptvorschlag ableiten.
// Benoetigt: data/styles.js, data/malts.js, calc/recipe.js, calc/hops.js, calc/mash.js, calc/fermentation.js,
//            ui/style.js (setStyle, loadGrist), ui/grist.js (stRange)
// Hinweis:  Das ist KEIN Originalrezept, sondern ein Vorschlag anhand der Zielwerte.
// ============================================================

/** Obergrenze des Anteils (in %), bis zu dem ein Malz zur Farbanpassung erhoeht werden darf. */
const CLONE_CAP={carahell:15,muench:60,caramuench:15,melano:15,choc:10,carafa:5,roest:10,rauch:100,weizdunkel:70};

/**
 * Farbmalze, die bei Bedarf ergaenzt werden duerfen (wenn die stiltypischen Malze nicht reichen):
 * fuer helle bis bernsteinfarbene Ziele (bis CLONE_DARK_EBC) Carahell 25, Melanoidin 70, Caramuench 120 EBC,
 * fuer dunkle Ziele Schokolade 900 und Carafa 1150 EBC.
 */
const CLONE_LADDER_LIGHT=['carahell','melano','caramuench'];
const CLONE_LADDER_DARK=['choc','carafa'];
/** Zielfarbe in EBC, ab der dunkle Farbmalze ergaenzt werden. */
const CLONE_DARK_EBC=40;

/** Ab dieser Malzfarbe (EBC) gilt ein Malz als Farbmalz, dessen Anteil zur Farbanpassung veraendert wird. */
const CLONE_COLOR_EBC=20;

/** Maximaler Anteil eines Malzes bei der Farbanpassung (kleinerer Wert aus Malzdatenbank und CLONE_CAP). */
const cloneCap=id=>Math.min(MALTS[id].max,CLONE_CAP[id]||15);

/**
 * Laedt eine Schuettung des Stils s als state.grist: [[Malz-ID, %], ...]; min/max fuer den Stil-Check
 * kommen aus den Stildaten.
 */
function cloneLoadGrist(s,list){
  loadGrist(list.map(x=>{ const d=s.grist.find(g=>g[0]===x[0])||[]; return [x[0],x[1],d[2],d[3]]; }));
}

/**
 * Bereich [lo, hi] in %, in dem ein Farbmalz der aktuellen Schuettung verstellt werden darf:
 * nie unter den Mindestanteil des Stils (stiltypische Malze bleiben erhalten), nie ueber den typischen
 * Hoechstanteil des Stils bzw. cloneCap.
 */
function cloneBounds(id,s){
  const rg=typeof stRange==='function'?stRange(id,s):null, d=s.grist.find(g=>g[0]===id);
  const lo=d&&d[2]!=null?d[2]:0;
  const hi=Math.min(cloneCap(id),rg?rg[1]:cloneCap(id));
  return [lo,Math.max(lo,hi)];
}

/**
 * Stellt den Anteil von Malz g zwischen lo und hi per Intervallhalbierung so ein, dass die berechnete
 * Farbe (calc().ebc) die Zielfarbe trifft. Die Farbe steigt mit dem Anteil, weil das Farbmalz dunkler ist
 * als das Basismalz, das den Rest auffuellt. min/max des Malzes (Stil-Check) bleiben unveraendert.
 */
function fitColor(g,lo,hi,target){
  let a=lo, b=hi;
  for(let i=0;i<30;i++){ const mid=(a+b)/2; g.pct=mid; if(calc().ebc<target) a=mid; else b=mid; }
  g.pct=Math.round(((a+b)/2)*10)/10;
}

/** Farbmalze der aktuellen Schuettung (ohne Basismalz), von hell nach dunkel. */
const cloneColorMalts=()=>state.grist.filter((g,i)=>i>0&&MALTS[g.id].ebc>=CLONE_COLOR_EBC).sort((a,b)=>MALTS[a.id].ebc-MALTS[b.id].ebc);

/**
 * Waehlt als Ausgangspunkt die Schuettung des Stils (Standard oder Vorlage), deren Farbspanne die Zielfarbe
 * abdeckt: hellste Variante (Farbmalze am Mindestanteil) bis dunkelste (am Hoechstanteil). Passen mehrere,
 * gewinnt die Standardschuettung, sonst die mit dem kleinsten Abstand zum Ziel.
 */
function clonePickBase(s,target,tol){
  const cands=[{n:null,grist:s.grist.map(g=>[g[0],g[1]])},...s.recipes.map(r=>({n:r.n,grist:r.grist}))];
  let best=null;
  cands.forEach((c,i)=>{
    cloneLoadGrist(s,c.grist);
    const cm=cloneColorMalts();
    cm.forEach(g=>{ g.pct=cloneBounds(g.id,s)[0]; }); const lo=calc().ebc;
    cm.forEach(g=>{ g.pct=cloneBounds(g.id,s)[1]; }); const hi=calc().ebc;
    const miss=Math.max(0,lo-(target+tol))+Math.max(0,(target-tol)-hi);
    const score=miss+i*1e-6;
    if(!best||score<best.score) best={score,c};
  });
  return best.c;
}

/**
 * Erzeugt aus den Zielwerten einen Rezeptvorschlag und uebernimmt ihn in die App.
 * b = {name, style, abv, ebc, ibu}
 * Ablauf:
 *  1. Stil laden (Standardschuettung, Hopfenplan, Wasser, Hefe)
 *  2. Stammwuerze aus dem Alkohol: (SG - 1) = Alkohol / (131,25 * Vergaerungsgrad)
 *  3. Farbe:
 *     a) Ausgangsschuettung waehlen (Standard oder passende Vorlage des Stils, clonePickBase)
 *     b) alle Farbmalze auf ihren Mindestanteil setzen. Ist das Bier dann schon zu dunkel, bleibt es dabei
 *        (stilpraegende Malze werden nie entfernt) und es gibt einen Hinweis.
 *     c) sonst die Farbmalze des Stils von hell nach dunkel bis zu ihrem Hoechstanteil erhoehen, bis die
 *        Zielfarbe erreicht ist; reicht das nicht, Farbmalze aus CLONE_LADDER ergaenzen.
 *     d) nicht benutzte Malze (0 %) entfernen.
 *  4. Bittere: Ziel-IBU setzen, die Bittergabe wird darauf berechnet
 * Rueckgabe: erreichte Werte, die eingestellten Malze (adj), Ausgangsvorlage (base) und Hinweise (notes)
 */
function buildClone(b){
  const notes=[];
  state.free=false; applyMode();
  $('style').value=b.style; setStyle(b.style);
  const s=STYLES[b.style];

  const att=fermCalc().att/100;
  const og=Math.min(22,Math.max(7,sg_to_plato(sgForAbv(b.abv,att))));
  $('og').value=og.toFixed(1);
  if(og<s.og[0]-0.3||og>s.og[1]+0.3) notes.push(`Die berechnete Stammwürze (${og.toFixed(1)} °P) liegt außerhalb des üblichen Bereichs für ${s.n} (${s.og[0]}–${s.og[1]} °P).`);

  const tol=Math.max(2,b.ebc*0.08), adj=[], hit=()=>calc().ebc>=b.ebc-0.3, close=()=>calc().ebc>=b.ebc-tol;
  const base=clonePickBase(s,b.ebc,tol);
  cloneLoadGrist(s,base.grist);
  if(base.n) notes.push(`Ausgangspunkt ist die Vorlage „${base.n}“, weil sie zur Zielfarbe passt.`);
  const order=cloneColorMalts().sort((x,y)=>y.pct*MALTS[y.id].ebc-x.pct*MALTS[x.id].ebc);
  order.forEach(g=>{ g.pct=cloneBounds(g.id,s)[0]; });
  const lightest=calc().ebc;
  if(lightest>b.ebc+tol){
    notes.push(`Die Zielfarbe ${b.ebc} EBC ist heller, als es mit den typischen Malzen von ${s.n} möglich ist (mindestens ca. ${lightest.toFixed(0)} EBC). Die stiltypischen Malze wurden beibehalten.`);
  } else if(!hit()){
    for(const g of order){
      const [lo,hi]=cloneBounds(g.id,s); fitColor(g,lo,hi,b.ebc); adj.push(g);
      if(hit()) break;
    }
    if(!close()){
      const baseEbc=MALTS[state.grist[0].id].ebc, darkest=Math.max(baseEbc,...cloneColorMalts().map(g=>MALTS[g.id].ebc));
      const dark=b.ebc>CLONE_DARK_EBC;
      const cands=[...CLONE_LADDER_LIGHT,...CLONE_LADDER_DARK].filter(id=>MALTS[id].ebc>baseEbc&&!state.grist.some(x=>x.id===id))
        .sort((x,y)=>dark?MALTS[y].ebc-MALTS[x].ebc:MALTS[x].ebc-MALTS[y].ebc);
      const stronger=cands.filter(id=>MALTS[id].ebc>darkest);
      for(const id of (stronger.length?stronger:cands).slice(0,2)){
        const g={id,pct:0}; state.grist.push(g);
        fitColor(g,0,cloneCap(id),b.ebc); adj.push(g);
        if(hit()) break;
      }
    }
  }
  state.grist=state.grist.filter((g,i)=>i===0||g.pct>=0.05);
  const reached=calc().ebc;
  if(lightest<=b.ebc+tol&&Math.abs(reached-b.ebc)>tol) notes.push(`Die Zielfarbe ${b.ebc} EBC wird nicht ganz erreicht (Vorschlag ${reached.toFixed(0)} EBC). Ein passendes Farbmalz von Hand ergänzen.`);

  state.ibuTarget=b.ibu>0?b.ibu:null;
  autoBitter();
  waterAuto();
  render();

  const res={og,abv:fermCalc().abv,ebc:calc().ebc,ibu:totalIbu(),base:base.n,
    adj:adj.filter(g=>state.grist.includes(g)).map(x=>({id:x.id,pct:x.pct})),notes};
  if(Math.abs(res.ibu-b.ibu)>3) notes.push(`Die Ziel-Bittere ${b.ibu} IBU wird mit der Bittergabe allein nicht erreicht (aktuell ${res.ibu.toFixed(0)} IBU). Hopfenmengen im Tab Rezept anpassen.`);
  return res;
}
