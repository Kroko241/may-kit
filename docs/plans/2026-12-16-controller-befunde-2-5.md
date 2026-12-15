# Befunde 2–5: Reviews, Teamzeile, Absender, Hintergrund-Befehle (may-kit-panel)

Repo `may-kit`, Dateien unter `mods/may-kit-panel/` (kurz `hooks/…`, `types/…`, `tests/…`). Zeilen gegen `main` `3b3f433` (Panel-Dateien seit `b542a62` unverändert). Quelle der Befunde: `docs/plans/2026-12-15-controller-befunde.md` (Branch `controller-befunde`, PR #3), Abschnitte 2–5. Auftrag: Controller „Übergabe Rechnerwechsel per Controller/Arbeiter“, 16.12.; die Vorschläge der Notiz gelten als von Marius gewollt.

## Kontext

Beim ersten Einsatz mit zehn Arbeitern (15.12.) fiel auf:

- **2:** Reviews liefen doppelt. `2b3c729c3` lief in „2“ (selbst gestartet, Auto) und in „7“ (Auftrag des Controllers), E1 in „4“ zweimal.
- **3:** Die Teamzeile zeigte alte Meldungen und alte Aufträge und meldete „idle“ bei Arbeitern, die arbeiteten.
- **4:** Arbeiter lasen „Auftrag von Controller „Übergabe Rechnerwechsel per Controller/Arbeiter““. Der Tab-Titel steht als Absender im Kopf.
- **5:** Arbeiter „5“ wartete per Hintergrund-Befehl auf die `git`-Sperre, als schon der nächste Auftrag einlief.

**Ziel:**

- Der Controller sieht in der Teamzeile, was jeder Arbeiter wirklich tut: Review, Subagent, Hintergrund-Befehl, laufender Auftrag, letzte Meldung mit Uhrzeit.
- Das Panel stellt keinen zweiten Review-Auftrag für Commits zu, die schon geprüft werden.
- Der Kopf eines Auftrags nennt den Controller ohne Tab-Titel.
- Ein Arbeiter, der auf einen Hintergrund-Befehl wartet, nimmt keinen neuen Auftrag an, höchstens 20 min lang.

**Nicht Teil dieses Plans:** Befund 6 (doppelte Zustellung) und der Pause-Text. Beide baut Arbeiter „7“ in einem eigenen PR an `register.tsx` und `kern.ts`.

## Reihenfolge und Branch (verbindlich)

1. **Mit dem Bau erst beginnen, wenn der PR von „7“ (Befund 6 und Pause-Text) gemergt ist.** Der Controller meldet es. Sonst prüfen: `git fetch` und `git log origin/main`; der Merge-Commit nennt den PR. Ist er nicht gemergt: eine Zeile „warte auf Merge des PR von „7““ melden und die Runde beenden.
2. Arbeitsort ist der Worktree `../may-kit-befunde-2-5` auf dem Branch `befunde-2-5`. Er enthält nur diesen Plan. Vor dem Bau `git fetch` und `git rebase origin/main`. Nie im Ordner `may-kit` selbst arbeiten, denn das Panel lädt aus ihm nach.
3. Die Version in `.claude-plugin/plugin.json` steigt auf die nächste Minor über der von `main` zum Bauzeitpunkt (0.13.0 → 0.14.0; hat „7“ schon 0.14.0 gesetzt, dann 0.15.0).
4. Prüfung mit `claude` ab 2.1.337. Auf diesem Rechner ist das `C:\Users\Marius\.vscode\extensions\anthropic.claude-code-2.1.347-win32-x64\resources\native-binary\claude.exe` (PATH-`claude` ist 2.1.323):
   - `claude plugin validate mods/may-kit-panel`
   - `claude plugin test mods/may-kit-panel`
5. PR nach `main` öffnen, **nicht mergen**. Danach REVIEW RECOMMENDATION. Nach dem Review an den Controller melden: „PR #n bereit zum Merge“.
6. „7“ ändert dieselben Funktionen (`mitgliedSchreibenJetzt`, `auftraegeVerteilen`, `Mitglied.auftrag`, eventuell `teamZeile`). Was dieser Plan dort beschreibt, gilt auf dem Stand nach dessen Merge. Die Logik von Befund 6 bleibt unangetastet. Widerspricht sich etwas, ist das ein Eskalationsgrund (§4), keine Umbauentscheidung.

`hooks/kern.ts` bleibt rein: kein Import aus `claude-code`, nur löschbare Typsyntax (README „Development“).

## Belegte Ursachen

### Befund 2: Doppelte Reviews

- **Auto startet die Empfehlung selbst:** `kern.ts` `autoSchritte` 716–741. Den Review-Schritt halten weder eine Frage noch laufende Agenten.
- **Der Controller sieht nichts davon:**
  - `Mitglied` (`types/index.d.ts` 61–89) hat kein Feld für Review oder Auto.
  - `teamZeile` (`kern.ts` 1053–1085) zeigt beides nicht.
  - `auftraegeZustellen` (`register.tsx` 1748–1808) prüft nichts.
- **Ein Review per Auftrag hinterlässt keine Spur:** Ohne Empfehlung zeigt der Arbeiter einen per Auftrag gestarteten Review nicht als Review an. `prompt.submit` (`register.tsx` 2262–2263) setzt `review-laeuft` nur, wenn die Zeile schon in der Phase `review` stand.
- **Folge:** Die Prüfung muss teamweit über die Commit-SHAs laufen, nicht nur am Ziel des Auftrags. Beobachtet lief derselbe Commit bei „2“ und „7“.

### Befund 3: Teamzeile veraltet

- **`meldung`:**
  - Sie entsteht nur am Ende des Turns, den ein Auftrag startete: `meldungOffen` (`register.tsx` 2009, 2312–2313).
  - Danach bleibt sie stehen (1645). Turns ohne Auftrag ändern sie nie, also eigene Eingaben, Auto-Schritte, Benachrichtigungen und Peer-Nachrichten.
  - Sie trägt keine Zeit.
- **`auftrag`:**
  - Der Wert bleibt im Eintrag (1642).
  - `teamZeile` hängt ihn an jeden Busy-Zustand (`kern.ts` 1060), auch an Turns, die mit dem Auftrag nichts zu tun haben.
  - Eine Ableitung aus `auftrag.at >= seit` ist rassig, weil `auftrag.at` vor dem Schreiben gesetzt wird, `ruhtSeit` erst beim Schreiben. Deshalb kommt ein ausdrücklicher Merker.
- **`ruht`:**
  - Der Wert heißt nur „kein Turn und kein Panel-Schritt“ (`register.tsx` 1631).
  - Ein Arbeiter, dessen Subagent oder Hintergrund-Befehl läuft, steht als „idle“ da.
  - `ruhtGanz` (1909–1914) sieht Subagenten, der Eintrag nicht.

### Befund 4: Absender ist der Tab-Titel

- `/team controller` nimmt keinen Namen.
- `mitgliedSchreibenJetzt` setzt `name` aus dem Tab-Titel (`register.tsx` 1636).
- `auftraegeZustellen` setzt `vonName: ich.name` (1785).
- Die Köpfe `auftragKopf` und `antwortKopf` (`kern.ts` 229–231 DE, 443–445 EN) setzen ihn ein.

### Befund 5: Hintergrund-Befehle

- `ruhtGanz` (`register.tsx` 1909–1914) prüft Turn, Schritt, Sperre, Pause, Komprimieren und Subagenten. `$.agent.list()` (289–292) kennt nur Subagenten.
- **API (geprüft an claude 2.1.347, `plugin-authoring/types/claude-code.d.ts`):**
  - Das Ereignis `classic.Stop` feuert bei jedem Ende eines Turns der Hauptschleife, auch ohne einen Settings-Hook (Zeilen 1882–1889).
  - Seine Eingabe `StopHookInput` (19221–19236) trägt `background_tasks?: BackgroundTaskSummary[]`: „In-flight background work (running/pending + backgrounded) registered in this session“.
  - `BackgroundTaskSummary` (1183–1214) hat `id`, `type` (`'shell' | 'subagent' | 'monitor' | 'workflow'`, sonst der Rohname), `status`, `description` und, nur bei `shell`, `command`.
  - `turn.complete` trägt nichts davon.
  - Im Test-Kit löst `$.classic.Stop({ stop_hook_active: false, background_tasks: [...] })` das Ereignis aus (`claude-code/testing`, `EngineClassic`).
- **Folge:** Das Panel kennt die Hintergrund-Befehle als Momentaufnahme am Ende jedes Turns. Endet ein Befehl, weckt die Engine die Session (Benachrichtigung, neuer Turn, neues `classic.Stop`). Die Momentaufnahme veraltet also nur, wenn ein Befehl ohne Benachrichtigung endet. Dagegen steht die Obergrenze von 20 min.

## Entscheidungen

| Frage | Entscheidung | Grund |
|---|---|---|
| Wie erfährt der Controller vom Review? | Neue Felder im Eintrag des Arbeiters: `auto`, `review: { stand, shas }`. Die Teamzeile zeigt sie. | Das Modell des Controllers soll es vor dem Schreiben sehen, nicht erst am Toast. |
| Sperre gegen doppelte Reviews | Ein Review-Auftrag wird **nicht zugestellt**, wenn eine seiner SHAs bei einem lebenden Arbeiter des Teams `laeuft` oder mit Auto `empfohlen` ist. Gleiches gilt, wenn schon ein Review-Auftrag mit dieser SHA im Store liegt. Toast nennt Arbeiter und SHA. | Beobachtet lief derselbe Commit in zwei Arbeitern. Eine Prüfung nur am Ziel reicht nicht. |
| Empfohlen, Auto aus | Wird zugestellt. | Ohne Auto startet der Arbeiter nicht selbst, der Auftrag ist dann der Start. |
| Was ist ein Review-Auftrag? | `istReviewAuftrag(text)`: `startetReview(text)` oder die erste Zeile enthält das Wort `review` (Groß- und Kleinschreibung egal). Ohne SHA im Text greift keine Sperre. | Der Controller schreibt frei. Nur Aufträge, die mit dem Review beginnen, sollen gefangen werden, kein „behebe die Review-Befunde“ in Zeile 3. |
| SHA-Vergleich | Hex-Token mit 7–40 Zeichen, klein geschrieben. Zwei SHAs gelten als gleich, wenn eine der anderen als Präfix vorangeht. | Kurze und lange Schreibweise desselben Commits. |
| Review per Auftrag ohne Empfehlung | Die Modulvariable `rundeReview` (SHAs) wird bei `prompt.submit` mit `startetReview` gesetzt und am Ende des Turns der Hauptschleife gelöscht. Solange sie steht, meldet der Eintrag `review: { stand: 'laeuft', … }`. | Der Fall „7“: ein Review fremder Commits per Auftrag. Er läuft im selben Turn, solange er nicht parallel ist. |
| Meldung | Sie wird bei **jedem** Ende eines Turns der Hauptschleife mit `reason 'answer'` und nicht leerer `kernzeile` neu geschrieben, dazu `meldungAt`. `meldungOffen` entfällt. Ein neuer Auftrag löscht beide wie heute. | §3c verspricht „its latest closing line“. |
| Typ von `meldung` | Bleibt `string`. Die Zeit steht im neuen Feld `meldungAt`. | Ein älteres Panel liest `m.meldung.replace(…)`. Ein Objekt dort ließe es werfen, solange Panels verschiedener Version auf einem Rechner laufen. |
| Auftrag in der Teamzeile | Erscheint nur, solange `auftragLaeuft` gilt. Der Merker steht ab dem Eintragen des Auftrags, bis ein Schreiben des Eintrags den Arbeiter ruhend findet. | Eine Auto-Kette nach dem Auftrag (Review, Komprimieren, „weiter“) gehört zum Auftrag. Ein späterer Turn nach einer Ruhepause gehört nicht dazu. |
| Arbeit im Hintergrund | Neue Felder `agenten` (ein Subagent außer dem Hintergrund-Review läuft) und `hintergrund` (Hintergrund-Befehle). Die Teamzeile zeigt sie als eigene Ruhe-Zustände. `ruht` behält seine Bedeutung. | `ruht` und `seit` tragen die Uhr „busy N min“ und die Auswahl für `free`. |
| `free` | Wählt keinen Arbeiter mit `agenten`, mit einem haltenden Hintergrund-Befehl oder mit `review.stand === 'laeuft'`. | Ein solcher Arbeiter ist nicht frei. |
| Absender | DE `Auftrag vom Controller (jetzt …):`, mit Teamnamen `Auftrag vom Controller „<team>“ (jetzt …):`. EN `Order from the controller (now …):` bzw. `Order from the controller "<team>" (now …):`. Für `antwortKopf` gilt dasselbe. `vonName` bleibt im `Befehl` und für die Wartezeile. | Notiz, Vorschlag 4. Der Teamname steht nur da, wenn einer vergeben ist (`/team controller <name>`), denn der Arbeiter kennt sein Repo. Die Wendung „(jetzt …)“ bleibt, §3 hängt an ihr. |
| Hintergrund-Befehl hält Aufträge | Jeder Eintrag aus `background_tasks` mit `type !== 'subagent'` hält Aufträge, je Task-Id höchstens `HINTERGRUND_MAX_MS = 20 min` ab dem ersten Sehen. Die Prüfung steht in `ruhtGanz`. | Subagenten deckt `$.agent.list()` schon ab, live statt als Momentaufnahme. Ein Dauerlauf (Dev-Server) darf nicht für immer halten (Notiz). Eine Sperre, auf die gewartet wird, ist in Minuten frei. |
| Nach einem Reload des Panels | Die Hintergrund-Liste kommt aus dem eigenen Store-Eintrag zurück, wie die offene Frage (`frageZurueckholen`). | Ein Reload während des Wartens ließe sonst Aufträge durch. |
| Teamzeile, Länge | Die Obergrenze steigt von 600 auf 800 Zeichen (Konstante `TEAMZEILE_MAX`). | Mehr Zustand je Arbeiter, zehn Arbeiter. Die Zeile steht einmal je Prompt im Kontext. |

## Änderungen

### 1. `types/index.d.ts`, `Mitglied`

Alle Felder sind optional. Alte Einträge und alte Panels bleiben gültig, `mitgliedAus` prüft sie nicht.

```ts
/** Auto mode is on in this chat. */
auto?: boolean
/** A review of these commits: recommended and not started yet, or running (also one started by an order). */
review?: { stand: 'empfohlen' | 'laeuft'; shas: string[] }
/** A subagent of the main loop works, other than a review in the background (that one shows in `review`). */
agenten?: boolean
/** Background work other than subagents at the last turn's end (`classic.Stop`), at most 5; `seit` = first seen, ms. */
hintergrund?: Hintergrund[]
/** The order in `auftrag` is still being worked on: from its entry until this chat rests again. */
auftragLaeuft?: boolean
/** Wall clock (ms) of `meldung`. */
meldungAt?: number
```

Neu ist der exportierte Typ `export type Hintergrund = { id: string; seit: number; was: string }`. Kommentare passen sich an: `meldung` heißt jetzt „core line of the last answer, at most 200 characters“, nicht mehr „after an order“.

### 2. `hooks/kern.ts` (rein)

**Neue Konstanten und Funktionen:**

- `export const HINTERGRUND_MAX_MS = 20 * 60_000`
- `export const TEAMZEILE_MAX = 800`. `teamZeile` kürzt damit statt mit 600.
- `export function shasAus(text: string): string[]`: Hex-Token `/\b[0-9a-f]{7,40}\b/gi`, klein, ohne Doppelte, höchstens 8.
- `export const gleicheSha = (a: string, b: string) => a.startsWith(b) || b.startsWith(a)`
- `export const istReviewAuftrag = (text: string) => startetReview(text) || /\breview\b/i.test(text.split(/\r?\n/, 1)[0] ?? '')`
- `export function reviewStand(h: Hinweis | null, hg: ReviewHintergrund | null, runde: string[] | null): Mitglied['review']`:
  - mit `hg`: `{ stand: 'laeuft', shas: shasAus(hg.befehl) }`
  - sonst bei `h?.phase === 'review-laeuft'`: `laeuft` mit `shasAus(h.reviewBefehl ?? '')`
  - sonst bei `runde?.length`: `laeuft` mit `runde`
  - sonst bei `h?.phase === 'review' && h.reviewBefehl`: `empfohlen` mit dessen SHAs
  - sonst `undefined`. Hat das Ergebnis keine SHA, ebenfalls `undefined`.
  - `ReviewHintergrund` als Typ aus `../types` importieren.
- `export function reviewSchonDa(text: string, team: string, alle: Mitglied[], offen: Befehl[], jetzt: number): { name: string; sha: string } | null`:
  - `null`, wenn `!istReviewAuftrag(text)` oder `shasAus(text)` leer ist.
  - Sonst der erste Treffer: ein lebender Arbeiter des Teams mit `review`, dessen `stand === 'laeuft'` oder `stand === 'empfohlen' && auto === true` gilt und der eine gleiche SHA trägt. Danach ein liegender `Befehl` desselben Teams mit `istReviewAuftrag(b.text)` und gleicher SHA; als `name` dient dann der Name des Ziels aus `alle` (sonst `'?'`).
  - Felder defensiv lesen (`Array.isArray(m.review?.shas)`): Fremde Einträge dürfen nicht werfen.
- `export function hintergrundNach(alt: Hintergrund[], tasks: unknown, jetzt: number): Hintergrund[]`:
  - Ist `tasks` kein Array, ist das Ergebnis `[]`.
  - Je Element, das ein Objekt mit String-`id` ist und `type !== 'subagent'` hat: `seit` aus `alt` bei gleicher Id, sonst `jetzt`.
  - `was` wird `command ?? description ?? type`, Leerraum zusammengezogen, mit `kurz(…, 40)`.
  - Höchstens 5 Einträge.
- `export const hintergrundHaelt = (liste: readonly Hintergrund[] | undefined, jetzt: number) => Array.isArray(liste) && liste.some(h => typeof h?.seit === 'number' && jetzt - h.seit < HINTERGRUND_MAX_MS)`

**`zielWaehlen`:** Der Zweig `free` filtert zusätzlich `!m.agenten && !hintergrundHaelt(m.hintergrund, jetzt) && m.review?.stand !== 'laeuft'`.

**`teamZeile`, neuer Aufbau je lebendem Arbeiter:**

- **Zustand**, Reihenfolge der Prüfung:
  1. `!ruht`: `busy N min`, dahinter ` (order …)` nur bei `m.auftragLaeuft && m.auftrag`.
  2. `frage`: `idle, asks the person`.
  3. `agenten`: `idle, subagent working`.
  4. `hintergrundHaelt`: `idle, background: <was> N min`, bei mehreren ` (+k)`. `N` zählt ab dem ältesten haltenden `seit`.
  5. sonst `idle`.
- **Review:** dahinter, falls `m.review` mit SHAs: ` · review <erste SHA, 7 Zeichen> running`, ` · review … pending (auto)` bzw. ` · review … pending`.
- **Meldung:** nur in Ruhe wie heute, aber mit Zeit, wenn `typeof m.meldungAt === 'number'`: ` — reported 14:02: <60 Zeichen>`. Ohne Zeit bleibt ` — reported: …`.
- **„Orders pending“:** Der dortige `zustand(m).split(',')[0]` bleibt gültig.
- Die Warnung vor zwei Controllern steht weiter vorn, die Kürzung auf `TEAMZEILE_MAX` hinten.

**Köpfe**, Signatur `auftragKopf(team: string | null, modell: string, effort: string)`. `antwortKopf` behält seinen langen Text und tauscht nur den Absender:

| | ohne Teamnamen | mit Teamnamen |
|---|---|---|
| DE `auftragKopf` | `Auftrag vom Controller (jetzt ${modell} ${effort}):` | `Auftrag vom Controller „${team}“ (jetzt …):` |
| EN `auftragKopf` | `Order from the controller (now ${modell} ${effort}):` | `Order from the controller "${team}" (now …):` |
| DE `antwortKopf` | `Antwort vom Controller auf deine offene Frage (jetzt …). Er gibt …` | `Antwort vom Controller „${team}“ auf …` |
| EN `antwortKopf` | `Answer from the controller to your open question (now …). It passes …` | `Answer from the controller "${team}" to …` |

**Weitere Funktionen und Texte:**

- `export const teamName = (team: string): string | null`: Teil nach dem letzten `#`, leer ergibt `null`.
- `auftragText` ruft `…Kopf(teamName(b.team), modellName(b.modell), b.effort)`.
- Neuer Text `reviewSchon(name: string, sha: string)`:
  - DE: `Review von ${sha} läuft schon bei „${name}“ oder startet dort selbst: Auftrag nicht gesendet`
  - EN: `The review of ${sha} already runs at "${name}" or starts there by itself: order not sent`
- `teamHilfe`, Satz anhängen:
  - DE: `Die Teamzeile zeigt je Arbeiter Review, Subagent und Hintergrund-Befehl; einen Review-Auftrag für Commits, die schon geprüft werden, stellt das Panel nicht zu.`
  - EN: entsprechend.

### 3. `hooks/register.tsx`

**a) Neue Modulvariablen**, neben `frageSeit`:

