// ============================================================
// js/core/state.js
// Zweck:    Kurzform fuer getElementById und der zentrale Zustand der App.
// Benoetigt: nichts (wird als Erstes geladen).
// Genutzt von: praktisch allen anderen Dateien.
// ============================================================
/**
 * Kurzform fuer document.getElementById.
 * Beispiel: $('og') liefert das Eingabefeld der Stammwuerze.
 */
const $ = id => document.getElementById(id);
/**
 * Verbindet einen Knopf in einer Tabelle, die bei jeder Aenderung neu gezeichnet wird.
 * Problem: Wer ein Feld aendert und direkt auf den Knopf klickt, loest beim Druecken der Maustaste das
 * change-Ereignis des Feldes aus -> render() baut die Tabelle neu -> der Klick kommt nie an.
 * Loesung: Aktion schon beim Druecken (mousedown) ausfuehren, vorher die offene Eingabe uebernehmen (blur).
 * Tastatur (Enter/Leertaste) loest weiterhin ueber click aus (detail === 0).
 */
function onPress(btn,fn){
  btn.onmousedown=e=>{
    if(e.button!==0) return;
    e.preventDefault();
    const a=document.activeElement; if(a&&a!==btn&&a.blur) a.blur();
    fn();
  };
  btn.onclick=e=>{ if(e.detail===0) fn(); };
}
/**
 * Zentraler Zustand der App. Alles, was nicht direkt in einem Eingabefeld steht, liegt hier.
 * Jede Aenderung ruft anschliessend render() auf (js/ui/render.js).
 *
 *   style      Schluessel des gewaehlten Bierstils, z. B. 'helles'
 *   grist      Schuettung: [{id: Malz-Schluessel, pct: Anteil %, kg: Menge (nur im freien Modus), min/max: typischer Bereich}]
 *              Das erste Element ist immer das Basismalz (bekommt im Stil-Modus den Rest auf 100 %).
 *   hops       Hopfengaben: [{id, a: Alphasaeure %, type: 'fwh'|'boil'|'wp'|'dh', t: Minuten (bzw. Tage bei dh), g: Gramm, form}]
 *              Die Mengen bleiben immer, wie eingegeben (keine automatische Anpassung).
 *   yeast      Index der gewaehlten Hefe in der Liste des Stils (FSTYLE[style].y)
 *   fTemp      Gaertemperatur in Grad C (null = Standardwert der Hefe)
 *   fCo2       Ziel-CO2 in g/l (Karbonisierung)
 *   fStyle     Stil, fuer den fTemp/fCo2 zuletzt gesetzt wurden (erkennt Stilwechsel)
 *   lagerDays  eigene Lagerzeit in Tagen (null = Vorschlag des Stils)
 *   mash       eigene Maischerasten [[Grad C, Minuten, Name]] (null = Vorschlag des Stils)
 *   ibuTarget  eigene Ziel-Bittere in IBU (null = Mitte des Stilbereichs), gesetzt von 'Bier nachbrauen'
 *   boil       eigene Kochzeit in Minuten (null = Vorschlag: 90 bei viel Pilsner Malz, sonst 60)
 *   free       true = freie Malzmenge, false = Stil-Modus (Stammwuerze bestimmt die Malzmenge)
 *   adds       Zusaetze (Zucker, Frucht, Gewuerze ...): [{id: Schluessel in ADJUNCTS, g: Gramm, when: 'boil'|'ferm'|'bottle', t: Minuten bzw. Tag}]
 *   noChill    true = Wuerze kuehlt langsam ohne Kuehler ab (No-Chill), mehr Bittere aus spaeten Gaben
 *   brewDate   Brautag als 'JJJJ-MM-TT' (fuer Datumsangaben im Gaerplan und den Kalender-Export), null = heute
 * Spaeter kommen hinzu: state.water (js/data/water.js) und state.shopDone (js/features/shop.js).
 */
const state = {style:'helles', grist:[], hops:[], adds:[], yeast:0, fTemp:null, fCo2:null, fStyle:null, lagerDays:null, mash:null, ibuTarget:null, boil:null, noChill:false, brewDate:null};

