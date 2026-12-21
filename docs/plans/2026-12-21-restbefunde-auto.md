> Teilplan „Auto-Modus“ zu `docs/plans/2026-12-21-restbefunde.md`. Wo dieser Teilplan und der Hauptplan sich widersprechen, gilt der Hauptplan (Spuren, Dateibesitz, Commit-Zuschnitt, Version, Doku, `CLAUDE.md`). Die Rückfragen am Ende sind im Hauptplan entschieden.

# Plan: Ablauf des Panels – Auto-Modus, Modellwechsel, Pause (Stand `c4999bb`)

- **Grundlage:** `docs/reviews/2026-12-21-gesamtreview.md` (Abschnitt A, Top 6 und 8, R9, C12), CLAUDE.md §3 „Mechanics“ und §3a, die feste Entscheidung zu R1/A4 und der neue Befund N1.
- **Zeilen:** Sie beziehen sich auf `c4999bb`.
- **Umsetzung:** Sonnet high, danach Opus-Review über alle Commits (Nebenläufigkeit, Zustandsfluss).
- **Prüfen je Commit:**
  - `claude plugin test mods/may-kit-panel`, ungefähr 30 s
  - `claude plugin validate mods/may-kit-panel`
  - Gegenprobe: Jeder neue Test scheitert auf `c4999bb`.
- **Nicht in diesem Plan:** A2, A3, A7, A15 (Update-Planer), C1–C11, K4, K5.

## 1. Übersicht

| Nr | Stand | Änderung |
|---|---|---|
| N1 | bestätigt, 6 Verläufe (8.12.–21.12.), alle per Compact-Knopf | Der Knopf schickt „weiter“ nur ohne Frage und nur, wenn seit dem Druck niemand schrieb. Ein Folgeauftrag des Panels, den eine neue Nachricht überholt hat, wird beim Eintreten verworfen. |
| A1 | am Code bestätigt, Auslöser vermutet | Das Rundenende liest nur die Nachrichten nach der UUID, die bei `turn.start` gemerkt wurde. |
| A4 | bestätigt | `eskalationsZiel`: Ein gemerktes Modell ab Opus-Rang (Fable eingeschlossen) gilt genau. Darunter oder ohne gemerktes Modell geht es auf Opus xhigh. Auf Opus-Rang ohne gemerktes Modell entscheidet die Person. |
| A5 | bestätigt | Eine Pause zwischen `/model` und Auftrag merkt den Rest der Kette mit dem Umsetzungsauftrag. Nach der Pause läuft genau dieser Rest. |
| A6 | vermutet (Engine) | `/compact` gilt als gescheitert, wenn die Engine Abbruch oder einen nicht beendeten Start meldet. Ohne Signal gilt das bisherige Verhalten. |
| A8 | bestätigt, das Fenster ist ein `await` breit | Die Kette vergleicht mit dem Stand vom Anfang des Rundenende-Handlers. Die Lesezugriffe stehen vor den Prüfungen. |
| A9 | bestätigt | `pauseBeginnt` merkt den Chat nicht, wenn die Person während `agent.list()` schrieb. |
| A10 | bestätigt | Ein Prompt der Person, der die Pause zuerst liest, macht den Chat sofort zu ihrem. Der verzögerte Pausenauftrag prüft vor dem Senden noch einmal. |
| A11 | bestätigt | Esc (`reason: 'aborted'`) gilt während der Pause als Eingriff. |
| A12 | bestätigt | Scheitert das Senden bei der Übernahme, wird sie zurückgerollt. „Store busy“ bekommt einen eigenen Toast. |
| A13 | bestätigt | Die Sperre von Compact und Modellwechsel hält bis zum Ende des Schritts, höchstens 10 min. |
| A14 | bestätigt | Ein überholter Lesevorgang schreibt die Pause-Anzeige nicht mehr. |
| A16 | bestätigt | Beide Protokolle schreiben über das versionierte `speicherAendern`. |
| A17 | bestätigt | Der `/compact`-Befehl bekommt eine Frist von 10 min, `verdichtung` einen Ablauf. |
| A18 | bestätigt | Der erste Wechsel merkt immer das Modell davor. Gelöscht wird es nur durch ↺ oder einen Wechsel, der genau darauf landet. |
| A19 | teils bestätigt (Ganzlesen am Rundenende), Wirkung vermutet | Das Rundenende liest nur einen Bereich. Die Kontextzeilen werden parallel gelesen. `modellwahl` wird nur geschrieben, wenn es gesetzt ist. |
| R9 | bestätigt (50 Einträge = 10:54–16:28 heute) | `PROTOKOLL_MAX` 500, Einträge höchstens 14 Tage alt. |
| C12 | bestätigt (557 Zeichen) | Die Kontextzeile nennt Modell, Effort, Schalter und einen Verweis auf §3/§3a. |

## 2. Befunde

### 2.0 Gemeinsame Bausteine

**kern.ts** (rein, mit Tests):
- `OPUS_XHIGH: Vorher = { modell: 'opus', effort: 'xhigh' }`
- `gleichesModell(a: Vorher, b: Vorher)` vergleicht `modellKurz(a.modell) === modellKurz(b.modell)`.
- `eskalationsZiel`, `vorherBeimWechsel`, `vorherNachWechsel` (A4, A18)
- `auftragUeberholt` (N1)
- `verdichtungGelungen` (A6)
- AutoSchritt bekommt die Variante `{ art: 'auftrag'; text: string }` (A5).
- `gehtWeiter(antwort, wechselOffen, schluss = '')` (N1)

**register.tsx:**
- `knopfHalt`, `folgeAuftrag` und `eigenerAuftrag` (N1)
- `letzteFrage` (N1)
- `speicherAendern` (A16, A12)
- `mitZeit` (A17)
- `pauseKetteMerken` (A5)
- `abbruchDurchPerson` (A11)
- `rundeAbMerken` (A1)
- `kontextZeilen` (A19)

**Texte, DE und EN** (`EN: typeof DE` erzwingt beide Sprachen):
- Neu: `folgeNichtGesendet`, `auftragUeberholt`, `knopfWartet`, `verdichtungAbgebrochen`, `verdichtungZeit`, `uebergabeNichtGespeichert(g)`
- Geändert: `tipp.compact`

