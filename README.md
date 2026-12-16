# BierBuilder (BierApp) – Brau-Tool für All-in-One-Braugeräte

Ein Brau-Rechner für Hobbybrauer: vom Rezept über Wasser, Maischen und Gärung bis zum fertigen
Brautag-Ablauf als PDF. Standardgerät ist der **Grainfather G30**, weitere Geräte sind wählbar.
Läuft komplett im Browser – ohne Server, ohne Installation, ohne Internet.

**Als App / offline:** Auf dem Webspace (https) installiert der Browser das Brau-Tool auf Wunsch als App
(Knopf „Als App installieren“ in der Fußzeile bzw. „Zum Startbildschirm“). Nach dem ersten Aufruf funktioniert
es auch ohne Internet. Neue Dateien in `index.html` müssen zusätzlich in `sw.js` (Liste `FILES`) stehen – das prüft `tests/pwa.test.js`.

**BeerXML:** Rezepte aus BeerSmith, Brewfather, Little Bock oder Kleiner Brauhelfer lassen sich über dieselben
Import-Felder wie JSON-Dateien laden (Format wird erkannt). Unbekannte Malze, Hopfen und Hefen werden durch die
ähnlichste Zutat ersetzt; jede Ersetzung steht als Hinweis im Tab Rezept. Export über „Export (BeerXML)“.

## Schnellstart

1. Repository klonen (`git clone https://github.com/Traudnerweidner/BierBuilder.git`) oder als ZIP herunterladen.
2. `index.html` per Doppelklick im Browser öffnen (Chrome, Firefox, Edge, Safari).
   Mit Offline-Modus und denselben Sicherheits-Headern wie beim Hoster: `npm start` und
   http://localhost:8000 öffnen (siehe „Lokal testen“).
3. Im Tab **Start** das Braugerät wählen und das Rezept beginnen – nach Vorlage, selbst gestaltet oder aus einem gespeicherten Rezept. Danach führen die Tabs der Reihe nach durch alles Weitere.

## Braugeräte

| Gerät | Nachguss | max. Schüttung | Verdampfung | Startwert Ausschlag |
|---|---|---|---|---|
| **Grainfather G30** (Standard) | ja | 8 kg | 3,5 L/h | 23 L |
| Grainfather G40 | ja | 12 kg | 4 L/h | 35 L |
| Grainfather G70 | ja | 20 kg | 6 L/h | 60 L |
| BrewZilla 35 L | ja | 9 kg | 3 L/h | 23 L |
| Speidel Braumeister 20 L | nein | 5 kg | 2 L/h | 20 L |
| Topf / Einkocher (BIAB) | nein | 6 kg | 4 L/h | 20 L |

**Eigene Anlage:** Im Tab **Start** unter „Geräteparameter anpassen / eigenes Gerät anlegen“ ein ähnliches Profil wählen, Werte
anpassen, Namen eintragen und **„Als neues eigenes Gerät speichern“**. Eigene Geräte stehen danach in der
Auswahl unter „Eigene Geräte“; Änderungen an ihnen werden automatisch gespeichert.

Einstellbar pro Gerät:

| Gruppe | Parameter |
|---|---|
| Bauart | Läutern mit/ohne Nachguss, Temperaturregelung (Einmaischen x–y °C über Rast oder nach Formel), Name des Malzbehälters |
| Kapazität | max. Schüttung, max. Ausschlag (Warnungen) |
| Wasser & Verluste | Hauptguss L/kg, Wasser im Treber, Totraum, Verdampfung, Verlust im Gärbehälter (Flaschenmenge) |
| Zeiten Brautag | Wasser aufheizen, Aufheizrate zwischen Rasten, Läutern, Aufheizen zum Kochen, Kühlen |
| Startwerte | Ausschlagmenge, Verlust Kessel → Gärbehälter, Sudhausausbeute |

- **Ohne Nachguss** (Braumeister-Prinzip, klassisches BIAB) kommt das gesamte Wasser als Hauptguss in die Maische.
- Beim Gerätewechsel werden die Startwerte ins Rezept übernommen. Hopfen, Salze und Milchsäure werden auf die
  neue Menge skaliert (gleiche g/L, damit bleibt die Bittere etwa gleich).
- Das zuletzt gewählte Gerät wird gemerkt. Jedes Rezept speichert sein Gerät mit allen Werten. Beim Laden oder
  Importieren gilt das Rezeptgerät nur für dieses Rezept – das gemerkte Standardgerät bleibt unverändert. Wird ein
  Rezept mit einem fremden eigenen Gerät importiert, wird das Gerät in die eigene Liste übernommen. Ältere Rezepte
  ohne Geräteangabe werden als Grainfather G30 geladen.
