// ============================================================
// js/features/brewmode.js
// Zweck:    Brautag-Modus: Vollbild-Ansicht fuer den Braukessel, Schritt fuer Schritt mit Timer.
//           Rasten, Kochen und Whirlpool laufen als Countdown; Hopfen- und Zusatzgaben melden sich zur richtigen
//           Minute mit Ton, Vibration und Hinweis. Der Bildschirm bleibt an (Wake Lock, wenn der Browser es kann).
//           Fortschritt und Timer werden gemerkt: nach dem Neuladen geht es an derselben Stelle weiter.
// Benoetigt: calc/mash.js (mashPlan), calc/recipe.js (kettleVol, preBoilVol), calc/water.js (waterCalc),
//           calc/fermentation.js (fermCalc, yeastAmountTxt), data/devices.js (strikeHint), core/format.js (esc)
// Speicher: localStorage 'bierapp-brautag' (Schritt, Timer, schon gemeldete Gaben)
// ============================================================
/** Schluessel im localStorage fuer den Fortschritt im Brautag-Modus. */
const BREW_STORE='bierapp-brautag';
/** Gespeicherter Fortschritt gilt so lange (ms); aeltere Staende werden verworfen. */
const BREW_MAX_AGE=2*24*3600*1000;
/** Aktuelle Zeit in ms (eigene Funktion, damit Tests die Zeit vorgeben koennen). */
let brewNow=()=>Date.now();

/** Zahl ohne unnoetige Nachkommastellen, deutsches Komma (z. B. 12,5). */
const bmNum=(v,d=1)=>String(Math.round(+v*10**d)/10**d).replace('.',',');
/** Sekunden als m:ss bzw. h:mm:ss. */
function fmtClock(s){
  s=Math.max(0,Math.ceil(s)); const h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=s%60, p=n=>String(n).padStart(2,'0');
  return h?`${h}:${p(m)}:${p(x)}`:`${m}:${p(x)}`;
}

/**
 * Baut die Schritte des Brautags aus dem aktuellen Rezept:
 * [{key, title, html, min, events:[{at, text}]}]. min = Dauer des Timers in Minuten (0 = Schritt ohne Timer),
 * at = Sekunden nach Timer-Start, zu denen ein Hinweis kommt (z. B. Hopfengabe), when = Zeitangabe fuer die Liste
 * (z. B. '10 min vor Ende'). Texte sind HTML (Namen maskiert).
 */
