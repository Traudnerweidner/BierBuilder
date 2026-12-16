// ============================================================
// js/features/sudbuch.js
// Zweck:    Sudbuch (Tab 8): jeder gebraute Sud mit Planwerten, gemessenen Ist-Werten, Notizen und Bewertung.
//           Vergleicht Plan und Ist (Stammwuerze, Mengen, Sudhausausbeute, Verdampfung, Alkohol, Vergaerungsgrad)
//           und uebernimmt auf Wunsch die gemessene Ausbeute ins Rezept bzw. die Verdampfung ins Geraet.
// Benoetigt: features/storage.js (snapshot, applySnapshot), calc/recipe.js (calc, extractKg, avgYield, brewEff,
//           kettleVol, preBoilVol), calc/fermentation.js (fermCalc, abvFromSg), calc/tools.js (attPct),
//           ui/device.js (deviceChanged, deviceName), core/format.js (esc, plato2sg)
// Speicher: localStorage 'bierapp-sudbuch' (Liste der Sude)
// ============================================================
/** Schluessel im localStorage fuer das Sudbuch. */
const LOG_STORE='bierapp-sudbuch';
/** Hoechstzahl der Sude im Sudbuch. */
const MAX_LOG=500;
/** Felder der Ist-Werte: [Schluessel, Beschriftung, Einheit, Schrittweite, [min, max]]. */
const LOG_IST=[
  ['preVol','Würze vor dem Kochen','L',0.1,[0,1000]],
  ['postVol','Würze nach dem Kochen','L',0.1,[0,1000]],
  ['og','Stammwürze','°P',0.1,[0,40]],
  ['fermVol','Menge im Gärbehälter','L',0.1,[0,1000]],
  ['fg','Restextrakt (scheinbar)','°P',0.1,[-5,40]],
];

/** Zahl oder null (leer/ungueltig), begrenzt auf [lo, hi]. */
const logNum=(v,lo=-Infinity,hi=Infinity)=>{ if(v===null||v===''||v===undefined||typeof v==='boolean') return null; const n=+v; return isFinite(n)?Math.min(hi,Math.max(lo,n)):null; };
/** Datum als JJJJ-MM-TT (Ortszeit). */
const logDay=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
/** JJJJ-MM-TT als deutsches Datum (TT.MM.JJJJ). */
const logDateTxt=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')?s.split('-').reverse().join('.'):'–';

/**
 * Prueft einen gespeicherten oder importierten Sud und liefert eine bereinigte Kopie (oder null, wenn unbrauchbar).
 * Das gespeicherte Rezept wird mit sanitizeSnapshot geprueft; ist es ungueltig, bleibt der Sud ohne Rezept erhalten.
 */
function sanitizeLogEntry(e){
  if(!e||typeof e!=='object'||typeof e.id!=='string'||!/^s[a-z0-9]{1,30}$/.test(e.id)) return null;
  const p=e.plan&&typeof e.plan==='object'?e.plan:{}, i=e.ist&&typeof e.ist==='object'?e.ist:{};
  let recipe=null; try{ if(e.recipe) recipe=sanitizeSnapshot(e.recipe); }catch(err){ recipe=null; }
  const plan={};
  [['og',0,40],['fermVol',0,1000],['postVol',0,1000],['preVol',0,1000],['boilMin',0,600],['evap',0,30],['eff',1,100],
   ['totalKg',0,500],['avgY',0,1],['fg',-5,40],['abv',0,30]].forEach(([k,lo,hi])=>{ plan[k]=logNum(p[k],lo,hi); });
  const ist={}; LOG_IST.forEach(([k,,,,[lo,hi]])=>{ ist[k]=logNum(i[k],lo,hi); });
  return {id:e.id,date:typeof e.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)?e.date:logDay(),
    name:String(e.name||'Sud').slice(0,100),style:String(e.style||'').slice(0,80),device:String(e.device||'').slice(0,60),
    plan,ist,notes:String(e.notes||'').slice(0,5000),rating:Math.min(5,Math.max(0,Math.round(+e.rating||0))),recipe};
}
/** Liest das Sudbuch (neueste zuerst nach Datum); ungueltige Eintraege werden verworfen. */
function loadLog(){
  try{
    const a=JSON.parse(localStorage.getItem(LOG_STORE)); if(!Array.isArray(a)) return [];
    const seen=new Set();
    return a.slice(0,MAX_LOG).map(sanitizeLogEntry).filter(e=>e&&!seen.has(e.id)&&seen.add(e.id));
  }catch(e){ return []; }
}
/** Speichert das Sudbuch. Rueckgabe false (mit Hinweis), wenn der Speicher voll oder gesperrt ist. */
function saveLog(log){
  try{ localStorage.setItem(LOG_STORE,JSON.stringify(log)); return true; }
  catch(e){ alert('Sudbuch kann nicht gespeichert werden (Browser-Speicher voll oder gesperrt). Mit „Alles sichern“ eine Sicherung anlegen.'); return false; }
}