- **Nur die G30-Werte sind die bisherigen Werte der App.** Die anderen Profile sind Richtwerte und
  sollten mit eigenen Messungen abgeglichen werden (Verdampfung: Braukasten → „Verdampfungsrate messen“ → übernehmen).
- Nicht abgebildet sind Mehrgeräte-Anlagen (getrennter Heißwasser-, Maische- und Läuterbottich) als eigene Gefäße;
  sie lassen sich über Totraum, Verluste und Zeiten näherungsweise beschreiben.

## Funktionen

Die App ist in acht Tabs aufgeteilt, die der Reihenfolge des Brauens folgen. Jeder Tab beginnt mit einer kurzen
Einleitung, jeder Abschnitt und jeder Hilfsrechner hat eine Ein-Satz-Beschreibung.

| Tab | Inhalt |
|---|---|
| **1 Start** | Schritt 1: Braugerät (Profile, eigene Geräte). Schritt 2: **ein Fenster „Rezept beginnen“** mit Umschalter zwischen zwei Wegen – **Nach Vorlage** (Bierstil wählen oder ein Vorbild-Bier aus der Liste, dann setzt sich der Stil automatisch; danach *fertige Vorlage übernehmen* oder *auf Zielwerte anpassen* – Alkohol, Farbe, Bittere, mit Erklärung) und **Selbst gestalten** (komplett leeres Rezept ohne Stilvorgabe: keine Malze, kein Hopfen, kein Stil-Check; wahlweise kg-Modus). Am Ende des Fensters: **gespeichertes Rezept laden oder Datei importieren**. Hat sich das aktuelle Rezept geändert, fragt das Tool vor dem Ersetzen nach. |
| **2 Rezept** | Zeigt, womit gestartet wurde. Bierstil (mit Brauhinweis bei Sauer-/Starkbieren), Stammwürze, Ausschlagmenge, Sudhausausbeute. Schüttung im Stil-Modus (Anteile in %) oder frei (kg), Farbe (EBC/SRM), Alkohol, Stil-Check. Hopfenplan mit IBU nach Tinseth: einstellbare Kochzeit, Vorderwürze, Kochen, Whirlpool, Dry Hop, pro Gabe als Pellets/Dolden/Cryo, No-Chill-Option, Vorschlag für die Bittergabe (Hinweis, wenn die IBU vom Ziel abweichen; Mengen ändern sich nur auf Klick), BU:GU. **Hopfenaroma (Schätzung)**: Hopfenöl-Index, Aromaprofil und Vergleichstabelle mit typischen Stilen. **Hefe** (Trocken- und Flüssighefen, Kveik, Saison, belgisch, Sauerbier, Brett) mit Vergärungsgrad, Temperaturbereich und Dosierung. **Zucker, Frucht & Gewürze** (in Stammwürze, Farbe und Vergärung eingerechnet). |
| **3 Wasser** | Ausgangswasser mit Profilen (Nürnberg Zentral/Nord/Süd/Ost nach N-ERGIE-Analyse 2026, Adelsdorf, München, Pilsen, Dortmund, Wien, Burton, London, Dublin, Edinburgh, Osmose) und eigenen gespeicherten Profilen, Osmose-Anteil, Brausalze (inkl. Magnesiumchlorid, Kalk, Kalkhydrat), Säure wählbar (Milchsäure 80 %, Phosphorsäure 10/75/85 %) bzw. Sauermalz, berechneter Maische-pH und automatische Wasser-Empfehlung zum Stil. |
| **4 Maischen & Gärung** | Rasten (anpassbar), Einmaischtemperatur, Gärtemperatur zur gewählten Hefe, Gärplan Tag für Tag mit Datum ab dem Brautag und **Kalender-Export (.ics)**, Lagerzeit, Karbonisierung (Zucker für Flaschen, Fassdruck). |
| **5 Brautag** | Kompletter Ablauf mit Diagrammen (Temperaturkurve, Hopfengaben, Gärplan), Zusätze und Aroma-Schätzung, Export als PDF über den Druckdialog. **Brautag-Modus**: Vollbild für den Kessel, Schritt für Schritt (Wasser, Einmaischen, jede Rast, Läutern, Kochen, Whirlpool, Anstellen) mit großem Timer; jede Hopfen- und Zusatzgabe meldet sich zur richtigen Minute mit Ton, Vibration und Hinweis. Der Bildschirm bleibt an (Wake Lock), Schritt und Timer überstehen das Neuladen der Seite. |
| **6 Einkauf & Rezepte** | Rezepte speichern/laden/löschen, JSON-Export/-Import, druckbarer Brauzettel zum Abhaken. **Datensicherung**: alle Daten des Browsers (Rezepte, aktuelles Rezept, Geräte, Wasserprofile, Lager, Sudbuch, Farbschema) mit „Alles sichern“ in eine Datei und von dort wiederherstellen. **Zutatenlager** (Malz, Hopfen, Hefe, Zusätze) mit Abbuchen nach dem Brautag. Einkaufsliste mit Sicherheitszuschlag, Hopfen-Packungsgrößen, Flaschenanzahl und Abzug des Lagerbestands – zum Abhaken, Kopieren und Drucken. |
| **7 Braukasten** | Hilfsrechner (per Knopf mit den Rezeptwerten vorbelegt): Sudhausausbeute, Alphasäure, °P/SG/Brix, IBU-Einzelrechner, Hopfenalterung, Aräometer-Korrektur, Refraktometer, Alkohol & Vergärungsgrad, Verdünnen/Aufstärken, Hefestarter, Strike-Wasser, Verdampfungsrate, Priming-Zucker, Karbonisierungsdruck, Farbumrechnung, Rezeptwerte in allen Einheiten. |
| **8 Sudbuch** | Jeder gebraute Sud mit Planwerten (aus dem Rezept beim Eintragen), gemessenen Ist-Werten (Würze vor/nach dem Kochen, Stammwürze, Menge im Gärbehälter, Restextrakt), Notizen und Bewertung. Vergleich Plan/Ist mit berechneter Sudhausausbeute, Verdampfung, Alkohol und Vergärungsgrad; gemessene Ausbeute per Knopf ins Rezept, Verdampfung ins Gerät übernehmen; Rezept eines Suds wieder laden. Eintragen auch am Ende des Brautag-Modus. |

