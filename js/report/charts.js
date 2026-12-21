// ============================================================
// js/report/charts.js
// Zweck:    SVG-Diagramme fuer den Brautag-Ablauf. Alle Funktionen liefern SVG als Text zurueck.
// ============================================================
/**
 * Gedaempfte Farbpalette fuer Diagramme und Abschnitte des Brautag-Ablaufs (passt zu css/style.css).
 * Die Farben sind gut unterscheidbar, aber nicht grell; weisse Schrift bleibt auf allen Phasenfarben lesbar.
 */
const PAL={
  water:'#4a6a80', mash:'#a0703a', lauter:'#5e7a4a', heat:'#b06a45', boil:'#9a4535', cool:'#6a6383', ferm:'#3f7672', bottle:'#7d6b5a',
  hop:'#5e7a4a', target:'#3f6b3a',
  mashText:'#6b4a1f', fermText:'#2b5652', boilFill:'#f1dcd5', boilText:'#6e2a1f', wpFill:'#e4e1ec', wpText:'#443e5a',
  grid:'#ebe5da', grid2:'#f3efe8', axis:'#6e6052', text:'#2a211a', edge:'#8a7d6e',
};
/** Oeffnendes <svg>-Tag mit viewBox (skaliert auf die Breite). Das schliessende </svg> haengt die jeweilige Funktion an. */
const svgOpen=(w,h)=>`<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui,sans-serif" font-size="11">`;

/**
 * Macht aus den Rasten eine Zeit-Temperatur-Kurve: pro Rast ein Aufheiz-Abschnitt (Aufheizrate des Geraets,
 * state.device.rampRate in Grad C pro Minute, mindestens 1 Minute) und ein Halte-Abschnitt.
 * Rueckgabe: Punkte {t, T, hold} und die Gesamtdauer.
 */
function mashSeries(rests){
  const rate=Math.max(0.1,(state.device&&state.device.rampRate)||1);
  const pts=[]; let t=0, T=rests[0][0]; pts.push({t:0,T});
  rests.forEach((r,j)=>{
    if(j>0){ t+=Math.max(1,Math.abs(r[0]-T)/rate); pts.push({t,T:r[0]}); }
    t+=r[1]; pts.push({t,T:r[0],hold:true,min:r[1],name:r[2]}); T=r[0];
  });
  return {pts,total:t};
}
/** Liniendiagramm der Maischetemperatur ueber die Zeit mit Beschriftung der Rasten. */
function svgMash(rests){
  const {pts,total:t0}=mashSeries(rests), total=Math.max(t0,1), W=560,H=210,L=42,R=14,Tp=24,B=32;
  const temps=pts.map(p=>p.T), lo=Math.floor((Math.min(...temps)-5)/5)*5, hi=Math.ceil((Math.max(...temps)+5)/5)*5;
  const x=t=>L+t/total*(W-L-R), y=T=>Tp+(hi-T)/(hi-lo)*(H-Tp-B);
  let s=svgOpen(W,H);
  for(let T=lo;T<=hi;T+=5) s+=`<line x1="${L}" x2="${W-R}" y1="${y(T)}" y2="${y(T)}" stroke="${PAL.grid}"/><text x="${L-6}" y="${y(T)+4}" text-anchor="end" fill="${PAL.axis}">${T}°</text>`;
  const step=total>120?30:15;
  for(let t=0;t<=total;t+=step) s+=`<line x1="${x(t)}" x2="${x(t)}" y1="${Tp}" y2="${H-B}" stroke="${PAL.grid2}"/><text x="${x(t)}" y="${H-B+14}" text-anchor="middle" fill="${PAL.axis}">${t}</text>`;
  s+=`<text x="${(L+W-R)/2}" y="${H-4}" text-anchor="middle" fill="${PAL.axis}">Minuten</text>`;
  s+=`<polygon fill="${PAL.mash}" fill-opacity=".10" points="${x(0)},${y(lo)} ${pts.map(p=>x(p.t).toFixed(1)+','+y(p.T).toFixed(1)).join(' ')} ${x(total)},${y(lo)}"/>`;
  s+=`<polyline fill="none" stroke="${PAL.mash}" stroke-width="3" stroke-linejoin="round" points="${pts.map(p=>x(p.t).toFixed(1)+','+y(p.T).toFixed(1)).join(' ')}"/>`;
  pts.forEach(p=>{ s+=`<circle cx="${x(p.t)}" cy="${y(p.T)}" r="3.5" fill="${PAL.mash}"/>`; });
  pts.filter(p=>p.hold).forEach(p=>{ s+=`<text x="${x(p.t-p.min/2)}" y="${y(p.T)-9}" text-anchor="middle" font-weight="600" fill="${PAL.mashText}">${p.T}°C · ${p.min} min</text>`; });
  return s+'</svg>';
}
/**
 * Allgemeines Balkendiagramm. items: [{l: Beschriftung, v: Wert, t: Text am Balken, c: Farbe}].
 * Die Balkenlaenge ist proportional zum groessten Wert.
 */
