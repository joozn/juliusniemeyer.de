# Website-JSON `website/1` – Entwurf für SPINE

Stand 2026-11-25, Entwurf zur Abstimmung (Julius, SPINE, Website-Sitzung). Ziel: Die Seite juliusniemeyer.de soll
**unverändert** aus SPINE-Daten wieder entstehen. Der Ist-Stand liegt als Import-/Testdatei vor:
`docs/spine/website-ist-stand.json` (erzeugt aus `content/*.json` mit `node tools/export-spine.js`, 72 Bilder,
3 Werkgruppen, Statement, CV). Die Bilddateien liegen in `images/` (20 MB, WebP).

Endpunkt (Vorschlag): `GET /api/public/site/<kanal>` → dieses JSON. Entwurf nur mit Vorschau-Token.

## Struktur

```json
{
  "format": "website/1", "channel": "juliusniemeyer", "version": 12, "publishedAt": "…",
  "locales": ["en", "de"], "defaultLocale": "en",
  "site": { "email", "description": L, "footerQuote": L, "footerCredit", "announcement": { "text": L, "until": "YYYY-MM-DD" } | null },
  "groups": [ { "key", "title": L, "intro": L, "items": [ { "fig", "image", "caption": L } ] } ],
  "texts": { "statement": { "title": L, "columns": [L, L] }, "cv": { "columns": [L, L, L] } }
}
```

- **L** = `{ "en": "…", "de": "…" }`. `en` ist Pflicht, fehlt `de`, nimmt die Website `en` (wie heute).
  Ersetzt die Felder `*_de` der alten Dateien.
- **groups** = die Werkgruppen der Startseite (Installation, Flat Works, Other), in dieser Reihenfolge. Eine Gruppe
  ist eine geordnete **Bildstrecke**. `key` ist stabil (wird Anker und Dateiname).
- **items** = ein Bild in der Strecke, in der Reihenfolge der Seite. Wichtig: Die Seite ist **bildweise**
  aufgebaut, nicht werkweise. Ein Werk (z. B. „skia“) erscheint mit mehreren Bildern, jedes mit eigener Bildunterschrift.
  SPINE-Werke und Bilder bleiben, die Website-Auswahl ordnet Bilder (mit Werk-Bezug) einer Gruppe zu.
- **fig** = Bildnummer `PROJEKT-JJ.NN` (z. B. `SKI-26.03`). Steht fest, wird nie neu vergeben. In SPINE gehört sie
  zum Bild (Bestehendes Feld `fig` am Werk reicht nicht: es braucht eine je Bild; `PROJEKT-JJ` = Werk/Projekt).
  Der Shop ordnet Werke weiterhin über `fig` zu (verkauf.md).
- **image** beim Import: `{ "file": "installation-01-….webp" }` (Datei aus `images/`). Im Endpunkt:
  `{ "key", "width", "height", "urls": { "sm", "md", "lg" } }` auf `/media/<key>/<variante>` (400/1200/2400 px WebP).
  Der Build lädt die Bilder und legt sie in die Seite. Heute erzeugt der Build 1200 und 2400 aus dem Original.
- **caption** (L): Markdown-Zeilen, `*kursiv*` erlaubt, Absätze mit Leerzeile. Beispiel:
  `“skia” (2026) / Sound Biesenthal 2026 / Foto: Julius Niemeyer\n\nZwei *Phantoms* …`. Die erste Zeile mit
  Titel in Anführungszeichen („…“) wird derzeit ausgewertet, um Bilder eines Werks zu erkennen. Sie soll bleiben,
  oder SPINE liefert zusätzlich `work: { id, title }` je Item (wäre sauberer).
- **intro**, **texts.\***: Markdown (`*kursiv*`, `#`-Überschriften, `—`-Listen). Der Lebenslauf ist heute
  **fertiger Markdown-Text in 3 Spalten** (Ausbildung, Beruf, Preise | Ausstellungen | …). SPINE hat ihn
  strukturiert; Vorschlag: SPINE rendert daraus dieselben 3 Markdown-Spalten, die Website bleibt unverändert.
  Strukturierte Abschnitte (`sections: [{ title, entries: [{ year, text }] }]`) wären der nächste Schritt, nicht jetzt.
- **announcement** = die „Aktuell:“-Zeile oben (optional, mit Ablaufdatum).

## Was bewusst in der Website bleibt (nicht in SPINE)

- Rechtstexte (`content/legal/*.json`: Impressum, Datenschutz, AGB, Widerruf, Versand): bleiben in der Website,
  weil sie juristisch geprüft und mit `entwurf`-Sperre versehen sind.
- Gestaltung (CSS, Laborelemente, Texte der Laborelemente in `labor.js`), Sitemap, Metadaten.
- Das Datum oben rechts (Tag des letzten Commits) und die Shop-Seiten (`available`): kommen weiter aus dem
  Shop-Endpunkt (`/api/public/shop/<kanal>`), nicht aus diesem JSON. `content/available.json` ist nur Beispieldaten.

## Abnahme (Gleichheit der Seite)

1. SPINE importiert `website-ist-stand.json` + `images/` in den Kanal `juliusniemeyer`.
2. Der Endpunkt liefert daraus `website/1`.
3. Die Website-Sitzung stellt den Build auf diesen Endpunkt um (Quelle wählbar: lokal `content/` oder SPINE).
4. Vergleich: gebautes `_site/` aus beiden Quellen muss gleich sein (HTML identisch, Bilder pixelgleich bis auf
   WebP-Neuberechnung). Erst dann wird umgestellt; `content/` bleibt danach als Rückfallstand im Repo.
