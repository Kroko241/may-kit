# Gesamtreview may-kit

Stand 2026-12-21, Commit `db077cd` (`main` und `dev` gleich, may-kit-panel 0.19.0, may-kit-sperren 1.3.4). Plan: `docs/plans/2026-12-21-gesamtreview.md`. Geändert wurde nichts; dieser Bericht ist das einzige Ergebnis.

## Urteil

Das Kit tut im gewöhnlichen Fall, was es verspricht: alle drei Testsuiten sind grün, und im Protokoll des Auto-Modus enden 42 von 50 Einträgen mit „ok“, die übrigen acht hat das Panel mit einem benannten Grund zurückgehalten. Die Fehler liegen an den Rändern, und sechs davon wiegen schwer:

- Der Sperr-Hook lässt sich durch einen Apostroph in einem Kommentar ausschalten, schützt ungesicherte Arbeit nur, solange die andere Sitzung „aktiv“ ist, und prüft nie, was im Git-Index steht (S1–S3).
- Das Panel liest seine Marker auch aus Codeblöcken, Inline-Code und Prosa. In diesem Repo, dessen Antworten ständig über die Marker sprechen, löst der Auto-Modus dadurch falsche Schritte aus (K1).
- Ein Auftrag, den das Panel nicht zustellen kann, endet als Toast. Das Controller-Modell erfährt es nie (C1).
- Nach einer eingespeisten Nachricht liest der Auto-Modus den Hinweis der Runde davor (A1).

Kein Befund ist Critical. 93 Befunde: 6 High, 33 Medium, 54 Low.

| Teil | High | Medium | Low |
|---|---|---|---|
| Panel, reine Logik (`kern.ts`), Kürzel K | 1 | 4 | 9 |
| Panel, Ablauf (`register.tsx` 1–1730), Kürzel A | 1 | 6 | 13 |
| Panel, Team und Oberfläche (`register.tsx` ab 1730), Kürzel C | 1 | 3 | 8 |
| Sperren (`sperren.mjs`), Kürzel S | 3 | 8 | 7 |
| Werkzeuge, Installer, Doku, Kürzel W | 0 | 7 | 13 |
| Regeln, Token, Tests, Kürzel R | 0 | 5 | 4 |
| Summe | 6 | 33 | 54 |

### Urteil je Dimension

| Dimension | Urteil |
|---|---|
| Funktionalität | Der Glücksfall ist solide und getestet. Die Parser sind gegen Marker in Code und Prosa ungeschützt (K1, K2, K3), Aufträge gehen still verloren (C1, C2), die Befehlserkennung des Sperr-Hooks ist umgehbar (S1, S5, S6). |
| Nebenläufigkeit | Sorgfältig gebaut: Vergleichen und Tauschen im Speicher, Sperren mit Identität, exklusives Anlegen. Es bleiben zwei Gewinner beim Ablauf einer Sperre (S4), ein Update, das fremde Chats mitten in einer Kette neu lädt (A2), und schmale Fenster (A8–A10, A14). |
| Sicherheit | Die Kennung für das Wort der Person hält strukturell. Offen: unsichtbarer Text im „Davor“ (K4), kein Endrahmen um den Controller-Text (K5), das Auto-Update führt `main` ungeprüft aus (A3, W4), jede Sitzung erreicht das angemeldete Chrome-Profil (W5), ein Pfadausbruch im CLI des Hooks (S7). |
| Codequalität | Gut kommentiert, breit getestet. `register.tsx` trägt 3357 Zeilen, 64 `let` auf Modulebene und 142 `catch(() => undefined)`; reine Logik liegt entgegen der eigenen Aufteilung in dieser Datei (A20). |
| Tests | 388 Tests grün in 57 s. Es fehlen fast nur Negativfälle: Marker in Zäunen und Prosa, Umgehungen der Befehlserkennung, der Installer hat gar keine Tests. |
| Token | Die Regeln kosten je Sitzung rund 11.600 Tokens, etwa ein Fünftel der gemessenen Grundlast. Der größere Hebel liegt woanders: 36,5 % der Kosten fallen bei Aufrufen mit 200–400k Kontext an, und zehn Modellwechsel haben 1,1 Mio. Tokens Cache neu aufgebaut (R4, R5). |
| Geschwindigkeit | Unauffällig. Der Hook kostet 70 ms je Aufruf, davon 59 ms der Node-Start. Spürbar werden kann `git status` bei jedem Edit in großen Repos (S10) und die Kopfblockade am Chrome-Proxy (W12). |
| Design | Bis zu 15 Knöpfe in einer Reihe, die Reihenfolge springt (C10), Zustände zeigt nur die Farbe (C11), drei folgenreiche Knöpfe lösen mit einem Klick aus (C4). Geprüft am Code und an `docs/panel.png` (veraltet, zeigt 6 Knöpfe), nicht am laufenden Panel. |
| Installation, Doku | Unter Windows wiederholbar. Schwach sind die Fehlerpfade (W1, W6, W8) und der Weg ohne Windows, der `may-kit-sperren` nie lädt (W3). README und `INSTALL.md` widersprechen sich an mehreren Stellen (W18, W19). |

## Die zehn wichtigsten Befunde

Spalte „Beleg“ im ganzen Bericht: **bestätigt** heißt, in der Gegenprüfung am Code nachgelesen oder mit einer Probe nachgestellt; **Prüfer** heißt, vom Prüfer belegt und nicht noch einmal nachgelesen; **vermutet** heißt, der Codepfad stimmt, der Auslöser hängt an etwas, das sich von hier nicht prüfen ließ (meist das Verhalten der Engine).

### 1. S1 (High): Ein Apostroph blendet den Rest des Befehls aus

`mods/may-kit-sperren/hooks/sperren.mjs:139-177`. Ein `'` in einem Kommentar öffnet für die Erkennung eine Zeichenkette; schließt sie nicht, gilt alles bis zum Textende als Daten. Nachgestellt mit `klassifizieren`:

| Befehl | Bereiche | baum |
|---|---|---|
| `git add a.ts && git commit -m x` | `git` | nein |
| `# Let's commit now` ⏎ `git add a.ts && git commit -m x` | keine | nein |
| `git stash` | `git` | ja |
| `# Stage what's mine` ⏎ `git stash` | keine | nein |