- `let hintergrund: Hintergrund[] = []`
- `let rundeReview: string[] | null = null`
- `let auftragAktiv = false`

**b) `classic.Stop`**, neuer Hook im `register`, neben `turn.complete`:

```ts
// Background work the turn leaves running (2026-12-16, finding 5): only the main loop's
on('classic.Stop', async ($, e, next) => {
  if (e.agent_id === undefined) {
    hintergrund = hintergrundNach(hintergrund, e.background_tasks, Date.now())
    void mitgliedSchreiben($).catch(() => undefined)
  }
  return next(e)
}).catch(($, e, next) => next(e))
```

Er darf nichts blockieren und nichts umschreiben. Die Reihenfolge gegenüber `turn.complete` ist offen; beide schreiben den Eintrag, die Schreibkette ordnet.

**c) `ruhtGanz`:** Vor der Agentenprüfung kommt `if (hintergrundHaelt(hintergrund, Date.now())) return false`.

**d) Wiederherstellen nach einem Reload:**

- `frageZurueckholen` (1722) wird erweitert oder bekommt eine Schwester, aufgerufen an derselben Stelle (`session.start`, 2115).
- Ist `hintergrund` leer und trägt der eigene Eintrag `Array.isArray(ich.hintergrund)`, werden die gültigen Elemente übernommen (Felder prüfen).
- `session.end` mit `clear` setzt `hintergrund = []`, `rundeReview = null` und `auftragAktiv = false`.