function svgBars(items,o={}){
  if(!items.length) return '';
  const W=o.W||560, labelW=o.labelW||220, rowH=24, H=items.length*rowH+8;
  // Nur endliche Werte ins SVG schreiben: Infinity/NaN (z. B. bei leerer Ausschlagmenge) wuerden
  // als width="NaN" landen und die Browser-Konsole mit SVG-Fehlern fuellen.
  const val=it=>Number.isFinite(it.v)?it.v:0, max=Math.max(...items.map(val),1e-9);
  let s=svgOpen(W,H);
  items.forEach((it,i)=>{
    const y=4+i*rowH, v=val(it), w=Math.max(1,(W-labelW-80)*v/max);
    s+=`<text x="${labelW-8}" y="${y+14}" text-anchor="end" fill="${PAL.text}">${esc(it.l)}</text><rect x="${labelW}" y="${y+2}" width="${w}" height="16" rx="3" fill="${it.c||o.color||PAL.edge}"/><text x="${labelW+w+6}" y="${y+14}" fill="${PAL.text}">${esc(it.t!=null?it.t:v.toFixed(1))}</text>`;
  });
  return s+'</svg>';
}
/**
 * Zeitleiste des Kochens: Balken fuer Kochzeit (und Whirlpool), Markierungen fuer jede Hopfengabe.
 * Gaben zur gleichen Zeit werden zusammengefasst, Beschriftungen auf drei Hoehen verteilt.
 */
