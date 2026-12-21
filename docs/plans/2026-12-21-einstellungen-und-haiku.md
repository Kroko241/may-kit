# Einstellungsfenster im may-kit-Panel, Haiku und Sonnet xhigh als Schalter

## Context

Marius will Kontingent sparen: rein mechanische Arbeit (heute „Sonnet medium“, CLAUDE.md §3) soll Haiku übernehmen können. Er will das erst erproben, bevor es dauerhaft gilt. Deshalb kommt ein Schalter, kein fester Regelwechsel. Der Schalter sitzt in einem neuen Einstellungsfenster, das ein Button im Panel öffnet. In dasselbe Fenster kommt ein zweiter Schalter „Sonnet xhigh“. Ein Pilot-Protokoll zeigt, was Haiku-Runden erledigt haben. Ergebnis: Claude wählt weiter selbst nach den Kriterien aus §3. Haiku und Sonnet xhigh stehen ihm nur zur Wahl, solange der jeweilige Schalter an ist.

Arbeitsort: Worktree `may-kit-ohne-klick`, Branch `dev` (CLAUDE.md §8). Panel-Version 0.18.0 → **0.19.0**.

## Entscheidungen

1. **Fenster:** ein Pane `einstellungen`, geöffnet mit `$.ui.open({ id: 'einstellungen', title, focus: true, closeOnEscape: true })` und gezeichnet von `on('ui.render', { component: 'Pane', requestId: 'einstellungen' }, …)`. Der neue Button `⚙` steht im Band neben `?` (`register.tsx:3171`). **Ausweichweg:** Antwortet `open` mit `isPlaced: false` (Fläche ohne Panes), klappt derselbe Inhalt im Band auf, genau wie die Hilfe (`hilfe`-Atom, `register.tsx:154`, `3178–3190`). Einmal geschrieben als Funktion `einstellungenInhalt(t, stand, protokoll, ui)`, aufgerufen aus beiden Stellen.
2. **Speicher:** rechnerweit in `$.store`, Schlüssel `einstellungen` = `{ haiku: boolean, sonnetXhigh: boolean, at: number }`. Ohne Eintrag ist alles aus. Gespiegelt im Session-Atom `einstellungen` (neu in `types/index.d.ts` → `PluginState`). Gelesen bei `session.start`, nach jedem Turn (dort, wo Sprache und Modus gelesen werden, `register.tsx:253`) und beim Öffnen des Fensters. Ein Schalter schreibt in den Store und ins Atom. Andere Chats übernehmen den Stand mit ihrem nächsten Turn.
3. **Weg zum Modell:** `kontextZeile` (`kern.ts:799`) bekommt einen zweiten Parameter `einst`. Steht ein Schalter auf an, hängt sie einen Satz an: ` Settings: Haiku on.` und/oder ` Settings: Sonnet xhigh on.`; beides an: ` Settings: Haiku on, Sonnet xhigh on.`. Fehlt der Satz, ist alles aus. So kosten ausgeschaltete Schalter kein Token.
4. **Regeln (CLAUDE.md §3 „Criteria“)**, zwei neue Einträge, beide nur mit Schalter:
   - **Haiku medium** — *only while the panel's context line says `Haiku on`:* takes the Sonnet medium cases, provided a check command decides the result (tests, typecheck, lint, build). Never for a stage of an approved plan, nor for anything touching database, auth, security or money. If a Haiku session finds the work is not mechanical after all, it writes `**Next:**` `/model` → Sonnet, Effort high, by the ordinary "either direction" rule. Without `Haiku on`, Sonnet medium applies as before.
   - **Sonnet xhigh** — *only while the context line says `Sonnet xhigh on`:* a stage of an approved plan with many interdependent parts (a parser and its callers, a state flow across components), architecture settled. Otherwise Sonnet high.
   - Die Schreibweise in §3 wird `/model` → [Opus | Sonnet | Haiku], Effort … . Dasselbe in `output-styles/marius.md` (Abschnitt „Hints“) und für `WORKER ORDER` in §3c.
