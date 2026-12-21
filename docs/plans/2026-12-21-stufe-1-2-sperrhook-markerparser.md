# Plan: Stufe 1 (Befehlserkennung des Sperr-Hooks) und Stufe 2 (Markerparser des Panels)

**Status: Entwurf, noch nicht fertig und noch nicht freigegeben.** Siehe „Stand vor Kontowechsel“ am Ende.

Grundlage: `docs/reviews/2026-12-21-gesamtreview.md`, Abschnitt „Vorschlag der Stufen“, Befunde S1, S5, S6, S7 (Stufe 1) und K1, K2, K3, K6, K7, K9 (Stufe 2). Auftrag von Marius am 21.12.: „ja, fang mit stufe 1 und 2 an … entscheide das [Modell] und switche“.

Gearbeitet wird nur im Worktree `may-kit-ohne-klick` auf `dev`; Commits mit `git commit --only`, danach gleich pushen. Nach `main` geht nichts ohne Marius' Wort.

## Modellwahl (entschieden)

- Planung: auf der Opus-Stufe (läuft auf Fable high), weil Stufe 1 Sicherheitslogik ist und beide Stufen Parser mit vielen Aufrufern ändern.
- Umsetzung: Sonnet high nach diesem Plan, sobald er fertig ist. Die Ursachen sind belegt (Proben im Review), der Plan gibt Regeln und Testfälle wörtlich vor.
- Danach Opus-Review, Pflicht für Stufe 1 (Sicherheitslogik); Stufe 2 mit, weil der Auto-Modus an den Parsern hängt.

---

## Stufe 1: `mods/may-kit-sperren/hooks/sperren.mjs`

Die Architektur bleibt: `ohneDaten` entfernt Daten aus dem Befehlstext, `gitBefehle` zerlegt in Segmente und liest `git`-Aufrufe per Regex. Kein neuer Tokenizer. Grundsatz wie bisher (`:313`): im Zweifel sperren statt nicht sperren.

### 1.1 `ohneDaten` (`:139-178`) — S1, Teile von S5 und S6

Der Scanner läuft weiter Zeichen für Zeichen. Neu, in dieser Reihenfolge je Zeichen außerhalb von Anführungszeichen:

1. **Zeilenfortsetzung:** `\` oder `` ` `` direkt vor `\n` oder `\r\n` wird zu einem Leerzeichen (bash und PowerShell).
2. **Maskierung:** `\` gefolgt von einem beliebigen anderen Zeichen: beide Zeichen gehen unverändert in die Ausgabe, das zweite öffnet kein Anführungszeichen (`don\'t`).
3. **Kommentar:** `#` am Textanfang oder nach Leerraum (nicht nach anderen Zeichen: `$#`, `${#x}`, `a#b` sind keine Kommentare) verwirft alles bis zum Zeilenende; der Zeilenumbruch bleibt. Gilt für bash und PowerShell.
4. **Nicht geschlossenes Anführungszeichen:** bisher „Daten bis zum Ende“ (blendet den Rest aus, S1). Neu: das öffnende Zeichen wird verworfen und der Rest als Befehlstext weitergelesen (`i++` statt Sprung ans Ende). Ein echtes offenes Anführungszeichen ist in der Shell ein Syntaxfehler; kommt es hier vor, haben wir falsch gelesen, also sperren.
5. **Shell in der Shell (S5):** Steht vor dem öffnenden Anführungszeichen in der bisherigen Ausgabe `aus` ein Aufruf nach dem Muster
   `(?:^|[\s;&|(])(?:\S*[\\/])?(?:(?:ba|z|da)?sh|pwsh|powershell)(?:\.exe)?(?:\s+-[\w-]+)*\s+-(?:l?c|Command)\s+$` (ohne Beachtung der Großschreibung) oder `(?:^|[\s;&|(])eval\s+$`, dann ist der Inhalt Befehlstext: Ausgabe `(` + `ohneDaten(inhalt, daten, anfuehrung)` + `)`. Die Klammern machen daraus eine Subshell für 1.3 (ein `cd` darin gilt danach nicht weiter).
6. **Heredoc (`:142`, S6):** Der Rest der Startzeile bleibt erhalten: dritte Gruppe `([^\n]*)` hinter dem Endwort, Ersatz `"<<H$3"`. `cat <<EOF > x; git stash` ⏎ … ⏎ `EOF` ergibt `cat <<H > x; git stash`.

`cliAufruf` (`:1113`) nutzt `ohneDaten` mit `daten = /[\s;&|#]/`: Die Regeln 1–4 und 6 gelten dort ebenso; Regel 5 darf für `cliAufruf` nicht greifen (Kommentar `:1110-1111`: ein Aufruf in `bash -c "…"` bleibt Daten). Dafür bekommt `ohneDaten` einen vierten Parameter `innen = true`, `cliAufruf` übergibt `false`.