**e) `mitgliedSchreibenJetzt` (1626–1663):**

- **`teil`:** Er erlaubt zusätzlich `meldungAt`. Beim Übernehmen aus `alt` gehen `meldung` und `meldungAt` zusammen, und keins von beiden kommt mit, wenn `teil?.auftrag` gesetzt ist.
- **`ruht`:** Ist `ruht` wahr, wird `auftragAktiv = false` gesetzt, bevor der Eintrag gebaut wird.
- **Neu im Eintrag**, jedes Mal frisch berechnet und nie aus `alt` übernommen; leere oder falsche Werte entfallen:
  - `auto: await read($, auto).catch(() => false)`
  - `review` aus `reviewStand(await read($, hinweis).catch(() => null), await read($, reviewHintergrund).catch(() => null), rundeReview)`
  - `agenten` aus `andereAgenten(await laufendeAgenten($), reviewHintergrund-Wert)`, nur wenn wahr
  - `hintergrund`, nur wenn nicht leer
  - `auftragLaeuft: true` nur bei `auftragAktiv`

**f) Auftrag läuft:**

- In `auftragAusfuehren` (2008) wird direkt vor `mitgliedSchreiben($, { auftrag: … })` `auftragAktiv = true` gesetzt.
- Bei `r.drop !== undefined` (2011) und im `catch` wird `auftragAktiv = false` gesetzt.
- `meldungOffen` entfällt überall (1550, 2009, 2012, 2179, 2312–2313).

