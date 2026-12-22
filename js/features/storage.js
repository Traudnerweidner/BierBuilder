// ============================================================
// js/features/storage.js
// Zweck:    Rezepte speichern und laden (localStorage des Browsers) sowie JSON-Snapshot.
// ============================================================
/** Schluessel, unter dem alle Rezepte als ein JSON-Objekt im localStorage liegen. */
const STORE='brau-rezepte-g30';
/** Liest alle gespeicherten Rezepte {Name: Snapshot}. Bei Fehlern wird ein leeres Objekt geliefert.
 * Objekt ohne Prototyp, damit Namen wie "__proto__" oder "constructor" normale Eintraege sind. */
const readStore=()=>{
  const st=Object.create(null);
  try{ const v=JSON.parse(localStorage.getItem(STORE)); if(v&&typeof v==='object'&&!Array.isArray(v)) Object.assign(st,v); }catch(e){}
  return st;
};
/** Schreibt alle Rezepte. Rueckgabe false (mit Hinweis), wenn der Speicher voll oder gesperrt ist. */
function writeStore(st){
  try{ localStorage.setItem(STORE,JSON.stringify(st)); return true; }
  catch(e){ alert('Speichern nicht möglich (Browser-Speicher voll oder gesperrt). Rezept als JSON exportieren.'); return false; }
}
/** Erstellt eine Kopie des kompletten Rezeptzustands (Eingabefelder und state) zum Speichern/Exportieren.
 *  Zentrale Zahlen werden begrenzt; og ist der aus den kg berechnete Wert. */
function snapshot(){
  return JSON.parse(JSON.stringify({style:state.style,og:safeOg(),vol:batchVol(),loss:lossVol(),eff:safeEff(),
    grist:state.grist,hops:state.hops,adds:state.adds||[],water:state.water,yeast:state.yeast,fTemp:state.fTemp,fCo2:state.fCo2,lagerDays:state.lagerDays,mash:state.mash,ibuTarget:state.ibuTarget,boil:state.boil,
    wpTemp:safeWpTemp(),pellet:$('pellet').checked,noChill:!!state.noChill,brewDate:state.brewDate||null,free:state.free,device:state.device}));
}
/**
 * Prueft einen Snapshot (aus localStorage oder JSON-Import) und liefert eine bereinigte Kopie.
 * Unbekannter Stil, fehlende/unbekannte Malze oder Hopfen -> Fehler (Error). Ungueltige Zahlen
 * werden verworfen (undefined = Feld bleibt beim Standardwert des Stils), Bereiche werden begrenzt.
 * Rezepte ohne Geraeteangabe (aeltere Versionen) bekommen das Standardgeraet (Grainfather G30).
 */
