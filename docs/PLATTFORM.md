# Plattform-Zielbild und Launch-Dokumentation

> **Status: Planung, noch nicht umgesetzt.** Die aktuelle BierApp ist eine statische Offline-PWA mit `localStorage`. Dieses Dokument beschreibt das Zielbild für eine öffentliche Plattform mit Benutzerkonten und geteilten Rezepten. Es ist keine Rechtsberatung und keine fertige Datenschutzerklärung.

## 1. Ziel und erste Release-Grenze

Die bestehende Oberfläche, Rezeptberechnung, BeerXML-/JSON-Verarbeitung und Offline-Bedienung sollen möglichst weiterverwendet werden. Neu kommen Benutzerkonten, serverseitige Speicherung, öffentliche Rezepte und Synchronisation hinzu.

**Für die erste Version vorgemerkt:**

- öffentliches Lesen von Rezepten, möglichst auch ohne Konto
- Registrierung, Login und Logout
- eigene private Rezepte anlegen, bearbeiten und löschen
- Rezepte veröffentlichen und wieder auf privat zurückstellen
- lokaler Offline-Entwurf mit späterer Synchronisation
- Kontaktmöglichkeit für Support und missbräuchliche Inhalte

**Nicht Teil der ersten Version:** Kommentare, Likes, Bilder, Follower, Benachrichtigungen, öffentliche API für Dritte und ein aufwendiges Moderations-Dashboard. Diese Funktionen erhöhen den Sicherheits- und Betriebsaufwand erheblich.

## 2. Offene Grundentscheidungen

Diese Punkte sind noch nicht entschieden und dürfen nicht stillschweigend als festgelegt gelten.

| Entscheidung | Vorschlag für die erste Version | Status |
|---|---|---|
| Betriebsmodell | Managed Backend-as-a-Service statt eigener VPS | offen |
| Anbieter und Region | Anbieter mit passendem Datenschutzkonzept und AVV; Region und Drittlandtransfer prüfen | offen |
| Öffentliches Lesen | Ohne Konto ermöglichen; zum Erstellen ist ein Konto nötig | offen |
| Login | E-Mail mit Passwort oder Magic Link; soziale Logins zunächst weglassen | offen |
| Sichtbarkeit | `private` und `public`; `unlisted` erst später | offen |
| Offline-Konflikte | Versionierung und sichtbare Konfliktkopie statt stillem Überschreiben | offen |
| Moderation | Kontakt-/Meldeweg von Anfang an; Umfang der Moderation festlegen | offen |
| Angebot | Privates, nicht kommerzielles oder kommerzielles Angebot festlegen; davon hängen Pflichten ab | offen |
| Speicherfristen | Für Konten, Rezepte, Logs und Backups konkret festlegen | offen |

Beispiele für Managed Services sind Supabase, Firebase und Appwrite. Die Nennung ist keine Anbieterempfehlung: Funktionen, Regionen, Verträge, Kosten und Datenschutz müssen für den konkreten Anbieter aktuell geprüft werden.

## 3. Zielarchitektur

```text
Statische PWA im Browser
        │  HTTPS, nur freigegebene API-Origin
        ▼
Auth-/Rezept-API (Managed Service oder eigene API)
        │  serverseitige Authentifizierung und Autorisierung
        ▼
Verwaltete PostgreSQL-Datenbank
```

Zusätzlich bleibt ein **lokaler Offline-Entwurf** im Browser bestehen. Statische Dateien können weiterhin auf dem bisherigen Webspace liegen; API und Datenbank brauchen eine eigene HTTPS-Adresse und passende CORS-/CSP-Regeln.

**Verbindliche Entwurfsregeln:**

- Der Server entscheidet über Besitzer, Sichtbarkeit und Schreibrechte, nicht der Browser.
- Secrets, Datenbank-Zugangsdaten und private Schlüssel liegen ausschließlich in Server-Umgebungsvariablen, niemals im Frontend oder Git.
- Private API-Antworten werden nicht unkontrolliert im Service-Worker-Cache abgelegt. Gecacht werden nur öffentliche, statische App-Dateien.
- Uploads und Importdateien erhalten serverseitige Größen-, Typ- und Inhaltslimits.
- Alle öffentlichen Nutzereingaben werden beim Rendern maskiert; serverseitige Validierung ersetzt kein Escaping bei der Ausgabe.

