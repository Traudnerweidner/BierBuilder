// ============================================================
// js/ui/water.js
// Zweck:    Zeichnet den Wasser-Abschnitt (Ionen, Salze, pH, Saeure-Empfehlung, Expertenmodus).
// ============================================================
/**
 * Zeigt das Brauwasser-Profil gegen das Stilziel, Restalkalitaet, Cl:SO4-Verhaeltnis, geschaetzten Maische-pH
 * und die Saeure-Empfehlung (Sauermalz/Milchsaeure) samt Warnungen. Eingabefelder werden nur aktualisiert,
 * wenn sie nicht gerade den Fokus haben (sonst wuerde das Tippen unterbrochen).
 * Expertenmodus: zeigt den Saeurebeitrag jedes Malzes relativ zu Pale-Ale-Malz (pH 5,75).
 */
function renderWater(){
  const W=state.water, c=waterCalc(), t=WSTYLE[state.style], an=esc(c.acid.n);
  const setv=(id,val)=>{ const e=$(id); if(document.activeElement!==e) e.value=val; };
  ION_KEYS.forEach(k=>setv('w_'+k,W[k])); Object.keys(SALTS).forEach(k=>setv('s_'+k,W.salts[k]||0));
  setv('wRO',W.ro); setv('wPH',W.ph); setv('wLac',W.lac); setv('wAcid',ACIDS[W.acid]?W.acid:'lac80');
  { const l=$('wLacLbl'); if(l) l.textContent=`${c.acid.n} zusätzlich in die Maische (ml)`; }
  const dph=c.ph==null?0:Math.abs(c.ph-W.ph), phCls=c.ph==null?'':(dph<=0.1?'ok':(dph<=0.25?'warn':'bad'));
  const ratio=c.ion.so4>0?c.ion.cl/c.ion.so4:99;
  const w=[];
  if(c.ion.ca<40) w.push('Calcium unter ca. 40 mg/l: mit Gips/CaCl2 anheben.');
  if(c.ion.mg>30) w.push('Magnesium über 30 mg/l: kann herb-bitter wirken.');
  if(c.ion.na>100) w.push('Natrium über 100 mg/l: kann salzig wirken.');
  if(c.ion.so4+c.ion.cl>350) w.push('Sulfat + Chlorid sehr hoch: Geschmack wird schnell scharf.');
  if((W.salts.caco3||0)>0) w.push('Kalk (CaCO3) löst sich in Wasser kaum – am besten direkt in die Maische geben. Die Wirkung ist oft geringer als berechnet.');
  if(c.lacAdd>0.2) w.push(`Sauermalz ist bei 5 % der Schüttung gedeckelt, der Rest wird als ${c.acid.n} vorgeschlagen. Besser mehr Osmosewasser verschneiden.`);
  if(c.ph!=null&&c.ph<W.ph-0.15) w.push('Der Maische-pH liegt unter dem Ziel (z. B. viele Röstmalze bei weichem Wasser): mit Natron, Kalkhydrat oder Kalk anheben.');
  $('wOut').innerHTML=`
    <div class="tbl"><table><thead><tr><th>mg/l</th>${ION_KEYS.map(k=>`<th>${k.toUpperCase()}</th>`).join('')}</tr></thead>
      <tbody><tr><td>Brauwasser</td>${ION_KEYS.map(k=>`<td>${fmt(c.ion[k],0)}</td>`).join('')}</tr>
      <tr><td>Stilziel</td><td>${t.ca}</td><td>–</td><td>–</td><td>${t.cl}</td><td>${t.so4}</td><td>≤ ${t.hco3}</td></tr></tbody></table></div>
    <p>Wasser gesamt <b>${fmt(c.vol.totalL)} L</b> (Hauptguss ${fmt(c.vol.mashL)} L, Nachguss ${fmt(c.vol.spargeL)} L) ·
       Restalkalität ${fmt(c.ra,2)} mEq/l (${fmt(raDh(c.ra),1)} °dH) · Cl:SO4 = ${fmt(ratio,2)} ${ratio>1.3?'(malzbetont/rund)':ratio<0.7?'(hopfenbetont/trocken)':'(ausgewogen)'}</p>
    <p>Geschätzter Maische-pH: <b class="${phCls}">${c.ph==null?'–':fmt(c.ph,2)}</b> (Ziel ${W.ph}; Malz-Basis-pH ${fmt(c.di,2)})<br>
       Sauermalz in der Schüttung: ${fmt(c.sauerKg*1000,0)} g</p>
    <p><b>Empfehlung Säure:</b>
      ${c.sauerAdd*1000+c.lacAdd<1?'keine zusätzliche Säure nötig':
        `zusätzlich <b>${fmt(c.sauerAdd*1000,0)} g Sauermalz</b> (${fmt(c.sauerAdd/c.kg*100,1)} %)${c.lacAdd>0.2?` + <b>${fmt(c.lacAdd,1)} ml ${an}</b>`:''}`}
      ${c.sauerAdd>0?'<button id="wApplySauer" type="button">Sauermalz in Schüttung übernehmen</button>':''}<br>
      Nachguss: ca. <b>${fmt(c.spargeLac,1)} ml</b> ${an} auf ${fmt(c.vol.spargeL)} L (Ziel pH ≤ 6,0 – messen!)</p>
    ${w.map(x=>`<p class="warn">⚠ ${x}</p>`).join('')}`;
  const b=$('wApplySauer');
  if(b) b.onclick=()=>{
    const pct=Math.round((c.sauerKg+c.sauerAdd)/c.kg*1000)/10;
    const kgS=Math.round((c.sauerKg+c.sauerAdd)*1000)/1000;
    const i=state.grist.findIndex(g=>g.id==='sauer');
    state.grist=state.grist.filter((g,j)=>g.id!=='sauer'||j===i);
    if(i>=0){ const g=state.grist.find(x=>x.id==='sauer'); g.pct=pct; g.kg=kgS; } else state.grist.push({id:'sauer',pct,kg:kgS});
    render();
  };
  const ex=$('wExpertOut');
  if($('wExpert').checked){
    ex.innerHTML=`<div class="tbl"><table><thead><tr><th>Malz</th><th>Basis-pH</th><th>kg</th><th>Säurebeitrag (mEq)</th><th>≈ Sauermalz (g)</th><th>≈ ${an} (ml)</th></tr></thead><tbody>`+
      c.r.parts.filter(p=>p.g.id!=='sauer').map(p=>{
        const meq=maltAcidMeq(p.g.id,p.kg);
        return `<tr><td>${MALTS[p.g.id].n}</td><td>${MALT_PH[p.g.id]}</td><td>${fmt(p.kg,2)}</td><td>${fmt(meq,0)}</td><td>${fmt(meq/ACID_SAUER*1000,0)}</td><td>${fmt(meq/c.acid.meq,1)}</td></tr>`;}).join('')+
      `</tbody></table></div><small>Positive Werte säuern die Maische an (Röst-/Karamellmalze), negative machen sie alkalischer (Hafer, Weizen). Die Spalten zeigen, wie viel Sauermalz bzw. Säure dieselbe pH-Wirkung hätte.</small>`;
  } else ex.innerHTML='';
}
/** Schluessel im localStorage fuer eigene Wasserprofile. */
const WATER_STORE='bierapp-wasser';
/** Liest die eigenen Wasserprofile {id: {n, ca, mg, ...}} (ungueltige Eintraege werden verworfen). */
function loadOwnWater(){
  try{
    const o=JSON.parse(localStorage.getItem(WATER_STORE)); if(!o||typeof o!=='object'||Array.isArray(o)) return {};
    const r={};
    Object.entries(o).slice(0,50).forEach(([k,v])=>{
      if(!/^w[a-z0-9]+$/.test(k)||!v||typeof v!=='object') return;
      const p={n:String(v.n||'Eigenes Profil').slice(0,40)};
      ION_KEYS.forEach(i=>{ const n=+v[i]; p[i]=isFinite(n)?Math.min(5000,Math.max(0,n)):0; });
      r[k]=p;
    });
    return r;
  }catch(e){ return {}; }
}
/** Speichert die eigenen Wasserprofile. */
function saveOwnWater(o){ try{ localStorage.setItem(WATER_STORE,JSON.stringify(o)); return true; }catch(e){ alert('Speichern nicht möglich (Browser-Speicher voll oder gesperrt).'); return false; } }
/** Fuellt die Profil-Auswahl: Vorlagen und eigene Profile. */
function renderWaterProfiles(sel){
  const s=$('wProfile'); if(!s) return;
  s.innerHTML='';
  const group=(label,items)=>{ if(!items.length) return; const og=document.createElement('optgroup'); og.label=label; items.forEach(([k,p])=>og.appendChild(new Option(p.n,k))); s.appendChild(og); };
  group('Vorlagen',Object.entries(WATER_PROFILES));
  group('Eigene Profile',Object.entries(loadOwnWater()));
  if(sel) s.value=sel;
}
/** Laedt ein Wasserprofil (Vorlage oder eigenes) als Ausgangswasser. */
function applyWaterProfile(id){
  const p=WATER_PROFILES[id]||loadOwnWater()[id]; if(!p) return false;
  ION_KEYS.forEach(k=>{ state.water[k]=+p[k]||0; });
  $('wProfileInfo').textContent=`Geladen: ${p.n}.${WATER_PROFILES[id]&&!WATER_PROFILES[id].cur?' Historische Richtwerte aus der Brauliteratur – echte Werte schwanken stark.':''}`;
  render(); return true;
}
/** Verbindet Saeure-Auswahl und Wasserprofile (Laden, als eigenes speichern, loeschen). */
function initWaterUi(){
  const a=$('wAcid'); if(a){ a.innerHTML=''; Object.entries(ACIDS).forEach(([k,x])=>a.add(new Option(x.n,k))); a.onchange=e=>{ state.water.acid=ACIDS[e.target.value]?e.target.value:'lac80'; render(); }; }
  renderWaterProfiles('nbg');
  $('wProfileLoad').onclick=()=>applyWaterProfile($('wProfile').value);
  $('wProfileSave').onclick=()=>{
    const n=($('wProfileName').value||'').trim().slice(0,40); if(!n){ alert('Bitte einen Namen für das Wasserprofil eingeben.'); return; }
    const o=loadOwnWater(); let id=Object.keys(o).find(k=>o[k].n===n);
    if(id&&!confirm(`Wasserprofil „${n}“ überschreiben?`)) return;
    if(!id) id='w'+Date.now().toString(36);
    o[id]={n}; ION_KEYS.forEach(k=>{ o[id][k]=+state.water[k]||0; });
    if(saveOwnWater(o)){ renderWaterProfiles(id); $('wProfileInfo').textContent=`Gespeichert: ${n}.`; }
  };
  $('wProfileDel').onclick=()=>{
    const id=$('wProfile').value, o=loadOwnWater();
    if(!o[id]){ alert('Vorlagen können nicht gelöscht werden – nur eigene Profile.'); return; }
    if(!confirm(`Wasserprofil „${o[id].n}“ löschen?`)) return;
    delete o[id]; if(saveOwnWater(o)) renderWaterProfiles('nbg');
  };
}

