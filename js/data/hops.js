// ============================================================
// js/data/hops.js
// Zweck:    Hopfensorten und die Standard-Hopfengaben pro Stil. Neue Hopfen in HOPS und HOP_GROUPS eintragen.
// ============================================================
/**
 * Hopfensorten. n = Name, a = typischer Alphasaeure-Wert in %.
 * Der echte Wert schwankt je Ernte, deshalb in der Hopfentabelle bzw. im Alpha-Rechner anpassen.
 */
const HOPS = {
  magnum:{n:'Magnum',a:13}, herkules:{n:'Herkules',a:15}, perle:{n:'Perle',a:8},
  hmf:{n:'Hallertauer Mittelfrüh',a:4}, htrad:{n:'Hallertauer Tradition',a:6},
  spalter:{n:'Spalter Select',a:4.5}, tettn:{n:'Tettnanger',a:4.5}, saaz:{n:'Saaz',a:3.5},
  hersb:{n:'Hersbrucker',a:3}, ekg:{n:'East Kent Goldings',a:5},
  cascade:{n:'Cascade',a:6}, centennial:{n:'Centennial',a:9}, columbus:{n:'Columbus',a:15},
  citra:{n:'Citra',a:12}, mosaic:{n:'Mosaic',a:11}, simcoe:{n:'Simcoe',a:13},
  amarillo:{n:'Amarillo',a:9}, galaxy:{n:'Galaxy',a:14},
  taurus:{n:'Hallertauer Taurus',a:15}, polaris:{n:'Polaris',a:20}, merkur:{n:'Hallertauer Merkur',a:13},
  nbrewer:{n:'Northern Brewer',a:9}, saphir:{n:'Saphir',a:3.5}, smaragd:{n:'Smaragd',a:5}, opal:{n:'Opal',a:7},
  hblanc:{n:'Hallertau Blanc',a:9}, mandarina:{n:'Mandarina Bavaria',a:8}, huellmelon:{n:'Huell Melon',a:7},
  callista:{n:'Callista',a:4}, ariana:{n:'Ariana',a:10},
  kazbek:{n:'Kazbek',a:6}, premiant:{n:'Premiant',a:8}, sladek:{n:'Sládek',a:6}, styrian:{n:'Styrian Golding (Savinjski)',a:4.5},
  fuggle:{n:'Fuggle',a:4.5}, challenger:{n:'Challenger',a:7.5}, target:{n:'Target',a:11},
  bramling:{n:'Bramling Cross',a:6}, firstgold:{n:'First Gold',a:7.5},
  chinook:{n:'Chinook',a:13}, willamette:{n:'Willamette',a:5}, crystal:{n:'Crystal',a:4.5}, warrior:{n:'Warrior',a:16},
  eldorado:{n:'El Dorado',a:15}, azacca:{n:'Azacca',a:14}, idaho7:{n:'Idaho 7',a:13}, sabro:{n:'Sabro',a:14},
  strata:{n:'Strata',a:12}, cashmere:{n:'Cashmere',a:8},
  vicsecret:{n:'Vic Secret',a:16}, enigma:{n:'Enigma',a:15}, ella:{n:'Ella',a:15},
  nelson:{n:'Nelson Sauvin',a:12}, motueka:{n:'Motueka',a:7}, riwaka:{n:'Riwaka',a:5.5}, wakatu:{n:'Wakatu',a:7.5}, nectaron:{n:'Nectaron',a:11},
};
/** Gruppen fuer die Hopfen-Auswahlliste. Innerhalb einer Gruppe wird alphabetisch sortiert. Neue Hopfen hier einer Gruppe zuordnen. */
const HOP_GROUPS = [
  ['Deutschland – Bitterhopfen', ['magnum','herkules','taurus','polaris','merkur','nbrewer']],
  ['Deutschland – Aromahopfen', ['hmf','htrad','spalter','tettn','hersb','perle','saphir','smaragd','opal']],
  ['Deutschland – Flavor-Hopfen', ['hblanc','mandarina','huellmelon','callista','ariana']],
  ['Tschechien & Slowenien', ['saaz','kazbek','premiant','sladek','styrian']],
  ['England', ['ekg','fuggle','challenger','target','bramling','firstgold']],
  ['USA', ['cascade','centennial','columbus','citra','mosaic','simcoe','amarillo','chinook','willamette','crystal','warrior','eldorado','azacca','idaho7','sabro','strata','cashmere']],
  ['Australien & Neuseeland', ['galaxy','vicsecret','enigma','ella','nelson','motueka','riwaka','wakatu','nectaron']],
];
/**
 * Aroma-Kategorien fuer das Hopfen-Aromaprofil (Schluessel -> Anzeigename).
 */
