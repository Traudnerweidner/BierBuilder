// ============================================================
// js/ui/device.js
// Zweck:    Braugeraet waehlen, Parameter bearbeiten, eigene Geraete anlegen/umbenennen/loeschen, Seitentitel.
// Benoetigt: data/devices.js, calc/recipe.js (calc), ui/render.js
// Speicher: localStorage 'bierapp-device' (aktuelles Geraet), 'bierapp-devices' (eigene Geraete)
// ============================================================
/** Schluessel im localStorage fuer das zuletzt gewaehlte Geraet (Profil + eigene Parameter). */
const DEVICE_STORE='bierapp-device';
/** Schluessel im localStorage fuer die Liste der eigenen Geraete. */
const CUSTOM_DEVICE_STORE='bierapp-devices';
/** Hoechstzahl eigener Geraete. */
const MAX_CUSTOM_DEVICES=50;
/** Merkt das aktuelle Geraet fuer den naechsten Start. */
function saveDevicePref(){ try{ localStorage.setItem(DEVICE_STORE,JSON.stringify(state.device)); }catch(e){} }
/** Speichert die Liste der eigenen Geraete. */
function saveCustomDevices(){ try{ localStorage.setItem(CUSTOM_DEVICE_STORE,JSON.stringify(state.customDevices)); }catch(e){} }
/** Ist das aktuelle Geraet ein eigenes, werden seine geaenderten Parameter in die Liste uebernommen und gespeichert. */
function saveCustomDevice(){
  const D=state.device; if(!isCustomDeviceId(D.id)) return;
  const i=state.customDevices.findIndex(d=>d.id===D.id), copy=JSON.parse(JSON.stringify(D));
  if(i>=0) state.customDevices[i]=copy; else state.customDevices.push(copy);
  saveCustomDevices();
}
/**
 * Prueft gespeicherte/importierte Geraetedaten und liefert einen gueltigen Zustand.
 * Profil-id: Werte des Profils, Abweichungen werden uebernommen. Eigene id ('c...'): Name (max. 40 Zeichen) und
 * Parameter, fehlende Werte vom Standardgeraet. Unbekannte id -> Standardgeraet. Zahlen werden begrenzt.
 */
function sanitizeDevice(raw){
  const r=raw&&typeof raw==='object'?raw:{}, custom=isCustomDeviceId(r.id);
  const D=custom?{...deviceParams(DEFAULT_DEVICE),id:r.id,name:'Eigenes Gerät'}:deviceParams(Object.prototype.hasOwnProperty.call(DEVICES,r.id)?r.id:DEFAULT_DEVICE);
  if(custom&&typeof r.name==='string'&&r.name.trim()) D.name=r.name.trim().slice(0,40);
  DEVICE_FIELDS.forEach(([k,,,[lo,hi]])=>{
    const v=r[k]; if(v===null||v===''||typeof v==='boolean'||v===undefined) return;
    const n=+v; if(isFinite(n)) D[k]=Math.min(hi,Math.max(lo,n));
  });
  DEVICE_FLAGS.forEach(([k])=>{ if(typeof r[k]==='boolean') D[k]=r[k]; });
  if(typeof r.basket==='string') D.basket=r.basket.trim().slice(0,30);
  if(D.strikeLo>D.strikeHi) [D.strikeLo,D.strikeHi]=[D.strikeHi,D.strikeLo];
  return D;
}
/** Liest die eigenen Geraete aus dem localStorage (ungueltige Eintraege werden verworfen). */
function loadCustomDevices(){
  try{
    const a=JSON.parse(localStorage.getItem(CUSTOM_DEVICE_STORE));
    if(!Array.isArray(a)) return [];
    const seen=new Set();
    return a.filter(d=>d&&isCustomDeviceId(d.id)&&!seen.has(d.id)&&seen.add(d.id)).slice(0,MAX_CUSTOM_DEVICES).map(sanitizeDevice);
  }catch(e){ return []; }
}
/** Liest das zuletzt benutzte Geraet aus dem localStorage (sonst Standardgeraet). Eigene Geraete kommen aus der Liste. */
function loadDevicePref(){
  try{
    const raw=JSON.parse(localStorage.getItem(DEVICE_STORE));
    if(raw&&isCustomDeviceId(raw.id)&&state.customDevices.some(d=>d.id===raw.id)) return deviceParams(raw.id);
    return sanitizeDevice(raw);
  }catch(e){ return deviceParams(DEFAULT_DEVICE); }
}
/**
 * Uebernimmt ein Geraet aus einem geladenen Rezept: eigene Geraete, die es hier noch nicht gibt
 * (z. B. Rezept von jemand anderem), werden in die Liste aufgenommen.
 * Das bevorzugte Geraet (DEVICE_STORE) bleibt unveraendert: das Rezeptgeraet gilt nur fuer dieses Rezept,
 * erst eine bewusste Geraetewahl oder Parameter-Aenderung wird gemerkt.
 */