### N1 – „weiter“ nach einer Frage oder hinter einer neuen Nachricht

**Beleg** (Verläufe unter `~/.claude/projects`):
- **Fehlende Fragenprüfung:**
  - 98531909: Die Antwort um 14:50 endet mit „Soll ich damit anfangen?“ und einem Compact-Hinweis. Um 14:54:35.3 schaltet die Person Auto ein, 0,7 s später kommt `/compact` vom Panel, um 14:55:40 „Komprimiert. Weiter…“.
  - Gleiches Muster: 4c476bfe (20.12.), 7d8b1cbc (10.12., zweimal, Auto aus), fe9a9526 (8.12.).
  - Auto-Ketten (Compact 0,6 s nach Rundenende) sandten „weiter“ nur ohne Frage.
- **Wartendes Senden ohne Halt:**
  - 57cff503: Um 11:28:38 drückt die Person den Knopf und `/compact` startet. Um 11:28:47 tippt sie während der Komprimierung „ja, mach das!“.
  - Ihre Runde läuft bis 11:34:02, ab 11:33:36 mit Kontowechsel-Pause. 0,2 s danach geht „Komprimiert. Weiter…“ hinaus.
  - Grund: register.tsx:3017 übergibt kein `halt`, und `$.prompt.submit` ohne `wait:false` wartet auf Leerlauf (Engine-Doku: „absent or true, it waits for idle“).

**Änderung:**
1. **kern.ts `gehtWeiter`** (758): `compactAus(antwort) !== null && !wechselOffen && modellAus(antwort) === null && !offeneFrage(antwort) && !offeneFrage(schluss)`. Im Doc-Kommentar CLAUDE.md §3 nennen: „after a compaction no order to continue follows“.
2. **register.tsx `compactDruecken`** (3003-3018):
   - Die Nachrichten einmal lesen: `const msgs = await $.session.messages().catch(() => null)`.
   - Daraus `antwort = antwortDerRunde(msgs)` und `rundeText = textDerRunde(msgs)`, beide `''`, wenn kein Array kommt.
   - `nachParallel` bekommt zusätzlich `&& !offeneFrage(rundeText)`.
   - Aufruf: `komprimieren($, befehl, s, spr, gehtWeiter(antwort, wahl !== null, rundeText) || nachParallel, knopfHalt($, spr))`.
   - Gilt `compactAus(antwort) !== null && (offeneFrage(antwort) || offeneFrage(rundeText))`, dann Toast `knopfWartet`.
3. **Neue Funktion `knopfHalt($, spr): Halt`** (hinter `pauseFolge`, ungefähr Zeile 906):
   - Sie merkt `personBei` und `andereBei` beim Druck.
   - Sie liefert `true`, sobald sich einer der beiden Werte geändert hat, und zeigt dann einmal den Toast `folgeNichtGesendet`.
   - `modellDruecken` (3032) übergibt ebenfalls `knopfHalt($, spr)`. Wie bei Auto stoppt ein Prompt der Person dann schon vor `/model`.
4. **Wächter beim Eintreten** (`folgeAuftrag`):
   - Modulvariable `eigenerAuftrag: { text: string; person: number; andere: number } | null`.
   - `async function folgeAuftrag($, text, spr): Promise<boolean>`:
     - Sie setzt die Marke mit dem aktuellen `personBei` und `andereBei` und ruft `$.prompt.submit({ text, asUser: true })` auf.
     - Bei `drop` zeigt sie `nichtGesendet` als Toast, außer der Drop ist der eigene `auftragUeberholt`.
     - Im `finally` gibt sie die Marke frei, wenn es noch ihre ist.
     - Sie liefert `true`, wenn der Auftrag eingetreten ist.
   - Sie ersetzt das direkte `submit` in `komprimieren` (632), `modellWechseln` (706) und im Eskalations-Zweig von `autoAusfuehren` (1013). Sie gilt auch für den neuen Schritt `auftrag`.
   - Im `prompt.submit`-Hook, direkt nach dem Pausenblock (nach 2749):

     ```ts
     if (eigen && eigenerAuftrag && e.text === eigenerAuftrag.text && auftragUeberholt(eigenerAuftrag, { person: personBei, andere: andereBei, pauseFremd: pauseAn && !pauseUebernommen })) {
       eigenerAuftrag = null
       return { drop: TEXTE[spr].auftragUeberholt }
     }
     ```

   - kern.ts: `auftragUeberholt(m, j) = j.person !== m.person || j.andere !== m.andere || j.pauseFremd`.
5. **Pause während einer Komprimierung:**
   - Modulvariable `letzteFrage = false`.
   - In `turn.complete` (Hauptschleife, nach dem Lesen der Runde): Wenn `!verdichtungLaeuft()` und `e.reason === 'answer'`, dann `letzteFrage = offeneFrage(antwort) || offeneFrage(e.answer)`.
   - Bei `/clear` wird `letzteFrage = false`.
   - `weiterMachen` (1480) prüft `offeneFrage(text) || letzteFrage`.
   - `komprimieren`: Lief die Komprimierung mit `weiter === false`, dann `if (pausiert && !pausiert.plan) pausiert = null` und `weiterNachRunde = null`. Die Person entscheidet nach der Pause.
6. **Texte:** `tipp.compact` bekommt den Zusatz „…, außer die Antwort fragt dich etwas.“ (EN „…, unless the answer asks you something.“).
   - `folgeNichtGesendet`: „Kein Weiter-Auftrag: inzwischen kam eine neue Nachricht“
   - `auftragUeberholt`: „Auftrag des Panels verworfen: inzwischen kam eine neue Nachricht oder die Pause“
   - `knopfWartet`: „Komprimiere; danach wartet der Chat auf deine Antwort“

**Grenzfälle:**
- Wann die Engine `prompt.submit` für einen wartenden Prompt auslöst, ist vermutet.
  - Feuert der Hook beim Tippen bzw. beim Aufruf: Punkt 3 fängt 57cff503.
  - Feuert er beim Eintreten: Punkt 4 fängt es.
  - Nur ein gemischtes Modell bliebe offen (siehe Risiken).
- `textDerRunde` liest auch Zwischentexte. Eine rhetorische Frage dort hält nur das „weiter“ zurück; komprimiert wird trotzdem.
- Ein Knopfdruck während der Pause: Die Sperre aus A13 macht ihn zum Schritt der Person, der Wächter lässt ihn durch.