const AROMA_CATS={zitrus:'zitrusartig',tropisch:'tropisch-fruchtig',steinobst:'Steinobst',beeren:'beerig',weinig:'weinig/Stachelbeere',
  blumig:'blumig',kraeuter:'kräuterig/grasig',wuerzig:'würzig/pfeffrig',harzig:'harzig/Kiefer',erdig:'erdig/holzig'};
/**
 * Hopfenoele pro Sorte: [Gesamtoel in ml pro 100 g, Aroma-Kategorien (wichtigste zuerst)].
 * Typische Mittelwerte aus Sortenbeschreibungen; der echte Oelgehalt schwankt je Ernte um +/- 30 % und mehr.
 */
const HOP_OIL={
  magnum:[2.0,'wuerzig','harzig'], herkules:[2.0,'wuerzig','harzig','erdig'], perle:[1.0,'wuerzig','blumig','kraeuter'],
  hmf:[0.9,'blumig','wuerzig','kraeuter'], htrad:[0.7,'blumig','kraeuter','wuerzig'], spalter:[0.8,'wuerzig','kraeuter','blumig'],
  tettn:[0.7,'blumig','wuerzig','kraeuter'], saaz:[0.6,'kraeuter','wuerzig','erdig'], hersb:[0.8,'blumig','wuerzig','kraeuter'],
  ekg:[0.6,'blumig','erdig','wuerzig'], cascade:[1.1,'zitrus','blumig','wuerzig'], centennial:[2.0,'zitrus','blumig','harzig'],
  columbus:[2.5,'harzig','wuerzig','zitrus'], citra:[2.5,'tropisch','zitrus','steinobst'], mosaic:[1.5,'tropisch','beeren','harzig'],
  simcoe:[2.0,'harzig','tropisch','zitrus'], amarillo:[1.5,'zitrus','blumig','steinobst'], galaxy:[3.0,'tropisch','zitrus','steinobst'],
  taurus:[1.1,'wuerzig','erdig'], polaris:[4.0,'kraeuter','wuerzig','tropisch'], merkur:[2.5,'wuerzig','erdig','zitrus'],
  nbrewer:[1.5,'harzig','erdig','kraeuter'], saphir:[1.0,'blumig','zitrus','wuerzig'], smaragd:[0.8,'blumig','kraeuter','steinobst'],
  opal:[0.9,'wuerzig','zitrus','kraeuter'], hblanc:[1.2,'weinig','tropisch','zitrus'], mandarina:[1.4,'zitrus','steinobst','kraeuter'],
  huellmelon:[1.0,'steinobst','beeren','tropisch'], callista:[1.5,'steinobst','tropisch','beeren'], ariana:[1.8,'beeren','zitrus','harzig'],
  kazbek:[1.0,'wuerzig','zitrus','kraeuter'], premiant:[1.5,'wuerzig','blumig','kraeuter'], sladek:[1.2,'blumig','wuerzig','steinobst'],
  styrian:[0.6,'blumig','erdig','wuerzig'], fuggle:[0.9,'erdig','kraeuter','blumig'], challenger:[1.2,'wuerzig','erdig','blumig'],
  target:[1.6,'kraeuter','wuerzig','zitrus'], bramling:[0.9,'beeren','wuerzig','zitrus'], firstgold:[0.9,'zitrus','wuerzig','blumig'],
  chinook:[1.8,'harzig','wuerzig','zitrus'], willamette:[1.2,'blumig','wuerzig','erdig'], crystal:[1.2,'wuerzig','blumig','kraeuter'],
  warrior:[1.5,'harzig','wuerzig'], eldorado:[2.8,'tropisch','steinobst','beeren'], azacca:[2.2,'tropisch','zitrus','harzig'],
  idaho7:[1.5,'tropisch','steinobst','harzig'], sabro:[2.5,'tropisch','zitrus','kraeuter'], strata:[2.5,'beeren','tropisch','zitrus'],
  cashmere:[1.3,'zitrus','steinobst','tropisch'], vicsecret:[2.2,'tropisch','harzig','kraeuter'], enigma:[2.5,'beeren','tropisch','weinig'],
  ella:[3.0,'blumig','wuerzig','tropisch'], nelson:[1.1,'weinig','tropisch','zitrus'], motueka:[0.8,'zitrus','tropisch','kraeuter'],
  riwaka:[1.5,'zitrus','tropisch','harzig'], wakatu:[1.0,'blumig','zitrus','kraeuter'], nectaron:[2.0,'tropisch','steinobst','zitrus'],
};
/**
 * Hopfenformen pro Gabe: ibu = Faktor auf die Bittere (Pellets loesen sich besser, ca. +10 %),
 * oil = Faktor auf den Oelgehalt pro Gramm (Cryo/Lupulinpulver enthaelt etwa doppelt so viel Oel und Alpha).
 * Bei Cryo-Hopfen den Alpha-Wert von der Packung eintragen (meist etwa doppelt so hoch).
 */
