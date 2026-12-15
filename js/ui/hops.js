// ============================================================
// js/ui/hops.js
// Zweck:    Zeichnet die Hopfentabelle und die IBU-Zusammenfassung.
// ============================================================
/**
 * Baut die Hopfentabelle (Alpha, Typ, Form, Zeit, Gramm, IBU pro Gabe) und die Zusammenfassung
 * (Gesamt-IBU, BU:GU-Verhaeltnis, g/L). Aenderungen in den Feldern schreiben in state.hops
 * und loesen render() aus. Die Mengen bleiben, wie eingegeben; weicht die Bittere vom Ziel ab, erscheint
 * ein Hinweis mit der passenden Menge fuer die Bittergabe (bitterHint) und einem Knopf zum Uebernehmen.
 * Typen: Vorderwuerze (fwh), Kochen, Whirlpool, Dry Hop (HOP_TYPES); Formen: Pellets, Dolden, Cryo (HOP_FORMS).
 */
/** Hinweistext zur Ziel-Bittere ('' wenn das Ziel getroffen ist oder es keines gibt). */
function bitterHint(tot){
  if(isNoStyle(state.style)&&!(state.ibuTarget>0)) return '';
  const s=bitterSuggestion(), target=targetIbu();
  if(!s||Math.abs(tot-target)<1.5) return '';
  const src=state.ibuTarget>0?'dein Ziel':'Mitte des Stilbereichs', n=esc(HOPS[state.hops[s.i].id].n);
  if(s.g===0&&tot>target) return `Zusatzinfo: Auch ohne die Bittergabe ${n} liegt die Bittere über ${target.toFixed(0)} IBU (${src}) – dafür Aroma- oder Whirlpoolgaben verringern.`;
  if(Math.abs(s.g-s.now)<1) return '';
  return `Zusatzinfo: Für ${target.toFixed(0)} IBU (${src}) bräuchte die Bittergabe ${n} ca. <b>${s.g} g</b> statt ${s.now} g. `+
    `<button id="bitterApply" type="button" class="link-btn">Menge übernehmen</button>`;
}
function renderHops(){
  const {v,sg}=hopVols(), hs=HOPSTYLE[state.style], none=isNoStyle(state.style);
  const tot=totalIbu(), bugu=buGu(tot,sg);
  const cls=none?'':(tot>=hs.ibu[0]&&tot<=hs.ibu[1]?'ok':(tot<hs.ibu[0]?'warn':'bad'));
  const bal=bugu<0.4?'malzbetont':(bugu<=0.7?'ausgewogen':'hopfenbetont');
  const gtot=Math.round(state.hops.reduce((a,h)=>a+h.g,0)*10)/10;
  const boil=boilMinutes(), autoB=autoBoilMinutes(), bEl=$('boilMin');
  if(bEl&&document.activeElement!==bEl){ bEl.value=state.boil!=null?boil:''; bEl.placeholder=String(autoB); }
  const long=state.hops.filter(hopTooLong);
  $('boilInfo').innerHTML=(state.boil!=null
      ?`Eigene Kochzeit <b>${boil} min</b> (Vorschlag ${autoB} min) <button id="boilReset" type="button">Vorschlag verwenden</button>`
      :`Kochzeit <b>${boil} min</b> (Vorschlag${autoB===90?': viel Pilsner Malz, 90 min treiben DMS aus':''}) – Feld überschreiben für eine eigene Kochzeit.`)+
    (long.length?`<br><b class="warn">${long.map(h=>esc(HOPS[h.id].n)+' '+h.t+' min').join(', ')}: länger als die Kochzeit – zählt als Gabe zum Kochbeginn (${boil} min).</b>`:'');
  { const b=$('boilReset'); if(b) b.onclick=()=>{ state.boil=null; render(); }; }
  const hint=state.hops.length?bitterHint(tot):'';
  $('ibuSummary').innerHTML=!state.hops.length?'Noch keine Hopfengaben – unten unter „Hopfen hinzufügen“ die erste Gabe anlegen.'
    :`Gesamt: <b class="${cls}">${tot.toFixed(0)} IBU</b>${none?'':` (Stil ${hs.ibu[0]}–${hs.ibu[1]})`} · BU:GU ${bugu.toFixed(2)} (${bal}) · Hopfen gesamt ${gtot} g (${(gtot/Math.max(0.1,+$('vol').value||0)).toFixed(1)} g/L)${state.noChill?' · No-Chill':''}`+
      (hint?`<br><small>${hint}</small>`:'');
  { const b=$('bitterApply'); if(b&&hint.includes('bitterApply')) onPress(b,()=>{ autoBitter(); render(); }); }
  const tb=$('hops'); tb.innerHTML='';
  state.hops.forEach((h,i)=>{
    const tr=document.createElement('tr'), n=esc(HOPS[h.id].n), form=hopForm(h);
    tr.innerHTML=`<td>${n}</td>
      <td><input data-f="a" type="number" step="0.1" min="0.1" max="30" value="${h.a}" aria-label="Alphasäure ${n} in %"></td>
      <td><select data-f="type" aria-label="Art der Gabe ${n}">${Object.entries(HOP_TYPES).map(([k,t])=>`<option value="${k}"${k===h.type?' selected':''}>${t}</option>`).join('')}</select></td>
      <td><select data-f="form" aria-label="Form ${n}">${Object.entries(HOP_FORMS).map(([k,f])=>`<option value="${k}"${k===form?' selected':''}>${f.n}</option>`).join('')}</select></td>
      <td>${h.type==='fwh'?'<small>ganze Kochzeit</small>':`<input data-f="t" type="number" min="0" value="${h.t}" aria-label="Zeit ${n}"> <small>${h.type==='dh'?'Tage':'min'}</small>${hopTooLong(h)?' <b class="warn">&gt; Kochzeit</b>':''}`}</td>
      <td><input data-f="g" type="number" min="0" value="${h.g}" aria-label="Menge ${n} in g"></td>
      <td><b>${ibuOne(h,sg,v).toFixed(1)}</b></td><td><button type="button" aria-label="Hopfengabe ${n} löschen">✕</button></td>`;
    tr.querySelectorAll('[data-f]').forEach(el=>el.onchange=()=>{
      const f=el.dataset.f;
      if(f==='type'){
        const was=h.type; h.type=el.value;
        if(h.type==='dh'&&was!=='dh') h.t=4;
        else if(was==='dh'&&h.type!=='dh') h.t=h.type==='wp'?20:10;
        if(h.type==='fwh') h.t=boilMinutes();
      } else if(f==='form') h.form=HOP_FORMS[el.value]?el.value:'pellet';
      else if(f==='a') h.a=Math.min(30,Math.max(0.1,+el.value||h.a));
      else h[f]=Math.max(0,+el.value||0);
      render();
    });
    onPress(tr.querySelector('button'),()=>undoable(`Hopfengabe ${HOPS[h.id].n} gelöscht`,()=>{ state.hops.splice(i,1); render(); }));
    tb.appendChild(tr);
  });
}
