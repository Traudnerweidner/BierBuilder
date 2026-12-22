// ============================================================
// js/data/styles.js
// Zweck:    Alle Bierstile mit Standardschuettung und Rezeptvorlagen.
// Hinweis:  Fuer jeden neuen Stil muessen auch die Tabellen in abv-ranges.js, hops.js (HOPSTYLE),
//           water.js (WSTYLE), yeast.js (FSTYLE), mash.js und lager.js einen Eintrag mit demselben Schluessel bekommen.
//           Bei Bedarf in STYLE_GROUPS einordnen; sonst erscheint der Stil unter "Weitere Stile".
//           tests/data.test.js prueft, dass Standardschuettung und Vorlagen zum eigenen Stil passen
//           (Summe 100 %, Farbe im Bereich, Malzanteile im typischen Bereich).
// ============================================================
/**
 * Bierstile.
 *   n        Anzeigename
 *   og       Stammwuerze [min, max, Standardwert] in Grad Plato
 *   ebc      Zielbereich der Farbe [min, max] in EBC. Orientiert an den BJCP-Richtlinien (SRM * 1,97),
 *            passend zur Farbberechnung der App (Morey-Formel).
 *   grist    Standardschuettung: [Malz-ID, Anteil %, optional min %, optional max %]
 *            Das erste Malz bleibt als Basismalz markiert; die Mengen werden in kg bearbeitet.
 *            min/max bilden den 'typischen Bereich' fuer den Stil-Check. Ohne Angabe gilt Standardanteil +/- 10.
 *   opt      optionale Malze, die nicht in der Standardschuettung, aber in Vorlagen vorkommen: [Malz-ID, min %, max %]
 *   recipes  Vorlagen, die die Schuettung ersetzen: [{n: Name, grist: [[Malz-ID, %], ...]}]
 *   adds     optionale Standard-Zusaetze (data/adjuncts.js): [[ID, g pro Liter Ausschlag, Zeitpunkt, Zeit]]
 *   note     optionaler Hinweis zum Brauen des Stils (wird im Tab Rezept angezeigt)
 *   none     true = keine Stilvorgabe (nur 'eigen'): leere Schuettung, weite Bereiche, Stil-Check und Stilfarben aus
 */
