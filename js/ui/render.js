// ============================================================
// js/ui/render.js
// Zweck:    Haupt-Renderfunktion. Wird nach JEDER Aenderung aufgerufen.
// ============================================================
/**
 * Berechnet das Rezept (calc) und zeichnet alle Abschnitte neu. Hopfenmengen werden dabei NICHT veraendert;
 * die Abweichung von der Ziel-Bittere erscheint nur als Hinweis in der Hopfentabelle (renderHops).
 * Reihenfolge: Schuettung -> Alpha-Rechner -> Hopfen -> Hefe -> Zusaetze -> Wasser -> Gaerung -> Maischen-Karte
 * -> Brautag-Ablauf -> Einheiten -> Einkaufsliste -> Kurzanzeige der Navigation -> Entwurf speichern.
 */
function render(){
  const s=STYLES[state.style], r=calc();
  renderGrist(r,s);
  renderStyleNote();
  renderAlpha();
  renderHops(); renderAroma(); renderYeast(); renderAdds(); renderWater(); renderFerm(); renderMashEdit(); renderMash(); renderUnits(); renderStock(); renderShop(); renderNav();
  if(typeof saveDraft==='function') saveDraft();
}
