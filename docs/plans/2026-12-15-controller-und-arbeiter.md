# Controller und Arbeiter: Aufträge mit Modellwechsel über das Panel (may-kit-panel 0.11.0)

## Kontext

Marius arbeitet mit einer Controller-Session und mehreren Arbeiter-Sessions (Tab-Titel „1“, „2“, „3“ …), oft in mehreren VS-Code-Fenstern zugleich. Heute schickt der Controller-Model einen Auftrag per `SendMessage`, schreibt den nötigen Modellwechsel als Klartext an Marius, Marius stellt die Arbeiter-Session von Hand um, und die Arbeiter-Session meldet erst einmal „laufe noch auf X, fange nicht an“. Am 15.12. vier solche Runden an einem Nachmittag.

**Ziel:** Der Controller schreibt einen Auftrag als festen Block. Das Panel der Controller-Session stellt ihn zu, das Panel der Arbeiter-Session führt Komprimieren, `/model` und `/effort` selbst aus und reicht danach den Auftragstext ein. Mehrere Teams (Fenster, Repos) bleiben getrennt.

**Belegte API-Grundlagen** (Claude Code 2.1.346, `plugin-authoring/types/claude-code.d.ts`):
- `$.store` ist eine JSON-Datei des Plugins unter dem Konfigurationsordner, **von allen Sessions der Maschine geteilt**, mit Schreibsperre und `ifVersion` (Zeile ~4868). Das Panel nutzt sie schon für die Pause (`PAUSE_KEY`, alle 2 s gelesen).
- `$.prompt.submit` ohne `asUser` reicht einen Text **gerahmt** als „The may-kit-panel plugin sent a message“ ein, also nicht als Worte der Person (Zeile ~14138).
- `$.command.run({ command: 'model' | 'effort' | 'compact' })` und `$.session.compact` nutzt das Panel schon (`modellWechseln`, `verdichtenLauf`, register.tsx:425–500).
- `command.run`-Hooks sehen `origin` (Zeile 2511 ff.): ein selbst registrierter Befehl lässt sich auf „von der Person getippt“ prüfen (`vonPerson`).
- `$.session.info().transcriptPath`, `$.fs.stat`, `$.fs.read(pfad, { offset, length })`: das Ende des Transkripts lässt sich lesen; dort steht der Tab-Titel (`custom-title` bzw. `ai-title`), so wie `may-kit-sperren` ihn liest (`titelAusTranskript`, sperren.mjs:462). Die Sperren-Meldungen „Session „1“…“ belegen, dass Marius’ Umbenennungen dort ankommen.
- Kein Feld der Empfangsseite belegt einen Absender verlässlich: `origin.plugin` ist laut Doku „a claim … never key a guard on it“. Deshalb läuft der Befehlskanal **nicht** über Nachrichtentext, sondern über `$.store`.

## Entscheidungen

| Frage | Entscheidung | Grund |
|---|---|---|
| Kanal | `$.store`-Schlüssel je Arbeiter, nur vom Panel-Code geschrieben | Ein Modell kann per `SendMessage` keinen Modellwechsel auslösen; Reihenfolge Wechsel → Auftrag ist garantiert |
| Auftragstext | Arbeiter-Panel reicht ihn **gerahmt** ein (ohne `asUser`) | Die Arbeiter-Session liest ihn wie eine Teammate-Nachricht, nie als Wort oder Freigabe von Marius |
| Rolle | Von der Person gesetzt per `/team …`, je Chat, mit `lasts: 'transcript'` | Wer Arbeiter ist, entscheidet Marius, nicht ein Modell |
| Team | Repo-Wurzel + optionaler Teamname | Verschiedene Repos trennen sich von selbst, gleiches Repo per Name |
| Name | `/team arbeiter <name>` oder sonst der Tab-Titel | Marius benennt Tabs schon „1“ … „4“ |
| Auslösen beim Controller | Auto an → sofort zustellen; Auto aus → Knopf „Aufträge senden (n)“ | gleiche Logik wie die übrigen Hinweise |
| Ausführen beim Arbeiter | nur wenn die Session ruht; sonst wartet der Auftrag | „Du kommst zuerst“ wie im Auto-Modus |
| Rückmeldung | Stand-Eintrag je Session im Store, Controller liest ihn in seiner Kontextzeile | kein Nachfragen per Nachricht nötig |
| Sicherheitsgrenze | **keine**: Koordination der eigenen Sessions eines Nutzers | `$.store` ist eine Datei des Nutzers; Begründung unten unter „Risiken“ |