### 1.2 `GIT_AUFRUF` (`:300-301`) — S5

```js
const HUELLE = String.raw`(?:env|time|nice|command|xargs|sudo|nohup|exec|timeout|stdbuf|if|elif|while|until|!)`;
const HUELLE_ARG = String.raw`(?:-[sk]\s+\S+|-\S+|\d[\w.]*)`; // Optionen, Dauer (120, 5m), -s KILL
// GIT_AUFRUF: ^\s*(?:&\s*)?(?:HUELLE(?:\s+HUELLE_ARG)*\s+|[A-Za-z_]\w*=\S*\s+)*(?:\S*[\\/])?git(?:\.exe)?(GLOBAL*)\s+([\w-]+)([^\n]*)$
// GLOBAL neu zusätzlich: --(?:git-dir|work-tree|namespace)(?:=|\s+)\S+   (vor der allgemeinen Form --[\w-]+(?:=\S+)?)
```

`--git-dir` und `--work-tree` ändern das Ziel nicht: Es gilt weiter dieses Repo (sperren statt nicht).

Schlüsselwörter als Trenner (`:99`, `:325`): `then`, `do`, `else` trennen nur noch als eigenes Wort, nicht als Teil eines Pfads oder Branchnamens: `(?<![\w/.-])(?:then|do|else)(?![\w/.-])`. Heute schneidet `git reset origin/do --hard` das `--hard` ab.

### 1.3 `gitBefehle` (`:322-340`) — S6

- Zerlegen mit Fanggruppe, damit `(` und `)` sichtbar bleiben: `split(/(&&|\|\||[;&|\n(){}]|…Schlüsselwörter…)/)`.
- Neuer vierter Parameter `ps = false`; `klassifizieren` übergibt `event.tool_name === "PowerShell"`.
- bash: bei `(` den Stand `hier` auf einen Stapel legen, bei `)` zurückholen (leerer Stapel: nichts tun). PowerShell: Klammern ändern nichts (dort ist `( … )` keine Subshell).
- `pushd`/`Push-Location` legen `hier` auf einen zweiten Stapel, `popd`/`Pop-Location` holen ihn zurück; leerer Stapel ergibt `null` (unbekannt, also dieses Repo).

### 1.4 CLI (`:1134-1198`) — S7

- `warten`, `nehmen`, `freigeben`: Der Bereich muss `gueltigerBereich` erfüllen; bei `freigeben` zusätzlich erlaubt: leer und `alle`. Sonst Meldung „Unbekannter Bereich …“ und Exit 1. Die Prüfung steht vor jedem `sperreLesen(bereich)`.
- `sperrDatei` (`:568`) wirft bei einem Namen, der `/^[\w-]+$/` nicht erfüllt (zweite Schranke, falls ein Aufrufer die Prüfung vergisst).
- Pre-Hook `:910` (`freigeben` aus dem Befehlstext): unverändert, dort wird nur gegen `s.bereich` der eigenen Sperren verglichen.

### 1.5 Tests (`mods/may-kit-sperren/tests/sperren.test.mjs`)

Neuer Test „command text that hides a git call“ mit `bash(cmd)` → erwartetes `bereiche` und `baum`:

