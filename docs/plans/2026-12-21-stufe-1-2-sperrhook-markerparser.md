# Plan: Stufe 1 (Befehlserkennung des Sperr-Hooks) und Stufe 2 (Markerparser des Panels)

**Status (21.12.): Stufe 1 umgesetzt und geprüft (`e144ec3`, Review-Korrekturen `f40d619`, beide auf `dev`, gepusht). Stufe 2 umgesetzt (Panel 0.19.1, `fd38798`, `6c86496`), Opus-Review gelaufen, alle Befunde erledigt, siehe „Review findings fd38798“. Beide Stufen liegen auf `dev`, nichts davon ist live.**

Grundlage: `docs/reviews/2026-12-21-gesamtreview.md`, Abschnitt „Vorschlag der Stufen“, Befunde S1, S5, S6, S7 (Stufe 1) und K1, K2, K3, K6, K7, K9 (Stufe 2). Auftrag von Marius am 21.12.: „ja, fang mit stufe 1 und 2 an … entscheide das [Modell] und switche“.

Gearbeitet wird nur im Worktree `may-kit-ohne-klick` auf `dev`; Commits mit `git commit --only`, danach gleich pushen. Nach `main` geht nichts ohne Marius' Wort.

## Modellwahl (entschieden)

- Stufe 1: auf der Opus-Stufe umgesetzt (Fable high), weil die Befehlserkennung neu entworfene Sicherheitslogik ist (`CLAUDE.md` §3, Eintrag „Opus high“).
- Stufe 2: Sonnet high nach diesem Plan. Die Regeln sind an 20.673 echten Antworten geprüft, der Kern liegt als Prototyp bei (Anhang).
- Opus-Review: für Stufe 1 fällig (Sicherheitslogik), für Stufe 2 nach der Umsetzung (der Auto-Modus hängt an den Parsern).

---

## Stufe 1: `mods/may-kit-sperren/hooks/sperren.mjs` — umgesetzt in `e144ec3` (Version 1.3.5)

Die Architektur blieb: `ohneDaten` entfernt Daten aus dem Befehlstext, `gitBefehle` zerlegt in Segmente. Grundsatz: im Zweifel sperren.

| Befund | Änderung |
|---|---|
| S1 | `ohneDaten` verwirft Kommentare (`#` am Wortanfang, in PowerShell auch `<# … #>`), ein maskiertes Zeichen öffnet keine Zeichenkette, ein nie geschlossenes Anführungszeichen ist keine Zeichenkette mehr (der Rest bleibt Befehlstext) |
| S5 | `GIT_AUFRUF` kennt Hüllen mit eigenen Optionen (`timeout 120`, `nohup`, `exec`, `if !`, `until`) und `--git-dir`/`--work-tree`; die Zeichenkette hinter `bash -c`, `powershell -Command`, `eval` ist Befehlstext; Zeilenfortsetzungen werden verbunden |
| S6 | `gitBefehle` gibt das Verzeichnis nach `)` zurück (bash) oder setzt es nach einem `cd` in Klammern auf „unbekannt“ (PowerShell); `popd` wird gelesen; der Rest der Startzeile eines Heredocs bleibt |
| S7 | Die CLI weist bei `warten`, `freigeben`, `nehmen` alles ab, was kein Bereichsname ist; `sperrDatei` ersetzt jedes Zeichen außer `[\w-]` durch `_` |
| dazu | `then`, `do`, `else` trennen nur als eigenes Wort (`git reset origin/do --hard` verlor sein `--hard`) |

Abweichungen vom Entwurf, mit Grund:
- `ohneDaten` unterscheidet bash und PowerShell (`ps`, aus `tool_name`): In PowerShell ist der Backtick das Fluchtzeichen und ein Backslash ein Pfad. Ohne die Unterscheidung hätte die neue Regel `cd C:\x\` ⏎ `git stash` zu einer Zeile verbunden und den Befehl versteckt. In doppelten Anführungszeichen gilt für PowerShell nur noch der Backtick (`"C:\x\"` endet am zweiten Anführungszeichen).
- `sperrDatei` bereinigt den Namen, statt zu werfen: Eine Ausnahme im Hook lässt den Befehl ungeprüft durch.
- PowerShell kennt keine Subshell; dort stellt `)` das Verzeichnis nicht wieder her, sondern macht es nach einem `cd` unbekannt (also dieses Repo).