function svgBoil(m){
  const wpMax=Math.max(0,...m.wpHops.map(h=>h.t)), tot=m.boil+wpMax;
  const W=560,H=160,L=14,R=14,ay=108, x=t=>L+t/tot*(W-L-R);
  let s=svgOpen(W,H);
  s+=`<rect x="${x(0)}" y="${ay-14}" width="${x(m.boil)-x(0)}" height="28" rx="3" fill="${PAL.boilFill}" stroke="${PAL.boil}"/>`;
  s+=`<text x="${(x(0)+x(m.boil))/2}" y="${ay+4}" text-anchor="middle" font-weight="600" fill="${PAL.boilText}">Kochen ${m.boil} min</text>`;
  if(wpMax>0){
    s+=`<rect x="${x(m.boil)}" y="${ay-14}" width="${x(tot)-x(m.boil)}" height="28" rx="3" fill="${PAL.wpFill}" stroke="${PAL.cool}"/>`;
    s+=`<text x="${(x(m.boil)+x(tot))/2}" y="${ay+4}" text-anchor="middle" font-weight="600" fill="${PAL.wpText}">WP</text>`;
  }
  const step=m.boil>60?30:15;
  for(let t=0;t<=m.boil;t+=step) s+=`<text x="${x(t)}" y="${ay+30}" text-anchor="middle" fill="${PAL.axis}">${t}</text>`;
  s+=`<text x="${L}" y="${H-4}" fill="${PAL.axis}">Minuten ab Kochbeginn</text>`;
  const groups={};
  m.boilHops.forEach(h=>{ const tm=h.type==='fwh'?0:Math.max(0,m.boil-h.t); (groups[tm]=groups[tm]||[]).push(`${h.type==='fwh'?'VW: ':''}${HOPS[h.id].n} ${h.g} g`); });
  if(m.wpHops.length) groups[m.boil]=(groups[m.boil]||[]).concat(m.wpHops.map(h=>`WP: ${HOPS[h.id].n} ${h.g} g`));
  Object.keys(groups).map(Number).sort((a,b)=>a-b).forEach((tm,i)=>{
    const ly=22+(i%3)*20, xx=x(tm), anchor=xx>W*0.6?'end':'start';
    s+=`<line x1="${xx}" x2="${xx}" y1="${ly+3}" y2="${ay-14}" stroke="${PAL.boil}" stroke-dasharray="3 2"/><circle cx="${xx}" cy="${ly}" r="3.5" fill="${PAL.boil}"/>`;
    s+=`<text x="${xx+(anchor==='end'?-7:7)}" y="${ly+4}" text-anchor="${anchor}" fill="${PAL.text}">${esc(groups[tm].join(', '))}</text>`;
  });
  return s+'</svg>';
}
/** Balken fuer Calcium, Sulfat, Chlorid und Hydrogencarbonat des Brauwassers, gruener Strich = Stilziel. */
function svgIons(c,t){
  const rows=[['Calcium',c.ion.ca,t.ca,''],['Sulfat',c.ion.so4,t.so4,''],['Chlorid',c.ion.cl,t.cl,''],['Hydrogencarbonat',c.ion.hco3,t.hco3,'max. ']];
  const W=560,labelW=130,rowH=28,H=rows.length*rowH+8, mx=Math.max(...rows.map(r=>Math.max(r[1],r[2])))*1.15||1;
  const sx=v=>labelW+v/mx*(W-labelW-60);
  let s=svgOpen(W,H);
  rows.forEach((r,i)=>{
    const y=4+i*rowH;
    s+=`<text x="${labelW-8}" y="${y+16}" text-anchor="end" fill="${PAL.text}">${r[0]}</text><rect x="${labelW}" y="${y+3}" width="${Math.max(1,sx(r[1])-labelW)}" height="16" rx="3" fill="${PAL.water}"/>`;
    s+=`<text x="${sx(r[1])+5}" y="${y+16}" fill="${PAL.text}">${r[1].toFixed(0)} mg/l</text>`;
    s+=`<line x1="${sx(r[2])}" x2="${sx(r[2])}" y1="${y}" y2="${y+22}" stroke="${PAL.target}" stroke-width="2.5"/>`;
  });
  return s+`</svg><div class="legend note"><span><i class="sw" style="background:${PAL.water}"></i>Brauwasser</span><span><i class="sw" style="background:${PAL.target}"></i>Stilziel</span></div>`;
}
/** Liest aus einem Text wie 'ca. 7-8' die erste und letzte Zahl: [7, 8]. Wird fuer die Tage im Gaerplan benutzt. */
const dayNums=str=>{ const n=(String(str).match(/\d+/g)||['0']).map(Number); return [n[0],n[n.length-1]]; };
/**
 * Treppenkurve der Gaertemperatur ueber die Tage (aus den Zeilen des Gaerplans).
 * Dry-Hop-Zeilen bekommen eine gruene Markierung 'DH'.
 */
