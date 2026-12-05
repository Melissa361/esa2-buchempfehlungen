# Zwischen den Zeilen

„Was lese ich als Nächstes?“ war der Ausgangspunkt für diese App. **Zwischen den Zeilen** erweitert das persönliche Bücherregal aus ESA 1 um eine Katalogsuche und eine Leseberatung. Die App ist für Leser:innen gedacht, die interessante Titel sammeln und sich bei der Auswahl für das nächste Buch inspirieren lassen möchten.

## Drei Ansichten

- **Entdecken** sucht bei Open Library nach Titeln oder Autor:innen. Die Ansicht zeigt an, wenn die Suche läuft, leer bleibt oder fehlschlägt. Treffer lassen sich über „Merken“ ins eigene Regal übernehmen.
- **Mein Regal** speichert gemerkte Bücher mit ihrem Lesestatus im aktuellen Browser. Die Liste lässt sich nach Status filtern. Jeder Eintrag kann aktualisiert oder entfernt werden.
- **Leseberatung** nimmt bis zu acht Titel aus der letzten Suche oder der Liste „Will ich lesen“. Gemini wählt einen Titel passend zur Stimmung und begründet ihn spoilerfrei. Die App gleicht die gewählte Buch-ID mit der Auswahl ab und zeigt die Begründung schon während der Antwort an.

## Technik und APIs

React 19, TypeScript und Vite bilden die Grundlage. React Router verbindet die drei Ansichten. Die Ansichten liegen in `src/seiten`, wiederverwendbare Bausteine in `src/komponenten` und die Logik für Suche, Regal und Beratung in `src/hooks`. Der Servercode liegt in `server` und wird lokal über Vite eingebunden.

- [Open Library Search API](https://openlibrary.org/dev/docs/api/search) liefert die Buchdaten. Wo verfügbar, kommen Cover aus der [Open Library Covers API](https://openlibrary.org/dev/docs/api/covers). Der Server bündelt identische laufende Anfragen und speichert Treffer vorübergehend zwischen.
- Die [Gemini-API](https://aistudio.google.com/api-reference/generate-content/stream-generate-content) erzeugt die Empfehlung. Der Server liest den Antwortstream und reicht die Textstücke an die App weiter. An Google gehen die gewählte Lesestimmung und die Angaben zu den Büchern aus der gewählten Liste.
- Das Regal bleibt für dieses Projekt lokal im Browser. Es benötigt kein Benutzerkonto.

## Lokal starten

Voraussetzung ist **Node.js ab 22.12** mit npm. In PowerShell im Projektordner:

```powershell
npm install
npm run dev
```

Die Adresse steht danach im Terminal. Die Buchsuche und das Regal können ohne Gemini-Schlüssel verwendet werden. Die Buchsuche benötigt Internetzugang.

### Leseberatung einrichten

1. Falls es im Projektordner noch keine `.env` gibt, mit `Copy-Item .env.example .env` in PowerShell anlegen.
2. In [Google AI Studio](https://aistudio.google.com/api-keys) einen API-Schlüssel für ein Projekt im **Free Tier** erstellen und in der `.env` hinter `GEMINI_API_KEY=` eintragen. Falls die Zeile noch fehlt, füge sie hinzu.
3. Den Entwicklungsserver neu starten. Standardmäßig wird `gemini-3.5-flash-lite` verwendet. Bei Bedarf lässt sich das Modell über `GEMINI_MODEL` ändern.

Beim Test mit OpenAI stand im verwendeten API-Projekt kein Guthaben zur Verfügung. Deshalb nutzen wir für die Leseberatung Gemini 3.5 Flash-Lite, das für Textanfragen ein [begrenztes kostenloses API-Kontingent](https://aistudio.google.com/docs/pricing#gemini-3.5-flash-lite) bietet.

Der Schlüssel wird nur serverseitig gelesen. Die echte `.env` wird von Git ignoriert und darf nicht mit abgegeben werden. Für ein späteres öffentliches Deployment muss der Serverteil auf die Hosting-Plattform übernommen und der KI-Endpunkt gegen Missbrauch geschützt werden.

### Prüfen

```powershell
npm test
npm run build
```

Die automatischen Tests prüfen die Verarbeitung der Open-Library-Daten, die Eingaben für die Beratung und das Streaming anhand simulierter Gemini-Antworten. Für einen Live-Test in der App nach „Fourth Wing“ suchen, einen Treffer merken, den Lesestatus im Regal ändern und den Browser neu laden. Mit eingerichtetem Schlüssel anschließend einen Tipp aus den Suchtreffern erzeugen und am Bildschirm prüfen, ob die Begründung beim Eintreffen sichtbar wächst. Mit `npm run preview` kann auch der erstellte Build lokal einschließlich der API-Routen geprüft werden.

### Häufige Probleme

- **`npm install` schlägt fehl:** Mit `node -v` die Version prüfen. Es wird Node.js ab 22.12 benötigt.
- **„Die Leseberatung braucht einen Gemini-API-Schlüssel“:** Die `.env` fehlt oder der Schlüssel ist leer. Nach dem Eintragen den Server neu starten.
- **„Gemini hat ein Nutzungslimit erreicht“:** Das kostenlose Kontingent ist ausgeschöpft. Später erneut versuchen oder das Kontingent in Google AI Studio prüfen.
- **„Das in GEMINI_MODEL eingestellte Modell ist nicht verfügbar“:** Den Eintrag `GEMINI_MODEL` in der `.env` löschen, damit das Standardmodell verwendet wird.

## Aufgabenverteilung

Wir haben die ESA 2 in gemeinsamen Meetings erarbeitet. Dabei haben wir besprochen, wie die Buchsuche, das Leseregal und die KI-Leseberatung zusammenspielen sollen, und die Entscheidungen zur Umsetzung gemeinsam getroffen. Eine feste Aufteilung in einzelne Bereiche erschien uns wenig sinnvoll, weil Änderungen an einer Funktion oft auch die anderen betroffen haben. Uns war wichtig, dass jeder von uns den Aufbau der App versteht und die Entscheidungen nachvollziehen können.

Anschließend hat sich jede Person noch einmal in Ruhe Zeit genommen, die Anwendung, den Code und die Dokumentation durchzugehen. So konnten wir offene Fragen und Verbesserungsvorschläge sammeln und beim nächsten Treffen gemeinsam besprechen.

Die gemeinsam erarbeitete Grundversion wurde über Melissas Account eingecheckt, Teresa ist dort als Co-Autorin eingetragen. Die Verbesserungen, die Teresa beim Durchgehen gesammelt hat (zusätzlicher Test, Buchlinks im neuen Tab, Anzahl im Regal-Filter, Ergänzungen in der README), hat sie anschließend selbst umgesetzt und eingecheckt.


## Einsatz von KI

Wie bereits bei ESA 1 erwies sich der Einsatz von KI-Tools (ChatGPT und Claude) insbesondere bei der Fehlersuche als hilfreich, da nach längerer Arbeit am Code kleinere Fehler leicht übersehen werden können. Innerhalb der App kommt Gemini zum Einsatz, um aus den ausgewählten Büchern einen passenden Titel zu empfehlen und spoilerfrei zu begründen, weshalb dieser der gewählten Lesestimmung entspricht. Kleinere Anpassungen und Verbesserungen an den Tests, der Benutzeroberfläche und der README wurden von Teresa umgesetzt, die Vorschläge dafür stammen von Claude.