function sanitizeSnapshot(s){
  if(!s||typeof s!=='object') throw new Error('kein Objekt');
  if(typeof s.style!=='string'||!Object.prototype.hasOwnProperty.call(STYLES,s.style)) throw new Error('unbekannter Stil');
  const has=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k);
  const num=(v,min=-Infinity,max=Infinity)=>{ if(v===null||v===''||typeof v==='boolean') return undefined; const n=+v; return isFinite(n)?Math.min(max,Math.max(min,n)):undefined; };
  const opt=(v,min,max)=>{ const n=num(v,min,max); return n===undefined?null:n; };
  if(!Array.isArray(s.grist)||(!s.grist.length&&!isNoStyle(s.style))) throw new Error('Schüttung fehlt');
  const grist=s.grist.map(g=>{
    if(!g||!has(MALTS,g.id)) throw new Error('unbekanntes Malz');
    const o={id:g.id,pct:num(g.pct,0,100)||0};
    const kg=num(g.kg,0,200); if(kg!==undefined) o.kg=kg;
    const mn=num(g.min,0,100), mx=num(g.max,0,100);
    if(mn!==undefined) o.min=mn; if(mx!==undefined) o.max=mx;
    return o;
  });
  const hops=(Array.isArray(s.hops)?s.hops:[]).map(h=>{
    if(!h||!has(HOPS,h.id)) throw new Error('unbekannter Hopfen');
    const o={id:h.id,a:num(h.a,0.1,30)||HOPS[h.id].a,type:has(HOP_TYPES,h.type)?h.type:'boil',
      t:num(h.t,0,600)||0,g:num(h.g,0,10000)||0};
    if(has(HOP_FORMS,h.form)) o.form=h.form;
    return o;
  });
  const adds=(Array.isArray(s.adds)?s.adds:[]).slice(0,100).filter(a=>a&&has(ADJUNCTS,a.id)).map(a=>({id:a.id,g:num(a.g,0,100000)||0,
    when:has(ADD_WHEN,a.when)?a.when:ADJUNCTS[a.id].when,t:num(a.t,0,600)||0}));
  const w=s.water&&typeof s.water==='object'?s.water:{}, water={salts:{}};
  ION_KEYS.forEach(k=>{ const v=num(w[k],0,5000); if(v!==undefined) water[k]=v; });
  { const v=num(w.ro,0,100); if(v!==undefined) water.ro=v; }
  { const v=num(w.ph,4,7); if(v!==undefined) water.ph=v; }
  { const v=num(w.lac,0,1000); if(v!==undefined) water.lac=v; }
  water.acid=has(ACIDS,w.acid)?w.acid:'lac80';
  const ws=w.salts&&typeof w.salts==='object'?w.salts:{};
  Object.keys(SALTS).forEach(k=>{ water.salts[k]=num(ws[k],0,1000)||0; });
  const mash=Array.isArray(s.mash)&&s.mash.length
    ?s.mash.filter(r=>Array.isArray(r)&&num(r[0])!==undefined&&num(r[1])!==undefined).map(r=>[num(r[0],30,80),num(r[1],0,600),String(r[2]==null?'':r[2]).slice(0,80)])
    :null;
  return {style:s.style,og:num(s.og,0,40),vol:num(s.vol,1,1000),loss:num(s.loss,0,50),eff:num(s.eff,1,100),
    grist,hops,adds,water,yeast:Math.floor(num(s.yeast,0,99)||0),fTemp:opt(s.fTemp,-5,40),fCo2:opt(s.fCo2,0,15),
    lagerDays:+s.lagerDays>0?opt(s.lagerDays,0,3650):null,mash:mash&&mash.length?mash:null,ibuTarget:opt(s.ibuTarget,1,300)||null,boil:opt(s.boil,BOIL_MIN[0],BOIL_MIN[1]),
    wpTemp:num(s.wpTemp,0,100),pellet:typeof s.pellet==='boolean'?s.pellet:undefined,noChill:s.noChill===true,free:s.free===true,
    brewDate:typeof s.brewDate==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s.brewDate)?s.brewDate:null,
    device:sanitizeDevice(s.device),
    name:typeof s.name==='string'?s.name:undefined};
}
/**
 * Stellt ein gespeichertes Rezept wieder her. Der Snapshot wird zuerst geprueft (wirft bei ungueltigen Daten,
 * bevor etwas veraendert wird). Dann wird der Stil geladen (setzt Standardwerte), danach werden alle
 * gueltigen Werte darueber geschrieben.
 */