## Datenmodell (`$.store`)

Eine Datei für die ganze Maschine. Je Session ein eigener Schlüssel, damit Sessions sich beim Schreiben nicht gegenseitig überschreiben.

**`mitglied:<sessionId>`** — schreibt nur die Session selbst:

```ts
type Mitglied = {
  sessionId: string
  team: string          // teamId(), siehe kern.ts
  rolle: 'controller' | 'arbeiter'
  name: string          // „1“, „2“ … (bei Controller frei, Anzeige)
  modell: string | null // 'opus' | 'sonnet' | 'fable' (modellKurz)
  effort: string | null
  ruht: boolean         // kein Turn läuft, kein Schritt des Panels läuft
  frage: boolean        // letzte Antwort endet mit offener Frage an die Person (offeneFrage)
  seit: number          // seit wann ruht/beschäftigt
  lebt: number          // letztes Lebenszeichen, ms
  auftrag?: { id: string; text: string; at: number } // letzter ausgeführter Auftrag, text ≤ 120 Zeichen
  quittung?: Quittung   // Ergebnis des letzten Befehls
  meldung?: string      // Kernzeile der letzten Antwort nach einem Auftrag (≤ 200 Zeichen), Etappe 5
  frueher?: string[]    // frühere Session-IDs dieses Chats (/clear wechselt die ID), neueste zuerst, ≤ 3
}
type Quittung = { id: string; status: 'ausgefuehrt' | 'abgelehnt' | 'fehler'; grund?: string; at: number }
```

**`befehl:<sessionId des Arbeiters>`** — schreibt nur der Controller (Panel), löscht nur der Arbeiter:

