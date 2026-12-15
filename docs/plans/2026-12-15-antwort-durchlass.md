# Antwort auf die Frage eines Arbeiters ohne „Ausführen“ (may-kit-panel 0.13.0)

Repo `C:\Users\Marius\Documents\Webentwicklung\may-kit`. Dateien unter `mods/may-kit-panel/` (kurz `hooks/…`, `types/…`, `tests/…`). Zeilen gegen `main` `cfae256`.

## Kontext

Befund 1 aus `docs/plans/2026-12-15-controller-befunde.md` (PR #3): Arbeiter „8“ fragte die Person, Marius antwortete im Controller-Chat, der Controller gab die Antwort als `WORKER ORDER` weiter, und der Auftrag wartete im Tab „8“ auf „Ausführen“. Grund: `befehlAbholen` hält jeden Auftrag, solange die letzte Antwort des Arbeiters fragt (`hooks/register.tsx:1915`). Entscheidung Marius, 15.12.: Eine solche Antwort soll ohne Klick durchgehen.

**Ziel:** Eine Antwort läuft beim Arbeiter ohne Klick, wenn alle drei Bedingungen gelten:

1. Der Controller markiert den Block mit `· answer`.
2. Die Person hat nach der Frage im Controller-Chat geschrieben oder dort „Aufträge senden“ gedrückt. Das misst das Panel, nicht das Modell.
3. Beim Arbeiter ist genau diese Frage noch offen.

Fehlt eine Bedingung, wartet der Auftrag wie heute.

**Was sich nicht ändert:** §3c „An order is no approval by the person“ gilt weiter. Die Antwort klärt Fragen nach Inhalt oder Wahl. Sie ersetzt keine Freigabe (zweites Wort, destruktiver Eingriff, Eskalation). Der Store ist laut `2026-12-15-controller-und-arbeiter.md` („Risiken“) keine Sicherheitsgrenze. Bedingung 2 hindert ein ehrliches Controller-Modell daran, seine eigene Antwort als die der Person durchzuschieben. Den Inhalt der Antwort prüft sie nicht.

## Entscheidungen

| Frage | Entscheidung | Grund |
|---|---|---|
| Kennung | `· answer` im Kopf ist Pflicht. Ohne sie wartet ein Auftrag an einen fragenden Arbeiter wie heute. | Ein neuer Auftrag soll eine offene Frage nicht überfahren. |
| Messung „Person hat geschrieben“ | Die Wanduhr `personTippZeit` des Controllers (letzter Prompt der Person, kein lokaler Befehl) oder die Zeit des Knopfdrucks muss größer sein als `frageSeit` des Arbeiters. | Die `folge`-Zähler gelten nur im eigenen Prozess. Der Store liegt auf einer Maschine, also läuft eine Uhr. |
| Bindung an die Frage | `Befehl.antwort` übernimmt `frageSeit` des Arbeiters beim Zustellen. Der Arbeiter lässt nur bei `frageOffen && frageSeit === b.antwort` durch. | Bei einer neuen Frage, nach einem Reload oder `/clear` wird geklickt wie heute. |
| `answer`, aber keine passende offene Frage beim Arbeiter | Wartet auf „Ausführen“, auch wenn ein gewöhnlicher Auftrag laufen würde. | Hat die Person schon im Arbeiter-Tab geantwortet, soll die Antwort nicht noch einmal laufen. |
| `· compact` mit `· answer` | Erlaubt, Reihenfolge egal, jede Kennung höchstens einmal. | §3a: Die offene Frage steht im eigenen `/compact`-Befehl des Arbeiters. |
| Übrige Gründe zum Halten | Bleiben: `abgebrochen`, `personTippBei > rundeBei`, Pause, `ruhtGanz`, `pauseEndeBei`. | Was die Person im Arbeiter-Tab tut, geht vor. |
| Rahmen beim Arbeiter | Eigener Kopf „Antwort von Controller „X“ auf deine offene Frage (jetzt …):“ | Der Arbeiter erkennt die weitergegebene Antwort. Die Wendung „(jetzt …)“ bleibt, §3 hängt an ihr. |

## Änderungen

### 1. `types/index.d.ts`

- `Mitglied.frageSeit?: number`: Wanduhr in ms am Ende des Turns, der die offene Frage gestellt hat. Steht nur, solange `frage` wahr ist.
- `Befehl.antwort?: number`: `frageSeit` der beantworteten Frage. Nur das Controller-Panel setzt das Feld, und nur wenn die Messung passt.
- `AuftragWartet.antwort?: boolean`: Die Wartezeile sagt „Antwort … wartet“.

### 2. `hooks/kern.ts` (bleibt rein, nur löschbare Typsyntax, README „Development“)

- `Auftrag` bekommt `antwort: boolean`.
- `KOPF` (Zeile 801) wird zu
  `/^WORKER ORDER\s*(?:→|->)\s*(.+?)\s*·\s*(opus|sonnet|fable)\s+(low|medium|high|xhigh)((?:\s*·\s*(?:compact|answer))*)[ \t]*$/i`.
  In `auftraegeAus`: `kopf[4]` an `·` teilen, trimmen, klein schreiben, Leeres weg. Kommt eine Kennung doppelt vor, ist es kein Kopf (`continue`, wie heute bei unbekanntem Zusatz). Dann `compact: flags.includes('compact')` und `antwort: flags.includes('answer')`.
- Neu ist `antwortAuf(a, ziel, personZeit): { antwort: number; grund: null | 'ohne-frage' | 'ohne-person' } | null` (Fassung nach Review H1):
  - `null` nur, wenn `!a.antwort`. Dann ist es ein gewöhnlicher Auftrag.
  - `{ antwort: ANTWORT_HALTEN (-1), grund: 'ohne-frage' }`, wenn `!ziel.frage` oder `typeof ziel.frageSeit !== 'number'`.
  - `{ antwort: ziel.frageSeit, grund: null }`, wenn `personZeit > ziel.frageSeit`.
  - sonst `{ antwort: ANTWORT_HALTEN, grund: 'ohne-person' }`.
  - Jeder `· answer`-Block trägt damit `antwort`. Der Wächterwert gleicht keiner `frageSeit`, die Antwort wartet beim Arbeiter also immer auf „Ausführen“.
- Neu ist `auftragHalten(b: Pick<Befehl, 'antwort'>, s: { frageOffen: boolean; frageSeit: number | null; abgebrochen: boolean; personGetippt: boolean }): boolean`:
  ```ts
  if (s.abgebrochen || s.personGetippt) return true
  if (b.antwort !== undefined) return !(s.frageOffen && s.frageSeit === b.antwort)
  return s.frageOffen
  ```
- `befehlAus`: Ergänzung `(o.antwort === undefined || typeof o.antwort === 'number')`.
- `auftragText`: Ist `b.antwort !== undefined`, steht `antwortKopf` statt `auftragKopf`.
- Neue Texte in DE und EN:
  - `antwortKopf`: DE `Antwort von Controller „${von}“ auf deine offene Frage (jetzt ${modell} ${effort}):` / EN `Answer from controller "${von}" to your open question (now ${modell} ${effort}):`
  - `antwortWartet(name)`: DE `Antwort von „${name}“ wartet` / EN `Answer from "${name}" is waiting`
  - `antwortOhnePerson(name)`: DE `Antwort an „${name}“ wartet dort auf „Ausführen“: Seit der Frage hast du hier nichts geschrieben.` / EN `Answer to "${name}" waits there for "Run": you wrote nothing here since the question.`
  - `teamHilfe` bekommt einen Satz: DE `Mit · answer geht die Antwort auf die offene Frage eines Arbeiters ohne „Ausführen“ durch, wenn du nach der Frage hier geschrieben hast.` / EN entsprechend.

### 3. `hooks/register.tsx`

**a) Arbeiter, Frage mit Zeit:**
- Neue Modulvariable `let frageSeit: number | null = null` neben `frageOffen` (Zeile 1536).
- `turn.complete`, direkt nach Zeile 2251: `frageSeit = frageOffen ? Date.now() : null`.
- `session.end` mit `clear`, Zeile 2125: `frageSeit = null`.
- `mitgliedSchreibenJetzt`, neben `frage: frageOffen`: `...(frageOffen && frageSeit !== null ? { frageSeit } : {})`. Aus `alt` wird das Feld nicht übernommen.