**g) Meldung an jedem Turn-Ende:** In `turn.complete` (Hauptschleife) gilt `const gemeldet = e.reason === 'answer' ? kernzeile(e.answer) : ''`. Am Ende (2398) folgt `mitgliedSchreiben($, gemeldet ? { meldung: gemeldet, meldungAt: Date.now() } : undefined)`. Davor kommt `rundeReview = null`.

**h) Review per Auftrag:**

- In `prompt.submit`, im Zweig `startetReview(e.text, …)` (2262) und auch bei `startetParallelReview`: `rundeReview = shasAus(e.text)`, leer ergibt `null`.
- Der parallele Fall steht danach ohnehin in `reviewHintergrund`.

**i) Controller, Zustellen** (`auftraegeZustellen`, Schleife 1766):

- Nach der Antwort-Prüfung und vor `zielWaehlen`:
  `const schon = reviewSchonDa(a.text, ich.team, alle, await befehleLesen($), jetzt)`.
- Ist `schon` gesetzt: `$.ui.toast(t.reviewSchon(schon.name, schon.sha.slice(0, 7)))` und `continue`.
- `belegt` liest die Befehle schon in der Schleife. Diese Lesung wiederverwenden, kein zweiter Store-Lauf.

**j) Kopf:** `vonName` bleibt im `Befehl`. Die Wartezeile (2695, 2753) bleibt unverändert.