Geprüft: 50 Tests grün (46 alte unverändert, 4 neue); die 4 neuen scheitern am Stand vor `e144ec3`; `claude plugin validate mods/may-kit-sperren` bestanden. Bekannt und nicht Teil der Stufe: Befehlsersetzung mit Backticks in bash (`echo \`git stash\``) wird weiter nicht gelesen.

---

## Stufe 2: `mods/may-kit-panel/hooks/kern.ts` (und eine Stelle in `register.tsx`)

### 2.1 Grundidee

Heute sucht jeder Parser seinen Marker mit einer Regex über die ganze Antwort. Neu liest eine gemeinsame Funktion die Antwort einmal als Markdown-Gliederung; alle Parser arbeiten nur noch auf ihr.

```ts
type Zeile = { t: string; art: 'frei' | 'kopf' | 'innen' | 'zaun' | 'zitat'; block: number }
/** Die Antwort Zeile für Zeile: frei, erste nicht leere Zeile eines Zauns (kopf), weitere Zaunzeilen, Zaunlinie, Zitat. */
export function gliedern(antwort: string): Zeile[]
```

Der Anhang enthält `gliedern` und alle Parser aus 2.2 als lauffähigen Prototyp (JavaScript); er wird nach `kern.ts` übertragen und typisiert, die Regeln bleiben.

- Zitat: Eine Zeile, die mit `>` beginnt (höchstens drei Leerzeichen davor), ist ein Beispiel und zählt nie (K6: heute zählt ein Hinweis dort halb). So zeigt `output-styles/marius.md` seine Muster; in 20.673 echten Antworten steht kein einziger Marker in einem Zitat.
- Zaun: Öffner `^[ \t]{0,3}(`{3,}|~{3,})(.*)$`, Schließer gleiches Zeichen, mindestens gleich lang, Rest leer. Ein offener Zaun läuft bis zum Ende.

### 2.2 Regeln je Marker (K1, K2, K9)

„Frei am Zeilenanfang“ heißt: in einem freien Abschnitt, Zeile nach `trim()` beginnt mit dem Marker. „Zaunkopf“ heißt: erste nicht leere Zeile eines Zauns.

| Marker | zählt, wenn | sonst |
|---|---|---|
| Wechselhinweis (fett, mit Doppelpunkt) | frei am Zeilenanfang und mit Modell auf derselben Zeile; bei mehreren gewinnt der **letzte**. Als Listenpunkt zählt er nicht | Beispiel |
| `Plan:` und die Planungszeile | freie Zeilen desselben Abschnitts hinter dem Hinweis; `Plan:` nur mit Pfad auf derselben Zeile (`[ \t]*` statt `\s*`) | ignoriert |
| Compact-Hinweis (fett) | frei am Zeilenanfang | Beispiel |
| `/compact …` | hinter dem letzten Wechsel- oder Compact-Hinweis: Zaunkopf des ersten Zauns, der damit beginnt; ersatzweise eine freie Zeile, die damit beginnt; findet sich dahinter nichts, dieselbe Suche hinter dem ersten Hinweis | ignoriert |
| Eskalationsblock | Marker allein auf der Zeile (ohne `*`, `#`, `:`): frei oder Zaunkopf | Beispiel |
| Review-Block | Marker allein auf der Zeile: frei oder Zaunkopf; Felder nur im Block (im Zaun bis zu dessen Ende, frei bis zur ersten Leerzeile oder zum nächsten Zaun); `*` in den Feldzeilen vorher entfernen; SHAs ohne Beachtung der Großschreibung, klein ausgegeben; bei mehreren Blöcken der letzte | Beispiel |
| Ergebnistabelle des Reviews | Tabellenkopf frei am Zeilenanfang | Beispiel |