/** Planwerte des aktuellen Rezepts fuer einen neuen Sud. */
function logPlanNow(){
  const r=calc(), f=fermCalc(), boil=boilMinutes(), V=kettleVol();
  return {og:r.og,fermVol:+$('vol').value,postVol:V,preVol:preBoilVol(V,boil),boilMin:boil,evap:state.device.evap,
    eff:+$('eff').value,totalKg:r.totalKg,avgY:avgYield(r.parts.map(x=>x.g)),fg:f.fgP,abv:f.abv};
}
/**
 * Legt aus dem aktuellen Rezept einen neuen Sud an (Datum = geplanter Brautag, sonst heute) und liefert seine id.
 * Ist-Werte sind leer; die Stammwuerze-Messung traegt man danach im Tab Sudbuch ein.
 */
function createLogEntry(){
  const log=loadLog();
  if(log.length>=MAX_LOG){ alert(`Höchstens ${MAX_LOG} Sude im Sudbuch.`); return null; }
  let id; do{ id='s'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }while(log.some(e=>e.id===id));
  const e=sanitizeLogEntry({id,date:state.brewDate||logDay(),name:$('rName').value||STYLES[state.style].n,
    style:STYLES[state.style].n,device:deviceName(),plan:logPlanNow(),ist:{},notes:'',rating:0,recipe:snapshot()});
  log.unshift(e);
  return saveLog(log)?id:null;
}

/**
 * Ist-Werte eines Suds, aus den Messungen berechnet (null, wenn die noetigen Werte fehlen):
 *   Sudhausausbeute = Extrakt(Menge nach dem Kochen, Stammwuerze) / (Schuettung * mittlere Malzausbeute)
 *   Verdampfung (L/h) = (vor dem Kochen - nach dem Kochen) / Kochzeit in h
 *   Alkohol = (SG Stammwuerze - SG Restextrakt) * 131,25;  scheinbarer Vergaerungsgrad = (StW - Restextrakt) / StW
 */
function logActual(e){
  const p=e.plan, i=e.ist, has=v=>v!=null&&isFinite(v);
  const eff=has(i.og)&&i.og>0&&has(i.postVol)&&i.postVol>0&&p.totalKg>0&&p.avgY>0?brewEff(extractKg(i.postVol,i.og),p.totalKg,p.avgY):null;
  const evap=has(i.preVol)&&has(i.postVol)&&i.preVol>i.postVol&&p.boilMin>0?evapRate(i.preVol,i.postVol,p.boilMin):null;
  const og=has(i.og)?i.og:null, fg=has(i.fg)?i.fg:null;
  const abv=og!=null&&fg!=null&&og>fg?abvFromSg(plato2sg(og),plato2sg(fg)):null;
  const att=og!=null&&fg!=null&&og>0&&fg<=og?attPct(og,fg):null;
  return {eff,evap,abv,att};
}

/** Sterne fuer die Bewertung (0-5). */
const logStars=n=>n>0?'★'.repeat(n)+'☆'.repeat(5-n):'–';

/** Aktuell geoeffneter Sud (id) im Tab Sudbuch. */
let logOpen=null;