5. **Panel liest Haiku:** `Modellwahl.modell` um `'haiku'` erweitern (`types/index.d.ts`); in `modellAus` die Regex `(Opus|Sonnet|Fable)` → `(Opus|Sonnet|Haiku|Fable)` (`kern.ts:489`); `KOPF` (`kern.ts:857`) und `MODELLE` (`kern.ts:1087`) bekommen `haiku`. `modellName` und `TEXTE.planen/umsetzen` prüfen, ob „Haiku“ richtig geschrieben herauskommt. `modellRang` kennt Haiku schon (`kern.ts:482`).
6. **Effort bei Haiku:** Es ist offen, ob Claude Code `/effort` mit Haiku annimmt. **Zuerst V1 klären** (unten). Lehnt Claude Code ab, lässt der Modellwechsel (`autoSchritte`/Wechselkette in `register.tsx`) den `/effort`-Schritt bei `modell === 'haiku'` aus. Der Hinweis behält `Effort medium` in der Schreibweise, damit der Parser einheitlich bleibt.
7. **Pilot-Protokoll:** Bei `turn.complete` hängt das Panel einen Eintrag an `$.store` `haikuProtokoll` an (höchstens 50, älteste fallen weg), wenn das laufende Modell Haiku ist (`laufendLesen`, `register.tsx:650`, `modellKurz(...) === 'Haiku'`). Inhalt: `{ at, titel, ordner, kern: kernzeile(antwort), art: hinweisArt(antwort) }`, mit `kernzeile` (`kern.ts:1359`) und `hinweisArt` (`kern.ts:779`). `art` zeigt, ob Haiku abgegeben hat (`next`) oder eskaliert ist. Muster: `protokollNeu`/`PROTOKOLL_KEY` (`register.tsx:226`, `1378`).
8. **Fensterinhalt** (Texte in `TEXTE.de/en`, `kern.ts`):
   - Kopf „may-kit · Einstellungen“
   - Zeile „Haiku für mechanische Arbeit (Pilot)“ mit Button `an`/`aus` und einer Zeile Erklärung („Claude wählt Haiku nur für mechanische Aufgaben mit Prüfbefehl, sonst Sonnet oder Opus“)
   - Zeile „Sonnet xhigh für verzahnte Planstufen“ mit Button `an`/`aus`
   - „Haiku-Runden (Pilot)“: die letzten 10 Protokolleinträge (Uhrzeit · Titel · Kernzeile, bei `next`/`eskalation` ein Zeichen „↑“), dazu der Button „Protokoll leeren“
   - Button „Schließen“

## Dateien

| Datei | Änderung |
|---|---|
| `mods/may-kit-panel/hooks/kern.ts` | `kontextZeile(aktuell, einst)`, Regexen und `MODELLE` mit Haiku, Typ `Einstellungen`, `einstellungenAus(x)` (prüft Werte aus dem Store, Unbekanntes → aus), `haikuProtokollNeu(alt, eintrag)`, Texte |
| `mods/may-kit-panel/hooks/register.tsx` | Atom `einstellungen`, Lesen bei Start und nach jedem Turn, Button `⚙`, Pane-Hook, Ausweichweg im Band, Schalter-Handler, Protokoll bei `turn.complete`, eventuell Effort-Weiche (E6), Aufruf `kontextZeile(..., einst)` (`register.tsx:2608`) |
| `mods/may-kit-panel/types/index.d.ts` | `Einstellungen`, `'haiku'` in `Modellwahl.modell`, Atom im `PluginState` |
| `mods/may-kit-panel/tests/hinweis.test.ts` | `modellAus` mit Haiku, `kontextZeile` ohne, mit einem und mit beiden Schaltern, `einstellungenAus` mit kaputten Werten, `haikuProtokollNeu` mit Obergrenze 50 |
| `mods/may-kit-panel/tests/team.test.ts` | Zeilen 132, 151, 158, 329: Haiku ist jetzt gültig; neuer Test, dass `Gpt high` weiterhin verworfen wird |
| `mods/may-kit-panel/tests/zeile.test.tsx` | `⚙` wird gezeichnet; Druck öffnet das Pane; Schalter schreibt den Store; Ausweichweg bei `isPlaced: false`; Protokoll bei Haiku-Turn, keins bei Sonnet |
| `mods/may-kit-panel/.claude-plugin/plugin.json` | 0.19.0 |
| `CLAUDE.md` | §3 Kriterien und Schreibweise, §3c Kopfzeile |
| `output-styles/marius.md` | Schreibweise `[Opus \| Sonnet \| Haiku]` |
| `README.md` | Absatz zum Einstellungsfenster |
| `TODO.md` | Offen: Pilot Haiku (V1–V4) |

## Invarianten und Randfälle