Betroffene Funktionen: `modellAus` (`:520`), `compactAus` (`:631`), `reviewBlock`/`reviewInfo` (`:561-580`), `meldetReview` (`:655`), `eskaliert` (`:722`), `hinweisArt` (`:815`).

- `hinweisArt`: Reihenfolge wie heute (Eskalation, Wechsel, Review, Compact). „Review“ heißt: ein zählender Review-Block mit der Ja-Zeile (auch ohne Commits, wie heute); „Compact“: ein Compact-Hinweis frei am Zeilenanfang.
- `register.tsx:477-478` (`traegtHinweis`) hat eine eigene Markerliste: Die Funktion wandert exportiert nach `kern.ts` und heißt wahr bei einem Wechselhinweis frei am Zeilenanfang (mit oder ohne Modell), einem Compact-Hinweis, einem zählenden Review-Block oder `meldetReview`.
- `offeneFrage` und `HINWEISZEILE` (`:698-719`) bleiben unverändert.

**Beleg (21.12.):** Der Prototyp lief gegen die heutigen Parser über 20.673 Antworttexte aus `~/.claude/projects`. Wechselhinweise 326 → 327, Compact-Befehle 1.571 → 1.571 (alle gleich), Reviews 387 → 389, Eskalationen 28 → 27, Ergebnistabellen 411 → 406. Jede der 23 Abweichungen ist ein Lesefehler von heute: 13 Reviews mit falschen Commits (die `Commits:`-Zeile kam aus Prosa oder aus dem Compact-Befehl, in einem Fall zählte die Migrationsnummer `20261210132000` als Commit), 2 Reviews, die heute ausfallen, 1 Wechselhinweis, den ein früheres Vorkommen im Fließtext verdeckte, 1 Eskalation und 5 Tabellen, die nur im Fließtext oder im Compact-Befehl genannt waren. Kein echter Hinweis geht verloren.

### 2.3 Effort (K7)

`Effort:` mit Doppelpunkt wird gelesen, ebenso die Stufe direkt hinter dem Modell (`→ Sonnet high`, einmal in 327 Hinweisen; der Prototyp liest das noch nicht: `MODELL` um `(?:\s+(low|medium|high|xhigh)\b)?` erweitern, das Wort `Effort` hat Vorrang). `max` und ein fehlender Effort fallen weiter still auf `high` (die Typen `Modellwahl['effort']` und `EFFORTS` `:1159` kennen `max` nicht); ein Test hält das fest. Kein Toast: In den echten Antworten fehlte der Effort nie.

### 2.4 Auftragsblöcke (K3, `:920-996`)

- `ZAUN` erkennt auch `~~~`; Schließer nur mit gleichem Zeichen.
- Eine Kopfzeile zählt nur mit höchstens drei Leerzeichen Einzug (`z.replace(/^ {0,3}/, '')` statt `z.trim()`); tiefer eingerückt ist sie ein Beispiel.
- Im Auftragstext öffnet eine Zaunzeile mit Info-Text (z. B. mit `bash`) einen inneren Block; die nächste nackte Zaunzeile schließt ihn, erst die danach den Auftrag.
- Endet die Antwort in einem offenen Zaun, zählen die Kopfzeilen darin als `verworfen` (der Controller sagt es, statt sie still zu verlieren).
- `CLAUDE.md` §3c, ein Halbsatz: Ein Auftragstext mit eigenem Codeblock bekommt einen längeren Zaun (vier Backticks).

### 2.5 Tests (`mods/may-kit-panel/tests/hinweis.test.ts`, `team.test.ts`)

Je Regel aus 2.2 ein Paar „zählt“ / „zählt nicht“: Marker im Zaun eines Beispiels, im Inline-Code, mitten im Satz, im Zitat; zwei Wechselhinweise; `Plan:` mit Zeilenumbruch; `/compact` in Prosa vor dem Hinweis; fette Feldnamen und große SHAs im Review-Block. Für 2.4: innerer Zaun mit Info-Text, `~~~`-Beispiel, eingerückter Kopf, offener Zaun am Ende.