```ts
type Befehl = {
  id: string            // zufällig, z. B. `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  team: string
  von: string           // sessionId des Controllers
  vonName: string
  modell: 'opus' | 'sonnet' | 'fable'
  effort: 'low' | 'medium' | 'high' | 'xhigh'
  compact: boolean      // vorher komprimieren (mit dem letzten /compact-Hinweis des Arbeiters, sonst ohne Anweisung)
  text: string          // Auftrag, 1–8000 Zeichen
  at: number
}
```

Lebendig heißt `jetzt - lebt < 3 min`. Einträge mit `lebt` älter als 24 h räumt jede Session beim Start weg (`$.store.keys()`, `delete` mit `ifVersion`).

## Marker im Antworttext des Controllers

Fest, englisch, wie alle Marker (CLAUDE.md §0). Mehrere Blöcke je Antwort erlaubt, je Arbeiter einer:

````
WORKER ORDER → 1 · Sonnet high · compact
```
<Auftragstext, mehrzeilig>
```
````

- Kopfzeile allein auf ihrer Zeile: `^WORKER ORDER → (.+?) · (Opus|Sonnet|Fable) (low|medium|high|xhigh)( · compact)?[ \t]*$` (Groß/klein egal bei Modell und Effort; `->` wie bei `/model` erlaubt).
- Ziel: ein Name (`1`, `„1“` und `"1"` gleich behandeln) oder `free` (Etappe 5: nächste ruhende Arbeiter-Session im Team, bevorzugt auf dem verlangten Modell).
- Direkt darauf ein Codeblock mit drei Backticks: sein Inhalt ist der Auftragstext. Fehlt er, ist der Block ungültig.
- Ein Block innerhalb eines anderen Codeblocks zählt nicht (Beispiele in Doku und Plänen).

## Änderungen

### 1. `mods/may-kit-panel/hooks/kern.ts` (reine Funktionen, kein Import aus `claude-code`)

- `export type Auftrag = { ziel: string; modell; effort; compact: boolean; text: string }`
- `export function auftraegeAus(antwort: string): Auftrag[]` — Marker oben; ignoriert Blöcke innerhalb von Codezäunen (Zeilen zählen, ob ein ``` offen ist), Text getrimmt, leer oder > 8000 Zeichen → verworfen.
- `export function teamId(wurzel: string, name: string | null): string` — Wurzel: `\` → `/`, Endschrägstrich weg, kleingeschrieben (Windows); `${wurzel}#${name ?? ''}`.
- `export function nameNorm(s: string): string` — trim, „“ "" '' entfernen, Leerraum zusammenziehen, klein.
- `export function titelAus(ende: string): string | null` — Portierung von `titelAusTranskript` (sperren.mjs:462–490) auf einen schon gelesenen Text: letzte `custom-title`-Zeile gewinnt, sonst letzte `ai-title`; jede Zeile einzeln `JSON.parse` in `try`; ≤ 60 Zeichen.
- `export const lebendig = (m: Mitglied, jetzt: number) => jetzt - m.lebt < 180_000`
- `export function zielWaehlen(ziel: string, team: string, alle: Mitglied[], modell: string, jetzt: number): { ok: Mitglied } | { grund: 'unbekannt' | 'mehrdeutig' | 'tot' | 'kein-freier' }` — nur Arbeiter desselben Teams; Name über `nameNorm`; `free`: ruhende ohne `frage`, die mit gleichem `modell` zuerst, dann die am längsten ruhende.
- `export function controllerVon(team: string, alle: Mitglied[], jetzt: number): Mitglied | 'keiner' | 'mehrere'`
- `export function annehmen(b: Befehl, ich: Mitglied, alle: Mitglied[], jetzt: number): true | string` — Grund als Schlüssel: `'team'` (anderes Team), `'controller'` (`b.von` ist nicht der eine lebende Controller des Teams, auch bei `'mehrere'`), `'alt'` (`jetzt - b.at > 6 h`), `'doppelt'` (`ich.auftrag?.id === b.id`), `'ungueltig'` (Modell/Effort außerhalb der Mengen, Text leer/zu lang).
- `export function auftragText(b: Befehl, sprache): string` — DE: `Auftrag von Controller „${vonName}“ (jetzt ${Modell} ${effort}):\n\n${text}`; EN entsprechend. Die Klammer „(jetzt …)“ ist dieselbe Wendung wie in `umsetzBefehl`, damit die Arbeiter-Session das Modell als gesetzt ansieht (CLAUDE.md §3 Mechanik).
- `export function teamZeile(ich: Mitglied, alle: Mitglied[], offen: Befehl[], jetzt: number): string` — nur für Controller, eine Zeile ≤ 600 Zeichen: `may-kit team <name|Repo-Ordnername>: „1“ Sonnet high, busy 12 min (order …); „2“ Opus xhigh idle, asks the person; „3“ gone. Orders pending: „4“ (busy). Last receipts: „1“ executed 14:02; „3“ rejected (controller).` Englisch, wie die bestehende Kontextzeile.
- Texte in `DE`/`EN`: Toasts und Knöpfe (`teamGesetzt`, `teamAus`, `auftraegeSenden(n)`, `auftragWartet(name)`, `auftragAbgelehnt(grund)`, `zweiController`, `zielUnbekannt(name)`, `auftragAusfuehren`, `auftragVerwerfen`, `teamHilfe`).

### 2. `mods/may-kit-panel/types/index.d.ts`

Neue Atome unter `'may-kit-panel'`:
- `team: { rolle: 'controller' | 'arbeiter'; name: string | null; teamName: string | null } | null` — mit `lasts: 'transcript'` geschrieben (wie `auto`), über `/clear` mitgenommen wie `autoNachClear`.
- `teamStand: { mitglieder: number; offen: number; konflikt: 'mehrere' | null } | null` — nur Anzeige im Controller.
- `auftragWartet: { id: string; vonName: string; modell: string; effort: string } | null` — nur Anzeige im Arbeiter.
- Typen `Mitglied`, `Befehl`, `Quittung` exportieren (kern.ts importiert sie nicht aus `claude-code`, nur aus `../types`, wie heute `Modellwahl`).