### 4. Regeln und Doku

- **`CLAUDE.md` (may-kit, die globale Regeldatei), §3c:**
  - Neuer Punkt nach „Reports and questions“:
    > **Reviews.** A worker in auto mode starts the review of its own REVIEW RECOMMENDATION; the team line shows it (`review <sha> pending (auto)`, `review <sha> running`). Send no review order for those commits, to that worker or another: order only work no worker has under way. The panel does not deliver a review order for commits a worker of the team already reviews or is about to start.
  - Im Punkt „Reports and questions“ ergänzen: „its latest closing line (with the time it came) and its state stand in the team line“.
- **`README.md`**, Abschnitt Controller/Arbeiter (Zeile 124 ff.), ein Satz: Die Teamzeile zeigt Review, Subagent, Hintergrund-Befehl und die letzte Meldung mit Uhrzeit. Ein Hintergrund-Befehl hält neue Aufträge bis zu 20 min an.
- **`.claude-plugin/plugin.json`:** Version wie unter „Reihenfolge“.
- **Befund-Notiz** `2026-12-15-controller-befunde.md`: In der Übersicht verweisen die Zeilen 2–5 auf diesen Plan, im Commit dieses PR. Liegt die Notiz bei Baubeginn noch nicht auf `main`, weil PR #3 offen ist, unterbleibt das und steht im PR-Text.