**Bedienung:** Farbschema direkt wählbar über drei Knöpfe oben rechts (◐ automatisch, ☀ hell, ☾ dunkel), „Rückgängig“ nach dem Löschen einer Zeile
(Malz, Hopfen, Zusatz, Rast; auch Strg+Z), Tabs mit Pfeiltasten bedienbar, Beschriftungen mit den Feldern verknüpft,
Bewertungen zusätzlich mit Zeichen (✓ ⚠ ✗), breite Tabellen auf dem Handy seitlich scrollbar.

**Enthaltene Bierstile (31):** Helles Lager, Pils, Dortmunder Export, Fränkisches Kellerbier, Fränkisches Landbier,
Wiener Lager, Märzen / Festbier, Nürnberger Rotbier, Münchner Dunkel, Schwarzbier, Rauchbier, Bock, Doppelbock,
Hefeweizen, Dunkles Weizen, Kölsch, Altbier, Berliner Weisse, Gose, Witbier, Saison, Tripel, Irish Red Ale, Brown
Ale, Porter, Dry Stout, Barley Wine, American Pale Ale, West Coast IPA, NEPA, NEIPA. Dazu 44 kommerzielle Biere als Vorlage zum Nachbrauen.

## Daten und Speicherung

- Rezepte liegen im `localStorage` des Browsers (Schlüssel `brau-rezepte-g30`, das gewählte Gerät unter
  `bierapp-device`, eigene Geräte unter `bierapp-devices`). Sie bleiben nur in
  diesem Browser auf diesem Rechner. **Für Backups oder den Umzug auf einen anderen Rechner „Alles sichern“ (Tab Einkauf & Rezepte → Datensicherung) nutzen,
  zum Weitergeben einzelner Rezepte den JSON-Export.**
- Das gerade bearbeitete Rezept wird nach jeder Änderung automatisch als Entwurf gemerkt (`bierapp-entwurf`) und
  beim nächsten Öffnen wiederhergestellt – inklusive Name und „ungespeicherte Änderungen“-Status. Der Entwurf
  ersetzt nicht das Speichern unter einem Namen.
- Speichern unter einem schon vorhandenen Namen fragt vor dem Überschreiben nach.
- Weitere Schlüssel: eigene Wasserprofile `bierapp-wasser`, Zutatenlager `bierapp-lager`, Farbschema `bierapp-theme`,
  Fortschritt im Brautag-Modus `bierapp-brautag` (wird beim Abschließen gelöscht), Sudbuch `bierapp-sudbuch`,
  zuletzt geöffneter Tab `bierapp-tab`. Alle stehen in `datenschutz.html`.
- Importierte Rezepte werden vor dem Laden geprüft. Dateien mit unbekanntem Stil, Malz oder Hopfen
  werden abgelehnt, ungültige Werte verworfen.
- Es werden keine Daten an einen Server geschickt.

## Ordnerstruktur