Prüfbefehle: `claude plugin test mods/may-kit-panel` (301 Tests heute grün), `claude plugin validate mods/may-kit-panel`. Ein Test, der scheitert, weil er das alte lockere Verhalten festhält, das eine Regel aus 2.2–2.4 ändert, wird angepasst; jeder andere rote Test heißt anhalten.

Version: `mods/may-kit-panel/.claude-plugin/plugin.json` 0.19.0 → 0.19.1.

---

## Invarianten und Risiken

- Stufe 1 darf nie weniger sperren als heute. Mehr falsche Sperren sind möglich (kurze Git-Sperre, Baumblockade bei `echo git stash` hinter `timeout`); das ist gewollt.
- Der Hook bleibt bei eigenen Fehlern offen (`:1205-1235`), das ändert dieser Plan nicht.
- Stufe 2: Eine echte Antwort, die ihren Hinweis anders setzt als in `output-styles/marius.md`, wird nicht mehr erkannt. Die Zählung über echte Antworten (Beleg in 2.2) zeigt dafür keinen Fall.
- Reihenfolge: Stufe 1 und Stufe 2 berühren verschiedene Dateien und sind getrennt zu committen.

---

## Stand (21.12., nach dem Kontowechsel)

- Stufe 1: fertig, `e144ec3` und `f40d619`, gepusht. Das Opus-Review ist gelaufen, siehe „Review findings e144ec3“.
- Stufe 2: umgesetzt, siehe „Stufe 2: umgesetzt“ unten. Review gelaufen, H1 und M1 nach der Eskalation entschieden und behoben.
- Verworfen: ein neuer Shell-Tokenizer (zu groß für die belegten Lücken); `if`/`while`/`until` als Trennwörter (schneiden Argumente ab, stattdessen Hüllen vor `git`); Marker im Zaun generell als Beispiel (der Compact-Befehl, der Review-Block und der Eskalationsblock stehen regelgemäß im Zaun, deshalb „Zaunkopf“); ein Hinweis im Zitat als echt (kein Vorkommen, und der Stil zeigt so seine Beispiele).
- Nebenbefund, nicht im Bericht: Am 21.12. schickte das Panel „Komprimiert. Weiter mit dem nächsten Abschnitt.“ (`kern.ts:73`, `register.tsx:635`), obwohl die Antwort davor mit einer Frage endete. Der Auslöser (Auto-Modus `register.tsx:1009` oder Compact-Knopf `:3019`) ist nicht geprüft; gehört zu Stufe 5.
- Bei Marius offen aus dem Review: S2, W4, W5, R1.

## Stufe 2: umgesetzt (21.12., Sonnet high)

- `kern.ts`: `gliedern` (exportiert, Typ `Zeile`), `modellAus`, `compactAus`, `reviewInfo` (über `reviewText`), `meldetReview`, `eskaliert`, `hinweisArt` nach 2.1/2.2; `traegtHinweis` jetzt exportiert aus `kern.ts`, `register.tsx` importiert sie. `offeneFrage` und `HINWEISZEILE` unverändert.
- Effort (2.3): `Effort:` mit Doppelpunkt oder ohne, ersatzweise die Stufe direkt hinter dem Modell (`MODELL` um `(low|medium|high|xhigh)` erweitert, das Wort `Effort` hat Vorrang); `max` und fehlend fallen still auf `high`, ein Test hält das fest.
- Auftragsblöcke (2.4): `ZAUN` mit `~~~`, Schließer gleiches Zeichen; Kopf nur mit höchstens drei Leerzeichen Einzug; innerer Block bei Zaunzeile mit Info-Text von mindestens der Länge des Auftragszauns (kürzere Zäune sind schon Text); offener Zaun am Ende zählt seine Köpfe als `verworfen`; `CLAUDE.md` §3c bekam den Halbsatz (vier Backticks).
- Abweichung vom Plan: `traegtHinweis` zählt jeden Review-Block, nicht nur einen mit der Ja-Zeile (die Zeile wählt nur, welche Antwort die Zeile liest; `reviewInfo` und `hinweisArt` prüfen das Ja).
- Belege: `claude plugin test mods/may-kit-panel` 313 grün (301 alte unverändert + 12 neue); 11 der 12 neuen scheitern am Stand vor Stufe 2 (der zwölfte prüft `gliedern` selbst); `claude plugin validate` bestanden; über 20.691 echte Antworten liefert `kern.ts` dieselben Zahlen wie der Prototyp (Wechsel 328, Compact 1.573, Reviews 390, Eskalationen 27, Tabellen 407) und weicht in keinem Fall vom Prototyp ab.