**b) Arbeiter, halten oder durchlassen:**
- `befehlAbholen` Zeile 1915: Die Bedingung wird zu `auftragHalten(b, { frageOffen, frageSeit, abgebrochen, personGetippt: personTippBei > rundeBei })`.
- Das Atom `auftragWartet` bekommt `antwort: b.antwort !== undefined`.
- `nachClear` (Zeile 2021, `personTippBei = ++folge`) hält weiter, über `personGetippt`.

**c) Controller, Zeit der Person:**
- Neue Modulvariable `let personTippZeit = 0`.
- `prompt.submit`, Zeile 2177: Wo `personTippBei = personBei` gesetzt wird, kommt `personTippZeit = Date.now()` dazu.

**d) Controller, Zustellen:**
- `auftraegeZustellen($, liste, spr, personZeit: number)`.
- In der Schleife nach erfolgreichem `zielWaehlen`: `const frage = antwortAuf(a, z.ok, personZeit)`.
- In `b` kommt `...(typeof frage === 'number' ? { antwort: frage } : {})`.
- Ist `frage === 'ohne-person'` und der Eintrag geschrieben, folgt der Toast `t.antwortOhnePerson(z.ok.name)`.
- Aufrufer:
  - `auftraegeVerteilen`, Zweig `sofort`: `personTippZeit`.
  - `gehalteneSenden`: `gehaltenSeit`, der Zeitpunkt des Zurückhaltens. (Abweichung in der Umsetzung, 15.12.: geplant war `Date.now()`. Damit hätte der Knopfdruck eine alte Antwort an eine erst danach gestellte Frage gebunden.)