| Befehl | bereiche | baum |
|---|---|---|
| `# don't forget` ⏎ `git stash` | `["git"]` | true |
| `echo don\'t; git stash; echo 'x'` | `["git"]` | true |
| `echo "it's fine" && git commit -m "x y"` | `["git"]` | false |
| `echo 'unclosed; git stash` | `["git"]` | true |
| `if ! git commit -m "a b"; then echo x; fi` | `["git"]` | false |
| `timeout 120 git commit -m x` | `["git"]` | false |
| `timeout -s KILL 5m git stash` | `["git"]` | true |
| `nohup git pull &` | `["git"]` | true |
| `bash -c "git stash"` | `["git"]` | true |
| `powershell -NoProfile -Command "git reset --hard"` | `["git"]` | true |
| `git \` ⏎ `stash` | `["git"]` | true |
| `git --git-dir /x/.git stash` | `["git"]` | true |
| `(cd /anderes/repo && git status); git stash` | `["git"]` | true |
| `pushd /anderes/repo; popd; git stash` | `["git"]` | true |
| `cat <<EOF > x; git stash` ⏎ `text` ⏎ `EOF` | `["git"]` | true |
| `git reset origin/do --hard` | `["git"]` | true |
| `echo "$#"; echo ${#a}; git status` | `[]` | false |
| `grep -n "git stash" datei` | `[]` | false |
| `git commit -m "fix: don't stash"` | `["git"]` | false |
| `cd /anderes/repo && git stash` | `[]` | false |

Dazu für PowerShell (`tool_name: "PowerShell"`): `(cd C:\anderes); git stash` → `[]`, false. CLI: `freigeben ../../x` und `warten tippfehler` enden mit Exit 1 und löschen nichts (Datei außerhalb des Zustandsordners anlegen, danach muss sie noch da sein).

Prüfbefehl: `node --test mods/may-kit-sperren/tests/sperren.test.mjs` (mit Dateiname; das Verzeichnis als Argument scheitert auf Node 24, Befund R8). Alle 46 bisherigen Tests bleiben grün; scheitert einer, der nicht von den Regeln oben gedeckt ist: anhalten.

Version: `mods/may-kit-sperren/.claude-plugin/plugin.json` 1.3.4 → 1.3.5.

---

## Stufe 2: `mods/may-kit-panel/hooks/kern.ts` (und eine Stelle in `register.tsx`)

### 2.1 Grundidee

Heute sucht jeder Parser seinen Marker mit einer Regex über die ganze Antwort. Neu liest eine gemeinsame Funktion die Antwort einmal als Markdown-Gliederung; alle Parser arbeiten nur noch auf ihr.

```ts
type Abschnitt = { zaun: boolean; zeilen: string[] }
/** Die Antwort als Folge freier Abschnitte und Codezäune; Zitatzeichen am Zeilenanfang sind entfernt. */
export function gliedern(antwort: string): Abschnitt[]
```

- Zitat: `^(?:[ \t]{0,3}>[ \t]?)+` wird je Zeile entfernt. Ein Hinweis im Zitatblock zählt damit ganz (K6); Beispiele gehören in einen Codezaun.
- Zaun: Öffner `^[ \t]{0,3}(`{3,}|~{3,})(.*)$`, Schließer gleiches Zeichen, mindestens gleich lang, Rest leer. Ein offener Zaun läuft bis zum Ende.

### 2.2 Regeln je Marker (K1, K2, K9)

„Frei am Zeilenanfang“ heißt: in einem freien Abschnitt, Zeile nach `trim()` beginnt mit dem Marker. „Zaunkopf“ heißt: erste nicht leere Zeile eines Zauns.

| Marker | zählt, wenn | sonst |
|---|---|---|
| Wechselhinweis (fett, mit Doppelpunkt) | frei am Zeilenanfang; bei mehreren gewinnt der **letzte** | Beispiel |
| `Plan:` und die Planungszeile | freie Zeilen desselben Abschnitts hinter dem Hinweis; `Plan:` nur mit Pfad auf derselben Zeile (`[ \t]*` statt `\s*`) | ignoriert |
| Compact-Hinweis (fett) | frei am Zeilenanfang | Beispiel |
| `/compact …` | hinter dem letzten Wechsel- oder Compact-Hinweis: Zaunkopf des ersten Zauns, der damit beginnt; ersatzweise eine freie Zeile, die damit beginnt | ignoriert |
| Eskalationsblock | Marker allein auf der Zeile (ohne `*`, `#`, `:`): frei oder Zaunkopf | Beispiel |
| Review-Block | Marker allein auf der Zeile: frei oder Zaunkopf; Felder nur im Block (im Zaun bis zu dessen Ende, frei bis zur ersten Leerzeile oder zum nächsten Zaun); `*` in den Feldzeilen vorher entfernen; SHAs ohne Beachtung der Großschreibung, klein ausgegeben; bei mehreren Blöcken der letzte | Beispiel |
| Ergebnistabelle des Reviews | Tabellenkopf frei am Zeilenanfang | Beispiel |

Betroffene Funktionen: `modellAus` (`:520`), `compactAus` (`:631`), `reviewBlock`/`reviewInfo` (`:561-580`), `meldetReview` (`:655`), `eskaliert` (`:722`), `hinweisArt` (`:815`). `register.tsx:477-478` (`traegtHinweis`) hat eine eigene Markerliste: wandert als exportierte Funktion nach `kern.ts` und nutzt dieselben Regeln.

### 2.3 Effort (K7)

`Effort:` mit Doppelpunkt wird gelesen. `max` und ein fehlender Effort fallen weiter auf `high` (die Typen `Modellwahl['effort']` und `EFFORTS` `:1159` kennen `max` nicht); ein Test hält das fest. **Offen, siehe unten:** ob ein fehlender Effort einen Toast bekommen soll.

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
- Stufe 2: Eine echte Antwort, die ihren Hinweis anders setzt als in `output-styles/marius.md`, wird nicht mehr erkannt. Deshalb vor der Umsetzung die Zählung über echte Antworten (siehe Stand).
- Reihenfolge: Stufe 1 und Stufe 2 berühren verschiedene Dateien und sind getrennt zu committen.

