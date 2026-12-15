// ============================================================
// js/features/calendar.js
// Zweck:    Gaerplan als Kalenderdatei (.ics, iCalendar) fuer Google-, Apple- oder Outlook-Kalender.
// Benoetigt: calc/fermentation.js (fermCalc, fermPlan, dayDate, readyInfo), report/charts.js (dayNums)
// ============================================================
/** Datum als iCalendar-Datum JJJJMMTT. */
const icsDate=d=>`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
/** Maskiert Text fuer iCalendar (Backslash, Semikolon, Komma, Zeilenumbruch). */
const icsEsc=s=>String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
/** Faltet eine Zeile nach hoechstens 75 Byte (RFC 5545: Fortsetzungszeilen beginnen mit einem Leerzeichen, UTF-8 wird mitgezaehlt). */
function icsFold(line){
  let out='', n=0;
  for(const ch of line){
    const cp=ch.codePointAt(0), b=cp<0x80?1:cp<0x800?2:cp<0x10000?3:4;
    if(n+b>75){ out+='\r\n '; n=1; }
    out+=ch; n+=b;
  }
  return out;
}
/**
 * Baut die Kalenderdatei: Brautag, jede Zeile des Gaerplans als ganztaegiger Termin (von Tag a bis Tag b),
 * Zugaben in Gaerung/Reifung und 'Trinkfertig'. Rueckgabe: Text mit CRLF-Zeilenenden.
 */
function icsText(){
  const f=fermCalc(), name=$('rName').value||STYLES[state.style].n, dhs=state.hops.filter(h=>h.type==='dh');
  const plan=fermPlan(fermProfile(f.y),f.y,dhs), stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
  const uid=(i)=>`bierapp-${icsDate(dayDate(0))}-${i}-${Math.abs([...name].reduce((a,c)=>a*31+c.charCodeAt(0)|0,7))}@brau-tool`;
  const ev=[], add=(a,b,sum,desc)=>ev.push(['BEGIN:VEVENT',`UID:${uid(ev.length)}`,`DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${icsDate(dayDate(a))}`,`DTEND;VALUE=DATE:${icsDate(dayDate(b+1))}`,
    `SUMMARY:${icsEsc(sum)}`,`DESCRIPTION:${icsEsc(desc)}`,'TRANSP:TRANSPARENT','END:VEVENT']);
  add(0,0,`🍺 Brautag: ${name}`,`${STYLES[state.style].n}, ${(+$('og').value).toFixed(1)} °P, Hefe ${f.y.n} (${yeastShort(f)}).`);
  plan.forEach(r=>{ const [a,b]=dayNums(r[0]); if(a===0&&b===0) return; add(a,b,`${name}: ${r[2].split(/[.:]/)[0].slice(0,60)}`,`Tag ${r[0]}, ${r[1]} °C: ${r[2]}`); });
  state.adds.filter(a=>ADJUNCTS[a.id]&&a.when==='ferm').forEach(a=>add(+a.t||0,+a.t||0,`${name}: ${ADJUNCTS[a.id].n} zugeben`,`${a.g} g ${ADJUNCTS[a.id].n}. ${ADJUNCTS[a.id].hint||''}`));
  const rd=readyInfo(); if(rd) add(rd.min,rd.min,`${name}: trinkfertig (ca.)`,`Frühestens trinkfertig, spätestens nach ca. ${rd.max} Tagen ab Brautag.`);
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Brau-Tool//Gaerplan//DE','CALSCALE:GREGORIAN','METHOD:PUBLISH',...ev.flat(),'END:VCALENDAR'].map(icsFold).join('\r\n')+'\r\n';
}
/** Laedt die Kalenderdatei herunter (Dateiname aus dem Rezeptnamen). */
function downloadIcs(){
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([icsText()],{type:'text/calendar'}));
  a.download=exportFileName($('rName').value||STYLES[state.style].n).replace(/\.json$/,'.ics'); a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