function adoptDevice(D){
  state.device=D;
  if(isCustomDeviceId(D.id)&&!state.customDevices.some(d=>d.id===D.id)&&state.customDevices.length<MAX_CUSTOM_DEVICES){
    state.customDevices.push(JSON.parse(JSON.stringify(D))); saveCustomDevices();
  }
}
/**
 * Skaliert die mengenabhaengigen Werte des Rezepts mit dem Faktor f (neue / alte Ausschlagmenge):
 * Alle Hopfengaben (gleiche g/L = etwa gleiche Bittere), Zusaetze, Salze, Milchsaeure und im freien Modus die Malzmengen.
 */
function scaleBatch(f){
  if(!(f>0)||!isFinite(f)||Math.abs(f-1)<1e-9) return;
  state.hops.forEach(h=>{ h.g=Math.round(h.g*f); });
  (state.adds||[]).forEach(a=>{ a.g=Math.round((+a.g||0)*f*10)/10; });
  Object.keys(state.water.salts).forEach(k=>{ state.water.salts[k]=Math.round(state.water.salts[k]*f*10)/10; });
  state.water.lac=Math.round(state.water.lac*f*10)/10;
  if(state.free) state.grist.forEach(g=>{ g.kg=Math.round((+g.kg||0)*f*100)/100; });
}
/**
 * Wechselt das Braugeraet (Profil oder eigenes Geraet): Parameter laden, Startwerte fuer Ausschlag, Verlust und
 * Ausbeute ins Rezept, Rezept auf die neue Ausschlagmenge skalieren (scaleBatch).
 */