**e) Zeile:** Zeilen 2637 und 2695 zeigen bei `wartetJetzt.antwort` den Text `t.antwortWartet(…)` statt `t.auftragWartet(…)`.

### 4. Regeln und Doku

- **`CLAUDE.md` (may-kit, die globale Regeldatei) §3c:**
  - Im Beispiel und Text zum Kopf steht künftig `[ · compact][ · answer]`.
  - Neuer Punkt nach „Reports and questions“ (englisch):
    > **Answers.** When the person answers a worker's question here, pass the answer on as an order to that worker with `· answer` in the header. The panel runs it without the worker's "Run" click only if that question is still open there and the person wrote in this chat (or pressed "Send orders") after the worker asked; otherwise it waits for "Run" as before. Never mark an answer of your own with `· answer`: a question for the person is answered by the person. For the worker such an order carries the person's answer as you relay it: it settles content and choices, it lifts no gate.
- **`output-styles/marius.md` Zeile 69:** In der Markerliste steht künftig `WORKER ORDER → <target> · <Model> <effort>[ · compact][ · answer]`.
- **`README.md` Zeile 123:** Der Kopf bekommt `[ · answer]` und einen Satz zum Durchlass.
- **`.claude-plugin/plugin.json`:** Version 0.13.0.
- **Befund-Notiz** (`docs/plans/2026-12-15-controller-befunde.md`): Befund 1 trägt die Entscheidung von Marius vom 15.12. und den Verweis auf diesen Plan. Das geschieht mit dem Ablegen dieses Plans, noch vor der Umsetzung.

## Tests

