// ============================================================
// js/data/yeast.js
// Zweck:    Hefen und welche Hefen/Gaerprofile zu welchem Stil passen.
// ============================================================
/**
 * Hefen.
 *   ty   'lager' (untergaerig) oder 'ale' (obergaerig) - bestimmt die Dosierung
 *   att  scheinbarer Vergaerungsgrad in % laut Hersteller (wird durch die Maischetemperatur angepasst)
 *   t    empfohlener Gaerbereich [min, max] in Grad C
 *   liq  true = Fluessighefe (Dosierung in Packungen/Zellen statt Gramm, Packung ca. YEAST_PACK_CELLS Mrd. Zellen)
 *   note optionaler Hinweis (z. B. Kveik, Sauerbier, Brettanomyces)
 * Vergaerungsgrade und Temperaturen sind Richtwerte nach Herstellerangaben (Mittelwerte), bitte Datenblatt pruefen.
 */
const YEASTS={
  w3470:{n:'Fermentis SafLager W-34/70',ty:'lager',att:82,t:[9,12]},
  s23:{n:'Fermentis SafLager S-23',ty:'lager',att:81,t:[9,13]},
  s189:{n:'Fermentis SafLager S-189',ty:'lager',att:80,t:[10,13]},
  diamond:{n:'Lallemand LalBrew Diamond Lager',ty:'lager',att:80,t:[10,15]},
  novalager:{n:'Lallemand LalBrew NovaLager',ty:'lager',att:82,t:[10,20]},
  us05:{n:'Fermentis SafAle US-05',ty:'ale',att:80,t:[16,20]},
  s04:{n:'Fermentis SafAle S-04',ty:'ale',att:75,t:[16,20]},
  nottingham:{n:'Lallemand LalBrew Nottingham',ty:'ale',att:80,t:[14,21]},
  wb06:{n:'Fermentis SafAle WB-06 (Weizen)',ty:'ale',att:86,t:[18,22]},
  verd:{n:'Lallemand Verdant IPA',ty:'ale',att:77,t:[18,22]},
  ne:{n:'Lallemand LalBrew New England',ty:'ale',att:75,t:[18,22]},
  k97:{n:'Fermentis SafAle K-97 (Kölsch/Alt)',ty:'ale',att:80,t:[15,20]},
  be134:{n:'Fermentis SafAle BE-134 (Saison)',ty:'ale',att:90,t:[18,28]},
  belle:{n:'Lallemand LalBrew Belle Saison',ty:'ale',att:90,t:[20,30]},
  be256:{n:'Fermentis SafAle BE-256 (Abbaye)',ty:'ale',att:84,t:[18,25]},
  t58:{n:'Fermentis SafAle T-58 (belgisch, würzig)',ty:'ale',att:72,t:[15,24]},
  abbaye:{n:'Lallemand LalBrew Abbaye',ty:'ale',att:80,t:[17,25]},
  wit:{n:'Lallemand LalBrew Wit',ty:'ale',att:77,t:[17,22]},
  voss:{n:'Lallemand LalBrew Voss (Kveik)',ty:'ale',att:79,t:[25,40],note:'Kveik: sehr warm vergären (30–40 °C), sauber und schnell (2–4 Tage).'},
  philly:{n:'Lallemand WildBrew Philly Sour',ty:'ale',att:82,t:[20,25],note:'Bildet Milchsäure und Alkohol zugleich – Sauerbier ohne Kettle Souring. Wenig Hopfen (unter ca. 10 IBU).'},
  wlp001:{n:'White Labs WLP001 California Ale (flüssig)',ty:'ale',att:76,t:[20,23],liq:true},
  wy1084:{n:'Wyeast 1084 Irish Ale (flüssig)',ty:'ale',att:73,t:[16,22],liq:true},
  wy1968:{n:'Wyeast 1968 London ESB (flüssig)',ty:'ale',att:69,t:[18,22],liq:true},
  wy1318:{n:'Wyeast 1318 London Ale III (flüssig)',ty:'ale',att:73,t:[18,23],liq:true},
  wlp029:{n:'White Labs WLP029 German Ale/Kölsch (flüssig)',ty:'ale',att:75,t:[18,21],liq:true},
  wy2565:{n:'Wyeast 2565 Kölsch (flüssig)',ty:'ale',att:75,t:[13,21],liq:true},
  wy3068:{n:'Wyeast 3068 Weihenstephan Weizen (flüssig)',ty:'ale',att:75,t:[18,24],liq:true},
  wy3944:{n:'Wyeast 3944 Belgian Witbier (flüssig)',ty:'ale',att:74,t:[16,24],liq:true},
  wy3711:{n:'Wyeast 3711 French Saison (flüssig)',ty:'ale',att:83,t:[18,25],liq:true},
  wy3787:{n:'Wyeast 3787 Trappist High Gravity (flüssig)',ty:'ale',att:76,t:[18,25],liq:true},
  wlp650:{n:'White Labs WLP650 Brettanomyces bruxellensis (flüssig)',ty:'ale',att:85,t:[18,28],liq:true,note:'Brettanomyces: Nachgärung über Monate, Stall-/Lederaromen. Eigene Schläuche/Gärbehälter verwenden.'},
  wy2000:{n:'Wyeast 2000 Budvar Lager (flüssig)',ty:'lager',att:73,t:[9,13],liq:true},
  wy2124:{n:'Wyeast 2124 Bohemian Lager (flüssig)',ty:'lager',att:75,t:[9,14],liq:true},
  wlp800:{n:'White Labs WLP800 Pilsner Lager (flüssig)',ty:'lager',att:74,t:[10,13],liq:true},
};
/** Zellzahl einer Fluessighefe-Packung in Mrd. (frisch). */
const YEAST_PACK_CELLS=100;
/** Gruppen fuer die Hefe-Auswahl ohne Stilvorgabe. */
const YEAST_GROUPS=[
  ['Untergärig (trocken)',['w3470','s23','s189','diamond','novalager']],
  ['Untergärig (flüssig)',['wy2000','wy2124','wlp800']],
  ['Obergärig (trocken)',['us05','s04','nottingham','verd','ne','k97','wb06','wit','be134','belle','be256','t58','abbaye','voss','philly']],
  ['Obergärig (flüssig)',['wlp001','wy1084','wy1968','wy1318','wlp029','wy2565','wy3068','wy3944','wy3711','wy3787','wlp650']],
];
/**
 * Gaer-Einstellungen pro Stil.
 *   p    Profil des Gaerplans: 'lager', 'weizen', 'neipa', 'ale_dh' (mit Dry Hop) oder 'ale'
 *   y    passende Hefen in Reihenfolge; die erste ist die Vorauswahl
 *   co2  Ziel-CO2 in g/l fuer die Abfuellung
 */
