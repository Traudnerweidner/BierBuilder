// ============================================================
// js/data/devices.js
// Zweck:    Braugeraete: Profile, bearbeitbare Parameter, Name und Hinweise zum Einmaischen.
// Benoetigt: core/state.js, core/format.js (esc)
// WICHTIG:  Ausser beim Grainfather G30 (bisherige Werte der App) sind das Richtwerte aus Herstellerangaben
//           und Erfahrung. Eigene Messwerte in den Geraeteparametern eintragen oder ein eigenes Geraet anlegen.
// ============================================================
/**
 * Geraeteprofile. Alle Zahlen-Parameter sind in DEVICE_FIELDS beschrieben, die Schalter in DEVICE_FLAGS.
 *   n        Anzeigename
 *   basket   Name des Malzbehaelters fuer Texte (z. B. 'Malzrohr'), '' = keiner
 *   sparge   true = Laeutern mit Nachguss, false = ohne Nachguss (gesamtes Wasser von Anfang an in der Maische)
 *   regulated true = Geraet regelt die Temperatur: Wasser strikeLo-strikeHi Grad C ueber die erste Rast heizen
 */
const DEVICES={
  g30:{n:'Grainfather G30',basket:'Malzrohr',sparge:true,regulated:true,strikeLo:2,strikeHi:3,
    maxKg:8,maxVol:25,mashRatio:3,grainAbs:0.96,deadL:0,evap:3.5,fermLoss:0.5,
    heatMin:40,rampRate:1,lauterMin:45,boilHeatMin:25,coolMin:30,vol:23,loss:1.5,eff:75},
  g40:{n:'Grainfather G40',basket:'Malzrohr',sparge:true,regulated:true,strikeLo:2,strikeHi:3,
    maxKg:12,maxVol:40,mashRatio:3,grainAbs:0.96,deadL:0,evap:4,fermLoss:1,
    heatMin:50,rampRate:1,lauterMin:50,boilHeatMin:30,coolMin:35,vol:35,loss:2,eff:75},
  g70:{n:'Grainfather G70',basket:'Malzrohr',sparge:true,regulated:true,strikeLo:2,strikeHi:3,
    maxKg:20,maxVol:70,mashRatio:3,grainAbs:0.96,deadL:0,evap:6,fermLoss:1.5,
    heatMin:70,rampRate:0.8,lauterMin:60,boilHeatMin:40,coolMin:45,vol:60,loss:3,eff:75},
  brewzilla35:{n:'BrewZilla 35 L',basket:'Malzrohr',sparge:true,regulated:true,strikeLo:2,strikeHi:3,
    maxKg:9,maxVol:25,mashRatio:3,grainAbs:0.9,deadL:0,evap:3,fermLoss:0.5,
    heatMin:45,rampRate:1,lauterMin:45,boilHeatMin:25,coolMin:30,vol:23,loss:1.5,eff:72},
  braumeister20:{n:'Speidel Braumeister 20 L',basket:'Malzrohr',sparge:false,regulated:false,strikeLo:0,strikeHi:1,
    maxKg:5,maxVol:22,mashRatio:4.5,grainAbs:0.8,deadL:0,evap:2,fermLoss:0.5,
    heatMin:30,rampRate:1,lauterMin:20,boilHeatMin:20,coolMin:30,vol:20,loss:1,eff:70},
  biab:{n:'Topf / Einkocher (BIAB)',basket:'Maischebeutel',sparge:false,regulated:false,strikeLo:0,strikeHi:1,
    maxKg:6,maxVol:25,mashRatio:4,grainAbs:1.0,deadL:0,evap:4,fermLoss:0.5,
    heatMin:40,rampRate:1,lauterMin:20,boilHeatMin:25,coolMin:40,vol:20,loss:1.5,eff:65},
};
/** Geraet, das beim ersten Start gewaehlt ist. */
const DEFAULT_DEVICE='g30';
/**
 * Bearbeitbare Zahlen-Parameter: [Schluessel, Beschriftung, Schrittweite, [min, max], Gruppe].
 * Gruppe 'Startwerte': werden beim Wechsel auf dieses Geraet in das Rezept uebernommen.
 */