## Tests

**`tests/team.test.ts` (rein):**

- **Köpfe:**
  - `auftragText` DE/EN mit `team: 'c:/repo#'` ergibt `Auftrag vom Controller (jetzt Sonnet high):` und `Order from the controller (now Opus xhigh):`.
  - Mit `team: 'c:/repo#planner'` steht der Name in Anführungszeichen.
  - `antwortKopf` entsprechend.
  - Bestehende Erwartungen in Zeilen 297–307 anpassen.
- **`shasAus`, `gleicheSha`:**
  - Groß- und Kleinschreibung, Doppelte, höchstens 8.
  - Präfix in beide Richtungen.
  - Kein Token unter 7 Zeichen.
- **`istReviewAuftrag`:**
  - Wahr für `Start review: commits …` und für `Review von abc1234 …` in der ersten Zeile.
  - Falsch für `Implement stage 3.\nThen the review …`.
- **`reviewStand`:**
  - Die vier Zweige.
  - Ohne SHA ergibt `undefined`.
  - `hg` geht vor `h`.
- **`reviewSchonDa`:**
  - Ein Arbeiter mit `laeuft` sperrt, auch für einen anderen Ziel-Arbeiter.
  - `empfohlen` mit `auto: true` sperrt, mit `auto: false` nicht.
  - Ein toter Arbeiter sperrt nicht, ein anderes Team auch nicht.
  - Ein liegender Review-Befehl mit gleicher SHA sperrt.
  - Ein Auftrag ohne Review-Wort oder ohne SHA ergibt `null`.
  - Kaputte Felder werfen nicht.