## Review findings fd38798

Opus high (Subagent), 21.12. Ein High, zwei Medium, sieben Low. Der Reviewer hat nichts im Worktree geändert; Experimente in `scratchpad\review-fd38798\`.

| Befund | Ergebnis |
|---|---|
| **H1** `kern.ts:1101-1118`: Die Regel „Zaunzeile mit Info-Text im Auftragstext öffnet einen inneren Block“ verbraucht die nackte Zaunzeile, die nach CommonMark den Auftrag schließt. Ein Auftrag, der mit einem Codeblock endet, schluckt den nächsten Auftrag (still, `verworfen: 0`) oder gilt als verworfen, wenn er der letzte ist; alt wurden beide gelesen | fixed (Entscheidung unten): zwei Lesarten, es gilt die, nach der kein Zaun offen bleibt; sonst nicht gesendet |
| **M1** `kern.ts:1102-1118`: Quadratische Laufzeit derselben Regel, wenn der Auftrag nicht endet (360 KB: 8,7 s, alt 15 ms); praktisch nur bei künstlichen Eingaben | fixed mit H1: die Suche endet am nächsten Kopf |
| **M2** `ZAUNLINIE`, `ZAUN`: Ein Backtick-Öffner mit Backticks im Info-Text ist Inline-Code, öffnete aber einen Zaun, der nie schloss und den Rest der Antwort schluckte (Compact-Hinweis, Wechselhinweis dahinter gingen verloren) | fixed in `6c86496`, zwei Tests, die am Stand davor scheitern |
| **L7** Tests zum Review-Block fingen den Fehler des Belegs nicht (alter Parser bestand sie) | fixed in `6c86496`: Block ohne Commits-Zeile plus Compact-Befehl mit `Commits:`, Migrationsnummer in einer Prosa-Zeile, CRLF |
| **L1** Formen, die die alten Parser lasen (Wechselhinweis als Listenpunkt oder in Tabelle, Review-Marker als Überschrift oder fett, Tabelle mit vorangestellter Spalte) | discarded: vom Plan gewollt, in 20.691 echten Antworten kein Fall; Folge einer übersehenen Eskalation ist „kein Schritt“ (sichere Richtung) |
| **L2** Review-Block frei mit Leerzeile direkt hinter dem Marker: `traegtHinweis` wahr, `reviewInfo` null | discarded: der Stil setzt die Felder direkt unter den Marker, kein Fall in den echten Antworten; harmlos (die Zeile liest die Nachricht, findet kein Review) |
| **L3** Letzter Review-Block gewinnt: ein späterer Beispielblock im Zaun mit „No“ überdeckt einen echten davor; Eskalations- oder Review-Block als Zaunkopf zählt immer als echt | discarded: vor dem Commit schon so, vom Plan angenommen (Beispielblöcke stehen im Stil nicht als Zaunkopf) |
| **L4** Compact-Befehl vor dem Hinweis wird zum nackten `/compact`; Befehl im Zaun erst in der zweiten Zeile wird nicht gefunden | discarded: widerspricht dem Stil (Befehl hinter dem Hinweis, als Zaunkopf, 1.574 von 1.574 echten Fällen); die Suche nach der ersten Zeile hieße, `/compact` in jedem Beispielzaun zu lesen |
| **L5** Auftragskopf mit Tab-Einzug verschwindet still (weder Auftrag noch verworfen) | discarded: dieselbe Regel wie vier Leerzeichen (eingerückt = Beispiel), vom Plan gewollt; kein Fall |
| **L6** Das Wort Effort gewinnt überall auf der Zeile (auch im Begründungssatz); `Haiku, low` ohne das Wort ergibt `high` | discarded: vom Stil nicht gedeckt (Effort steht im Hinweis als „Effort <Stufe>“); `high` ist die sichere Vorgabe |

### Entscheidung zu H1 und M1 (21.12., Fable high nach der Eskalation)

- Geprüft: Beide Fehlerfälle des Reviewers treffen zu. In 135 echten Aufträgen (109 Antworten aus `~/.claude/projects`) kam kein einziger Codeblock im Auftragstext vor; die Regel ist also weder durch echte Fälle gestützt noch widerlegt, entschieden wird nach der Fehlerfolge.
- Entschieden: Die Regel aus §2.4 bleibt, aber nicht mehr allein. Hat der Auftragstext eine Zaunzeile mit Info-Text im gleich kurzen Zaun, gibt es zwei Lesarten: die des Chats (die erste nackte Zaunzeile schließt den Auftrag) und die Schachtelung (sie schließt den inneren Block, die nächste den Auftrag). Es gilt die Lesart, nach der hinter dem Auftrag bis zum nächsten Kopf oder zum Ende der Antwort kein Zaun offen bleibt (`gehtAuf`). Gehen beide auf oder keine, wird der Auftrag nicht gesendet und als verworfen gezählt (Toast); gelesen wird hinter dem Ende weiter, das der Chat zeigt. Ein geratener Auftrag an einen Arbeiter, der ohne Rückfrage läuft, ist teurer als ein nicht gesendeter.
- Verworfen: die Regel streichen (ein geschachtelt geschriebener Auftrag ginge wieder gekürzt hinaus, K3); der Vorschlag des Reviewers allein (Rückfall nur ohne Ende oder über einen Kopf hinweg): ein Auftrag, der mit einem Codeblock endet und dem ein Compact-Zaun folgt, bekäme die Zeilen dazwischen in seinen Text.
- Umsetzung: `auftragsEnde` und `gehtAuf` in `kern.ts`; die Suche der Schachtelung endet am nächsten Kopf hinter dem ersten Ende, damit ist sie je Auftrag auf dessen Abschnitt begrenzt (M1). Auf dem Opus-Rang selbst umgesetzt, weil nach der Entscheidung genau ein kleiner Schritt in einer Funktion blieb.
- Belege: 316 Tests grün; die zwei neuen (Lesarten, Laufzeit) scheitern am Stand `6c86496`; 4.000 Wiederholungen der M1-Gruppe unter 1,5 s und alle gelesen; über die 135 echten Aufträge liefert `auftraegeLesen` dasselbe wie vor Stufe 2; `claude plugin validate` bestanden.
- Nicht geprüft: Die Korrektur selbst hat kein zweiter Prüfer gesehen.

## Review findings e144ec3

Opus-Review am 21.12. (Subagent, high): kein Critical, kein High. Behoben in `f40d619`.

| Nr. | Grad | Befund | Ergebnis |
|---|---|---|---|
| 1 | Medium | Die Kommentarregel verwarf den Rest der Zeile auch dort, wo die Shell keinen Kommentar liest (`a\ #b`, `${x:-a #b}`) | fixed: Der Text bleibt, nur die Anführungszeichen gehen |
| 2 | Medium | Eine Klammer in Daten oder einem `case`-Muster ließ ein `cd` aus der inneren Shell hinaus | fixed: eigene Marken statt Klammern; behaltene Zeichenketten ohne Trennzeichen; nach `)` gilt das alte Verzeichnis nur in diesem Repo |
| 3 | Medium | Backtick galt in bash in doppelten Anführungszeichen als Fluchtzeichen (bestand vorher) | fixed |
| 4 | Medium | Innere Shells mit Optionswerten, `-ec`, `cmd /c`, Shell über Pfad in Anführungszeichen (bestand vorher) | fixed |
| 5 | Low | `"$(git stash)"` und `` `git stash` `` wurden nicht gelesen (bestand vorher) | fixed |
| 6 | Low | `freigeben <Pfad>` gab im Hook alle Sperren frei | fixed |
| 7 | Low | Exponentielle Laufzeit in `HUELLE_ARG` | fixed |
| 8 | Low | Quadratische Laufzeit der Shell-Prüfung | fixed |
| 9 | Low | Eine Testzusicherung zu S7 griff nicht | fixed |
| 10 | Low | Veralteter Kommentar | fixed |

