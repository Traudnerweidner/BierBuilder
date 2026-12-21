// ============================================================
// js/features/backup.js
// Zweck:    Komplett-Sicherung: alle Daten dieses Browsers (gespeicherte Rezepte, aktuelles Rezept, Geraet,
//           eigene Geraete, eigene Wasserprofile, Zutatenlager, Sudbuch, Farbschema) in EINER Datei sichern und
//           wiederherstellen - fuer Backups und den Umzug auf einen anderen Rechner oder Browser.
// Benoetigt: features/storage.js (STORE, DRAFT_STORE, sanitizeSnapshot, saveDraft), ui/device.js (DEVICE_STORE,
//           CUSTOM_DEVICE_STORE), ui/water.js (WATER_STORE), features/stock.js (STOCK_STORE), ui/theme.js (THEME_STORE),
//           features/sudbuch.js (LOG_STORE, MAX_LOG) - deshalb wird diese Datei nach sudbuch.js geladen
// Speicher: legt keine eigenen Schluessel an; schreibt beim Wiederherstellen nur die unten genannten.
// ============================================================
/** Kennung und Version des Dateiformats (Version erhoehen, wenn sich der Aufbau aendert). */
const BACKUP_FORMAT='bierapp-backup', BACKUP_VERSION=1;
/** Groesste akzeptierte Sicherungsdatei (Zeichen); schuetzt vor versehentlich gewaehlten Riesendateien. */
const BACKUP_MAX_CHARS=20e6;
/**
 * Gesicherte Bereiche: Name in der Datei -> [localStorage-Schluessel, Art].
 * Art 'json' = Wert ist JSON (Objekt/Array), 'text' = einfacher Text (Farbschema).
 * Nicht gesichert wird 'bierapp-tab' (nur der zuletzt geoeffnete Bereich).
 */
const BACKUP_PARTS={
  rezepte:[STORE,'json'],
  entwurf:[DRAFT_STORE,'json'],
  geraet:[DEVICE_STORE,'json'],
  geraete:[CUSTOM_DEVICE_STORE,'json'],
  wasser:[WATER_STORE,'json'],
  lager:[STOCK_STORE,'json'],
  sudbuch:[LOG_STORE,'json'],
  farbschema:[THEME_STORE,'text'],
};

/** Liest alle Bereiche aus dem localStorage: {Name: Wert oder null}. Unlesbare Werte werden null. */
function readBackupData(){
  const data={};
  Object.entries(BACKUP_PARTS).forEach(([k,[key,kind]])=>{
    let v=null;
    try{ const raw=localStorage.getItem(key); if(raw!=null) v=kind==='json'?JSON.parse(raw):raw; }catch(e){ v=null; }
    data[k]=v;
  });
  return data;
}

/** Erzeugt den Inhalt der Sicherungsdatei (Objekt). now = Zeitpunkt (fuer Tests einstellbar). */
function buildBackup(now=new Date()){
  if(typeof saveDraft==='function') saveDraft();
  return {format:BACKUP_FORMAT,version:BACKUP_VERSION,app:'BierApp',created:now.toISOString(),data:readBackupData()};
}

/** Dateiname der Sicherung, z. B. bierapp-sicherung-2026-12-15.json (Datum in Ortszeit). */
function backupFileName(now=new Date()){
  const p=n=>String(n).padStart(2,'0');
  return `bierapp-sicherung-${now.getFullYear()}-${p(now.getMonth()+1)}-${p(now.getDate())}.json`;
}

/** true, wenn ein eingelesenes Objekt eine Sicherungsdatei dieser App ist (und keine Rezeptdatei). */
const isBackupFile=o=>!!(o&&typeof o==='object'&&o.format===BACKUP_FORMAT);

/**
 * Prueft eine Sicherungsdatei (Text) und liefert die bereinigten Daten, ohne etwas zu speichern.
 * Rezepte laufen durch sanitizeSnapshot (ungueltige werden ausgelassen und gezaehlt), die anderen Bereiche
 * werden auf den richtigen Typ geprueft; ihre Inhalte bereinigen die Ladefunktionen beim naechsten Start.
 * Rueckgabe {data, created, counts:{rezepte, geraete, wasser, lager, entwurf}, skipped:[Rezeptnamen]}.
 * Wirft Error mit verstaendlicher Meldung, wenn die Datei keine (lesbare) Sicherung ist.
 */