## 4. Datenflüsse und Datenklassen

| Datenklasse | Beispiele | Ziel und Sichtbarkeit | Noch zu festlegen |
|---|---|---|---|
| Kontodaten | E-Mail, optional Anzeigename, Zeitstempel | Auth-/Benutzerdatenbank, nicht öffentlich | Pflichtfelder, Aufbewahrung, Löschung |
| Sitzungsdaten | Session-Token, Login-Zeit | Auth-Provider bzw. sichere Session-Verwaltung | Cookie-Eigenschaften, Ablauf, Logout |
| Rezeptdaten | Besitzer-ID, JSON-Snapshot, Sichtbarkeit, Zeitstempel | Rezeptdatenbank; privat oder öffentlich | Versionen, Aufbewahrung, Exportformat |
| Öffentliche Profilangaben | Optionaler Anzeigename und öffentliche Rezepte | Öffentlich sichtbar | Ob überhaupt ein Profil nötig ist |
| Nutzergenerierte Inhalte | Rezeptnamen, Notizen, importierte Zutaten | Bei Veröffentlichung öffentlich | Moderation, Meldungen, Urheberrecht |
| Technische Logs | IP, Zeit, Endpoint, Status, Fehler | Provider- oder eigene Logs, nicht öffentlich | Kürzung, Speicherfrist, Zugriff |
| Offline-Daten | Entwurf, Cache, lokale Einstellungen | Nur Browser des Nutzers | Sync-, Konflikt- und Löschverhalten |
| Exporte | JSON, BeerXML, Datensicherung | Vom Nutzer erzeugte Datei | Keine ungeprüfte öffentliche Ablage |

### Zentrale Abläufe

1. **Registrieren/Login:** Browser → Auth-API → Sitzungscookie bzw. Token → Benutzerdatenbank.
2. **Privates Rezept anlegen:** Browser → Rezept-API → Besitzerprüfung → Rezeptdatenbank.
3. **Veröffentlichen:** Besitzer ändert Sichtbarkeit → Server prüft Besitz und Pflichtfelder → öffentlicher Datensatz.
4. **Öffentlich lesen:** Browser → öffentliche Rezept-API → nur freigegebene Felder und öffentliche Rezepte.
5. **Offline bearbeiten:** lokale Änderung → bei Verbindung Version abgleichen → bei Konflikt beide Stände sichtbar machen.
6. **Konto löschen:** Auth- und Rezeptdaten sowie öffentliche Verweise nach festgelegter Aufbewahrungsfrist entfernen; Backups gesondert behandeln.

## 5. Rollen und Berechtigungen

| Rolle | Zweck |
|---|---|
| Besucher | Öffentliche Rezepte lesen, sofern diese Freigabe gewählt wird. |
| Registrierter Nutzer | Eigene Rezepte und Entwürfe verwalten. |
| Besitzer | Sein Rezept bearbeiten, veröffentlichen, exportieren und löschen. |
| Moderator (später) | Gemeldete Inhalte prüfen und nach dokumentierten Regeln sperren. |
| Administrator | Provider-, Backup- und Kontoprozesse verwalten; keine pauschale Content-Bearbeitung ohne Anlass. |

**Mindestmatrix für die API:**

- `GET /recipes/public`: nur `visibility = 'public'`.
- `GET /recipes/:id`: öffentlich oder Besitzer; private fremde Rezepte nicht sichtbar.
- `POST /recipes`: Besitzer-ID wird aus der Session abgeleitet, nicht aus dem Request übernommen.
- `PATCH/DELETE /recipes/:id`: nur Besitzer; Moderationsrecht ist eine separate, protokollierte Rolle.
- Konto-Löschung und Datenexport: nur für das eigene Konto; sensible Vorgänge zusätzlich mit erneuter Authentifizierung absichern.

## 6. Datenmodell für die erste Version

### `users`

| Feld | Zweck |
|---|---|
| `id` | Serverseitig erzeugte, eindeutige ID |
| `email` | Login und Kontaktaufnahme; nicht öffentlich |
| `display_name` | Optionaler, öffentlich steuerbarer Anzeigename |
| `created_at`, `updated_at` | UTC-Zeitstempel |

