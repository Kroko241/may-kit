# Restbefunde des Gesamtreviews: Plan

Stand 2026-12-21, Basis `dev` `c4999bb` (Stufen 1 und 2 fertig, PR #24 offen, nichts live). Bericht: `docs/reviews/2026-12-21-gesamtreview.md`. Auftrag von Marius: alle offenen Befunde beheben, so schnell wie möglich.

Dieser Hauptplan legt Spuren, Dateibesitz, Reihenfolge, Modelle und Prüfungen fest. Die Einzelheiten je Befund stehen in fünf Teilplänen. **Wo ein Teilplan und dieser Hauptplan sich widersprechen, gilt der Hauptplan** (vor allem bei Commit-Zuschnitt, Version, Doku und `CLAUDE.md`).

| Teilplan | Befunde |
|---|---|
| `docs/plans/2026-12-21-restbefunde-sperren.md` | S2–S4, S8–S18, Lücken L1–L5 |
| `docs/plans/2026-12-21-restbefunde-auto.md` | N1 (neu), A1, A4–A6, A8–A14, A16–A19, R9, C12 |
| `docs/plans/2026-12-21-restbefunde-team.md` | C1–C11, K4, K5, K8, K10–K14, tote Exporte, A20 |
| `docs/plans/2026-12-21-restbefunde-werkzeuge.md` | W1–W20, A2, A3, A7, A15, R8, `hooks/model-line.mjs`, §7 als MCP-Anweisungen |
| `docs/plans/2026-12-21-restbefunde-regeln.md` | R1–R7, Regeltexte aus den anderen Teilplänen |

Alle 83 offenen Befunde sind zugeordnet. Verworfen nach Prüfung am Code: A7 (die Engine legt `env` über die Host-Umgebung; nur ein Kommentar). R4 und R5 sind Messwerte; behoben werden ihre Ursachen (Regeln, Kappung `autoCompactWindow`, Messung W7).

## Entscheidungen von Marius (21.12.)

| Frage | Entscheidung |
|---|---|
| S2 Baumschutz | Blockieren, solange eine von einer anderen Sitzung geänderte Datei ungesichert ist, egal ob diese ruht oder beendet ist; Aufheben nur durch die Person per Wort im eigenen Prompt |
| W4 Auto-Update | Ruleset für `main` (nur per PR, kein Force-Push, kein Löschen) und die Vertrauensgrenze in der README |
| W5 Chrome | bleibt im User-Scope und angemeldet; `INSTALL.md` nennt das Risiko und rät zu Testkonten |
| R1 Fable | wie Opus; das Panel merkt sich das genaue Modell |

## Entscheidungen der Planung zu den Rückfragen der Teilpläne

Alle technisch, alle wie von den Planern vorgeschlagen, außer wo vermerkt.

| Teilplan | Frage | Entscheidung |
|---|---|---|
| Sperren | Freigabewörter | `baum frei` (fremde Arbeit) und `sperren aufheben` (alle Sperren), je als ganze erste Zeile des Prompts |
| Sperren | Reichweite, Gültigkeit | `baum frei` deckt S2, S3 und S11; gilt bis zum Ende der Antwort, höchstens 30 min, nur solange es der letzte getippte Prompt ist |
| Sperren | Handy, Dateien ohne Sitzung, S8, rebase | nur `origin.kind = human`; Dateien ohne Sitzung zählen nur bei aktiver anderer Sitzung; Hintergrund-Sperre ohne Beleg bis 20 min; `rebase` bleibt Grenze |
| Auto | C12 Wortlaut | Variante mit Verweis (104 Zeichen) |
| Auto | Compact von Hand nach Frage | komprimieren, kein Weiter-Auftrag, Toast |
| Auto | „Auto an“ führt fälligen Schritt aus | nein |
| Auto | ↺ nach erstem Wechsel nach oben | zeigt das Modell vor dem ersten Wechsel (CLAUDE.md §3) |
| Auto | A6 ohne Signal, R9 | ohne Signal gilt `/compact` als gelungen; Protokoll 500 Einträge, höchstens 14 Tage |
| Auto | R1-Regeltext | schreibt Spur R, nicht Spur P |
| Team | C1 Anstoß, Haltedauer | mit Auto ein Anstoß-Prompt, höchstens 3 je Prompt der Person; Aufträge warten höchstens 30 min |
| Team | C4 zweiter Druck | Live immer, ⚡ nur Richtung schnell, ⏏ nur beim Start der Pause |
| Team | C10, C11 | ↺, Team-Chip und „Aufträge senden“ rechts hinter ⚙; Zustand als ●/○ |
| Team | K4, K5, K12 | rohes HTML gibt kein Davor; nachgebaute Kennung wird nicht gesendet; `Befehl.antwort` immer -1 |
| Team | C7 | `sdk` zulassen, `unclassified` und fehlende Herkunft ablehnen; vor dem Release am Gerät prüfen (Liste unten) |
| Team | may-code `guard.ts` | gehört in eine eigene Sitzung im Repo may-code, vor dem Release nach `main` (siehe „Vor dem Release“) |
| Werkzeuge | W11, W2, W16 | `resize_page` gesperrt (Verweis auf `emulate`); fremde `pageId` abgewiesen; 5 eigene Sicherungen behalten |
| Werkzeuge | Nummerierung | §7 und §8 fallen weg (Regeln §R2), §0–§6 bleiben; nichts neu nummerieren |
| Werkzeuge | A2 | gehaltene Aufträge zählen als beschäftigt, Versuch alle 30 min |
| Werkzeuge | W4 Ruleset | führt die umsetzende Sitzung aus, Marius' Wort liegt vor (Entscheidung oben) |

## Spuren und Dateibesitz

Eine Datei gehört genau einer Spur. Keine Spur ändert eine Datei einer anderen. Grund: `git commit --only <datei>` nimmt die ganze Datei mit, auch halbe Änderungen eines parallel arbeitenden Agenten.

| Spur | Dateien | Teilplan, Abschnitte | Modell | Läuft |
|---|---|---|---|---|
| **G** Ruleset | GitHub-Einstellung, keine Datei | Werkzeuge §W4 (der `gh api`-Aufruf, Prüfaufruf danach) | die Sitzung selbst | zuerst |
| **S** Sperr-Hook | `mods/may-kit-sperren/**` | Sperren, ganz; Schritt 1 (Plan ablegen) entfällt; README-Zeile geht an Spur D | Opus high: Freigabe nur durch die Person (B6, S15) und Schutz fremder Arbeit (S2, S3, S11) sind neu entworfene Sicherheitslogik; der Rest teilt dieselben Funktionen | parallel ab Start |
| **W** Werkzeuge | `install.ps1`, `set-user-settings.cjs`, `tools/**`, `hooks/model-line.mjs` | Werkzeuge, Commits 1–6 und 8; aus Commit 6 nur der Code, ohne `CLAUDE.md`. Dazu R5: `CAP` in `set-user-settings.cjs` 600000 → 300000 | Sonnet high | parallel ab Start |
| **R** Regeln | `CLAUDE.md`, `output-styles/marius.md`, neu `regeln/team.md`, neu `.claude/rules/may-kit.md` | Regeln, ganz | Sonnet high | parallel ab Start |
| **P** Panel | `mods/may-kit-panel/**` | nacheinander P1–P6, siehe unten | Sonnet high, P4 Opus high | P1 ab Start, dann der Reihe nach |
| **D** Doku | `README.md`, `INSTALL.md`, `TODO.md`, `docs/panel.png` bleibt | die Doku-Teile aller Teilpläne, siehe unten | Sonnet high | nach S, W, P4 |

### Spur P der Reihe nach

Alle Schritte ändern `register.tsx` und `kern.ts`; deshalb nie zwei gleichzeitig.

| Schritt | Inhalt | Quelle |
|---|---|---|
| P1 | N1, A13, A1, A19, A4, A18, A5, A8, A9, A10, A11, A14, A6, A17, A16, A12, R9, C12 | Auto, Commits 1–8 (Commit 9 R1-Regeltext: Spur R; Commit 10 Version: P5) |
| P2 | C1, C2, C3, C6, C5, C8, C9, C7, K8, K10, K12, K13, C4, C10, C11, K14, tote Exporte | Team, Stufen T2–T7. Der Zustellgrund `kennung` aus C1 kommt erst mit P4. Texte für `CLAUDE.md` und README nicht anfassen (Spur R, D) |
| P3 | A2, A3, A15, A7 (Kommentar); dazu aus Regeln: Teamzeile nennt `regeln/team.md` (R2.1), Review-Block liest „Fable“ (R1) | Werkzeuge Commit 7, Regeln §R1 und §R2 |
| P4 | K4, K11, K5 samt Zustellgrund `kennung` | Team, Stufe T1. Opus high: das Wort der Person ist Sicherheitslogik |
| P5 | `plugin.json` 0.19.1 → 0.20.0 (einmal, nicht je Stufe); `claude plugin validate` | — |
| P6 | A20 (8a, 8b, 8c), reines Verschieben | Team, Stufe T8. Erst nach dem Review der Spur P und dem Beheben seiner Befunde |

### Spur D

Läuft, wenn S, W und P4 fertig sind, weil sie deren endgültiges Verhalten beschreibt. Quellen:
- Werkzeuge Commit 9 (W3, W4 Vertrauensgrenze, W5, W18, W19, W20, R8) und die README-Zeilen aus W1, W9, W16, §7;
- Sperren Schritt 9: README-Zeile zu `may-kit-sperren` (Freigabewörter, Schutz nach Dateien, git 5 min je Aufruf);
- Team: README:125 zu K5 (zweite Kennung) und C1 (Warten, Melden), Knopftabelle in `INSTALL.md` zu C4, C10, C11;
- Auto: README zur Kontextzeile (C12), Gerätetests in `TODO.md` (A6, N1, A1);
- Regeln: README-Abschnitt zum Aufbau der Regeln (§3c in `regeln/team.md`, §8 in `.claude/rules/may-kit.md`, §7 in den MCP-Anweisungen).

`docs/panel.png` nimmt Marius am Gerät neu auf; nicht Teil dieser Umsetzung.

## Ablauf der Umsetzung

Die umsetzende Sitzung (Sonnet high) arbeitet als Leitung: Sie führt Spur G selbst aus und gibt jede andere Spur einem Subagenten (Agent-Tool, `model` wie in der Tabelle). Ihren eigenen Kontext hält sie klein: Sie liest nur die Rückmeldungen.

1. Spur G ausführen und prüfen.
2. S, W, R und P1 als Hintergrund-Subagenten starten, in einer Nachricht.
3. Nach P1: P2, dann P3, dann P4 (je ein neuer Subagent, Hintergrund).
4. Nach S, W und P4: D. Nach P4: P5 (klein, die Sitzung selbst).
5. Wenn alle fertig sind: Gesamtprüfung (unten), dann die Review-Empfehlung.
6. Nach dem Review und dem Beheben seiner Befunde: P6.

**Auftrag an jeden Subagenten** (in den Prompt schreiben, zusätzlich zum Teilplan-Pfad und den Abschnitten):
- Arbeitsordner `C:\Users\avatis\Documents\GitHub\may-kit-ohne-klick`, Branch `dev`. Nur die Dateien der eigenen Spur ändern; andere Agenten arbeiten gleichzeitig im selben Baum.
- Commit: neue Dateien mit `git add <pfad>`, dann `git commit --only <pfade> -m "…"`; die Nachricht endet mit der Zeile `Co-Authored-By: Claude <Modell> <noreply@anthropic.com>` des eigenen Modells. Scheitert ein Git-Befehl an `index.lock`: 2 s warten, bis zu fünfmal neu.
- Nach jedem Commit `git push`. Wird der Push abgewiesen, weil `origin/dev` voraus ist: nicht ziehen, melden.
- Verboten: `git stash`, `git reset`, `git checkout -- …`, `git restore`, `git add -A`, `git add .`, `git commit -a`. Die Gegenprobe („neuer Test scheitert am Stand davor“) mit einer Kopie der Dateien im Scratchpad, nie per Checkout.
- Nach jedem Commit die Prüfbefehle der eigenen Spur; ein roter Test wird behoben, nicht übersprungen.
- Weicht etwas vom Teilplan ab (Annahme falsch, Fall vergessen, größere Abhängigkeit): an einer nennbaren Stelle anhalten, committen, was fertig und grün ist, und melden. Nicht umplanen.
- Rückmeldung in höchstens 15 Zeilen: Commits (SHA, Betreff), Prüfungen mit Zahlen, Abweichungen vom Plan, was offen ist.

**Prüfbefehle je Spur:**
- S: `node --test mods/may-kit-sperren/tests/sperren.test.mjs`, `claude plugin validate mods/may-kit-sperren`
- W: `node --test tools/tests/<datei>.test.mjs` für jede Datei unter `tools/tests/` einzeln (nie den Ordner, Node 24)
- P: `claude plugin test mods/may-kit-panel`, `claude plugin validate mods/may-kit-panel`, `node -e "import('./mods/may-kit-panel/hooks/kern.ts')"`
- R: die Prüfungen aus dem Teilplan Regeln (Marker unverändert, keine Verweise ins Leere, Zeichenzahl)

## Gesamtprüfung

Alle Prüfbefehle aller Spuren auf dem Endstand, dazu `git status -sb` (sauber, gleich `origin/dev`). Erwartung: alle grün; mehr Tests als vorher (Panel 316, Sperren 54, Chrome-Proxy 41).

## Review

Pflicht (Sicherheitslogik in S und P4, Installer und Auto-Update in W, Regeln in R). Nach der Gesamtprüfung eine REVIEW RECOMMENDATION mit allen Commits der Umsetzung. Beim Start teilt die Sitzung das Review in drei parallele Opus-Subagenten (high): Spur S; Spur P (P1–P5); Spuren W, R, D. Prüfen in besonderem Maß:
- S: Kann ein Modell die Freigabe auslösen (Wort vom Panel, gefälschte Datei, Subagent)? Bleibt alles, was 1.3.5 schützte, geschützt? Mutex und fail-open.
- P: K4 und K5 mit Angriffstexten; N1 und A1 (kein Auftrag über eine Frage, kein Hinweis der Vorrunde); A18 kehrt Review ff09c6b um.
- W: Ruleset stört das ff-Update nicht; Installer läuft nur auf sauberem `main`; Paket-Tausch ohne Verlust.
- R: `regeln/team.md` ist inhaltlich gleich §3c (Satz für Satz), kein Marker verändert, §8 und §7 vollständig umgezogen.

## Vor dem Release (`dev` → `main`, nur auf Marius' Wort)

- PR #24 (Stufen 1 und 2) zuerst oder zusammen.
- **may-code:** `services/splint/src/guard.ts` muss die Anfänge „Aufträge nicht zugestellt (“ und „Orders not delivered (“ als automatische Zeilen kennen, sonst gilt der Anstoß-Prompt aus C1 dort als Wort des Menschen. Eigene Sitzung im Repo may-code.
- **Gerätetests** (in `TODO.md`):
  - Sperren: `systemMessage` eines verweigerten Pre-Hooks erscheint; getipptes `baum frei` steht als `human` im Verlauf und gibt frei; Esc an der Berechtigungsabfrage gibt beim nächsten Prompt frei; Hintergrund-Sperre wird nach der Meldung frei.
  - Panel: Esc während `/compact` (A6); Tippen während einer Komprimierung des Panels (N1); Meldung eines Subagenten nach einem Compact-Hinweis (A1); Komprimierung im Controller (C3, C6); `/team` in VS Code (C7: Herkunft); Leiste ansehen, `docs/panel.png` neu.
  - Regeln: `/context all` in einer Sitzung im may-kit-Repo zeigt `.claude/rules/may-kit.md`; in einem anderen Repo nicht.

## Risiken

- **Mehr Blockaden durch S2/S3.** Gewollt und entschieden; der Ausweg ist `baum frei`.
- **Engine-Verhalten** (A1, A6, C3, C6, C7, S8, S9, Freigabe): jeweils mit sicherem Rückfall geplant; die Gerätetests klären es.
- **Regeln kürzer.** §3c liegt in einer Datei, die das Modell erst lesen muss; die Kontextzeile wird kürzer (C12). Nach einer Woche mit `tools/auto-analyse.cjs` prüfen, ob Hinweise öfter fehlen.
- **Größe.** Rund 40 Commits; Spur P ist der lange Weg. A20 kommt zuletzt, damit das Verschieben keine Review-Korrekturen verdeckt.

**Next:** first `/compact`, then `/model` → Sonnet, Effort high. Plan steht, die Umsetzung leitet Sonnet und gibt die Spuren an Subagenten (Opus high für Sperr-Hook und K4/K5).
Plan: `docs/plans/2026-12-21-restbefunde.md` · then Opus review

## Stand der Umsetzung (21.12., angehalten auf Wunsch von Marius)

Alles auf `dev`, nichts live, Arbeitsbaum sauber, 39 Commits seit dem Plan (`0153b07`).

| Spur | Stand | Belege |
|---|---|---|
| G Ruleset | fertig | Ruleset „main nur per PR“ aktiv (deletion, non_fast_forward, pull_request) |
| S Sperr-Hook | fertig, 1.4.0 | 13 Commits, 108 Tests (vorher 54); drei Security-Review-Runden eingearbeitet |
| W Werkzeuge | fertig | 10 Commits, Testdateien einzeln grün (chrome-geteilt 74, install 5, set-user-settings 12, verbrauch-analyse 2, auto-analyse 3) |
| R Regeln | fertig | 5 Commits; `CLAUDE.md` 36.179 → 25.372 Zeichen (Ziel 12.000 weniger knapp verfehlt: −10.807) |
| P1 Panel Auto | fertig | 8 Commits |
| P2 Panel Team | fertig | 6 Commits, Panel jetzt 367 Tests (vorher 316) |
| **P3** | **offen, als Nächstes** | A2, A3, A15, A7-Kommentar; Teamzeile nennt `regeln/team.md` (auch die Kommentare in `kern.ts`/`register.tsx`, die noch „§3c“ sagen); Review-Block liest „Fable“ |
| P4 | offen (Opus high) | K4, K11, K5 samt Zustellgrund `kennung` (P2 hat dafür Stellen vorbereitet, im Code kommentiert) |
| P5 | offen | `plugin.json` 0.19.1 → 0.20.0, `claude plugin validate` |
| D | offen, nach P4 | Doku-Teile aller Teilpläne; dazu `TODO.md` mit Gerätetests |
| Review, danach P6 | offen | drei parallele Opus-Subagenten (S; P1–P5; W, R, D) |

**Abweichungen und Hinweise aus den Rückmeldungen (für Review und Doku):**
- S: Freigabe nie allein nach `origin`; jede Freigabe wird gegen das Transkript bestätigt; unlesbares Transkript gibt nichts frei. Ungelöst, fürs Review: UUID-Bindung des Prompts (der Prompt-Hook bekommt keine), Reset-Ziel in Backticks, `sitzung.transkript` beschreibbar (kann nur eine Sperre lösen).
- W: Tabs, die eine Aktion öffnet, zählen nicht mehr als eigen; die Seiten-ID kommt nur aus `new_page`. Ein viertes Security-Review (Zeilenzahl gegen alle Tabs) wurde bewusst nicht umgesetzt (Wettläufe im geteilten Chrome), Review entscheidet. Der Modustest in `set-user-settings` läuft nur auf macOS/Linux.
- R: In `regeln/team.md` Tippfehler der alten §3c korrigiert („records no word …“); Review prüft die Datei Satz für Satz gegen die alte §3c (`git show 80273fa`).
- P1: A6 wird in `hinweis.test.ts` getestet (nicht in `zeile`); C12-Zeile hat 103 Zeichen.
- P2: Hervorhebung des 🏋-Knopfes unverändert (leuchtet jetzt bei „○“, Sperre aus): Marius soll das ansehen. Texte für `CLAUDE.md`/README zu C1, C4, C10, C11 stehen noch aus (R, D).

**Weitermachen:** `git fetch`, `git status -sb` (sauber, gleich `origin/dev`); dann P3 als Sonnet-Subagent nach dem Ablauf oben, P4 danach mit Opus high. Vor dem Release weiter offen: PR #24, may-code `guard.ts`, die gelisteten Gerätetests.

## Review findings 8d143ff 9b9407d e83a6e1 44f4e75 5aa10a3 863fcca 49a31fe 510fb7d 1ac9098 6fbbe7a (Sperr-Hook, Opus high)

Kein Critical. Behebung durch Opus high.

| Fund | Stelle (`sperren.mjs`) | Fehlerfall |
|---|---|---|
| H1 `git clean -x/-X` wieder ungeschützt | 689-696, 1530, 1606-1607 | ignorierte Datei einer aktiven Sitzung wird gelöscht; 1.3.5 hat gestoppt |
| H2 `git status` des Hooks nimmt `index.lock` | 1494-1506 | fremder `git commit` scheitert; `--no-optional-locks` fehlt |
| M1 `baum frei` überlebt Esc | 2211-2237, 1815-1817, 2335 | Freigabe gilt in einer Runde, die nicht die Person begonnen hat |
| M2 Fehlalarme ohne Frist | 605, 631-633 | `checkout -b`, `switch -c`, `checkout eigene.ts` gestoppt |
| L1–L4, Reset-Ziel in Backticks | 2072, 1937, 1815, 1487 | Hook-Timeout, `koepfe` nach rebase, Compact-Summary zählt als Person, Projektordner ≠ git-Wurzel |

Nicht umgesetzt (Restrisiko laut Plan): Ein Modell kann eine Zeile mit `origin human` an seinen Verlauf anhängen. Härtung wäre ein PreToolUse auf Verlauf und Sperr-Zustand; Entscheidung liegt bei Marius.

## Review findings e927983 … e9a5c99 (Panel, 18 Commits, Opus high)

Kein Critical. Behebung durch Opus high.

| Fund | Stelle | Fehlerfall |
|---|---|---|
| H1 K4 umgehbar: Referenzdefinition mit Umbruch im Label | `kern.ts:1803`, 1808, 1890, 1920 | für die Person unsichtbarer Text geht als „was die Person gelesen hat“ zum Arbeiter; ein „ja“ kann ein Merge-Wort werden |
| M1 A1 kehrt ohne Rundenmarke zurück | `register.tsx:589-600`, 2144 | alter Hinweis der Vorrunde wird erneut ausgeführt |
| M2 Doppelklick löst Live, ⚡, ⏏ aus | `kern.ts:1438-1441` | zweiter Druck ohne Mindestabstand |
| L1–L4 | `register.tsx:1706`, `kern.ts:1675`, 1681, 1707 | Weiter-Auftrag ohne Überholprüfung, sichtbarer Text entfernt, unsichtbare Zeichen, Warnung umgehbar |

## Auftrag zum Abschluss (21.12.)

Wort von Marius, wörtlich: „mach das fertig, das das am ende alles repariert und gefixt ist. das soll auch alles auf main sein und die readme usw sollen auf dem aktuellen stand sein. in deutsch und in englisch“. Das ist das Release-Wort für `dev` → `main`, mit der Bedingung: alles behoben und geprüft.

Reihenfolge:
1. Die drei Behebungen der Review-Funde abschließen (Panel, Sperr-Hook, Werkzeuge und Regeln).
2. may-code `guard.ts`: die beiden Anfänge der automatischen Zeilen.
3. P6 (A20, reines Verschieben).
4. Ein Opus-Review der Behebungen an der Sicherheitslogik; Funde beheben.
5. Doku auf den Endstand: `README.md`, `INSTALL.md` (englisch) und neu `README.de.md`, `INSTALL.de.md` (deutsch), gegenseitig verlinkt; `TODO.md`.
6. Gesamtprüfung, PR #24 mit neuem Titel und Text, Merge (Merge-Commit), Klon auf `main` vorspulen, Installation prüfen.

Nicht von hier prüfbar und deshalb nach dem Release offen: die Gerätetests (`TODO.md`).

**Stand zu Schritt 2:** erledigt, may-code `598d449` auf `main` gepusht (ungeprüft, Arbeitsmodus `fast`). Der Commit gehört mit ins Opus-Review aus Schritt 4.

**Stand zu Schritt 1, Werkzeuge und Regeln:** erledigt (`267bf1a`, `87905a1`, alle 12 Funde). Ins Opus-Review aus Schritt 4: `267bf1a` – gegen einen Titel mit Zeilenumbruch in `new_page` schützt jetzt nur noch Chromes Titelprüfung (Test angepasst).

**Automatisches Security-Review zu `267bf1a` (Medium, fürs Opus-Review aus Schritt 4):** `tools/chrome-geteilt-kern.mjs` überspringt nicht parsbare Seitenzeilen ohne `[selected]`. Vorschlag: nur bekannt harmlose Formen überspringen (leere URL, `data:`-URL mit Leerzeichen). Gegen das Bedrohungsmodell prüfen: Eine übersprungene Zeile liefert nie eine gewählte ID, ihre Nummer kann die Übernahme nur verhindern.

**Stand zu Schritt 1, Sperr-Hook:** erledigt (`c629911`, `156629c`, 122 Tests; alle Review- und Security-Funde, ein Teilvorschlag begründet verworfen). Opus-Review aus Schritt 4 läuft für Sperr-Hook, Werkzeuge, Regeln und may-code; die Panel-Korrekturen folgen getrennt.

**Modelle 5.6 (21.12., Opus und Sonnet; Haiku 5.5 und Fable 5.2 bleiben):** Preise in `tools/verbrauch-analyse.cjs` ergänzt (`c5106e0`), auf dem Rechner `modelSettings` für beide angelegt. Das Kit schaltet über die Namen `opus`, `sonnet`, `haiku`; 5.6 kommt mit dem Update von Extension und CLI (nach dem Release, Marius will die laufende Arbeit nicht unterbrechen).

## Neue Reihenfolge (21.12., Release dringend)

Marius: Agenten schnell fertig werden lassen, dann startet er die Extension neu (Update), dann in derselben Sitzung weiter und das Release zuerst.

1. Vor dem Neustart: Panel-Behebung und Nachreview abschließen (beide Hintergrund-Agenten; ein Neustart beendet sie).
2. Danach: Funde aus dem Nachreview beheben; Doku deutsch und englisch; Gesamtprüfung; PR #24 anpassen und mergen; Klon vorspulen; Installation prüfen.
3. **P6 (A20, reines Verschieben) erst nach dem Release.**

**Nachreview (Sperr-Hook, Werkzeuge, Regeln, may-code): nichts hält das Release auf.** In Arbeit: neuer Zweig nur ohne aktive andere Sitzung, `checkout <datei>` mit Umleitung. Bekannt, nicht neu: Wörter hinter einer gequoteten Ersetzung fallen in `gitBefehle` weg (späterer Punkt).

## Stand vor dem Neustart der Extension (21.12.)

Keine Agenten laufen mehr. Panel-Funde behoben (`08d22a7`, `129ace8`, `6509c42`, `8ef967c`; 393 Tests; L4 verworfen), Sperr-Hook bis `c991822` (123 Tests). Security-Hinweis zu den Umleitungen in `checkoutPfade` verworfen: Der Hook hat Shell-Umleitungen nie geprüft.

**Weiter nach dem Neustart, in dieser Reihenfolge (Wort von Marius: Release schnellstmöglich):**
1. Ein Opus-Review der vier Panel-Korrekturen (noch ungeprüft, Sicherheitslogik); Funde beheben.
2. Doku: `README.md`, `INSTALL.md` (englisch), neu `README.de.md`, `INSTALL.de.md`; `TODO.md`.
3. Gesamtprüfung, PR #24 Titel und Text, Merge-Commit nach `main`, Klon `may-kit` vorspulen, Installation prüfen.
4. Danach P6.

Offen für Marius (kein Release-Hindernis): Code-Blöcke, Maschinenzeilen und `- `-Zeilen der Review-Empfehlung fallen aus dem „Davor“, obwohl die Person sie sieht (bisheriger Entwurf).

## Review findings 08d22a7 129ace8 6509c42 8ef967c (Panel-Korrekturen, Opus high)

H1 nicht geschlossen, M2, L1, L3 (alt) behoben, M1 nur für Hinweise. 393 Tests grün. Behebung durch Opus high. Beispiele: Q = eine Frage, die die Person nicht sieht; „Davor“ = `controllerVorher` in `mods/may-kit-panel/hooks/kern.ts`.

| Fund | Stelle | Fehlerfall | Richtung |
|---|---|---|---|
| High a | `kern.ts:2076-2086` | Verworfene Zeilen (Maschinenzeilen, `- `-Zeilen der Review-Empfehlung) werden nie geprüft: Kommentar, Link-Titel, Label, `<span hidden>`, U+202E, dort geöffnet, verstecken die Folgezeile | Verstecken auch auf verworfenen Zeilen prüfen, sonst `''` |
| High b | `kern.ts:1822`, `referenzZeilen` | `[x]: u` gefolgt von `(`, `"` oder `'`, das über `- a` oder `# h` läuft: marked versteckt alles | Folgezeile nach entfernter Definition mit `"`, `'`, `(` → `''` |
| High c | nirgends behandelt | GFM-Tabelle: überzählige Zellen zeigt der Leser nicht | mehr Zellen als die Trennzeile → `''` |
| dazu | nirgends | Zeile mit `$$`: Text dahinter kann als Mathe verschwinden (nicht belegt) | `''` |
| Medium | `register.tsx:2769-2780` (`neueBloeckeLesen`, `verteiltBisSetzen`) | ohne Marke liest sie 400 Nachrichten: alter `WORKER ORDER` geht erneut raus | ohne Marke nur `schluss`, außer `hostOhneUuids` |
| Low 1 | `register.tsx:1729-1735` | Weiter-Auftrag geht verloren, wenn eine Meldung dazwischenkommt | nur bei Nachricht der Person verwerfen oder danach neu entscheiden |
| Low 2 | `register.tsx:3749`, 3759 | ⏏ nimmt die Zeit nach dem `await`: Doppelklick kann bestätigen | Zeit zu Beginn des Drucks |
| Low 3 | `ohneKommentare` | Kommentar in eingerücktem Code wird entfernt: gekürzter Text | `''` statt kürzen |
| Low 4 | Listennummern | `1. 3. 2.` wird als 1, 2, 3 gezeigt, der Arbeiter liest die Quellnummern | `''` bei nicht fortlaufender Liste |

Ohne Fund: Bestätigungsknöpfe, kein Doppelversand des Weiter-Auftrags. Von 3.109 echten Antworten bekommen 30 kein „Davor“ (vorher 23).

## Review findings 422b170 (Opus high)

Kein Blocker, nichts schlechter als `main`; 403 Tests grün. Vier alte Lücken, die vor dem Release noch behoben werden.

| Fund | Stelle | Fehlerfall | Richtung |
|---|---|---|---|
| Medium 1 | `register.tsx:2778-2789`, `textDerRunde` | frischer Chat oder nach `/clear`: eine in die Runde getippte Nachricht verschluckt den `WORKER ORDER` davor | im Fall `verteiltLeer` alle Antworttexte bis `bis` nehmen |
| Medium 2 | `kern.ts:1831` (`VERSTELLT`) | TeX (`\(…\)`, `\[…\]`, `$…$`) versteckt im Webview Text | `''` bei `\(`, `\[` oder `$…$` mit Backslash |
| Low 3 | `kern.ts:1921-1945` | geschütztes Leerzeichen umgeht Tabellen- und Listenprüfung | `''` bei jedem Unicode-Leerraum außer dem normalen |
| Low 4 | `register.tsx:1736-1739` | Weiter-Auftrag kann neben einer Kette des Auto-Modus rausgehen | bei `schrittLaeuft()` auslassen |

**Stand Abschluss (21.12.):** Alle vier behoben (`d4347ef`), Diff von der Hauptsitzung gelesen, keine weitere Review-Runde. Gesamtprüfung grün (Panel 409, Sperr-Hook 123, Werkzeuge, beide Validierungen). PR #24 wird mit Merge-Commit nach `main` gemergt (Wort von Marius, „Auftrag zum Abschluss“). Danach offen: P6, Gerätetests.
