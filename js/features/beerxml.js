// ============================================================
// js/features/beerxml.js
// Zweck:    Import und Export im Austauschformat BeerXML 1.0 (BeerSmith, Brewfather, Little Bock, Kleiner Brauhelfer ...).
//           Import: XML lesen -> Zutaten den Datenbanken der App zuordnen -> Snapshot fuer applySnapshot().
//           Unbekannte Malze/Hopfen/Hefen werden durch die aehnlichste Zutat ersetzt; jede Ersetzung erscheint
//           als Hinweis. Export: aktuelles Rezept als BeerXML-Datei.
// Einheiten in BeerXML: kg, Liter, Minuten, Grad C, Farbe in Grad Lovibond (Malze) bzw. SRM, Dichte als SG.
// Benoetigt: data/*, calc/*, features/storage.js (snapshot, applySnapshot, exportFileName)
// ============================================================

/** Hoechstgroesse einer Importdatei (Zeichen) und Hoechstzahl der Eintraege pro Liste. */
const BX_MAX_CHARS=2e6, BX_MAX_ITEMS=100;

// ---------- kleiner XML-Parser (BeerXML braucht nur Elemente und Text, keine Attribute) ----------
const bxDecode=s=>s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(m,e)=>{
  const k=e.toLowerCase();
  if(k[0]==='#'){ const n=k[1]==='x'?parseInt(k.slice(2),16):parseInt(k.slice(1),10); return n>0&&n<0x110000?String.fromCodePoint(n):''; }
  return {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[k];
});
/**
 * Liest XML-Text in einen Baum {tag, kids:[...], text}. Tag-Namen werden gross geschrieben.
 * Kommentare, Verarbeitungsanweisungen und DOCTYPE werden uebersprungen, CDATA als Text uebernommen.
 * Wirft bei falsch verschachtelten Tags.
 */
function parseXml(src){
  const root={tag:'#root',kids:[],text:''}, stack=[root];
  const re=/<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<(\/?)([A-Za-z_][\w.:-]*)[^>]*?(\/?)>|([^<]+)/g;
  let m;
  while((m=re.exec(src))){
    const top=stack[stack.length-1];
    if(m[1]!=null) top.text+=m[1];
    else if(m[5]!=null) top.text+=bxDecode(m[5]);
    else if(m[3]){
      const tag=m[3].toUpperCase();
      if(m[2]){ if(top.tag!==tag) throw new Error(`Tag </${m[3]}> passt nicht`); stack.pop(); }
      else { const n={tag,kids:[],text:''}; top.kids.push(n); if(!m[4]) stack.push(n); }
    }
  }
  if(stack.length!==1) throw new Error('XML unvollständig');
  return root;
}
const bxKid=(n,tag)=>n&&n.kids.find(k=>k.tag===tag);
const bxKids=(n,tag)=>n?n.kids.filter(k=>k.tag===tag):[];
const bxTxt=(n,tag)=>{ const k=bxKid(n,tag); return k?k.text.trim():''; };
const bxNum=(n,tag)=>{ const t=bxTxt(n,tag).replace(',','.'); if(t==='') return undefined; const v=parseFloat(t); return isFinite(v)?v:undefined; };
const bxBool=(n,tag)=>/^true$/i.test(bxTxt(n,tag));
/** App-eigene, in standardkonforme FERMENTABLE-NOTIZEN eingebettete Zeitangabe fuer verlustfreie Rundreisen. */
const BX_TIMING_RE=/Brau-Tool-Zugabe:\s*when=(boil|ferm|bottle);\s*t=(\d+(?:[.,]\d+)?)/i;
function bxTimingNote(a){
  const when=ADD_WHEN[a.when]?a.when:'boil', raw=+a.t, t=Number.isFinite(raw)?Math.max(0,raw):0;
  return `Brau-Tool-Zugabe: when=${when}; t=${t}`;
}
function bxTimingFromFermentable(f,late,id){
  const m=bxTxt(f,'NOTES').match(BX_TIMING_RE);
  if(m){ const t=Number(m[2].replace(',','.')); if(Number.isFinite(t)) return {when:m[1].toLowerCase(),t:Math.min(600,Math.max(0,t))}; }
  // Aeltere und fremde Dateien haben keine Zeitnotiz: bisheriges, dokumentiertes Fallbackverhalten beibehalten.
  return {when:late?'ferm':'boil',t:late?ADJUNCTS[id].t:(ADJUNCTS[id].when==='boil'?ADJUNCTS[id].t:10)};
}

// ---------- Namen vergleichen ----------
/** Kleinbuchstaben, Umlaute ausgeschrieben, Sonderzeichen als Leerzeichen: 'Caramünch® II' -> 'caramuench ii'. */
const bxNorm=s=>String(s||'').toLowerCase().replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/ß/g,'ss')
  .normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const bxCompact=s=>bxNorm(s).replace(/ /g,'');