```
BierApp/
├── index.html              Seitenaufbau (nur HTML, lädt CSS und Skripte)
├── impressum.html          Impressum (Platzhalter ausfüllen!)
├── Trinkwasser-Analysewerte.pdf  Quelle der Nürnberger Wasserwerte (N-ERGIE-Analyse, wird nicht hochgeladen)
├── datenschutz.html        Datenschutzerklärung (Platzhalter ausfüllen!)
├── favicon.svg             Browser-Icon (selbst gezeichnetes Bierglas, kein fremdes Bild)
├── icon-maskable.svg       App-Symbol mit Rand für die Installation als App
├── manifest.webmanifest    App-Beschreibung für die Installation (PWA)
├── sw.js                   Service Worker: Offline-Nutzung (nur über https:// oder localhost)
├── package.json            nur für `npm start`, `npm run start:lan`, `npm test` und `npm run dist` (keine Abhängigkeiten)
├── .htaccess               Server-Konfiguration für Apache-Webspace (HTTPS, Sicherheits-Header)
├── scripts/dist.js         stellt die hochzuladenden Dateien in dist/ zusammen
├── scripts/serve.js        lokaler Testserver für `npm start`
├── css/
│   ├── style.css           Design (Papierweiß, Braun, Kupfer-Akzent; Farben als CSS-Variablen)
│   └── fonts/              optionale lokale Schrift für Überschriften (Source Serif 4, siehe unten)
├── docs/
│   └── architektur.html    Bebilderte Architektur-Übersicht (im Browser öffnen)
├── tests/                  Unit-Tests (node --test)
│   └── helpers/load.js     lädt die Skripte wie der Browser
└── js/
    ├── core/               Grundlagen: Zustand, Formeln, Escaping, Farben, Einheiten
    ├── data/               Datenbanken: Malze, Stile, Hopfen, Wasser, Hefen, Rasten, Lagerzeiten, Biere, Braugeräte
    ├── calc/               Berechnungen ohne Oberfläche
    ├── ui/                 Darstellung einzelner Abschnitte der Seite
    ├── report/             Brautag-Ablauf, Diagramme (SVG), PDF-Export
    ├── features/           Speichern, Datensicherung, Brautag-Modus, Sudbuch, BeerXML-Import/-Export, Offline/Installation, Brauzettel, Einkaufshilfe, Braukasten
    └── main.js             Start: Events anschließen, erste Darstellung
```

## Datenfluss

```mermaid
flowchart LR
    A[Eingaben auf der Seite] --> B[state]
    B --> C[calc/*  Berechnungen]
    D[data/*  Datenbanken] --> C
    C --> E[ui/*  Abschnitte]
    C --> F[report/*  Brautag-Ablauf + PDF]
    E --> G[Seite]
    F --> G
    B --> H[features/storage  localStorage / JSON]
```

Jede Änderung ruft `render()` (in `js/ui/render.js`) auf. Es berechnet alles neu und
zeichnet alle Abschnitte neu.

## Ladereihenfolge (wichtig)

Die Dateien sind klassische Skripte ohne Module (so funktioniert die App auch per Doppelklick
von der Festplatte). Alles liegt im gemeinsamen globalen Namensraum, deshalb zählt die Reihenfolge
in `index.html`:

1. `core/`  Zustand und Grundformeln
2. `data/`  Datenbanken
3. `calc/`  Berechnungen
4. `ui/`    Darstellung
5. `report/`  Brautag-Ablauf und PDF
6. `features/`  Speichern, Brauzettel, Einkauf, Braukasten
7. `ui/nav.js`  Tab-Navigation (nach `features/`, weil sie deren Funktionen nutzt)
8. `main.js`  zuletzt, denn es verbindet alles

## Wo ändere ich was?

| Ich möchte ... | Datei |
|---|---|
| einen neuen Bierstil ergänzen | `data/styles.js`, `data/abv-ranges.js`, `data/hops.js` (HOPSTYLE), `data/water.js` (WSTYLE), `data/yeast.js` (FSTYLE), `data/mash.js`, `data/lager.js` |
| die Tabs / Menüpunkte ändern | `index.html` (Kopfleiste und `<section class="panel">`), `js/ui/nav.js` |
| ein neues Braugerät | `data/devices.js` (Eintrag in `DEVICES`) |
| Biere für „Bier nachbrauen“ ergänzen | `data/beers.js` (Name, Stil, Alkohol, Farbe, Bittere) |
| ein neues Malz | `data/malts.js` (MALTS und Gruppe in MALT_GROUPS) und `data/water.js` (MALT_PH) – siehe Kurzanleitung unten |
| eine Hopfensorte | `data/hops.js` (HOPS, Gruppe in HOP_GROUPS, Öl/Aroma in HOP_OIL; im Dropdown alphabetisch sortiert) |
| Zucker, Frucht, Gewürze ergänzen | `data/adjuncts.js` (ADJUNCTS und Gruppe in ADJUNCT_GROUPS) |
| Wasserprofile oder Säuren | `data/water.js` (WATER_PROFILES, ACIDS, SALTS) |
| Wasserwerte Nürnberg anpassen | `data/water.js` (NBG_ZONES) |
| eine Hefe ergänzen | `data/yeast.js` (YEASTS mit `liq: true` für Flüssighefe, Gruppe in YEAST_GROUPS, passende Stile in FSTYLE) |
| Lagerzeiten ändern | `data/lager.js` |
| die Rechenformel für IBU / Farbe / Wasser / Karbonisierung ändern | `calc/hops.js`, `calc/recipe.js`, `calc/water.js`, `calc/fermentation.js`, `calc/mash.js`; Einheiten-Umrechnungen in `core/units.js` (U). Formeln stehen nur in `calc/` und `core/` – `ui/`, `report/` und `features/` rufen sie nur auf |
| Farben oder Design ändern | `css/style.css` (Variablen oben) |
| Diagramme oder PDF-Layout ändern | `report/charts.js`, `report/css.js`, `report/report.js` |
| einen neuen Hilfsrechner | Formel in `calc/tools.js`, Anzeige in `features/tools.js` (HTML dazu in `index.html`) |