**Tests:**
- **hinweis**, bestehender Test „the compact button goes on…“ (281) ergänzen:
  - `gehtWeiter('**Open:** Soll ich damit anfangen?\n\n' + COMPACT, false)` ergibt `false`.
  - `gehtWeiter(COMPACT, false, 'Shall I push?')` ergibt `false`.
  - `gehtWeiter(COMPACT, false, 'Stage done.')` ergibt `true`.
  - `gehtWeiter(COMPACT + '\n\n**Open:** device test pending.', false)` ergibt `true`.
- **hinweis**, `auftragUeberholt (N1)`: gleiche Werte ergeben `false`; geändertes `person`, geändertes `andere` oder `pauseFremd` ergeben jeweils `true`.
- **zeile**, `Compact by hand after an answer that asks: it compacts and sends no order to go on (N1)`:
  - Aufbau: `autoBuehne(off)`, `session.compact` zählt mit.
  - Antwort: Frage plus Compact-Hinweis. Ablauf: Person, Beginn und Ende von t1, dann Druck auf `compact`.
  - Erwartung: `verdichtet === 1`, `vomPlugin` gleich `[]`, Toast enthält „waits for your answer“.
  - Gegenprobe ohne Frage: `[WEITER_AUFTRAG]`.
- **zeile**, `Compact by hand: a prompt typed during the compaction holds the order to go on (N1)`:
  - Aufbau: `session.compact` wartet auf ein Tor. Druck ohne `await`, dann `b.person('ja, mach das!')`, dann das Tor öffnen.
  - Erwartung: `WEITER_AUFTRAG` fehlt in `vomPlugin`, Toast „No order to go on“.
- **zeile**, `pause during auto mode's compaction of an answer that asks: nothing goes on after the pause (N1)`:
  - Aufbau: Auto an, Frage plus Hinweis, Tor auf `session.compact`.
  - Ablauf: Während das Tor zu ist, Pause an und pollen. Tor öffnen, `antwortSetzen('Summary.')`, Pause aus, pollen.
  - Erwartung: `vomPlugin` gleich `[]`.

### A1 – Rundengrenze per UUID

- **Ort:** register.tsx `rundeLesen` (535-539), `turn.start` (2637-2648), `turn.complete` (2809).
- **Bestätigt:** Die Grenze ist die letzte Nutzer-Nachricht mit Text. `session.messages()` lässt Meta-Nachrichten aus (Kommentar 1840-1842). Das Problem ist für `WORKER ORDER` mit `verteiltBis` gelöst, für Auto nicht.

**Änderung:**
- Neue Modulvariablen hinter `endeFolge` (1775): `let rundeAbUuid: string | null = null` und `let rundeAbNr = 0`.
- `async function rundeAbMerken($)`:

  ```ts
  const nr = ++rundeAbNr
  rundeAbUuid = null
  const u = await letzteUuid($)
  if (nr === rundeAbNr) rundeAbUuid = u
  ```

- `turn.start` (Hauptschleife): `await Promise.all([pauseLesen($).catch(…), rundeAbMerken($).catch(…)])`.
- `rundeLesen($, ab: string | null, schluss: string)`:
  - Mit `ab !== null`: `const neu = await mitFrist($, () => $.session.messages({ after: ab }))`.
    - Kommt ein Array: `r = antwortDerRunde(neu, false)` und `{ antwort: r, inRunde: r }`.
    - Sonst (Marke weg, also Komprimierung oder Rewind in der Runde, oder langsam): `{ antwort: schluss, inRunde: schluss }`.
  - Mit `ab === null`: wie bisher, aber mit `$.session.messages({ last: 400 }).catch(() => $.session.messages())` (A19).
- `turn.complete`: `const ab = rundeAbUuid` als erste Zeile im Hauptschleifen-Zweig, vor jedem `await`. Aufruf `rundeLesen($, ab, e.reason === 'answer' ? e.answer : '')`.
- `session.end` (clear): `rundeAbUuid = null; rundeAbNr++`.

**Grenzfälle:**
- Ein Host ohne UUIDs fällt auf den alten Weg zurück.
- Ein in die Runde getippter Prompt liegt im Bereich; `antwortDerRunde` hält dort an wie bisher.
- Eine Runde ohne Text liefert `''`. `nachAntwort` behält dann den alten Stand, Auto meldet `leer` oder `nichts`.
- Ob die Meldung eines Subagenten als Meta gilt, ist vermutet. Der Bereich hält in beiden Fällen.

**Tests (zeile):**
- `auto mode: a turn begun by a notification reads only its own messages, not the hint of the turn before (A1)`:
  - `zeilenSetzen([u1 'go'])`, Person, `beginn('t1')`, a1 (COMPACT) anhängen.
  - Ein Agent läuft, `ende('t1')` ergibt den Toast `agenten`.
  - Agenten leer, Meta-Meldung (`task-notification`), `beginn('t2')`, a2 „Three tests red, looking into it.“ anhängen, `ende('t2')`, `warten()`.
  - Erwartung: keine Komprimierung, `vomPlugin` gleich `[]`.
- `when the turn's mark is gone, only the closing text counts (A1)`:
  - Nach `beginn` die `zeilen` ersetzen, die Marke fehlt also.
  - `antwort` (e.answer) ist COMPACT. Erwartung: Auto komprimiert. Ist `e.answer` nur Text, passiert nichts.

### A4 und A18 – genaues Modell für ↺ und Eskalation

- **Ort:**
  - kern.ts `modellStufe` (515, bleibt unverändert, Fable gleich Opus) und `autoSchritte` (896, 902).
  - register.tsx `modellSetzen` (733, 744-747), `modellZuruecksetzen` (842), `turn.complete` (2846).
- **Bestätigt:**
  - Ohne `vorher` erzeugt die Eskalation keinen Schritt (896), der Toast „nichts“ ist dann falsch.
  - `bisAuf` löscht ein gemerktes Fable bei einem Wechsel auf Opus.
  - Ein unbekannter Name hat Stufe 0: Er wird nie gemerkt (733) und bei jedem Wechsel gelöscht (745).
  - Ein erster Wechsel nach oben merkt nichts; das widerspricht A18.