function brewSteps(){
  const m=mashPlan(), r=m.r, D=state.device, W=state.water, w=waterCalc(), f=fermCalc();
  const V=kettleVol(), pre=preBoilVol(V,m.boil), an=esc(w.acid.n);
  const hop=h=>`${esc(HOPS[h.id].n)} ${bmNum(h.g)} g`;
  const steps=[];
  const add=(key,title,html,min=0,events=[])=>steps.push({key,title,html,min:Math.max(0,+min||0),events});

  // 1 Wasser
  const salts=Object.entries(W.salts).filter(([,g])=>g>0).map(([k,g])=>`${esc(SALTS[k].n)} <b>${bmNum(g)} g</b>`);
  add('wasser','Wasser vorbereiten',
    `<p>${D.sparge?`Hauptguss <b>${bmNum(m.vol.mashL)} L</b> abmessen. Nachguss <b>${bmNum(m.vol.spargeL)} L</b> bereitstellen und auf 78 °C heizen${w.spargeLac>0?` (mit ca. ${bmNum(w.spargeLac)} ml ${an} ansäuern)`:''}.`
      :`Gesamtes Wasser <b>${bmNum(m.vol.totalL)} L</b> abmessen (ohne Nachguss).`}</p>`+
    `${salts.length?`<p>Brausalze: ${salts.join(' · ')}</p>`:''}${W.lac>0?`<p>${an} in die Maische: <b>${bmNum(W.lac)} ml</b></p>`:''}`+
    `<p>${strikeHint(m.first,m.strike)}</p><p class="note">Aufheizen dauert ca. ${Math.round(D.heatMin)} min.</p>`);

  // 2 Einmaischen
  add('einmaischen','Einmaischen',
    `<p>Malz einrühren${D.basket?` (${esc(D.basket)})`:''}:</p><ul>${r.parts.map(p=>`<li>${esc(MALTS[p.g.id].n)} <b>${bmNum(p.kg,2)} kg</b></li>`).join('')}</ul>`+
    `<p>Gut umrühren, Klumpen auflösen. Danach Timer der ersten Rast starten.</p>`);

  // 3 Rasten
  m.rests.forEach((x,i)=>{
    const [T,min,name]=x, prev=i?m.rests[i-1][0]:null, last=i===m.rests.length-1, ev=[];
    if(i===0&&min>=10) ev.push({at:600,text:`Maische-pH messen (Ziel ${bmNum(W.ph,2)})`});
    add('rast'+i,`Rast ${i+1}: ${name?esc(name)+' · ':''}${T} °C`,
      `<p>${i===0?`Temperatur <b>${T} °C</b> halten.`:`Auf <b>${T} °C</b> aufheizen (ca. ${Math.max(1,Math.ceil((T-prev)/(D.rampRate||1)))} min), dann Timer starten.`}</p>`+
      `${last?'<p>Am Ende Jodprobe: bleibt die Probe gelb-braun, ist die Stärke verzuckert.</p>':''}`,min,ev);
  });

  // 4 Laeutern
  add('laeutern',D.sparge?'Läutern & Nachguss':'Läutern',
    `<p>${D.sparge?`${D.basket?esc(D.basket)+' anheben und ':''}langsam abläutern, mit <b>${bmNum(m.vol.spargeL)} L</b> Wasser (78 °C) nachgießen.`
      :`${D.basket?esc(D.basket)+' herausheben':'Treber abtrennen'} und gut abtropfen lassen.`}</p>`+
    `<p>Ziel: ca. <b>${bmNum(pre)} L</b> Würze vor dem Kochen.</p>`+
    `${m.fwhHops.length?`<p><b>Vorderwürze:</b> ${m.fwhHops.map(hop).join(', ')} jetzt in die Würze geben.</p>`:''}`+
    `<p class="note">Dauer ca. ${Math.round(D.lauterMin)} min.</p>`);

  // 5 Kochen
  const boilHops=m.boilHops.filter(h=>h.type==='boil'), boilAdds=(state.adds||[]).filter(a=>ADJUNCTS[a.id]&&a.when==='boil');
  const at=t=>Math.max(0,m.boil-Math.min(+t||0,m.boil))*60;
  const bwhen=t=>at(t)?`${bmNum(Math.min(+t||0,m.boil))} min vor Ende`:'Kochbeginn';
  const bev=[...boilHops.map(h=>({at:at(h.t),when:bwhen(h.t),text:`Hopfen: ${hop(h)}`})),
    ...boilAdds.map(a=>({at:at(a.t),when:bwhen(a.t),text:`Zugabe: ${esc(ADJUNCTS[a.id].n)} ${bmNum(a.g)} g`}))].sort((a,b)=>a.at-b.at);
  add('kochen',`Kochen · ${m.boil} min`,
    `<p>Würze zum Kochen bringen (ca. ${Math.round(D.boilHeatMin)} min). <b>Timer starten, sobald sie sprudelnd kocht.</b></p>`+
    `${bev.length?'<p>Die Gaben unten melden sich zur richtigen Minute.</p>':'<p>Keine Hopfengaben im Kochen.</p>'}`,
    m.boil,bev);

  // 6 Whirlpool (nur mit Whirlpool-Hopfen)
  if(m.wpHops.length){
    const maxT=Math.max(...m.wpHops.map(h=>+h.t||0));
    add('whirlpool',`Whirlpool · ${$('wpTemp').value} °C`,
      `<p>Auf <b>${esc($('wpTemp').value)} °C</b> abkühlen lassen, Würze kreisen lassen, dann Timer starten.</p>`,
      maxT,m.wpHops.map(h=>({at:(maxT-(+h.t||0))*60,when:`${bmNum(+h.t||0)} min Kontaktzeit`,text:`Whirlpool-Hopfen: ${hop(h)}`})).sort((a,b)=>a.at-b.at));
  }

  // 7 Kuehlen & Anstellen
  const fT=state.fTemp==null?f.tmpDefault:state.fTemp;
  add('anstellen','Kühlen & Anstellen',
    `${state.noChill?'<p>No-Chill: Würze heiß in einen geschlossenen, hitzefesten Behälter füllen und langsam abkühlen lassen.</p>':''}`+
    `<p>Auf <b>${bmNum(fT)} °C</b> kühlen und in den Gärbehälter füllen (Ziel <b>${bmNum(+$('vol').value)} L</b>).</p>`+
    `<p>Stammwürze messen: Soll <b>${bmNum(r.og)} °P</b> (SG ${r.sg.toFixed(3)}). Gut belüften.</p>`+
    `<p>Hefe: <b>${esc(f.y.n)}</b> – ${esc(yeastAmountTxt(f))}.</p>`);

  // 8 Fertig
  add('fertig','Geschafft!',
    `<p>Der Brautag ist durch. Erwartet: Restextrakt ca. ${bmNum(f.fgP)} °P, ${bmNum(f.abv)} % Alkohol.</p>`+
    `<p>Gärplan und Kalender-Export findest du im Tab „Maischen &amp; Gärung“.</p>`+
    `<p><button type="button" id="bmLog">Im Sudbuch eintragen</button> <small>Danach im Tab „Sudbuch“ die Messwerte ergänzen.</small></p>`);
  return steps;
}

