// ============================================================
// js/core/units.js
// Zweck:    Umrechnungen zwischen metrischen und US-Einheiten sowie Dichte-Anzeigen.
// Genutzt von: calc/*, ui/*, report/*, features/tools.js – alle Einheiten-Umrechnungen laufen hier.
// ============================================================
/**
 * Einfache Umrechnungen: Brix, Farbe (EBC/SRM/Lovibond), Liter/Gallonen, kg/lb, g/oz, Grad C/F, ppm/Grad dH,
 * Druck (bar/psi) und CO2 (Volumen/g pro Liter).
 */
const U={
  p2brix:p=>p*1.04, brix2p:b=>b/1.04,
  ebc2srm:e=>e/1.97, srm2ebc:s=>s*1.97, srm2lov:s=>(s+0.76)/1.3546, lov2srm:l=>1.3546*l-0.76,
  l2gal:l=>l/3.78541, kg2lb:k=>k*2.20462, g2oz:g=>g*0.035274, c2f:c=>c*9/5+32, ppm2dh:p=>p/17.848,
  psi2bar:p=>p*0.0689476, bar2psi:b=>b*14.5038, co2vol2g:v=>v*1.977, co2g2vol:g=>g/1.977,
};
/** Formatiert Kilogramm als Text 'x lb y oz'. */
const lbOz=kg=>{ const oz=Math.round(U.kg2lb(kg)*160)/10, w=Math.floor(oz/16+1e-9); return `${w} lb ${(oz-w*16).toFixed(1)} oz`; };
/** Wandelt einen Messwert (Einheit 'p' = Plato, 'sg' oder 'brix') in Grad Plato um. */
const toPlato=(v,u)=>u==='p'?v:(u==='sg'?sg_to_plato(v):U.brix2p(v));
/** Text mit Grad Plato, SG und Brix fuer denselben Wert, z. B. '12.0 P  SG 1.048  12.5 Brix'. */
const allGravity=p=>`${p.toFixed(1)} °P · SG ${plato2sg(p).toFixed(3)} · ${U.p2brix(p).toFixed(1)} Brix`;