**Änderung, kern.ts:**

```ts
export function eskalationsZiel(vorher: Vorher | null, jetzt: Vorher | null): Vorher | null {
  const ziel = vorher !== null ? (modellStufe(vorher.modell) >= 3 ? vorher : OPUS_XHIGH)
    : jetzt !== null && modellStufe(jetzt.modell) < 3 ? OPUS_XHIGH : null
  if (ziel === null || (jetzt !== null && gleichesModell(ziel, jetzt) && ziel.effort === jetzt.effort)) return null
  return ziel
}
export function vorherBeimWechsel(gemerkt: Vorher | null, vorWechsel: Vorher | null, ziel: Vorher): Vorher | null {
  if (gemerkt !== null || vorWechsel === null) return null
  return gleichesModell(vorWechsel, ziel) && vorWechsel.effort === ziel.effort ? null : vorWechsel
}
export function vorherNachWechsel(gemerkt: Vorher | null, jetzt: Vorher): Vorher | null {
  if (gemerkt === null) return null
  const effortGleich = gemerkt.effort === null || jetzt.effort === null || gemerkt.effort === jetzt.effort
  return gleichesModell(gemerkt, jetzt) && effortGleich ? null : gemerkt
}
```

- `AutoLage` bekommt `jetzt?: Vorher | null` (das laufende Modell).
- In `autoSchritte`:

  ```ts
  const ziel = eskalation ? eskalationsZiel(l.vorher, l.jetzt ?? null) : null
  const hoch = ziel !== null && !l.agentenLaufen ? ziel : null
  // Rückgabe im Eskalationszweig:
  return { schritte, wartet: ziel !== null && l.agentenLaufen ? 'agenten' : null }
  ```

- Den Kommentar zu 893-895 neu schreiben.

**Änderung, register.tsx:**
- `modellSetzen`:
  - Zeile 733 ersetzen durch `const neu = vorherBeimWechsel(await read($, vorher).catch(() => null), vorWechsel ?? null, { modell: wahl.modell, effort: wahl.effort })` und `const gemerkt = neu !== null ? await vorherMerken($, neu) : false`.
  - Den Block 742-747 entfernen.
  - Nach dem Effort-Block (vor 761) einfügen: `await update($, vorher, v => vorherNachWechsel(v, { modell: wahl.modell, effort: zuletzt?.effort ?? null })).catch(() => undefined)`.
  - Kommentare 728-733 anpassen: Der erste Wechsel merkt in jeder Richtung (A18). Hinauf führt nur `eskalationsZiel`.
- `modellZuruecksetzen` (842): `update($, vorher, w => (w !== null && gleichesModell(w, v) && w.effort === v.effort ? null : w))`. Eine Eskalation auf Opus xhigh lässt so ein gemerktes Sonnet stehen; ↺ löscht.
- `turn.complete`: `jetzt = await laufendLesen($).catch(() => null)` und `gemerkt = await read($, vorher).catch(() => null)` nach `rundeLesen` lesen, also vor den Auto-Prüfungen (siehe A8). Dann `autoSchritte({ …, vorher: gemerkt, jetzt })`.

**Grenzfälle:**
- Der unbekannte Name bleibt für ↺ erhalten. Die Eskalation behandelt ihn als „unter Opus“ und geht auf Opus xhigh.
- Ist `jetzt` nicht lesbar und kein Modell gemerkt, gibt es keinen Schritt (Toast „nichts“).
- Opus high eskaliert mit gemerktem Opus xhigh auf Opus xhigh, wie bisher.
- Ein Arbeiter (Auftragspfad 2439) nutzt dasselbe `modellSetzen`. Er merkt also beim ersten Auftrag sein Ausgangsmodell, wie bisher beim Wechsel nach unten.

**Tests (hinweis):**
- `eskalationsZiel (A4)`:

  | `vorher` | `jetzt` | Ergebnis |
  |---|---|---|
  | `null` | sonnet high | `OPUS_XHIGH` |
  | `null` | claude-haiku-5-5 medium | `OPUS_XHIGH` |
  | `null` | mystery-1 high | `OPUS_XHIGH` |
  | `null` | claude-opus-5-5 high | `null` |
  | `null` | claude-fable-5-2 high | `null` |
  | `null` | `null` | `null` |
  | claude-fable-5-2 xhigh | sonnet high | Fable xhigh, genau |
  | sonnet high | haiku medium | `OPUS_XHIGH` |
  | mystery high | sonnet high | `OPUS_XHIGH` |
  | opus xhigh | opus xhigh | `null` |
  | opus xhigh | opus high | opus xhigh |

- `vorherBeimWechsel / vorherNachWechsel (A18)`:
  - Erster Wechsel nach oben von Sonnet high auf Opus xhigh merkt Sonnet high.
  - Ein zweiter Wechsel überschreibt nichts.
  - Landen auf Sonnet high löscht.
  - Fable xhigh bleibt über Sonnet und dann Opus xhigh gemerkt.
  - `mystery-7` bleibt gemerkt.
  - Gleiches Modell mit gleichem Effort merkt nichts.
  - Gemerkter Effort `null` und Landen auf dasselbe Modell löscht.
- Anpassen 1106-1125:
  - Fall `hoch` erwartet jetzt `opusHigh` statt `null`.
  - Fall `fable` erwartet `opusHigh`.
  - Neuer Fall: gemerkt `{claude-opus-5-5, xhigh}` plus `PLANUNG` ergibt `null`.
- 1129-1138 umbenennen in `a first switch up saves the model before it; an escalation from it goes to Opus xhigh (A18)`:
  - `a.vorher()` gleich `{claude-sonnet-5-5, high}`.
  - `autoSchritte(lage(ESK, { vorher: a.vorher(), jetzt: SONNET_HIGH })).schritte[0]` gleich `{ art: 'zurueck', auf: OPUS_XHIGH }`.
- `an escalation without a saved model (A4)`:
  - `jetzt` Sonnet ergibt `['zurueck','eskalation']` mit `OPUS_XHIGH`.
  - `jetzt` Opus oder Fable ergibt `[]`.
  - Mit `agentenLaufen` ergibt es `wartet: 'agenten'`.