function parseBackup(text){
  if(typeof text!=='string'||text.length>BACKUP_MAX_CHARS) throw new Error('Datei ist zu groß.');
  let o;
  try{ o=JSON.parse(text); }catch(e){ throw new Error('Datei ist keine JSON-Datei.'); }
  if(!isBackupFile(o)) throw new Error('Datei ist keine Sicherung dieser App. Einzelne Rezepte bitte über „Importieren“ bei den Rezepten laden.');
  if(!(o.version>=1)) throw new Error('Unbekannte Version der Sicherung.');
  if(o.version>BACKUP_VERSION) throw new Error('Die Sicherung stammt aus einer neueren Version der App. Bitte die Seite neu laden und es noch einmal versuchen.');
  const d=o.data&&typeof o.data==='object'&&!Array.isArray(o.data)?o.data:null;
  if(!d) throw new Error('Sicherung enthält keine Daten.');
  const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v);
  const data={}, skipped=[];

  // Rezepte: einzeln pruefen; Objekt ohne Prototyp, damit Namen wie "__proto__" normale Eintraege sind.
  // Namen und Anzahl nicht kuerzen: Das wuerde sonst Rezepte still ueberschreiben oder auslassen.
  const rez=Object.create(null);
  if(isObj(d.rezepte)) Object.keys(d.rezepte).forEach(name=>{
    const n=String(name);
    try{ const s=sanitizeSnapshot(d.rezepte[name]); delete s.name; rez[n]=s; }catch(e){ skipped.push(n); }
  });
  data.rezepte=Object.keys(rez).length?rez:null;

  // Aktuelles Rezept (Entwurf): nur uebernehmen, wenn es gueltig ist; Name/Herkunft/Vergleichsstand bleiben erhalten.
  data.entwurf=null;
  if(isObj(d.entwurf)){
    try{
      sanitizeSnapshot(d.entwurf);
      const e={...d.entwurf};
      if(typeof e.baseline==='string'&&e.baseline.length>=500000) e.baseline=null;
      data.entwurf=e;
    }catch(e){ data.entwurf=null; }
  }

  data.geraet=isObj(d.geraet)?d.geraet:null;
  data.geraete=Array.isArray(d.geraete)?d.geraete.slice(0,MAX_CUSTOM_DEVICES):null;
  data.wasser=isObj(d.wasser)?d.wasser:null;
  data.lager=Array.isArray(d.lager)?d.lager.slice(0,500):null;
  data.sudbuch=Array.isArray(d.sudbuch)?d.sudbuch.slice(0,MAX_LOG):null;
  data.farbschema=typeof d.farbschema==='string'&&THEMES.includes(d.farbschema)?d.farbschema:null;

  const counts={rezepte:Object.keys(rez).length,geraete:(data.geraete||[]).length,
    wasser:data.wasser?Object.keys(data.wasser).length:0,lager:(data.lager||[]).length,sudbuch:(data.sudbuch||[]).length,entwurf:!!data.entwurf};
  const created=typeof o.created==='string'&&!isNaN(Date.parse(o.created))?new Date(o.created):null;
  return {data,created,counts,skipped};
}

/** Kurzbeschreibung des Inhalts fuer Rueckfrage und Meldungen, z. B. "3 Rezepte, 1 eigenes Gerät, ...". */
function backupSummary(c){
  const n=(x,one,many)=>`${x} ${x===1?one:many}`;
  return [n(c.rezepte,'gespeichertes Rezept','gespeicherte Rezepte'),c.entwurf?'das aktuelle Rezept':null,
    n(c.geraete,'eigenes Gerät','eigene Geräte'),n(c.wasser,'eigenes Wasserprofil','eigene Wasserprofile'),
    n(c.lager,'Lagerposten','Lagerposten'),n(c.sudbuch||0,'Sud im Sudbuch','Sude im Sudbuch')].filter(Boolean).join(', ');
}

/**
 * Schreibt geprueften Inhalt (aus parseBackup) in den localStorage und ERSETZT dabei alle gesicherten Bereiche:
 * Bereiche, die in der Sicherung fehlen oder leer sind, werden geloescht.
 * Rueckgabe {ok, error, rollbackErrors}: So kann die Oberflaeche zwischen einem vollstaendigen Rollback
 * und einem zusaetzlich fehlgeschlagenen Rollback unterscheiden. Vor dem Schreiben werden alle Werte serialisiert.
 */
