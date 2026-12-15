// ============================================================
// js/data/water.js
// Zweck:    Wasser-Daten: Ionen, Salze, Stilziele, Malz-pH und Konstanten fuer die pH-Schaetzung.
// Nuernberg: Analysewerte der N-ERGIE (Trinkwasser-Analysewerte, Proben Feb./Apr. 2026), vier Versorgungsgebiete.
//           Neue Analyse? Werte in NBG_ZONES ersetzen und das Datum in NBG_DATE anpassen.
// ============================================================
/** Reihenfolge der Ionen: Calcium, Magnesium, Natrium, Chlorid, Sulfat, Hydrogencarbonat. */
const ION_KEYS=['ca','mg','na','cl','so4','hco3'];
/** Anzeigenamen der Ionen fuer die Eingabefelder. */
const ION_LBL={ca:'Calcium Ca',mg:'Magnesium Mg',na:'Natrium Na',cl:'Chlorid Cl',so4:'Sulfat SO4',hco3:'Hydrogencarbonat HCO3'};
/** Stand der N-ERGIE-Analyse (Anzeige). */
const NBG_DATE='2026';
/**
 * Leitungswasser Nuernberg in mg/l nach Versorgungsgebiet (N-ERGIE, Messstellen laut Analyse):
 *   Nord    Netz 3N, Dresdener Str. 1          Zentral Netz 1Z, Hohe Zone, Paniersplatz 37
 *   Sued    Netz 1S, Bauhof Katzwang            Ost     Netz 3O, Birnthon
 */
const NBG_ZONES={
  zentral:{z:'Zentral',ca:61,mg:22,na:9.1,cl:20,so4:18,hco3:251},
  nord:{z:'Nord',ca:58,mg:14,na:14,cl:30,so4:25,hco3:204},
  sued:{z:'Süd',ca:62,mg:18,na:9.3,cl:17,so4:20,hco3:256},
  ost:{z:'Ost',ca:55,mg:8,na:14,cl:31,so4:29,hco3:156},
};
/** Standard-Ausgangswasser: Nuernberg Zentral. */
const NBG=(({z,...ions})=>ions)(NBG_ZONES.zentral);
/**
 * Braualze. Pro Salz steht, wie viel mg/l eines Ions 1 g Salz in 1 Liter Wasser bringt.
 * Beispiel: 1 g Gips pro Liter = 232,8 mg/l Calcium + 557,7 mg/l Sulfat.
 */
const SALTS={
  gyps:{n:'Gips CaSO4·2H2O',ca:232.8,so4:557.7},
  cacl2:{n:'Calciumchlorid CaCl2·2H2O',ca:272.6,cl:482.3},
  epsom:{n:'Bittersalz MgSO4·7H2O',mg:98.6,so4:389.6},
  mgcl2:{n:'Magnesiumchlorid MgCl2·6H2O',mg:119.6,cl:348.8},
  nacl:{n:'Kochsalz NaCl',na:393.4,cl:606.6},
  nahco3:{n:'Natron NaHCO3',na:273.7,hco3:726.0},
  caco3:{n:'Kalk CaCO3 (löst sich schlecht)',ca:400.4,hco3:1219.3},
  caoh2:{n:'Kalkhydrat Ca(OH)2',ca:540.9,hco3:1647.2},
};
/**
 * Saeuren fuer Maische und Nachguss. meq = Saeure in mEq pro ml (bei Maische-pH ca. 5,4:
 * Milchsaeure voll dissoziiert, Phosphorsaeure praktisch nur die erste Stufe).
 */
const ACIDS={
  lac80:{n:'Milchsäure 80 %',meq:10.66},
  phos10:{n:'Phosphorsäure 10 %',meq:1.07},
  phos75:{n:'Phosphorsäure 75 %',meq:12.0},
  phos85:{n:'Phosphorsäure 85 %',meq:14.6},
};
/**
 * Wasserprofile als Vorlage fuer das Ausgangswasser (mg/l). Historische Brauwasser sind Richtwerte aus der
 * Brauliteratur; die echten Werte schwanken stark und das heutige Leitungswasser dieser Staedte ist oft anders.
 * cur: true = aktuelle Messwerte (kein Hinweis "historisch").
 */
const WATER_PROFILES={
  nbg:{n:`Nürnberg Zentral (N-ERGIE ${NBG_DATE})`,cur:true,...NBG},
  nbg_nord:{n:`Nürnberg Nord (N-ERGIE ${NBG_DATE})`,cur:true,...(({z,...i})=>i)(NBG_ZONES.nord)},
  nbg_sued:{n:`Nürnberg Süd (N-ERGIE ${NBG_DATE})`,cur:true,...(({z,...i})=>i)(NBG_ZONES.sued)},
  nbg_ost:{n:`Nürnberg Ost (N-ERGIE ${NBG_DATE})`,cur:true,...(({z,...i})=>i)(NBG_ZONES.ost)},
  // Adelsdorf: Trinkwasseranalyse (Auszug). HCO3 aus Saeurekapazitaet KS4,3 = 4,71 mmol/l * 61,02 = 287 mg/l.
  adelsdorf:{n:'Adelsdorf',cur:true,ca:43.4,mg:19.9,na:77.4,cl:31.5,so4:67.8,hco3:287},
  ro:{n:'Osmose-/destilliertes Wasser',cur:true,ca:0,mg:0,na:0,cl:0,so4:0,hco3:0},
  muenchen:{n:'München (historisch)',ca:77,mg:17,na:4,cl:8,so4:18,hco3:295},
  pilsen:{n:'Pilsen (sehr weich)',ca:7,mg:3,na:2,cl:5,so4:5,hco3:15},
  dortmund:{n:'Dortmund',ca:225,mg:40,na:60,cl:60,so4:120,hco3:220},
  wien:{n:'Wien',ca:200,mg:60,na:8,cl:12,so4:125,hco3:120},
  burton:{n:'Burton upon Trent',ca:295,mg:45,na:55,cl:25,so4:725,hco3:300},
  london:{n:'London',ca:52,mg:32,na:86,cl:34,so4:32,hco3:104},
  dublin:{n:'Dublin',ca:118,mg:4,na:12,cl:19,so4:54,hco3:319},
  edinburgh:{n:'Edinburgh',ca:125,mg:25,na:55,cl:65,so4:140,hco3:225},
};
/**
 * Wasserziele pro Stil in mg/l: ca (Calcium), so4 (Sulfat), cl (Chlorid), hco3 (maximal erlaubtes Hydrogencarbonat)
 * und ph (Ziel-Maische-pH).
 */