- `autoAttrappe`: Eskalation mit `vorher` gleich `jetzt` gleich Sonnet high führt `/model opus`, `/effort xhigh` und `submit` aus. `a.vorher()` bleibt Sonnet high.
- zeile 254-323 bleiben grün.

### A5 – Pause nach `/model` verwirft den Auftrag

- **Ort:** register.tsx `modellWechseln` (700-715), `autoAusfuehren` (946-1022), `weiterMachen` (1476).
- **Bestätigt:** `halt()` vor dem Auftrag (705) bricht bei Pause ab. Nach der Pause kommt nur `pauseFortsetzen`.

**Änderung:**
- `modellWechseln` liefert `Promise<'ok' | 'vorAuftrag' | 'gestoppt'>`:
  - `'gestoppt'`, wenn `modellSetzen` mit `false` endet oder ein Fehler auftritt.
  - `'vorAuftrag'` bei `halt` nach `modellSetzen`.
  - `'ok'` nach `folgeAuftrag`.
  - Der Aufrufer am Knopf ignoriert den Wert.
- `autoAusfuehren`:
  - Das `halt`-Closure merkt den letzten Grund in `haltGrund`.
  - Die Schleife läuft mit Index.
  - Stoppt `halt()` oben in der Schleife: `merken(plan.schritte.slice(i))`.
  - Liefert der Modellschritt `'vorAuftrag'`: `merken([{ art: 'auftrag', text: umsetzBefehl(s.wahl, spr) }, ...rest])`.
  - `merken` wirkt nur, wenn `haltGrund === 'pause'`.
  - Neuer Zweig `auftrag`: `autoFolge++`, dann `await folgeAuftrag($, s.text, spr)`.
- `function pauseKetteMerken(schritte, spr)`:

  ```ts
  if (!pauseAn || pauseUebernommen || warRechner || schritte.length === 0) return
  pausiert = { personBei: pausiert?.personBei ?? personBei, plan: { schritte, wartet: null }, spr }
  ```

- `weiterMachen` startet `p.plan` schon heute über `ketteStarten`.

**Grenzfälle:**
- Beginnt und endet die Pause, während die Kette wartet (`pauseAn` ist schon `false`), wird nichts gemerkt. Der Test L4 (zeile 1692) bleibt grün.
- Schaltet die Person in der Pause Auto aus, bricht `ketteStarten` mit „aus“ ab. Das Modell ist dann gewechselt, aber ohne Auftrag; der Toast sagt es.
- Eine Maschinenwechsel-Pause merkt nichts.

**Tests:**
- **hinweis:** `modellWechseln(a.$, modellAus(WEITER)!, undefined, undefined, 'en', async auftrag => auftrag !== false)` ergibt `'vorAuftrag'`. Die Schritte sind compact, model und effort, ohne `submit`.
- **zeile**, `pause during auto mode's switch: the order to implement follows the pause, not "carry on" (A5)`:
  - Aufbau: `command.list` mit model und effort, `command.run` protokolliert, Tor auf `session.compact`.
  - Antwort: WEITER mit `/compact` und `Plan: docs/plans/x.md`.
  - Ablauf: `ende`, `advance(300)`, Pause an, pollen, Tor öffnen, settle.
  - Danach kein Auftrag in `vomPlugin`. Pause aus, pollen, `warten`.
  - Erwartung: `vomPlugin` gleich `['Implement per plan docs/plans/x.md (now Sonnet high).']`, ohne `FORTSETZEN`.

### A6 und A17 – `/compact` im Fallback

- **Ort:** register.tsx `verdichtenLauf` (679-691), `verdichtung` (1768; gelesen 306, 2777), `session.compact` (2901-2915).
- **Bestätigt:**
  - Jedes Auflösen gilt als Erfolg (685). Ob Esc auflöst oder ablehnt, hängt an der Engine.
  - Hängt der Befehl, bleibt `verdichtung` für immer `true` (689), und `komprimieren` wartet ewig.

**Änderung:**
- `let verdichtung: { nr: number; bis: number } | null` und `const verdichtungLaeuft = () => verdichtung !== null && Date.now() < verdichtung.bis`. Die Stellen 306 und 2777 lesen `verdichtungLaeuft()`.
- Zähler `kompaktBegonnen` und `kompaktFertig`:
  - Im `session.compact`-Hook (Hauptschleife, nicht precompute) vor `next` `kompaktBegonnen++`.
  - Bei `r.skip === undefined` `kompaktFertig++`.
- `verdichtungAbbruch`: In `turn.complete` gilt `if (verdichtungLaeuft() && e.reason !== 'answer') verdichtungAbbruch = true`.
- `mitZeit($, p, ms)`: `Promise.race` mit `$.clock.after`. Ohne Uhr wirft `$.clock.after`; das wird abgefangen, es gibt dann keine Frist. Ergebnis ist `{ wert }` oder `'zeit'`, im `finally` wird die Uhr abgebrochen.
- Headless-Zweig:
  - Die Bezugswerte `b0` und `f0` werden direkt vor `command.run` genommen, also nach dem gescheiterten direkten Versuch.
  - `verdichtung = { nr, bis: now + SCHRITT_MS }`, `verdichtungAbbruch = false`.
  - Dann `mitZeit(command.run, SCHRITT_MS)`.
  - Ergebnis: `verdichtungGelungen({ aufgeloest, abbruch, begonnen: Δb, fertig: Δf })`.
  - Ist es `false`: Toast `nichtKomprimiert(fehler ?? t.verdichtungAbgebrochen)`; bei `'zeit'` `t.verdichtungZeit`.
  - Im `finally`: `if (verdichtung?.nr === nr) verdichtung = null`.
- kern.ts:

  ```ts
  verdichtungGelungen(l) = !(!l.aufgeloest || l.abbruch) && (l.fertig > 0 || l.begonnen === 0)
  ```

  Fehlt jedes Signal, gilt das bisherige Verhalten.

**Tests:**
- **hinweis**, Tabelle `verdichtungGelungen`:

  | aufgelöst | Abbruch | begonnen | fertig | Ergebnis |
  |---|---|---|---|---|
  | ja | nein | 0 | 0 | `true` |
  | ja | nein | 1 | 1 | `true` |
  | ja | nein | 1 | 0 | `false` |
  | ja | ja | 0 | 0 | `false` |
  | nein | – | – | – | `false` |

