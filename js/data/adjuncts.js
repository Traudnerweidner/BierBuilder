// ============================================================
// js/data/adjuncts.js
// Zweck:    Zucker, unvergaerbare Zusaetze, Malzextrakt, Frucht, Gewuerze und Hilfsmittel.
// Neue Zusaetze hier in ADJUNCTS und in einer Gruppe von ADJUNCT_GROUPS eintragen.
// ============================================================
/**
 * Zusaetze. Schluessel = interne ID.
 *   n     Anzeigename
 *   ext   Extrakt in % des Gewichts (wie Malzausbeute, aber ohne Sudhausausbeute: kommt komplett in die Wuerze).
 *         0 = liefert keinen Extrakt (Gewuerze, Hilfsmittel).
 *   f     Vergaerbarkeit als scheinbarer Vergaerungsgrad dieses Extrakts (0..1). Zucker 1, Laktose 0.
 *         null = wie die Malzwuerze (Vergaerungsgrad der Hefe), z. B. Malzextrakt.
 *   ebc   Farbe in EBC (fliesst wie ein Malz in die Farbe ein)
 *   when  uebliche Zugabe: 'boil' (Kochen, Minuten vor Ende), 'ferm' (Gaerung, Tag), 'bottle' (beim Abfuellen)
 *   t     uebliche Zeit dazu (Minuten bzw. Tag)
 *   dose  typische Dosierung [min, max] in g pro Liter (nur Hinweis)
 *   hint  kurzer Hinweis zur Verwendung
 * Fruchtwerte sind grobe Mittelwerte (Zuckergehalt schwankt mit Sorte und Reife). Alle Werte sind Richtwerte.
 */
