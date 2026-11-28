# Zwischen den Zeilen

„Was lese ich als Nächstes?“ war der Ausgangspunkt für diese App. **Zwischen den Zeilen** erweitert das persönliche Bücherregal aus ESA 1 um eine Katalogsuche und eine Leseberatung. Die App ist für Leser:innen gedacht, die interessante Titel sammeln und sich bei der Auswahl für das nächste Buch inspirieren lassen möchten.

## Drei Ansichten

- **Entdecken** sucht bei Open Library nach Titeln oder Autor:innen. Die Ansicht zeigt an, wenn die Suche läuft, leer bleibt oder fehlschlägt. Treffer lassen sich über „Merken“ ins eigene Regal übernehmen.
- **Mein Regal** speichert gemerkte Bücher mit ihrem Lesestatus im aktuellen Browser. Die Liste lässt sich nach Status filtern. Jeder Eintrag kann aktualisiert oder entfernt werden.
- **Leseberatung** nimmt bis zu acht Titel aus der letzten Suche oder der Liste „Will ich lesen“. Gemini wählt einen Titel passend zur Stimmung und begründet ihn spoilerfrei. Die App gleicht die gewählte Buch-ID mit der Auswahl ab und zeigt die Begründung schon während der Antwort an.

## Technik und APIs

React 19, TypeScript und Vite bilden die Grundlage. React Router verbindet die drei Ansichten. Die Ansichten liegen in `src/seiten`, wiederverwendbare Bausteine in `src/komponenten` und die Logik für Suche, Regal und Beratung in `src/hooks`. Der Servercode liegt in `server` und wird lokal über Vite eingebunden.

- [Open Library Search API](https://openlibrary.org/dev/docs/api/search) liefert die Buchdaten. Wo verfügbar, kommen Cover aus der [Open Library Covers API](https://openlibrary.org/dev/docs/api/covers). Der Server bündelt identische laufende Anfragen und speichert Treffer vorübergehend zwischen.
- [Gemini API](https://ai.google.dev/api/generate-content) erzeugt die Empfehlung. Der Server liest den Antwortstream und reicht die Textstücke an die App weiter. An Google gehen die gewählte Lesestimmung und die Angaben zu den Büchern aus der gewählten Liste.
- Das Regal bleibt für dieses Projekt lokal im Browser. Es benötigt kein Benutzerkonto.

## Lokal starten

Voraussetzung ist **Node.js ab 22.12** mit npm. In PowerShell im Projektordner:

```powershell
npm install
npm run dev
```

Die Adresse steht danach im Terminal. Die Buchsuche und das Regal können ohne Gemini-Schlüssel verwendet werden. Die Buchsuche benötigt Internetzugang.

### Leseberatung einrichten

1. Eine Kopie von `.env.example` mit dem Namen `.env` im Projektordner anlegen, etwa mit `Copy-Item .env.example .env` in PowerShell.
2. Den eigenen Schlüssel aus [Google AI Studio](https://aistudio.google.com/apikey) bei `GEMINI_API_KEY=` eintragen.
3. Den Entwicklungsserver neu starten. `GEMINI_MODEL` kann angepasst werden, falls das voreingestellte Modell für den Schlüssel nicht verfügbar ist.

Der Schlüssel wird nur serverseitig gelesen. Die echte `.env` wird von Git ignoriert und darf nicht mit abgegeben werden. Für ein späteres öffentliches Deployment muss der Serverteil auf die Hosting-Plattform übernommen und der KI-Endpunkt gegen Missbrauch geschützt werden.

### Prüfen

```powershell
npm test
npm run build
```

Die automatischen Tests prüfen die Verarbeitung der Open-Library-Daten, die Eingaben für die Beratung und das Streaming anhand simulierter Gemini-Antworten. Für einen Live-Test in der App nach „Fourth Wing“ suchen, einen Treffer merken, den Lesestatus im Regal ändern und den Browser neu laden. Mit eingerichtetem Schlüssel anschließend einen Tipp aus den Suchtreffern erzeugen und am Bildschirm prüfen, ob die Begründung beim Eintreffen sichtbar wächst. Mit `npm run preview` kann auch der erstellte Build lokal einschließlich der API-Routen geprüft werden.

## Aufgabenverteilung

Dieser Stand wurde mit Codex vorbereitet. Vor der Abgabe trägt die Gruppe hier die Namen und die tatsächlich übernommenen Beiträge ein. Die einzelnen Beiträge sollen auch in den Commits der jeweiligen Personen nachvollziehbar sein. Mögliche Bereiche für die Aufteilung sind Katalogsuche und Fehlerzustände, Regal und Bedienung sowie Leseberatung mit Live-Test. Die Liste beschreibt Vorschläge, bis die Gruppe ihre Beiträge festgehalten hat.

## Einsatz von KI

Codex half beim Entwurf der drei Ansichten, bei der Umsetzung mit React und TypeScript, beim serverseitigen Zugriff auf die APIs sowie bei der Formulierung der README und der Erstellung automatisierter Tests. Das Ergebnis ist ein Projektstand, den die Gruppe anhand der Such-, Regal- und Beratungsabläufe überprüfen und weiterentwickeln kann. Gemini übernimmt innerhalb der Anwendung die Auswahl und Begründung eines Lesetipps.

## Abgabe

Im Abgabeordner ESA 2 im Online-Campus sind die **GitHub-Repository-URL** und die **Namen aller Gruppenmitglieder** einzutragen. Pro Gruppe gibt es ein Repository.
