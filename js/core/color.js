// ============================================================
// js/core/color.js
// Zweck:    Wandelt eine Biefarbe (SRM) in eine CSS-Farbe um (fuer Farbfeld, Schuettungsbalken).
// Genutzt von: ui/grist.js, report/charts.js, report/report.js
// ============================================================
/**
 * Stuetzpunkte der Bierfarb-Skala: [SRM-Wert, Hex-Farbe].
 * Zwischen zwei Punkten wird linear gemischt (siehe srmColor).
 */
const COLORS=[[1,'#FFE699'],[2,'#FFD878'],[3,'#FFCA5A'],[4,'#FFBF42'],[5,'#FBB123'],[6,'#F8A600'],[7,'#F39C00'],
  [8,'#EA8F00'],[9,'#E58500'],[10,'#DE7C00'],[11,'#D77200'],[12,'#CF6900'],[13,'#CB6200'],[14,'#C35900'],[15,'#BB5100'],
  [16,'#B54C00'],[17,'#B04500'],[18,'#A63E00'],[19,'#A13700'],[20,'#9B3200'],[22,'#8E2900'],[24,'#821E00'],[26,'#771900'],
  [28,'#6A0E00'],[30,'#5E0B00'],[33,'#520907'],[36,'#440607'],[40,'#36080A'],[50,'#1F0507'],[70,'#0F0B0A']];
/** Zerlegt eine Hex-Farbe wie '#F8A600' in [r, g, b]. */
const hex2rgb=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16));
/**
 * Liefert die CSS-Farbe fuer einen SRM-Wert.
 * Ablauf: passendes Intervall in COLORS suchen, dann Rot/Gruen/Blau linear interpolieren.
 * Unterhalb des ersten bzw. oberhalb des letzten Punktes wird dessen Farbe verwendet.
 */
function srmColor(s){
  if(s<=COLORS[0][0]) return COLORS[0][1];
  for(let i=1;i<COLORS.length;i++){
    if(s<=COLORS[i][0]){
      const [a,ca]=COLORS[i-1],[b,cb]=COLORS[i],t=(s-a)/(b-a),A=hex2rgb(ca),B=hex2rgb(cb);
      return 'rgb('+A.map((v,k)=>Math.round(v+(B[k]-v)*t)).join(',')+')';
    }
  }
  return COLORS[COLORS.length-1][1];
}
/** CSS-Farbe fuer einen EBC-Wert (z. B. Malzfarbe). */
const ebcColor=ebc=>srmColor(U.ebc2srm(ebc));