function applySnapshot(raw){
  const s=sanitizeSnapshot(raw);
  // Stil-Standardwerte als Startpunkt laden; die importierten Werte werden danach uebernommen.
  state.grist=[]; state.free=true;
  adoptDevice(s.device); renderDevice();
  $('style').value=s.style; setStyle(s.style);
  const setField=(id,v)=>{ if(v!==undefined) $(id).value=v; };
  setField('og',s.og); setField('vol',s.vol); setField('loss',s.loss); setField('eff',s.eff); setField('wpTemp',s.wpTemp);
  if(s.pellet!==undefined) $('pellet').checked=s.pellet;
  state.grist=s.grist; state.hops=s.hops; state.adds=s.adds;
  Object.assign(state.water,s.water);
  state.yeast=s.yeast; state.fTemp=s.fTemp; state.fCo2=s.fCo2!=null?s.fCo2:FSTYLE[s.style].co2; state.fStyle=s.style;
  state.lagerDays=s.lagerDays; state.mash=s.mash; state.ibuTarget=s.ibuTarget; state.boil=s.boil; state.noChill=s.noChill; state.brewDate=s.brewDate;
  { const nc=$('noChill'); if(nc) nc.checked=s.noChill; }
  // Aeltere Rezepte enthielten nur Prozentanteile. Deren kg einmalig ableiten,
  // damit auch sie dauerhaft mit den kg-Eingabefeldern weiterbearbeitet werden koennen.
  if(s.grist.some(g=>!Number.isFinite(+g.kg))){
    state.free=false;
    $('og').value=s.og!==undefined?s.og:STYLES[s.style].og[2];
    const r=calc();
    state.grist.forEach((g,i)=>{ g.kg=Math.round((r.parts[i]?r.parts[i].kg:0)*100)/100; });
  }
  state.free=true; s.free=true; applyMode();
  render();
  return s;
}
/** Dateiname fuer den Export: Buchstaben (inkl. Umlaute) und Ziffern bleiben, alles andere wird '_'. ext = Endung ohne Punkt. */
const exportFileName=(name,ext='json')=>(String(name||'').replace(/[^\p{L}\p{N}]+/gu,'_').replace(/^_+|_+$/g,'')||'rezept')+'.'+ext;
/** Schluessel fuer den automatisch gespeicherten Entwurf (das gerade bearbeitete Rezept). */
const DRAFT_STORE='bierapp-entwurf';
/**
 * Speichert das aktuelle Rezept als Entwurf (Snapshot + Rezeptname + Herkunft + Vergleichsstand fuer
 * 'ungespeicherte Aenderungen'). Wird nach jeder Aenderung aufgerufen (render, markBaseline, Rezeptname).
 * Erst aktiv, nachdem restoreDraft() beim Start gelaufen ist (sonst wuerde das Startrezept den Entwurf ueberschreiben).
 */
function saveDraft(){
  if(!state.draftOn) return;
  try{ localStorage.setItem(DRAFT_STORE,JSON.stringify({...snapshot(),name:$('rName').value,origin:state.origin||'',baseline:state.baseline||null})); }catch(e){}
}
/**
 * Stellt beim Start den zuletzt bearbeiteten Entwurf wieder her. Ungueltige oder fehlende Entwuerfe werden
 * ignoriert (dann bleibt das Startrezept). Danach ist das automatische Speichern aktiv.
 * Rueckgabe true, wenn ein Entwurf geladen wurde.
 */
function restoreDraft(){
  let d=null;
  try{ d=JSON.parse(localStorage.getItem(DRAFT_STORE)); }catch(e){ d=null; }
  let ok=false;
  if(d&&typeof d==='object'&&!Array.isArray(d)){
    try{
      const s=applySnapshot(d);
      $('rName').value=s.name||'';
      setOrigin(typeof d.origin==='string'?d.origin.slice(0,200):'');
      state.baseline=typeof d.baseline==='string'&&d.baseline.length<500000?d.baseline:null;
      if(!state.baseline) markBaseline();
      renderMash();
      ok=true;
    }catch(e){ ok=false; }
  }
  state.draftOn=true;
  saveDraft();
  return ok;
}
/**
 * Fuellt die Auswahlen 'Gespeicherte Rezepte' (Tab Einkauf & Rezepte und Tab Start) neu.
 * Eintraege mit unbekanntem Stil werden markiert statt abzustuerzen.
 */
function refreshList(sel){
  const st=readStore(), names=Object.keys(st).sort((a,b)=>a.localeCompare(b,'de'));
  ['rList','startList'].forEach(id=>{
    const l=$(id); if(!l) return; l.innerHTML='';
    if(!names.length&&id==='startList') l.add(new Option('– noch keine gespeicherten Rezepte –',''));
    names.forEach(n=>{ const e=st[n], sty=e&&STYLES[e.style]; l.add(new Option(`${n} (${sty?sty.n:'unbekannter Stil'})`,n)); });
    if(sel) l.value=sel;
  });
}