### `recipes`

| Feld | Zweck |
|---|---|
| `id` | Serverseitig erzeugte Rezept-ID |
| `owner_id` | Fremdschlüssel auf `users.id` |
| `visibility` | `private` oder `public` |
| `payload_json` | Vorhandener Rezept-Snapshot; serverseitig validieren |
| `created_at`, `updated_at` | UTC-Zeitstempel für Sync und Konfliktbehandlung |
| `version` | Optional für optimistische Nebenläufigkeitskontrolle |

Ein Geschlechtsfeld ist nicht erforderlich. Anzeigename und Profilangaben sollen optional und nicht diskriminierend sein; die Oberfläche muss mit Tastatur, Screenreader und verschiedenen Darstellungsgrößen bedienbar bleiben.

## 7. API- und Synchronisationskonzept

Die folgenden Endpunkte sind ein **Vorschlag**, keine vorhandene Schnittstelle:

| Endpunkt | Zweck |
|---|---|
| `POST /auth/register`, `POST /auth/login`, `POST /auth/logout` | Konto und Session |
| `GET /auth/me` | Eigene Sitzungsdaten |
| `GET /recipes/public` | Öffentliche Liste mit serverseitiger Filterung |
| `GET /recipes/:id` | Öffentliches oder eigenes Rezept |
| `POST /recipes` | Eigenes Rezept anlegen |
| `PATCH /recipes/:id` | Eigene Inhalte oder Sichtbarkeit ändern |
| `DELETE /recipes/:id` | Eigenes Rezept löschen |
| `GET /account/export`, `DELETE /account` | Datenexport und Konto-Löschung |

**Sync-Regeln:**

- Der lokale Entwurf bleibt bei Netzwerkausfall bedienbar.
- `updated_at` allein reicht bei gleichzeitigen Änderungen nicht sicher aus; eine Version oder ein Konfliktflag ist vorzusehen.
- Bei einem Konflikt wird keine Seite still überschrieben. Der Nutzer erhält eine Vergleichsansicht oder eine Konfliktkopie.
- Private Antworten und Autorisierungsheader gehören nicht in einen gemeinsam genutzten Cache.
- Die Importlimits der clientseitigen App werden auf dem Server unabhängig davon erneut geprüft.

## 8. Öffentliche Seiten und Texte

| Seite/Dokument | Aktueller Stand und Aufgabe |
|---|---|
| [Impressum](../impressum.html) | Vorlage vorhanden; Betreiberangaben lokal ausfüllen und vor Launch prüfen. |
| [Datenschutzerklärung](../datenschutz.html) | **Vollständig überarbeiten.** Die aktuelle local-only-Darstellung passt nicht zu Konten und Serverdaten. |
| Nutzungsbedingungen / Community-Regeln | Neu erstellen: Nutzerrechte, UGC-Lizenz, verbotene Inhalte, Moderation, Kündigung und Haftung. |
| Hilfe und Brau-Sicherheit | Neu erstellen: Bedienung, Näherungscharakter der Formeln, heiße Flüssigkeiten, Druck und Alkohol. |
| Kontakt und Missbrauchsmeldung | Neu erstellen: Support-, Moderations- und gegebenenfalls Urheberrechtskontakt. |
| Barrierefreiheitsinformationen | Prüfen und dokumentieren; formale Pflicht hängt vom Angebot ab. |
| Cookie-/Einwilligungsinformation | Einwilligungsmanagement nur für nicht technisch notwendige Cookies, Tracking oder vergleichbare Technologien, soweit erforderlich. |
| Versionshinweise | Empfohlen für Änderungen an Rezeptdaten, Sync und öffentlichen Funktionen. |

Persönliche Angaben gehören nicht ins öffentliche Git. Die vorhandene lokale `rechtstexte.local.json` bleibt gitignored; Provider-Secrets gehören in ebenso von Git ausgeschlossene Umgebungsdateien.