/** Farbe: Grad Lovibond <-> EBC. */
const lov2ebc=l=>Math.max(0,U.srm2ebc(U.lov2srm(l)));
const ebc2lov=e=>Math.max(0,U.srm2lov(U.ebc2srm(e)));
/** Aehnlichste Zutat nach Farbe (logarithmischer Abstand, damit 5 vs. 10 EBC so weit ist wie 500 vs. 1000). */
const bxNearestEbc=(db,ids,ebc)=>ids.filter(k=>db[k]).reduce((b,k)=>Math.abs(Math.log((db[k].ebc+1)/(ebc+1)))<Math.abs(Math.log((db[b].ebc+1)/(ebc+1)))?k:b);

// ---------- Zuordnungstabellen ----------
const BX_CARA=['carahell','carared','caraamber','caramuench1','caramuench','caramuench3','caraaroma'];
const BX_BASE=['pils','pale','wiener','muenchhell','muench'];
const BX_DARK=['choc','carafa1','carafa2','carafa3normal','roest','farbmalz','brown'];
/** Malze: [Muster im normierten Namen, ID oder Funktion (Name, EBC) -> ID]. Reihenfolge ist wichtig (Spezielles zuerst). */
const BX_MALT_RULES=[
  [/acid|sauer/,'sauer'],
  [/rauch|smoked|beech|buche/,'rauch'],
  [/carafa/,(n)=>{ const sp=/special|spezial|dehusked|entspelzt/.test(n), k=/\biii\b|\b3\b/.test(n)?3:(/\bii\b|\b2\b/.test(n)?2:1);
    return sp?['carafa1spec','carafa','carafa3'][k-1]:['carafa1','carafa2','carafa3normal'][k-1]; }],
  [/cara ?pils|carafoam|dextrin/,'carapils'],
  [/melano/,'melano'],
  [/roast(ed)? barley|roestgerste/,'roest'],
  [/choc|schoko/,'choc'],
  [/black (malt|patent|barley)|farbmalz/,'farbmalz'],
  [/biscuit|victory/,'biscuit'],
  [/\bamber\b/,'amber'],
  [/\bbrown\b/,'brown'],
  [/cara|crystal|caramel|karamell|special b/,(n,e)=>bxNearestEbc(MALTS,BX_CARA,e)],
  [/\boat|hafer/,'hafer'],
  [/flaked barley|barley flakes|gerstenflocken/,'gerstfl'],
  [/\bcorn\b|maize|\bmais/,'maisfl'],
  [/\brye\b|roggen/,'roggen'],
  [/spelt|dinkel/,'dinkel'],
  [/wheat|weizen/,(n,e)=>/flake|flocke|torrified|\braw\b|rohfrucht|unmalted/.test(n)?'weizfl':(e>12?'weizdunkel':'weizen')],
  [/maris otter|golden promise|\boptic\b|halcyon|\bpearl\b/,'maris'],
  [/floor|tennen|bohem|boehm/,(n,e)=>e>10?'bohemdunkel':'bohempils'],
  [/vienna|wiener/,'wiener'],
  [/munich|muench|munchner/,(n,e)=>(/dark|dunkel|\bii\b|type 2|typ 2/.test(n)||e>17)?'muench':'muenchhell'],
  [/pils|pilsen|lager malt/,'pils'],
  [/\bpale\b|\b[26] row\b|two row|six row|ale malt|base malt|basismalz/,'pale'],
];
/** Zucker, Extrakt, Frucht (Fermentables, die keine Malze sind) -> ADJUNCTS. */
const BX_ADJ_RULES=[
  [/lactose|laktose|milk sugar|milchzucker/,'laktose'],
  [/maltodextrin/,'maltodextrin'],
  [/dextrose|corn sugar|glucose|traubenzucker/,'dextrose'],
  [/honey|honig/,'honig'],
  [/maple|ahorn/,'ahorn'],
  [/candi|candy|kandis/,(n,e)=>e>20?'candidunkel':'candihell'],
  [/dry malt extract|\bdme\b|spray ?malt|trockenmalzextrakt|dry extract/,'dmehell'],
  [/liquid malt extract|\blme\b|malt extract|malzextrakt|extract/,'lmehell'],
  [/raspberr|himbeer/,'himbeere'],
  [/cherr|kirsch/,'kirsche'],
  [/peach|pfirsich/,'pfirsich'],
  [/mango/,'mango'],
  [/passion|maracuja/,'maracuja'],
  [/sugar|sucrose|zucker|\bcane\b/,'zucker'],
];
/** Sonstiges (Miscs) -> ADJUNCTS. */
const BX_MISC_RULES=[
  [/whirlfloc|irish moss|protafloc|carrageen/,'whirlfloc'],
  [/nutrient|naehrsalz|servomyces/,'naehrsalz'],
  [/coriander|koriander/,'koriander'],
  [/bitter orange|curacao|bitterorange/,'orangebitter'],
  [/orange/,'orangesuess'],
  [/ginger|ingwer/,'ingwer'],
  [/cinnamon|zimt/,'zimt'],
  [/vanill/,'vanille'],
  [/cacao|cocoa|kakao/,'kakao'],
  [/coffee|kaffee/,'kaffee'],
  [/\boak\b|eiche/,'eiche'],
  [/\bsalt\b|\bsalz\b|sea salt/,'salz'],
  ...BX_ADJ_RULES,
];
/** Brausalze (Water Agent) -> SALTS (g im gesamten Brauwasser). */
const BX_SALT_RULES=[
  [/gypsum|gips|calcium sulfate|caso4/,'gyps'],
  [/calcium chloride|calciumchlorid|cacl/,'cacl2'],
  [/epsom|magnesium sulfate|bittersalz|mgso4/,'epsom'],
  [/magnesium chloride|magnesiumchlorid|mgcl/,'mgcl2'],
  [/baking soda|sodium bicarbonate|natron|nahco3/,'nahco3'],
  [/chalk|calcium carbonate|caco3|\bkalk\b/,'caco3'],
  [/slaked lime|pickling lime|calcium hydroxide|kalkhydrat/,'caoh2'],
  [/table salt|sodium chloride|kochsalz|nacl|\bsalt\b/,'nacl'],
];
/** Hopfen: Namen, die mehrere Sorten bezeichnen koennen, werden erst geprueft, wenn nichts Genaueres passt. */
const BX_HOP_ALIASES={
  hmf:['hallertau mittelfrueh','hallertauer mittelfrueh','mittelfrueh'], tettn:['tettnang','tettnanger'], saaz:['saaz','zatec','zatecky'],
  spalter:['spalt select','spalter select'], hersb:['hersbrucker'], ekg:['east kent golding','ekg'], styrian:['styrian','savinjski','celeia'],
  htrad:['hallertau tradition','hallertauer tradition','tradition'], taurus:['taurus'], merkur:['merkur'], nbrewer:['northern brewer'],
  hblanc:['hallertau blanc','blanc'], mandarina:['mandarina'], huellmelon:['huell melon'], nelson:['nelson sauvin','nelson'],
  vicsecret:['vic secret'], idaho7:['idaho 7'], eldorado:['el dorado'], bramling:['bramling'], firstgold:['first gold'], sladek:['sladek'],
};
const BX_HOP_GENERIC={hmf:['hallertauer','hallertau'], spalter:['spalter','spalt'], ekg:['golding','goldings','kent']};
/** Hefen: Suchbegriffe (ohne Leerzeichen verglichen). Reine Ziffern gelten nur bei Wyeast bzw. als Produktnummer. */
const BX_YEAST_ALIASES={
  w3470:['w3470','3470'], s23:['s23'], s189:['s189'], diamond:['diamond'], novalager:['novalager'], us05:['us05'], s04:['s04'],
  nottingham:['nottingham'], wb06:['wb06'], verd:['verdant'], ne:['newengland'], k97:['k97'], be134:['be134'], belle:['bellesaison'],
  be256:['be256'], t58:['t58'], abbaye:['abbaye'], wit:['lalbrewwit'], voss:['voss','kveik'], philly:['phillysour','philly'],
  wlp001:['wlp001','californiaale'], wy1084:['1084','irishale'], wy1968:['1968','londonesb'], wy1318:['1318','londonaleiii'],
  wlp029:['wlp029'], wy2565:['2565'], wy3068:['3068','weihenstephan'], wy3944:['3944','belgianwitbier'], wy3711:['3711','frenchsaison'],
  wy3787:['3787','trappisthighgravity'], wlp650:['wlp650','brettanomycesbruxellensis'], wy2000:['2000','budvar'], wy2124:['2124','bohemianlager'],
  wlp800:['wlp800','pilsnerlager'],
};
/** Bierstil aus dem Stilnamen der Datei (BJCP-Namen englisch oder deutsch). */
const BX_STYLE_RULES=[
  [/berliner/,'berliner'], [/gose/,'gose'],
  [/new england pale|\bnepa\b/,'nepa'], [/new england|neipa|hazy|juicy/,'neipa'],
  [/dunkle?s? ?weiss|dunkelweizen|dunkles weizen/,'weizendunkel'], [/weiss|weizen|wheat/,'weizen'],
  [/doppelbock|eisbock/,'doppelbock'], [/bock/,'bock'],
  [/\bipa\b|india pale/,'ipa'], [/pale ale|\bapa\b/,'pale'],
  [/schwarz/,'schwarz'], [/dunkel/,'dunkel'], [/maerzen|marzen|festbier|oktoberfest/,'maerzen'],
  [/rauch|smoked/,'rauch'], [/keller|zwickel/,'kellerbier'], [/landbier/,'landbier'], [/export|dortmunder/,'export'],
  [/helles/,'helles'], [/pils/,'pils'], [/vienna|wiener/,'wiener'], [/koelsch|kolsch/,'kolsch'], [/\balt(bier)?\b/,'alt'],
  [/porter/,'porter'], [/stout/,'stout'], [/rotbier|red lager/,'rotbier'], [/irish|red ale/,'irish'], [/brown/,'brown'],
  [/saison|farmhouse/,'saison'], [/\bwit(bier)?\b|white ale|blanche/,'witbier'], [/tripel|trippel/,'tripel'],
  [/barley ?wine/,'barleywine'],
];
const bxRule=(rules,name,ebc)=>{ const n=bxNorm(name); for(const [re,v] of rules) if(re.test(n)) return typeof v==='function'?v(n,ebc):v; return null; };
const bxWord=(hay,needle)=>new RegExp(`(^| )${needle.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}( |$)`).test(hay);
/** Hopfen-ID zum Namen: exakter Name, dann genaue Beinamen, dann Sortenname als Wort, dann allgemeine Namen; sonst null. */
function bxHopId(name){
  const n=bxNorm(name); if(!n) return null;
  const ids=Object.keys(HOPS);
  const exact=ids.find(k=>bxNorm(HOPS[k].n)===n||k===n.replace(/ /g,'')); if(exact) return exact;
  const tier=(list)=>{ let best=null, len=0; list.forEach(([k,a])=>{ if(a.length>len&&bxWord(n,a)){ best=k; len=a.length; } }); return best; };
  const specific=[]; Object.entries(BX_HOP_ALIASES).forEach(([k,as])=>as.forEach(a=>specific.push([k,a])));
  ids.forEach(k=>{ const hn=bxNorm(HOPS[k].n.replace(/\(.*\)/,'')); specific.push([k,hn]); const w=hn.split(' ').filter(x=>x.length>3&&!/^(hallertauer|hallertau|golding|goldings|select|special|cross|brewer)$/.test(x)); if(w.length) specific.push([k,w[w.length-1]]); });
  const t1=tier(specific); if(t1) return t1;
  const generic=[]; Object.entries(BX_HOP_GENERIC).forEach(([k,as])=>as.forEach(a=>generic.push([k,a])));
  return tier(generic);
}
/** Hefe-ID aus Name, Labor und Produktnummer; sonst null. */
function bxYeastId(name,lab,pid){
  const all=bxCompact(`${name} ${lab} ${pid}`), p=bxCompact(pid), wyeast=/wyeast/.test(all);
  let best=null, len=0;
  Object.entries(BX_YEAST_ALIASES).forEach(([k,as])=>as.forEach(a=>{
    const digits=/^\d+$/.test(a);
    const hit=digits?(p===a||(wyeast&&all.includes(a))):all.includes(a);
    if(hit&&a.length>len){ best=k; len=a.length; }
  }));
  return best;
}

