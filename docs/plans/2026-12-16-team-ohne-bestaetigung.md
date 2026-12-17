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

## Bedingtes Wort und Entscheidung ohne Frage (Weisung Marius 16.12. abends, nur geplant)

Marius antwortete auf die Frage des Controllers, ob beides geändert werden soll (Merge- oder Release-Wort mit Bedingung ohne 30-Minuten-Grenze; seine Entscheidungen im Controller gelten auch ohne vorherige Frage des Arbeiters; Ausnahmen bleiben), wörtlich: „ja, beides, aber nur planen. nicht umsetzen. das müssen wir morgen machen.“ Umsetzung am 17.12. am Laptop, **vor** dem Merge von PR #11.

### 1. Wort mit Bedingung

- **Regel:** Ein Wort mit Bedingung („merge, sobald 1, 3 und 4 ruhen“) gilt ohne Zeitgrenze, solange die Bedingung nicht eingetreten ist. Ab dem Eintritt gilt die 30-Minuten-Grenze für Merge- und Release-Worte (Review a88b6e6, M3), gezählt ab dem Eintritt.
- **Eintritt:** Der Arbeiter stellt ihn selbst fest, oder der Controller meldet ihn mit einem gewöhnlichen Auftrag („1, 3 und 4 ruhen jetzt“). Dieser Auftrag braucht keinen Wortlaut der Person, denn die Sperre hob das frühere Wort. Die 30 min zählen ab dem `at` dieses Auftrags bzw. ab der eigenen Feststellung.
- **Zustellung:** Der Controller schickt das bedingte Wort sofort, als Auftrag mit `· answer`, der die Bedingung nennt, und nicht erst beim Eintritt. So liegt es noch im Fenster des Panels (Punkt 2).
- **Festhalten:** Der Arbeiter schreibt das Wort mit Wortlaut, Uhrzeit und Bedingung in seine Plandatei (Abschnitt „Offene Worte der Person“), damit es `/compact`, `/clear` und einen Rechnerwechsel übersteht. Ein bedingtes Wort aus Plan- oder Übergabedatei gilt weiter, wenn es dort wörtlich mit Uhrzeit steht.
- **Erlischt:** wenn die Person es zurücknimmt, wenn die Bedingung nicht mehr eintreten kann, oder 30 min nach dem Eintritt ohne Ausführung. Dann neu fragen.
- **Panel:** keine eigene Logik. Nur der Kopf nennt die Regel.

### 2. Entscheidung ohne offene Frage

- **Regel:** Was die Person im Controller-Chat für einen Arbeiter entscheidet, ist ihr Wort, auch wenn der Arbeiter nichts gefragt hat. Der Controller gibt es mit `· answer` weiter. Es kommt kein neues Kennzeichen; der Kopf heißt künftig „Wort der Person vom Controller“.
- **Prüfung beim Controller:** Unter jeden `· answer`-Auftrag setzt das Panel die getippten Prompts der Person, die der schreibende Zug kannte. Das sind die neuesten `WORTLAUT_MAX` (3) aus `personWorte` mit `at ≤ personTippZeit` der Runde, also aus dem Zug oder davor, höchstens 6 h alt (`personWortDazu`). Eine offene Frage des Arbeiters ist dafür keine Bedingung mehr.
  - `wortlautFuer(worte, bis)` verliert `frageSeit`: die neuesten 3 mit `at ≤ bis`, gekürzt wie bisher.
  - `antwortFelder` setzt `wortlaut`, sobald welcher da ist. `antwort` bleibt `frageSeit` bei offener Frage, sonst `ANTWORT_UNGEPRUEFT` (−1). Der Wert sagt nur noch, ob beim Controller eine Frage offen war; über die Sperre entscheidet er nicht.
  - Ohne Wortlaut (Person hat seit 6 h nicht getippt, Neuladen, `/clear`): ungeprüft wie heute.
- **Arbeiter:** `antwortGeprueft` wird zu „hat Wortlaut“ (`wortlaut` nicht leer); Frage und `frageSeit` sind keine Bedingung mehr. `auftragText` markiert jede Zeile: „nach deiner Frage“, wenn beim Arbeiter eine Frage offen ist und `w.at > frageSeit`; „vor deiner Frage“, wenn eine offen ist und das Wort älter ist; ohne offene Frage ohne Marke.
- **Knopf „Aufträge senden“:** bleibt kein Wort. Der Wortlaut ist der des schreibenden Zugs (`g.personWorte`, `g.personTippZeit`), wie mit Auto.
- **Risiko:** Unter den drei Prompts steht oft Fremdes („wie ist der Stand?“). Gegenmittel: Nur der Wortlaut zählt, und nur soweit er genau diesen Auftrag deckt; der Text des Controllers erklärt nur. Das sagt der Kopf. Eine ältere Entscheidung, die aus dem Fenster gefallen ist (mehr als 3 Prompts oder älter als 6 h), hebt keine Sperre. Dann wird neu gefragt; ein bedingtes Wort liegt nach Punkt 1 dann schon beim Arbeiter.
- **Risiko aus cc1d879, H1** (Antwort auf eine Frage, die der Arbeiter in seinem Chat schon geklärt hat): Der Arbeiter sieht Wortlaut und Uhrzeit und entscheidet selbst.

### 3. Ausnahmen bleiben

Keine Sperre heben weiterhin: destruktive Eingriffe mit Datenverlust, jede Bestätigung für Prod-Daten (auch die schriftliche vor dem Fenster von `prod-schreiben.mjs` und der Code darin), Secret-Werte, `sperren.mjs alle-aufheben`, der Moduswechsel, eine Eskalation, die eigene Wahl des Controllers und „du entscheidest“.

### Texte