- Alle Schalter aus ergibt **dieselbe Kontextzeile wie bisher**, Zeichen für Zeichen (Test). Ohne Schalter ändert sich am Verhalten also nichts.
- Kaputter oder fremder Store-Wert: Alles gilt als aus, kein Absturz.
- Wird Haiku ausgeschaltet, während ein Chat auf Haiku läuft, fehlt im nächsten Turn „Haiku on“. Claude wählt dann nach §3 neu und schreibt `**Next:**` zu Sonnet. Das ist gewollt.
- Eine Eskalation aus Haiku geht wie bisher zum Modell von vor dem ersten Wechsel (`vorher`). Keine neue Mechanik.
- Ein älteres Panel (< 0.19) auf einem anderen Rechner kennt Haiku nicht: Ein Haiku-Hinweis bekommt dort keinen Button. Das ist hinnehmbar, der Hinweis bleibt als Text stehen.
- `WORKER ORDER … · Haiku …` an einen Arbeiter mit altem Panel: Dessen `annehmen` meldet `ungueltig`. Das steht in der Teamzeile; Panels nach dem Release aktualisieren.

## Verifikation

**Automatisch:** `claude plugin validate mods/may-kit-panel`, `tsc -p mods/may-kit-panel`, `claude plugin test mods/may-kit-panel` (alle drei Testdateien grün).

**Am Gerät (Marius, VS Code) — vor dauerhafter Nutzung:**
- **V1** (zuerst, vor E6): In einem Testchat `/model haiku`, dann `/effort medium`. Was antwortet Claude Code? Daran hängt die Effort-Weiche.
- **V2:** `⚙` öffnet das Fenster in VS Code; geht das nicht, klappt der Inhalt im Band auf. Escape schließt.
- **V3:** Haiku an. Im nächsten Prompt eines anderen Chats steht `Settings: Haiku on.` in der Kontextzeile (prüfen über die Frage „Welche may-kit-Zeile siehst du?“). Haiku aus: Der Satz fehlt.
- **V4 Pilot:** 3–5 echte mechanische Aufgaben, z. B. eine Umbenennung über mehrere Dateien, ein einfacher Test, Boilerplate. Prüfen: wählt Claude Haiku (Model-Zeile), stimmen Marker und `git commit --only`, laufen die Prüfbefehle. Einträge im Protokoll mit „↑“ zeigen, wo Haiku abgegeben hat. Erst danach entscheidet Marius, ob der Schalter dauerhaft an bleibt.

Danach: Commit auf `dev`, push, Installation prüfen (Memory „Immer pushen“). Release `dev` → `main` nur auf Marius' Wort.

**Model:** für die Umsetzung Sonnet high (die Architektur steht fest, Pane und Store folgen bekannten Mustern im Panel, keine Sicherheitslogik) → **Next:** `/model` → Sonnet, Effort high · danach Opus-Review (Regeln der Modellwahl und Panel-Mechanik ändern sich).

## Abweichungen und Review 9e4af7e (21.12.2026)

- **E6 anders umgesetzt:** `/effort` wird bei Haiku nicht ausgelassen, sondern versucht. Lehnt Claude Code ab, bleibt der Wechsel stehen, der Auftrag geht raus, ein Toast sagt „Effort nicht gesetzt“; die Kontextzeile nennt dann keinen Effort. Grund: V1 war noch nicht geprüft.
- **`output-styles/marius.md` unverändert:** Die Datei nennt nur `<model>`, keine Modellliste.
- **Opus-Review (kein Critical/High, 2 Medium, 9 Low), behoben:** M1 Eine Eskalation aus Haiku landete über `vorher` bei Sonnet: Eine Eskalation geht jetzt mindestens zu Opus xhigh, wenn `vorher` unter Opus liegt (auch ohne Haiku), und das Haiku-Kriterium verbietet den Eskalationsblock. M2 Haikus Prüfbefehl läuft auch im Modus `fast`. L1 Effort nach abgelehntem `/effort` geleert. L2 Schalter zeigt „an“ erst nach gelungenem Speichern, sonst Toast. L3 keine Protokolleinträge für Kompaktier-Runden und leere Antworten. L4 alle Protokollfelder geprüft. L5 Pane öffnet vor den Speicher-Lesevorgängen. L6 Formulierungen in §3 und der Kopplungstabelle. L8 Tests für `/effort`-Fang, Eskalationsziel, Speicherfehler, Feldprüfung, leere Antwort.
- **Verworfen:** L3 Race im Protokoll zwischen zwei gleichzeitigen Haiku-Runden (Pilotprotokoll, hinnehmbar). L7 Ablehnung „ungueltig“ ohne Grund in der Teamzeile (betrifft nur Chats, die nach dem Release nicht neu geladen wurden). Test für `isPlaced:true` fehlt weiter (die Testumgebung hängt keine Oberfläche an); V2 am Gerät prüft das.