**`tests/team.test.ts` (rein):**
- `auftraegeAus`:
  - `· answer`, `· compact · answer` und `· answer · compact` setzen die Kennungen.
  - `· answer · answer` und `· urgent` ergeben keinen Block.
  - Die bestehenden `toEqual`-Erwartungen bekommen `antwort: false`.
- `antwortAuf`: ohne Kennung `null`, Arbeiter ohne Frage `null`, ohne `frageSeit` `null`, Person danach ergibt `frageSeit`, Person davor oder gleichzeitig ergibt `'ohne-person'`.
- `auftragHalten`, die ganze Matrix:
  - Ein gewöhnlicher Auftrag hält bei Frage und läuft ohne Frage.
  - Eine Antwort läuft bei passender `frageSeit` und hält bei anderer `frageSeit` oder ohne offene Frage.
  - `abgebrochen` und `personGetippt` halten immer.
- `befehlAus`: Ist `antwort` keine Zahl, ist es kein Befehl.
- `auftragText`: Kopf der Antwort mit „(now …)“.

**`tests/zeile.test.tsx` (Panel, mit `arbeiterBuehne`, `teamBuehne`, `BEFEHL`):**
- **Arbeiter, Antwort läuft durch:** Die Antwort fragt (wie im Test „worker whose last answer asks the person“, Zeile 1931). Der Eintrag hat dann `frageSeit`. `BEFEHL(jetzt, { antwort: frageSeit })` führt `/model`, `/effort` und den gerahmten Text aus, der mit `Answer from controller` beginnt.
- **Arbeiter, Antwort wartet:** Mit `antwort: frageSeit - 1` wartet der Auftrag, die Wartezeile zeigt „Answer from …“, „Run“ führt ihn aus.
- **Controller, Person schreibt nach der Frage:** Auto an. Der Arbeiter-Eintrag hat `frage: true` und `frageSeit` = jetzt − 60 s. Danach folgt ein Prompt der Person im Controller-Chat (so nachstellen, wie die bestehenden Tests eine Eingabe der Person erzeugen; `eingriff`/`vonPerson`). Die Antwort `WORKER ORDER → 1 · Sonnet high · answer` schreibt dann `befehl:w1` mit `antwort` = `frageSeit`.
- **Controller, kein Prompt der Person nach der Frage:** `befehl:w1` hat kein `antwort`, und der Toast `antwortOhnePerson` erscheint.
- **Controller, Auto aus:** Ein Druck auf „Send orders“ nach der Frage setzt `antwort`.

**Prüfung:** `claude plugin validate mods/may-kit-panel` und `claude plugin test mods/may-kit-panel` mit einem aktuellen `claude` (README „Development“, ab 2.1.337).

## Umsetzung, Ablauf