const ADJUNCTS={
  zucker:{n:'Haushaltszucker (Saccharose)',ext:100,f:1,ebc:0,when:'boil',t:10,dose:[5,40],hint:'Macht das Bier trockener und stärker, ohne Körper.'},
  dextrose:{n:'Traubenzucker (Dextrose)',ext:91,f:1,ebc:0,when:'boil',t:10,dose:[5,40],hint:'Wie Haushaltszucker, ca. 10 % weniger Extrakt (Wasseranteil).'},
  candihell:{n:'Kandiszucker hell',ext:100,f:1,ebc:2,when:'boil',t:10,dose:[10,50],hint:'Klassisch für Tripel und belgische Starkbiere.'},
  candidunkel:{n:'Kandissirup dunkel',ext:75,f:1,ebc:300,when:'boil',t:10,dose:[10,50],hint:'Karamell-, Rosinen- und Dörrobstnoten (Dubbel, Quadrupel).'},
  honig:{n:'Honig',ext:80,f:0.95,ebc:4,when:'ferm',t:3,dose:[10,80],hint:'Erst in die Gärung geben, sonst kocht das Aroma weg.'},
  ahorn:{n:'Ahornsirup',ext:66,f:1,ebc:70,when:'ferm',t:3,dose:[10,50],hint:'Aroma bleibt eher bei Zugabe in die Gärung erhalten.'},
  laktose:{n:'Laktose (Milchzucker)',ext:100,f:0,ebc:0,when:'boil',t:10,dose:[15,60],hint:'Unvergärbar: bleibt als Süße und Körper (Milk Stout, Milkshake IPA). Nicht für Laktoseintolerante!'},
  maltodextrin:{n:'Maltodextrin',ext:95,f:0.1,ebc:0,when:'boil',t:10,dose:[5,25],hint:'Kaum vergärbar: mehr Körper und Schaum, kaum Süße.'},
  dmehell:{n:'Trockenmalzextrakt hell',ext:95,f:null,ebc:8,when:'boil',t:60,dose:[5,100],hint:'Vergärt wie die Würze. Gut zum Aufstärken.'},
  lmehell:{n:'Flüssigmalzextrakt hell',ext:80,f:null,ebc:8,when:'boil',t:60,dose:[5,100],hint:'Vergärt wie die Würze, ca. 20 % Wasseranteil.'},
  himbeere:{n:'Himbeeren (Püree/TK)',ext:9,f:0.95,ebc:0,when:'ferm',t:5,dose:[50,300],hint:'Nach der Hauptgärung zugeben. Farbe der Frucht wird nicht berechnet.'},
  kirsche:{n:'Sauerkirschen (Püree/TK)',ext:14,f:0.95,ebc:0,when:'ferm',t:5,dose:[50,300],hint:'Nach der Hauptgärung zugeben. Farbe der Frucht wird nicht berechnet.'},
  pfirsich:{n:'Pfirsich (Püree)',ext:9,f:0.95,ebc:0,when:'ferm',t:5,dose:[50,250],hint:'Nach der Hauptgärung zugeben.'},
  mango:{n:'Mango (Püree)',ext:14,f:0.95,ebc:0,when:'ferm',t:5,dose:[50,250],hint:'Nach der Hauptgärung zugeben.'},
  maracuja:{n:'Maracuja (Püree)',ext:11,f:0.95,ebc:0,when:'ferm',t:5,dose:[30,150],hint:'Sehr intensiv, eher wenig nehmen.'},
  koriander:{n:'Koriandersamen (frisch gemörsert)',ext:0,f:0,ebc:0,when:'boil',t:5,dose:[0.5,1.5],hint:'Witbier, Gose: würzig-zitronig.'},
  orangebitter:{n:'Bitterorangenschale (Curaçao)',ext:0,f:0,ebc:0,when:'boil',t:5,dose:[0.5,1.5],hint:'Witbier: herb-orangig.'},
  orangesuess:{n:'Süßorangenschale',ext:0,f:0,ebc:0,when:'boil',t:5,dose:[0.5,2],hint:'Fruchtig-orangig, weniger herb.'},
  salz:{n:'Meersalz (Gose)',ext:0,f:0,ebc:0,when:'boil',t:5,dose:[0.3,0.8],hint:'Gose: leicht salzig. Zählt nicht zu den Brausalzen der Wasserberechnung.'},
  ingwer:{n:'Ingwer (frisch)',ext:0,f:0,ebc:0,when:'boil',t:5,dose:[0.5,3],hint:'Scharf-frisch.'},
  zimt:{n:'Zimt (Stange)',ext:0,f:0,ebc:0,when:'boil',t:5,dose:[0.1,0.5],hint:'Winterbier. Sehr sparsam dosieren.'},
  vanille:{n:'Vanilleschote',ext:0,f:0,ebc:0,when:'ferm',t:7,dose:[0.05,0.2],hint:'Ca. 1–2 Schoten pro 20 L, in der Reifung.'},
  kakao:{n:'Kakaonibs',ext:0,f:0,ebc:0,when:'ferm',t:7,dose:[3,10],hint:'Stout/Porter: Schokolade, in der Reifung 5–7 Tage.'},
  kaffee:{n:'Kaffeebohnen (grob)',ext:0,f:0,ebc:0,when:'ferm',t:12,dose:[2,8],hint:'Cold Steeping 24–48 h vor dem Abfüllen.'},
  eiche:{n:'Eichenchips (getoastet)',ext:0,f:0,ebc:0,when:'ferm',t:14,dose:[1,4],hint:'Holz/Vanille, 1–3 Wochen, regelmäßig probieren.'},
  whirlfloc:{n:'Whirlfloc / Irish Moss',ext:0,f:0,ebc:0,when:'boil',t:10,dose:[0.04,0.1],hint:'Klärmittel: 1 Tablette pro 20–40 L.'},
  naehrsalz:{n:'Hefenährsalz',ext:0,f:0,ebc:0,when:'boil',t:10,dose:[0.1,0.3],hint:'Bei viel Zucker oder hoher Stammwürze sinnvoll.'},
};
/** Gruppen fuer die Auswahlliste. */
const ADJUNCT_GROUPS=[
  ['Zucker',['zucker','dextrose','candihell','candidunkel','honig','ahorn']],
  ['Unvergärbar (Körper/Süße)',['laktose','maltodextrin']],
  ['Malzextrakt',['dmehell','lmehell']],
  ['Frucht',['himbeere','kirsche','pfirsich','mango','maracuja']],
  ['Gewürze & Aromen',['koriander','orangebitter','orangesuess','salz','ingwer','zimt','vanille','kakao','kaffee','eiche']],
  ['Hilfsmittel',['whirlfloc','naehrsalz']],
];
/** Zeitpunkte der Zugabe (Anzeige). */
const ADD_WHEN={boil:'Kochen (min vor Ende)',ferm:'Gärung/Reifung (ab Tag)',bottle:'Beim Abfüllen'};