/** Kennung der Schritte (Titel und Dauer): aendert sich das Rezept, passt ein gespeicherter Fortschritt nicht mehr. */
const brewSig=steps=>steps.map(s=>`${s.key}:${s.min}:${s.events.length}`).join('|');
/** Restzeit eines Schritts in Sekunden. */
const brewRemaining=(step,elapsedS)=>Math.max(0,step.min*60-elapsedS);
/** Indizes der Hinweise, die bei elapsedS faellig und noch nicht gemeldet sind (fired = schon gemeldete Indizes). */
const brewDueEvents=(step,elapsedS,fired)=>step.events.map((e,i)=>e.at<=elapsedS&&!fired.includes(i)?i:-1).filter(i=>i>=0);

/** Zustand des Modus: Schritte, Position, Timer (run = Startzeit oder null, acc = bisher gelaufene ms). */
const BM={open:false,steps:[],i:0,run:null,acc:0,fired:[],done:false,loop:null,lock:null,audio:null};

/** Bisher abgelaufene Sekunden im aktuellen Schritt. */
const bmElapsed=()=>(BM.acc+(BM.run!=null?brewNow()-BM.run:0))/1000;

/** Fortschritt speichern (nach jeder Aenderung, nicht bei jedem Takt). */
function bmSave(){
  try{ localStorage.setItem(BREW_STORE,JSON.stringify({sig:brewSig(BM.steps),i:BM.i,run:BM.run,acc:BM.acc,fired:BM.fired,done:BM.done,saved:brewNow()})); }catch(e){}
}
/** Gespeicherten Fortschritt laden, wenn er zum aktuellen Rezept passt und nicht zu alt ist. Rueckgabe true bei Erfolg. */
function bmRestore(){
  let s=null; try{ s=JSON.parse(localStorage.getItem(BREW_STORE)); }catch(e){ s=null; }
  if(!s||typeof s!=='object'||s.sig!==brewSig(BM.steps)||!(brewNow()-(+s.saved||0)<BREW_MAX_AGE)) return false;
  const i=Math.floor(+s.i); if(!(i>=0&&i<BM.steps.length)) return false;
  BM.i=i; BM.run=Number.isFinite(+s.run)&&s.run!==null?+s.run:null; BM.acc=Math.max(0,+s.acc||0);
  BM.fired=Array.isArray(s.fired)?s.fired.filter(n=>Number.isInteger(n)):[]; BM.done=s.done===true;
  return true;
}
/** Fortschritt loeschen (Brautag abgeschlossen). */
function bmClear(){ try{ localStorage.removeItem(BREW_STORE); }catch(e){} }

