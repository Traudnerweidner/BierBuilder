// ============================================================
// js/features/tools.js
// Zweck:    Braukasten: zusaetzliche Hilfsrechner. Jeder Rechner liest seine Felder und schreibt das Ergebnis in sein Ausgabefeld.
// Neuer Rechner: HTML-Block in index.html (Bereich #tools) und ein Block in runTools() hier.
// ============================================================
/**
 * Rechnet alle Hilfsrechner neu. Enthalten:
 *  IBU-Einzelrechner (Tinseth), Hopfenalterung, Araeometer-Temperaturkorrektur, Refraktometer vergoren (Terrill),
 *  Alkohol und Vergaerungsgrad (Balling), Verduennen/Aufstaerken, Hefestarter, Einmaischtemperatur,
 *  Verdampfungsrate, Priming-Zucker, Karbonisierungsdruck, Farbumrechnung.
 * Bei unvollstaendigen Eingaben wird das Ergebnisfeld geleert.
 */
/**
 * Belegt einen Rechner mit Werten aus dem aktuellen Rezept vor (Knopf 'Werte aus dem Rezept uebernehmen', data-fill):
 *  ib IBU-Rechner, dl Verduennen, st Hefestarter, sk Einmaischtemperatur, ev Verdampfung, pm Priming, pd Fassdruck,
 *  ab Alkohol, rf Refraktometer. key 'all' = alle Rechner.
 */