- **may-kit `CLAUDE.md` §3c:** „Answers“ wird zu „Answers and decisions“, „A checked answer is the person's word“ zu „The person's words are their word“. Kernsätze: „When the person decides something for a worker here, with or without a question of the worker, pass it on with `· answer`.“ und „A word with a condition holds without a time limit until the condition is met; from then on the 30 min for a merge or release word count. The controller passes such a word on at once; the onset may come as an ordinary order. The worker records the word with its wording, time and condition in its plan file.“ Die Ausnahmen bleiben wörtlich.
- **Kopf `antwortKopf` DE/EN:** „Wort der Person vom Controller …“ bzw. „The person's word from the controller …“. Er sagt: Wortlaut übernommen vom Panel, ob eine Frage offen war, Marken vor/nach, Bedingung ohne Zeitgrenze bis zum Eintritt und 30 min ab Eintritt, die Ausnahmen. `antwortKopfUngeprueft` bleibt.
- **may-code `.claude/rules/splint.md:8`, emma `CLAUDE.md` „Autonome Arbeitsregeln“:** „Antwort“ wird zu „Wort (Antwort oder Entscheidung)“, die 30-Minuten-Regel um die Bedingung ergänzt. Sonst verweisen beide auf §3c wie bisher. Dazu der emma-Eintrag in `DECISIONS.md` und `README.md` (Controller).

### Tests

- `team.test.ts`: `wortlautFuer` ohne Frage (die neuesten 3 bis `bis`); `antwortFelder` ohne offene Frage trägt Wortlaut mit `antwort: −1`; `antwortGeprueft` hängt nur am Wortlaut; `auftragText` markiert vor/nach der Frage und ohne Frage gar nicht; ohne Wortlaut ungeprüfter Kopf; der Kopf nennt die Bedingung und die 30 min ab Eintritt.
- `zeile.test.tsx`: „controller: an answer to a worker without an open question goes out unchecked (H1)“ trägt jetzt den Wortlaut „Tell 1: yes.“; „worker without an open question …“ zeigt den Kopf „The person's word …“ mit Wortlaut ohne Marke; der M1-Test trägt „Status?“ mit der Marke „vor deiner Frage“ und „And one more thing“ mit „nach deiner Frage“; der Knopf-Test bleibt.
- Prüfung: `claude plugin test` und `claude plugin validate` mit der Claude-Binary ab 2.1.347 (am Laptop die der VS-Code-Erweiterung).

### Verifikation am Gerät (zusätzlich zu oben)

4. Entscheidung ohne Frage: Marius schreibt im Controller „5: merge PR #… sobald …“. Der Arbeiter bekommt den Kopf „Wort der Person …“ mit diesem Wortlaut und hält das Wort in seiner Plandatei fest.

### Reihenfolge und Modell

1. Panel (`kern.ts`, `register.tsx` nur falls nötig, `types/index.d.ts`) und Tests.
2. Regeltexte: may-kit §3c und README, may-code `splint.md:8`, emma `CLAUDE.md` und `DECISIONS.md`.
3. Opus-Review zusammen mit `f5d9025`, `a929377` und `1fa4d6e26`, die noch ungeprüft sind.
4. Danach erst Merge von PR #11, nach dem Signal des Controllers.

Modell: Opus high setzt um, denn es ist neue Sicherheitslogik (globale CLAUDE.md §3).

## Stand 17.12. (Laptop, Arbeiter „2“, Branch `dev`)

- **Umgesetzt** auf Opus high (Abschnitt „Bedingtes Wort und Entscheidung ohne Frage“, Schritte 1 und 2): `kern.ts` (`wortlautFuer(worte, bis)`, `antwortFelder`, `antwortGeprueft(b)` nur am Wortlaut, `auftragText(b, sprache, frage)` mit Marken, Köpfe DE/EN, Hilfetext), `register.tsx` (reicht die Frage-Lage statt `geprueft`), `types/index.d.ts`, Tests in `team.test.ts` und `zeile.test.tsx`, Version 0.18.0. Regeltexte: may-kit `CLAUDE.md` §3c und `README.md`, may-code `.claude/rules/splint.md:8`, emma `CLAUDE.md` „Autonome Arbeitsregeln“ und `DECISIONS.md` (neuer Eintrag 17.12.). PR #11 ist durch `dev` ersetzt; der Release läuft als PR `dev` → `main`.
- **Kleine Abweichungen vom Plan:** `wortlautFuer` nimmt zusätzlich nur Prompts bis 6 h vor `bis` (bisher nur über `personWortDazu` beim Speichern begrenzt). `antwortKopfUngeprueft` bleibt als eigener Kopf, sein Text sagt jetzt, dass der Wortlaut fehlt (der alte Satz „nach deiner Frage“ passte ohne Frage nicht mehr). Die Marken im M1-Fall prüft `team.test.ts` an `auftragText`; `zeile.test.tsx` prüft dort, dass beide Prompts mit ihren Zeiten vor und nach der Frage mitgehen.
- **Commits:** may-kit `6d9e68d` (Panel), `fced665` (Texte); may-code `3c6b431`; emma `838e1f11d`. Opus-Review dazu siehe „Review findings 6d9e68d …“, Befunde behoben im Folge-Commit.
- **Prüfung:** `claude plugin test` 273/273, nach den Review-Fixes 279/279; `claude plugin validate` grün (Claude Code 2.1.348).
- **Offen:** M4 (Frage an Marius), `f5d9025`, `a929377`, `1fa4d6e26` noch ungeprüft (nicht im Review-Auftrag 17.12.), Release `dev` → `main` nur auf Marius' Wort und wenn „1“, „3“, „4“ ruhen, dann Geräteprüfung Punkte 1–4.

## Review findings 6d9e68d fced665 3c6b431 838e1f11d (Opus/high, 2026-12-17)

1 High, 4 Medium, 6 Low. Entschieden auf Opus (Arbeiter „2“).

