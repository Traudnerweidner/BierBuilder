// ============================================================
// js/ui/theme.js
// Zweck:    Farbschema: automatisch (wie das Betriebssystem), hell oder dunkel – direkt waehlbar ueber drei
//           Knoepfe in der Kopfleiste. Die Wahl wird gemerkt.
// Speicher: localStorage 'bierapp-theme'
// ============================================================
/** Schluessel im localStorage fuer das Farbschema. */
const THEME_STORE='bierapp-theme';
/** Moegliche Farbschemata. */
const THEMES=['auto','light','dark'];
/** Setzt das Farbschema (data-theme am <html>-Element; 'auto' folgt prefers-color-scheme im CSS) und markiert den aktiven Knopf. */
function applyTheme(t){
  const th=THEMES.includes(t)?t:'auto', root=document.documentElement;
  if(root&&root.setAttribute) root.setAttribute('data-theme',th);
  document.querySelectorAll('[data-theme-set]').forEach(b=>{
    const on=b.dataset.themeSet===th; b.classList.toggle('active',on);
    if(b.setAttribute) b.setAttribute('aria-checked',on?'true':'false');
  });
  return th;
}
/** Waehlt ein Farbschema und merkt es. */
function setTheme(t){ const th=applyTheme(t); try{ localStorage.setItem(THEME_STORE,th); }catch(e){} return th; }
/** Liest die gemerkte Wahl, setzt sie und verbindet die drei Knoepfe (ein Klick = sofort umgeschaltet). */
function initTheme(){
  let t='auto'; try{ t=localStorage.getItem(THEME_STORE)||'auto'; }catch(e){}
  applyTheme(t);
  document.querySelectorAll('[data-theme-set]').forEach(b=>b.onclick=()=>setTheme(b.dataset.themeSet));
}
/** Gemerktes Farbschema sofort beim Laden setzen. Damit stimmt das Schema auch auf Impressum und Datenschutz,
 *  die nur diese Datei (im <head>) laden und initTheme nicht aufrufen. */
try{ applyTheme(localStorage.getItem(THEME_STORE)||'auto'); }catch(e){}
