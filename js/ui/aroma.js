// ============================================================
// js/ui/aroma.js
// Zweck:    Karte 'Hopfenaroma (Schaetzung)': Hopfenoel im Bier, Aromaprofil und Vergleich mit typischen Stilen.
// Benoetigt: data/hops.js (HOP_OIL, AROMA_CATS), calc/hops.js (hopAroma, oilReference)
// ============================================================
/** Beschreibt das Aromaprofil in Worten, z. B. 'vor allem tropisch-fruchtig und zitrusartig, dazu harzig/Kiefer'. */
function aromaWords(profile){
  const top=profile.filter(p=>p[1]>=0.08).slice(0,4).map(p=>AROMA_CATS[p[0]]);
  if(!top.length) return '';
  if(top.length===1) return `vor allem ${top[0]}`;
  const main=top.slice(0,2).join(' und '), rest=top.slice(2);
  return `vor allem ${main}${rest.length?`, dazu ${rest.join(' und ')}`:''}`;
}
/** Zeichnet die Aroma-Karte. */
function renderAroma(){
  const out=$('aromaOut'); if(!out) return;
  const a=hopAroma(), ref=oilReference(), v=a.ulL;
  const rows=[...ref.map(r=>({n:r.n,ulL:r.ulL,level:r.level,own:false})),{n:'Dein Rezept',ulL:v,level:a.level,own:true}].sort((x,y)=>x.ulL-y.ulL);
  const max=Math.max(1,...rows.map(r=>r.ulL));
  const bar=(val,own)=>`<span class="oilbar${own?' own':''}" style="width:${Math.max(2,Math.round(val/max*100))}%"></span>`;
  const prof=a.profile.slice(0,6);
  const words=aromaWords(a.profile);
  const contrib=a.parts.filter(p=>p.ul>0).sort((x,y)=>y.ul-x.ul).slice(0,6);
  const L=Math.max(0.1,+$('vol').value||0);
  out.innerHTML=!state.hops.length?'<small>Noch keine Hopfengaben.</small>':`
    <p>Hopfenöl-Index: <b>${v<10?v.toFixed(1):v.toFixed(0)} µl/L</b> → <b>${a.level.n}</b>${words?`, ${esc(words)}`:''}.</p>
    ${prof.length?`<div class="aroma-prof">${prof.map(([k,s])=>`<div><span>${esc(AROMA_CATS[k])}</span><span class="oilbar" style="width:${Math.round(s*100)}%"></span><small>${Math.round(s*100)} %</small></div>`).join('')}</div>`:''}
    ${contrib.length?`<p><small>Größte Beiträge: ${contrib.map(p=>`${esc(HOPS[p.h.id].n)} (${HOP_TYPES[p.h.type]}) ${(p.ul/L).toFixed(p.ul/L<10?1:0)} µl/L`).join(' · ')}</small></p>`:''}
    <h4 style="margin:.6rem 0 .2rem">Vergleich mit typischen Bierstilen</h4>
    <div class="tbl"><table class="oil-cmp"><thead><tr><th>Bier</th><th>Hopfenöl-Index</th><th></th><th>Einordnung</th></tr></thead><tbody>
      ${rows.map(r=>`<tr${r.own?' class="own"':''}><td>${r.own?'<b>Dein Rezept</b>':esc(r.n)}</td><td>${r.ulL<10?r.ulL.toFixed(1):r.ulL.toFixed(0)} µl/L</td><td style="width:40%">${bar(r.ulL,r.own)}</td><td><small>${r.level.n}</small></td></tr>`).join('')}
    </tbody></table></div>
    <p class="note-box"><small><b>Ungenau – nur zum Vergleichen!</b> Der Index ist ein Modellwert und keine Messung. Er schätzt aus dem typischen Ölgehalt der Sorte,
      der Menge und dem Zeitpunkt der Gabe, wie viel Hopfenöl im Bier ankommt (Kochen verdampft fast alles, kühler Whirlpool und Dry Hop erhalten am meisten).
      Ölgehalt je Ernte (±30 %), Lagerung, Hefe, Kontaktzeit und Temperatur verändern das Ergebnis stark – echte Werte können um den Faktor 2–3 abweichen.
      Die Aroma-Begriffe sind typische Sortenbeschreibungen, keine Vorhersage des Geschmacks. Die Vergleichswerte stammen aus den Standard-Hopfenplänen der App.</small></p>`;
}