/** Zeichnet die Liste der Sude und den geoeffneten Sud neu. */
function renderLog(){
  const list=$('logList'); if(!list) return;
  const log=loadLog().sort((a,b)=>b.date.localeCompare(a.date));
  if(logOpen&&!log.some(e=>e.id===logOpen)) logOpen=null;
  list.innerHTML=log.length?`<div class="tbl"><table><thead><tr><th>Datum</th><th>Sud</th><th>Stil</th><th>Stammwürze Plan / Ist</th><th>Alkohol</th><th>Bewertung</th><th></th></tr></thead><tbody>${
    log.map(e=>{ const a=logActual(e); return `<tr class="${e.id===logOpen?'own':''}"><td>${logDateTxt(e.date)}</td><td>${esc(e.name)}</td><td>${esc(e.style)}</td>
      <td>${e.plan.og!=null?e.plan.og.toFixed(1):'–'} / ${e.ist.og!=null?`<b>${e.ist.og.toFixed(1)}</b>`:'–'} °P</td>
      <td>${a.abv!=null?a.abv.toFixed(1)+' %':'–'}</td><td title="${e.rating} von 5">${logStars(e.rating)}</td>
      <td><button type="button" data-log="${e.id}">${e.id===logOpen?'Geöffnet':'Öffnen'}</button></td></tr>`; }).join('')}</tbody></table></div>`
    :'<p class="note">Noch keine Sude eingetragen. Lege den ersten mit dem Knopf oben an – am besten am Brautag.</p>';
  document.querySelectorAll('#logList [data-log]').forEach(b=>b.onclick=()=>{ logOpen=b.dataset.log; renderLog(); });
  renderLogDetail(log.find(e=>e.id===logOpen)||null);
}