/**
 * Wandelt BeerXML-Text in einen Snapshot fuer applySnapshot() um.
 * Rueckgabe {snap, notes:[Text], recipes: Anzahl Rezepte in der Datei, waterSet: true = Brausalze aus der Datei}.
 * Wirft, wenn die Datei kein BeerXML-Rezept enthaelt.
 */
function beerXmlToSnapshot(text){
  if(typeof text!=='string'||!text.trim()) throw new Error('leere Datei');
  if(text.length>BX_MAX_CHARS) throw new Error('Datei zu groß');
  const doc=parseXml(text);
  const list=bxKid(doc,'RECIPES'), recs=list?bxKids(list,'RECIPE'):bxKids(doc,'RECIPE');
  if(!recs.length) throw new Error('kein BeerXML-Rezept gefunden');
  const R=recs[0], notes=[];
  if(recs.length>1) notes.push(`Die Datei enthält ${recs.length} Rezepte – importiert wurde das erste („${bxTxt(R,'NAME')||'ohne Namen'}“).`);
  const name=bxTxt(R,'NAME');
  const type=bxTxt(R,'TYPE');
  if(/extract/i.test(type)) notes.push(`Rezepttyp „${type}“: Malzextrakt wird als Zusatz übernommen, die Schüttung ggf. nur teilweise.`);

  const grist=[], adds=[], salts={}; let lac=0;
  const addAdj=(id,g,when,t)=>{ const a=adds.find(x=>x.id===id&&x.when===when&&x.t===t); if(a) a.g+=g; else adds.push({id,g,when,t}); };
  bxKids(bxKid(R,'FERMENTABLES'),'FERMENTABLE').slice(0,BX_MAX_ITEMS).forEach(f=>{
    const fn=bxTxt(f,'NAME'), ft=bxTxt(f,'TYPE').toLowerCase(), kg=Math.max(0,bxNum(f,'AMOUNT')||0), col=bxNum(f,'COLOR'), ebc=col!=null?lov2ebc(col):5;
    if(!(kg>0)) return;
    const late=bxBool(f,'ADD_AFTER_BOIL');
    const asAdj=ft==='sugar'||ft==='extract'||ft==='dry extract'||(ft==='adjunct'&&bxRule(BX_ADJ_RULES,fn,ebc));
    if(asAdj){
      const id=bxRule(BX_ADJ_RULES,fn,ebc)||(ft==='dry extract'?'dmehell':(ft==='extract'?'lmehell':'zucker'));
      if(!bxRule(BX_ADJ_RULES,fn,ebc)) notes.push(`„${fn}“ unbekannt – als ${ADJUNCTS[id].n} übernommen.`);
      const timing=bxTimingFromFermentable(f,late,id);
      addAdj(id,Math.round(kg*10000)/10,timing.when,timing.t);
      return;
    }
    let id=bxRule(BX_MALT_RULES,fn,ebc);
    if(!id){
      id=ebc<=30?bxNearestEbc(MALTS,BX_BASE,ebc):(ebc<=500?bxNearestEbc(MALTS,BX_CARA,ebc):bxNearestEbc(MALTS,BX_DARK,ebc));
      notes.push(`Malz „${fn}“ (${Math.round(ebc)} EBC) unbekannt – ersetzt durch ${MALTS[id].n} (${MALTS[id].ebc} EBC).`);
    }
    const g=grist.find(x=>x.id===id); if(g) g.kg+=kg; else grist.push({id,kg,pct:0});
  });
  if(grist.length){
    const BASE_IDS=[...BX_BASE,'maris','bohempils','bohemdunkel','weizen','rauch'];
    const pick=ids=>grist.reduce((b,g,i)=>ids(g)&&(b<0||g.kg>grist[b].kg)?i:b,-1);
    let base=pick(g=>BASE_IDS.includes(g.id)); if(base<0) base=pick(()=>true);
    if(base>0) grist.unshift(grist.splice(base,1)[0]);
    const tot=grist.reduce((a,g)=>a+g.kg,0);
    grist.forEach(g=>{ g.kg=Math.round(g.kg*1000)/1000; g.pct=Math.round(g.kg/tot*1000)/10; });
  }

  const boil=bxNum(R,'BOIL_TIME');
  const hops=[];
  bxKids(bxKid(R,'HOPS'),'HOP').slice(0,BX_MAX_ITEMS).forEach(h=>{
    const hn=bxTxt(h,'NAME'), kg=Math.max(0,bxNum(h,'AMOUNT')||0), use=bxNorm(bxTxt(h,'USE')), time=Math.max(0,bxNum(h,'TIME')||0);
    let a=bxNum(h,'ALPHA');
    let id=bxHopId(hn);
    if(!id){
      const ref=a>0?a:5;
      id=Object.keys(HOPS).reduce((b,k)=>Math.abs(HOPS[k].a-ref)<Math.abs(HOPS[b].a-ref)?k:b);
      notes.push(`Hopfen „${hn}“ unbekannt – ersetzt durch ${HOPS[id].n} (Alphasäure aus der Datei übernommen).`);
    }
    if(!(a>0)) a=HOPS[id].a;
    let type='boil', t=Math.round(time);
    if(use==='dry hop'){ type='dh'; t=Math.max(1,Math.round(time/1440)); }
    else if(use==='first wort'){ type='fwh'; t=boil||60; }
    else if(use==='aroma'){ type='wp'; }
    else if(use==='mash'){ type='boil'; t=boil||60; notes.push(`Maischehopfung (${HOPS[id].n}) wird als Gabe zum Kochbeginn gerechnet.`); }
    const formText=bxTxt(h,'FORM');
    const form=/cryo|lupulin/i.test(formText)?'cryo':(/plug|leaf|whole/i.test(formText)?'leaf':'pellet');
    hops.push({id,a:Math.round(a*10)/10,type,t,g:Math.round(kg*10000)/10,form});
  });

  bxKids(bxKid(R,'MISCS'),'MISC').slice(0,BX_MAX_ITEMS).forEach(x=>{
    const mn=bxTxt(x,'NAME'), mt=bxNorm(bxTxt(x,'TYPE')), use=bxNorm(bxTxt(x,'USE')), amt=Math.max(0,bxNum(x,'AMOUNT')||0), time=Math.max(0,bxNum(x,'TIME')||0);
    const weight=bxBool(x,'AMOUNT_IS_WEIGHT'), g=Math.round(amt*10000)/10;
    if(!(amt>0)) return;
    if(mt==='water agent'||use==='mash'){
      // Bei Milchsäure ist die Dichte bekannt: Gewicht g / 1,2 = ml; bei Litern entspricht amt*1000 bereits ml.
      if(/lactic|milchsaeure/.test(bxNorm(mn))){ lac+=weight?g/1.2:g; return; }
      const s=bxRule(BX_SALT_RULES,mn);
      if(s){
        if(!weight){ notes.push(`Wasserzusatz „${mn}“ mit Volumenangabe nicht übernommen (Dichte fehlt).`); return; }
        salts[s]=(salts[s]||0)+g; return;
      }
      if(mt==='water agent'){ notes.push(`Wasserzusatz „${mn}“ nicht übernommen.`); return; }
    }
    const id=bxRule(BX_MISC_RULES,mn);
    if(!id){ notes.push(`Zutat „${mn}“ nicht übernommen (keine passende Zutat in der App).`); return; }
    // BeerXML bedeutet FALSE hier Liter, nicht Kilogramm. Ohne Dichte ist eine Gramm-Umrechnung nicht zuverlässig.
    if(!weight){ notes.push(`Zutat „${mn}“ mit Volumenangabe nicht übernommen (Dichte fehlt; bitte Gramm angeben).`); return; }
    const when=use==='bottling'?'bottle':(use==='primary'||use==='secondary'?'ferm':'boil');
    addAdj(id,g,when,when==='boil'?Math.round(time):(when==='ferm'?Math.round(time/1440):0));
  });

  let yk=null;
  const Y=bxKid(bxKid(R,'YEASTS'),'YEAST');
  if(Y){
    const yn=bxTxt(Y,'NAME'), lab=bxTxt(Y,'LABORATORY'), pid=bxTxt(Y,'PRODUCT_ID');
    yk=bxYeastId(yn,lab,pid);
    if(!yk){
      const yt=bxNorm(bxTxt(Y,'TYPE')), lq=/liquid/i.test(bxTxt(Y,'FORM'));
      yk=yt==='lager'?(lq?'wy2124':'w3470'):(yt==='wheat'?(lq?'wy3068':'wb06'):(lq?'wlp001':'us05'));
      notes.push(`Hefe „${[lab,yn,pid].filter(Boolean).join(' ')}“ unbekannt – ersetzt durch ${YEASTS[yk].n}.`);
    }
  }

  const stName=bxTxt(bxKid(R,'STYLE'),'NAME');
  let style=stName?bxRule(BX_STYLE_RULES,stName):null;
  if(style&&!STYLES[style]) style=null;
  if(stName&&!style) notes.push(`Bierstil „${stName}“ ist in der App nicht hinterlegt – Rezept ohne Stilvorgabe geladen.`);
  if(style&&!grist.length){ style=null; notes.push('Keine Malze in der Datei – Rezept ohne Stilvorgabe geladen.'); }
  if(style&&yk&&!FSTYLE[style].y.includes(yk)){
    notes.push(`${YEASTS[yk].n} gehört nicht zu den Hefen des Stils ${STYLES[style].n} – Rezept ohne Stilvorgabe geladen, damit die Hefe erhalten bleibt.`);
    style=null;
  }
  style=style||NO_STYLE;
  const yeastIdx=yk?Math.max(0,FSTYLE[style].y.indexOf(yk)):0;

  const mash=bxKids(bxKid(bxKid(R,'MASH'),'MASH_STEPS'),'MASH_STEP').slice(0,20)
    .map(s=>[bxNum(s,'STEP_TEMP'),bxNum(s,'STEP_TIME'),bxTxt(s,'NAME')||'Rast'])
    .filter(s=>s[0]!=null&&s[1]!=null).map(s=>[Math.round(s[0]*10)/10,Math.round(s[1]),s[2].slice(0,80)]);

  const carb=bxNum(R,'CARBONATION'), ferm=bxNum(R,'PRIMARY_TEMP'), eff=bxNum(R,'EFFICIENCY'), vol=bxNum(R,'BATCH_SIZE');
  const water={};
  const waterSet=Object.keys(salts).length>0||lac>0;
  if(waterSet){ water.salts={}; Object.keys(SALTS).forEach(k=>{ water.salts[k]=Math.round((salts[k]||0)*10)/10; }); water.lac=Math.round(lac*10)/10; }
  const snap={style,name,vol:vol>0?Math.round(vol*10)/10:undefined,eff:eff>0?Math.round(eff):undefined,
    grist,hops,adds,water,yeast:yeastIdx,fTemp:ferm!=null?Math.round(ferm*2)/2:null,fCo2:carb>0?Math.round(U.co2vol2g(carb)*10)/10:null,
    lagerDays:null,mash:mash.length?mash:null,ibuTarget:null,boil:boil>0?Math.round(boil):null,noChill:false,free:true,
    device:state.device,pellet:hops.length?hops.filter(h=>h.form==='pellet').length>=hops.length/2:undefined,
    fileOg:bxNum(R,'OG')};
  return {snap,notes,recipes:recs.length,waterSet};
}

