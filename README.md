# Higher or Lower

Ein Ratespiel mit Vue 3: Links steht ein Wert, rechts musst du raten, ob der Wert **höher oder niedriger** ist.
Ein falscher Tipp und die Runde ist vorbei. Wie weit kommst du?

SWP-Projekt der 4BWHII.

## Features

- 4 Kategorien mit je über 100 Einträgen: **Städte** (Einwohner), **Berge** (Höhe), **Tiere** (Gewicht), **Wikipedia** (Aufrufe eines Artikels in 30 Tagen)
- Echte Bilder zu jedem Eintrag, animiertes Hochzählen der Zahlen, Karten-Animation beim Weiterkommen
- Highscore pro Kategorie (bleibt im Browser gespeichert)
- Ergebnisseite mit Rang (🥔 bis 👑), Balken bis zum Rekord, Verlauf der Runde und Konfetti bei neuem Rekord
- Steuerung mit Maus, Touch oder Pfeiltasten (↑ / ↓, Enter für „Nochmal“)
- Skaliert vom Handy (Karten untereinander) über Laptop bis zum großen Monitor

## Starten

```bash
npm install
npm run dev
```

Dann <http://localhost:5173> öffnen. Für eine fertige Version: `npm run build`.

Beim ersten `npm run dev` werden die Bilder von Wikimedia Commons geladen (dauert ein paar Minuten, siehe [Bilder](#bilder)).

## Projektstruktur

```
public/
  data/          Einträge als JSON (kategorien.json + eine Datei pro Kategorie)
  bilder/        Bilder zu den Einträgen (nicht im Repo, kommen von npm run bilder)
src/
  services/api.js         lädt die JSON-Dateien mit fetch() (jede nur einmal)
  stores/spielStore.js    Pinia Store: Spiellogik, Punkte, Highscores
  router/index.js         Routen: /, /spiel/:kategorie, /ergebnis/:kategorie
  views/                  StartView, SpielView, ErgebnisView
  components/             SpielKarte (eine Hälfte des Spielfelds), ZaehlZahl (Zahl hochzählen)
  utils/format.js         Zahlen schön formatieren (2.005.760)
scripts/
  daten-aktualisieren.mjs holt echte Zahlen von Wikidata/Wikipedia (npm run daten)
  bilder-laden.mjs        lädt fehlende Bilder von Wikimedia Commons (npm run bilder)
```

## Was aus dem Unterricht verwendet wird

| Technik | Wo im Projekt |
| --- | --- |
| Composition API mit `<script setup>`, `ref`, `computed` | überall |
| Mock-Daten | `public/data/*.json` (mit echten Zahlen gefüllt) |
| Echte API mit `fetch` | Wikidata und Wikipedia in `scripts/daten-aktualisieren.mjs` |
| `fetch` mit Lade- und Fehlerstatus, `onMounted` | `services/api.js`, `StartView`, `SpielView` |
| Route Params | `/spiel/:kategorie` → `route.params.kategorie` |
| History State | `neuerRekord` wird unsichtbar an die Ergebnisseite übergeben |
| Pinia Store | `spielStore.js` teilt die laufende Runde zwischen Spiel- und Ergebnisseite |
| LocalStorage | Highscores bleiben auch nach dem Schließen des Browsers |
| Props & Emits | `SpielKarte` bekommt Item und Kategorie, meldet den Tipp mit `emit('raten')` |
| `v-if` / `v-for` / `:class` | Karten, Status-Anzeigen, Ergebnis-Farben |

## Daten

Alle Zahlen sind **echt** (kein API-Key nötig):

| Kategorie | Quelle | Was |
| --- | --- | --- |
| Städte | [Wikidata](https://www.wikidata.org), Eigenschaft P1082 | Einwohnerzahl (neuester Stand) |
| Berge | Wikidata, Eigenschaft P2044 | Höhe über dem Meer |
| Wikipedia | [Wikipedia-API](https://de.wikipedia.org/w/api.php) (`prop=pageviews`) | Aufrufe des deutschen Artikels in den letzten 30 Tagen |
| Tiere | `tiere.json` | Durchschnittsgewicht, recherchiert (Wikidata hat dafür keine brauchbaren Werte) |

Die Werte stehen im Feld `wert` der JSON-Dateien. Aktualisieren mit:

```bash
npm run daten
```

Die APIs werden nur von diesem Skript gefragt, **einmal**. Danach sind die Daten statisch:
das Spiel liest nur noch die JSON-Dateien, ist dadurch schnell, geht auch offline und
läuft nicht in die Sperre von Wikimedia, wenn viele gleichzeitig spielen (z. B. eine ganze Klasse).

## Bilder

Die Bilder kommen von [Wikimedia Commons](https://commons.wikimedia.org) und liegen **nicht im Repo**.
Bei jedem Eintrag steht im Feld `quelle` der Link zur Commons-Datei (dort stehen auch Urheber und Lizenz).

```bash
npm run bilder
```

lädt alle fehlenden Bilder, verkleinert sie auf höchstens 720 × 900 Pixel und speichert sie als WebP
in `public/bilder/`. Das läuft automatisch vor `npm run dev` und `npm run build`. Beim ersten Mal dauert es
ein paar Minuten, danach sind alle Bilder da und es geht sofort.