- **hinweis**, `a /compact command that never comes back ends after 10 minutes (A17)`:
  - Attrappe: `command.run` löst nie auf, `clock.after` speichert den Callback.
  - Callback aufrufen. Erwartung: Toast „Not compacted: no answer within 10 minutes“, kein `submit`.
- **zeile**, `/compact interrupted with Esc does not count: the switch stops before /model (A6)`:
  - Aufbau: `session.compact` wirft „…headless (-p / SDK) session“.
  - `command.run` ruft für `compact` `$.turn.complete({ reason: 'aborted', … })` auf.
  - Erwartung: Befehle nur `['compact']`, Toast „interrupted“.
  - Gegenprobe ohne `turn.complete`: compact, model, effort und Auftrag.

### A8 – Fenster vor dem Kettenstart

- **Ort:** register.tsx `ketteStarten` (1033-1035), `turn.complete` (2840-2856).
- **Bestätigt:** Zwischen der Prüfung `personBei > rundeBei` und `ketteStarten` liegt `await read($, vorher)`. Eine Meldung (`andere`) während des Handlers wird nie verglichen.

**Änderung:**
- `type KettenStand = { person: number; andere: number; pause: number }`.
- `ketteStarten($, plan, spr, stand: KettenStand = { person: personBei, andere: andereBei, pause: pauseFolge })`. `abbruch` vergleicht mit `stand`.
- `turn.complete`: `const stand = { … }` als erste Zeile des Hauptschleifen-Zweigs, übergeben bei 2856.
- Alle Lesezugriffe für `autoSchritte` (`vorher`, `jetzt`) vor `if (await read($, auto))` ziehen. Zwischen den Prüfungen und `ketteStarten` steht dann kein `await` mehr.

**Test (zeile):** `auto mode: a prompt of the person's while the turn's end is being read stops the chain (A8)`.
- Der `session.model`-Hook ruft einmal, mit einem Schalter nur während `ende`, `b.person('Stop')` auf.
- Erwartung: `vomPlugin` gleich `[]`, Toast „you wrote into the turn“.
- Lehnt das Kit verschachtelte Aufrufe ab: Test weglassen und im Review am Code prüfen.

### A9 – Tippen während `agent.list()`

- **Ort:** register.tsx `pauseBeginnt` (1426-1428).
- **Änderung:**

  ```ts
  const stand = personBei
  const arbeitet = …
  if (arbeitet && pauseAn && !pauseUebernommen && personBei === stand) pausiert ??= { personBei: stand }
  ```

- **Test (zeile):** `pause: the person writing while the panel asks for running subagents takes the chat over (A9)`.
  - `autoBuehne` bekommt `beiAgentenSetzen(f)`, so wie `beiSubmitSetzen`.
  - Ein Subagent läuft, der Chat ruht. Pause an, beim Poll tippt die Person, dann Pause aus und pollen.
  - Erwartung: kein `FORTSETZEN`.

### A10 – Pausenauftrag in einen gerade übernommenen Chat

- **Ort:** register.tsx `pauseLesen` (1177-1205), `pauseBeginnt`, `pauseWarnen` (1211-1220), `prompt.submit` (2697).

**Änderung:**
- `pauseLesen($, amEnde = false, personJetzt = false)`:
  - `pauseBeginnt($, amEnde, personJetzt)` aufrufen.
  - `pauseWarnen` nur, wenn `an && !amEnde && !personJetzt`.
  - Danach: `if (an && personJetzt) { pauseUebernommen = true; pausiert = null }`.
- `pauseBeginnt`: `pauseUebernommen = personJetzt`. Gilt `personJetzt`, dann `pausiert = null` und Rückkehr.
- `pauseWarnen`: Das verzögerte Senden prüft `if (!pauseAn || pauseUebernommen || pauseArt !== art) return`.
- `prompt.submit` 2697: `pauseLesen($, false, wer === 'person' && !(e.command && LOKALE_BEFEHLE.has(e.command.name)))`.
- **Grenzfall:** `rechnerAuftragPruefen` sieht `pauseUebernommen` und sendet nichts.
- **Test (zeile):** `pause: switched on at the moment the person types into the running turn, no pause order goes into it (A10)`.
  - Person, `beginn('t1')`, Pause im Store an (noch nicht gepollt), `b.person('one more thing','t1')`, pollen.
  - Erwartung: `vomPlugin` gleich `[]`.

### A11 – Esc während der Pause

- **Ort:** register.tsx `turn.complete` (2796-2799, 2879).
- **Änderung:**

  ```ts
  function abbruchDurchPerson() {
    if (pauseAn) { pauseUebernommen = true; pausiert = null }
    weiterNachRunde = null
  }
  ```

  Aufruf nach `await pauseLesen($, true)`, wenn `e.reason === 'aborted'`. `'error'` (das Netz ist weg) zählt nicht.
- **Tests (zeile):** `pause: Esc on the warned turn makes the chat the person's, nothing carries on (A11)`.
  - Erster Fall: Person, `beginn`, Pause an, pollen, `ende` mit `reason: 'aborted'`, Pause aus, pollen. Erwartung: `[PAUSE_AUFTRAG]`.
  - Zweiter Fall: Die Pause wird während der Runde aufgehoben, dann Esc. Erwartung: ebenso kein `FORTSETZEN`.

### A12 – Übernahme bei gescheitertem Senden

- **Ort:** register.tsx `uebergabeUebernehmen` (1377-1404), `auftragSenden` (1163-1171).

**Änderung:**
- `auftragSenden` liefert `Promise<boolean>`: `true`, wenn kein Drop kam und nichts geworfen wurde. Die übrigen Aufrufer bleiben unverändert.
- Belegung:

  ```ts
  belegAendern(…).then(b => ({ b }), err => ({ fehler: msg }))
  ```

  - `fehler`: `uebernommenDatei = null`, Toast `uebergabeNichtGespeichert(fehler)`.
  - `b === null`: wie bisher, Toast `uebergabeBelegt`.
- Rolle: `const rolleGesetzt = rolle && !teamVorher`.
- Senden: `const ok = await auftragSenden(…)`. Bei `!ok`:
  - `uebernommenDatei = null` und `update(uebernommen, () => null)`
  - `belegAendern(alt => uebergabeBelegtZurueck(alt, datei, sitzung))`
  - Wenn `rolleGesetzt`: `teamSetzen($, null)` und `mitgliedLoeschen($)`
  - Rückkehr ohne den Toast `uebergabeUebernommen`.