const WSTYLE={
  helles:{ca:60,so4:30,cl:50,hco3:60,ph:5.4}, pils:{ca:50,so4:50,cl:40,hco3:50,ph:5.4},
  maerzen:{ca:70,so4:40,cl:70,hco3:80,ph:5.4}, dunkel:{ca:70,so4:30,cl:60,hco3:120,ph:5.45},
  schwarz:{ca:70,so4:60,cl:50,hco3:150,ph:5.5}, weizen:{ca:60,so4:40,cl:60,hco3:100,ph:5.4},
  pale:{ca:100,so4:150,cl:60,hco3:80,ph:5.35}, neipa:{ca:120,so4:80,cl:150,hco3:80,ph:5.3},
  irish:{ca:80,so4:70,cl:70,hco3:120,ph:5.4}, brown:{ca:80,so4:80,cl:70,hco3:120,ph:5.45},
  stout:{ca:80,so4:50,cl:100,hco3:150,ph:5.5},
  kellerbier:{ca:70,so4:40,cl:70,hco3:90,ph:5.4}, landbier:{ca:60,so4:40,cl:55,hco3:70,ph:5.4},
  rauch:{ca:70,so4:40,cl:60,hco3:100,ph:5.4}, bock:{ca:70,so4:40,cl:70,hco3:100,ph:5.4},
  weizendunkel:{ca:60,so4:40,cl:60,hco3:120,ph:5.5}, kolsch:{ca:60,so4:60,cl:50,hco3:70,ph:5.4},
  alt:{ca:70,so4:80,cl:60,hco3:100,ph:5.45}, wiener:{ca:70,so4:40,cl:60,hco3:90,ph:5.4},
  ipa:{ca:100,so4:250,cl:60,hco3:60,ph:5.3}, porter:{ca:80,so4:70,cl:70,hco3:140,ph:5.5},
  nepa:{ca:100,so4:80,cl:140,hco3:60,ph:5.3},
  doppelbock:{ca:70,so4:40,cl:70,hco3:120,ph:5.45}, saison:{ca:60,so4:80,cl:50,hco3:80,ph:5.35},
  witbier:{ca:50,so4:40,cl:60,hco3:80,ph:5.4}, tripel:{ca:50,so4:50,cl:50,hco3:60,ph:5.35},
  berliner:{ca:50,so4:30,cl:40,hco3:50,ph:5.3}, gose:{ca:50,so4:30,cl:60,hco3:50,ph:5.3},
  barleywine:{ca:80,so4:120,cl:70,hco3:100,ph:5.4}, export:{ca:90,so4:100,cl:70,hco3:100,ph:5.4},
  rotbier:{ca:70,so4:40,cl:70,hco3:110,ph:5.45},
  eigen:{ca:60,so4:60,cl:60,hco3:80,ph:5.4},
};
/** Maische-pH der einzelnen Malze in destilliertem Wasser (Richtwerte, Hersteller-Datenblatt ist genauer). */
const MALT_PH={pils:5.8,pale:5.75,wiener:5.7,muench:5.6,weizen:5.9,carapils:5.45,carahell:5.1,caramuench:4.8,
  melano:5.3,hafer:6.0,gerstfl:6.0,sauer:5.75,choc:4.6,carafa:4.5,roest:4.4,rauch:5.8,weizdunkel:5.75,
  maris:5.75,muenchhell:5.65,roggen:5.8,dinkel:5.85,weizfl:6.0,maisfl:6.0,carared:5.0,caraamber:4.9,
  caramuench1:4.9,caramuench3:4.75,caraaroma:4.6,biscuit:5.2,amber:5.2,brown:5.0,carafa3:4.4,farbmalz:4.4,
  bohempils:5.8,bohemdunkel:5.6,carafa1spec:4.6,carafa1:4.6,carafa2:4.5,carafa3normal:4.4};
/**
 * Konstanten der pH-Schaetzung:
 *   BUF         Pufferkapazitaet der Maische in mEq pro kg Malz und pH-Einheit
 *   ACID_SAUER  Saeure pro kg Sauermalz (ca. 2 % Milchsaeure) in mEq
 *   ACID_LAC    Saeure pro ml Milchsaeure 80 % in mEq
 */
const BUF=25, ACID_SAUER=222, ACID_LAC=10.66;
/**
 * Wasser-Zustand: Leitungswasser-Werte (ca, mg, ...) plus
 *   ro     Anteil Osmosewasser in %
 *   ph     Ziel-Maische-pH
 *   lac    zusaetzliche Saeure in ml (Art: acid)
 *   acid   Saeure fuer Maische und Nachguss (Schluessel in ACIDS)
 *   salts  Salzmengen in g fuer das gesamte Brauwasser
 */
state.water={...NBG,ro:0,ph:5.4,lac:0,acid:'lac80',salts:Object.fromEntries(Object.keys(SALTS).map(k=>[k,0]))};
