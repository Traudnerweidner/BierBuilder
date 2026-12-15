// ============================================================
// js/ui/a11y.js
// Zweck:    Barrierefreiheit: Beschriftungen mit Eingabefeldern verknuepfen, Tabs per Tastatur bedienen,
//           Bereiche als Tab-Panels kennzeichnen.
// ============================================================
/**
 * Verknuepft jedes <label> ohne for-Attribut mit dem direkt folgenden Eingabefeld (input/select/textarea mit id),
 * damit Screenreader die Beschriftung vorlesen und ein Klick auf die Beschriftung das Feld waehlt.
 * Labels, die ihr Feld selbst enthalten, bleiben unveraendert. Kann nach dynamischem Inhalt erneut laufen.
 */
function linkLabels(root){
  const r=root||document; if(!r.querySelectorAll) return;
  r.querySelectorAll('label').forEach(l=>{
    if(l.htmlFor||(l.querySelector&&l.querySelector('input,select,textarea'))) return;
    let n=l.nextElementSibling;
    while(n&&n.tagName==='SMALL') n=n.nextElementSibling;
    if(n&&/^(INPUT|SELECT|TEXTAREA)$/.test(n.tagName)&&n.id) l.htmlFor=n.id;
  });
}
/**
 * Tabs per Tastatur: Pfeil links/rechts, Pos1/Ende wechseln den Tab (WAI-ARIA Tabs-Muster).
 * Panels bekommen role="tabpanel" und aria-labelledby; der aktive Tab aria-selected="true" (siehe showTab).
 */
function initA11y(){
  const tabs=[...document.querySelectorAll('#tabs button')];
  tabs.forEach((b,i)=>{
    if(!b.id) b.id='tabbtn-'+b.dataset.tab;
    const p=$('tab-'+b.dataset.tab); if(p&&p.setAttribute){ p.setAttribute('role','tabpanel'); p.setAttribute('aria-labelledby',b.id); }
    b.addEventListener('keydown',e=>{
      let j=null;
      if(e.key==='ArrowRight') j=(i+1)%tabs.length; else if(e.key==='ArrowLeft') j=(i-1+tabs.length)%tabs.length;
      else if(e.key==='Home') j=0; else if(e.key==='End') j=tabs.length-1;
      if(j==null) return;
      e.preventDefault(); showTab(tabs[j].dataset.tab); tabs[j].focus();
    });
  });
  linkLabels();
}