- **Test (zeile):** `new machine: a takeover whose order is refused gives the file back (A12)`.
  - Mit `uebergabenImRepo`; `beiSubmitSetzen` wirft für den Text der Übernahme.
  - Erwartung: Der Store-Beleg ist ohne die Datei, ⏏ zeigt die Zahl wieder, der Toast „Not sent“ erscheint, „taken over“ nicht.
  - „Store busy“ wird über `speicherAendern` getestet (A16).

### A13 – Sperre kürzer als die Komprimierung

- **Ort:** register.tsx 206-216.
- **Änderung:**
  - `Sperre` bekommt `bis`.
  - `export const sperreDauer = (art) => (art === 'compact' || art === 'modell' ? SPERRE_LANG_MS : SPERRE_MS)` mit `SPERRE_LANG_MS = 10 * 60_000`.
  - `sperren` setzt `bis`, und `sperre()` prüft `Date.now() < unterwegs.bis`. `doppelklick` bleibt bei `seit`.
- **Grenzfall:** Hängt ein Schritt, sind die Knöpfe bis zu 10 min gesperrt. Das ist so lang wie heute `schrittLaeuft`; der Klick auf den Spinner bleibt der Ausweg.
- **Test (hinweis):** `sperreDauer('compact')` gleich 600000, `sperreDauer('review')` gleich 30000.

### A14 – überholter Lesevorgang

- **Ort:** register.tsx 1203-1204.
- **Änderung:** Zuerst `if (pauseAngewandt !== nr) return`. Dann `const zeigen = pauseAn ? pauseArt : false` aus dem Modulzustand. Unmittelbar vor `update` noch einmal `pauseAngewandt === nr` prüfen.
- **Test:** keiner, der Wettlauf lässt sich im Kit nicht nachstellen. Im Review am Code prüfen.

### A16 und R9 – Protokolle

- **Ort:** register.tsx `protokollieren` (1520-1525), `haikuProtokollieren` (317-318), `belegAendern` (1324-1345), `PROTOKOLL_MAX` und `protokollNeu` (236-242).

**Änderung:**
- Exportiertes `speicherAendern<T>($, key, aendern: (alt: unknown) => T | null): Promise<T | null>`:
  - Der Rumpf entspricht `belegAendern`: drei Versuche mit `isVersioned` und `ifVersion`. Ohne Version wird schlicht geschrieben. Danach `throw new Error('store busy')`.
  - `belegAendern` wird zu `speicherAendern($, UEBERGABE_KEY, alt => aendern(uebergabeBelegtAus(alt)))`.
- `protokollieren`: `await speicherAendern($, PROTOKOLL_KEY, alt => protokollNeu(alt, eintrag)).catch(() => undefined)`.
- `haikuProtokollieren`: `const neu = await speicherAendern($, HAIKU_KEY, alt => haikuProtokollNeu(alt, eintrag)).catch(() => null)`. Ist `neu` gesetzt, das Atom aktualisieren.
- R9:
  - `PROTOKOLL_MAX = 500` und `PROTOKOLL_ALTER_MS = 14 * 86_400_000`.
  - `protokollNeu` lässt Einträge ohne Zahl in `at` und solche mit `at < eintrag.at - PROTOKOLL_ALTER_MS` fallen.
  - 500 Einträge sind etwa 45 KB im Store, heute sind es 4,5 KB.

**Tests (hinweis):**
- 1087-1091 bleiben grün.
- `protokollNeu` mit Einträgen von vor 15 und vor 13 Tagen: Der ältere fällt weg.
- `speicherAendern`:
  - Attrappe mit Versionen: Zwei verschränkte Aufrufe ergeben beide Einträge.
  - Dreimal `isSet: false` lehnt mit „store busy“ ab.
  - Ein `get` ohne Version schreibt schlicht.

### A19 – Host-Aufrufe je Prompt und Rundenende

- **Bestätigt:** `turn.complete` liest mit `$.session.messages()` das ganze Transkript (536). Je Prompt laufen nacheinander `laufendLesen`, `einstellungenLesen`, `teamZeileLesen` und ein Schreiben von `modellwahl` (2711, 2753-2755). Die Kosten sind vermutet.

**Änderung:**
- A1: Bereich statt Ganzlesen, `last: 400` als Rückfall.
- `turn.start`: zwei Lesezugriffe parallel.
- `async function kontextZeilen($)`: `Promise.all([laufendLesen, einstellungenLesen, teamZeileLesen])` und daraus `[kontextZeile(lauf, einst), …teamLinie]`. Ersetzt 2753-2755.
- `einstellungenLesen` bleibt beim Store-Lesen, damit ein Schalter aus einem anderen Chat sofort gilt.
- 2711: `modellwahl` nur auf `null` setzen, wenn es gelesen nicht schon `null` ist.

**Tests:** Die bestehenden Prompt-Zeilen-Tests (zeile 385-427) bleiben grün, A1-Tests siehe oben.

### C12 – Kontextzeile

- **Ort:** kern.ts `kontextZeile` (991-994), Kommentar 979-990.
- **Änderung:**

  ```ts
  return `may-kit: ${lauf}Model choice per CLAUDE.md §3 (choose, then compare), compact hint per §3a.${einstellungsSatz(einst)}`
  ```

  - Ergebnis: `may-kit: running Opus high. Model choice per CLAUDE.md §3 (choose, then compare), compact hint per §3a.`
  - Das sind 104 statt 557 Zeichen, etwa 27 statt 130 Tokens.
  - `einstellungsSatz` („ Settings: Haiku on.“) bleibt, ebenso `pauseZeile` und die Teamzeile.
  - CLAUDE.md:77, 92 und 95 sowie README:165 stimmen weiter.
- Kommentar: „Since 0.20.0 only model, effort, switches and a pointer: the rules stand in CLAUDE.md, the line stays in the history with every prompt (review 2026-12-21, C12).“
- **Tests:** hinweis 501 (`regel`) und zeile 396 auf den neuen Wortlaut. hinweis 1430-1436 bleiben grün.

