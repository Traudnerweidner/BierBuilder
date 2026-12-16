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
    // Handy: Tab-Zeile ist seitlich wischbar, den aktiven Tab ins Bild holen
    if(on && b.scrollIntoView) b.scrollIntoView({block:'nearest',inline:'nearest'});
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
  initNavHide();
  window.addEventListener('hashchange',()=>{ const id=location.hash.replace('#',''); if(TABS.includes(id)) showTab(id); });
}

/**
 * Entscheidet, ob die Kopfleiste beim Scrollen versteckt werden soll.
 * y: aktuelle Scrollposition, last: vorige, barH: Hoehe der Leiste.
 * Ergebnis: true = verstecken (nach unten gescrollt), false = zeigen (nach oben gescrollt
 * oder ganz oben), null = nichts aendern (kleine Bewegung, z. B. Zittern beim Wischen).
 */
function navHideDecision(y,last,barH){
  if(y<=barH) return false;
  if(y>last+8) return true;
  if(y<last-8) return false;
  return null;
}

/**
 * Handy: Kopfleiste beim Runterscrollen ausblenden, beim Hochscrollen wieder zeigen.
 * Die Klasse wirkt nur in schmalen Fenstern (siehe style.css), am Desktop bleibt die Leiste stehen.
 * Bekommt ein Element in der Leiste den Fokus (Tastatur), wird sie sofort gezeigt.
 */
function initNavHide(){
  const bar=document.querySelector('.topbar'); if(!bar) return;
  let last=window.scrollY||0, ticking=false;
  const set=hide=>bar.classList.toggle('nav-hidden',hide);
  window.addEventListener('scroll',()=>{
    if(ticking) return; ticking=true;
    requestAnimationFrame(()=>{
      ticking=false;
      const y=Math.max(0,window.scrollY||0);
      const d=navHideDecision(y,last,bar.offsetHeight||0);
      if(d!==null){ set(d); last=y; }
    });
  },{passive:true});
  bar.addEventListener('focusin',()=>set(false));
}