### 3. `mods/may-kit-panel/hooks/register.tsx`

**a) Befehl `/team`** — in `session.start` per `$.command.register({ name: 'team', description })`, beantwortet im `command.run`-Hook:
- Nur wenn `vonPerson(e)`; sonst `{ text: <abgelehnt> }`.
- `/team controller [teamname]`, `/team arbeiter [name] [teamname]`, `/team aus`, `/team` (zeigt Rolle, Team, Mitglieder).
- Ohne Namen nimmt der Arbeiter den Tab-Titel (`titelLesen`); fehlt der, Antwort „Name fehlt: /team arbeiter 1“.
- Schreibt das Atom `team`, danach sofort `mitgliedSchreiben`.

**b) `titelLesen($)`** — `transcriptPath` aus `$.session.info()`, `$.fs.stat` für die Größe, die letzten 512 KB per `$.fs.read(pfad, { offset, length })`, dann `titelAus`. Aufruf bei `session.start` und je `prompt.submit` der Person, höchstens einmal je 30 s.

**c) `mitgliedSchreiben($, teil?)`** — baut `Mitglied` aus Atomen und modulweiten Variablen (`laufend`, `schrittLaeuft()`, `zuletzt` bzw. `aktuellLesen`) und schreibt `mitglied:<sessionId>`. Aufrufe: `session.start`, `turn.start` (ruht = false), `turn.complete` (ruht = true, `frage = offeneFrage(antwort)`), nach jedem Schritt des Panels, Herzschlag alle 60 s über den bestehenden Pause-Takt (nur wenn Rolle gesetzt). `session.end` mit `reason !== 'clear'`: Schlüssel löschen. Ohne Rolle schreibt die Session nichts (alle anderen bleiben unberührt). Schreibfehler (Sperre der Datei): still, nächster Takt.

**d) Controller: Aufträge zustellen** — in `turn.complete` nach dem Lesen der Antwort, nur bei Rolle `controller` und `e.reason === 'answer'`:
1. `auftraegeAus(inRunde)`; leer → nichts.
2. Mitglieder lesen (`$.store.keys()` mit Präfix `mitglied:`), `zielWaehlen` je Auftrag.
3. Auto an und kein Grund aus `autoSchritte`-Schranken (Zähler von 30 Aufträgen ohne Prompt der Person gilt mit): sofort `befehlSchreiben`. Auto aus: Aufträge in einer Modulvariablen halten, Knopf „Aufträge senden (n)“ zeigen; Klick schreibt sie.
4. `befehlSchreiben`: `$.store.set('befehl:<sid>', b, { ifVersion: 0 })`. `isSet: false` (alter Auftrag liegt noch) → nicht überschreiben, Toast `auftragBelegt(name)`, in `teamZeile` als „pending“ sichtbar.
5. Ziel unbekannt, mehrdeutig, tot, kein freier: Toast mit Grund; nichts geschrieben.
- Eine offene Frage in derselben Antwort hält Aufträge **nicht** auf (sie gilt der Person, der Auftrag einer anderen Session).

**e) Controller: Kontextzeile** — im `prompt.submit`-Hook neben `kontextZeile(...)` zusätzlich `teamZeile(...)`, wenn Rolle `controller` und das Team mindestens ein lebendes Mitglied außer der eigenen Session hat.

**f) Arbeiter: Befehl abholen** — im bestehenden 2-s-Takt (`pauseUhrStarten`), nur bei Rolle `arbeiter`: `$.store.get('befehl:<eigene sid>')`.
- Ungültig nach `annehmen` → Quittung `abgelehnt` mit Grund, Befehl löschen (`ifVersion`), Toast.
- Gültig, aber Session ruht nicht (`laufend !== null`, `schrittLaeuft()`, `sperre() !== null`, Subagenten laufen außer einem Review im Hintergrund, `pauseAn`) → warten, nächster Takt.
- Gültig, Session ruht, letzte Antwort mit offener Frage oder die Person hat seit der letzten Antwort getippt (`personBei > rundeBei`): Atom `auftragWartet` setzen → Zeile zeigt „Auftrag von „C“ wartet · Ausführen · Verwerfen“. Nichts automatisch.
- Sonst ausführen: `auftragAusfuehren`.