/** Die Objekt-Reihenfolge gilt innerhalb der fachlichen Gruppen aus STYLE_GROUPS; 'eigen' steht separat. */
const STYLES = {
  helles:{n:'Helles Lager',og:[11,13,12],ebc:[6,10],grist:[['pils',94],['carahell',4,0,5],['melano',2,0,3]],
    recipes:[{n:'Landbier-Helles (Stil)',grist:[['pils',95],['carahell',3],['melano',2]]},{n:'Klassisches Helles (nur Pilsner)',grist:[['pils',100]]}]},
  pils:{n:'Pils',og:[11,12.5,12],ebc:[4,8],grist:[['pils',97],['carapils',3,0,5]],
    recipes:[{n:'Norddeutsches Pils',grist:[['pils',97],['carapils',3]]}]},
  export:{n:'Dortmunder Export',og:[12.5,14,13],ebc:[8,14],grist:[['pils',90],['muench',7,0,15],['carahell',3,0,5]],
    recipes:[{n:'Export klassisch',grist:[['pils',88],['muench',9],['carahell',3]]}]},
  kellerbier:{n:'Fränkisches Kellerbier',og:[12,13.5,12.5],ebc:[12,26],grist:[['pils',62],['muench',33,15,40],['carahell',5,0,8]],
    recipes:[{n:'Kellerbier naturtrüb (goldgelb)',grist:[['pils',60],['muench',34],['carahell',6]]},{n:'Kellerbier dunkler (mehr Münchner)',grist:[['pils',55],['muench',40],['carahell',5]]}]},
  landbier:{n:'Fränkisches Landbier (hell)',og:[11,12.5,11.8],ebc:[8,16],grist:[['pils',85],['muench',12,5,30],['carahell',3,0,5]],
    recipes:[{n:'Landbier hell',grist:[['pils',88],['muench',9],['carahell',3]]},{n:'Landbier malzbetont',grist:[['pils',76],['muench',21],['carahell',3]]}]},
  wiener:{n:'Wiener Lager',og:[11.5,13,12.2],ebc:[12,30],grist:[['wiener',90,70,100],['muench',7,0,15],['carahell',3,0,5]],
    recipes:[{n:'Wiener Lager klassisch',grist:[['wiener',90],['muench',7],['carahell',3]]}]},
  maerzen:{n:'Märzen / Festbier',og:[12.5,14,13],ebc:[8,30],grist:[['pils',55],['muench',40,20,50],['caramuench',5,0,8]],
    recipes:[{n:'Festbier hell',grist:[['pils',62],['muench',36],['caramuench',2]]}]},
  rotbier:{n:'Nürnberger Rotbier',og:[11.8,13.2,12.5],ebc:[25,45],grist:[['wiener',54,40,70],['muench',30,15,40],['carared',13,5,15],['carafa1spec',3,1,4]],
    opt:[['pils',0,25],['caramuench',0,6]],
    note:'Die rote Farbe kommt von Carared und sehr wenig entspelztem Röstmalz (Carafa Special I). Nicht mehr Röstmalz nehmen – sonst wird das Bier braun statt rot.',
    recipes:[{n:'Rotbier klassisch (Wiener/Münchner)',grist:[['wiener',54],['muench',30],['carared',13],['carafa1spec',3]]},
      {n:'Rotbier mit Pilsner und Caramünch',grist:[['wiener',45],['pils',20],['muench',20],['carared',8],['caramuench',4],['carafa1spec',3]]}]},
  dunkel:{n:'Münchner Dunkel',og:[12,13.5,12.5],ebc:[28,55],grist:[['muench',80],['pils',10],['caramuench',7,0,10],['carafa',3,0,4]],
    recipes:[{n:'Dunkel klassisch',grist:[['muench',85],['pils',10],['carafa',2],['caramuench',3]]}]},
  schwarz:{n:'Schwarzbier',og:[11.5,13,12],ebc:[37,60],grist:[['pils',66],['muench',25],['carafa',5,2,5],['caramuench',4,0,6]],
    recipes:[{n:'Schwarzbier mild',grist:[['pils',68],['muench',25],['carafa',5],['caramuench',2]]}]},
  rauch:{n:'Rauchbier (Bamberger Art)',og:[12.5,14,13.2],ebc:[18,40],grist:[['rauch',60,30,100],['muench',33,10,60],['caramuench',7,0,8]],
    recipes:[{n:'Rauchbier Märzen',grist:[['rauch',62],['muench',30],['caramuench',8]]},{n:'Rauchbier mild (weniger Rauch)',grist:[['rauch',40],['muench',55],['caramuench',5]]}]},
  bock:{n:'Bock (hell/dunkel)',og:[16,18,17],ebc:[12,60],grist:[['muench',60,30,90],['pils',30,0,60],['caramuench',7,0,10],['carafa',3,0,4]],
    recipes:[{n:'Dunkler Bock',grist:[['muench',70],['pils',20],['caramuench',7],['carafa',3]]},{n:'Maibock (hell)',grist:[['pils',60],['muench',35],['caramuench',5]]}]},
  doppelbock:{n:'Doppelbock',og:[18,22,19.5],ebc:[12,50],grist:[['muench',62,40,90],['pils',30,0,55],['caramuench',6,0,10],['carafa',2,0,4]],
    opt:[['carahell',0,8]],
    recipes:[{n:'Doppelbock dunkel',grist:[['muench',67],['pils',25],['caramuench',6],['carafa',2]]},{n:'Doppelbock hell',grist:[['pils',53],['muench',42],['carahell',5]]}]},
  weizen:{n:'Hefeweizen',og:[11,13,12.5],ebc:[6,14],grist:[['weizen',60],['pils',38],['carahell',2,0,5]],
    recipes:[{n:'Hefeweizen 60/40',grist:[['weizen',60],['pils',40]]}]},
  weizendunkel:{n:'Dunkles Weizen',og:[11.5,13.5,12.5],ebc:[28,50],grist:[['weizdunkel',55,40,70],['muench',30,10,45],['pils',12,0,25],['carafa',3,0,3]],
    recipes:[{n:'Dunkles Weizen klassisch',grist:[['weizdunkel',55],['muench',30],['pils',12],['carafa',3]]}]},
  kolsch:{n:'Kölsch',og:[11,12,11.3],ebc:[6,10],grist:[['pils',92,80,100],['weizen',8,0,20]],
    recipes:[{n:'Kölsch klassisch (nur Pilsner)',grist:[['pils',100]]},{n:'Kölsch mit Weizen',grist:[['pils',90],['weizen',10]]}]},
  alt:{n:'Altbier',og:[11.5,12.5,12],ebc:[22,40],grist:[['pils',63],['muench',30,10,45],['caramuench',4,0,8],['carafa',3,0,4]],
    recipes:[{n:'Altbier Düsseldorfer Art',grist:[['pils',63],['muench',30],['caramuench',4],['carafa',3]]}]},
  berliner:{n:'Berliner Weisse',og:[7,8.5,8],ebc:[4,8],grist:[['pils',50],['weizen',50,30,70]],
    note:'Sauerbier: mit WildBrew Philly Sour vergären oder vorher Kettle Souring (Würze mit Lactobacillus 1–2 Tage bei 35–40 °C säuern, dann kochen). Kaum Hopfen – Hopfen hemmt Milchsäurebakterien.',
    recipes:[{n:'Berliner Weisse 50/50',grist:[['pils',50],['weizen',50]]}]},
  gose:{n:'Gose',og:[9,12,10.5],ebc:[5,10],grist:[['pils',50],['weizen',50,40,60]],
    adds:[['koriander',0.6,'boil',5],['salz',0.6,'boil',5]],
    note:'Sauerbier mit Salz und Koriander: säuern wie bei der Berliner Weisse (Philly Sour oder Kettle Souring). Salz vorsichtig dosieren – es soll nur leicht salzig schmecken.',
    recipes:[{n:'Leipziger Gose',grist:[['pils',50],['weizen',50]]}]},
  witbier:{n:'Witbier (belgisch)',og:[11,13,12],ebc:[4,10],grist:[['pils',50,40,60],['weizfl',40,25,50],['hafer',10,0,15]],
    adds:[['koriander',1,'boil',5],['orangebitter',1,'boil',5]],
    recipes:[{n:'Witbier klassisch',grist:[['pils',50],['weizfl',40],['hafer',10]]}]},
  saison:{n:'Saison',og:[11.5,16,13.5],ebc:[6,28],grist:[['pils',85,60,100],['weizen',8,0,20],['muench',7,0,15]],
    opt:[['roggen',0,15],['dinkel',0,15]],adds:[['zucker',8,'boil',10]],
    recipes:[{n:'Saison mit Roggen',grist:[['pils',80],['weizen',10],['roggen',10]]},{n:'Saison klassisch (Pilsner)',grist:[['pils',92],['muench',8]]}]},
  tripel:{n:'Tripel (belgisch)',og:[17,21,19],ebc:[8,14],grist:[['pils',96,85,100],['carahell',4,0,6]],
    adds:[['candihell',30,'boil',10]],note:'Ca. 15 % des Extrakts als heller Kandiszucker machen das Bier trocken und stark. Warm ausgären lassen (bis 25 °C).',
    recipes:[{n:'Tripel nur Pilsner',grist:[['pils',100]]}]},
  irish:{n:'Irish Red Ale',og:[11.5,13.5,12],ebc:[20,40],grist:[['pale',92],['caramuench',6,0,10],['roest',2,1,3]],
    opt:[['carahell',0,5]],
    recipes:[{n:'Irish Red (Stil)',grist:[['pale',88],['caramuench',8],['roest',2],['carahell',2]]}]},
  brown:{n:'Brown Ale',og:[12,14,13],ebc:[30,60],grist:[['pale',78],['caramuench',10,5,15],['choc',5,2,8],['muench',7,0,15]],
    recipes:[{n:'Brown Ale (Stil)',grist:[['pale',80],['caramuench',10],['choc',5],['muench',5]]}]},
  porter:{n:'Porter',og:[11.5,14,12.5],ebc:[40,70],grist:[['pale',78,60,90],['muench',8,0,15],['caramuench',6,0,10],['choc',6,3,10],['carafa',2,0,3]],
    recipes:[{n:'Brown Porter',grist:[['pale',80],['muench',8],['caramuench',5],['choc',7]]}]},
  stout:{n:'Dry Stout',og:[10.5,12.5,11.5],ebc:[50,80],grist:[['pale',78],['gerstfl',12,0,20],['roest',9,5,10],['choc',1,0,5]],
    recipes:[{n:'Irish Dry Stout',grist:[['pale',75],['gerstfl',15],['roest',10]]},{n:'Milder Stout',grist:[['pale',82],['gerstfl',8],['roest',6],['choc',4]]}]},
  barleywine:{n:'Barley Wine',og:[20,28,24],ebc:[16,45],grist:[['maris',90,75,100],['caramuench',7,0,12],['biscuit',3,0,5]],
    note:'Sehr starkes Bier: große Hefemenge, gut belüften, Hefenährsalz. Die Schüttung passt oft nicht in Kleinanlagen – Ausbeute sinkt bei so hoher Stammwürze.',
    recipes:[{n:'English Barley Wine',grist:[['maris',88],['caramuench',9],['biscuit',3]]}]},
  pale:{n:'American Pale Ale',og:[11.5,14,12.5],ebc:[10,20],grist:[['pale',88],['caramuench',7,0,10],['carapils',5,0,8]],
    opt:[['hafer',0,15],['weizen',0,15]],
    recipes:[{n:'Juicy Pale Ale (Stil)',grist:[['pale',80],['hafer',10],['weizen',5],['carapils',3],['caramuench',2]]},{n:'Klassisches APA',grist:[['pale',90],['caramuench',7],['carapils',3]]}]},
  ipa:{n:'West Coast IPA',og:[15,17,15.8],ebc:[10,20],grist:[['pale',88,70,100],['caramuench',5,0,10],['carapils',7,0,10]],
    recipes:[{n:'West Coast IPA klassisch',grist:[['pale',88],['caramuench',5],['carapils',7]]}]},
  nepa:{n:'New England Pale Ale (NEPA)',og:[11,13.5,12.3],ebc:[6,12],grist:[['pale',72],['hafer',12,5,25],['weizen',10,0,20],['carapils',6,0,8]],
    recipes:[{n:'Hazy NEPA klassisch',grist:[['pale',72],['hafer',12],['weizen',10],['carapils',6]]},{n:'NEPA extra trüb (mehr Hafer & Weizen)',grist:[['pale',65],['hafer',15],['weizen',15],['carapils',5]]}]},
  neipa:{n:'NEIPA',og:[14,17,15],ebc:[6,12],grist:[['pale',65],['hafer',15,5,25],['weizen',15,0,20],['carapils',5,0,8]],
    recipes:[{n:'Juice Bomb NEIPA (Stil)',grist:[['pale',60],['hafer',20],['weizen',15],['carapils',5]]},{n:'Session NEIPA (Stil)',grist:[['pale',65],['hafer',20],['weizen',10],['carapils',5]]}]},
  eigen:{n:'Eigenes Rezept (ohne Stilvorgabe)',none:true,og:[5,25,12],ebc:[2,200],grist:[],recipes:[]},
};
/** Fachliche Gruppen fuer beide Stil-Dropdowns. Nicht zugeordnete neue Stile erscheinen unter "Weitere Stile". */
const STYLE_GROUPS=[
  ['Deutsche Lager & Kellerbiere',['helles','pils','export','kellerbier','landbier','wiener','maerzen','rotbier','dunkel','schwarz','rauch']],
  ['Bock & Doppelbock',['bock','doppelbock']],
  ['Weizen, Kölsch & Altbier',['weizen','weizendunkel','kolsch','alt']],
  ['Sauerbiere',['berliner','gose']],
  ['Belgisch & Saison',['witbier','saison','tripel']],
  ['Britisch & Irisch',['irish','brown','porter','stout','barleywine']],
  ['Amerikanisch & hopfenbetont',['pale','ipa','nepa','neipa']],
];
/** Schluessel des Zustands "ohne Stilvorgabe" (Start -> Selbst gestalten): leere Schuettung, keine Stil-Pruefungen. */
const NO_STYLE='eigen';
/** true, wenn der Stil keine Vorgaben macht (keine Stilbereiche, kein Stil-Check). */
const isNoStyle=k=>!!(STYLES[k]&&STYLES[k].none);