function setDevice(id){
  if(!Object.prototype.hasOwnProperty.call(DEVICES,id)&&!state.customDevices.some(d=>d.id===id)) return;
  const oldVol=+$('vol').value;
  state.device=deviceParams(id);
  const D=state.device;
  $('vol').value=D.vol; $('loss').value=D.loss; $('eff').value=D.eff;
  scaleBatch(D.vol/oldVol);
  saveDevicePref(); renderDevice(); render();
}
/** Legt aus dem aktuellen Geraet ein neues eigenes Geraet mit dem Namen aus dem Feld 'devName' an und waehlt es. */
function createCustomDevice(){
  if(state.customDevices.length>=MAX_CUSTOM_DEVICES){ alert(`Höchstens ${MAX_CUSTOM_DEVICES} eigene Geräte.`); return; }
  const name=($('devName').value||'').trim().slice(0,40)||'Meine Anlage';
  let id; do{ id='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }while(state.customDevices.some(d=>d.id===id));
  state.device={...JSON.parse(JSON.stringify(state.device)),id,name};
  saveCustomDevice(); saveDevicePref(); renderDevice(); render();
}
/** Loescht das aktuelle eigene Geraet (nach Rueckfrage) und wechselt auf das Standardprofil, ohne das Rezept zu aendern. */
function deleteCustomDevice(){
  const D=state.device; if(!isCustomDeviceId(D.id)) return;
  if(!confirm(`„${D.name}“ löschen? Rezepte, die damit gespeichert wurden, bringen ihre Gerätewerte weiterhin mit.`)) return;
  state.customDevices=state.customDevices.filter(d=>d.id!==D.id); saveCustomDevices();
  state.device=deviceParams(DEFAULT_DEVICE); saveDevicePref(); renderDevice(); render();
}
/** Nach jeder Parameter-Aenderung: speichern (Vorgabe + ggf. eigenes Geraet), neu zeichnen. */
function deviceChanged(){ saveCustomDevice(); saveDevicePref(); renderDevice(); render(); }
/** Zeichnet Auswahl, Parameterfelder, Schalter, Name/Knoepfe und den Seitentitel passend zum aktuellen Geraet. */
function renderDevice(){
  const D=state.device, sel=$('device'), custom=isCustomDeviceId(D.id);
  sel.innerHTML='';
  const group=(label,items)=>{
    if(!items.length) return;
    const og=document.createElement('optgroup'); og.label=label;
    items.forEach(([k,n])=>og.appendChild(new Option(n,k)));
    sel.appendChild(og);
  };
  group('Profile',Object.entries(DEVICES).map(([k,d])=>[k,d.n]));
  group('Eigene Geräte',state.customDevices.map(d=>[d.id,d.name]));
  sel.value=D.id;
  const setv=(e,v)=>{ if(e&&document.activeElement!==e) e.value=v; };
  DEVICE_FIELDS.forEach(([k])=>setv($('dev_'+k),D[k]));
  DEVICE_FLAGS.forEach(([k])=>{ const e=$('dev_'+k); if(e) e.checked=!!D[k]; });
  setv($('dev_basket'),D.basket);
  setv($('devName'),custom?D.name:'');
  $('devName').placeholder=custom?'':'z. B. Meine Anlage';
  $('devSave').textContent=custom?'Als Kopie speichern':'Als neues eigenes Gerät speichern';
  $('devDelete').style.display=custom?'':'none';
  $('deviceReset').style.display=custom?'none':'';
  $('deviceInfo').textContent=[
    D.sparge?`Mit Nachguss: Hauptguss ${D.mashRatio} L/kg, Rest als Nachguss.`:'Ohne Nachguss: das gesamte Wasser kommt als Hauptguss in die Maische.',
    D.regulated?`Einmaischen: Wasser ${D.strikeLo}–${D.strikeHi} °C über die erste Rast, Gerät regelt nach.`:'Einmaischen: Wassertemperatur nach Formel.',
  ].join(' ');
  const t='Brau-Tool '+deviceName();
  document.title=t; const b=document.querySelector('.brand-t'); if(b) b.textContent=t;
  if(typeof runTools==='function') runTools();
}
/** Baut die Parameterfelder (nach Gruppen), verbindet alle Eingaben und Knoepfe und laedt Geraete + letzte Wahl. */
function initDevice(){
  const groups=[...new Set(DEVICE_FIELDS.map(f=>f[4]))];
  $('deviceFields').innerHTML=groups.map(g=>`<div class="dev-group"><b>${g}</b><div class="row" style="align-items:end">`+
    DEVICE_FIELDS.filter(f=>f[4]===g).map(([k,l,st,[lo,hi]])=>`<div><label>${l}</label><input id="dev_${k}" type="number" step="${st}" min="${lo}" max="${hi}"></div>`).join('')+
    '</div></div>').join('');
  $('deviceFlags').innerHTML=DEVICE_FLAGS.map(([k,l])=>`<label class="dev-flag"><input id="dev_${k}" type="checkbox"> ${l}</label>`).join('');
  DEVICE_FIELDS.forEach(([k,,,[lo,hi]])=>$('dev_'+k).onchange=e=>{
    const n=+e.target.value; if(e.target.value===''||!isFinite(n)){ e.target.value=state.device[k]; return; }
    const D=state.device; D[k]=Math.min(hi,Math.max(lo,n));
    if(D.strikeLo>D.strikeHi){ if(k==='strikeLo') D.strikeHi=D.strikeLo; else D.strikeLo=D.strikeHi; }
    e.target.value=D[k]; deviceChanged();
  });
  DEVICE_FLAGS.forEach(([k])=>$('dev_'+k).onchange=e=>{ state.device[k]=!!e.target.checked; deviceChanged(); });
  $('dev_basket').onchange=e=>{ state.device.basket=(e.target.value||'').trim().slice(0,30); e.target.value=state.device.basket; deviceChanged(); };
  $('devName').onchange=e=>{
    const D=state.device; if(!isCustomDeviceId(D.id)) return;
    const n=(e.target.value||'').trim().slice(0,40); if(n) D.name=n; e.target.value=D.name; deviceChanged();
  };
  $('device').onchange=e=>setDevice(e.target.value);
  $('devSave').onclick=createCustomDevice;
  $('devDelete').onclick=deleteCustomDevice;
  $('deviceReset').onclick=()=>{ state.device=deviceParams(state.device.id); deviceChanged(); };
  state.customDevices=loadCustomDevices();
  state.device=loadDevicePref();
  const D=state.device;
  $('vol').value=D.vol; $('loss').value=D.loss; $('eff').value=D.eff;
  renderDevice();
}