**g) `auftragAusfuehren($, b)`** — eigener Schritt (`schrittBeginn`/`schrittEnde`), Ablauf wie `modellWechseln`, aber:
1. Befehl sofort mit `ifVersion` löschen (kein Doppellauf, wenn zwei Prozesse dieselbe Session tragen).
2. `b.compact` → `verdichten($, hinweis?.compactBefehl ?? null, spr)`; scheitert → Quittung `fehler`, Ende.
3. `/model`, `/effort` wie in `modellWechseln` (inklusive `vorher`-Logik für „↺“ und `zuletzt`).
4. `$.prompt.submit({ text: auftragText(b, spr) })` **ohne** `asUser`. `drop` → Quittung `fehler`.
5. Quittung `ausgefuehrt`, `auftrag` setzen, `auftragWartet` leeren, `mitgliedSchreiben`.
- Ein Fehler in einem Schritt bricht die übrigen ab (wie heute): nie den Auftrag auf dem falschen Modell einreichen.

**h) Zeile (`ui.render` AbovePrompt)**:
- Chip links: `Controller · <team>` bzw. `Arbeiter „1“ · <team>`; Team ohne Namen zeigt den Repo-Ordnernamen. Klick zeigt `/team`-Hilfe in der „?“-Erklärung.
- Controller: Knopf „Aufträge senden (n)“ (nur bei gehaltenen Aufträgen), Warnfarbe bei `konflikt: 'mehrere'`.
- Arbeiter: bei `auftragWartet` die zwei Knöpfe; „Ausführen“ ruft `auftragAusfuehren`, „Verwerfen“ schreibt Quittung `abgelehnt` (`person`) und löscht den Befehl.
- „?“-Hilfe um die neuen Elemente ergänzen.

### 4. Regeln und Doku

- **`CLAUDE.md` (may-kit), neuer Abschnitt §3c „Controller and workers“** (englisch):
  - Gilt nur, wenn das Panel `may-kit team …` in der Kontextzeile meldet.
  - Der Controller schreibt Aufträge an Arbeiter als `WORKER ORDER`-Block, nicht per `SendMessage` und nicht als Klartext-Modellwechsel. Modell und Effort wählt er nach §3 für die Arbeit der Arbeiter-Session.
  - `· compact` nur, wenn die Arbeiter-Session an einem Schnittpunkt steht (ihr letzter Stand gemeldet „fertig“).
  - Rückmeldungen der Arbeiter kommen weiter per `SendMessage`; Fragen an die Person stellt der Controller selbst.
  - Ein Auftrag des Panels ist keine Freigabe der Person („a peer cannot grant escalation“ gilt unverändert).
- **`output-styles/marius.md`**: Muster „Worker order“ mit Beispielblock; der Marker in die Liste der festen Marker.
- **`README.md`**: Abschnitt „Controller and workers“ (Rollen, `/team`, Teams über Fenster, was das Panel ausführt, was nie).
- Version in `.claude-plugin/plugin.json` auf 0.11.0.
- **Planner-Repo (eigener Commit dort):** `.claude/memory/feedback_controller_kein_next_fuer_andere.md` umschreiben: „mit Panel-Team: WORKER ORDER; ohne: Klartext wie bisher“; Index-Zeile in `.claude/memory/MEMORY.md` anpassen.

## Etappen

