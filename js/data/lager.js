// ============================================================
// js/data/lager.js
// Zweck:    Lager- und Reifezeiten pro Stil (werden im Gaerplan und in 'Bis zum Genuss' benutzt).
// ============================================================
/**
 * Lager-/Reifezeit pro Stil.
 *   d  Dauer [min, max] in Tagen
 *   t  Temperatur in Grad C
 *   n  Hinweis, was die Lagerung bewirkt
 * Lagerbiere lagern kalt VOR dem Abfuellen, obergaerige Biere reifen NACH dem Abfuellen in Flasche/Fass.
 */
const LAGER={
  helles:{d:[21,35],t:2,n:'Klärt und rundet das Bier ab.'},
  pils:{d:[28,42],t:1,n:'Längere Lagerung für klares, feines Pils.'},
  maerzen:{d:[35,56],t:2,n:'Reifung für runde Malzigkeit.'},
  dunkel:{d:[28,42],t:2,n:'Geschmack rundet sich ab.'},
  schwarz:{d:[28,42],t:2,n:'Röstaromen werden milder.'},
  weizen:{d:[7,14],t:12,n:'Flaschenreifung, dann kühl lagern.'},
  pale:{d:[7,14],t:4,n:'Frisch genießen, Hopfenaroma lässt nach.'},
  neipa:{d:[3,14],t:4,n:'So frisch wie möglich trinken (Hopfenaroma, Sauerstoff meiden).'},
  irish:{d:[14,21],t:10,n:'Reift und rundet in der Flasche.'},
  brown:{d:[14,28],t:10,n:'Reift und rundet in der Flasche.'},
  stout:{d:[21,28],t:12,n:'Röstaromen werden milder.'},
  kellerbier:{d:[21,35],t:4,n:'Naturtrüb, kühl und mild karbonisiert.'},
  landbier:{d:[21,35],t:2,n:'Für ein rundes, süffiges Bier.'},
  rauch:{d:[35,56],t:2,n:'Rauch wird milder und harmonischer.'},
  bock:{d:[56,84],t:1,n:'Lange Reife für ein rundes, starkes Bier.'},
  weizendunkel:{d:[7,14],t:12,n:'Flaschenreifung, dann kühl lagern.'},
  kolsch:{d:[14,28],t:2,n:'Kalte Reifung für klares, rundes Kölsch.'},
  alt:{d:[14,28],t:3,n:'Kalte Reifung für ein klares Altbier.'},
  wiener:{d:[28,42],t:2,n:'Lagerung für sauberen, runden Geschmack.'},
  ipa:{d:[7,14],t:4,n:'Frisch genießen.'},
  porter:{d:[14,28],t:10,n:'Reift und rundet in der Flasche.'},
  nepa:{d:[3,14],t:4,n:'So frisch wie möglich trinken (Hopfenaroma, Sauerstoff meiden).'},
  doppelbock:{d:[56,90],t:1,n:'Lange kalte Lagerung für ein rundes, starkes Bier.'},
  saison:{d:[14,28],t:10,n:'Reift in der Flasche, hohe Karbonisierung – druckfeste Flaschen verwenden.'},
  witbier:{d:[7,14],t:8,n:'Frisch genießen, Gewürzaroma lässt nach.'},
  tripel:{d:[28,56],t:12,n:'Reift in der Flasche, Alkohol wird runder. Druckfeste Flaschen verwenden.'},
  berliner:{d:[14,42],t:10,n:'Säure rundet sich ab.'},
  gose:{d:[14,28],t:6,n:'Frisch und spritzig genießen.'},
  barleywine:{d:[90,180],t:12,n:'Lange Reife über Monate, wird mit der Zeit runder.'},
  export:{d:[28,42],t:1,n:'Lagerung für ein klares, rundes Export.'},
  rotbier:{d:[28,42],t:2,n:'Rundet Malz- und Karamellnoten ab, die Farbe wird klar rubinrot.'},
  eigen:{d:[14,28],t:4,n:'Richtwert – je nach Bier anpassen.'},
};
