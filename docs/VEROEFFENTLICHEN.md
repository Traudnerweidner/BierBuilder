# Veröffentlichen auf deutschem Webspace

Anleitung für den Betreiber der Seite. Für die Entwicklung und zum lokalen Testen reicht die [README](../README.md).

Gedacht für einen einfachen Webspace mit Apache (z. B. IONOS, Strato, all-inkl, Hetzner Webhosting, netcup).
Die App ist rein statisch – PHP und Datenbank werden nicht gebraucht.

## Einmalig beim Hoster (Kundenmenü)

1. Paket mit Server-Standort **Deutschland** wählen, Domain verbinden.
2. **SSL-Zertifikat** (Let's Encrypt, meist kostenlos) für die Domain aktivieren.
3. **Vertrag zur Auftragsverarbeitung (AVV)** nach Art. 28 DSGVO abschließen.
4. **Besucherstatistik** des Hosters ausgeschaltet lassen; Speicherdauer der **Server-Logs** nachsehen
   (oder IP-Anonymisierung einschalten, falls angeboten).

## Rechtstexte ausfüllen (nur lokal)

Das Repository ist öffentlich. `impressum.html` und `datenschutz.html` bleiben deshalb **Vorlagen mit Platzhaltern**;
die echten Angaben werden nie committet.

1. `docs/rechtstexte.beispiel.json` in den Projektordner kopieren und in **`rechtstexte.local.json`** umbenennen
   (die Datei steht in `.gitignore`).
2. Ausfüllen:

   | Schlüssel | Inhalt |
   |---|---|
   | `name`, `strasse`, `plzOrt` | ladungsfähige Anschrift (auch c/o- oder Impressums-Service-Adresse möglich, kein Postfach) |
   | `email` | Kontakt-E-Mail |
   | `telefon` | optional; leer lassen, dann entfällt die Zeile |
   | `hoster` | Name, Rechtsform und Anschrift des Hosting-Anbieters |
   | `logs` | ganzer Satz zur Speicherdauer der Server-Logs, z. B. „Die Server-Logdateien werden nach 7 Tagen automatisch gelöscht.“ (Wert aus dem Kundenmenü bzw. der Datenschutzerklärung des Hosters) |

3. `npm run dist` setzt die Angaben in die Kopien in `dist/` ein und entfernt dort die Ausfüll-Kommentare und
   Hinweis-Kästen. Die Dateien im Projekt bleiben unverändert. Fehlt eine Pflichtangabe, bricht `npm run dist` ab.

Die Angaben also **nicht** direkt in `impressum.html`/`datenschutz.html` eintragen und committen: Was einmal in der
Git-Historie steht, bleibt dort sichtbar, auch wenn es später gelöscht wird.

## Hochladen

```
npm test
npm run dist
```

`npm run dist` legt den Ordner `dist/` mit genau den nötigen Dateien an
(`index.html`, `impressum.html`, `datenschutz.html`, `favicon.svg`, `icon-maskable.svg`, `manifest.webmanifest`,
`sw.js`, `.htaccess`, `css/`, `js/`) und warnt,
solange noch Platzhalter in den Rechtstexten stehen (also ohne `rechtstexte.local.json`). Den **Inhalt** von `dist/` per SFTP/FTP
(z. B. mit FileZilla oder WinSCP) in das Web-Verzeichnis der Domain hochladen. Achtung: `.htaccess` beginnt
mit einem Punkt und wird in manchen Programmen erst nach „versteckte Dateien anzeigen“ sichtbar.

## `.htaccess` (liegt bei)

- leitet `http://` dauerhaft auf `https://` um,
- setzt Sicherheits-Header (Content-Security-Policy nur eigene Dateien, `nosniff`, kein Referrer, kein Einbetten in fremde Seiten),
- liefert `tests/`, `docs/`, `scripts/`, `dist/`, `node_modules/`, `.git*`, `README.md`, `package.json` nicht aus, falls sie versehentlich hochgeladen wurden,
- verhindert Verzeichnis-Listings, schaltet Komprimierung ein und sorgt dafür, dass Updates sofort ankommen.
- HSTS ist auskommentiert: erst einschalten, wenn HTTPS einige Tage fehlerfrei läuft.

Die CSP erlaubt keine Inline-Skripte. Neue Funktionen deshalb nur in `js/`-Dateien schreiben und
keine `onclick="..."`-Attribute verwenden – `deploy.test.js` prüft das.

## Nach dem Hochladen prüfen

- `http://deine-domain.de` leitet auf `https://` um, das Schloss-Symbol erscheint.
- Rezept speichern/laden, PDF-Export und Brauzettel (Pop-ups erlauben) funktionieren.
- Impressum und Datenschutz sind aus der Fußzeile erreichbar.
- In den Entwicklertools des Browsers (F12 → Konsole) erscheinen keine CSP-Fehlermeldungen.
- `https://deine-domain.de/README.md` liefert „404“.

## Später

- Werden externe Inhalte (Schriften, CDN, Analyse, Kontaktformular) oder neue localStorage-Schlüssel ergänzt,
  schlägt `privacy.test.js` fehl – dann zuerst die Datenschutzerklärung erweitern.
- Als Logo wird nur das selbst gezeichnete Bierglas (SVG in `index.html` und `favicon.svg`) verwendet. Keine Bilder aus dem Internet ohne geklärte Lizenz einbauen.
- Schrift für Überschriften: `css/fonts/SourceSerif4-Semibold.woff2` (Source Serif 4, SIL Open Font License) ablegen.
  Fehlt die Datei, wird automatisch eine Systemschrift (Charter/Georgia) genommen. Schriften nie von Google Fonts o. Ä. laden.
  **Lizenz beilegen:** Die SIL Open Font License verlangt, dass der Lizenztext mit der Schrift weitergegeben wird.
  Deshalb zusammen mit der Schrift `css/fonts/OFL.txt` ablegen (die Lizenzdatei aus dem offiziellen Download von
  Source Serif 4, GitHub `adobe-fonts/source-serif`, dort `LICENSE.md`, unter dem Namen `OFL.txt` speichern).
  `npm run dist` kopiert den ganzen Ordner `css` und nimmt beide Dateien mit. Für den Offline-Modus die Schrift zusätzlich in `sw.js` (Liste `FILES`) eintragen.
- Bilder, Schriften oder Code von anderen nur mit geklärter Lizenz einbauen und die Lizenzbedingungen
  (Lizenztext, Namensnennung) erfüllen. Beschreibungstexte nicht aus den BJCP-Richtlinien oder von Herstellerseiten
  kopieren – Zahlenwerte (Stilbereiche, Alphasäure, Malzfarbe) übernehmen ist in Ordnung, Texte selbst formulieren.
- Neue Marken (Geräte, Malze, Hefen, Programme) in der Aufzählung unter „Marken“ in `impressum.html` ergänzen.
- E-Mail-Adresse aus dem Impressum regelmäßig abrufen.