Geprüft: 54 Tests grün, fünf davon scheitern an `e144ec3`; der Differenzvergleich des Prüfers (22.846 Eingaben, beide Shells, zwei Verzeichnisse) zeigt gegen den Stand vor `e144ec3` und gegen `e144ec3` je 0 Fälle „vorher geschützt, jetzt nicht“.

Bekannte Lücken, die bleiben (bestanden vorher, nicht Teil der Stufe): ein `cd` im Rumpf einer Funktion gilt als ausgeführt; `cat <<EOF | sh` mit einem Git-Aufruf im Rumpf; `find … -exec git rm`; ein `case`-Muster in einer gewöhnlichen Subshell, die in diesem Repo beginnt (`(case x in a) cd ../anders;; esac); git stash`).

## Anhang: Prototyp der Parser (Stufe 2)

Geprüft wie oben beschrieben. `effortGenannt` diente nur der Zählung und entfällt.

```js
// Prototype of the stage-2 marker parsers (plan 2026-12-21-stufe-1-2, §2). Pure, no imports.

const NEXT = /^\*\*(?:Weiter|Next):\*\*/;
const COMPACT_NOW = /^\*\*(?:Compact now|Jetzt komprimieren):\*\*/;
const ESK = /^(?:OPUS ESCALATION RECOMMENDED|OPUS-ESKALATION EMPFOHLEN)$/;
const REVIEW = /^(?:REVIEW RECOMMENDATION|REVIEW-EMPFEHLUNG)$/;
const TABELLE = /^\|\s*(?:Finding|Befund)\s*\|\s*(?:Result|Ergebnis)\s*\|/;
const ZITAT = /^[ \t]{0,3}>/;
const ZAUN = /^[ \t]{0,3}(`{3,}|~{3,})(.*)$/;

