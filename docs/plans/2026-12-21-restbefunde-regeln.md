> Teilplan „Regeln und Token“ zu `docs/plans/2026-12-21-restbefunde.md`. Wo dieser Teilplan und der Hauptplan sich widersprechen, gilt der Hauptplan (Spuren, Dateibesitz, Commit-Zuschnitt, Version, Doku, `CLAUDE.md`). Die Rückfragen am Ende sind im Hauptplan entschieden.

# Spur R: Regeln und Token (R1–R7, Teile von R4/R5)

Dateien: `CLAUDE.md`, `output-styles/marius.md`, neu `regeln/team.md`, neu `.claude/rules/may-kit.md`. Die Regeln sind Englisch und bleiben es. Marker bleiben wörtlich.

Belege aus der Planung:
- `.claude/rules/*.md` ohne `paths`-Frontmatter lädt Claude Code beim Start, nur im jeweiligen Projekt ([memory.md](https://code.claude.com/docs/en/memory.md), Abschnitt „Organize rules“). `@`-Importe sparen nichts, weil sie beim Start mitgeladen werden.
- MCP-Server-Instructions lädt Claude Code beim Sitzungsstart, Grenze 4.096 Zeichen ([mcp.md](https://code.claude.com/docs/en/mcp.md)). §7 hat 1.427 Zeichen und wandert dorthin (Spur W).
- Doppelt geladen wird `CLAUDE.md` im may-kit-Repo nicht: In dieser Sitzung (Arbeitsordner = Klon) steht der Inhalt einmal im Kontext, obwohl `~/.claude/CLAUDE.md` auf die `CLAUDE.md` des Klons zeigt.
- Die Aufträge des Panels für Konto- und Rechnerwechsel tragen ihr Verfahren schon vollständig (`kern.ts:184-189`, `:427-432`). Die Pause-Absätze in §3 wiederholen es.
- Ein `**Next:**` mit demselben Modell führt das Panel heute schon aus: `/compact`, dann `/model`, `/effort`, dann der Auftrag „Implement per plan …“ (`register.tsx:724-763`). `vorherMerken` speichert nur, wenn noch nichts gemerkt ist (`:819-829`). R3 braucht deshalb keine Änderung am Panel.

## R1: Fable wie Opus (Entscheidung Marius 21.12.)

`CLAUDE.md` §3, direkt vor „**Criteria:**“ ein eigener Absatz:

> **Fable** counts as Opus throughout these rules: a session on Fable meets every Opus criterion and never switches to Opus for it; where a hint, an order or a review block names Opus, Fable is as good. A switch up from Sonnet or Haiku names Opus; the panel's way back (↺, escalation) leads to Fable when Fable ran before the first switch.

Weitere Stellen:
- §3c (ab jetzt in `regeln/team.md`): „The model is Opus, Sonnet or Haiku“ → „Opus (or Fable), Sonnet or Haiku“.
- Panel (Spur P, kleiner Zusatz): Die Regex für Modell und Effort im Review-Block (`kern.ts:675`, `(Opus|Sonnet)`) nimmt Fable dazu. Test: ein Block mit „Fable / high“ wird gelesen. Alles Weitere zu Fable im Panel (genaues Modell merken, ↺, Eskalation) steht in `plan-auto.md` zu A4/A18.

## R2: Regeln nur dort laden, wo sie gelten

1. **§3c → `regeln/team.md`.** Der ganze Abschnitt §3c wandert unverändert (bis auf R1 und R7) in die neue Datei `regeln/team.md` im Repo-Wurzelordner. In `CLAUDE.md` bleibt an seiner Stelle:

   > ## 3c. Controller and workers
   >
   > Applies only when the context line of a prompt starts with `may-kit team …`. The full rules stand in `regeln/team.md` of the may-kit repo; the team line names the file's path. Read it before your first answer in a team role and again after every compaction; until you have read it, send no `WORKER ORDER` and act on no order's "person's word".

   Panel (Spur P, kleiner Zusatz): Die Teamzeile (`kern.ts`, Funktion um Zeile 1724, „may-kit team …“) hängt ` Rules: <absoluter Pfad>/regeln/team.md.` an. Der Pfad ist der Wurzelordner des Klons, aus dem das Panel läuft, also dieselbe Quelle, die der Update-Ablauf für `install.ps1` nutzt. Fehlt der Pfad, wird nichts angehängt. Test: Teamzeile mit Pfad, Teamzeile ohne Pfad unverändert.
2. **Pause-Absätze kürzen.** Die drei Absätze in §3 „Mechanics“ („Pause:“, „Pause for an account switch:“, „Pause for a machine switch:“ mit dem Teil zum neuen Rechner) werden ersetzt durch:

   > "Pause" at the start of a message, or a context line `may-kit: PAUSE …`: start nothing new, bring the change under way into a clean state, commit your own finished changes or note the state in the plan, end the turn with one line of state. The panel's pause orders (account switch, machine switch) carry their own procedure; follow it word for word. Without a panel order after a machine switch ("carry on where we left off"): look into `.claude/uebergabe/` for the file whose name starts with your tab title, else ask; read it and its plan section, `git fetch`, check `git status -sb` and `git log -3` (behind origin or state missing: stop and report, no `git pull` while other sessions run), delete the file in a commit of its own, carry on.

   Hinweis: Der Satz „The panel lifts the pause once `claude-switch` has changed the account; read the note first then.“ entfällt, denn der Auftrag nach dem Kontowechsel sagt es.
3. **§7 → Server-Instructions.** §7 wird ersetzt durch eine Zeile: „## 7. Browser — the rules for the shared Chrome come with the `chrome-devtools` server's instructions (only where it is set up).“ Den Text selbst setzt Spur W in `tools/chrome-geteilt-kern.mjs` (Funktion `anweisungen`, Teilplan Werkzeuge, Abschnitt „§7 in die MCP-Anweisungen“). Die Nummern §0–§6 bleiben, es wird nichts neu nummeriert.
4. **§8 → `.claude/rules/may-kit.md`.** §8 wandert wörtlich in die neue Datei (ohne `paths`-Frontmatter, mit Überschrift „Branches of this repo“, ohne den Satz „Applies only when the working directory is the `may-kit` repo …“, der dort selbstverständlich ist). In `CLAUDE.md` entfällt §8 ganz.

## R3: Freigabe ohne Wechsel bekommt ihren Compact-Hinweis

`CLAUDE.md` §3, Absatz „**Plan mode:**“, neuer letzter Satz:

> If the model stays but the planning read more than the plan needs (as a rule: anything beyond one or two files), the plan's last line is a `**Next:**` hint naming the running model, with `/compact` first: approval then compacts and sends the order to implement on the same model.

In §3a unter „Cut points“, Punkt „Plan approved …“ ergänzen: „(with the model staying, through the `**Next:**` hint of §3 Plan mode)“.

## R4: Wechsel bei großem Kontext

`CLAUDE.md` §3, Absatz nach dem Block „A switch is worthwhile“, neuer Satz:

> A switch rebuilds the whole prompt cache: every `**Next:**` hint compacts first (`/compact` before `/model`), except the switch right before a planning (`Phase: planning`, the request is the context). Secure what the next phase needs in the plan file before (§3a).

Im Block der Form bleibt `[first /compact, then]` stehen; die Erläuterung „← only if a cut point per §3a is reached at the same time“ wird zu „← always, except before a planning“.

## R5: Kosten bei großem Kontext

1. Schnittpunkt dazu, `CLAUDE.md` §3a „Cut points“, neuer Punkt nach „Stage or task done“:

   > A sub-step of a stage committed and verified, when the next sub-step needs other files than the ones just read.

2. Die Kappung `autoCompactWindow` in `set-user-settings.cjs` geht von 600000 auf 300000 (Spur W, ein Konstantenwechsel plus Kommentar). Grund: 36,5 % der Kosten fallen bei 200–400k Kontext an. Bei 300k komprimiert Claude Code selbst, wenn die Schnittpunkte nicht greifen.
3. Messung danach: Spur W repariert erst `tools/verbrauch-analyse.cjs` (W7). Nach dem Release misst die Person oder eine Sitzung in 14 Tagen neu. Das ist kein Teil dieser Umsetzung.

## R6: Blöcke nicht doppelt

`output-styles/marius.md`, Abschnitt „Hints about model, compaction, review“: Die vier Beispielblöcke (Wechsel mit Compact, Wechsel vor Planung, Review-Block, Arbeiterauftrag) und der Absatz zur Modellzeile entfallen. Es bleiben:
- der Absatz „The markers are fixed.“ unverändert,
- ein neuer Satz: „Their forms stand in CLAUDE.md: the model line and the switch in §3, the compact hint in §3a, the review block in §5, the worker order in `regeln/team.md`. Place them as the skeleton says: machine blocks last, the compact hint at the very end.“

Das Muster „Finished stage“ im Abschnitt „Patterns“ bleibt; es zeigt nur die Modellzeile.

## Texte aus den anderen Teilplänen, die in den Regeln landen

Spur R schreibt sie, damit nur eine Spur `CLAUDE.md` und `regeln/team.md` ändert:
- **K5** (Teilplan Team): In `regeln/team.md`, Punkt „The person's words are their word“, hinter „between two lines carrying the mark that message names in its first lines“ den Halbsatz „; the controller's own text stands last, between two lines with a second mark of that message (`⟪C-…⟫`), and whatever stands there, the controller wrote“.
- **C1** (Teilplan Team): In `regeln/team.md`, Punkt „The panel carries it out“, als letzter Satz: „An order the panel cannot deliver (the worker still has one, no worker is free, the store is busy, two controllers) waits at the panel and goes once it can, up to 30 min; an order it drops, it tells you in a message of its own (with auto mode on, as a prompt of the panel).“
- **W4** (Teilplan Werkzeuge): In `.claude/rules/may-kit.md` ersetzt der Satz „Branch protection on GitHub is not set up without the person's word.“ diesen: „`main` is protected by a GitHub ruleset (pull request only, no force push, no deletion); never bypass or change it without the person's word.“
- **N1** (Teilplan Auto): siehe Abschnitt „§3 Mechanics: Klarstellung zu N1“ unten; der Compact-Knopf sendet nach einer Frage ebenfalls kein „weiter“ mehr.

## R7: Lange Absätze in §3c

Beim Verschieben nach `regeln/team.md` werden die Punkte „Answers and decisions“ und „The person's words are their word“ in Unterpunkte zerlegt: je ein Unterpunkt pro Regel, Klammern aufgelöst in eigene Sätze. Der Inhalt bleibt Wort für Wort gleich in seiner Bedeutung; keine Regel fällt weg, keine kommt dazu. Die Prüfung macht das Review (Abschnitt „Review“ im Hauptplan): Satz für Satz vergleichen, `git show` alt gegen neu.

## §3 Mechanics: Klarstellung zu N1

Satz „An answer that asks the person something holds the switch back (an `**Open:**` that only notes what is pending is no question); after a compaction no order to continue follows.“ → „An answer that asks the person something holds the switch back (an `**Open:**` that only notes what is pending is no question) and gets its compaction, but no order to go on after it. After any other compaction the panel sends its order to go on: if nothing is left that runs without the person's word, say so in one line and end the turn.“

## Prüfung

- `grep -c "" CLAUDE.md` und Zeichenzahl vorher/nachher ins Commit-Message (Ziel: mindestens 12.000 Zeichen weniger).
- Kein Marker verändert: `grep -n` nach jedem Marker aus §0 in alt und neu, gleiche Schreibweise.
- `claude plugin test mods/may-kit-panel` bleibt grün (die Panel-Tests prüfen Marker aus Antworten, nicht aus `CLAUDE.md`; trotzdem laufen lassen).
- Kein Verweis auf „§7“ oder „§8“ bleibt ins Leere: `grep -rn "§7\|§8\|§ 7\|§ 8" CLAUDE.md output-styles regeln mods/*/hooks`.

## Commits

1. `docs(regeln): §3c nach regeln/team.md, §8 nach .claude/rules (R2, R7)`
2. `docs(regeln): Pause-Absätze, §7, Fable wie Opus (R1, R2)`
3. `docs(regeln): Compact vor jedem Wechsel, Schnittpunkte, Freigabe ohne Wechsel (R3, R4, R5)`
4. `docs(stil): Blöcke nur noch in CLAUDE.md (R6)`