/** Kurzer Signalton (n Pieptoene) ueber die Web-Audio-Schnittstelle; ohne Ton-Unterstuetzung passiert nichts. */
function bmBeep(n=1){
  try{
    const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return;
    const ctx=BM.audio||(BM.audio=new AC()); if(ctx.state==='suspended') ctx.resume();
    for(let k=0;k<n;k++){
      const o=ctx.createOscillator(), g=ctx.createGain(), t=ctx.currentTime+k*0.4;
      o.frequency.value=880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.4,t+0.02); g.gain.exponentialRampToValueAtTime(0.0001,t+0.3);
      o.start(t); o.stop(t+0.32);
    }
  }catch(e){}
}
/** Meldung im Modus anzeigen (mit Ton und Vibration). */
function bmNotify(html,beeps=2){
  const a=$('bmAlert'); a.innerHTML=`<span>${html}</span> <button type="button" id="bmAlertOk">OK</button>`; a.hidden=false;
  const ok=$('bmAlertOk'); if(ok) ok.onclick=()=>{ a.hidden=true; };
  bmBeep(beeps);
  try{ if(navigator.vibrate) navigator.vibrate([300,150,300]); }catch(e){}
}

/** Bildschirm wach halten (wenn der Browser es unterstuetzt). */
async function bmWake(){
  try{ if(BM.open&&navigator.wakeLock&&!BM.lock){ BM.lock=await navigator.wakeLock.request('screen'); BM.lock.addEventListener('release',()=>{ BM.lock=null; }); } }catch(e){ BM.lock=null; }
}

/** Zeichnet den aktuellen Schritt komplett neu (Titel, Text, Gaben, Knoepfe, Uebersicht). */
function bmRender(){
  const s=BM.steps[BM.i], n=BM.steps.length;
  $('bmPos').textContent=`Schritt ${BM.i+1} von ${n}`;
  $('bmTitle').innerHTML=s.title;
  $('bmText').innerHTML=s.html;
  const lb=$('bmLog');
  if(lb) lb.onclick=()=>{ if(typeof createLogEntry==='function'&&createLogEntry()){ lb.disabled=true; lb.textContent='Im Sudbuch eingetragen ✓'; if(typeof renderLog==='function') renderLog(); } };
  $('bmEvents').innerHTML=s.events.length?s.events.map((e,k)=>`<li class="${BM.fired.includes(k)?'done':''}"><span>${e.when||(e.at?'nach '+fmtClock(e.at):'sofort')}</span> ${e.text}</li>`).join(''):'';
  $('bmClock').style.display=s.min?'':'none';
  $('bmStart').style.display=s.min?'':'none';
  $('bmReset').style.display=s.min?'':'none';
  $('bmPrev').disabled=BM.i===0;
  $('bmNext').textContent=BM.i===n-1?'Brautag abschließen':'Weiter →';
  $('bmList').innerHTML=BM.steps.map((x,k)=>`<li><button type="button" data-bm="${k}" class="${k===BM.i?'cur':k<BM.i?'past':''}">${x.title}</button></li>`).join('');
  document.querySelectorAll('#bmList [data-bm]').forEach(b=>b.onclick=()=>bmGo(+b.dataset.bm));
  bmTick();
}

/** Takt (alle 0,5 s, solange der Modus offen ist): Uhr aktualisieren, faellige Gaben und Ende melden. */
function bmTick(){
  const s=BM.steps[BM.i]; if(!s) return;
  const el=bmElapsed();
  if(s.min){
    const due=BM.run!=null?brewDueEvents(s,el,BM.fired):[];
    if(due.length){
      BM.fired.push(...due); bmSave();
      bmNotify(due.map(k=>s.events[k].text).join('<br>'));
      document.querySelectorAll('#bmEvents li').forEach((li,k)=>{ if(BM.fired.includes(k)) li.classList.add('done'); });
    }
    if(BM.run!=null&&!BM.done&&brewRemaining(s,el)<=0){
      BM.done=true; BM.acc=s.min*60000; BM.run=null; bmSave();
      bmNotify(`<b>Zeit abgelaufen:</b> ${s.title}`,3);
    }
    const rem=brewRemaining(s,bmElapsed()), next=s.events.find((e,k)=>!BM.fired.includes(k));
    $('bmClock').innerHTML=`<b>${fmtClock(rem)}</b><small>${BM.done?'fertig':BM.run!=null?'läuft':bmElapsed()>0?'pausiert':'bereit'}${next&&!BM.done?` · nächste Gabe in ${fmtClock(next.at-bmElapsed())}`:''}</small>`;
    $('bmStart').textContent=BM.run!=null?'Pause':(bmElapsed()>0&&!BM.done?'Weiter':'Start');
    $('bmStart').disabled=BM.done;
  }
}
/** Haelt den Takt am Laufen, solange der Modus offen ist. */
function bmLoop(){ if(!BM.open) return; bmTick(); BM.loop=setTimeout(bmLoop,500); }

