# Team ohne Bestätigung: Aufträge laufen von selbst (may-kit-panel 0.17.0)

## Anlass

Weisung Marius 16.12., wörtlich: „ich wollte mit dem /team worker/controller ding nur erreichen dass das etwas besser strukturiert ist. jetzt muss ich ständig irgendwas manuell bestätigen indem ich auf ausführen klicke. das ist super nervig und ein Rückschritt. schmeiß das alles raus!!“

Die Weisung ist die Freigabe. Die Struktur Controller/Arbeiter bleibt. Kein `WORKER ORDER` braucht mehr einen Klick, außer bei ausgeschaltetem Auto-Modus beim Controller.

## Was rausgeht

**Arbeiter** (`befehlAbholen`, `auftragHalten`): Bisher hielten diese Fälle einen gültigen Auftrag hinter „Ausführen“/„Verwerfen“ an. Künftig läuft der Auftrag in jedem dieser Fälle von selbst, sobald der Arbeiter ruht:

| Bisher gehalten, weil … | Neu |
|---|---|
| die letzte Antwort die Person etwas fragt (`frageOffen`) | läuft; die Frage bleibt im Verlauf stehen |
| die Person seit Rundenbeginn getippt hat (`personTippBei > rundeBei`) | ihr Prompt startet eine Runde, der Auftrag läuft an deren Ende |
| die letzte Runde abgebrochen wurde (`abgebrochen`) | läuft |
| derselbe Text binnen 6 h schon lief (`wiederholt`, Befund 6) | läuft noch einmal |
| eine Antwort (`· answer`) nicht genau auf die offene Frage passt | läuft; der Kopf sagt dann, dass das Panel die Antwort nicht als Wort der Person prüfen konnte |
| nach `/clear` (der mitgenommene Auftrag wartete auf die Person) | läuft, sobald der Chat ruht |

Damit fallen weg: Atom `auftragWartet` und Typ `AuftragWartet`, Knöpfe „Ausführen“/„Verwerfen“ (`wartendenAusfuehren`, `wartendenVerwerfen`, `wartendLaeuft`), Erklärung `tippAuftrag`, die Modulvariablen `personTippBei` und `abgebrochen`, `auftragHalten`, `wiederholt`, `textHash` und das Feld `auftrag.hash`, die Texte `auftragWartet`, `auftragWiederholtWartet`, `antwortWartet`, `auftragAusfuehren`, `auftragVerwerfen`, `auftragGeloescht`, `ablehnGrund.person`.

**Controller** (`auftraegeVerteilenJetzt`):
- Kein Halten mehr, weil die Person in die laufende Runde geschrieben hat (`lage.personBei > lage.rundeBei`). `RundenLage` verliert `personBei` und `rundeBei`.
- Kein Halten mehr während einer Pause: Mit Auto an gehen die Aufträge in den Speicher; der Arbeiter führt während der Pause ohnehin nichts aus (`ruhtGanz`) und startet 5 s nach ihrem Ende.
- Kein stilles Verwerfen gehaltener Aufträge durch eine Antwort ohne Auftrag. Gehaltene Aufträge bleiben, bis der Knopf sie sendet oder Auto sie mitnimmt. Ein neuerer Auftrag an **denselben benannten** Arbeiter ersetzt den gehaltenen (das neuere Wort gilt; sonst scheiterte der zweite beim Senden an „hat noch einen offenen Auftrag“). `free`-Aufträge werden angehängt.
- Knopf „Aufträge senden (n)“ nur noch bei Auto aus. Wird Auto eingeschaltet, während Aufträge gehalten sind, gehen sie sofort raus. Mit Auto an nimmt jedes Antwortende gehaltene Aufträge mit.
- Die Toasts `antwortOhnePerson`, `antwortNachAuftrag`, `antwortOhneFrage` („wartet dort auf Ausführen“) entfallen: Es wartet nichts mehr, und der Auftragskopf beim Arbeiter trägt die Auskunft.