// ---------- Export ----------
const bxEsc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const bxN=(x,d=3)=>{ const v=+x; return isFinite(v)?String(Math.round(v*10**d)/10**d):'0'; };
const bxTag=(t,v)=>`<${t}>${bxEsc(v)}</${t}>`;
/** Labor und Produktnummer aus dem Hefenamen der App, z. B. 'Fermentis SafAle US-05' -> ['Fermentis','US-05']. */
function bxYeastLab(n){
  const lab=(n.match(/^(Fermentis|Lallemand|White Labs|Wyeast)/)||[''])[0];
  const pid=(n.match(/\b(WLP\d+|\d{4}|[A-Z]{1,3}-?\d{2,3}(?:\/\d{2})?)\b/)||[''])[0];
  return [lab,pid];
}
/** Erzeugt BeerXML 1.0 fuer das aktuelle Rezept. */
function recipeToBeerXml(){
  const r=calc(), m=mashPlan(), f=fermCalc(), s=STYLES[state.style], W=state.water;
  const name=($('rName')&&$('rName').value.trim())||s.n;
  const V=batchVol(), boil=boilMinutes(), pre=preBoilVol(Math.max(0,kettleVol()),boil);
  const lager=f.y.ty==='lager';
  const sgOf=p=>bxN(plato2sg(p),4);
  const fermentables=r.parts.filter(p=>p.kg>0).map(p=>{ const M=MALTS[p.g.id];
    return `<FERMENTABLE>${bxTag('NAME',M.n)}<VERSION>1</VERSION><TYPE>${/flocken/i.test(M.n)?'Adjunct':'Grain'}</TYPE>${bxTag('AMOUNT',bxN(p.kg))}${bxTag('YIELD',bxN(M.y,1))}${bxTag('COLOR',bxN(ebc2lov(M.ebc),1))}</FERMENTABLE>`; });
  (state.adds||[]).filter(a=>ADJUNCTS[a.id]&&ADJUNCTS[a.id].ext>0&&a.g>0).forEach(a=>{ const d=ADJUNCTS[a.id];
    const ty=/^dme/.test(a.id)?'Dry Extract':(/^lme/.test(a.id)?'Extract':(/himbeer|kirsch|pfirsich|mango|maracuja/.test(a.id)?'Adjunct':'Sugar'));
    fermentables.push(`<FERMENTABLE>${bxTag('NAME',d.n)}<VERSION>1</VERSION><TYPE>${ty}</TYPE>${bxTag('AMOUNT',bxN(a.g/1000))}${bxTag('YIELD',bxN(d.ext,1))}${bxTag('COLOR',bxN(ebc2lov(d.ebc),1))}<ADD_AFTER_BOIL>${a.when==='boil'?'FALSE':'TRUE'}</ADD_AFTER_BOIL>${bxTag('NOTES',bxTimingNote(a))}</FERMENTABLE>`); });
  const useOf={boil:'Boil',fwh:'First Wort',wp:'Aroma',dh:'Dry Hop'};
  const formOf=h=>h.form==='leaf'?'Leaf':(h.form==='cryo'?'Cryo':'Pellet');
  const hops=state.hops.filter(h=>h.g>0).map(h=>`<HOP>${bxTag('NAME',HOPS[h.id].n)}<VERSION>1</VERSION>${bxTag('ALPHA',bxN(h.a,1))}${bxTag('AMOUNT',bxN(h.g/1000,4))}<USE>${useOf[h.type]||'Boil'}</USE>${bxTag('TIME',h.type==='dh'?h.t*1440:(h.type==='fwh'?boil:h.t))}<FORM>${formOf(h)}</FORM></HOP>`);
  const miscs=(state.adds||[]).filter(a=>ADJUNCTS[a.id]&&!(ADJUNCTS[a.id].ext>0)&&a.g>0).map(a=>{ const d=ADJUNCTS[a.id];
    const ty=a.id==='whirlfloc'?'Fining':(a.id==='naehrsalz'?'Other':'Spice'), use=a.when==='boil'?'Boil':(a.when==='bottle'?'Bottling':'Secondary');
    return `<MISC>${bxTag('NAME',d.n)}<VERSION>1</VERSION><TYPE>${ty}</TYPE><USE>${use}</USE>${bxTag('TIME',a.when==='ferm'?a.t*1440:(a.when==='boil'?a.t:0))}${bxTag('AMOUNT',bxN(a.g/1000,4))}<AMOUNT_IS_WEIGHT>TRUE</AMOUNT_IS_WEIGHT></MISC>`; });
  Object.entries(W.salts||{}).filter(([k,g])=>SALTS[k]&&g>0).forEach(([k,g])=>miscs.push(`<MISC>${bxTag('NAME',SALTS[k].n)}<VERSION>1</VERSION><TYPE>Water Agent</TYPE><USE>Mash</USE><TIME>0</TIME>${bxTag('AMOUNT',bxN(g/1000,4))}<AMOUNT_IS_WEIGHT>TRUE</AMOUNT_IS_WEIGHT></MISC>`));
  const [lab,pid]=bxYeastLab(f.y.n);
  const yeast=`<YEAST>${bxTag('NAME',f.y.n)}<VERSION>1</VERSION><TYPE>${lager?'Lager':'Ale'}</TYPE><FORM>${f.liq?'Liquid':'Dry'}</FORM>`+
    (f.liq?`${bxTag('AMOUNT',bxN(f.packs*0.125))}<AMOUNT_IS_WEIGHT>FALSE</AMOUNT_IS_WEIGHT>`:`${bxTag('AMOUNT',bxN(f.gTot/1000,4))}<AMOUNT_IS_WEIGHT>TRUE</AMOUNT_IS_WEIGHT>`)+
    `${bxTag('LABORATORY',lab)}${bxTag('PRODUCT_ID',pid)}${bxTag('MIN_TEMPERATURE',f.y.t[0])}${bxTag('MAX_TEMPERATURE',f.y.t[1])}${bxTag('ATTENUATION',bxN(f.att,1))}</YEAST>`;
  const steps=m.rests.map((x,i)=>`<MASH_STEP>${bxTag('NAME',x[2]||`Rast ${i+1}`)}<VERSION>1</VERSION><TYPE>${i===0?'Infusion':'Temperature'}</TYPE>`+
    `${i===0?bxTag('INFUSE_AMOUNT',bxN(m.vol.mashL,1)):''}${bxTag('STEP_TIME',x[1])}${bxTag('STEP_TEMP',x[0])}</MASH_STEP>`);
  const none=!!s.none, og=s.og, eb=s.ebc;
  const style=`<STYLE>${bxTag('NAME',none?'Eigenes Rezept':s.n)}<VERSION>1</VERSION><CATEGORY>${bxEsc(none?'Eigenes Rezept':s.n)}</CATEGORY><CATEGORY_NUMBER></CATEGORY_NUMBER><STYLE_LETTER></STYLE_LETTER>`+
    `<STYLE_GUIDE>Brau-Tool</STYLE_GUIDE><TYPE>${lager?'Lager':'Ale'}</TYPE>${bxTag('OG_MIN',sgOf(og[0]))}${bxTag('OG_MAX',sgOf(og[1]))}`+
    `${bxTag('FG_MIN',bxN(Math.max(1,f.fgSg-0.004),4))}${bxTag('FG_MAX',bxN(f.fgSg+0.004,4))}${bxTag('COLOR_MIN',bxN(U.ebc2srm(eb[0]),1))}${bxTag('COLOR_MAX',bxN(U.ebc2srm(eb[1]),1))}</STYLE>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<RECIPES>
<RECIPE>
${bxTag('NAME',name)}
<VERSION>1</VERSION>
<TYPE>All Grain</TYPE>
<BREWER>Brau-Tool</BREWER>
${bxTag('BATCH_SIZE',bxN(V,2))}
${bxTag('BOIL_SIZE',bxN(pre,2))}
${bxTag('BOIL_TIME',boil)}
${bxTag('EFFICIENCY',bxN(safeEff(),1))}
${bxTag('OG',bxN(r.sg,4))}
${bxTag('FG',bxN(f.fgSg,4))}
${bxTag('IBU',bxN(totalIbu(),1))}
${bxTag('EST_COLOR',bxN(r.srm,1))}
${bxTag('PRIMARY_TEMP',state.fTemp==null?f.tmpDefault:state.fTemp)}
${bxTag('CARBONATION',bxN(U.co2g2vol(+state.fCo2||0),2))}
${style}
<HOPS>${hops.join('')}</HOPS>
<FERMENTABLES>${fermentables.join('')}</FERMENTABLES>
<MISCS>${miscs.join('')}</MISCS>
<YEASTS>${yeast}</YEASTS>
<WATERS></WATERS>
<MASH><NAME>Maischplan</NAME><VERSION>1</VERSION><GRAIN_TEMP>20</GRAIN_TEMP><MASH_STEPS>${steps.join('')}</MASH_STEPS></MASH>
</RECIPE>
</RECIPES>
`;
}

