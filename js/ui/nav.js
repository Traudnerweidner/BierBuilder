// ============================================================
// js/ui/nav.js
// Zweck:    Navigation: Tabs der Kopfleiste umschalten, "Weiter"-Knoepfe, Kurzanzeige in der Leiste.
// Benoetigt: core/state.js, calc/fermentation.js (fermCalc), data/styles.js
// Aufbau:   Jeder Tab gehoert zu einem <section class="panel" id="tab-NAME"> in index.html.
//           Der aktive Tab wird in der Adresse (#NAME) und im localStorage gemerkt.
// ============================================================

/** Namen aller Tabs in der Reihenfolge des Brauablaufs. */
const TABS=['start','rezept','wasser','maischen','brautag','einkauf','braukasten','sudbuch'];

/**
 * Zeigt den Tab mit dem Namen id und blendet alle anderen aus.
 * Unbekannte Namen fuehren zum ersten Tab (Start). Der Tab wird in der Adresse und im localStorage gemerkt,
 * danach springt die Seite nach oben.
 */
function showTab(id){
  if(!TABS.includes(id)) id='start';
  document.querySelectorAll('.panel').forEach(p=>p.classList.toggle('active',p.id==='tab-'+id));
  document.querySelectorAll('#tabs button').forEach(b=>{
    const on=b.dataset.tab===id; b.classList.toggle('active',on);
    if(b.setAttribute){ b.setAttribute('aria-selected',on?'true':'false'); b.setAttribute('tabindex',on?'0':'-1'); }
  });
  try{ localStorage.setItem('bierapp-tab',id); }catch(e){}
  if(history.replaceState) history.replaceState(null,'','#'+id);
  window.scrollTo(0,0);
}

/** Kurzanzeige rechts in der Leiste: Stil, Stammwuerze und Alkohol des aktuellen Rezepts. */
function renderNav(){
  const el=$('navMini'); if(!el) return;
  const f=fermCalc();
  el.innerHTML=`${STYLES[state.style].n} &middot; <b>${(+$('og').value).toFixed(1)} &deg;P</b> &middot; <b>${f.abv.toFixed(1)} %</b>`;
}

/**
 * Haengt die Tab-Knoepfe und die "Weiter"-Knoepfe (data-go) an showTab und waehlt den Start-Tab:
 * zuerst aus der Adresse (#wasser), sonst den zuletzt benutzten, sonst "start".
 */
function initNav(){
  document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
  document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>showTab(b.dataset.go));
  let start=location.hash.replace('#','');
  if(!TABS.includes(start)){ try{ start=localStorage.getItem('bierapp-tab')||'start'; }catch(e){ start='start'; } }
  showTab(start);
  window.addEventListener('hashchange',()=>{ const id=location.hash.replace('#',''); if(TABS.includes(id)) showTab(id); });
}