- **`hintergrundNach`, `hintergrundHaelt`:**
  - `seit` bleibt bei gleicher Id, ist neu bei neuer Id.
  - `subagent` fällt weg.
  - `was` nimmt erst `command`, dann `description`, dann `type`; 40 Zeichen.
  - Höchstens 5.
  - Ein Nicht-Array ergibt `[]`.
  - `hintergrundHaelt` ist wahr unter 20 min, falsch ab 20 min und bei `undefined`.
- **`zielWaehlen('free', …)`:** Arbeiter mit `agenten`, haltendem `hintergrund` oder laufendem Review werden übersprungen.
- **`teamZeile`:**
  - `busy` mit `auftragLaeuft` zeigt `(order …)`, ohne den Merker nicht. Den bestehenden Test (311–322) um `auftragLaeuft: true` ergänzen.
  - `idle, subagent working`.
  - `idle, background: npm run dev 5 min`, mit `(+1)` bei zweien.
  - Ein Hintergrund-Befehl älter als 20 min ergibt `idle`.
  - Die drei Review-Formen.
  - `reported HH:MM:` mit `meldungAt`, per Regex `/reported \d\d:\d\d: Done/`. `uhr` nutzt die lokale Zeit.
  - Zehn Arbeiter mit allen Feldern ergeben höchstens `TEAMZEILE_MAX`. Die bestehenden 600er-Tests auf die Konstante umstellen.

**`tests/zeile.test.tsx` (Panel, Hilfen `arbeiterBuehne`, `teamBuehne`, `BEFEHL`, `agentenSetzen`, `mock.clock`):**

- **Hintergrund-Befehl hält:**
  - Arbeiter in Ruhe nach einem Turn, dann `$.classic.Stop({ stop_hook_active: false, background_tasks: [{ id: 't1', type: 'shell', status: 'running', description: 'wait for lock', command: 'until …' }] })`.
  - `befehl:w-1` liegt. Nach `pollen` ist nichts ausgeführt, und der Eintrag trägt `hintergrund`.
  - Danach `classic.Stop` mit `background_tasks: []`: Der Auftrag läuft.
- **Obergrenze:** Gleicher Aufbau, Uhr 20 min vor: Der Auftrag läuft trotz des Tasks.
- **Subagent-Task im Stop hält nicht:** `type: 'subagent'` allein hält nicht. Das deckt `agent.list` ab.
- **Meldung an jedem Turn-Ende:** Ein Turn ohne Auftrag mit Antwort `**Done:** x` schreibt `meldung: 'Done: x'` und `meldungAt`.
- **Auftrag läuft:** Während des Auftrags-Turns steht `auftragLaeuft: true` im Eintrag. Nach dem Ende und in Ruhe fehlt es, und `auftrag` bleibt.
- **Review-Stand im Eintrag:**
  - Eine Antwort mit REVIEW RECOMMENDATION bei Auto aus ergibt `review: { stand: 'empfohlen', shas: ['3f2a1b9'] }` und `auto: false`.
  - Ein `Start review: commits 3f2a1b9 …` per Prompt ohne Empfehlung ergibt `laeuft` während des Turns, danach entfällt das Feld.