function fillTool(key){
  const r=calc(), f=fermCalc(), m=mashPlan(), ci=carbInfo(), V=kettleVol(), og=r.og;
  const set=(id,v,d=1)=>{ const e=$(id); if(e&&isFinite(v)) e.value=Math.round(v*Math.pow(10,d))/Math.pow(10,d); };
  const F={
    ib:()=>{ set('ibV',V); set('ibP',og); },
    dl:()=>{ set('dlV',V); set('dlP2',og); },
    st:()=>{ set('stV',+$('vol').value); set('stP',og); const e=$('stR'); if(e) e.value=String(pitchRate(f.y)); },
    sk:()=>{ set('skK',r.totalKg,2); set('skL',m.vol.mashL); set('skT',m.first); },
    ev:()=>{ set('evT',m.boil,0); set('evV2',V); set('evV1',preBoilVol(V,m.boil)); },
    pm:()=>{ set('pmV',ci.bottleL); set('pmC',ci.co2g); set('pmT',ci.T); },
    pd:()=>{ set('pdV',ci.vols); },
    ab:()=>{ set('abO',og); set('abR',f.fgP); },
    rf:()=>{ set('rfBi',U.p2brix(og)); },
  };
  (key==='all'?Object.keys(F):[key]).forEach(k=>{ if(F[k]) F[k](); });
  runTools();
}
/** Verbindet die Knoepfe 'Werte aus dem Rezept uebernehmen' im Braukasten. */
function initToolFill(){ document.querySelectorAll('[data-fill]').forEach(b=>b.onclick=()=>fillTool(b.dataset.fill)); }
function runTools(){
  const n=id=>+$(id).value, out=(id,h)=>{ $(id).innerHTML=h; };
  const ok=(...v)=>v.every(x=>isFinite(x)&&x>0);

  { const g=n('ibG'),a=n('ibA'),t=n('ibT'),T=n('ibTemp'),v=n('ibV'),p=n('ibP');
    if(ok(g,a,v,p)&&t>=0&&isFinite(T)){
      const sg=plato2sg(p);
      const ibu=tinsethIbu(a,g,v,sg,t*wpFactor(T))*n('ibForm');
      out('ibOut',`<b>${ibu.toFixed(1)} IBU</b> (Tinseth) · ${(g/v).toFixed(2)} g/L`);
    } else out('ibOut',''); }

  { const a=n('haA'),m=n('haM'),k=n('haS');
    if(ok(a)&&m>=0){
      const f=alphaRemain(k,m);
      out('haOut',`α jetzt ca. <b>${(a*f).toFixed(1)} %</b> (Verlust ${((1-f)*100).toFixed(0)} %) · für gleiche Bittere ca. <b>${((1/f-1)*100).toFixed(0)} % mehr</b> Hopfen<br><small>Richtwerte: tatsächlicher Verlust hängt von Sorte, Verpackung und Sauerstoff ab. Beutelangabe (Erntejahr/α) hat Vorrang.</small>`);
    } else out('haOut',''); }

  { const s=n('fcS'),t=n('fcT'),c=n('fcC');
    if(ok(s)&&isFinite(t)&&isFinite(c)){
      const sg=hydroCorrect(s,t,c);
      out('fcOut',`Korrigiert: <b>SG ${sg.toFixed(3)}</b> = ${sg_to_plato(sg).toFixed(1)} °P (gemessen ${sg_to_plato(s).toFixed(1)} °P)`);
    } else out('fcOut',''); }

  { const wcf=n('rfW'), bi=n('rfBi')/wcf, bf=n('rfBf')/wcf;
    if(ok(wcf,bi)&&$('rfBf').value!==''&&isFinite(bf)&&bf>=0){
      const fg=terrillFg(bi,bf);
      const og=plato2sg(bi), abv=abvFromSg(og,fg);
      out('rfOut',`Stammwürze ${bi.toFixed(1)} °P (SG ${og.toFixed(3)}) · Restextrakt <b>SG ${fg.toFixed(3)}</b> (${sg_to_plato(fg).toFixed(1)} °P) · Alkohol ca. <b>${abv.toFixed(1)} % vol.</b> · scheinbarer Vergärungsgrad ${appAttSg(og,fg).toFixed(0)} %<br><small>Näherung nach Terrill; ±0,003 SG Abweichung sind normal. Für genaue Werte Aräometer nutzen.</small>`);
    } else out('rfOut',''); }

  { const oe=n('abO'), ae=n('abR');
    if(ok(oe)&&$('abR').value!==''&&isFinite(ae)&&ae>-5&&ae<oe){
      const {re,abw,abv}=balling(oe,ae);
      out('abOut',`Alkohol <b>${abv.toFixed(1)} % vol.</b> (${abw.toFixed(1)} Gew.-%) · scheinbarer Vergärungsgrad <b>${attPct(oe,ae).toFixed(0)} %</b> · wahrer Extrakt ${re.toFixed(1)} °P (wahrer VG ${attPct(oe,re).toFixed(0)} %)`);
    } else out('abOut',''); }

  { const v=n('dlV'), p1=n('dlP1'), p2=n('dlP2');
    if(ok(v,p1,p2)){
      if(Math.abs(p1-p2)<0.05) out('dlOut','Stammwürze passt bereits.');
      else if(p1>p2){
        const w=dilutionL(v,p1,p2);
        out('dlOut',`Verdünnen mit <b>${w.toFixed(2)} L</b> abgekochtem, kaltem Wasser → ${(v+w).toFixed(1)} L bei ${p2} °P<br><small>Prüfe ob dein Gärbehälter für die neue Menge reicht.</small>`);
      } else {
        const b=gravityBoostG(v,p1,p2);
        out('dlOut',`Aufstärken: <b>${b.dme.toFixed(0)} g</b> Trockenmalzextrakt oder <b>${b.sugar.toFixed(0)} g</b> Haushaltszucker (in heißem Wasser lösen, ggf. kurz aufkochen). Das Volumen wächst dabei leicht.`);
      }
    } else out('dlOut',''); }

  { const v=n('stV'),p=n('stP'),rate=n('stR'),c=n('stC'),age=n('stAge'),L=n('stL'),pl=n('stPl');
    if(ok(v,p,rate,c,L)&&age>=0){
      const need=cellsNeeded(rate,v,p), viab=yeastViability(age), start=c*viab;
      const {ext:dme,end}=starterGrowth(start,L,pl);
      out('stOut',`Benötigt: <b>${need.toFixed(0)} Mrd.</b> Zellen · Packung (Vitalität ca. ${(viab*100).toFixed(0)} %): ${start.toFixed(0)} Mrd.<br>
        Starter ${L} L (${dme.toFixed(0)} g Trockenmalzextrakt, ca. 1.040): ergibt ca. <b>${end.toFixed(0)} Mrd.</b> Zellen → <b class="${end>=need?'ok':'warn'}">${end>=need?'reicht':'reicht nicht'}</b>
        ${end<need?` (fehlen ${(need-end).toFixed(0)} Mrd., größeren Starter oder 2. Packung nehmen)`:''}<br>
        <small>Zellbedarf nach White/Zainasheff, Wachstum nach Braukaiser (Kai Troester): 1,4 Mrd. neue Zellen pro g Extrakt bis 1,4 Mrd./g Startdichte, darüber 2,33 − 0,67 × Startdichte; ohne Rührplatte halbiert. Trockenhefe braucht keinen Starter: direkt rehydrieren oder aufstreuen.</small>`);
    } else out('stOut',''); }

  { const k=n('skK'),L=n('skL'),T=n('skT'),M=n('skM');
    if(ok(k,L,T)&&isFinite(M)){
      const tw=strikeTemp(L/k,T,M);
      out('skOut',`Wasser auf <b>${tw.toFixed(1)} °C</b> erhitzen (${(L/k).toFixed(1)} L/kg)<br><small>${strikeHint(T,tw)}</small>`);
    } else out('skOut',''); }

  { const v1=n('evV1'),v2=n('evV2'),t=n('evT');
    if(ok(v1,v2,t)&&v1>v2){
      const rate=evapRate(v1,v2,t);
      out('evOut',`Verdampfung <b>${rate.toFixed(2)} L/h</b> (${(rate/v1*100).toFixed(1)} % pro Stunde) <button id="evApply" type="button">Für ${esc(deviceName())} übernehmen</button><br><small>Tipp: Wert bei heißer Würze messen. Das Volumen schrumpft beim Abkühlen um ca. 4 %. Den Wert kannst du für die Wasserplanung nutzen.</small>`);
      $('evApply').onclick=()=>{
        const [,,,[lo,hi]]=DEVICE_FIELDS.find(f=>f[0]==='evap');
        state.device.evap=Math.min(hi,Math.max(lo,Math.round(rate*10)/10));
        saveDevicePref(); saveCustomDevice(); renderDevice(); render();
      };
    } else out('evOut',''); }

  { const v=n('pmV'),c=n('pmC'),T=n('pmT'),f=n('pmS');
    if(ok(v,c,f)&&isFinite(T)){
      const resid=residualCo2(T), gl=primingSugarGl(c,T)*f;
      out('pmOut',`Restkohlensäure bei ${T} °C: ${resid.toFixed(1)} g/l · Zucker <b>${gl.toFixed(1)} g/l</b> = <b>${(gl*v).toFixed(0)} g</b> für ${v} L<br><small>In wenig kochendem Wasser lösen, abkühlen, vorsichtig unterrühren. Pro Flasche (${String(bottleSize()).replace('.',',')} L): ${(gl*bottleSize()).toFixed(1)} g.</small>`);
    } else out('pmOut',''); }

  { const T=n('pdT'),v=n('pdV');
    if(ok(v)&&isFinite(T)){
      const bar=barAt(v,T);
      out('pdOut',`Überdruck bei ${T} °C: <b>${bar.toFixed(2)} bar</b> (${U.bar2psi(bar).toFixed(1)} psi) · ${U.co2vol2g(v).toFixed(1)} g/l CO₂<br><small>Beim Spunden/Zwangskarbonisieren etwa 2–3 Tage Zeit einplanen.</small>`);
    } else out('pdOut',''); }

  { const v=n('coV'), u=$('coU').value;
    if(ok(v)){
      const srm=u==='srm'?v:(u==='ebc'?U.ebc2srm(v):U.lov2srm(v));
      out('coOut',`<b>${U.srm2ebc(srm).toFixed(1)} EBC</b> · ${srm.toFixed(1)} SRM · ${U.srm2lov(srm).toFixed(1)} °Lovibond`);
    } else out('coOut',''); }
}