### R1 – Regeltext (nur, falls kein anderer Planer ihn übernimmt)

- CLAUDE.md §3 hinter „Choose first, compare second“ ergänzen: „Fable ranks as Opus: where an Opus criterion holds, a Fable session stays (`**Model:** Fable xhigh fits, because …`); no hint switches from Fable to Opus.“
- Mechanics: „(Opus xhigh if that was below Opus; Fable counts as Opus, and the panel goes back to the exact model)“.

## 3. Reihenfolge und Commits

Jeder Commit ist für sich grün und steht in klar benannten Funktionen. So kann er vor oder nach den Commits anderer Planer landen.

1. N1 und A13 (gemeinsame Pause-Logik: Wächter und Sperre): `fix(panel): kein Weiter-Auftrag über eine Frage oder eine neue Nachricht (N1, A13)`
2. A1 und A19: Bereich ab UUID, parallele Kontextzeilen.
3. A4 und A18: `eskalationsZiel`, `vorherBeimWechsel`, `vorherNachWechsel`. Braucht die Lesezugriffe in `turn.complete`, die Commit 4 umordnet; die Reihenfolge 3 vor 4 ist nötig.
4. A5 und A8: Kette merken und Stand vom Anfang. Braucht `folgeAuftrag` aus Commit 1.
5. A9, A10, A11, A14: Pause.
6. A6 und A17: Komprimierung im Fallback.
7. A16, A12, R9: `speicherAendern` zuerst, dann die Übernahme, dann die Protokolle.
8. C12: Kontextzeile.
9. Wenn vergeben: R1 in CLAUDE.md, als eigener Commit.
10. `plugin.json` 0.19.1 auf 0.20.0, als letzter Commit der Reihe. Kommen danach Commits anderer Planer auf `dev`, hebt deren letzter die Version.

Gerätetests in TODO.md eintragen:
- Esc während `/compact` in VS Code (A6)
- Tippen während einer Komprimierung des Panels (N1)
- Meldung eines Subagenten nach einem Compact-Hinweis (A1)

## 4. Risiken und Regressionen

- **A18 kehrt Review ff09c6b um**, „erster Wechsel nach oben merkt nichts“. Das ist sicher, weil Auto nur noch bei einer Eskalation hinauf geht und `eskalationsZiel` dann nie unter Opus-Rang führt. Jeder künftige Weg hinauf muss `eskalationsZiel` nutzen. Ein Test sichert es ab.
- **Geänderte Testerwartungen:**
  - hinweis 1106-1125 und 1129-1138 (A18)
  - hinweis 501 und zeile 396 (C12)
- **N1-Wächter:** Das gemischte Timing-Modell bliebe offen, also Tippen beim Ausliefern und eigene Aufträge beim Aufruf. Dann ginge „weiter“ wie in 57cff503 hinter dem Prompt der Person hinaus. Die Engine-Doku („queues every prompt typed mid-turn … the flag is for hooks“) spricht für Hooks beim Tippen; dann greift `knopfHalt`.
- **A1:** Ein Host ohne UUIDs oder mit langsamem `messages` (über 1 s) fällt auf das alte Verhalten zurück.
- **A6:** Feuert der Hook für `/compact` in VS Code nie, bleibt es beim bisherigen Verhalten. Meldet er „begonnen“ ohne „fertig“ fälschlich, stoppt die Kette mit Toast; das ist sicher, aber lästig.
- **C12:** Das Modell könnte Hinweise wieder öfter vergessen. Nach einer Woche mit `tools/auto-analyse.cjs transkripte` und Zählung fehlender Modellzeilen und Compact-Hinweise prüfen. Zurücknehmen ist eine Zeile.
- **Gemeinsame Stellen mit anderen Planern:**
  - `prompt.submit` 2731-2757: Kontext- und Teamzeile (C)
  - `turn.complete` (C3)
  - `modellSetzen` (Arbeiterpfad, C)
  - `uebergabeUebernehmen` und `belegAendern`
  - Konflikte dort von Hand zusammenführen; die Funktionsnamen bleiben.
- **A13:** Ein hängender Schritt sperrt die Knöpfe bis zu 10 min statt 30 s.

## 5. Offene Fragen an die Person

1. **C12, Wortlaut:** Verweis-Variante (104 Zeichen) oder nur `may-kit: running Opus high.` (27 Zeichen)? Vorschlag: Verweis-Variante, nach einer Woche messen.
2. **Compact von Hand nach einer Frage:** komprimieren, aber ohne Weiter-Auftrag, mit Toast. Vorschlag: ja, wie im Auto-Modus.
3. **„Auto an“:** In 3 von 6 Fällen drückte die Person Compact unter 1 s nach „Auto an“. Soll „Auto an“ den fälligen Schritt der letzten Antwort selbst ausführen? Vorschlag: nein, der Hover-Text sagt es; mit N1 ist der Knopf sicher.
4. **↺ nach einem ersten Wechsel nach oben:** Es zeigt jetzt das schwächere Ausgangsmodell, etwa „↺ Sonnet high“ während Opus plant. Vorschlag: so lassen, wie entschieden.
5. **A6 ohne Signal der Engine:** weiter als gelungen werten, bis der Gerätetest den Hook belegt. Vorschlag: ja.
6. **R9:** 500 Einträge, höchstens 14 Tage? Vorschlag: ja.
7. **R1-Regeltext:** Wer schreibt ihn? Vorschlag: Commit 9 dieser Reihe, Wortlaut wie in Abschnitt 2.
8. **A7:** Steht in beiden Listen des Auftrags. Vorschlag: beim Update-Planer lassen.

---

### Critical Files for Implementation
- C:\Users\avatis\Documents\GitHub\may-kit-ohne-klick\mods\may-kit-panel\hooks\register.tsx
- C:\Users\avatis\Documents\GitHub\may-kit-ohne-klick\mods\may-kit-panel\hooks\kern.ts
- C:\Users\avatis\Documents\GitHub\may-kit-ohne-klick\mods\may-kit-panel\tests\hinweis.test.ts
- C:\Users\avatis\Documents\GitHub\may-kit-ohne-klick\mods\may-kit-panel\tests\zeile.test.tsx
- C:\Users\avatis\Documents\GitHub\may-kit-ohne-klick\mods\may-kit-panel\.claude-plugin\plugin.json