/** Zeichnet die Detailansicht eines Suds: Eingabefelder, Vergleich Plan/Ist, Knoepfe. */
function renderLogDetail(e){
  const box=$('logDetail'); if(!box) return;
  if(!e){ box.innerHTML=''; box.style.display='none'; return; }
  box.style.display='';
  const p=e.plan, a=logActual(e), f1=v=>v!=null?v.toFixed(1):'–';
  const row=(l,pl,is,u,dev)=>`<tr><td>${l}</td><td>${pl}</td><td>${is}</td><td>${u}</td><td>${dev||''}</td></tr>`;
  const diff=(ist,plan,d=1)=>ist!=null&&plan!=null?`${ist-plan>=0?'+':''}${(ist-plan).toFixed(d)}`:'';
  box.innerHTML=`<h3>${esc(e.name)} <span class="note">· ${esc(e.style)} · ${esc(e.device)}</span></h3>
    <div class="row">
      <div><label for="lgDate">Brautag</label><input id="lgDate" type="date" value="${esc(e.date)}"></div>
      <div class="lg-name"><label for="lgName">Name</label><input id="lgName" type="text" maxlength="100"></div>
      <div><label for="lgRating">Bewertung</label><select id="lgRating">${[0,1,2,3,4,5].map(n=>`<option value="${n}"${n===e.rating?' selected':''}>${n?logStars(n):'– keine –'}</option>`).join('')}</select></div>
    </div>
    <h4>Gemessen</h4>
    <div class="row">${LOG_IST.map(([k,l,u,st])=>`<div><label for="lg_${k}">${l} (${u})</label><input id="lg_${k}" type="number" step="${st}" inputmode="decimal" value="${e.ist[k]!=null?e.ist[k]:''}"></div>`).join('')}</div>
    <h4>Plan und Ist</h4>
    <div class="tbl"><table><thead><tr><th></th><th>Plan</th><th>Ist</th><th></th><th>Abweichung</th></tr></thead><tbody>
      ${row('Würze vor dem Kochen',f1(p.preVol),f1(e.ist.preVol),'L',diff(e.ist.preVol,p.preVol))}
      ${row('Würze nach dem Kochen',f1(p.postVol),f1(e.ist.postVol),'L',diff(e.ist.postVol,p.postVol))}
      ${row('Stammwürze',f1(p.og),f1(e.ist.og),'°P',diff(e.ist.og,p.og))}
      ${row('Menge im Gärbehälter',f1(p.fermVol),f1(e.ist.fermVol),'L',diff(e.ist.fermVol,p.fermVol))}
      ${row('Restextrakt',f1(p.fg),f1(e.ist.fg),'°P',diff(e.ist.fg,p.fg))}
      ${row('Alkohol',f1(p.abv),f1(a.abv),'% vol.',diff(a.abv,p.abv))}
      ${row('Scheinbarer Vergärungsgrad','–',a.att!=null?a.att.toFixed(0):'–','%','')}
      ${row('Sudhausausbeute',p.eff!=null?p.eff.toFixed(0):'–',a.eff!=null?`<b>${a.eff.toFixed(0)}</b>`:'–','%',diff(a.eff,p.eff,0))}
      ${row('Verdampfung',f1(p.evap),a.evap!=null?`<b>${a.evap.toFixed(1)}</b>`:'–','L/h',diff(a.evap,p.evap))}
    </tbody></table></div>
    <p class="note">Sudhausausbeute aus Stammwürze und Menge nach dem Kochen, Verdampfung aus den Mengen vor und nach dem Kochen
      (${p.boilMin!=null?p.boilMin:'–'} min). Für verlässliche Werte mehrere Sude vergleichen.${a.eff!=null&&a.eff>100?' <b class="warn">Über 100 % Ausbeute ist unrealistisch – Messwerte prüfen.</b>':''}</p>
    <p>
      ${a.eff!=null&&a.eff<=100?`<button id="lgEff" type="button">Ausbeute ${a.eff.toFixed(0)} % ins aktuelle Rezept übernehmen</button>`:''}
      ${a.evap!=null?`<button id="lgEvap" type="button">Verdampfung ${a.evap.toFixed(1).replace('.',',')} L/h ins aktuelle Gerät übernehmen</button>`:''}
    </p>
    <label for="lgNotes">Notizen &amp; Verkostung</label>
    <textarea id="lgNotes" rows="5" maxlength="5000" placeholder="z. B. Läutern stockte, Gärung nach 6 Stunden sichtbar, nach 4 Wochen: schön klar, malzig, etwas zu wenig Bittere"></textarea>
    <p>
      ${e.recipe?'<button id="lgLoad" type="button">Rezept dieses Suds laden</button>':''}
      <button id="lgDel" type="button">Sud löschen</button>
    </p>`;
  $('lgName').value=e.name; $('lgNotes').value=e.notes;
  const update=fn=>{ const log=loadLog(), x=log.find(y=>y.id===e.id); if(!x) return; fn(x); const c=sanitizeLogEntry(x); log[log.indexOf(x)]=c; saveLog(log); };
  LOG_IST.forEach(([k,,,,[lo,hi]])=>{ $('lg_'+k).onchange=ev=>{ update(x=>{ x.ist[k]=logNum(ev.target.value,lo,hi); }); renderLog(); }; });
  $('lgDate').onchange=ev=>{ if(/^\d{4}-\d{2}-\d{2}$/.test(ev.target.value)){ update(x=>{ x.date=ev.target.value; }); renderLog(); } };
  $('lgName').onchange=ev=>{ update(x=>{ x.name=ev.target.value.trim()||'Sud'; }); renderLog(); };
  $('lgRating').onchange=ev=>{ update(x=>{ x.rating=+ev.target.value; }); renderLog(); };
  $('lgNotes').oninput=ev=>{ update(x=>{ x.notes=ev.target.value; }); };
  const effB=$('lgEff'); if(effB) effB.onclick=()=>{ $('eff').value=Math.min(100,Math.max(1,Math.round(a.eff))); render(); effB.textContent=`Übernommen: ${Math.round(a.eff)} %`; };
  const evB=$('lgEvap'); if(evB) evB.onclick=()=>{
    if(!confirm(`Verdampfung ${a.evap.toFixed(1)} L/h für „${deviceName()}“ übernehmen?`)) return;
    state.device.evap=Math.min(30,Math.max(0.1,Math.round(a.evap*10)/10)); deviceChanged(); evB.textContent=`Übernommen: ${state.device.evap.toFixed(1).replace('.',',')} L/h`;
  };
  const ld=$('lgLoad'); if(ld) ld.onclick=()=>{
    if(!confirmReplace()) return;
    try{ applySnapshot(e.recipe); $('rName').value=e.name; renderMash(); setOrigin(`Sudbuch „${e.name}“ vom ${logDateTxt(e.date)}`); markBaseline(); showTab('rezept'); }
    catch(err){ alert(`Rezept kann nicht geladen werden (${err.message}).`); }
  };
  $('lgDel').onclick=()=>{ if(!confirm(`„${e.name}“ vom ${logDateTxt(e.date)} aus dem Sudbuch löschen?`)) return; saveLog(loadLog().filter(y=>y.id!==e.id)); logOpen=null; renderLog(); };
}

/** Knopf "Aktuelles Rezept als Sud eintragen" (Tab Sudbuch und Ende des Brautag-Modus): anlegen, oeffnen, hinspringen. */
function addLogFromRecipe(){
  const id=createLogEntry(); if(!id) return null;
  logOpen=id; renderLog(); showTab('sudbuch');
  return id;
}

/** Verbindet den Knopf im Tab Sudbuch und zeichnet die Liste. */
function initLog(){
  $('logAdd').onclick=addLogFromRecipe;
  renderLog();
}