function svgFerm(plan){
  const rows=plan.map(r=>{ const [a,b]=dayNums(r[0]); return {a,b,T:r[1],txt:r[2]}; });
  const W=560,H=210,L=42,R=14,Tp=26,B=32;
  const xmax=Math.max(...rows.map(r=>r.b),rows[rows.length-1].a+1,2);
  const temps=rows.map(r=>r.T), lo=Math.floor((Math.min(...temps)-3)/5)*5, hi=Math.ceil((Math.max(...temps)+3)/5)*5;
  const x=d=>L+d/xmax*(W-L-R), y=T=>Tp+(hi-T)/(hi-lo)*(H-Tp-B);
  let s=svgOpen(W,H);
  for(let T=lo;T<=hi;T+=5) s+=`<line x1="${L}" x2="${W-R}" y1="${y(T)}" y2="${y(T)}" stroke="${PAL.grid}"/><text x="${L-6}" y="${y(T)+4}" text-anchor="end" fill="${PAL.axis}">${T}°</text>`;
  const step=xmax>21?7:(xmax>10?2:1);
  for(let d=0;d<=xmax;d+=step) s+=`<line x1="${x(d)}" x2="${x(d)}" y1="${Tp}" y2="${H-B}" stroke="${PAL.grid2}"/><text x="${x(d)}" y="${H-B+14}" text-anchor="middle" fill="${PAL.axis}">${d}</text>`;
  s+=`<text x="${(L+W-R)/2}" y="${H-4}" text-anchor="middle" fill="${PAL.axis}">Tag</text>`;
  const pts=[];
  rows.forEach((r,i)=>{ const x1=i<rows.length-1?rows[i+1].a:Math.max(r.b,r.a+1); pts.push([r.a,r.T],[x1,r.T]); });
  s+=`<polyline fill="none" stroke="${PAL.ferm}" stroke-width="3" stroke-linejoin="round" points="${pts.map(p=>x(p[0]).toFixed(1)+','+y(p[1]).toFixed(1)).join(' ')}"/>`;
  rows.forEach((r,i)=>{
    const x1=i<rows.length-1?rows[i+1].a:Math.max(r.b,r.a+1);
    if(x1-r.a>=xmax*0.06) s+=`<text x="${x((r.a+x1)/2)}" y="${y(r.T)-8}" text-anchor="middle" font-weight="600" fill="${PAL.fermText}">${r.T}°C</text>`;
    if(/Dry Hop/.test(r.txt)) s+=`<polygon points="${x(r.a)},${y(r.T)+10} ${x(r.a)-6},${y(r.T)+19} ${x(r.a)+6},${y(r.T)+19}" fill="${PAL.hop}"/><text x="${x(r.a)+9}" y="${y(r.T)+18}" fill="${PAL.hop}" font-weight="600">DH</text>`;
  });
  return s+'</svg>';
}
/** Gestapelter Balken der Schuettung. Jedes Malz erscheint in seiner eigenen Biefarbe, Anteil als Prozentzahl. */
function svgGrist(r){
  const W=560,H=44; let s=svgOpen(W,H), xx=0;
  r.parts.forEach(p=>{
    const w=W*p.g.pct/100; if(!(w>0)) return; // auch NaN abfangen (NaN<=0 waere false)
    const col=ebcColor(MALTS[p.g.id].ebc), dark=MALTS[p.g.id].ebc>60;
    s+=`<rect x="${xx}" y="4" width="${w}" height="36" fill="${col}" stroke="${PAL.edge}" stroke-width=".7"/>`;
    if(w>38) s+=`<text x="${xx+w/2}" y="27" text-anchor="middle" font-weight="600" fill="${dark?'#fff':PAL.text}">${p.g.pct.toFixed(0)}%</text>`;
    xx+=w;
  });
  return s+'</svg>';
}
/**
 * Phasen des Brautags mit geschaetzter Dauer aus den Geraeteparametern (state.device):
 * Wasser aufheizen (heatMin), Maischen (aus der Kurve), Laeutern (lauterMin), Aufheizen zum Kochen (boilHeatMin),
 * Kochen, Whirlpool (mindestens 15 min) und Kuehlen (coolMin).
 */
function brewdayPhases(m){
  const D=state.device, wpMax=Math.max(0,...m.wpHops.map(h=>h.t));
  return [
    {n:'Wasser aufheizen',min:Math.round(D.heatMin),c:PAL.water},
    {n:'Maischen',min:Math.round(mashSeries(m.rests).total),c:PAL.mash},
    {n:D.sparge?'Läutern & Nachguss':'Läutern (ohne Nachguss)',min:Math.round(D.lauterMin),c:PAL.lauter},
    {n:'Aufheizen zum Kochen',min:Math.round(D.boilHeatMin),c:PAL.heat},
    {n:'Kochen',min:m.boil,c:PAL.boil},
    {n:'Whirlpool & Kühlen',min:Math.round(Math.max(wpMax,15)+D.coolMin),c:PAL.cool},
  ];
}
/** Gestapelter Zeitbalken ueber die Phasen des Brautags (Minuten innerhalb der Balken). */
function svgPhases(ph){
  const tot=Math.max(1,ph.reduce((a,p)=>a+p.min,0)), W=560,H=44; let s=svgOpen(W,H), xx=0;
  ph.forEach(p=>{
    const w=W*p.min/tot;
    s+=`<rect x="${xx}" y="4" width="${w}" height="36" fill="${p.c}"/>`;
    if(w>34) s+=`<text x="${xx+w/2}" y="27" text-anchor="middle" font-weight="600" fill="#fff">${p.min}'</text>`;
    xx+=w;
  });
  return s+'</svg>';
}
