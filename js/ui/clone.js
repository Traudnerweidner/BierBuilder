// ============================================================
// js/ui/clone.js
// Zweck:    Karte "A · Nach Bierstil oder Vorbild-Bier" (Tab Start), Teil "Auf Zielwerte anpassen":
//           Vorbild-Bier suchen (setzt Stil + Zielwerte), Zielwerte, Rezeptvorschlag erzeugen, Ergebnisanzeige.
//           Die Stil-Auswahl (startStyle) und die Vorlagen-Knoepfe gehoeren zu ui/start.js.
// ============================================================

/** Typische Zielwerte eines Stils (Mitte der Bereiche): {abv, ebc, ibu}. */
function styleTargets(k){
  const mid=a=>(a[0]+a[1])/2;
  return {abv:Math.round(mid(ABV_RANGE[k])*10)/10, ebc:Math.round(mid(STYLES[k].ebc)), ibu:Math.round(mid(HOPSTYLE[k].ibu))};
}
/** Hinweistexte unter der Stil-Auswahl. */
const CLONE_HINT_DEFAULT='Bier aus der Liste wählen – Stil und Zielwerte werden dann automatisch gesetzt – oder direkt einen Bierstil.';
const CLONE_HINT_OWN='Dieses Bier ist nicht in der Liste: bitte den passenden Bierstil wählen. Die Zielwerte werden mit typischen Werten des Stils vorbelegt.';

/** Nach einem Stilwechsel (von Hand): leere Zielwert-Felder mit typischen Werten des Stils fuellen. */
function cloneStyleChanged(){
  const k=$('startStyle').value; if(!STYLES[k]) return;
  const t=styleTargets(k);
  [['cbAbv','abv'],['cbEbc','ebc'],['cbIbu','ibu']].forEach(([id,key])=>{ if($(id).value==='') $(id).value=t[key]; });
}

/** Richtet den Zielwert-Teil ein: Vorschlagsliste der Biere, Vorbild-Bier-Suche und Button. */
function initClone(){
  const dl=$('cbList');
  BEERS.forEach(b=>{ const o=document.createElement('option'); o.value=b.n; dl.appendChild(o); });

  // Bekanntes Bier: Stil fest aus der Bierliste (nicht waehlbar), Zielwerte vorbelegen (bleiben editierbar).
  // Anderer Name: Stil wieder waehlbar; Werte, die vom Listen-Bier stammten, werden geleert.
  $('cbName').oninput=()=>{
    const q=$('cbName').value.trim().toLowerCase(), sel=$('startStyle');
    const b=BEERS.find(x=>x.n.toLowerCase()===q);
    if(b){
      sel.value=b.style; sel.disabled=true; sel._auto=true;
      $('cbAbv').value=b.abv; $('cbEbc').value=b.ebc; $('cbIbu').value=b.ibu;
      $('cbStyleHint').textContent=`Stil automatisch aus der Bierliste: ${STYLES[b.style].n}. Die Zielwerte unten kannst du anpassen.`;
      if(typeof renderStartTemplates==='function') renderStartTemplates();
      return;
    }
    if(sel._auto){
      sel._auto=false; sel.disabled=false; sel.value='';
      ['cbAbv','cbEbc','cbIbu'].forEach(id=>{ $(id).value=''; });
      if(typeof renderStartTemplates==='function') renderStartTemplates();
    }
    $('cbStyleHint').textContent=q?CLONE_HINT_OWN:CLONE_HINT_DEFAULT;
  };

  $('cbGo').onclick=()=>{
    const style=$('startStyle').value, abv=+$('cbAbv').value, ebc=+$('cbEbc').value, ibu=+$('cbIbu').value;
    if(!STYLES[style]){ $('cbOut').innerHTML='<p class="bad">Bitte einen Bierstil wählen (oder ein Bier aus der Liste – dann wird der Stil automatisch gesetzt).</p>'; return; }
    if(!(abv>0&&ebc>0&&ibu>0)){ $('cbOut').innerHTML='<p class="bad">Bitte Alkohol, Farbe und Bittere eintragen.</p>'; return; }
    if(!confirmReplace()) return;
    const named=$('cbName').value.trim();
    const b={name:named||'Eigene Zielwerte',style,abv,ebc,ibu};
    const r=buildClone(b);
    $('cbOut').innerHTML=`<p><b>Vorschlag für ${esc(b.name)}</b> (Stil ${esc(STYLES[b.style].n)}) wurde in die App übernommen.</p>
      <table><thead><tr><th></th><th>Ziel</th><th>Vorschlag</th></tr></thead><tbody>
        <tr><td>Alkohol</td><td>${b.abv} %</td><td>${r.abv.toFixed(1)} %</td></tr>
        <tr><td>Stammwürze</td><td>–</td><td>${r.og.toFixed(1)} °P</td></tr>
        <tr><td>Farbe</td><td>${b.ebc} EBC</td><td>${r.ebc.toFixed(0)} EBC</td></tr>
        <tr><td>Bittere</td><td>${b.ibu} IBU</td><td>${r.ibu.toFixed(0)} IBU</td></tr>
      </tbody></table>
      ${r.adj.length?`<p>Farbanpassung über: ${r.adj.map(a=>`<b>${esc(MALTS[a.id].n)}</b> ${a.pct.toFixed(1)} %`).join(', ')} der Schüttung.</p>`:''}
      ${r.notes.map(n=>`<p class="warn">&#9888; ${esc(n)}</p>`).join('')}
      <p class="note"><small>${named?'Das ist ein Vorschlag nach Stil und Zielwerten, kein Originalrezept der Brauerei. Die Werte der Biere sind Näherungen. ':''}Schüttung und Hopfen des Vorschlags findest du im Tab „Rezept“.</small></p>`;
    setOrigin(named?`Nachbau „${named}“ (${STYLES[b.style].n})`:`eigenen Zielwerten (${STYLES[b.style].n})`);
    markBaseline();
    $('cbNext').style.display='';
  };
}