## Rezept ohne Stilvorgabe

„Selbst gestalten“ nutzt den internen Stil `eigen` („Eigenes Rezept (ohne Stilvorgabe)“, `none: true` in
`data/styles.js`). Er hat eine leere Schüttung, keine Hopfengaben und neutrale Startwerte für Wasser, Rasten,
Hefen (alle Hefen wählbar) und Reifung. Stilbereiche und Stil-Check entfallen; der Gärplan richtet sich nach der
gewählten Hefe (untergärig → Lagerplan, Weizenhefe → Weizenplan, sonst Ale). Er ist auch im Tab „Rezept“ unter
„Bierstil“ wählbar, erscheint aber nicht als Vorlage. Rezepte ohne Stil können mit leerer Schüttung gespeichert
und importiert werden.

## Neuen Stil hinzufügen (Kurzanleitung)

1. `data/styles.js`: Eintrag mit Name, Stammwürze `[min,max,Standard]`, Farbe, Schüttung, Rezeptvorlagen
2. `data/abv-ranges.js`, `data/hops.js`, `data/water.js`, `data/yeast.js`, `data/mash.js`, `data/lager.js`: je ein Eintrag mit demselben Schlüssel
3. `npm test` ausführen – der Datentest meldet fehlende Einträge.
4. Seite neu laden. Der Stil erscheint im Dropdown.

## Neues Malz hinzufügen (Kurzanleitung)

1. `data/malts.js`, `MALTS`: Eintrag mit eindeutiger ID, z. B. `meinmalz:{n:'Mein Malz',ebc:10,y:80,max:50}`
   (`n` Anzeigename, `ebc` Farbe, `y` Extraktausbeute in %, `max` empfohlener Höchstanteil in %).
   Bestehende IDs nicht umbenennen – gespeicherte Rezepte verweisen darauf.
2. `data/malts.js`, `MALT_GROUPS`: die ID in eine Gruppe eintragen (Basismalze, Weizen/Roggen/Dinkel, Flocken,
   Karamellmalze, Spezialmalze, Röstmalze). Im Dropdown wird innerhalb der Gruppe nach EBC sortiert; Malze ohne
   Gruppe erscheinen unter „Sonstige“.
3. `data/water.js`, `MALT_PH`: Maische-pH des Malzes in destilliertem Wasser.
4. `npm test` ausführen – der Datentest meldet fehlende pH-Werte und Malze ohne oder mit doppelter Gruppe.

## Lokal testen

```
npm start
```

startet einen kleinen Server (nur Node.js, keine Pakete) unter http://localhost:8000, beenden mit Strg+C.
Anderer Port: `node scripts/serve.js 8080`.

- Nur von diesem Rechner erreichbar (127.0.0.1).
- Liefert nur die Dateien aus, die auch `npm run dist` hochlädt; `tests/`, `README.md`, `.git` usw. ergeben 404.
- Setzt die Sicherheits-Header (CSP usw.) aus der `.htaccess` – sie werden direkt daraus gelesen. CSP-Fehler
  zeigen sich also schon lokal in der Browser-Konsole (F12).
- Über `localhost` laufen Service Worker und „Als App installieren“ (per Doppelklick/`file://` nicht).

**Auf dem Handy im selben WLAN:**

```
npm run start:lan
```

zeigt zusätzlich die Adresse im Heimnetz an (z. B. `http://192.168.178.26:8000`), die man auf dem Handy öffnet.
Fragt die Windows-Firewall nach, nur „Private Netzwerke“ zulassen. Nur in vertrauenswürdigen Netzen verwenden, nicht im
öffentlichen WLAN. Über `http://<IP>` gilt die Seite nicht als sicher: Offline-Modus und „Bildschirm bleibt an“ im
Brautag-Modus funktionieren dort nicht (nur über https oder `localhost`), alles andere schon.