const HOP_FORMS={pellet:{n:'Pellets',ibu:1.1,oil:1},leaf:{n:'Dolden',ibu:1.0,oil:1},cryo:{n:'Cryo/Lupulin',ibu:1.1,oil:2}};
/** Arten der Hopfengabe (Anzeige). */
const HOP_TYPES={fwh:'Vorderwürze',boil:'Kochen',wp:'Whirlpool',dh:'Dry Hop'};
/** Faustwerte: Vorderwuerzehopfung bringt ca. 10 % mehr Bittere als eine 60-Minuten-Gabe; No-Chill verlaengert die Isomerisierung um ca. 20 min. */
const FWH_FACTOR=1.1, NOCHILL_MIN=20;
/**
 * Hopfenplan pro Stil.
 *   ibu    Ziel-Bittere [min, max]; die Bittergabe der Vorlage und der Vorschlag in der Hopfentabelle zielen auf die Mitte.
 *   sched  Gaben: [Hopfen-ID, Typ, Zeit, g pro Liter]
 *            Typ 'boil' = Kochen (Zeit in Minuten vor Kochende), 'fwh' = Vorderwuerze (Zeit ohne Bedeutung, ganze Kochzeit),
 *            'wp' = Whirlpool (Minuten), 'dh' = Dry Hop (Tage)
 *            g pro Liter = null bedeutet: Menge wird beim Laden der Vorlage einmalig auf die Ziel-IBU berechnet (Bittergabe).
 */