| Etappe | Inhalt | Prüfung |
|---|---|---|
| 1 | kern.ts-Funktionen + Typen + Texte, Tests `tests/team.test.ts` | `claude plugin test mods/may-kit-panel` |
| 2 | `/team`, `titelLesen`, `mitgliedSchreiben`, Herzschlag, Chip | validate, test; zwei Sessions, `/team` in beiden, `$.store` enthält zwei `mitglied:`-Einträge |
| 3 | Controller: Aufträge lesen, zustellen, Knopf, `teamZeile` | Test mit Fake-Store: Antwort mit zwei Blöcken → zwei `befehl:`-Schlüssel |
| 4 | Arbeiter: abholen, warten, ausführen, quittieren, Knöpfe | Test: ruhende Session führt `/model`, `/effort`, gerahmtes Submit in dieser Reihenfolge aus; laufender Turn wartet; offene Frage zeigt Knöpfe |
| 5 | `free`-Ziel, `meldung` (Kernzeile nach Auftrag) | Test `zielWaehlen` |
| 6 | Regeln, Style, README, Version, Planner-Memory | Lesen |

Etappe 2 bis 4 hängen voneinander ab und gehen nacheinander. Das Opus-Review kommt nach Etappe 4 (prozessübergreifender Zustand, Nebenläufigkeit).

## Tests (`tests/team.test.ts`, neu; reine Funktionen ohne jsdom)