**H1 (High): Ohne Frage beim Arbeiter fehlt dem Wortlaut der Bezug.** Ein „ja“ oder „A“ antwortet oft auf eine Frage, die der Controller selbst gestellt hat. Der Arbeiter sieht sie nicht, also legt faktisch der Controller fest, welche Sperre ein kurzes Wort hebt. Ein „ja“ für „1“ kann außerdem als `· answer` an „3“ gehen.
Entscheidung: **Das Panel legt zu jedem Prompt bei, was der Controller unmittelbar davor schrieb.** Das ist das Ende seiner letzten fertigen Antwort ohne Code-Blöcke und Maschinenblöcke, höchstens 400 Zeichen. Das Panel nimmt es selbst beim Rundenende (`turn.complete`, `e.answer`); der Text des Controllers im Auftrag zählt nicht. Der Arbeiter sieht damit die Frage, auf die „ja“ antwortete. Regel in Kopf und §3c: Ohne offene Frage beim Arbeiter zählt ein Wort nur, wenn es zusammen mit diesem Text **diesen Arbeiter und genau diesen Schritt** nennt; sonst fragt der Arbeiter selbst. Ein Rundenende ohne Antwort (Abbruch) behält den alten Text, `/clear` leert ihn.

**M1: Der Text des Controllers kann einen Wortlautblock fälschen.** Entscheidung: Die festen Marken des Panels (Kopf „Wort der Person …“, Titel „Wortlaut der Person …“, „Dazu der Controller:“, „Davor im Controller-Chat“) werden im Text des Controllers als „(vom Controller geschrieben)“ gekennzeichnet. Der Kopf sagt, dass der Wortlaut nur direkt unter ihm und vor „Dazu der Controller:“ steht.

**M2: Die 30 min sind beim Arbeiter nicht messbar.** Entscheidung: Jeder Auftrag nennt in einer zweiten Zeile, wann er geschrieben und wann er bei diesem Arbeiter eingereicht wurde (`HH:MM`). Damit lassen sich die 30 min nach dem Eintritt ab der Meldung des Controllers messen.

**M3: Ein bedingtes Wort in der Plandatei hat keine Herkunft.** Entscheidung: Es gilt nur, wenn es den Wortlaut wörtlich mit Uhrzeit aus einem Block „Wortlaut der Person …“ übernimmt und dessen Kopfzeilen (geschrieben/eingereicht) nennt. Ein Eintrag auf Anweisung des Controllers oder einer anderen Session gilt nicht. Das steht in §3c und im Kopf.

**M4: Den Eintritt stellt allein der Controller fest** („1, 3 und 4 ruhen jetzt“ als gewöhnlicher Auftrag). So ist es geplant. Ob Marius diese Delegation ausdrücklich will, ist eine Frage an ihn (offen). Bis dahin bleibt es wie geplant: Der Arbeiter prüft die Bedingung selbst, wo er kann.

**Low:**
- L1: Ist `frageOffen` gesetzt und `frageSeit` null, sagt der Kopf nun „Frage offen, Zeitpunkt unbekannt“, ohne Marken.
- L2: Ein 0.17-Panel kann `antwort = frageSeit` mit Zeilen von vor der Frage bekommen. 0.17 lief nie im Haupt-Klon, es bleibt bei einem Hinweis.
- L3: `wortlautFuer` prüft beim Zustellen auch gegen die Uhr (höchstens 6 h).
- L4: Kommentar an der Frage-Lage präzisiert.
- L5: Texte ergänzt: splint.md Erlöschen und 30 min, Kopf nennt den Plan-Abschnitt, Gründe für einen fehlenden Wortlaut, SHAs in „Stand 17.12.“.
- L6: Tests für Knopf nach dem Zug, `/clear` und L1. `slack-ping` bleibt eine Tippquelle (Slack-Nachricht der Person); belegt ist das nicht, Marius kann es streichen lassen.

## Review findings e6c8479 f63e835 db03ed2b1 (Opus/high, 2026-12-17, zweites Review)

1 High, 4 Medium, 6 Low. Entschieden auf Opus (Arbeiter „2“). Geprüft am Stand `bcd995e` (dieser Commit stammt aus einer anderen Session).

**H1 (High): `vorher` kann die falsche Frage zeigen, ein bloßes „ja“ hebt dann eine Sperre.** `zuletztGeantwortet` nahm jede fertige Runde, auch eine, die die Meldung eines Arbeiters oder eine Benachrichtigung startete. Liest die Person A1 und tippt „ja“, nachdem A2 (Meldung von „3“: „wartet auf dein Wort zum Merge“) fertig wurde, stand A2 als Kontext da.
Entscheidung: **schließt im Zweifel.** Das Panel zählt die Runden seit dem letzten Tippen der Person (`seitTipp`, `vorherAus`). Nur wenn genau eine Runde endete und sie mit einer Antwort endete, geht deren Ende als „Davor“ mit. Bei zwei Runden (Meldung, Benachrichtigung, Auftrag des Panels zum Weitermachen) oder einem Abbruch geht keins mit; dann muss der Wortlaut Arbeiter und Schritt selbst nennen (Kopf und §3c sagen das). Nicht gewählt: Zeitpunkt anzeigen (der Arbeiter kann daraus nicht ableiten, was die Person las), alle Antworten anhängen (Länge, Mehrdeutigkeit).

**M1: `vorher` stand roh im Block.** Entscheidung: `vorherZeile` kennzeichnet die Marken wie im Auftragstext und ersetzt Anführungszeichen und eckige Klammern durch `'`. Der Kontext bleibt eine Zeile und kann sein Zitat nicht schließen.

**M2: Eine Verdichtungsrunde überschreibt den Kontext (am Host nicht belegt).** Entscheidung: Während die Verdichtung des Panels läuft (`verdichten`), zählt eine endende Runde nicht. Ein getipptes `/compact` oder eine Runde, die erst nach dem Aufruf endet, zählt; dann geht kein Kontext mit (schließt im Zweifel). Gerätetest: nach Auto-Komprimieren mit offener Frage prüfen, ob „ja“ den Kontext trägt.

