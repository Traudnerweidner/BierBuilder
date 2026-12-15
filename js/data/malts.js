// ============================================================
// js/data/malts.js
// Zweck:    Datenbank der Malze. Neue Malze hier eintragen (und MALT_PH in data/water.js sowie MALT_GROUPS unten ergaenzen).
// ============================================================
/**
 * Malzdatenbank. Schluessel = interne ID.
 *   n    Anzeigename
 *   ebc  Farbe des Malzes in EBC
 *   y    Extraktausbeute in % (Feinschrot, Trockensubstanz)
 *   max  empfohlener Hoechstanteil an der Schuettung in %
 */
const MALTS = {
  pils:{n:'Pilsner Malz',ebc:3.5,y:81,max:100}, pale:{n:'Pale Ale Malz',ebc:7,y:80,max:100},
  wiener:{n:'Wiener Malz',ebc:9,y:80,max:100}, muench:{n:'Münchner Malz Typ II (dunkel)',ebc:20,y:79,max:100},
  weizen:{n:'Weizenmalz hell',ebc:4,y:82,max:70}, carapils:{n:'Carapils / Dextrinmalz',ebc:5,y:72,max:10},
  carahell:{n:'Carahell',ebc:25,y:75,max:15}, caramuench:{n:'Caramünch II',ebc:120,y:74,max:15},
  melano:{n:'Melanoidinmalz',ebc:70,y:77,max:15}, hafer:{n:'Haferflocken',ebc:2,y:70,max:25},
  gerstfl:{n:'Gerstenflocken',ebc:3,y:70,max:20}, sauer:{n:'Sauermalz',ebc:5,y:70,max:5},
  choc:{n:'Schokoladenmalz',ebc:900,y:68,max:10}, carafa:{n:'Carafa Special II (entspelzt)',ebc:1150,y:68,max:5},
  roest:{n:'Röstgerste',ebc:1300,y:65,max:10},
  rauch:{n:'Rauchmalz (Buche)',ebc:5,y:80,max:100}, weizdunkel:{n:'Dunkles Weizenmalz',ebc:17,y:80,max:70},
  maris:{n:'Maris Otter',ebc:6,y:81,max:100}, muenchhell:{n:'Münchner Malz Typ I (hell)',ebc:15,y:80,max:100},
  roggen:{n:'Roggenmalz',ebc:6,y:80,max:50}, dinkel:{n:'Dinkelmalz',ebc:4,y:81,max:60},
  weizfl:{n:'Weizenflocken (Rohfrucht)',ebc:3,y:75,max:50}, maisfl:{n:'Maisflocken',ebc:1.5,y:80,max:30},
  carared:{n:'Carared',ebc:50,y:75,max:20}, caraamber:{n:'Caraamber',ebc:70,y:75,max:20},
  caramuench1:{n:'Caramünch I',ebc:90,y:74,max:15}, caramuench3:{n:'Caramünch III',ebc:150,y:73,max:15},
  caraaroma:{n:'Caraaroma',ebc:400,y:72,max:15}, biscuit:{n:'Biscuitmalz',ebc:50,y:75,max:15},
  amber:{n:'Amber Malz',ebc:60,y:75,max:20}, brown:{n:'Brown Malt',ebc:150,y:70,max:10},
  carafa3:{n:'Carafa Special III (entspelzt)',ebc:1400,y:68,max:5}, farbmalz:{n:'Farbmalz (Black Malt)',ebc:1400,y:65,max:5},
  bohempils:{n:'Böhmisches Tennenmalz (Pilsner)',ebc:4,y:80,max:100}, bohemdunkel:{n:'Böhmisches Tennenmalz dunkel',ebc:17,y:79,max:100},
  carafa1spec:{n:'Carafa Special I (entspelzt)',ebc:900,y:68,max:5},
  carafa1:{n:'Carafa I',ebc:900,y:68,max:5}, carafa2:{n:'Carafa II',ebc:1150,y:68,max:5},
  carafa3normal:{n:'Carafa III',ebc:1400,y:68,max:5},
};
/** Gruppen fuer die Malz-Auswahlliste. Innerhalb einer Gruppe wird nach EBC sortiert. Neue Malze hier einer Gruppe zuordnen. */
const MALT_GROUPS = [
  ['Basismalze', ['pils','bohempils','pale','maris','wiener','muenchhell','muench','bohemdunkel','rauch']],
  ['Weizen, Roggen, Dinkel', ['weizen','weizdunkel','roggen','dinkel']],
  ['Flocken', ['maisfl','hafer','gerstfl','weizfl']],
  ['Karamellmalze', ['carapils','carahell','carared','caraamber','caramuench1','caramuench','caramuench3','caraaroma']],
  ['Spezialmalze', ['sauer','biscuit','melano','amber','brown']],
  ['Röstmalze', ['choc','carafa1','carafa1spec','carafa2','carafa','carafa3normal','carafa3','roest','farbmalz']],
];