## Was bleibt

- Prüfung beim Arbeiter (`annehmen`): gleiches Team, der eine lebende Controller (auch über dessen `/clear`), Auftrag jünger als 6 h, gültiges Modell/Effort/Text. Gleiche Id zweimal (`doppelt`) wird still verworfen.
- Warten, solange der Arbeiter nicht ruht (`ruhtGanz`): laufende Runde, Schritt des Panels, Komprimieren, Subagent außer einem Review im Hintergrund, Hintergrund-Befehl bis 20 min, Pause (⏸, ⇄ Kontowechsel, ⏏ Rechnerwechsel), 5 s nach Pausenende.
- Ein Auftrag, in dessen Ablauf (Komprimieren, `/model`, `/effort`) eine Pause beginnt oder die Person tippt, wird zurück in den Speicher gelegt und läuft nach der Pause bzw. am Ende der Runde der Person (der Toast sagt das jetzt so).
- Die Prüfung der Antwort beim Controller (`antwortAuf`, L6 mit `personTippZeit`, M2 offen): Sie entscheidet nicht mehr, **ob** die Antwort läuft, sondern **wie** sie gerahmt wird: geprüft → „Antwort … auf deine offene Frage. Er gibt die Antwort der Person weiter“; ungeprüft (`ANTWORT_UNGEPRUEFT`, bisher `ANTWORT_HALTEN`, Wert −1 bleibt) → „Antwort vom Controller, nach seiner Angabe die der Person; das Panel konnte das nicht prüfen“. Beide Köpfe sagten damals: hebt keine Sperre auf. (Seit dem Abschnitt „Geprüfte Antwort gilt als Wort der Person“ und Review a88b6e6 hebt der Wortlaut unter dem geprüften Kopf die erfragte Sperre.)
- `free` wählt weiter nur Arbeiter ohne offene Frage (Zielwahl, kein Halten).

## AUTO_MAX

Bleibt, weil sie eine Endlosschleife verhindert, die ohne Klick sonst nichts mehr stoppt: Controller und Arbeiter können sich gegenseitig anstoßen (Bericht per `SendMessage` startet eine Controller-Runde, die wieder einen Auftrag schreibt). Bisher fing der Halt bei „gleicher Text binnen 6 h“ die Schleife mit gleichem Text; der entfällt. Gleiche aufeinanderfolgende Kettenschritte fangen weiter `autoLetzteWahl` und `autoLetzterReview`.

Neuer Wert **100** (bisher 30), gezählt wie bisher seit dem letzten eigenen Prompt der Person im jeweiligen Chat. Begründung: Zwischen zwei Prompts von Marius verteilt ein Controller erfahrungsgemäß 2–10 Aufträge, ein Nachtlauf über ein ganzes Etappenpaket rund 40 (Umsetzung, Review, Fix je Etappe). Ein Arbeiter macht je Auftrag höchstens 2–3 Kettenschritte (Review, Komprimieren, Wechsel). 100 greift also im Alltag nicht, begrenzt eine Schleife aber auf einige Stunden statt endlos. Beim Erreichen: Toast „Auto pausiert nach 100 Schritten ohne dich. Dein nächster Prompt setzt fort.“, gehaltene Aufträge gehen am Ende der nächsten Antwort raus. Kein Knopf (Auto ist an).

## Risiken