**M3: Die Kennzeichnung per Liste ist umgehbar.** Entscheidung: Unsichtbare Zeichen fallen weg, NBSP und andere Leerzeichen werden zu normalen; Marken passen auch über Zeilenumbrüche und mit `’`. Neu in der Liste: Zeitzeile, „Antwort/Auftrag vom Controller“, die neue Zeile „Kein Wort der Person …“. Strukturell: Jede Zeile des Controller-Textes, die mit `>` (oder `＞ › » ❯`) beginnt, ist gekennzeichnet; der gewöhnliche Auftrag sagt in der dritten Zeile, dass er kein Wort der Person enthält. Homoglyphen bleiben unerkannt, sind aber nach der Struktur wirkungslos: Wortlaut steht nur in `>`-Zeilen vor „Dazu der Controller:“.

**M4: Die 6 h galten nur beim Controller.** Entscheidung: `auftragText` lässt Worte weg, die beim Einreichen älter als 6 h sind; bleibt keins, kommt der Kopf „Antwort vom Controller … konnte keinen Wortlaut beilegen“.

**Low:**
- L1: `controllerVorher` folgt CommonMark-Zäunen (```` um ```, nur gleiche Art und Länge schließt), ```` ```x``` ```` auf einer Zeile ist kein Zaun, ein offen gebliebener Zaun gibt keinen Kontext.
- L2: Ein abgebrochener Zug zählt als Runde mit unbekanntem Text: kein Kontext (mit H1 behoben).
- L3: Die Regel „nennt dich und genau diesen Schritt“ gilt nun für jede Zeile, die nicht nach der offenen Frage des Arbeiters kam, auch bei unbekanntem Zeitpunkt.
- L4: verworfen: besteht seit M-d. „Geschrieben“ ist das Ende der Runde, die den Block schrieb; in den Zug getippte Worte bis dahin gehören dazu, die Uhrzeit je Zeile zeigt es.
- L5: splint.md nennt die 30 min ab Eintritt; emma-CLAUDE.md nennt die Herkunftsregel (wörtlich aus dem Panel-Block, nicht auf Anweisung).
- L6: Tests ergänzt (Meldungsrunde zwischen Antwort und Prompt, Abbruch, `befehlAus` mit falschem `vorher`, Zitatausbruch, NBSP/Nullbreite/Umbruch/`’`, verschachtelte und offene Zäune, 6 h beim Einreichen). Dass Aufträge, die Marken zitieren (Arbeit am Panel selbst), gekennzeichnet ankommen, ist gewollt und harmlos.

## Review findings abd57cf 7f96e77 18d40f006 (Opus/high, 2026-12-17, drittes Review)

1 High, 3 Medium, 4 Low. Entschieden auf Opus (Arbeiter „2“), alle behoben wie vorgeschlagen:
- H1: In eine laufende Runde getippt (`laufend !== null`): kein `vorher`; `seitTipp = []` bleibt, das Ende dieser Runde gilt für den nächsten Prompt. Test.
- M1: `verdichtung` nur um `$.command.run('compact')` (Headless-Pfad), nicht über den Wiederholungsschlaf. Ohne Test (die Verdrahtung des Kompaktierens im Prüfstand deckt den Rundenablauf nicht ab).
- M2: `/rewind` und `/resume` setzen `seitTipp = [null]`. Test für `/rewind`. Doppel-Esc am Host ungeprüft (Gerätetest).
- M3: Der Text bleibt unverändert, nur Kennzeichen kommen hinein. Gekennzeichnet werden nur Zeilen in Form des Panel-Zitats (`> [Ziffer`, `> (Davor|Before`); Marken dürfen unsichtbare Zeichen und beliebige Lücken enthalten (Muster statt Normalisieren). Test: Code, `»Zitat«`, NBSP, Emoji kommen unverändert an.
- L1: Zeilenstart nach jedem Zeilenumbruch (`\r`, `\v`, `\f`, U+0085, U+2028/2029); weitere unsichtbare Zeichen (U+034F, U+061C, U+115F/1160, U+17B4/B5, U+2800, U+3164, U+FE0x, U+FFA0, Tag-Zeichen). Test.
- L2: Kopf „ungeprüft“ nennt auch „der Auftrag lag hier, bis ihre Worte älter als 6 h waren“.
- L3: „ohne Davor selbst nennen“ in allen drei Zweigen; DECISIONS.md „oder für eine Zeile vor seiner Frage“; §3c/README: genau eine Runde, die mit einer ganz lesbaren Antwort endete.
- L4: Tests wie oben.

Befundliste des Reviews:

- **H1:** Ein Prompt, den die Person in eine laufende Runde tippt, bekommt das alte „Davor“ (`register.tsx` prompt.submit nimmt `vorherAus(seitTipp)` vor dem Ende der Runde). Startete eine Meldung die Runde, zeigt das Davor eine andere Frage. Vorschlag: bei `laufend !== null` kein `vorher`, `seitTipp = []` bleibt; Test dazu.
- **M1:** `verdichtung` ist ein Zeitfenster, auch über den 1,5-s-Wiederholungsschlaf in `verdichtenLauf`; eine Meldungsrunde, die dort endet, wird übersprungen (falscher Kontext). Vorschlag: Flag nur um den `$.command.run('compact')`-Pfad oder nur die `/compact`-Runde überspringen; Test.
- **M2:** `/rewind` und `/resume` lassen `seitTipp` stehen. Vorschlag: dort `seitTipp = [null]`; Doppel-Esc am Host prüfen.
- **M3:** `entschaerft` kennzeichnet jede Zeile mit `>`, `›`, `»` auch in Code-Zäunen und entfernt ZWJ/NBSP im ganzen Auftrag: Code-Aufträge (JSX, PowerShell) kommen verfälscht an. Vorschlag: nur Zeilen in Form des Panel-Zitats kennzeichnen (`^\s*[>…]\s*(\[\d\d:\d\d|\((Davor|Before))`), Zäune auslassen, Zeichen nur für den Markenvergleich normalisieren.
- **L1:** Zeilenstart-Prüfung trennt nur an `\n` (`\r`, `\v`, `\f`, U+0085); U+2800, U+3164, U+115F/1160, U+034F, U+061C, U+FE0x, Tag-Zeichen fehlen in `UNSICHTBAR`.
- **L2:** Kopf „ungeprüft“ nennt nach dem 6-h-Wegfall beim Einreichen den falschen Grund (Auftrag lag beim Arbeiter).
- **L3:** Texte: „ohne Davor selbst nennen“ nur im Zweig `keine`; DECISIONS.md ohne „oder eine Zeile vor der Frage“; §3c „exactly one turn … ended with an answer“ mehrdeutig.
- **L4:** Tests fehlen für Tippen in eine laufende Runde, Verdichtungsausschluss, `/rewind`, Über-Kennzeichnung von Code.

## Review findings f4e135b ecf721ff2 (Opus/high, 2026-12-17, viertes Review)

1 High, 4 Medium, 5 Low. Entschieden auf Opus (Arbeiter „2“). **Abweichung vom Plan:** Die Kennzeichnung per Liste (Reviews 6d9e68d M1, e6c8479 M3, abd57cf M3/L1) ist ersetzt.

- **H1 (High): `MARKEN` backtrackt katastrophal** (`[unsichtbar]*` nach jedem Zeichen plus `LUECKE+`, gemessen n=15 → 76 s). **M1: Die Liste bleibt umgehbar** (`>>`, Vollbreite, Kyrillisch, Folgezeilen, U+2011 …). Entscheidung: **Kennung statt Liste.** Das Panel des Arbeiters zieht beim Einreichen eine Kennung (`wortKennung`, 48 Bit aus `crypto`); der Wortlaut steht nur zwischen `⟦W-…⟧ Wortlaut …` und `⟦W-…⟧ Ende …`, der Kopf nennt sie. Der Controller schrieb seinen Text, bevor es die Kennung gab, und kann sie nicht kennen. Sein Text kommt unverändert an; `entschaerft`, `MARKEN`, `ZITAT` und `vomController` sind entfernt. Das „Davor“ bleibt eine Zeile ohne Anführungszeichen und Klammern (`vorherZeile`).
- **M2: Ein Host, der einen in der Runde getippten Prompt erst nach `turn.complete` übergibt,** umgeht den H1-Fix aus abd57cf. Entscheidung: Innerhalb von `VORHER_RUHE_MS` (1,5 s) nach dem Rundenende kein Kontext (`vorherFuerPrompt`). Gerätetest: Prompt in eine laufende Runde tippen.
- **M3: Rewind per Doppel-Esc feuert keinen Prompt.** Entscheidung: Das Panel merkt sich die Länge des Gesprächs nach jedem Rundenende und nach der eigenen Verdichtung; ist es beim Prompt kürzer oder die Länge unbekannt, kein Kontext. `/rewind` und `/resume` setzen weiter `[null]`.
- **M4: Kein Test für `verdichtung`.** Verworfen: schließt in beiden Reihenfolgen (Review bestätigt), der Prüfstand bildet die Verdichtungsrunde nicht ab.
- **L1** (NEL am Anfang) und **L5** (zwei Listen-Schichten): mit der Kennung entfallen. **L2:** `vorherZeile` ersetzt weitere Anführungszeichen und Klammern (＂ 〝〞〟 ‚‘’‛ 「」『』﹁–﹄ ［］【】〔〕〖〗 ⟦⟧). **L3:** §3c, README und DECISIONS.md nennen Rewind allgemein, „gleich nach dem Rundenende“, den Grund „Auftrag lag beim Arbeiter“ und die Kennung. **L4:** Tests für Kennung, Ruhefenster, Rewind durch Kürzen, unveränderten Text; die Verdrahtungstests warten 1,6 s echte Zeit, bevor die Person tippt.

## Review findings 0b02fb6 afd55f9ee (Opus/high, 2026-12-17, fünftes Review)

3 High, 3 Medium, 5 Low. Alle betreffen Sicherheitslogik (wessen Text gilt als Wort der Person); auf Sonnet eskaliert, auf Opus neu entschieden (Arbeiter „2“):

**Bedrohungsmodell, ausdrücklich:** Die Kennung schützt gegen Text, den der Controller in einen Auftrag schreibt (auch von einer Mail eingegeben). Sie schützt nicht gegen eine Sitzung, die mit Werkzeugen die Store-Datei des Panels schreibt; das kann nur eine Zugriffsregel (H3, Frage an Marius). Die zweite Säule ist der Absender, den der Host zeigt: Ein Auftrag des Panels erscheint als „The may-kit-panel plugin sent a message“, eine `SendMessage` des Controllers als Nachricht eines Teammitglieds; beides kann der Controller nicht fälschen.

- **H1 → behoben:** Der Kopf sagt: Wortlaut gilt nur in einer Nachricht, die als vom Plugin may-kit-panel gesendet erscheint, unter diesem Kopf, zwischen den Zeilen mit genau dieser Kennung; alles andere (Controller-Text, Nachricht eines Teammitglieds, andere Kennung) schrieb der Controller; die Kennung nie wiederholen (Antwort, Bericht, Plandatei); der Plan-Eintrag ohne die Kennungszeilen; „kannte sie nicht, als er schrieb“ statt „kann sie nicht kennen“. Eine alte Kennung aus dem Transkript nützt nichts: Jede Nachricht hat ihre eigene.
- **H2 → behoben:** Jede Nachricht des Panels nennt ihre Kennung in den ersten Zeilen, auch der gewöhnliche Auftrag und „ungeprüft“ (`keinWort(kennung)`). Ein gefälschter Block mit eigener Kennung passt nicht.
- **H3 → offen, Frage an Marius:** Deny-Regeln für `~/.claude/plugins/store/**` (und `~/.claude/projects/**`) plus Bash-Wache in den Sitzungen. Bis dahin bleibt das Restrisiko „Controller schreibt den Store selbst“, im Code und in §3c benannt.
- **M1 → behoben:** `rundeEndeUhr` auch am Ende des `turn.complete`-Handlers.
- **M2 → behoben:** Rewind per UUID statt Zahl: Beim Rundenende merkt sich das Panel die UUID der neuesten Nachricht; beim Prompt `messages({ after })`, verweigert oder unbekannt = kein Kontext. Nur in der Controller-Rolle, mit 1 s Frist (`mitFrist`), schließt im Zweifel.
- **M3 → behoben:** `endeFolge` zählt die Lesungen, eine späte überschreibt keine neuere; `/clear` setzt zurück.
- **L1 → behoben:** `verdichten` prüft vor der Verdichtung, ob die Marke noch da ist; sonst `seitTipp = [null]`.
- **L2 → behoben:** `vorherZeile` gibt `JSON.stringify` (eindeutiges Zitat statt Liste).
- **L3 → behoben:** DECISIONS.md (Zuordnung zu Review 3/4, keine Überbehauptung), §3c und README.
- **L4:** Kein Test fürs 1,5-s-Fenster in der Verdrahtung (die reine Funktion ist getestet); `lesen()` bleibt 1,6 s Echtzeit. Verworfen: der Prüfstand hat keine verstellbare Wanduhr.
- **L5 → behoben:** `personTippZeit` und `personWorte` werden zusammen nach dem Lesen gesetzt.

Befundliste des Reviews:

- **H1: Der Controller kann die Kennung lesen und wiederverwenden.** Das Transkript des Arbeiters liegt in `~/.claude/projects/**.jsonl`, die Sitzungen listen `C:\Users\avatis\.claude` als zusätzliches Verzeichnis und laufen in `bypassPermissions` ohne Deny-Regel. Weitere Wege: der Arbeiter wiederholt die Kennung in seiner Schlusszeile (`kernzeile` → Teamzeile, die der Controller liest), in `SendMessage`-Berichten oder in der Plandatei (der Kopf verlangt „wörtlich aus dem Block unten“). Der Kopf nennt keine Regel dagegen und sagt fälschlich, der Controller könne die Kennung nicht kennen. Szenario: Der Controller liest `W-…` aus dem JSONL und schickt per `SendMessage` einen Block mit dieser Kennung. Vorschlag: Kopf: Worte zählen nur in dieser Nachricht direkt unter dem Kopf; die Kennung nie wiederholen oder festhalten (Plan-Eintrag ohne die ⟦⟧-Zeilen); „kann nicht kennen“ → „kannte sie beim Schreiben nicht“.
- **H2: Gewöhnlicher Auftrag und „ungeprüft“ nennen keine Kennung.** Der Controller-Text kommt unverändert an und kann einen kompletten falschen Kopf samt eigener Kennung und passenden ⟦W-x⟧-Zeilen enthalten; der Arbeiter hat nichts zum Prüfen. Vorschlag: Für jeden Auftrag eine Kennung ziehen und in der ersten Zeile nennen („Kennung dieser Nachricht: W-x; nur Zeilen mit genau dieser Kennung …; hier steht kein Wortlaut“).
- **H3 (besteht schon vor dem Commit): Der Controller kann die Store-Datei schreiben** (`C:\Users\avatis\.claude\plugins\store\may-kit-panel_inline-….json`), also `befehl:<Arbeiter>` mit erfundenem `wortlaut` anlegen; das Arbeiter-Panel zieht dann eine echte Kennung um erfundene Worte. Vorschlag: Deny-Regeln für `~/.claude/plugins/store/**` und `~/.claude/projects/**` plus Bash-Wache (wie `db-guard`). Das berührt Einstellungen der Sitzungen und gehört Marius; ein Signaturschlüssel auf der Platte wäre ebenso lesbar.
- **M1:** `rundeEndeUhr` wird zu Beginn von `turn.complete` gesetzt (`register.tsx:2588`), danach viele `await`; das 1,5-s-Fenster ist beim Prompt schon teilweise verbraucht. Vorschlag: direkt vor `return next(e)` setzen.
- **M2:** Rewind per Nachrichtenzahl ist umgehbar (lokale Befehle fügen Zeilen hinzu, Zahl wieder ≥ N); lädt außerdem bei jedem Prompt aller Sitzungen das ganze Transkript, ohne Zeitgrenze. Vorschlag: Beim Rundenende die UUID der letzten Nachricht merken, beim Prompt `messages({ after: uuid })` (Muster `register.tsx:2051`), verweigert/weg = Rewind; nur für die Controller-Rolle, mit Zeitgrenze, schließt im Zweifel.
- **M3:** `void nachrichtenZahl().then(…)` ohne Folgezähler: ein spätes Ergebnis von Runde K überschreibt das von K+1. Vorschlag: Zähler.
- **L1:** `verdichten` setzt die Basis auch nach einem Rewind zurück (Rewind, Knopf „Compact“, „ja“ trägt das Alte). **L2:** `vorherZeile` bleibt eine Liste (❛❜❝❞ ⹂ 〘〙 ⁅⁆ （） ⟨⟩, runde Klammern); `JSON.stringify(vorher)` zitiert eindeutig. **L3:** DECISIONS.md schreibt „gleich nach ihrem Ende“ und „Doppel-Esc“ dem dritten statt dem vierten Review zu; „kann sie nicht kennen“ steht in DECISIONS.md, README und §3c und ist nach H1/H3 falsch. **L4:** `lesen()` wartet 1,6 s echte Zeit (rund 6 s mehr); kein Test fürs 1,5-s-Fenster; der `wortKennung`-Test besteht auch mit dem `Math.random`-Ersatz. **L5:** `personTippZeit` wird vor dem neuen `await` gesetzt, `personWorte` danach (`register.tsx:2489–2497`); ein dazwischen endender Controller-Zug erfasst die neueste Wortzeile nicht (schließt).

Das Wort „danach A“ (unten) ist an die Behebung dieser Befunde gebunden. Stand 17.12. mittags: behoben bis auf H3 (Frage an Marius); die Fixes selbst sind ungeprüft (Review empfohlen), und die Meldung, dass „1“, „3“ und „4“ ruhen, fehlt. Das Release wartet.

## Review findings 35d85e6 3f4d414a9 (Opus/high, 2026-12-17, sechstes Review)

2 High, 4 Medium, 5 Low. Entschieden auf Opus (Arbeiter „2“):

- **H-A → behoben (emma), offen (may-code):** Die 0.16-Regel in emma-`CLAUDE.md` gilt nur noch, wenn der Kopf „Antwort vom Controller …“ die erste Zeile einer Nachricht ist, die als vom Plugin genau „may-kit-panel“ gesendet erscheint, und fällt mit dem Release weg; dazu die 0.18-Regeln (Plugin-Absender, Kennung, nie wiederholen, Zusammenfassung trägt kein Wort). Das ändert Marius' Weisung vom 16.12. nicht, es schließt nur den Fall, dass der Kopf im Text eines Auftrags steht. In may-code `.claude/rules/splint.md` hat die Session „Maykit, maycode, splint Repos aktualisieren“ ungesicherte Änderungen in derselben Datei; dieselbe Ergänzung folgt dort, sobald sie committet ist (Splint sendet seit E-073 nicht, also ohne Eile).
- **H-B → Text behoben:** Das Restrisiko heißt jetzt „jede Sitzung mit Schreibzugriff auf diesem Rechner (Code des Panels, Einstellungen, Store-Datei)“, nicht nur der Store. Die Kennung bindet Text in Aufträgen, keine Sitzung mit Werkzeugen. Die Frage an Marius ist entsprechend weiter: ob und wie Sitzungen vom Plugin-Ordner, `settings.json` und dem Store ausgesperrt werden (Deny-Regeln greifen bei Bash nicht; nur eine Bash-Wache oder getrennte Rechte helfen).
- **M1 → Gerätetest:** Eine `SendMessage`, die „The may-kit-panel plugin sent a message:“ und einen Block mit der aktuellen Kennung nachahmt, am Gerät schicken und prüfen, wie sie beim Arbeiter erscheint. Der Kopf verlangt den Plugin-Namen genau „may-kit-panel“ (nicht `may-kit-panel-probe`).
- **M2 → behoben (Regel):** Kopf, §3c und emma-`CLAUDE.md`: Eine Zusammenfassung nach dem Komprimieren trägt kein Wort der Person.
- **M3 → behoben:** `laeuft = laufend !== null || rundeEndet`.
- **M4 → teils:** Test „Rewind, dann wächst das Gespräch auf die alte Länge“ ergänzt. Kein Test für den Fristablauf von `mitFrist`, für Verdichten nach Rewind und für späte Lesungen: verworfen, der Prüfstand bildet einen hängenden Host und die Verdichtungsrunde nicht ab.
- **L1 → behoben:** `mitFrist` bricht seine Uhr ab. **L2 → behoben:** DECISIONS.md „ersten Zeilen“. **L3 → offen, Hinweis:** `slack-ping` und `bridge` zählen als Tippen der Person (bestand vorher; gehört zur Frage an Marius, ob `slack-ping` bleibt). **L4 → behoben:** Das „Davor“ steht in geraden Anführungszeichen ohne `"` und `\` darin, keine Escapes. **L5:** verworfen, schließt im Zweifel.

## Offene Befunde, Review 6

Stand 17.12. nach dem Auftrag des Controllers „Schleife beenden“ (Weisung von Marius, vom Controller weitergegeben): Die Review-Schleife zu „Wort über den Controller“ ist beendet. Kein siebtes Review ohne Marius' Wort, keine REVIEW RECOMMENDATION dafür. Von den Befunden des sechsten Reviews ist nur offen, was hier steht:

- **H-A (may-code):** Die Einschränkung der 0.16-Regel (Kopf nur als erste Zeile einer Nachricht vom Plugin „may-kit-panel“, Kennung, Zusammenfassung trägt kein Wort) fehlt in `may-code/.claude/rules/splint.md`. Wartet, bis die Session „Maykit, maycode, splint Repos aktualisieren“ ihre Änderung in der Datei committet hat. Splint sendet seit E-073 nicht, also ohne Eile. In emma-`CLAUDE.md` ist sie erledigt (`816da26c8`).
- **M1 (Gerätetest):** Eine `SendMessage`, die „The may-kit-panel plugin sent a message:“ und einen Block mit der aktuellen Kennung nachahmt, am Gerät schicken und prüfen, wie sie beim Arbeiter erscheint. Der Kopf verlangt den Plugin-Namen genau „may-kit-panel“.
- **M4 (keine Tests):** Fristablauf von `mitFrist`, Verdichten nach Rewind und späte Lesungen sind ohne Test; der Prüfstand bildet einen hängenden Host und die Verdichtungsrunde nicht ab. Bewusst nicht behoben.
- **Ungeprüft:** `15c75fd` (Fixes zu Review 6), `f5d9025`, `a929377` (may-code), `1fa4d6e26` (emma). Sie bleiben ohne Review, bis Marius eins will.
- **Nach dem Release:** Die 0.16-Regel fällt in emma-`CLAUDE.md` und `splint.md` weg.

Entschieden von Marius 17.12. (siehe „Entscheidungen von Marius“): H3/H-B (Restrisiko getragen), M4 der Frageliste (Bedingung zusätzlich selbst prüfen), L3 (`slack-ping` bleibt). L5 verworfen.

## Offene Worte der Person

- **17.12., 11:01, von Marius selbst in diesem Chat (Arbeiter „2“) getippt, wörtlich:** „danach A“. Bezug: meine Frage („Welche Option? A: Release `dev` → `main`, B: Hotfix 0.16.1“) und das fünfte Review (0b02fb6 afd55f9ee), das zu der Zeit lief. **Bedingung:** das fünfte Review ist ausgewertet und seine Befunde sind behoben und gepusht. Dazu gilt unverändert die Regel für das Release: erst wenn der Controller meldet, dass „1“, „3“ und „4“ ruhen. Ohne Zeitgrenze bis zum Eintritt, ab dann 30 min (§3c). Erlischt, wenn Marius es zurücknimmt.

## Entscheidungen von Marius (17.12., 12:17, selbst in diesem Chat getippt)

Antwort auf drei Fragen, wörtlich: „1. restrisiko tragen 2. deine empfehlung 3. deine empfehlung“.

- **H3/H-B:** Sitzungen werden nicht ausgesperrt, weder vom Plugin-Ordner noch von `settings.json` oder dem Store. Marius trägt das Restrisiko, dass eine Sitzung mit Schreibzugriff auf diesem Rechner einen Wortlaut fälscht. Der Text in §3c und im Code bleibt, wie er ist.
- **M4:** Die Meldung des Controllers allein reicht nicht für den Eintritt einer Bedingung. Den Eintritt von „1, 3 und 4 ruhen“ prüft der Arbeiter zusätzlich selbst. Er sieht in der Sitzungsliste des Sperr-Hooks nach und releast erst, wenn keine der drei Sitzungen dort mehr aktiv ist.
- **`slack-ping` und `bridge`** bleiben Tippquellen. Eine Nachricht darüber hält wartende Aufträge zurück wie Tippen im Chat. Die Annahme dahinter: Nur Marius nutzt diese Wege.

## Stand vor Rechnerwechsel (2026-12-16 abends, Session 5)

- **Erledigt auf dem Branch** (alles gepusht): M2 geschlossen (`0ea6c8c`), „geprüfte Antwort = Wort der Person“ (`a88b6e6`), Review-Fixes mit Wortlaut der Person und Knopf ohne Wort (`f5d9025`). Tests 271/271, `validate` grün (Claude Code 2.1.348). Außerhalb: may-code `32f7961`, `a929377` (splint.md:8); emma `f1317a74c`, `1fa4d6e26` (CLAUDE.md „Autonome Arbeitsregeln“, DECISIONS.md).
- **PR #11** (`team-ohne-bestaetigung` → `main`) ist offen und **ungemergt**. Merge erst, wenn der Abschnitt oben umgesetzt und geprüft ist **und** der Controller meldet, dass die Arbeiter „1“, „3“ und „4“ ruhen. Das ist Marius' bedingtes Wort über den Controller. Nie `--admin`.
- **Ungeprüft:** `f5d9025`, `a929377`, `1fa4d6e26`. Die REVIEW RECOMMENDATION dazu wird mit der Umsetzung des Abschnitts oben gebündelt.
- **Offen bei Marius:** Ob die Ausnahmen so bleiben, ist mit „Ausnahmen bleiben“ beantwortet. Die Liste steht oben in Punkt 3.
- **Nächster Schritt:** Am Laptop den Abschnitt „Bedingtes Wort und Entscheidung ohne Frage“ umsetzen, in einem Worktree des Branches (nie im Haupt-Klon von may-kit, dort lädt das Panel). Ein alter Worktree `C:\Users\avatis\Documents\GitHub\may-kit-ohne-klick` liegt dort vielleicht noch auf einem älteren Stand: erst `git fetch` und `git status -sb`, dann `git pull --ff-only` im Worktree.
- **Fallen:** Tests nur mit Claude-Binary ab 2.1.347. In may-code pusht der db-guard-Hook nur mit `git -C <pfad> push origin main`, ohne `cd`. In emma-planner-pro nur `git commit --only`.

## Stand vor Rechnerwechsel (2026-12-16, Session 3, überholt)

- Erledigt: Umsetzung (2e9cabb, 0.17.0) und Review-Fixes (d595304) auf Branch `team-ohne-bestaetigung`, gepusht. `claude plugin test mods/may-kit-panel` 269/269 grün, `claude plugin validate` grün (133 TS-Warnungen in Testdateien, main 135).
- Kein PR, kein Merge: beides nur auf ausdrückliches Wort von Marius. Erst nach dem Merge laden die Chats 0.17.0, danach die drei Punkte unter „Verifikation am Gerät“.
- Nächster Schritt: auf Wort PR `team-ohne-bestaetigung` → `main` anlegen und mergen (kein `--admin`), dann Panels neu laden, Gerätetest.
- Fallen: Tests nur mit einer Claude-Binary ab 2.1.347 (die der VS-Code-Erweiterung); 2.1.304 lässt 6 Tests unabhängig von dieser Änderung scheitern. Den Branch nie im Haupt-Arbeitsbaum von may-kit auschecken: das Panel lädt direkt von dort (`CLAUDE_CODE_PLUGIN_DIRS`) und lädt in allen Sessions neu. Für Arbeit am Branch einen eigenen Worktree anlegen.
- Test-Kit: `state.get` liefert immer Version 1, deshalb `b.zustand.delete('auto')` vor dem Drücken von Auto (steht in `zeile.test.tsx`).

**Model:** Opus xhigh setzt um. Die Zustellung über die Rundengrenzen zweier Chats ändert sich (Nebenläufigkeit, Zustand über Komponenten), und der Controller hat die Etappe so vergeben. Danach Opus-Review.