- **Controller sperrt doppeltes Review:**
  - Auto an, Arbeiter „2“ mit `review: { stand: 'laeuft', shas: ['2b3c729c3'] }`.
  - Antwort `WORKER ORDER → 7 · Opus high` mit Text `Start review: commits 2b3c729, …`.
  - Erwartet: Kein `befehl:w7`, ein Toast mit `2b3c729` und „2“.
  - Gegenprobe: Mit `stand: 'empfohlen'` und `auto: false` bei „7“ selbst wird zugestellt.
- **Köpfe:** Die bestehenden Erwartungen (1906–1907, 1998) gehen auf `Order from the controller (now Sonnet high):` bzw. `Answer from the controller to your open question (now Sonnet high). `.

## Randfälle

- **Ältere Panels im selben Store:** Die neuen Felder fehlen, die Teamzeile zeigt dann wie heute, und `reviewSchonDa` greift nicht. Ein neues Panel liest alte Einträge, ein altes neue: Alle Felder sind zusätzlich, `meldung` bleibt String.
- **`classic.Stop` feuert bei einem Abbruch nicht** (vermutlich): Die Liste bleibt vom vorigen Turn. Nach einem Abbruch hält `abgebrochen` Aufträge ohnehin. Der nächste Turn aktualisiert sie.
- **Ein Hintergrund-Befehl endet ohne Benachrichtigung** (die Person beendet ihn von Hand): Er hält höchstens 20 min ab dem ersten Sehen.
- **Dev-Server im Hintergrund:** Er hält einmal bis zu 20 min, danach nicht mehr. Die Teamzeile zeigt ihn nur, solange er hält.
- **Reload während eines Hintergrund-Befehls:** Die Liste kommt aus dem eigenen Eintrag zurück, `seit` bleibt.
- **Review-Empfehlung, deren Auto-Start gehalten wurde** (Person tippte in den Turn): Der Stand bleibt `empfohlen` mit Auto. Ein Review-Auftrag des Controllers wird nicht zugestellt, der Toast nennt den Arbeiter, dort startet die Person per Knopf. Das ist gewollt: Dort liegt der Review schon an.
- **Parallel-Review im Hintergrund:** `reviewHintergrund` ergibt `laeuft`. `agenten` zählt den Reviewer nicht, `andereAgenten` wie heute. `free` wählt den Arbeiter nicht.
- **Controller mit Auto aus („Aufträge senden“):** Dieselbe Sperre gilt beim Knopf, denn `auftraegeZustellen` ist der gemeinsame Weg.
- **Zwei Review-Blöcke derselben SHA in einer Antwort:** Der zweite findet den ersten als liegenden Befehl und wird nicht zugestellt.

## Risiken

- **`classic.Stop` ist eine neue Schnittstelle des Panels.** Wirft der Hook, fängt `.catch` ihn, und `next(e)` läuft immer. Er schreibt nur Modulzustand und den eigenen Eintrag. Ein Fehler darin hält keinen Turn an.
- **Falsche Sperre eines Review-Auftrags:** Treffen kann sie nur Aufträge, deren erste Zeile „review“ enthält und deren SHA bei einem Arbeiter ansteht. Der Toast nennt beides, der Controller kann umformulieren oder den Arbeiter nennen.
- **Mehr Store-Schreiben:** Je Turn-Ende kommt ein Schreiben aus `classic.Stop` dazu, die Schreibkette ordnet es. Dazu kommt je Schreiben ein `$.agent.list()`.
- **Längere Teamzeile:** Bis 800 Zeichen je Prompt im Kontext des Controllers.

## Verifikation (Gerät, nach Merge, Pull und Installation nach `INSTALL.md`)

1. Controller und zwei Arbeiter, Auto an. „1“ beendet eine Etappe mit REVIEW RECOMMENDATION. Die Teamzeile des Controllers zeigt `review … running`. Ein Review-Auftrag des Controllers für dieselbe SHA an „2“ wird nicht zugestellt, ein Toast erscheint.
2. „1“ startet `Bash` mit `run_in_background` (`sleep 300`) und endet. Die Teamzeile zeigt `idle, background: sleep 300 …`. Ein Auftrag an „1“ wartet, bis der Befehl endet.
3. Ein Auftrag kommt an mit dem Kopf „Auftrag vom Controller (jetzt …)“.
4. Eine Eingabe im Tab „1“ ohne Auftrag: Die Teamzeile zeigt `reported HH:MM: …` mit der neuen Kernzeile. Der alte Auftrag erscheint nicht mehr bei „busy“.

**Next:** erst `/compact`, dann `/model` → Sonnet, Effort high. Der Plan legt Felder, Funktionen, Texte und Tests fest. Danach folgt ein Opus-Review, weil der Plan Zustand über Prozessgrenzen und eine neue Engine-Schnittstelle (`classic.Stop`) einführt.