/**
 * The answer line by line: `t` the trimmed text, `art` "frei" (outside any fence), "kopf" (first non-blank
 * line of a fence), "innen" (further lines of a fence), "zaun" (a fence line itself), "zitat" (a quoted line:
 * the style shows its examples that way). `block` numbers the fences.
 */
export function gliedern(antwort) {
  const aus = [];
  let zaun = null;
  let block = 0;
  let kopfOffen = false;
  for (const roh of String(antwort).split(/\r?\n/)) {
    const m = roh.match(ZAUN);
    if (zaun === null) {
      if (m) {
        zaun = m[1];
        block++;
        kopfOffen = true;
        aus.push({ t: roh.trim(), art: "zaun", block });
      } else if (ZITAT.test(roh)) aus.push({ t: roh.trim(), art: "zitat", block: 0 });
      else aus.push({ t: roh.trim(), art: "frei", block: 0 });
      continue;
    }
    if (m && m[1][0] === zaun[0] && m[1].length >= zaun.length && m[2].trim() === "") {
      zaun = null;
      aus.push({ t: roh.trim(), art: "zaun", block });
      continue;
    }
    const t = roh.trim();
    aus.push({ t, art: kopfOffen && t ? "kopf" : "innen", block });
    if (t) kopfOffen = false;
  }
  return aus;
}