**Rechtlicher Prüfpunkt:** Impressum, Datenschutzerklärung, Nutzungsbedingungen, Speicherfristen und eine mögliche Barrierefreiheitspflicht müssen vor dem öffentlichen Start für Betreiber, Angebot und Zielländer fachlich geprüft werden.

## 9. Technische Operator-Dokumentation

Zusätzlich zur öffentlichen Doku sind folgende Unterlagen zu erstellen oder zu aktualisieren:

- [README](../README.md): Setup für Frontend, API und lokale Entwicklung
- [Architektur](architektur.html): neue Schichten, Datenflüsse und Sync
- [Veröffentlichen](VEROEFFENTLICHEN.md): nicht mehr nur statischer Webspace; Provider, Migrationen und Secrets ergänzen
- `docs/API.md`: Endpunkte, Fehlercodes, Authentifizierung und Beispiele
- `docs/BETRIEB.md`: Monitoring, Backups, Restore, Incidents und Kontaktwege
- `docs/MODERATION.md`: Meldungsannahme, Eskalation, Sperrungen und Dokumentation
- `CHANGELOG.md` sowie Lizenz- und Drittanbieterübersicht

## 10. Launch-Checkliste

### Vor der Implementierung

- [ ] Betriebsmodell, Anbieter, Region und AVV entschieden
- [ ] Datenklassen, Speicherfristen und Löschkonzept festgelegt
- [ ] Öffentliche Leserechte und Sichtbarkeitsstufen festgelegt
- [ ] Login-, Konto-Löschungs- und Exportprozess definiert
- [ ] Rechtstexte und Moderationsregeln fachlich prüfen lassen

### Vor einer Beta

- [ ] Registrierung, Login, Logout, Passwort-Reset und Konto-Löschung getestet
- [ ] Besitzer- und Sichtbarkeitsprüfungen serverseitig getestet
- [ ] Private fremde Rezepte und fremde Schreibzugriffe nachweislich abgelehnt
- [ ] Importlimits, XSS-Fälle und Rate-Limits getestet
- [ ] Offline-/Online-Konflikte ohne Datenverlust behandelt
- [ ] Backup und Restore tatsächlich durchgespielt
- [ ] Rechtstexte ohne Platzhalter und mit echten Providerangaben gefüllt
- [ ] Tastatur-, Screenreader- und mobile Bedienung geprüft

### Vor dem öffentlichen Start

- [ ] Kontakt-, Missbrauchs- und Moderationsprozess erreichbar
- [ ] Monitoring, Alarmierung und Incident-Kontakt eingerichtet
- [ ] Backup-Überwachung und Restore-Verantwortlichkeit dokumentiert
- [ ] Datenschutz-, Impressums- und Nutzungstexte final geprüft
- [ ] Keine Secrets, persönlichen Arbeitsdateien oder Testkonten im Repository
- [ ] Öffentliche Rezepte und Profile auf unerwünschte Daten prüfen

### Laufender Betrieb

- [ ] Backups und Restores regelmäßig kontrollieren
- [ ] Abhängigkeiten und Provider-Änderungen verfolgen
- [ ] Speicherfristen und Löschungen nachweisen
- [ ] Meldungen und Moderationsentscheidungen dokumentieren
- [ ] Architektur-, API- und Betreiberdokumentation bei jeder Änderung aktualisieren

## 11. Definition of Done für die erste öffentliche Version

Die erste Version ist erst fertig, wenn öffentliche Rezepte lesbar sind, Konten und eigene Rezeptverwaltung funktionieren, Besitzerrechte serverseitig durchgesetzt werden, Offline-Konflikte nicht still verloren gehen, Backup/Restore nachgewiesen ist und die erforderlichen öffentlichen Texte sowie ein Missbrauchskontakt vorhanden sind.

## 12. Nächste Entscheidungen mit dem Betreiber

1. Managed Service oder eigene Infrastruktur?
2. Welcher Anbieter, welche Region und welcher AVV?
3. Dürfen Besucher ohne Konto lesen?
4. Welche Daten werden wirklich benötigt und wie lange bleiben sie gespeichert?
5. Wie werden Offline-Konflikte aufgelöst?
6. Wer moderiert öffentliche Rezepte und über welchen Kontaktweg?
7. Ist das Angebot privat und nicht kommerziell oder kommerziell?