- Eine Etappe. Arbeitsort ist ein Worktree außerhalb des Ordners `may-kit`, denn das Panel lädt aus diesem Ordner nach.
- Branch `antwort-durchlass`, abgezweigt von `controller-befunde` (PR #3, enthält diesen Plan) oder von `main`, falls PR #3 schon gemergt ist.
- PR nach `main`, **nicht mergen**. Danach wird der Worktree entfernt.
- Nach dem Merge zieht Marius `main` im Ordner `may-kit` und installiert nach `INSTALL.md`. Erst dann kennen `~/.claude/CLAUDE.md` und der Style den neuen Kopf.

## Randfälle

- **Der Eintrag des Arbeiters ist beim Zustellen noch nicht geschrieben** (Turn-Ende und Lesen fallen in dieselben Millisekunden): Dann ist `frage` false, der Auftrag geht gewöhnlich hinaus und wird beim Arbeiter wegen der offenen Frage gehalten, wie heute. Praktisch tritt das nicht auf, weil die Person erst nach der Frage schreibt.
- **Reload des Arbeiter-Panels** (Fassung nach Review H2): `session.start` holt `frage` und `frageSeit` aus dem eigenen Eintrag im Store zurück, bevor die Uhr pollt. Ein gewöhnlicher Auftrag wartet weiter, die passende Antwort läuft durch. Ein neuer Prozess findet keinen Eintrag, denn `session.end` hat ihn gelöscht.
- **Reload des Controller-Panels:** `personTippZeit` ist 0. Bis zur nächsten Eingabe der Person geht keine Antwort durch.
- **Der Arbeiter ist beschäftigt, etwa mit einem Review im Hintergrund:** Der Auftrag wartet auf `ruhtGanz`, die Prüfung folgt danach.
- **Ziel `free`:** Der Controller sendet einen `· answer`-Block an `free` nicht und meldet das per Toast (`antwortFrei`).
- **Für den Arbeiter liegt schon ein älterer Auftrag:** Er wird nicht überschrieben (`ifVersion: 0`), wie heute.

## Risiken

- **Das Controller-Modell markiert nach einer fremden Eingabe der Person eine eigene Antwort mit `· answer`:** Sie läuft durch. Das Panel kann den Inhalt nicht prüfen. Dagegen stehen die Regel in §3c und die eigenen Gates des Arbeiters. Marius nimmt das mit seiner Entscheidung in Kauf.
- **Uhr:** Controller und Arbeiter laufen auf derselben Maschine. Sprünge der Systemuhr sind vernachlässigbar.
- **Regression im Kopf-Regex:** Alte Köpfe müssen gültig bleiben. Das decken die bestehenden `auftraegeAus`-Tests ab.

## Verifikation (Gerät, nach Merge und Pull)

1. Controller und Arbeiter „1“: „1“ endet mit einer Frage. Marius antwortet im Controller-Chat, der Controller schickt `· answer`. „1“ läuft ohne Klick, der Kopf lautet „Antwort von Controller …“.
2. Ohne Eingabe der Person nach der Frage sendet der Controller `· answer`: Der Controller zeigt den Toast, „1“ zeigt „Antwort von … wartet“.
3. Marius tippt im Tab „1“ und der Controller sendet `· answer`: Der Auftrag wird gehalten.

**Next:** erst `/compact`, dann `/model` → Sonnet, Effort high. Der Plan legt Schnittstellen, Bedingungen und Tests fest und berührt weder Auth noch RLS. Danach folgt ein Opus-Review wegen des prozessübergreifenden Zustands an der Bestätigungsgrenze.

## Review-Befunde cc1d879 (Opus, 15.12.)

**Stand 15.12.:** Alle Befunde sind behoben oder neu bewertet (Tabelle „Ergebnis“ unten). Die Probe-Tests `PROBE1`–`PROBE4` stehen jetzt als Tests in `tests/zeile.test.tsx`, gekennzeichnet mit (H1), (H2) und (M3).

| Nr | Grad | Stelle | Befund | Vorschlag des Reviews |
|---|---|---|---|---|
| H1 | High | `kern.ts` `antwortAuf`, `register.tsx` `auftraegeZustellen` | Zeigt der Arbeiter keine offene Frage, wird der `· answer`-Block ein gewöhnlicher Auftrag: ohne `antwort`, ohne Toast, er läuft sofort. Trifft: Person hat schon im Arbeiter-Tab geantwortet (läuft doppelt); Arbeiter nach Reload; `→ free · … · answer`. Widerspricht der Entscheidungstabelle oben; die Spezifikation von `antwortAuf` im Plan selbst ist falsch. | Jeder `· answer`-Block trägt `antwort`; ohne Frage oder Eingabe der Person ein Wächterwert, der immer hält. `free` mit `· answer` lehnt der Controller ab. |
| H2 | High | `register.tsx` `frageOffen`, `frageSeit`, `session.start` | Beide leben nur im Modul. Nach einem Reload steht der Eintrag auf `frage:false`, gehaltene und neue Aufträge laufen in die offene Frage. Der Randfall „Reload“ oben stimmt so nicht. | In einem Session-Atom halten oder beim Start aus dem eigenen Eintrag zurückholen; dazu H1. |
| M3 | Medium | `register.tsx` `gehaltenSeit` | Stellt der Arbeiter während des Controller-Turns eine neue Frage, bindet „Aufträge senden“ die ältere Antwort an sie (auch beim Halten wegen `AUTO_MAX`). | `Math.max(Start des Controller-Turns, personTippZeit)` festhalten; eigener Toast für den Knopf-Pfad („you wrote nothing here“ stimmt dort nicht). |
| M4 | Medium | `kern.ts` `antwortKopf`, `CLAUDE.md` §3c | „lifts no gate“ steht nur beim Controller; §3c gilt für den Arbeiter nicht. Er kann ein weitergereichtes „Ja“ als Freigabe lesen. | Die Gate-Regel in den Kopf des Auftragstexts. |
| L5 (Rest) | Low | `CLAUDE.md` §3c, `README.md` | „after the worker asked“ passt nicht zum Knopf-Pfad; „entscheide du“ ist nicht geregelt; ein ungültiger Kopf wird ohne Toast verworfen. | Mit H1 und M3 nachziehen. |
| L6 | Low | `register.tsx` `personTippZeit` | `vonPerson` zählt auch `origin` `undefined`, `unclassified` und `sdk`; `/clear` setzt die Zeit nicht zurück. | Für die Zeit nur `composer`, `bridge`, `slack-ping`; bei `/clear` auf 0. |
| L7 (Rest) | Low | `register.tsx` `auftraegeZustellen`, `wartendenAusfuehren` | Ist der Schlüssel belegt, geht die Antwort nur mit Toast verloren; „Ausführen“ kann den Antwort-Kopf in ein Gespräch ohne Frage schicken. | Nach H1 neu bewerten. |

Behoben: Kopf-Beispiel und Widerspruch in §3c (L5), `store.set`-Mock samt Test für den belegten Schlüssel (L7).

### Ergebnis

| Nr | Ergebnis | Umsetzung |
|---|---|---|
| H1 | behoben | `antwortAuf` gibt jedem `· answer`-Block `antwort`. Ohne Frage oder ohne Eingabe der Person ist es `ANTWORT_HALTEN` (-1), mit Toast `antwortOhneFrage`, `antwortOhnePerson` oder `antwortNachAuftrag`. `free` mit `· answer` sendet der Controller nicht (`antwortFrei`). |
| H2 | behoben | `frageZurueckholen` in `session.start`, vor `pauseUhrStarten`: `frage` und `frageSeit` kommen aus dem eigenen Eintrag zurück. |
| M3 | behoben | `gehaltenSeit = Math.max(rundeZeit, personTippZeit)`. `rundeZeit` ist die Wanduhr bei `turn.start` des Hauptturns. Im Knopf-Pfad heißt der Toast `antwortNachAuftrag`. |
| M4 | behoben | `antwortKopf` trägt die Gate-Regel: Die Antwort klärt Inhalt und Wahl, sie hebt keine Sperre auf (Freigabe, zweites Wort, destruktiver Eingriff, Eskalation). |
| L5 (Rest) | behoben | §3c und README beschreiben den Knopf-Pfad. „Entscheide du“ ist geregelt: Die Wahl des Controllers gilt als Antwort der Person, und der Auftrag sagt, dass die Person sie ihm überlassen hat. Ein unlesbarer Kopf führt zu einem Toast (`auftraegeLesen().verworfen`, `kopfVerworfen`). |
| L6 | behoben | `personTippZeit` zählt nur `composer`, `bridge` und `slack-ping`. `/clear` setzt sie auf 0. |
| L7 (Rest) | verworfen | Nach H1 zeigt die Wartezeile „Antwort von … wartet“. Ob die Antwort trotz fehlender Frage laufen soll, entscheidet die Person mit „Ausführen“. Ist der Schlüssel belegt, verhält sich die Antwort wie jeder andere Auftrag: Toast `auftragBelegt`, der Controller sendet neu. |

Prüfung: `claude plugin test` (2.1.348) mit 223 Tests grün, `claude plugin validate` bestanden. In `kern.ts` stehen 19 Typwarnungen, auf `main` 21.

## Review-Befunde 0f419fb (Opus, 16.12.)

Kein Critical, kein High. Der Stand ist gesichert, die Befunde sind noch nicht behoben: Eine Pause des Panels kam dazwischen. **PR #4 erst melden, wenn M1 behoben und M2 geklärt ist.** Die Probe PROBE-A liegt nur im Scratchpad und ist als Test neu zu schreiben.

| Nr | Grad | Stelle | Befund | Vorschlag |
|---|---|---|---|---|
| M1 | Medium | `register.tsx` `gehaltenSeit = Math.max(rundeZeit, personTippZeit)` | Tippt die Person in den laufenden Controller-Turn, kann „Aufträge senden“ eine ältere Antwort an eine Frage binden, die während dieses Turns kam. Die Probe PROBE-A belegt das. | Nur `rundeZeit` nehmen und PROBE-A als Test aufnehmen (Erwartung `-1`). |
| M2 | Medium | `register.tsx` `TIPP_QUELLEN` | Kommen Prompts aus VS Code mit `origin` `sdk` oder ohne `origin`, bleibt `personTippZeit` 0. Jede Antwort wartet dann, mit falschem Toast. | Am Gerät `e.origin?.kind` eines in VS Code getippten Prompts prüfen. Ist es `sdk`, für VS Code mitzählen. |
| L1 | Low | Zeitstempel in `turn.complete` | `rundeZeit`, `personTippZeit` und `personBei > rundeBei` werden erst nach mehreren `await` gelesen. | Zu Beginn von `turn.complete` einen Schnappschuss nehmen und an `auftraegeVerteilen` geben. |
| L2 | Low | `frageZurueckholen` | (a) Nach einem Absturz bringt `--resume` eine schon beantwortete Frage zurück. (b) `if (frageOffen) return` behält beim `/resume` im selben Prozess einen alten Wert. | Nur zurückholen, wenn `offeneFrage(letzteAntwort)` gilt. `frageOffen`/`frageSeit` bei jedem `session.end` zurücksetzen. |
| L3 | Low | gemischte Panel-Versionen; Toast-Grund | (a) Ein Arbeiter unter 0.13 führt eine `-1`-Antwort als gewöhnlichen Auftrag aus. (b) `frage:true` ohne `frageSeit` meldet fälschlich „keine offene Frage“. | (a) README: nach dem Update jedes Arbeiter-Panel neu laden. (b) Eigener Grund. |
| L4 | Low | `antwortKopf` bei `-1` | Nach „Ausführen“ sagt der Kopf „Antwort der Person auf deine offene Frage“, obwohl das Panel genau das nicht feststellen konnte. | Bei `ANTWORT_HALTEN` einen neutralen Kopf verwenden. |
| L5 | Low | `KOPF_AEHNLICH` | Eine Prosazeile „WORKER ORDER → 1 has finished“ löst den Toast fälschlich aus. | Nur zählen, wenn auch `· <Modell> <Effort>` dasteht oder ein Zaun folgt. |
| L6 | Low | Tests | Der H1-Test beim Arbeiter wäre auch ohne den Fix grün. Es fehlen Tests für PROBE-A, für `/clear` (setzt `personTippZeit` zurück), für `bridge` als positiven Fall und für eine Prosazeile (`verworfen` 0). | Diese Tests ergänzen. |
| L7 | Low | Doku | §3c beschreibt den Knopf-Pfad anders als den `max` im Code. `teamHilfe` erwähnt den Knopf nicht. | Nach M1 stimmt §3c. `teamHilfe` bekommt einen Satz zum Knopf. |