---

## Stand vor Kontowechsel

Geschrieben am 21.12. auf Fable high, mitten in der Planung.

**Erledigt:**
- Gesamtreview, Bericht und Plan auf `dev` (`f459037`), gepusht.
- Marius hat Stufe 1 und 2 freigegeben und die Modellwahl mir überlassen (Entscheidung oben).
- Für die Planung gelesen: `sperren.mjs:84-370`, `:1100-1201`, `:560-572`, `:896-925`; `kern.ts:496-660`, `:660-820`, `:900-996`; `register.tsx:462-480`.
- Dieser Entwurf: Stufe 1 ist bis auf die Gegenprobe vollständig, Stufe 2 bis auf die zwei offenen Punkte.

**Woran ich gerade war:** Das Skript `C:\Users\avatis\AppData\Local\Temp\claude\s\661852304767\scratchpad\marker-zaehlung.mjs` ist geschrieben, aber noch nicht gelaufen. Es zählt über die Transkripte unter `C:\Users\avatis\.claude\projects`, wo die Marker in echten Antworten stehen (Zeilenanfang, Zaunkopf, im Zaun, mitten im Satz, im Zitat, als Listenpunkt) und welche Effort-Schreibweisen vorkommen. Aufruf: `node <Skript> C:/Users/avatis/.claude/projects`. Der Scratchpad kann nach einem Neustart leer sein; dann das Skript nach der Beschreibung hier neu schreiben.

**Vermutungen und ihr Beleg:**
- Die Hinweise stehen in echten Antworten am Zeilenanfang, der `/compact`-Befehl und der Review-Block als Zaunkopf. Beleg bisher nur die Muster in `output-styles/marius.md` und meine eigenen Antworten; die Zählung fehlt.
- Die Regeln aus 1.1–1.3 decken die Proben des Reviews (S1, S5, S6 bestätigt mit `klassifizieren`). Nicht gegengeprüft: die Regexe aus 1.2 sind entworfen, nicht ausgeführt.
- „Komprimiert. Weiter mit dem nächsten Abschnitt.“ schickt das Panel (`kern.ts:73`, `register.tsx:635`), nicht Marius. Am 21.12. kam der Satz, obwohl die Antwort davor mit einer Frage endete; welcher Weg ihn ausgelöst hat (Auto-Modus `register.tsx:1009` oder Compact-Knopf), ist nicht geprüft und steht nicht im Bericht.

**Verworfene Wege:**
- Neuer Shell-Tokenizer für den Sperr-Hook: zu groß für diese Stufe, die gezielten Regeln reichen für die belegten Lücken.
- `if`, `while`, `until` als weitere Trennwörter: schneidet Argumente ab (`origin/if-x`); stattdessen als Hülle vor `git`.
- Nach `)` das Verzeichnis generell „unbekannt“ setzen: einfacher, aber falsche Sperren; stattdessen nach Shell unterscheiden (`ps`).
- Marker im Zaun generell als Beispiel werten: geht nicht, der `/compact`-Befehl, der Review-Block und der Eskalationsblock stehen regelgemäß im Zaun; deshalb die Regel „Zaunkopf“.
- Plan-Modus mit Freigabedialog: nicht benutzt, weil Marius den Start und den Wechsel ausdrücklich angeordnet hat und die Sitzung als nicht interaktiv gemeldet ist.

**Offene Entscheidungen:**
- 2.3: Soll ein Wechselhinweis ohne Effort einen Toast bekommen oder still auf `high` fallen (Entwurf: still, mit Test)?
- 2.2: Zählt ein Hinweis als Listenpunkt (`- ` davor)? Hängt an der Zählung.
- Aus dem Review weiter bei Marius: S2, W4, W5, R1.

**Nächster konkreter Schritt:**
1. Zählung laufen lassen und die Regeln in 2.2 daran prüfen (besonders Listenpunkt, Zitat, Effort-Schreibweisen).
2. Die Regexe aus 1.2 und die Tabelle aus 1.5 mit einer Probe gegen `klassifizieren` abgleichen (nur lesen, Skript im Scratchpad).
3. Status oben auf „fertig“ setzen, committen, pushen.
4. Antwort mit dem Wechselhinweis auf Sonnet high, Plan-Zeile mit diesem Pfad und „then Opus review“, davor komprimieren.

**Modell für den nächsten Schritt:** Schritte 1–3 auf der Opus-Stufe (Fable oder Opus, high reicht), Umsetzung danach Sonnet high.