const DEVICE_FIELDS=[
  ['maxKg','max. Schüttung (kg)',0.5,[0.5,200],'Kapazität'],
  ['maxVol','max. Ausschlag (L)',1,[1,1000],'Kapazität'],
  ['mashRatio','Hauptguss (L/kg, nur mit Nachguss)',0.1,[1,10],'Wasser & Verluste'],
  ['grainAbs','Wasser im Treber (L/kg)',0.05,[0,3],'Wasser & Verluste'],
  ['deadL','Totraum Maischen/Läutern (L)',0.1,[0,50],'Wasser & Verluste'],
  ['evap','Verdampfung (L/h)',0.1,[0,30],'Wasser & Verluste'],
  ['fermLoss','Verlust im Gärbehälter (L)',0.1,[0,50],'Wasser & Verluste'],
  ['strikeLo','Einmaischen: über Rast von (°C)',0.5,[0,10],'Einmaischen'],
  ['strikeHi','Einmaischen: über Rast bis (°C)',0.5,[0,10],'Einmaischen'],
  ['heatMin','Wasser aufheizen (min)',5,[0,300],'Zeiten Brautag'],
  ['rampRate','Aufheizen zwischen Rasten (°C/min)',0.1,[0.1,5],'Zeiten Brautag'],
  ['lauterMin','Läutern (min)',5,[0,300],'Zeiten Brautag'],
  ['boilHeatMin','Aufheizen zum Kochen (min)',5,[0,300],'Zeiten Brautag'],
  ['coolMin','Kühlen nach Kochen/Whirlpool (min)',5,[0,300],'Zeiten Brautag'],
  ['vol','Ausschlagmenge (L)',0.5,[1,1000],'Startwerte'],
  ['loss','Verlust Kessel → Gärbehälter (L)',0.5,[0,50],'Startwerte'],
  ['eff','Sudhausausbeute (%)',1,[1,100],'Startwerte'],
];
/** Schalter: [Schluessel, Beschriftung]. */
const DEVICE_FLAGS=[
  ['sparge','Läutern mit Nachguss (aus = gesamtes Wasser von Anfang an in der Maische)'],
  ['regulated','Gerät regelt die Temperatur (Wasser etwas über die erste Rast heizen)'],
];
/** true, wenn id ein selbst angelegtes Geraet bezeichnet ('c' + Buchstaben/Ziffern). */
const isCustomDeviceId=id=>typeof id==='string'&&/^c[A-Za-z0-9_-]{1,40}$/.test(id)&&!Object.prototype.hasOwnProperty.call(DEVICES,id);
/** Selbst angelegte Geraete [{id, name, ...Parameter}] (werden in ui/device.js geladen und gespeichert). */
state.customDevices=[];
/**
 * Kopie der Parameter als Zustand {id, name, basket, Schalter, Zahlen}.
 * Eigenes Geraet aus state.customDevices, sonst Profil; unbekannte id -> Standardgeraet.
 */
function deviceParams(id){
  const c=state.customDevices.find(d=>d.id===id);
  if(c) return JSON.parse(JSON.stringify(c));
  const k=Object.prototype.hasOwnProperty.call(DEVICES,id)?id:DEFAULT_DEVICE, d=DEVICES[k];
  const D={id:k,name:d.n,basket:d.basket||''};
  DEVICE_FLAGS.forEach(([f])=>{ D[f]=!!d[f]; });
  DEVICE_FIELDS.forEach(([f])=>{ D[f]=d[f]; });
  return D;
}
/** Anzeigename des aktuellen Geraets (Rohtext, fuer HTML mit esc() maskieren). Abgewandelte Profile: '(angepasst)'. */
function deviceName(){
  const D=state.device;
  if(isCustomDeviceId(D.id)) return D.name;
  const d=DEVICES[D.id];
  const changed=DEVICE_FIELDS.some(([k])=>D[k]!==d[k])||DEVICE_FLAGS.some(([k])=>D[k]!==!!d[k])||D.basket!==(d.basket||'');
  return d.n+(changed?' (angepasst)':'');
}
/**
 * Hinweis zum Einmaischen (HTML) fuer das aktuelle Geraet. first = erste Rast in Grad C, strike = Formelwert.
 * Geraete mit Regelung: Wasser einige Grad ueber die Rast heizen, Malz einruehren, Geraet regelt nach.
 */
function strikeHint(first,strike){
  const D=state.device, n=esc(deviceName()), bk=D.basket?esc(D.basket):'';
  if(D.regulated) return `${n}: Wasser auf <b>${first+D.strikeLo}–${first+D.strikeHi} °C</b> heizen, ${bk?bk+' einsetzen, ':''}Malz einrühren, Gerät regelt auf ${first} °C.`;
  return `${n}: Wasser auf <b>${strike.toFixed(1)} °C</b> heizen, Malz einrühren${bk?` (${bk})`:''}, Temperatur prüfen und auf ${first} °C einregeln.`;
}
/** Aktuelles Braugeraet (wird mit dem Rezept gespeichert). */
state.device=deviceParams(DEFAULT_DEVICE);