Ohne Node.js geht es auch mit Python (ohne Sicherheits-Header, liefert den ganzen Ordner aus):
`python -m http.server 8000 --bind 127.0.0.1`

## Tests

Benötigt nur Node.js (ab Version 18), keine Pakete. Im Projektordner:

```
npm test
```

oder direkt `node --test "tests/*.test.js"`.

| Datei | prüft |
|---|---|
| `format.test.js` | Plato ↔ SG, HTML-Escaping |
| `recipe.test.js` | Schüttung, Stammwürze, Farbe, Stil-/Frei-Modus, Werte 0 |
| `hops.test.js` | Tinseth-IBU, Whirlpool-Faktor, Pellets, Bittergabe der Vorlagen und Vorschlag |
| `water.test.js` | Ionen, Salze, Maische-pH, Wassermengen |
| `fermentation.test.js` | Rest-CO₂, Priming-Zucker, Alkohol, Vergärungsgrad, Gärplan |
| `storage.test.js` | Import-Prüfung, Dateiname, localStorage-Fehler |
| `sudbuch.test.js` | Sudbuch: Planwerte beim Eintragen, Sudhausausbeute/Verdampfung/Alkohol/Vergärungsgrad aus Messwerten, fehlende oder unmögliche Werte, Prüfung gespeicherter Einträge, Eingaben speichern, Escaping, Übernehmen ins Rezept/Gerät, Rezept laden, Löschen, Eintragen aus dem Brautag-Modus |
| `brewmode.test.js` | Brautag-Modus: Schritte aus dem Rezept, Zeitpunkte der Koch-/Whirlpoolgaben, Vorderwürze beim Läutern, Gerät ohne Nachguss, Escaping, Timer mit Pause und Endalarm, Fortsetzen nach Neuladen, Rückfrage beim Schrittwechsel, Abschließen |
| `backup.test.js` | Komplett-Sicherung: Inhalt, Rundreise in einen leeren Browser, Ersetzen, ungültige Rezepte auslassen, fremde/neuere Dateien ablehnen, Zurückrollen bei vollem Speicher, Rückfrage, Hinweis beim Rezept-Import |
| `brauzettel.test.js` | Escaping im gedruckten Brauzettel |
| `data.test.js` | Vollständigkeit der Datentabellen |
| `device.test.js` | Geräteprofile, Wassermengen je Gerät, Gerätewechsel, Speichern/Laden |
| `app.test.js` | Start der kompletten App, alle Geräte × alle Stile, Rezept mit Gerät speichern/laden |
| `privacy.test.js` | keine externen Inhalte/Cookies/Netzwerkzugriffe, localStorage-Schlüssel = Datenschutzerklärung, Rechtsseiten verlinkt |
| `deploy.test.js` | Inhalt von `dist/`, CSP-Verträglichkeit (keine Inline-Skripte), `.htaccess`, Datenschutz nur deutscher Hoster |
| `bugfix.test.js` | Regressionstests für behobene Fehler (Hefestarter, CO₂-Ziel, Tabellen-Knöpfe, Import-Grenzen, Verdampfung, Entwurf, Überschreiben, Auto-Bittergabe, Tennenmalz-Kochzeit, Gerät beim Import, Flaschengröße, Ausbeute ohne Schüttung …) |
| `custom-device.test.js` | eigene Geräte anlegen/umbenennen/löschen/speichern, ohne Nachguss, Totraum, Zeiten, Import fremder Geräte, Escaping |
| `clone-ui.test.js` | Weg A: Stil leer als Vorgabe, Bier-Auswahl nach Stil gruppiert, Vorbild-Bier setzt/sperrt den Stil, „Anderes Bier …“ mit eigenem Namen, Zielwerte mit/ohne Vorbild, Rückfrage nur bei geändertem Rezept |
| `start.test.js` | Start-Fenster (zwei Wege + Laden/Import am Ende), Beschreibungen in allen Tabs/Abschnitten/Rechnern, Vorlage, leeres Rezept ohne Stil (Anzeige, Speichern, Gärplan nach Hefe), Rückfragen |
| `model.test.js` | Farbformel (Morey mit °Lovibond), alle Stil-Vorlagen passen zum eigenen Stil, Bier nachbrauen (stilprägende Malze, Zielfarbe, Grenzen), Gärplan mit Flaschengärung |
| `features.test.js` | Zucker/Laktose/Gewürze (Stammwürze, Vergärung, Farbe), neue Stile, Flüssighefe, Vorderwürze/Hopfenform/No-Chill, Hopfenöl-Vergleich, Phosphorsäure/Salze/Wasserprofile, Kalender-Export, Zutatenlager, Rückgängig, Braukasten-Vorbelegung, Farbschema, Speichern der neuen Felder |
| `beerxml.test.js` | BeerXML-Import (BeerSmith-Beispiel, Ersetzen unbekannter Zutaten, Hinweise), Export, Rundreise Export → Import, Escaping |
| `serve.test.js` | lokaler Testserver: Header aus der `.htaccess`, Dateitypen, 404 für Entwicklerdateien und Pfad-Tricks, nur mit `--lan` im Heimnetz, Netzwerkadressen |
| `pwa.test.js` | Service Worker cacht alle Dateien (und nur vorhandene), Manifest und Icons, Registrierung nur über https/localhost |

