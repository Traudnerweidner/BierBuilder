// ============================================================
// js/report/css.js
// Zweck:    Stylesheet fuer den Brautag-Ablauf. Wird auf der Seite eingebunden UND in das PDF-Fenster kopiert.
// ============================================================
/** CSS fuer Kacheln, Abschnitte, Tabellen und SVG im Brautag-Ablauf (Klasse .rp). */
const REPORT_CSS=`
.rp{font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#2a211a;font-size:13px;line-height:1.45}
.rp h2,.rp h3{font-family:"Source Serif 4","Iowan Old Style",Charter,Georgia,serif;font-weight:600}
.rp h2{font-size:1.3rem;margin:.1rem 0 .4rem}
.rp .tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:.5rem;margin:.5rem 0}
.rp .tile{border:1px solid #e4dac9;border-radius:4px;padding:.45rem .6rem;background:#fffdf8}
.rp .tile small{display:block;color:#6e6052}
.rp .tile b{font-size:1.15rem;font-weight:600}
.rp .sec{border:1px solid #e4dac9;border-left:3px solid var(--c,#8f4f1c);border-radius:0 4px 4px 0;padding:.6rem 1rem;margin:.8rem 0;background:#fffdf8;break-inside:avoid;page-break-inside:avoid}
.rp .sec h3{margin:0 0 .4rem;font-size:1.05rem;color:#2a211a}
.rp .cols{display:flex;gap:1rem;flex-wrap:wrap}
.rp .cols>div{flex:1;min-width:240px}
.rp table{border-collapse:collapse;width:100%;font-size:.92em}
.rp td,.rp th{border-bottom:1px solid #e4dac9;padding:.25rem .4rem;text-align:left;vertical-align:top}
.rp svg{max-width:100%;height:auto;display:block}
.rp .legend{margin:.3rem 0}
.rp .legend span{display:inline-block;margin-right:.8rem;white-space:nowrap}
.rp .sw{display:inline-block;width:11px;height:11px;border-radius:2px;margin-right:4px;vertical-align:middle;border:1px solid #cdbfa8}
.rp .note{color:#6e6052;font-size:.85em}
.rp h4{margin:.5rem 0 .2rem;font-size:.95rem}
.rp th{font-size:.85em;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:#6e6052;border-bottom:1px solid #cdbfa8}
`;