- **Auftrag unterbricht eine offene Frage des Arbeiters.** Der Auftrag wird erst nach Rundenende zugestellt und läuft dann sofort; die Frage bleibt im Verlauf des Arbeiters stehen, unbeantwortet. Gegenmittel in §3c: Der Controller sieht „asks the person“ in der Teamzeile und schickt einem fragenden Arbeiter eine Antwort (`· answer`) oder wartet; `free` wählt fragende Arbeiter nie.
- **Escape und danach tippen:** Bricht die Person eine Runde des Arbeiters ab, um etwas zu korrigieren, kann ein wartender Auftrag einlaufen, bevor sie fertig getippt hat (Takt 2 s). Ihr Prompt landet dann in der Runde des Auftrags. Abhilfe: ⏸ Pause, oder erneut Escape.
- **Antwort ohne Prüfung:** Eine `· answer`-Antwort läuft auch ohne Nachweis, dass die Person beim Controller geschrieben hat (in VS Code bis zur M2-Messung immer). Der Kopf sagt das dem Arbeiter; Sperren hebt keine Antwort auf. Das ist keine Sicherheitsgrenze mehr, nur eine ehrliche Rahmung.
- **Gleicher Auftrag doppelt:** Kommt Befund 6 zurück (ein Antwortende liest alte Blöcke erneut), läuft der Auftrag ein zweites Mal statt zu warten. Die Ursache ist mit `verteiltBis` behoben; AUTO_MAX begrenzt den Rest.
- **Rechnerwechsel:** ~~Ein Auftrag, der während oder vor einer ⏏-Pause in den Speicher kam, läuft nach der Rückkehr an diesen Rechner.~~ Falsch eingeschätzt, siehe Review H1: Seit dem Fix lehnt der Arbeiter jeden Auftrag ab, der vor dem Ende der letzten ⏏-Pause geschrieben wurde.

## Dateien

| Datei | Änderung |
|---|---|
| `mods/may-kit-panel/hooks/kern.ts` | `auftragHalten` → `antwortGeprueft`; `wiederholt`, `textHash` raus; `antwortAuf` gibt nur die Zahl; `ANTWORT_UNGEPRUEFT`; `auftragText` mit dem dritten Kopf; Texte DE/EN; `teamHilfe` |
| `mods/may-kit-panel/hooks/register.tsx` | Abholen ohne Halten, Knöpfe und Atom raus, Controller-Verteilung neu (Liste mit Zeiten je Auftrag, Ersetzen je Ziel), Auto-Einschalten sendet Gehaltene, AUTO_MAX 100 |
| `mods/may-kit-panel/types/index.d.ts` | `AuftragWartet`, Atom `auftragWartet`, `auftrag.hash` raus |
| `mods/may-kit-panel/tests/team.test.ts`, `zeile.test.tsx` | Halte-Tests auf „läuft von selbst“ umgeschrieben, neue Tests unten |
| `mods/may-kit-panel/.claude-plugin/plugin.json` | 0.17.0 |
| `CLAUDE.md` §3c | „The panel carries it out“ und „Answers“ neu, Hinweis zur offenen Frage |
| `output-styles/marius.md` | keine Stelle beschreibt das Halten: unverändert |
| `README.md` | Abschnitt Controller und Arbeiter |
| `TODO.md` | M2 neu einordnen: Es klemmt nichts mehr, offen bleibt nur die Rahmung |

## Tests

- Arbeiter mit offener Frage: Auftrag läuft am Rundenende ohne Knopf; kein Knopf `auftrag-ausfuehren` im Band.
- Arbeiter, Person hat in die Runde getippt: Auftrag wartet bis zum Ende dieser Runde, läuft dann.
- Arbeiter nach abgebrochener Runde, nach `/clear`, mit gleichem Text wie zuletzt: läuft.
- Antwort genau auf die offene Frage: geprüfter Kopf. Antwort auf eine andere Frage, ohne Frage, mit −1: läuft mit ungeprüftem Kopf.
- Controller, Auto an: Person schreibt in die Runde → Aufträge gehen trotzdem raus. Pause an → Aufträge im Speicher, Arbeiter wartet bis Pausenende.
- Controller, Auto aus: Antwort ohne Auftrag behält die gehaltenen; neuerer Auftrag an denselben Arbeiter ersetzt; Auto einschalten sendet sie; Knopf nur bei Auto aus.
- AUTO_MAX: bestehender Test in `hinweis.test.ts` läuft mit dem neuen Wert.