## Rechenmodelle (Kurzüberblick)

| Wert | Modell |
|---|---|
| Stammwürze ↔ SG | Plato-Näherung `SG = 1 + P/(258,6 − 0,8796·P)` |
| Farbe | Morey: Malzfarbe in °Lovibond (`(EBC/1,97 + 0,76)/1,3546`), `SRM = 1,4922·MCU^0,6859`, `EBC = SRM·1,97`. Stilbereiche orientieren sich an BJCP. |
| Bittere | Tinseth; Whirlpool mit Temperaturfaktor; Pellets/Cryo +10 % gegenüber Dolden (pro Gabe); Vorderwürze = ganze Kochzeit × 1,1; No-Chill: +20 min wirksame Zeit für Koch-, Vorderwürze- und Whirlpoolgaben (Faustwert) |
| Zusätze | Extrakt = Gramm × Extraktanteil, ohne Sudhausausbeute. Im Stil-Modus wird die Malzmenge um diesen Extrakt verringert, im freien Modus steigt die Stammwürze. Farbe wie ein Malz (Morey). |
| Vergärungsgrad | Herstellerangabe der Hefe, angepasst über die wirksame Verzuckerungstemperatur (Rasten 58–73 °C nach Dauer gewichtet): ±0,75 Prozentpunkte pro °C Abweichung von 66,5 °C, höchstens ±5. Mit Zusätzen: Extraktanteil jedes Zusatzes mit eigenem Vergärungsgrad (Zucker 100 %, Laktose 0 %, Maltodextrin 10 %, Malzextrakt wie die Würze) |
| Hopfenöl / Aroma | **Grobes Modell, nur zum Vergleichen:** Ölgehalt der Sorte (ml/100 g) × Menge × Anteil, der im Bier ankommt (Kochen 0,25·e^(−t/10), Vorderwürze 0,02, Whirlpool 0,25–0,40 je nach Temperatur × e^(−t/120), Dry Hop 0,6; heiße Gaben ×0,5 durch die Gärung, No-Chill ×0,6). Cryo doppelter Ölgehalt. Aromaprofil aus typischen Sortenbeschreibungen. Echte Werte können um den Faktor 2–3 abweichen. |
| Säuren | Milchsäure 80 % 10,66 mEq/ml, Phosphorsäure 10/75/85 % 1,07/12,0/14,6 mEq/ml (bei Maische-pH nur erste Dissoziationsstufe) |
| Rest-CO₂ / Zucker | Rest-CO₂ bei der höchsten Temperatur nach der Gärung (laut Gärplan, mindestens Gärtemperatur), Zucker `(Ziel − Rest)/0,514` g/l |
| Gärplan | Lagerbiere: Gärung → Lagerung → Abfüllen + 2 Wochen Flaschengärung; Ales: Gärung → Abfüllen + 2 Wochen Flaschengärung → kühle Reifung. „Bis zum Genuss“ enthält alle Schritte. |
| Hefestarter | Zellbedarf nach White/Zainasheff, Wachstum nach Braukaiser |
| Flüssighefe | Zellbedarf wie beim Hefestarter, Packungen zu ca. 100 Mrd. Zellen (frisch) |

Die Tests laden die Skripte wie der Browser in einen gemeinsamen Kontext (`tests/helpers/load.js`)
mit einem minimalen Ersatz für `document` und `localStorage`.

## Veröffentlichen auf deutschem Webspace

Gedacht für einen einfachen Webspace mit Apache (z. B. IONOS, Strato, all-inkl, Hetzner Webhosting, netcup).
Die App ist rein statisch – PHP und Datenbank werden nicht gebraucht.

### Einmalig beim Hoster (Kundenmenü)

