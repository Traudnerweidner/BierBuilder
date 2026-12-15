// ============================================================
// js/ui/alpha.js
// Zweck:    Alphasaeure-Rechner im Braukasten.
// ============================================================
/**
 * Rechnet die Hopfenmenge um, wenn der Beutel einen anderen Alphawert hat als das Rezept:
 *   neue Menge = Menge * Alpha_Rezept / Alpha_Beutel   (gleiche Alphasaeure-Menge, gleiche Bittere)
 * Fuellt ausserdem die Auswahl der Hopfengaben, auf die der Wert angewendet werden kann. Die gewaehlte Gabe wird
 * als Objekt gemerkt (sel._hop), damit sie nach dem Loeschen einer anderen Gabe nicht auf eine falsche Zeile rutscht.
 */
function renderAlpha(){
  const g=+$('acG').value, a0=+$('acA0').value, a1=+$('acA1').value;
  if(g>0&&a0>0&&a1>0){
    const n=hopForAlpha(g,a0,a1), d=n-g;
    $('acOut').innerHTML=`Für gleiche Bittere: <b>${n.toFixed(1)} g</b> (${d>=0?'+':''}${d.toFixed(1)} g) · α-Gesamtmenge ${(g*a0/100).toFixed(2)} g`;
  } else $('acOut').innerHTML='';
  const sel=$('acSel'), prevHop=sel._hop&&state.hops.includes(sel._hop)?sel._hop:null;
  sel.innerHTML='';
  state.hops.forEach((h,i)=>sel.add(new Option(`${HOPS[h.id].n} · ${HOP_TYPES[h.type]||h.type}${h.type==='fwh'?'':` ${h.t} ${h.type==='dh'?'Tage':'min'}`} · ${h.g} g · α ${h.a} %`,i)));
  if(prevHop) sel.value=String(state.hops.indexOf(prevHop));
  const h=state.hops[+sel.value];
  sel._hop=h||null;
  $('acInfo').innerHTML=h&&h.type==='dh'?'<small>Dry Hop liefert keine IBU: hier wird nur der α-Wert gesetzt, die Menge bleibt.</small>':'';
}