const FSTYLE={
  helles:{p:'lager',y:['w3470','s23','s189','diamond','wy2124'],co2:5.0}, pils:{p:'lager',y:['w3470','s23','s189','wy2000','wlp800','wy2124'],co2:5.2},
  maerzen:{p:'lager',y:['w3470','s189','s23','diamond'],co2:5.0}, dunkel:{p:'lager',y:['w3470','s189','s23','wy2124'],co2:5.0},
  schwarz:{p:'lager',y:['w3470','s23','s189'],co2:5.0}, weizen:{p:'weizen',y:['wb06','wy3068'],co2:7.0},
  pale:{p:'ale_dh',y:['us05','s04','verd','nottingham','wlp001'],co2:5.2}, neipa:{p:'neipa',y:['verd','ne','us05','wy1318','voss'],co2:4.5},
  irish:{p:'ale',y:['s04','us05','wy1084'],co2:4.5}, brown:{p:'ale',y:['s04','us05','wy1968'],co2:4.8}, stout:{p:'ale',y:['s04','us05','wy1084'],co2:4.0},
  kellerbier:{p:'lager',y:['s23','w3470','s189'],co2:4.4}, landbier:{p:'lager',y:['w3470','s23','s189'],co2:5.0},
  rauch:{p:'lager',y:['w3470','s23','s189'],co2:5.0}, bock:{p:'lager',y:['w3470','s23','wy2124'],co2:5.2},
  weizendunkel:{p:'weizen',y:['wb06','wy3068'],co2:7.0}, kolsch:{p:'ale',y:['k97','s04','us05','wlp029','wy2565'],co2:5.0},
  alt:{p:'ale',y:['k97','s04','wlp029'],co2:5.0}, wiener:{p:'lager',y:['w3470','s23','s189'],co2:5.0},
  ipa:{p:'ale_dh',y:['us05','verd','wlp001'],co2:5.0}, porter:{p:'ale',y:['s04','us05','wy1968'],co2:4.5},
  nepa:{p:'neipa',y:['verd','ne','us05','wy1318','voss'],co2:4.5},
  doppelbock:{p:'lager',y:['w3470','s23','wy2124'],co2:5.0},
  saison:{p:'ale',y:['belle','be134','wy3711','voss'],co2:6.5},
  witbier:{p:'weizen',y:['wit','wy3944','wb06'],co2:6.5},
  tripel:{p:'ale',y:['be256','wy3787','abbaye'],co2:7.0},
  berliner:{p:'ale',y:['philly','us05'],co2:6.5},
  gose:{p:'ale',y:['philly','us05'],co2:6.0},
  barleywine:{p:'ale',y:['us05','s04','wy1968'],co2:4.0},
  export:{p:'lager',y:['w3470','s23','s189','diamond'],co2:5.0},
  rotbier:{p:'lager',y:['w3470','s23','s189','wy2124'],co2:5.0},
  eigen:{p:'ale',y:['us05',...Object.keys(YEASTS).filter(k=>k!=='us05')],co2:5.0},
};