1. Paket mit Server-Standort **Deutschland** wählen, Domain verbinden.
2. **SSL-Zertifikat** (Let's Encrypt, meist kostenlos) für die Domain aktivieren.
3. **Vertrag zur Auftragsverarbeitung (AVV)** nach Art. 28 DSGVO abschließen.
4. **Besucherstatistik** des Hosters ausgeschaltet lassen; Speicherdauer der **Server-Logs** nachsehen
   (oder IP-Anonymisierung einschalten, falls angeboten).

### Rechtstexte ausfüllen

- `impressum.html`: Name, ladungsfähige Anschrift (auch c/o- oder Impressums-Service-Adresse möglich), E-Mail.
- `datenschutz.html`: dieselben Kontaktdaten, in Abschnitt 3 Name/Anschrift des Hosters und die Log-Speicherdauer.
- Danach in beiden Dateien die gelben Hinweis-Kästen und die HTML-Kommentare löschen.

### Hochladen

```
npm test
npm run dist
```

`npm run dist` legt den Ordner `dist/` mit genau den nötigen Dateien an
(`index.html`, `impressum.html`, `datenschutz.html`, `favicon.svg`, `icon-maskable.svg`, `manifest.webmanifest`,
`sw.js`, `.htaccess`, `css/`, `js/`) und warnt,
solange noch Platzhalter in den Rechtstexten stehen. Den **Inhalt** von `dist/` per SFTP/FTP
(z. B. mit FileZilla oder WinSCP) in das Web-Verzeichnis der Domain hochladen. Achtung: `.htaccess` beginnt
mit einem Punkt und wird in manchen Programmen erst nach „versteckte Dateien anzeigen“ sichtbar.

### `.htaccess` (liegt bei)

- leitet `http://` dauerhaft auf `https://` um,
- setzt Sicherheits-Header (Content-Security-Policy nur eigene Dateien, `nosniff`, kein Referrer, kein Einbetten in fremde Seiten),
- liefert `tests/`, `docs/`, `scripts/`, `dist/`, `node_modules/`, `.git*`, `README.md`, `package.json` nicht aus, falls sie versehentlich hochgeladen wurden,
- verhindert Verzeichnis-Listings, schaltet Komprimierung ein und sorgt dafür, dass Updates sofort ankommen.
- HSTS ist auskommentiert: erst einschalten, wenn HTTPS einige Tage fehlerfrei läuft.

Die CSP erlaubt keine Inline-Skripte. Neue Funktionen deshalb nur in `js/`-Dateien schreiben und
keine `onclick="..."`-Attribute verwenden – `deploy.test.js` prüft das.

### Nach dem Hochladen prüfen

- `http://deine-domain.de` leitet auf `https://` um, das Schloss-Symbol erscheint.
- Rezept speichern/laden, PDF-Export und Brauzettel (Pop-ups erlauben) funktionieren.
- Impressum und Datenschutz sind aus der Fußzeile erreichbar.
- In den Entwicklertools des Browsers (F12 → Konsole) erscheinen keine CSP-Fehlermeldungen.
- `https://deine-domain.de/README.md` liefert „404“.

### Später

- Werden externe Inhalte (Schriften, CDN, Analyse, Kontaktformular) oder neue localStorage-Schlüssel ergänzt,
  schlägt `privacy.test.js` fehl – dann zuerst die Datenschutzerklärung erweitern.
- Als Logo wird nur das selbst gezeichnete Bierglas (SVG in `index.html` und `favicon.svg`) verwendet. Keine Bilder aus dem Internet ohne geklärte Lizenz einbauen.
- Schrift für Überschriften: `css/fonts/SourceSerif4-Semibold.woff2` (Source Serif 4, SIL Open Font License) ablegen.
  Fehlt die Datei, wird automatisch eine Systemschrift (Charter/Georgia) genommen. Schriften nie von Google Fonts o. Ä. laden.
- E-Mail-Adresse aus dem Impressum regelmäßig abrufen.

## Hinweise

- **Kommentare im Code:** Jede Datei beginnt mit einem Kopf (Zweck, benötigte Dateien). Jede Funktion
  und jede Datentabelle hat darüber einen Kommentar mit Zweck, Eingaben, Rückgabe und bei Berechnungen
  den verwendeten Formeln. Kommentare nutzen aus Kompatibilitätsgründen Umschreibungen wie "ae" und "ue".
- Benutzertexte, die in HTML landen, immer mit `esc()` (aus `core/format.js`) maskieren.
- Die PDF-Ausgabe nutzt den Druckdialog des Browsers („Als PDF speichern“). Für Brauzettel und
  Einkaufsliste müssen Pop-ups für die Seite erlaubt sein.
- Die Wasserwerte für Nürnberg stammen aus der N-ERGIE-Analyse 2026 (vier Versorgungsgebiete). Bei einer neuen Analyse `NBG_ZONES` in `js/data/water.js` aktualisieren.
- Alle Werte (Ausbeute, Wasser, Verdampfung ...) sind Richtwerte und sollten mit eigenen Messungen
  abgeglichen werden.