const MODELL = /\/model`?\s*(?:→|->)\s*(Opus|Sonnet|Haiku|Fable)\b/i;

/** Index of the last free line that is a switch hint with a model, or -1. */
function nextZeile(z) {
  for (let i = z.length - 1; i >= 0; i--) if (z[i].art === "frei" && NEXT.test(z[i].t) && MODELL.test(z[i].t)) return i;
  return -1;
}

/** The `/compact …` line behind line `ab`: the head of the first fence that starts with it, else a free line. */
function compactHinter(z, ab) {
  let freie = null;
  for (let i = ab + 1; i < z.length; i++) {
    if (!/^\/compact\b/.test(z[i].t)) continue;
    if (z[i].art === "kopf") return z[i].t;
    if (z[i].art === "frei" && freie === null) freie = z[i].t;
  }
  return freie;
}

export function compactAus(antwort, z = gliedern(antwort)) {
  let ab = -1;
  for (let i = z.length - 1; i >= 0; i--)
    if (z[i].art === "frei" && (COMPACT_NOW.test(z[i].t) || NEXT.test(z[i].t))) {
      ab = i;
      break;
    }
  if (ab < 0) return null;
  // the hint that carries the command: the first of the answer's last run of hints
  let erster = ab;
  for (let i = 0; i < z.length; i++)
    if (z[i].art === "frei" && (COMPACT_NOW.test(z[i].t) || NEXT.test(z[i].t))) {
      erster = i;
      break;
    }
  return compactHinter(z, ab) ?? (erster !== ab ? compactHinter(z, erster) : null);
}

export function modellAus(antwort) {
  const z = gliedern(antwort);
  const i = nextZeile(z);
  if (i < 0) return null;
  const zeile = z[i].t.replace(NEXT, "");
  const m = zeile.match(MODELL);
  const e = zeile.match(/Effort:?\s+(low|medium|high|xhigh)\b/i);
  const compactBefehl = /\/compact\b/.test(zeile) ? compactAus(antwort, z) ?? "/compact" : null;
  let plan = null;
  let planung = false;
  // the hint's own paragraph: free lines up to a blank line or a fence
  for (let j = i + 1; j < z.length && z[j].art === "frei" && z[j].t !== ""; j++) {
    const p = z[j].t.match(/^Plan:[ \t]*`?([^`\s·]+)`?/);
    if (p && plan === null) plan = p[1];
    if (/^Phase:[ \t]*planning$/i.test(z[j].t)) planung = true;
  }
  return { modell: m[1].toLowerCase(), effort: (e?.[1] ?? "high").toLowerCase(), effortGenannt: Boolean(e), compactBefehl, compactOffen: compactBefehl !== null, plan, planung };
}

export const eskaliert = (antwort) => gliedern(antwort).some((l) => (l.art === "frei" || l.art === "kopf") && ESK.test(l.t));

/** The lines of the last review block: in a fence up to its end, free up to the first blank line or fence. */
function reviewBlock(z) {
  for (let i = z.length - 1; i >= 0; i--) {
    if (!REVIEW.test(z[i].t)) continue;
    if (z[i].art === "kopf") {
      const aus = [];
      for (let j = i + 1; j < z.length && z[j].block === z[i].block && z[j].art !== "zaun"; j++) aus.push(z[j].t);
      return aus;
    }
    if (z[i].art === "frei") {
      const aus = [];
      for (let j = i + 1; j < z.length && z[j].art === "frei" && z[j].t !== ""; j++) aus.push(z[j].t);
      return aus;
    }
  }
  return null;
}

export function reviewInfo(antwort) {
  const zeilen = reviewBlock(gliedern(antwort));
  if (!zeilen) return null;
  const b = zeilen.map((l) => l.replace(/\*/g, "")).join("\n");
  if (!/(?:Opus review recommended|Opus-Review empfohlen):\s*(?:Yes|Ja)/i.test(b)) return null;
  const zeile = b.match(/Commits:\s*([^\n]*)/)?.[1] ?? "";
  const shas = (zeile.match(/\b[0-9a-f]{7,40}\b/gi) ?? []).map((s) => s.toLowerCase());
  if (shas.length === 0) return null;
  const m = b.match(/(?:Model|Modell)\s*\/\s*Effort:\s*(Opus|Sonnet)\s*\/\s*(low|medium|high|xhigh)\b/i);
  return { shas, modell: m?.[1] ?? "Opus", effort: (m?.[2] ?? "high").toLowerCase(), parallel: /^[ \t]*-?[ \t]*Parallel:[ \t]*(?:Yes|Ja)\b/im.test(b) };
}

export const meldetReview = (antwort) => gliedern(antwort).some((l) => l.art === "frei" && TABELLE.test(l.t));
```

**Next:** first `/compact`, then `/model` → Sonnet, Effort high. Stufe 2 ist festgelegt und am Prototyp geprüft.