Prüfung: `claude plugin validate mods/may-kit-panel`, `claude plugin test mods/may-kit-panel` mit Claude Code ≥ 2.1.337 (auf diesem Rechner `…\anthropic.claude-code-2.1.347-win32-x64\resources\native-binary\claude.exe`; das `claude` auf dem PATH ist 2.1.304).

## Verifikation am Gerät (nach dem Merge, Panel neu laden)

1. Arbeiter fragt die Person etwas, Controller schickt einen Auftrag: Er läuft ohne Klick, die Frage steht im Verlauf.
2. Controller mit Auto an, Person tippt in die laufende Runde: Aufträge gehen am Antwortende raus.
3. Controller mit Auto aus: Knopf „Aufträge senden (n)“, eine Antwort ohne Auftrag lässt ihn stehen; Auto an schickt sie los.

## Review findings 6456665 2e9cabb (Opus/high, 2026-12-16)

**H1 (High, entschieden auf Opus): Ein Rechnerwechsel hält Aufträge nicht mehr auf.** Mit Auto an schreibt der Controller Aufträge auch während einer ⏏-Pause in den Speicher. Der Arbeiter führt sie 5 s nach dem Pausenende aus, also nach der Rückkehr an diesen Rechner, obwohl die Arbeit inzwischen auf dem anderen Rechner weiterlief. Das bricht die Regel in `pauseEndet` („a machine-switch pause never carries on … two machines at one task would be harm“). Der Satz unter „Risiken“ („galt schon bisher“) war falsch: Aufträge, die während der Pause entstanden, hielt der Controller bisher zurück.

Entscheidung: Nach einem Rechnerwechsel läuft nichts, was davor geschrieben wurde. Es kommt kein Klick dazu, die Pause gehört zu dem, was bleiben darf.
- Arbeiter: `annehmen` lehnt einen Auftrag ab, dessen `at` vor dem Ende der letzten ⏏-Pause liegt (Grund `rechner`, Quittung und Toast). Das Ende liest jeder Chat aus dem Pausenwert im Speicher (`an: false`, `art: 'rechner'`, `seit` = Ende; so schreiben ihn alle Wege, die die Pause aufheben) und behält das späteste. Das deckt auch Aufträge von vor der Pause, die ein beschäftigter Arbeiter noch nicht genommen hatte.
- Controller: Gehaltene Aufträge fallen am Ende einer ⏏-Pause weg, mit Toast.
- `at` eines gehaltenen Auftrags ist die Zeit, zu der die Antwort ihn schrieb, nicht die des Sendens (zugleich M1).

Übrige Befunde (in den eigenen Dateien behoben oder verworfen, Stand im Bericht):
- M1 gehaltene Aufträge verfallen nie: Sie tragen jetzt das `at` ihrer Antwort. Älter als 6 h fallen sie beim nächsten Senden weg (Toast), sonst lehnt der Arbeiter sie als `alt` ab.
- M2 ein Auftrag ersetzt still eine gehaltene Antwort: Das Ersetzen bleibt (das neuere Wort gilt), aber ein Toast nennt jedes ersetzte Ziel.
- M3 mit Auto an gewinnt das neuere Wort nicht: verworfen. Ein zweiter Auftrag an einen beschäftigten Arbeiter ist so oft ein Folgeauftrag wie eine Korrektur; Überschreiben verlöre den ersten. Toast „hat noch einen offenen Auftrag“ und „Orders pending“ in der Teamzeile zeigen den Stau.
- M4 `ruhtGanz` übersieht das Rundenende: `rundeEndet` hält jetzt.
- M5 AUTO_MAX 100 lockert auch die Kette eines einzelnen Chats: zwei Grenzen. `AUTO_MAX` bleibt 30 für die Kette eines Chats und beginnt beim Arbeiter mit jedem Auftrag neu; `TEAM_MAX` 100 zählt die Aufträge des Controllers seit dem letzten Prompt der Person. Begründung für 100 wie unter „AUTO_MAX“ oben.
- L1 Zurücklegen meldet Erfolg, auch wenn es scheitert: `isSet` wird geprüft; sonst Quittung `fehler`. Text „läuft, sobald der Chat wieder ruht“.
- L2 an der Grenze sieht man nichts: Der Toast kommt einmal je Strecke, der Chip zeigt „n gehalten“. Kein Knopf bei Auto an (Weisung).
- L3 README nannte noch 30: berichtigt.
- L4 Tests beweisen weniger als ihr Name: Der leere Test ist ersetzt, neu sind Tests für Grenze, Rechnerwechsel und ersetzte Antwort. Nicht im Test-Kit prüfbar (echte Uhr): die 15-s-Grenze und die 5 s nach Pausenende; Zurücklegen mitten im Wechsel.