/** Timer starten oder pausieren. */
function bmToggle(){
  const s=BM.steps[BM.i]; if(!s||!s.min||BM.done) return;
  if(BM.run!=null){ BM.acc+=brewNow()-BM.run; BM.run=null; }
  else { BM.run=brewNow(); bmBeep(0); }
  bmSave(); bmTick();
}
/** Timer des aktuellen Schritts zuruecksetzen (mit Rueckfrage, wenn er schon lief). */
function bmResetTimer(){
  if(bmElapsed()>0&&!confirm('Timer dieses Schritts zurücksetzen?')) return;
  BM.run=null; BM.acc=0; BM.fired=[]; BM.done=false; $('bmAlert').hidden=true; bmSave(); bmRender();
}
/** Zu Schritt k wechseln. Laeuft noch ein Timer, wird vorher nachgefragt. */
function bmGo(k){
  if(k<0||k>=BM.steps.length||k===BM.i) return;
  if(BM.run!=null&&!confirm('Der Timer läuft noch. Trotzdem den Schritt wechseln?')) return;
  BM.i=k; BM.run=null; BM.acc=0; BM.fired=[]; BM.done=false; $('bmAlert').hidden=true;
  bmSave(); bmRender();
}
/** Weiter: naechster Schritt, auf dem letzten Schritt den Brautag abschliessen. */
function bmNext(){
  if(BM.i<BM.steps.length-1){ bmGo(BM.i+1); return; }
  if(!confirm('Brautag abschließen? Der Fortschritt wird gelöscht.')) return;
  bmClear(); closeBrewMode(true);
}

/** Oeffnet den Brautag-Modus (setzt einen passenden gespeicherten Fortschritt fort). */
function openBrewMode(){
  BM.steps=brewSteps(); BM.i=0; BM.run=null; BM.acc=0; BM.fired=[]; BM.done=false;
  const resumed=bmRestore();
  BM.open=true; $('bm').hidden=false; document.body.classList.add('bm-open');
  bmRender(); $('bmAlert').hidden=true;
  if(resumed&&(BM.i>0||bmElapsed()>0)) bmNotify(`Fortgesetzt bei Schritt ${BM.i+1}: ${BM.steps[BM.i].title}`,0);
  bmWake(); bmLoop();
  const b=$('bmStart'); if(b&&b.focus) b.focus();
}
/** Schliesst den Modus. Der Fortschritt bleibt gespeichert (ausser done=true: Brautag abgeschlossen). */
function closeBrewMode(finished=false){
  BM.open=false; clearTimeout(BM.loop); BM.loop=null;
  $('bm').hidden=true; document.body.classList.remove('bm-open');
  try{ if(BM.lock){ BM.lock.release(); BM.lock=null; } }catch(e){}
  if(!finished) bmSave();
  const b=$('bmOpen'); if(b&&b.focus) b.focus();
}

/** Verbindet die Knoepfe des Modus und die Tastatur (Esc schliesst, Pfeiltasten blaettern). */
function initBrewMode(){
  $('bmOpen').onclick=openBrewMode;
  $('bmClose').onclick=()=>closeBrewMode();
  $('bmStart').onclick=bmToggle;
  $('bmReset').onclick=bmResetTimer;
  $('bmPrev').onclick=()=>bmGo(BM.i-1);
  $('bmNext').onclick=bmNext;
  if(!document.addEventListener) return;
  document.addEventListener('keydown',e=>{
    if(!BM.open) return;
    if(e.key==='Escape') closeBrewMode();
    else if(e.key==='ArrowRight'&&e.target.tagName!=='INPUT') bmNext();
    else if(e.key==='ArrowLeft'&&e.target.tagName!=='INPUT') bmGo(BM.i-1);
  });
  document.addEventListener('visibilitychange',()=>{ if(BM.open&&document.visibilityState==='visible'){ bmWake(); bmTick(); } });
}