function writeBackupDataDetailed(data){
  const before={};
  try{
    Object.values(BACKUP_PARTS).forEach(([key])=>{ before[key]=localStorage.getItem(key); });
  }catch(error){ return {ok:false,error,rollbackErrors:[]}; }

  const next={};
  try{
    Object.entries(BACKUP_PARTS).forEach(([k,[key,kind]])=>{
      const v=data[k];
      next[key]=v==null?null:(kind==='json'?JSON.stringify(v):String(v));
    });
  }catch(error){ return {ok:false,error,rollbackErrors:[]}; }

  try{
    Object.entries(BACKUP_PARTS).forEach(([k,[key]])=>{
      const v=next[key];
      if(v==null) localStorage.removeItem(key);
      else localStorage.setItem(key,v);
    });
    return {ok:true,error:null,rollbackErrors:[]};
  }catch(error){
    const rollbackErrors=[];
    // Zuerst neue Werte entfernen: Das gibt Speicher frei, bevor die alten Werte zurueckgeschrieben werden.
    Object.values(BACKUP_PARTS).forEach(([key])=>{
      try{ localStorage.removeItem(key); }catch(e){ rollbackErrors.push(`${key}: ${e.message||e}`); }
    });
    Object.entries(before).forEach(([key,value])=>{
      if(value==null) return;
      try{ localStorage.setItem(key,value); }catch(e){ rollbackErrors.push(`${key}: ${e.message||e}`); }
    });
    return {ok:false,error,rollbackErrors};
  }
}

/** Kompatible Kurzform fuer bestehende Aufrufstellen; Details liefert writeBackupDataDetailed(). */
function writeBackupData(data){ return writeBackupDataDetailed(data).ok; }

/** Knopf "Alles sichern": Sicherungsdatei herunterladen. */
function exportBackup(){
  const now=new Date(), b=buildBackup(now);
  downloadFile(JSON.stringify(b,null,2),backupFileName(now),'application/json');
  const info=$('bkInfo');
  if(info) info.textContent=`Gesichert: ${backupSummary(parseBackup(JSON.stringify(b)).counts)}.`;
}

/**
 * Datei-Feld "Sicherung wiederherstellen": Datei pruefen, Inhalt anzeigen und nachfragen, dann alles ersetzen
 * und die Seite neu laden (die Ladefunktionen lesen und bereinigen dann die neuen Daten).
 */
function importBackupFile(input){
  const f=input.files&&input.files[0]; if(!f) return;
  input.value='';
  f.text().then(t=>{
    let res;
    try{ res=parseBackup(t); }catch(err){ alert(`Sicherung kann nicht wiederhergestellt werden: ${err.message}`); return; }
    const when=res.created?` vom ${res.created.toLocaleString('de-DE',{dateStyle:'medium',timeStyle:'short'})}`:'';
    const skip=res.skipped.length?`\n\nNicht lesbar und ausgelassen: ${res.skipped.length} Rezept(e) (${res.skipped.slice(0,5).join(', ')}${res.skipped.length>5?' …':''}).`:'';
    if(!confirm(`Sicherung${when} wiederherstellen?\n\nEnthalten: ${backupSummary(res.counts)}.${skip}\n\n`+
      'ACHTUNG: Alle Rezepte, Geräte, Wasserprofile, das Lager und das Sudbuch in diesem Browser werden durch die Sicherung ersetzt. '+
      'Tipp: Vorher mit „Alles sichern“ den jetzigen Stand sichern.')) return;
    state.draftOn=false; // verhindert, dass das aktuelle Rezept den wiederhergestellten Entwurf ueberschreibt
    const result=writeBackupDataDetailed(res.data);
    if(!result.ok){
      state.draftOn=true;
      const message='Wiederherstellen nicht möglich (Browser-Speicher voll oder gesperrt).';
      alert(result.rollbackErrors.length
        ? message+' ACHTUNG: Das Rückrollen ist ebenfalls fehlgeschlagen. Bitte prüfe die gespeicherten Daten und stelle notfalls ein vorheriges Backup wieder her.'
        : message+' Es wurde nichts verändert.');
      return;
    }
    location.reload();
  }).catch(()=>alert('Datei kann nicht gelesen werden.'));
}