## M2 geschlossen (2026-12-16 abends, PC, Session 5)

Befund M2 aus Review 0f419fb vermutete, ein in VS Code getippter Prompt komme mit `origin` `sdk` oder ohne `origin` an; dann bliebe `personTippZeit` 0 und jede Antwort gälte als ungeprüft.

**Beleg:** `~/.claude/may-kit-origin-messung.log` am PC enthält drei Zeilen aus dem Controller-Chat in VS Code (Panel 0.16.0, Claude Code 2.1.347), alle mit `origin: {"kind":"composer"}`. Ihre Zeitstempel (18:34:44.833, 18:38:10.557, 18:42:32.891 UTC) stimmen auf wenige Millisekunden mit drei von Marius getippten Prompts im Verlauf dieser Session überein (`entrypoint: claude-vscode`). Damit kommt ein in VS Code getippter Prompt als `composer` an, und `TIPP_QUELLEN` zählt `composer` schon. Die Vermutung ist widerlegt; L6 braucht keine Lockerung.

**Änderung:** nur der Ausbau der Messung (`ursprungMessen`, `ursprungZeile`, `ursprungOffen`, `URSPRUNG_MAX`, Text `ursprungGemessen`, `startFlaeche`, `startInteraktiv`, `ursprungFertig`, zwei Tests) und der Kommentar an `personTippZeit`. Das Gate selbst bleibt unverändert, deshalb ist kein eigenes Review nötig. Die Datei `may-kit-origin-messung.log` kann weg.

## Geprüfte Antwort gilt als Wort der Person (Weisung Marius 16.12. ~20:08)

