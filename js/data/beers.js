// ============================================================
// js/data/beers.js
// Zweck:    Kleine Liste bekannter kommerzieller Biere als Ausgangspunkt fuer "Bier nachbrauen".
// WICHTIG:  Alle Werte sind NAEHERUNGEN (Alkohol meist laut Etikett, Farbe und Bittere grob geschaetzt).
//           Sie sind nicht vom Hersteller bestaetigt. Bei Bedarf in den Feldern der App korrigieren.
// ============================================================

/**
 * Liste der Biere.
 *   n      Name (Brauerei + Bier), erscheint in der Suche
 *   style  Schluessel eines Stils aus data/styles.js
 *   abv    Alkohol in % vol.
 *   ebc    Farbe in EBC (geschaetzt)
 *   ibu    Bittere in IBU (geschaetzt)
 */
const BEERS=[
  {n:'Augustiner Lagerbier Hell',style:'helles',abv:5.2,ebc:8,ibu:20},
  {n:'Augustiner Edelstoff',style:'export',abv:5.6,ebc:9,ibu:22},
  {n:'Spaten Münchner Hell',style:'helles',abv:5.2,ebc:8,ibu:20},
  {n:'Paulaner Münchner Hell',style:'helles',abv:4.9,ebc:8,ibu:20},
  {n:'Tegernseer Hell',style:'helles',abv:4.8,ebc:8,ibu:20},
  {n:'Bitburger Premium Pils',style:'pils',abv:4.8,ebc:6,ibu:28},
  {n:'Jever Pilsener',style:'pils',abv:4.9,ebc:6,ibu:40},
  {n:'Krombacher Pils',style:'pils',abv:4.8,ebc:6,ibu:28},
  {n:'Veltins Pilsener',style:'pils',abv:4.8,ebc:6,ibu:30},
  {n:'Pilsner Urquell',style:'pils',abv:4.4,ebc:8,ibu:40},
  {n:'Weihenstephaner Hefeweissbier',style:'weizen',abv:5.4,ebc:12,ibu:14},
  {n:'Erdinger Weißbier',style:'weizen',abv:5.3,ebc:11,ibu:14},
  {n:'Franziskaner Hefe-Weißbier',style:'weizen',abv:5.0,ebc:10,ibu:12},
  {n:'Weihenstephaner Hefeweissbier Dunkel',style:'weizendunkel',abv:5.3,ebc:40,ibu:14},
  {n:'Augustiner Dunkel',style:'dunkel',abv:5.6,ebc:40,ibu:22},
  {n:'Köstritzer Schwarzbier',style:'schwarz',abv:4.8,ebc:55,ibu:24},
  {n:'Paulaner Oktoberfest Bier',style:'maerzen',abv:6.0,ebc:14,ibu:20},
  {n:'Ayinger Oktoberfest-Märzen',style:'maerzen',abv:5.8,ebc:25,ibu:22},
  {n:'Aecht Schlenkerla Rauchbier Märzen',style:'rauch',abv:5.1,ebc:35,ibu:25},
  {n:'Spezial Rauchbier Märzen',style:'rauch',abv:4.7,ebc:30,ibu:22},
  {n:'Ayinger Celebrator',style:'doppelbock',abv:6.7,ebc:50,ibu:25},
  {n:'Hofbräu Maibock',style:'bock',abv:7.2,ebc:15,ibu:28},
  {n:'Früh Kölsch',style:'kolsch',abv:4.8,ebc:7,ibu:22},
  {n:'Gaffel Kölsch',style:'kolsch',abv:4.8,ebc:7,ibu:22},
  {n:'Uerige Alt',style:'alt',abv:4.7,ebc:30,ibu:45},
  {n:'Diebels Alt',style:'alt',abv:4.9,ebc:30,ibu:30},
  {n:'Brooklyn Lager',style:'wiener',abv:5.2,ebc:20,ibu:33},
  {n:'Samuel Adams Boston Lager',style:'wiener',abv:5.0,ebc:18,ibu:30},
  {n:'Mönchshof Kellerbier',style:'kellerbier',abv:5.4,ebc:20,ibu:25},
  {n:'Mahr\'s Bräu Ungespundet',style:'kellerbier',abv:5.2,ebc:17,ibu:22},
  {n:'Sierra Nevada Pale Ale',style:'pale',abv:5.6,ebc:23,ibu:38},
  {n:'Founders All Day IPA',style:'pale',abv:4.7,ebc:8,ibu:42},
  {n:'BrewDog Punk IPA',style:'ipa',abv:5.4,ebc:15,ibu:35},
  {n:'Stone IPA',style:'ipa',abv:6.9,ebc:18,ibu:71},
  {n:'Sierra Nevada Torpedo Extra IPA',style:'ipa',abv:7.2,ebc:20,ibu:65},
  {n:'Tree House Julius',style:'neipa',abv:6.8,ebc:8,ibu:40},
  {n:'Guinness Draught',style:'stout',abv:4.2,ebc:80,ibu:40},
  {n:'Guinness Extra Stout',style:'stout',abv:5.6,ebc:80,ibu:45},
  {n:'Guinness Foreign Extra Stout',style:'stout',abv:7.5,ebc:90,ibu:50},
  {n:'Guinness Blonde',style:'helles',abv:4.5,ebc:8,ibu:15},
  {n:'Hop House 13 Lager',style:'helles',abv:5.0,ebc:8,ibu:22},
  {n:'Samuel Smith Taddy Porter',style:'porter',abv:5.0,ebc:60,ibu:30},
  {n:'Smithwick\'s Red Ale',style:'irish',abv:4.5,ebc:25,ibu:20},
  {n:'Newcastle Brown Ale',style:'brown',abv:4.7,ebc:35,ibu:25}
];
