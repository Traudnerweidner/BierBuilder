// ============================================================
// js/ui/mash-edit.js
// Zweck:    Karte 'Maischen': Rasten bearbeiten mit Info zum Vergaerungsgrad und Temperaturkurve.
// ============================================================
/** Liefert die bearbeitbare Rastenliste. Beim ersten Aendern wird der Stil-Vorschlag kopiert (state.mash). */
function ownRests(){ if(!state.mash||!state.mash.length) state.mash=MASH[state.style].map(r=>r.slice()); return state.mash; }
/**
 * Zeichnet die Rastentabelle (Name, Grad C, Minuten) mit Loeschen-Knopf, die Info zur Haupt-Verzuckerungsrast
 * (trocken/ausgewogen/vollmundig, angepasster Vergaerungsgrad, Alkohol, Einmaischtemperatur) und die Kurve.
 * Aenderungen werden mit onchange uebernommen und loesen render() aus.
 */
function renderMashEdit(){
  const rests=getRests(), tb=$('mashEdit'); tb.innerHTML='';
  rests.forEach((r,i)=>{
    const tr=document.createElement('tr');
    tr.innerHTML=`<td><input data-f="n" type="text" style="width:100%;min-width:150px" value="${esc(r[2])}" aria-label="Name der Rast ${i+1}"></td>
      <td><input data-f="T" type="number" min="30" max="80" step="0.5" value="${r[0]}" aria-label="Temperatur Rast ${i+1} in °C"></td>
      <td><input data-f="m" type="number" min="0" step="1" value="${r[1]}" aria-label="Dauer Rast ${i+1} in Minuten"></td>
      <td>${rests.length>1?`<button type="button" aria-label="Rast ${i+1} löschen">✕</button>`:''}</td>`;
    tr.querySelectorAll('[data-f]').forEach(el=>el.onchange=()=>{
      const rr=ownRests(), f=el.dataset.f;
      if(f==='n') rr[i][2]=el.value;
      else if(f==='T') rr[i][0]=Math.min(80,Math.max(30,+el.value||rr[i][0]));
      else rr[i][1]=Math.max(0,+el.value||0);
      render();
    });
    const b=tr.querySelector('button'); if(b) onPress(b,()=>undoable(`Rast „${r[2]}“ gelöscht`,()=>{ ownRests().splice(i,1); render(); }));
    tb.appendChild(tr);
  });
  const f=fermCalc(), t=effMashTemp(), m=mashPlan();
  const ch=t==null?'':(t<=64?'trocken, hoher Vergärungsgrad':(t<=67?'ausgewogen':'vollmundig, malzig, restsüß'));
  const d=f.att-f.y.att;
  $('mashInfo').innerHTML=`<p>Wirksame Verzuckerungstemperatur: <b>${t==null?'–':t.toFixed(1).replace('.',',')+' °C'}</b> ${ch?`(${ch})`:''} → scheinbarer Vergärungsgrad ca. <b>${f.att.toFixed(0)} %</b> (Hefe ${f.y.att} %${Math.abs(d)>=0.05?`, ${d>0?'+':''}${d.toFixed(1).replace('.',',')} durchs Maischen`:''}), Alkohol ca. <b>${f.abv.toFixed(1)} % vol.</b><br>
    Einmaischen: Formel ${m.strike.toFixed(1)} °C · ${strikeHint(m.first,m.strike)} · Maischedauer ca. ${Math.round(mashSeries(m.rests).total)} min</p>
    <small>Die wirksame Temperatur ist das Mittel aller Rasten zwischen 58 und 73 °C, gewichtet nach ihrer Dauer. Die Herstellerangabe der Hefe gilt für ca. 66,5 °C; pro °C darunter wird das Bier etwas trockener (+0,75 Prozentpunkte), darüber vollmundiger.
      Richtwerte: 62–64 °C trockener (Beta-Amylase), 65–67 °C ausgewogen, 68–70 °C vollmundiger (Alpha-Amylase). Eigene Rasten werden mit dem Rezept gespeichert.</small>`;
  $('mashChart').innerHTML=svgMash(rests);
}