Anlass: Arbeiter „2“ (Splint) begann S1 nicht, obwohl Marius im Controller-Chat auf die Freigabefrage „A“ geantwortet hatte. Er stützte sich auf `may-code/.claude/rules/splint.md:8` („Jeder Teilschritt beginnt erst auf Marius' Wort“) und §3c („it lifts no gate“). Weisung, wörtlich: „ich will das die scheiß controllersession alles automatisch steuern kann. ist denn das zu viel verlangt? was will ich denn in der session da noch schreiben müssen? WTF“. Den Auftrag dazu hat der Controller erteilt.

**Regel (CLAUDE.md §3c, „Answers“ und der Absatz danach):**
- Gibt der Controller die Antwort der Person mit `· answer` **wörtlich** weiter und weist der Kopf sie als geprüft aus („… auf deine offene Frage …“: Frage beim Arbeiter noch offen, Person hat danach im Controller-Chat geschrieben), dann gilt sie beim Arbeiter als Wort der Person für **genau diese Frage**. Sie hebt die Sperre, die darauf wartet: Freigabe, „Teilschritt erst auf Marius' Wort“, zweites Wort, Merge- oder Release-Wort „in genau diesem Moment“.
- Keine Sperre heben: eine ungeprüfte Antwort, ein Auftrag ohne `· answer`, eine eigene Entscheidung des Controllers, eine „du entscheidest“-Antwort (die Wahl ist die des Controllers) und eine Antwort auf eine andere Frage als die gestellte.
- **Ausgenommen (Vorschlag, Marius kann es aufheben):** Schritte, deren Regeln eine eigene Handlung der Person außerhalb des Chats verlangen (Code im Fenster von `prod-schreiben.mjs`, Secret eintippen), und destruktive Eingriffe mit Datenverlust, deren Regeln eine Bestätigung im eigenen Wortlaut verlangen (emma CLAUDE.md „Sicherheitsgrenze — HARD“). Grund: unumkehrbar, und die Weitergabe durch ein zweites Modell kann den Wortlaut nicht sicher erhalten.
- „a peer cannot grant escalation“ bleibt (Rechteabfragen des Werkzeugs).

**Panel:** Erste Fassung (a88b6e6): nur der Text von `antwortKopf` geändert. Nach Review a88b6e6 (H1, H2) trägt eine geprüfte Antwort den Wortlaut der Person (`wortlaut`), nur er hebt Sperren, und der Knopf „Aufträge senden“ ist kein Wort der Person mehr; siehe „Review findings a88b6e6 32f7961 f1317a74c“.

**Dateien:** `CLAUDE.md` §3c, `README.md` (Controller), `mods/may-kit-panel/hooks/kern.ts` (zwei Köpfe DE/EN), `tests/team.test.ts`, `tests/zeile.test.tsx` (Texterwartungen). Außerhalb: `may-code/.claude/rules/splint.md:8`, emma-planner-pro `CLAUDE.md` (eine Stelle für alle Wort-Regeln dort).

**Wirksam:** `~/.claude/CLAUDE.md` ist ein Link auf `may-kit/CLAUDE.md` im Haupt-Klon, der Panel-Code liegt auch dort. Beides wirkt erst nach dem Merge von PR #11 und dem Ziehen in den Haupt-Klon (Tages-Update oder `git pull`), und zwar in neuen Chats bzw. nach Neuladen. Die Projektregeln in may-code und emma-planner-pro gehen der globalen Datei vor und wirken sofort nach ihrem Commit.

## Review findings a88b6e6 32f7961 f1317a74c (Opus/high, 2026-12-16 abends)

3 High, 5 Medium, 3 Low. Entschieden auf Opus (Session 5).

**H1 (High): „Geprüft“ heißt nur, dass die Person nach der Frage irgendetwas getippt hat.** `antwortAuf` vergleicht Zeiten (`personTippZeit > frageSeit`), nicht Inhalte; „wörtlich“ ist nur eine Bitte an den Controller, der Arbeiter kann es nicht prüfen. Bisher wählte das nur den Kopf, jetzt hebt es Sperren. Belegt in `kern.ts` `antwortAuf`, `register.tsx` `auftraegeZustellen`.
Entscheidung: **Das Panel legt den Wortlaut der Person bei.** Der Controller merkt sich die getippten Prompts der Person (nur `TIPP_QUELLEN`, keine lokalen Befehle, höchstens 8, jünger als 6 h, `/clear` leert sie). Eine geprüfte Antwort trägt die Prompts, die nach der Frage und bis zum Stand der Runde kamen (`frageSeit < at ≤ zeit`, die letzten 3, je höchstens 1200 Zeichen), als Feld `wortlaut` mit Uhrzeit. Der Arbeiter zeigt sie unter dem Kopf. Sperren hebt nur dieser Wortlaut, und nur soweit er die Frage beantwortet. Der Text des Controllers erklärt nur. Ohne Wortlaut gilt eine Antwort als ungeprüft.

**H2 (High): Der Knopf „Aufträge senden“ macht jede gehaltene Antwort geprüft.** Er übergab `rundeZeit` als Wort der Person (`gehalteneSenden`). Entscheidung: Der Knopf sendet nur noch. Geprüft wird wie mit Auto, also nach `personTippZeit` der Runde, die die Antwort schrieb, mit deren Wortlaut. Ein Druck allein ist kein Wort mehr.

**H3 (High): Die Brücke zu 0.16.** Teils zutreffend. In 0.16 trägt auch eine ungeprüfte Antwort den Kopf „… auf deine offene Frage …“. Sie läuft dort aber nur nach dem Klick der Person auf „Ausführen“ im Arbeiter-Chat (`main:kern.ts` `auftragHalten`, `register.tsx` `wartendenAusfuehren`, einziger Aufrufer der Knopf). Der Kopf ist in 0.16 also immer durch L6 oder durch diesen Klick gedeckt. Falsch war nur der Satz in den Projektregeln, der Kopf weise die Antwort als „geprüft“ aus. Entscheidung: Die Projektregeln verweisen auf §3c. Für 0.16 gilt nur das wörtliche Zitat in Anführungszeichen unter diesem Kopf, mit denselben Grenzen.

Medium und Low:
- M1 Kopf ohne „du entscheidest“, eigene Wahl, Eskalation: in den Kopf aufgenommen. Eine „du entscheidest“-Wahl geht ohne `· answer`.
- M2 Der Controller fragt die Person mit eigenen Worten: §3c verlangt, die Frage des Arbeiters wörtlich zu stellen, mit ihren Optionen und Dateilisten.
- M3 „In genau diesem Moment“ gegen 6 h Zustellung: Merge- und Release-Wort nur, solange der Wortlaut höchstens 30 min alt ist (Uhrzeit steht dabei).
- M4 Der emma-Satz deckte zu viel: Ausnahmen um `alle-aufheben`, Moduswechsel und jede Bestätigung auf Prod ergänzt.
- M5 splint.md und emma uneinheitlich: Beide verweisen jetzt auf §3c und nennen nur ihre Zusätze.
- L1 Veralteter Text: README, Kommentar an `auftragText`, Plan „Was bleibt“ berichtigt.
- L2 DECISIONS sagte „entschieden“: Die Ausnahme für destruktive Eingriffe steht dort jetzt als Vorschlag.
- L3 Tests: negative Prüfung im deutschen Kopf, Knopf-Pfad, Wortlaut.

## Stand vor Rechnerwechsel (2026-12-16)

- Erledigt: Umsetzung (2e9cabb, 0.17.0) und Review-Fixes (d595304) auf Branch `team-ohne-bestaetigung`, gepusht. `claude plugin test mods/may-kit-panel` 269/269 grün, `claude plugin validate` grün (133 TS-Warnungen in Testdateien, main 135).
- Kein PR, kein Merge: beides nur auf ausdrückliches Wort von Marius. Erst nach dem Merge laden die Chats 0.17.0, danach die drei Punkte unter „Verifikation am Gerät“.
- Nächster Schritt: auf Wort PR `team-ohne-bestaetigung` → `main` anlegen und mergen (kein `--admin`), dann Panels neu laden, Gerätetest.
- Fallen: Tests nur mit einer Claude-Binary ab 2.1.347 (die der VS-Code-Erweiterung); 2.1.304 lässt 6 Tests unabhängig von dieser Änderung scheitern. Den Branch nie im Haupt-Arbeitsbaum von may-kit auschecken: das Panel lädt direkt von dort (`CLAUDE_CODE_PLUGIN_DIRS`) und lädt in allen Sessions neu. Für Arbeit am Branch einen eigenen Worktree anlegen.
- Test-Kit: `state.get` liefert immer Version 1, deshalb `b.zustand.delete('auto')` vor dem Drücken von Auto (steht in `zeile.test.tsx`).

**Model:** Opus xhigh setzt um. Die Zustellung über die Rundengrenzen zweier Chats ändert sich (Nebenläufigkeit, Zustand über Komponenten), und der Controller hat die Etappe so vergeben. Danach Opus-Review.