// ---------- Oberflaeche ----------
/** Bietet text als Datei zum Herunterladen an. */
function downloadFile(text,fileName,type){
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([text],{type}));
  a.download=fileName; if(document.body&&document.body.appendChild) document.body.appendChild(a);
  a.click(); if(a.remove) a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
/** Export-Knopf: aktuelles Rezept als .xml (BeerXML). */
function exportBeerXml(){ downloadFile(recipeToBeerXml(),exportFileName($('rName').value,'xml'),'application/xml'); }
/** Zeigt die Hinweise eines Imports im Tab Rezept (leere Liste blendet den Kasten aus). */
function showImportNotes(notes){
  const box=$('importNotes'); if(!box) return;
  if(!notes||!notes.length){ box.style.display='none'; box.innerHTML=''; return; }
  box.innerHTML=`<b>Hinweise zum Import:</b><ul>${notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`;
  box.style.display='';
}
/**
 * Laedt ein BeerXML-Rezept (Text) in die App: Snapshot anwenden, Wasser passend zum Stil einstellen
 * (ausser die Datei bringt Brausalze mit), Abweichung der Stammwuerze melden. Rueckgabe: Hinweise.
 */
function applyBeerXml(text){
  const {snap,notes,waterSet}=beerXmlToSnapshot(text);
  const s=applySnapshot(snap);
  if(!waterSet){ waterAuto(); }
  render();
  const og=calc().og;
  if(snap.fileOg>1){
    const fileP=sg_to_plato(snap.fileOg);
    if(Math.abs(fileP-og)>0.5) notes.push(`Stammwürze laut Datei ${fileP.toFixed(1)} °P, berechnet ${og.toFixed(1)} °P (Sudhausausbeute und Gerät „${deviceName()}“). Bei Bedarf „Menge auf Stil-Stammwürze skalieren“ oder die Ausbeute anpassen.`);
  }
  return {s,notes};
}
