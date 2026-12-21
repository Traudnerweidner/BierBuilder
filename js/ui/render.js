// ============================================================
// js/ui/render.js
// Zweck:    Haupt-Renderfunktion. Wird nach JEDER Aenderung aufgerufen.
// ============================================================
/** Normalisiert verlassene Zentralfelder, ohne das gerade bearbeitete Feld zu unterbrechen. */
function normalizeRecipeFields(){
  [['og',0,OG_MAX,0],['vol',0,1000,0],['loss',0,50,0],['wpTemp',0,100,0]].forEach(([id,min,max,fallback])=>{
    const el=$(id); if(el&&document.activeElement!==el) normalizeInput(id,min,max,fallback);
  });
}
/**
 * Berechnet das Rezept (calc) und zeichnet alle Abschnitte neu. Hopfenmengen werden dabei NICHT veraendert;
 * die Abweichung von der Ziel-Bittere erscheint nur als Hinweis in der Hopfentabelle (renderHops).
 * Reihenfolge: Schuettung -> Alpha-Rechner -> Hopfen -> Hefe -> Zusaetze -> Wasser -> Gaerung -> Maischen-Karte
 * -> Brautag-Ablauf -> Einheiten -> Einkaufsliste -> Kurzanzeige der Navigation -> Entwurf speichern.
 */
function render(){
  normalizeRecipeFields();
  const s=STYLES[state.style], r=calc();
  renderGrist(r,s);
  renderStyleNote();
  renderAlpha();
  renderHops(); renderAroma(); renderYeast(); renderAdds(); renderWater(); renderFerm(); renderMashEdit(); renderMash(); renderUnits(); renderStock(); renderShop(); renderNav();
  if(typeof saveDraft==='function') saveDraft();
}