- `auftraegeAus`: ein Block, zwei Blöcke, `->` statt `→`, `„1“`, fehlender Codeblock (ungültig), Block innerhalb eines Codezauns (ignoriert), Text > 8000 (verworfen), Kleinschreibung `sonnet HIGH`.
- `teamId`: `C:\A\b\` und `c:/a/b` gleich; mit/ohne Teamname verschieden.
- `titelAus`: custom-title schlägt ai-title, abgeschnittene erste Zeile, kaputtes JSON, kein Fund → null.
- `zielWaehlen`: anderes Team unsichtbar, zwei gleiche Namen → mehrdeutig, tot, `free` bevorzugt gleiches Modell, Arbeiter mit `frage` nie `free`.
- `annehmen`: jeder Ablehnungsgrund einzeln; zwei lebende Controller → `'controller'`.
- `teamZeile`: Länge ≤ 600 bei zehn Mitgliedern.
- In `tests/zeile.test.tsx` (bestehend): Chip, Knopf „Aufträge senden (n)“, Wartezeile mit zwei Knöpfen; Ausführen-Reihenfolge `/model` → `/effort` → `prompt.submit` ohne `asUser`.

## Randfälle

- **Zwei Fenster, gleiches Repo, kein Teamname, zwei Controller:** beide zeigen `zweiController`, Arbeiter lehnen mit `'controller'` ab. Abhilfe `/team controller A`.
- **Arbeiter heißt in zwei Teams „1“:** getrennt über `team`.
- **Arbeiter geschlossen:** `lebt` läuft ab, Ziel `tot`, Controller-Toast; liegengebliebener `befehl:` wird beim nächsten Start der Session mit gleicher ID abgelehnt (`'alt'` nach 6 h) oder ausgeführt, wenn jünger. Aufräumen > 24 h.
- **Controller schreibt neuen Auftrag, alter liegt noch:** nicht überschrieben (`ifVersion: 0`), „pending“ in der Teamzeile.
- **Arbeiter im Turn, Auftrag kommt:** wartet bis `turn.complete`; danach prüft der Takt erneut. Hat die Antwort eine offene Frage: Knöpfe.
- **Pause ⏸ / ⇄:** Arbeiter führt nichts aus, Controller stellt nichts zu (Auto hält ohnehin).
- **Hot Reload des Panels:** Atome und Store bleiben; modulweite gehaltene Aufträge des Controllers gehen verloren → nach Reload erneut aus der letzten Antwort lesen ist nicht nötig, der Knopf verschwindet, Toast `auftraegeVerloren`. Akzeptiert.
- **`/clear` (Arbeiter und Controller):** Der Prozess läuft unter einer **neuen** Session-ID weiter, ohne `session.start` (`claude-code.d.ts`, `SessionEndInput.reason`). Beim `session.end` mit `clear` verlassen `mitglied:<alteSid>` und `befehl:<alteSid>` sofort den Speicher. Spätestens im nächsten 2-s-Takt (oder beim nächsten Prompt) stellt `nachClear` die Rolle wieder her und schreibt den Eintrag unter der neuen ID mit `frueher: [alteSid, …]`. Ein Auftrag, der für die alte ID lag, liegt danach unter der neuen und wartet auf das Wort der Person (sie hat gerade selbst eingegriffen). `annehmen` erkennt Aufträge eines Controllers auch an dessen `frueher`-IDs. Gehaltene Aufträge des Controllers fallen weg (ihre Antwort ist nicht mehr im Chat).
- **Compaction im Arbeiter durch den Auftrag selbst:** die Rolle steht mit `lasts: 'transcript'`, bleibt.
- **Arbeiter-Session hat den Auftrag schon (doppelt):** `'doppelt'`, still verworfen.
- **Store-Datei > 4 MiB:** nie erreicht (Einträge klein, Aufräumen); Schreibfehler werden still wiederholt.
- **VS Code als SDK-Session:** `/compact` dort nur als `$.command.run` — `verdichtenLauf` kann das schon.
- **Andere Maschine / Cloud-Session:** nicht unterstützt (`$.store` ist lokal); `/team` meldet das nicht, die Session erscheint einfach nicht. In README nennen.

## Risiken

- **Keine Sicherheitsgrenze.** Jeder Prozess des Nutzers (auch ein Modell per Bash) kann `$.store` schreiben und so einen Modellwechsel samt gerahmtem Auftrag auslösen. Wirkung: Kosten (Modell hoch) und ein Komprimieren; der Auftrag selbst ist so viel wert wie eine `SendMessage`, die jedes Modell heute schon schicken kann. Gegenmittel: nur ruhende Sessions, nur gesetzte Arbeiter, nur vom eingetragenen Controller, Auto-Schranke 30. Im Code-Kommentar so benennen wie beim Pause-Guard.
- **Kontextverlust durch `· compact`:** nur auf ausdrücklichen Marker; der Arbeiter komprimiert mit seinem eigenen letzten Hinweis.
- **Fehlstart auf falschem Modell:** ausgeschlossen durch die Reihenfolge in `auftragAusfuehren` (Abbruch bei Fehler).
- **Store-Last:** Arbeiter lesen alle 2 s einen Schlüssel (wie die Pause), Herzschlag alle 60 s. Bei 8 Sessions vertretbar.

## Mögliche Regressionen

- `prompt.submit`-Hook: die zusätzliche Teamzeile darf die bestehende `kontextZeile` nicht verdrängen (Reihenfolge: erst `kontextZeile`, dann `teamZeile`).
- `turn.complete`: Fehler im neuen Teil dürfen die bestehende Auswertung nicht abbrechen (eigenes `try`).
- Der Pause-Takt darf durch das Abholen nicht langsamer werden (Abholen nicht `await`en im Takt; eigener `void …catch`).
- `eingriff()`: das gerahmte Submit hat `origin.kind === 'plugin'`, `name === 'may-kit-panel'` → zählt als eigener Auftrag (`null`), startet also keinen Zähler der Person. So gewollt.

## Verifikation (Gerät)

1. Zwei Chats im planner-Repo: `/team controller`, `/team arbeiter 1`. Chip in beiden.
2. Controller antwortet mit `WORKER ORDER → 1 · Sonnet medium` + Codeblock „Sag nur Hallo.“ Bei Auto an: Arbeiter wechselt auf Sonnet medium, bekommt den gerahmten Auftrag, antwortet.
3. Arbeiter in einem laufenden Turn: Auftrag wartet, läuft nach dem Turn.
4. Arbeiter-Antwort mit Frage: Knöpfe erscheinen, „Verwerfen“ quittiert.
5. Zweites Fenster mit `may-kit`-Repo: dortiger Controller sieht die planner-Arbeiter nicht.

**Model:** Sonnet high für die Umsetzung, weil der Plan Schnittstellen, Abläufe und Tests festlegt und keine Auth- oder RLS-Logik enthält. Danach Opus-Review wegen prozessübergreifendem Zustand.

## Review findings 0fa02f8 7f0c7ac efdc544 ae553b2 (Opus/high, 2026-12-15)

**H1 (High, entschieden und behoben auf Opus, siehe Randfall „/clear“): `/clear` wechselt die Session-ID.** Der Plan nimmt an, die ID bleibe gleich (Randfall „/clear im Arbeiter“, register.tsx beim `session.end`-Zweig `clear`). Laut `claude-code.d.ts:17334–17347` läuft der Prozess nach `/clear` unter einer neuen ID weiter, `session.start` feuert nicht, und `lasts: 'transcript'` beginnt leer (d.ts:19156). Folgen: `mitglied:<alteSid>` bleibt bis 3 min als Doppel stehen (Controller zählt doppelt → `zweiController`, Arbeiter lehnen mit `'controller'` ab, Auftrag im Auto-Pfad verloren; Arbeiter-Name wird `mehrdeutig`); `befehl:<alteSid>` wird von niemandem abgeholt. Zu entscheiden: alten Eintrag und `befehl:<alteSid>` bei `clear` löschen (die alte ID steht im Ereignis), Rolle nach `/clear` sofort wiederherstellen und neu schreiben (nicht erst beim nächsten Prompt der Person), Randfall im Plan berichtigen, Test mit wechselnder ID. Der Test-Stub hält `session.id` fest und sieht das nicht.

**Behoben (Commit nach diesem Abschnitt):**
- M1: `/team` ist ein lokaler Befehl (`LOKALE_BEFEHLE`), und der Auftrag wird nur von Prompts gehalten, die einen Turn starten (`personTippBei`), nicht von `/model`, `/clear` usw.
- M2: ein abgebrochener Turn (Escape, Fehler) hält den Auftrag für das Wort der Person (`abgebrochen`).
- M3/M4: Beginnt eine Pause oder tippt die Person, während der Auftrag läuft, wird er zurück in den Speicher gelegt (`ifVersion: 0`) statt verworfen; der falsche Kommentar und der tote Grund „pause“ sind berichtigt.
- M5: Nach Ende einer Pause wartet der Auftrag 5 s, damit das „weiter“ der unterbrochenen Arbeit zuerst eingeht (`pauseEndeBei`).
- M6 (Teil): Ist gerade kein lebender Controller zu sehen (`keiner`), wartet der Auftrag, statt mit `'controller'` gelöscht zu werden. Bei `mehrere` bleibt es bei der Ablehnung.
- M7: Aufträge werden im Text des ganzen Turns gesucht (`textDerRunde`), nicht nur in einer Nachricht.
- M8: Eine Antwort ohne Aufträge nimmt die für den Knopf gehaltenen zurück.
- L1: Doppelklick auf „Ausführen“ (`wartendLaeuft`). L3: `session.end` löscht auch `befehl:<sid>`. L5: Warnung „two controllers“ steht vorn, Zeilenumbrüche im Auftragstext fallen weg. L6: `'doppelt'` wird still verworfen (Plan, Randfall). L9: Fehlt der eigene Eintrag bei der Zustellung, wird er erst geschrieben, sonst Toast.

**Verworfen:**
- L2 (Hot Reload mitten im Turn): Modulvariablen beginnen neu, im Plan als akzeptiert geführt; Folge nur ein vorzeitiger Auftrag, die Person kann pausieren.
- L4 (Aufräumen ohne `ifVersion`): Ein gelöschter, gerade wieder lebender Eintrag wird im nächsten Herzschlag (≤ 60 s) neu geschrieben.
- L7 (Name aus `ai-title`): Der Tab-Titel als Name ist so geplant; wer einen festen Namen will, gibt ihn an.
- L8 (`modellSetzen` leert `modellwahl`/setzt `vorher` beim Arbeiter): gewollt, der Auftrag legt das Modell fest, „↺“ führt zurück.
- L10 (Worktree bildet eigenes Team): gewollt, Teams trennen sich nach Wurzel; kommt in die README (Etappe 6).

**Nicht im Test-Kit prüfbar:** Versionierter Claim und `isSet: false`, Ablehnungspfad von `vonPerson` bei `/team`, `/team` als getippter Befehl (der Kit setzt kein `command`), Wechsel der Session-ID.
