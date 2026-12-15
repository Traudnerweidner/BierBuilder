// ============================================================
// js/core/format.js
// Zweck:    Grundformeln fuer Stammwuerze und Zahlenformat.
// Genutzt von: calc/*, ui/*, report/*
// ============================================================
/**
 * Rechnet Grad Plato (Stammwuerze) in die spezifische Dichte (SG) um.
 * Formel: SG = 1 + P / (258,6 - 0,8796 * P).   Beispiel: 12 Grad P -> SG 1,048
 */
const plato2sg = p => 1 + p/(258.6-0.8796*p);
/**
 * Umkehrung: Dichte (SG) in Grad Plato (Polynom dritten Grades).
 * Beispiel: SG 1,048 -> 12 Grad P
 */
const sg_to_plato = sg => -616.868+1111.14*sg-630.272*sg*sg+135.997*sg*sg*sg;
/** Zahl als Text mit d Nachkommastellen (Standard 1). */
const fmt = (x,d=1)=>Number(x).toFixed(d);
/** Maskiert &, <, >, " und ' fuer sicheren Text in HTML/SVG (auch in Attributen). */
const esc = s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