const HOPSTYLE = {
  helles:{ibu:[16,22],sched:[['magnum','boil',60,null],['hmf','boil',15,0.4]]},
  pils:{ibu:[25,40],sched:[['magnum','boil',60,null],['saaz','boil',15,0.8],['saaz','boil',5,0.7]]},
  maerzen:{ibu:[18,24],sched:[['magnum','boil',60,null],['hmf','boil',15,0.3]]},
  dunkel:{ibu:[18,25],sched:[['magnum','boil',60,null],['hersb','boil',15,0.3]]},
  schwarz:{ibu:[20,30],sched:[['magnum','boil',60,null],['hersb','boil',10,0.3]]},
  weizen:{ibu:[10,15],sched:[['htrad','boil',60,null]]},
  pale:{ibu:[30,45],sched:[['magnum','boil',60,null],['cascade','boil',10,0.5],['cascade','wp',20,1.0],['cascade','dh',4,2]]},
  neipa:{ibu:[20,40],sched:[['magnum','boil',60,null],['citra','wp',20,3],['mosaic','wp',20,3],['citra','dh',3,4],['mosaic','dh',3,4]]},
  irish:{ibu:[20,28],sched:[['ekg','boil',60,null],['ekg','boil',15,0.3]]},
  brown:{ibu:[20,30],sched:[['magnum','boil',60,null],['ekg','boil',15,0.4]]},
  stout:{ibu:[25,40],sched:[['magnum','boil',60,null],['ekg','boil',15,0.3]]},
  kellerbier:{ibu:[20,30],sched:[['magnum','boil',60,null],['hmf','boil',15,0.5],['hmf','boil',5,0.4]]},
  landbier:{ibu:[18,26],sched:[['magnum','boil',60,null],['hmf','boil',15,0.4]]},
  rauch:{ibu:[20,30],sched:[['magnum','boil',60,null],['spalter','boil',15,0.4]]},
  bock:{ibu:[20,35],sched:[['magnum','boil',60,null],['hmf','boil',15,0.3]]},
  weizendunkel:{ibu:[10,18],sched:[['htrad','boil',60,null]]},
  kolsch:{ibu:[18,30],sched:[['magnum','boil',60,null],['hmf','boil',15,0.4]]},
  alt:{ibu:[28,45],sched:[['magnum','boil',60,null],['spalter','boil',15,0.5],['spalter','boil',5,0.3]]},
  wiener:{ibu:[18,28],sched:[['magnum','boil',60,null],['hmf','boil',15,0.4]]},
  ipa:{ibu:[50,70],sched:[['columbus','boil',60,null],['centennial','boil',10,0.5],['cascade','boil',5,0.5],['centennial','wp',20,1.5],['simcoe','wp',20,1.5],['simcoe','dh',5,3],['centennial','dh',5,3]]},
  porter:{ibu:[20,35],sched:[['magnum','boil',60,null],['ekg','boil',15,0.3]]},
  nepa:{ibu:[15,30],sched:[['magnum','boil',60,null],['citra','wp',20,2],['mosaic','wp',20,2],['citra','dh',3,3],['mosaic','dh',3,3]]},
  doppelbock:{ibu:[16,26],sched:[['magnum','boil',60,null],['hmf','boil',15,0.3]]},
  saison:{ibu:[20,35],sched:[['magnum','boil',60,null],['styrian','boil',15,0.6],['saaz','boil',5,0.5]]},
  witbier:{ibu:[10,20],sched:[['magnum','boil',60,null],['saaz','boil',15,0.4]]},
  tripel:{ibu:[20,40],sched:[['magnum','boil',60,null],['saaz','boil',15,0.5],['styrian','boil',5,0.4]]},
  berliner:{ibu:[3,8],sched:[['hmf','boil',15,null]]},
  gose:{ibu:[5,12],sched:[['hmf','boil',15,null]]},
  barleywine:{ibu:[50,90],sched:[['magnum','boil',60,null],['ekg','boil',15,1.0],['ekg','boil',5,1.0]]},
  export:{ibu:[20,30],sched:[['magnum','boil',60,null],['hmf','boil',15,0.4],['tettn','boil',5,0.3]]},
  rotbier:{ibu:[20,30],sched:[['magnum','boil',60,null],['hersb','boil',15,0.4],['tettn','boil',5,0.3]]},
  eigen:{ibu:[15,35],sched:[]},
};