Folge: keine Git-Sperre und keine Blockade, der Stash läuft über fremde Arbeit. Modelle schreiben solche Kommentare häufig, auch deutsche („gibt's“). Vorschlag: Kommentare vor der Quote-Erkennung bis zum Zeilenende entfernen; ein `'`, das auf seiner Zeile nicht schließt, endet am Zeilenende.

### 2. S2 (High): Der Schutz des Arbeitsbaums hängt an „aktiv“, nicht an ungesicherten Dateien

`sperren.mjs:634-639`, `912-915`. `git reset --hard`, `git checkout -- .` und `git stash` werden nur blockiert, wenn eine andere Sitzung in den letzten 30 Minuten etwas getan hat und nicht beendet ist. Lesen und Suchen zählen nicht als Tätigkeit. Szenario: Sitzung B ändert fünf Dateien, der Mensch geht 40 Minuten weg, Sitzung A setzt den Baum zurück. Keine Blockade, Bs Arbeit ist weg; dasselbe nach dem Schließen von Bs Tab. Vorschlag: danach entscheiden, ob es fremde ungesicherte Dateien gibt, unabhängig davon, ob deren Sitzung aktiv ist.

### 3. S3 (High): Was im Index steht, prüft der Hook nie

Kein Codepfad liest `git diff --cached`; `--only` steht nur im Text der Blockade (`sperren.mjs:854`, `883`). Zwei Wege: A führt `git add a.ts` als eigenen Aufruf aus, die Sperre ist danach frei, B committet und nimmt `a.ts` mit. Oder `git add -A`, `git add .`, `git commit -a` nehmen alle fremden ungesicherten Dateien mit; `git add -A` bekommt die Git-Sperre, wird aber nicht gegen fremde Dateien geprüft. Vorschlag: im Pre-Hook bei diesen Befehlen und bei `commit` ohne `--only` die gestagten und geänderten Dateien mit den Dateilisten der anderen Sitzungen schneiden und blockieren.

### 4. K1 (High): Marker in Code, Inline-Code oder Prosa lösen Auto-Schritte aus

`mods/may-kit-panel/hooks/kern.ts:722` (`eskaliert`), `:521` (`modellAus`), `:632` (`compactAus`), `:655`, `:815`; `register.tsx:477-479`. Keiner dieser Parser entfernt Codezäune oder Inline-Code, anders als `offeneFrage` (`kern.ts:715`). `eskaliert` ist ein einziger Regex über die ganze Antwort. Szenarien:

- Eine Antwort nennt den Eskalations-Marker in Backticks („der Block `OPUS ESCALATION RECOMMENDED` steht jetzt allein“): Der Auto-Modus wechselt auf Opus, sendet den Auftrag zur Übernahme und überspringt die Komprimierung.
- Ein Beispiel im Codezaun mit `**Next:**` und einem Modell ergibt eine echte Modellwahl samt Umsetzungsauftrag.
- `register.tsx:492-512` nimmt die neueste Nachricht der Runde, die überhaupt einen Hinweis trägt; auch ein Zwischentext vor einem Werkzeugaufruf kann auslösen.

Vorschlag: vor allen Markerparsern eingezäunten und Inline-Code entfernen; die Eskalation nur zählen, wenn der Marker allein auf einer Zeile steht. Dazu Negativtests (`eskaliert` hat heute nur den Fall `true`, `hinweis.test.ts:829`).

### 5. C1 (High): Zustellfehler erreichen das Controller-Modell nicht

`register.tsx:2076-2133`. Jede Ursache, aus der ein Auftrag nicht hinausgeht, endet mit `$.ui.toast(…)` und `continue`: kein freier Arbeiter, Ziel unbekannt, tot oder mehrdeutig, beim Arbeiter liegt noch ein Auftrag (`auftragBelegt`), Review schon vergeben, Antwort an `free`, zwei Controller. Der Auftrag ist danach verworfen. Szenario im Nachtlauf mit Auto-Modus: Arbeiter „3“ meldet sich, der Controller schreibt Aufträge an `free` und an „1“; „3“ steht noch auf beschäftigt, bei „1“ liegt noch ein Auftrag, beide fallen weg. Der Controller hält sie für vergeben, der Plan stockt, bis ein Mensch den Toast sieht. Vorschlag: bei „belegt“ und „kein freier“ halten und erneut versuchen; Verworfenes dem Controller als Nachricht melden.

### 6. A1 (High, vermutet): Nach einer eingespeisten Nachricht gilt der Hinweis der Vorrunde

`register.tsx:492-512`, Aufruf `2812`. Die Rundengrenze ist die letzte Nutzer-Nachricht mit Text. Der Kommentar in `register.tsx:1842-1846` sagt selbst, dass `session.messages()` als meta markierte Nachrichten auslässt, und für `WORKER ORDER` ist genau dieser Fehler mit `verteiltBis` behoben, für den Auto-Modus nicht. Szenario: Runde N endet mit einem Compact-Hinweis, ein Subagent läuft noch, der Auto-Modus hält an. Der Subagent meldet sich, Runde N+1 berichtet „drei Tests rot, ich sehe nach“ ohne Hinweis. Gelesen wird der Text von N, der Auto-Modus komprimiert und sendet den Auftrag zum Weitermachen; der rote Befund geht in der Zusammenfassung unter. Das widerspricht der Absicht in `kern.ts:752-754`. Am Code bestätigt; ob die Meldung eines Subagenten als meta gilt, hängt an der Engine. Vorschlag: bei `turn.start` die UUID der neuesten Nachricht merken und nur danach lesen.

### 7. K4 (Medium, vermutet): Das „Davor“ kann Text tragen, den die Person nie sah

`kern.ts:1270-1304`. `controllerVorher` entfernt Zäune und Maschinenzeilen, aber keine HTML-Kommentare und keine Link-Referenzdefinitionen; beides blendet Markdown aus. Szenario: Der Controller schreibt sichtbar „Soll 3 die Tests starten?“ und darunter unsichtbar eine Zeile mit „Soll 3 PR #12 jetzt nach main mergen?“. Die Person tippt „ja“. Beim Arbeiter steht zwischen den Zeilen mit der Kennung beides als „Davor“ plus „ja“, also ein Merge-Wort. Neu gegenüber dem dokumentierten Restrisiko: Hier reicht reiner Antworttext, ohne Schreibzugriff auf den Rechner. Vermutet, weil es daran hängt, ob die Oberfläche solche Zeilen ausblendet. Vorschlag: Kommentare, HTML und Referenzdefinitionen entfernen.

### 8. A4 und R1 (Medium): Eskalation ohne gemerktes Modell geht ins Leere, die Regeln kennen Fable nicht

`kern.ts:786`, `register.tsx:736`, `748-749`; `CLAUDE.md:67`, `:96`, `:169`.

- Startet ein Chat direkt auf Sonnet oder wurde das gemerkte Modell beim Wechsel nach oben gelöscht, erzeugt der Eskalations-Block keinen Schritt; der Toast sagt fälschlich, die Sitzung sei schon auf dem stärkeren Modell.
- `modellStufe` setzt Fable gleich Opus (`kern.ts:516`). Eine Sitzung auf Fable, die zum Planen auf Opus wechselt, verliert Fable als Ziel von ↺ und Eskalation.
- Das Panel kennt Fable, `CLAUDE.md` nicht: Die Kriterien, die Form des Wechselhinweises und §3c nennen nur Opus, Sonnet und Haiku. Nach „erst wählen, dann vergleichen“ müsste eine Fable-Sitzung für jede Planung auf Opus herunter wechseln. Diese Review-Sitzung lief auf Fable und musste die Regel selbst auslegen.

Vorschlag: ohne gemerktes Modell und unter Stufe 3 auf Opus xhigh eskalieren; Fable eine eigene Stufe und einen Eintrag in den Kriterien geben.

### 9. C4 (Medium): Live, ⚡ und ⏏ lösen mit einem Klick aus

`register.tsx:3048-3065`, `3136-3166`, Elementbaum `3293-3322`. „Live“ sendet den Release-Auftrag als Wort der Person, ⚡ schaltet den Arbeitsmodus, in dem fertige Änderungen ungefragt hinausgehen, ⏏ lässt jeden Chat committen, pushen und eine Übergabe schreiben. Die drei stehen nebeneinander und sehen gleich aus. Vorschlag: zweiter Druck innerhalb von 5 s, nach dem Muster, das der Rechnerwechsel schon nutzt (`rechnerBestaetigtBis`).

### 10. W1 (Medium): Ein gescheitertes Paket-Update legt die Browser-Werkzeuge still

`install.ps1:155-159`, `176-181`, `register.tsx:1708-1713`. Der unbeaufsichtigte Lauf löscht `node_modules\chrome-devtools-mcp`, bevor `npm` läuft. Scheitert `npm`, wird daraus eine Warnung und Exit 0; das Panel speichert `{ stand, ok: true }` und versucht es nie wieder. Jede neue Sitzung hat dann keinen Browser, bis ein Mensch `install.ps1 -Chrome` ausführt. Vorschlag: in einen temporären Ordner installieren und erst nach Erfolg tauschen; einen Fehler im Chrome-Teil mit einem Exit-Code ungleich 0 melden.

## Messwerte

### Tests

| Suite | Befehl | Ergebnis | Laufzeit |
|---|---|---|---|
| Panel | `claude plugin test mods/may-kit-panel` (CLI 2.1.353) | 301 grün, 0 rot | 24 s |
| Panel, Validator | `claude plugin validate mods/may-kit-panel` | bestanden | |
| Sperren, Validator | `claude plugin validate mods/may-kit-sperren` | bestanden | |
| Sperren | `node --test mods/may-kit-sperren/tests/sperren.test.mjs` | 46 grün | 23 s |
| Chrome-Proxy | `node --test tools/tests/chrome-geteilt.test.mjs` | 41 grün | 10 s |
| Chrome-Proxy, wie in `INSTALL.md:17` | `node --test tools/tests` | scheitert auf Node 24.14.1: `Cannot find module '…\tools\tests'` | |

Die acht roten Tests aus einer früheren `TODO.md` gibt es mit der CLI 2.1.353 nicht mehr.

### Token

Gemessen mit `tools/verbrauch-analyse.cjs` über die Verläufe dieses Projekts (14 Tage, 8 Verläufe, 738 Aufrufe der Hauptschleife; Subagenten fehlen darin, siehe W7; Preise sind Listenpreise und nur ein Maß für das Kontingent).

| Größe | Wert |
|---|---|
| Grundlast, erster Aufruf einer Sitzung | Median 60.094 Tokens (7 Sitzungen) |
| `CLAUDE.md` | 36.098 Zeichen, geschätzt 9.500 Tokens |
| `output-styles/marius.md` | 8.023 Zeichen, geschätzt 2.100 Tokens |
| Anteil der Regeln an der Grundlast | etwa ein Fünftel |
| Davon nur in einer Rolle nötig: §3c (8.958), Pause-Absätze (2.223), §7 (1.385), §8 (646) | 13.212 Zeichen, geschätzt 3.500 Tokens |
| Kontextzeile je Prompt (`kern.ts:871`) | 557 Zeichen, etwa 130 Tokens, bleibt im Verlauf |
| Kontextzeile mit Teamzeile (Controller, 5 Arbeiter) | etwa 1.350 Zeichen, 330 Tokens je Prompt |
| Kopf eines Auftrags mit Wort der Person | fest 2.450 Zeichen, typisch 4.000 Zeichen im Ganzen |
| Kostenanteil nach Modell | Opus 83,6 %, Sonnet 9,9 %, Fable 6,5 %; 53 Haiku-Aufrufe ohne Preis |
| Kostenanteil nach Kontextgröße | unter 100k: 22,0 %; 100–200k: 41,2 %; 200–400k: 36,5 % |
| Cache-Neuaufbau über 40k Tokens | Modellwechsel 10× 1,1 Mio.; nach Komprimierung 9× 0,5 Mio.; Sitzungsstart 5× 0,3 Mio. |
| Schlusstext einer Runde | Median 1.188 Zeichen, p90 2.699; Texte je Runde: Median 2, p90 8 |

Die Token-Zahlen der Dateien sind geschätzt (3,8 Zeichen je Token), alle anderen gemessen.

### Geschwindigkeit

Sperr-Hook, 20 Läufe je Fall an einem Wegwerf-Repo, Median:

| Fall | ms |
|---|---|
| leerer Node-Start (Grundlast) | 59 |
| Schalter fehlt: `pre`, `post`, `datei`, `prompt`, `stop` | 67–70 |
| Schalter an: `pre` / `post` / `prompt` / `stop` | 76 / 71 / 70 / 71 |
| Schalter an: `datei` (ein `git status` je Edit) | 118 |
| Schalter an: `pre` und `post` bei `git commit` | 77 / 74 |

Ein Bash-Aufruf kostet damit rund 145 ms für zwei Hooks, fast alles davon ist der Node-Start. Das Panel fragt die Pause alle 2 s ab (`PAUSE_POLL_MS`, `register.tsx:1065`), den Übergabeordner und den Titel höchstens alle 30 s, sendet alle 60 s einen Herzschlag; je Tick ein bis drei Speicherzugriffe.

### Auto-Modus

`tools/auto-analyse.cjs protokoll`: 50 Einträge vom 21.12., 10:27 bis 14:29, davon ok 42, von der Person übernommen 4, Frage 2, Agenten 1, nichts 1. Das Protokoll fasst nur 50 Einträge und reicht damit rund vier Stunden zurück (R9).

## Alle Befunde

### K: Panel, reine Logik (`mods/may-kit-panel/hooks/kern.ts`)

| Nr. | Grad | Ort | Befund | Beleg |
|---|---|---|---|---|
| K1 | High | `:722`, `:521`, `:632`, `:655`, `:815` | Marker in Codezaun, Inline-Code oder Prosa zählen als echte Hinweise und lösen Auto-Schritte aus | bestätigt |
| K2 | Medium | `:527`, `:633`, `:567-571` | Parser nehmen die erste Fundstelle der ganzen Antwort: `Plan:` springt über Zeilenumbrüche (`Plan:` ⏎ `- Schritt` ergibt den Plan „-“), `/compact` und `Commits:` werden aus Prosa oder einem älteren Zaun gelesen; bei zwei Wechselhinweisen gewinnt der erste | bestätigt (`:527`), sonst Prüfer |
| K3 | Medium | `:921`, `:941-996` | Zaunlogik der Aufträge: Ein Codeblock im Auftragstext schließt den Auftrag vorzeitig, der Rest und alle folgenden Blöcke verschwinden ohne Toast; Beispiele in `~~~` oder eingerückt gehen als echte Aufträge hinaus | bestätigt (`ZAUN`), Proben vom Prüfer |
| K4 | Medium | `:1270-1304` | Das „Davor“ behält HTML-Kommentare und Link-Referenzdefinitionen, die die Person nicht sieht | vermutet |
| K5 | Medium | `:1235-1248` | Der Controller-Text hat keinen Endrahmen; ein nachgebauter Kopf mit eigener Kennung im Auftragstext wird nur durch das Urteil des Modells erkannt | vermutet |
| K6 | Low | `:535`, `:633` | Ein Hinweis im Zitatblock (`> `, so zeigt der Stil seine Beispiele) verliert `Phase: planning` und den Text des Compact-Befehls | Prüfer |
| K7 | Low | `:525`, `:530` | „Effort: xhigh“, „Effort max“ und ein fehlender Effort fallen still auf `high` | Prüfer |
| K8 | Low | `:920` | `KOPF` braucht bei langen Leerraumläufen kubische Zeit: 2.000 Leerzeichen 2,3 s, 4.000 Leerzeichen 17,9 s | Prüfer, gemessen |
| K9 | Low | `:567`, `:569` | Fette Feldnamen im Review-Block und großgeschriebene SHAs werden nicht erkannt, das Review bleibt still aus | Prüfer |
| K10 | Low | `:1048-1052`, `:1036` | Ein gewöhnlicher Auftrag, der eine SHA und die Worte des Review-Blocks nennt, gilt als Review-Auftrag und wird zurückgehalten; „20261221“ zählt als SHA | Prüfer |
| K11 | Low | `:1297` | Die Markerliste in `controllerVorher` weicht von den anderen ab („Komprimieren jetzt“, die Modellzeile fehlt) | Prüfer |
| K12 | Low | `:1383`, `:1392-1396` | Der Zahlenwert von `Befehl.antwort` entscheidet nichts mehr, 13 Testzeilen prüfen ihn | Prüfer |
| K13 | Low | `:1136`, `:1549-1557` | Ein Arbeiter namens „Free“ ist nicht erreichbar; Namen mit Leerzeichen zerfallen in Name und Team | Prüfer |
| K14 | Low | `:89`, `:335`, `:1421` | Der deutsche Hover für „Live“ ist projektspezifisch, der englische allgemein; Zeiten im Auftragskopf ohne Datum | Prüfer |

Nirgends importiert: `AUFTRAG_MAX`, `LEBT_MS`, `PERSON_WORTE_MAX`, `MELDUNG_MAX`, `RECHNER_ZURUECK_MS` und die Typen `FrageLage`, `FrageArt`, `PromptLage`, `TeamArgs`. Nur in Tests genutzt: `auftraegeAus`. Ohne direkten Test: `modellKurz`, `gehoertZumWechsel`, `meldetReview`, `teamAnzeige`, `lebendig`.

### A: Panel, Ablauf (`mods/may-kit-panel/hooks/register.tsx`, Zeilen 1–1730)

| Nr. | Grad | Ort | Befund | Beleg |
|---|---|---|---|---|
| A1 | High | `:492-512`, `:2812` | Die Rundengrenze übersieht eingespeiste Nachrichten; der Auto-Modus handelt auf den Hinweis der Vorrunde | bestätigt am Code, Auslöser vermutet |
| A2 | Medium | `:1721-1727`, `:1670-1681` | Das Update prüft nur den eigenen Chat; der Pull lädt den Mod in allen Chats neu, eine fremde Kette bricht ab, ihr Zustand geht verloren. Auch während einer Pause wird gezogen | vermutet |
| A3 | Medium | `:1696-1708` | Der Stand kommt aus `HEAD:install.ps1`, ausgeführt wird die Arbeitskopie, ohne Prüfung auf lokale Änderungen oder Branch, mit `-ExecutionPolicy Bypass` | Prüfer |
| A4 | Medium | `kern.ts:786`, `:736`, `:748-749` | Eskalation ohne gemerktes Modell erzeugt keinen Schritt; Fable gleich Opus (Stufe 3) verliert Fable als Ziel; ein unbekannter Modellname hat Stufe 0, ↺ fehlt dann dauerhaft | bestätigt |
| A5 | Medium | `:707-710`, `:764`, `:1427-1431` | Eine Pause nach `/model` verwirft den Umsetzungsauftrag; nach der Pause kommt nur „mach weiter“, ohne Planpfad, auf komprimiertem Kontext | Prüfer |
| A6 | Medium | `:682-694` | Jedes Auflösen von `command.run('compact')` gilt als gelungene Komprimierung, auch nach Esc; die Kette wechselt dann ohne Komprimierung | vermutet |
| A7 | Medium | `:1604`, `:1609-1612` | `process.run` bekommt nur zwei Umgebungsvariablen; ersetzt die Engine damit die Umgebung, fehlen PATH und Benutzerprofil für Installer und Git | vermutet |
| A8 | Low | `:2843`, `:1036` | Ein Prompt der Person im Fenster vor dem Kettenstart bricht die Kette nicht ab | Prüfer |
| A9 | Low | `:1429-1431` | Tippt die Person während `agent.list()`, gilt der Chat nach der Pause trotzdem als fortzusetzen | Prüfer |
| A10 | Low | `:2700`, `:2740`, `:1214-1222` | Der Pausenauftrag geht in einen Chat, den die Person gerade übernommen hat | Prüfer |
| A11 | Low | `:1460-1463`, `:2882` | Esc zählt nicht als Eingriff; nach der Pause kommt „mach weiter“ in einen abgebrochenen Chat | Prüfer |
| A12 | Low | `:1378-1409` | Scheitert das Senden bei der Übernahme, gilt die Übergabe trotzdem als übernommen; „Speicher beschäftigt“ wird als „belegt“ gemeldet | Prüfer |
| A13 | Low | `:205`, `:2737`, `:3020` | `SPERRE_MS` (30 s) ist kürzer als eine Komprimierung; der eigene Druck der Person zählt danach nicht mehr als ihr Schritt | Prüfer |
| A14 | Low | `:1202-1207` | Ein älterer Lesevorgang schreibt die Pause zurück; die Leiste zeigt bis zu 2 s eine Pause, die nicht gilt | Prüfer |
| A15 | Low | `:1631-1637`, `:1645`, `:1693` | `beanspruchen` ohne Versionsvergleich; gewinnen zwei Chats, laufen zwei Installer gleichzeitig | Prüfer, hängt an der Engine |
| A16 | Low | `:316-317`, `:1526-1527` | Protokoll und Haiku-Protokoll werden ohne Version geschrieben; bei gleichzeitigem Rundenende geht ein Eintrag verloren | Prüfer |
| A17 | Low | `:684-693` | Hängt `command.run('compact')`, bleibt `verdichtung` für immer wahr | Prüfer |
| A18 | Low | `:733-736` | ↺ führt nach einem ersten Wechsel nach oben zu Opus xhigh, nicht zum Modell vor dem ersten Wechsel (`CLAUDE.md` §3) | Prüfer |
| A19 | Low | `:2700`, `:2756-2758`, `:2812` | Jeder Prompt wartet auf mehrere Host-Aufrufe; jedes Rundenende liest das ganze Transkript | vermutet |
| A20 | Low | `:574` gegen `:590`, `:721-724`, `:169-171` | Kommentare widersprechen sich; reine Funktionen liegen in `register.tsx` (`antwortDerRunde`, `nachBefehl`, `pauseWert`, `updateEntscheidung` und weitere); „senden, Toast bei drop“ steht sechsmal da; der Handler für das Rundenende hat rund 120 Zeilen und acht Aufgaben | Prüfer |

### C: Panel, Team und Oberfläche (`register.tsx` ab Zeile 1730)

| Nr. | Grad | Ort | Befund | Beleg |
|---|---|---|---|---|
| C1 | High | `:2076-2133` | Ein nicht zustellbarer Auftrag endet als Toast und ist verworfen; das Controller-Modell erfährt es nie | bestätigt |
| C2 | Medium | `:2207-2210`, `:2275-2277` | `gehalten = []` steht vor der Zustellung; bricht sie ab („zwei Controller“, kein Team), sind alle gehaltenen Aufträge weg | bestätigt |
| C3 | Medium | `:2879`, `:2239-2241` | Am Ende einer Komprimierungsrunde wird verteilt; zitiert die Zusammenfassung einen Auftragsblock, geht er mit neuer Kennnummer erneut hinaus | vermutet |
| C4 | Medium | `:3048-3065`, `:3136-3166` | Live, ⚡ und ⏏ lösen mit einem Klick aus, nebeneinander und gleich aussehend | bestätigt |
| C5 | Low | `:2435-2447` | Ein zurückgelegter Auftrag mit `compact` komprimiert zweimal und nimmt die Frage der Person mit | Prüfer |
| C6 | Low | `:2233-2250` | Blöcke einer schon laufenden Folgerunde gehen mit der alten Antwort hinaus, auch wenn die Person die Folgerunde abbricht | vermutet |
| C7 | Low | `:244-245`, `:2898` | `/team` lässt auch Prompts ohne Herkunft durch; ein Plugin kann einen Arbeiter zum Controller machen | vermutet |
| C8 | Low | `:2502`, `:2604` | Nach `/clear` eines Arbeiters verschwindet ein liegender Auftrag still, wenn das Umsetzen auf die neue Sitzung scheitert | Prüfer |
| C9 | Low | `:1921`, `:2345` | Teamzeile und Arbeiter rechnen „ruht“ verschieden; der Controller sieht „idle“, der Auftrag bleibt liegen | vermutet |
| C10 | Low | `:3233-3245` | Die Leiste springt: „Send orders (n)“ und der Team-Chip erscheinen links, ein Klick trifft den falschen Knopf | Prüfer |
| C11 | Low | `:3278-3328`, `:156` | An und aus zeigt nur die Farbe; Symbolknöpfe ohne Text; die „?“-Liste lässt ⚙ und „Send orders“ aus; der Team-Hover hat 790 Zeichen | Prüfer |
| C12 | Low | `kern.ts:871`, `:2755-2759` | Die Kontextzeile wiederholt je Prompt rund 460 Zeichen Regeltext aus `CLAUDE.md` §3 und bleibt im Verlauf: bei 100 Prompts rund 13.000 Tokens, beim Controller rund 33.000 | bestätigt (557 Zeichen gemessen) |

Schon bewusst als Restrisiko dokumentiert und hier kein Befund: Jede Sitzung mit Schreibzugriff auf den Rechner kann einen Wortlaut fälschen (Entscheidung Marius 17.12.); ein Reload verliert gehaltene Aufträge; `register.tsx:1734` nennt den Speicher ausdrücklich keine Sicherheitsgrenze.

Fünf Vorschläge zur Bedienung: zweiter Druck für Live, ⚡ und ⏏; fester Platz für „Send orders“ und den Team-Chip rechts; den Zustand in den Text schreiben („Auto ●“); ein Toast „n gesendet“ nach „Send orders“; ⚙ und „Send orders“ in die „?“-Liste, `docs/panel.png` neu aufnehmen.

### S: Sperren (`mods/may-kit-sperren/hooks/sperren.mjs`)

| Nr. | Grad | Ort | Befund | Beleg |
|---|---|---|---|---|
| S1 | High | `:139-177` | Ein Apostroph außerhalb von Anführungszeichen versteckt den Rest des Befehls | bestätigt, Probe |
| S2 | High | `:634-639`, `:912-915` | Der Schutz des Arbeitsbaums gilt nur gegenüber Sitzungen, die in den letzten 30 min tätig und nicht beendet sind | bestätigt |
| S3 | High | kein Codepfad | Der Index wird nie geprüft; `git add -A`, `commit -a` und ein Commit ohne `--only` nehmen fremde Dateien mit | bestätigt |
| S4 | Medium | `:645-647`, `:536-539`, `:513-515` | Beim Ablauf einer Sperre vergleicht `loeschenWenn` und löscht danach bedingungslos; zwei Sitzungen können beide gewinnen | Prüfer |
| S5 | Medium | `:300-301`, `:325` | Keine Sperre und keine Blockade hinter `if`, `elif`, `until`, `timeout`, `nohup`, `exec`, in `bash -c "…"`, mit Zeilenfortsetzung, mit `--git-dir` | bestätigt (`if`, `timeout`, `bash -c`), sonst Prüfer |
| S6 | Medium | `:142`, `:322-331` | Das `cd` aus einer Subshell gilt nach `)` weiter; `popd` wird nicht erkannt; der Rest der Zeile hinter einem Heredoc-Start wird verschluckt | bestätigt (Subshell, Heredoc) |
| S7 | Medium | `:1139`, `:1194`, `:568` | `freigeben` und `warten` im CLI prüfen den Bereich nicht: `freigeben ../../…/name` löscht eine fremde `.json`-Datei außerhalb des Zustandsordners; ein Tippfehler bei `warten` meldet sofort „frei“ | bestätigt (Pfad), Löschen vom Prüfer nachgestellt |
| S8 | Medium | `:1071-1085` | Hintergrund-Sperren werden über Kennungen freigegeben, deren Gleichheit nicht belegt ist; weichen sie ab, wird die Sperre frei, während der Test noch läuft | vermutet |
| S9 | Medium | `:1029-1058`, `:1066` | Nach Esc an der Berechtigungsabfrage bleibt die automatische Sperre bis zu 20 min liegen | vermutet |
| S10 | Medium | `:1014`, `:804`, `:795` | Jedes Edit und Write startet `git status --untracked-files=all`, auch ohne andere Sitzung; läuft das Limit von 5 s ab, gelten alle je bearbeiteten fremden Dateien als ungesichert | Prüfer; 118 ms gemessen im leeren Repo |
| S11 | Medium | `:343-348` | `git commit --amend` und `git reset --soft HEAD~1` gelten nicht als Eingriff in den Baum; der Commit einer anderen Sitzung wird umgeschrieben | bestätigt (amend), sonst Prüfer |
| S12 | Low | `:899`, `:443-458`, `:1229` | Scheitert das Schreiben des Lebenszeichens (Virenscanner hält die Datei), entfällt der ganze Pre-Hook samt Baumschutz | Prüfer |
| S13 | Low | `:705`, `:977` | Lesen, Ändern, Schreiben ohne Vergleich; in einem sehr kleinen Fenster wird die Sperre einer fremden Sitzung überschrieben | Prüfer |
| S14 | Low | `:694` | Die Kappung der Git-Sperre auf 5 min trifft den Folgebefehl desselben Zugs | Prüfer |
| S15 | Low | `:1152-1171` | `alle-aufheben` ist nur im Kommentar dem Menschen vorbehalten; das Modell kann es aufrufen | Prüfer |
| S16 | Low | `:796` | Pfade mit Umlauten liefert Git in Oktalschreibweise; sie werden nie als ungesichert erkannt | Prüfer |
| S17 | Low | `:619`, `:630`, `:864-865` | Tab-Titel, erster Prompt und Befehlstext fremder Sitzungen gehen ohne Kennzeichnung als Daten in den Kontext | Prüfer |
| S18 | Low | `:1029-1057` | Der Prompt-Hook wiederholt seinen Block je Runde unverändert, bei zwei bis vier anderen Sitzungen 150–300 Tokens | Prüfer |

### W: Werkzeuge, Installer, Doku

| Nr. | Grad | Ort | Befund | Beleg |
|---|---|---|---|---|
| W1 | Medium | `install.ps1:155-159`, `:176-181`, `register.tsx:1708-1713` | Ein gescheitertes Update des Chrome-Pakets hinterlässt ein gelöschtes Paket, gilt als erfolgreich und wird nie wiederholt | bestätigt |
| W2 | Medium | `tools/chrome-geteilt-kern.mjs:501-550` | `chrome-devtools-mcp` wählt von selbst den ersten Tab; vor dem ersten `new_page` oder nach `close_page` trifft ein Aufruf den Tab einer anderen Sitzung oder des Menschen. Der Proxy kennt die eigenen Tabs, prüft aber nicht dagegen | Prüfer, am Paketcode 1.12.0 |
| W3 | Medium | `INSTALL.md:16`, `README.md:154`, `register.tsx:1703-1706` | Der Weg ohne Windows übergibt nur `mods/may-kit-panel`; `may-kit-sperren` wird auf macOS und Linux nie geladen | Prüfer |
| W4 | Medium | `register.tsx:1670`, `:1708` | Das Auto-Update zieht `main` und führt den Installer aus, ohne signierten Stand und ohne Rückfrage; Schreibrecht auf `main` heißt Codeausführung auf jedem Rechner binnen eines Tages. Als Vertrauensgrenze nirgends beschrieben, Branch-Schutz nicht eingerichtet | Prüfer |
| W5 | Medium | `tools/chrome-geteilt.mjs:34-36`, `INSTALL.md:17` | Der MCP-Server liegt im User-Scope: Jede Sitzung in jedem Repo steuert ein Profil mit den Logins des Menschen. Die Frage in `INSTALL.md` nennt „jedes Programm“, nicht die Modelle. Der Port ist an 127.0.0.1 gebunden | Prüfer |
| W6 | Medium | `install.ps1:19`, `:51-54`, `:158` | Mit `$ErrorActionPreference='Stop'` bricht unter PowerShell 5.1 eine Zeile auf stderr den unbeaufsichtigten Lauf ab; `~/.claude/CLAUDE.md` liegt dann nur noch als Sicherung vor | vermutet |
| W7 | Medium | `tools/verbrauch-analyse.cjs:69-73`, `:105`, Preistabelle | Die Auswertung liest nur die Verläufe der obersten Ebene; Subagenten liegen in Unterordnern und fehlen in Summe und Anteilen. Haiku hat keinen Preis (53 Aufrufe ungezählt), obwohl der Pilot gerade die Kosten klären soll | bestätigt |
| W8 | Low | `set-user-settings.cjs:25-26`, `tools/chrome-eintrag.cjs:21` | Eine BOM oder eine leere `settings.json` lässt das Skript abstürzen; die Meldung verweist auf eine Sicherung, die es noch nicht gibt | Prüfer |
| W9 | Low | `set-user-settings.cjs:63-73` | Läuft der Installer einmal im dev-Worktree, stehen beide Klone in `CLAUDE_CODE_PLUGIN_DIRS`: zwei Panels je Sitzung, der Link auf `CLAUDE.md` springt hin und her | Prüfer, Hin und Her vermutet |
| W10 | Low | `install.ps1:77`, `.gitignore:5` | Ein umbenannter Mod bleibt als leerer Ordner mit ignoriertem `types/` liegen und eingetragen | vermutet |
| W11 | Low | `tools/chrome-geteilt-kern.mjs:38` | `resize_page` ändert die Fenstergröße für alle Tabs dauerhaft, die Messsperre gilt nur für den Aufruf | Prüfer |
| W12 | Low | `tools/chrome-geteilt-kern.mjs:509`, `:554`, `:245` | Die Sperre um `new_page` gilt über die Navigation; ein langsamer Dev-Server hält andere Sitzungen bis zu 60 s auf, ein abgebrochener Mess-Aufruf bis zu 15 min | Prüfer |
| W13 | Low | `tools/chrome-geteilt-kern.mjs:278-283`, `:317` | Wiederverwendete PIDs: Die Buchdatei einer abgestürzten Sitzung wird überschrieben oder nie aufgeräumt | Prüfer |
| W14 | Low | `tools/chrome-geteilt-kern.mjs:654-666` | Beim Ende wird die Buchdatei auch gelöscht, wenn das Schließen der Tabs nach 5 s abbrach | Prüfer |
| W15 | Low | `install.ps1:50-61`, `INSTALL.md:16` | Ohne Entwicklermodus endet der Installer am ersten Link, vor den Einstellungen; `INSTALL.md` nennt die Voraussetzung nicht | Prüfer |
| W16 | Low | `set-user-settings.cjs:109-111` | `settings.json` wird nicht atomar geschrieben; jede Änderung legt eine volle Kopie an, 14 `settings.json.bak-*` liegen in `~/.claude` und nichts räumt sie auf | Prüfer, Zahl gezählt |
| W17 | Low | `tools/auto-analyse.cjs:106-117` | Liest jede Verlaufsdatei ganz in den Speicher | Prüfer |
| W18 | Low | `README.md:157`, `INSTALL.md:16`, `:59` | „genau drei Schlüssel“ stimmt nicht: Der Stop-Hook wird entfernt, `autoCompactWindow` gedeckelt; `INSTALL.md:59` verlangt „keine weiteren Schlüssel“ | Prüfer |
| W19 | Low | `README.md:176-186`, `:171`, `:18`, `INSTALL.md:11`, `:32-44` | Im Verzeichnisbaum fehlen `mods/may-kit-sperren/`, `tools/chrome-geteilt-kern.mjs`, `tools/tests/`, `docs/`; ein deutscher Satzrest in der README; die Knopflisten in `INSTALL.md` kennen ⚙ und 🏋 nicht | Prüfer |
| W20 | Low | `tools/chrome-eintrag.cjs:12`, `install.ps1:21` | `CLAUDE_CONFIG_DIR` wird nur an einer Stelle beachtet | vermutet |

`hooks/model-line.mjs` kann gelöscht werden: Nichts im Repo prüft, ob die Datei existiert. Die Bereinigung des alten Stop-Hooks in `set-user-settings.cjs:80` sollte bleiben.

### R: Regeln, Token, Tests

| Nr. | Grad | Ort | Befund | Beleg |
|---|---|---|---|---|
| R1 | Medium | `CLAUDE.md:67`, `:96`, `:169`; `kern.ts:516` | Die Regeln nennen Fable nicht, das Panel kennt es. Eine Fable-Sitzung müsste nach dem Wortlaut für jede Planung auf Opus herunter wechseln | bestätigt, in dieser Sitzung aufgetreten |
| R2 | Medium | `CLAUDE.md:155` (§3c), `:85` (Pause), `:245` (§7), `:256` (§8) | 13.212 von 36.098 Zeichen gelten nur in einer Rolle (Team, Pause, Chrome, dieses Repo) und werden in jeder Sitzung jedes Projekts geladen | gemessen |
| R3 | Medium | `CLAUDE.md:79` gegen `:115-117` | Sagt der Plan „Modell bleibt“, startet die Freigabe die Umsetzung sofort; der Schnittpunkt „Plan freigegeben“ hat dann keine Antwort, die den Compact-Hinweis tragen könnte, obwohl er nie ausfallen soll. Der Ballast der Erkundung bleibt durch die ganze Umsetzung | bestätigt, in dieser Sitzung aufgetreten |
| R4 | Medium | Messwerte | Zehn Modellwechsel haben in 14 Tagen 1,1 Mio. Tokens Cache neu aufgebaut, im Schnitt 110.000 je Wechsel: gewechselt wird bei großem Kontext | gemessen, ein Projekt |
| R5 | Medium | Messwerte | 36,5 % der Kosten fallen bei Aufrufen mit 200–400k Kontext an, 77,7 % über 100k. Die Schnittpunkte greifen zu spät oder zu selten | gemessen, ein Projekt, ohne Subagenten |
| R6 | Low | `output-styles/marius.md`, Abschnitt „Hints about model, compaction, review“ (2.982 Zeichen) | Die Blöcke für Wechsel, Komprimierung, Review und Arbeiterauftrag stehen in `CLAUDE.md` und im Stil | gemessen |
| R7 | Low | `CLAUDE.md:173`, `:174` | Zwei Aufzählungspunkte mit 2.211 und 2.768 Zeichen in je einem Absatz, mit geschachtelten Klammern; ein Arbeiter auf Sonnet oder Haiku muss sie fehlerfrei auslegen | gemessen |
| R8 | Low | `INSTALL.md:17` | `node --test tools/tests` scheitert auf Node 24.14.1; mit dem Dateinamen läuft die Suite | bestätigt |
| R9 | Low | `register.tsx:235` | Das Protokoll des Auto-Modus fasst 50 Einträge, an einem Arbeitstag rund vier Stunden | gemessen |

## Was gut gelöst ist

- Die Kennung für das Wort der Person zieht der Arbeiter erst beim Einreichen; ein im Text nachgebauter Block passt nicht, und genau das ist getestet.
- Aufträge laufen über Vergleichen und Tauschen im Speicher: kein Überschreiben, kein Doppellauf über Prozesse hinweg.
- Der Sperr-Hook nimmt Sperren per exklusivem Anlegen, ist ohne Schalter wirkungslos und bleibt bei jedem eigenen Fehler offen.
- Das Update zieht nur einen sauberen `main` per fast-forward und übergibt alle Werte als Argumente, nie über eine Shell.
- Der Installer sichert vor dem Verlinken und schreibt eine unveränderte `settings.json` nie neu.
- Die Schlüsselgleichheit der deutschen und englischen Texte erzwingt der Typ (`EN: typeof DE`).

## Vorschlag der Stufen

Jede Stufe ist eine eigene Aufgabe mit eigener Modellwahl. Die Reihenfolge folgt dem Schaden, den ein Fehler heute anrichten kann.

| Stufe | Inhalt | Befunde | Art |
|---|---|---|---|
| 1 | Befehlserkennung des Sperr-Hooks härten, mit Negativtests | S1, S5, S6, S7 | zwei Dateien, Ursache belegt |
| 2 | Markerparser: Code entfernen, relativ zum Hinweis lesen, Zaunlogik der Aufträge; Negativtests | K1, K2, K3, K6, K7, K9 | zwei bis drei Dateien, Ursache belegt |
| 3 | Schutz fremder ungesicherter Arbeit: Baumschutz nach Dateien statt nach „aktiv“, Indexprüfung, Amend | S2, S3, S11, S4 | eigener Plan, Entscheidung nötig (siehe unten) |
| 4 | Aufträge gehen nicht still verloren: halten und erneut versuchen, Rückmeldung an den Controller | C1, C2, C3, C5, C8 | eigener Plan |
| 5 | Auto-Modus: Rundengrenze per UUID, Eskalation ohne gemerktes Modell, Fable in Stufen und Regeln, Pause nach `/model` | A1, A4, A5, A6, R1 | eigener Plan |
| 6 | Wort der Person: „Davor“ bereinigen, Endrahmen um den Controller-Text | K4, K5 | Sicherheitslogik, eigener Plan |
| 7 | Bedienung: zweiter Druck für Live, ⚡, ⏏; feste Plätze in der Leiste; Zustand im Text | C4, C10, C11 | eine Datei und Tests |
| 8 | Token: zuerst die Messung reparieren (Subagenten, Haiku), dann bedingte Regeln auslagern, Kontextzeile und Auftragskopf kürzen, Schnittpunkte gegen die Kontextgröße prüfen; jeweils vorher und nachher messen | W7, R2, R3, R4, R5, R6, C12, S18 | eigener Plan |
| 9 | Installer und Update: Paket-Update, PowerShell-Fehlerpfade, Arbeitskopie gegen `HEAD`, Update während fremder Ketten | W1, W6, W8, A2, A3, W3 | eigener Plan |
| 10 | Doku und Aufräumen: README, `INSTALL.md`, `hooks/model-line.mjs`, tote Exporte | W18, W19, R8, K12 | mechanisch |
| 11 | `register.tsx` aufteilen, reine Logik nach `kern.ts` | A20 | größeres Refactoring, erst nach den Korrekturen |

### Entscheidungen, die Marius treffen muss

- **Baumschutz (S2):** Soll ein Zurücksetzen des Arbeitsbaums blockiert werden, solange irgendeine fremde ungesicherte Datei da ist, auch wenn deren Sitzung seit Stunden ruht oder beendet ist? Das schützt die Arbeit und kann eine Sitzung dauerhaft aufhalten, bis ein Mensch entscheidet.
- **Auto-Update (W4):** Branch-Schutz für `main` einrichten, oder das Vertrauen in jeden Push auf `main` in der README ausdrücklich benennen?
- **Chrome-Profil (W5):** Ein eigenes Profil ohne wertvolle Logins empfehlen, oder bei dem angemeldeten bleiben und das Risiko in `INSTALL.md` nennen?
- **Fable (R1):** Welche Stelle hat Fable in den Kriterien: wie Opus, oder eine eigene Stufe darüber für Planung und Ursachenanalyse?

## Grenzen dieses Reviews

- Das laufende Panel in VS Code war nicht sichtbar; die Aussagen zum Design stützen sich auf den Elementbaum im Code und auf `docs/panel.png`.
- Befunde mit „vermutet“ hängen am Verhalten der Engine oder der Oberfläche und brauchen einen Versuch am Gerät, bevor sie korrigiert werden.
- Die Token-Messung umfasst ein Projekt und 14 Tage, ohne Subagenten; die Anteile verschieben sich, sobald W7 behoben ist.
- Befunde mit „Prüfer“ sind von je einem Prüfer auf Opus high belegt und nicht ein zweites Mal nachgelesen.
- Nicht geprüft: die alten Pläne in `docs/plans/` als Text, andere Projekte, die das Kit nutzen, und die Gerätetests aus `TODO.md`.
