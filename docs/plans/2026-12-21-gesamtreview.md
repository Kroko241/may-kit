# Gesamtreview may-kit (Plan)

Stand 2026-12-21. Auftrag Marius: vollständiger Review über Design, Funktionalität, Codequalität, Token-Einsparung, Geschwindigkeit. Erst planen, Start auf sein „go“.

## Ziel und Ergebnis

Ein Befundbericht, keine Korrekturen. Der Bericht landet in `docs/reviews/2026-12-21-gesamtreview.md` (Branch `dev`) und nennt je Befund Datei:Zeile, Grad (Critical / High / Medium / Low), Problem, Risiko und, wo sinnvoll, eine Verbesserung. Am Ende steht ein Vorschlag, in welchen Stufen die Befunde abgearbeitet werden; jede Stufe ist danach eine eigene Aufgabe mit eigener Modellwahl.

## Gegenstand

Geprüft wird `db077cd` (may-kit-panel 0.19.0). `main` und `dev` stehen seit PR #23 (21.12., 15:29) auf demselben Commit; gelesen wird im Klon `may-kit`.

| Teil | Dateien | Zeilen |
|---|---|---|
| Panel, reine Logik | `mods/may-kit-panel/hooks/kern.ts` | 1728 |
| Panel, Ablauf und Oberfläche | `mods/may-kit-panel/hooks/register.tsx`, `types/index.d.ts` | 3357 + 199 |
| Panel-Tests | `mods/may-kit-panel/tests/*.test.ts(x)` | 5561 |
| Sperren | `mods/may-kit-sperren/hooks/sperren.mjs`, `hooks.json`, Tests | 1235 + 39 + 783 |
| Geteiltes Chrome | `tools/chrome-geteilt*.mjs`, `chrome-eintrag.cjs`, Tests | 915 + 705 |
| Installation und Update | `install.ps1`, `set-user-settings.cjs`, `hooks/model-line.mjs`, `INSTALL.md` | 368 |
| Auswertung | `tools/verbrauch-analyse.cjs`, `tools/auto-analyse.cjs` | 405 |
| Regeln und Stil | `CLAUDE.md`, `output-styles/marius.md`, `README.md`, `TODO.md` | 611 |

Nicht geprüft: die alten Pläne in `docs/plans/` als Text (nur als Quelle, was beabsichtigt war), andere Projekte, die das Kit nutzen (may-code, emma), und die Gerätetests V1–V4 aus `TODO.md`, die Marius' eigene Hand brauchen.

## Dimensionen und Prüffragen

1. **Funktionalität.** Tut jeder Teil, was Regeln und README versprechen? Stimmen die Marker, die das Panel liest (`**Next:**`, `**Compact now:**`, `REVIEW RECOMMENDATION`, `WORKER ORDER`, `| Finding | Result |`, `Phase: planning`, `OPUS ESCALATION RECOMMENDED`), wörtlich mit `CLAUDE.md` und dem Ausgabestil überein, in beiden Sprachen? Randfälle der Parser: Marker in Codeblöcken, mehrere Hinweise in einer Antwort, abgeschnittene Antworten. Kennt das Kit das laufende Modell (die Sitzung läuft auf Fable, die Regeln nennen nur Opus, Sonnet, Haiku)?
2. **Nebenläufigkeit und Zustand.** Auto-Modus-Kette, Pause (einfach, Konto, Rechner), Übergabe, Controller und Arbeiter: Rennen zwischen Chats über den gemeinsamen Speicher (schreiben, warten, zurücklesen), Sperren mit Frist, späte `finally`, Reload mitten in einer Kette, zwei Fenster am selben Repo. Sperr-Hook: Rennen zwischen Prozessen, atomare Dateischreibvorgänge, verwaiste Sperren, Verhalten bei Fehler (offen oder zu).
3. **Sicherheit.** Das „Wort der Person“ mit Kennung: lässt es sich aus dem Text eines Controllers, einer Teammeldung oder einer Datei nachbauen? Hooks und Proxy: Eingaben, die in Befehle oder Pfade wandern. `install.ps1` und Auto-Update: was wird ohne Rückfrage ausgeführt, was passiert bei einem fremden oder veränderten Klon? Chrome mit Debug-Port: wer kommt daran?
4. **Codequalität.** Aufteilung (`register.tsx` trägt 3357 Zeilen und viel Modulzustand), Trennung reine Logik gegen Wirkung, Namen, Dopplungen, toter Code (`hooks/model-line.mjs`, Reste früherer Fassungen), Fehlerbehandlung (verschluckte Fehler, `catch(() => undefined)`), Typen (`unknown` gegen `any`), Kommentare, die nicht mehr stimmen.
5. **Tests.** Alle Suiten laufen lassen und die Ausgabe lesen: `claude plugin validate` und `claude plugin test` für das Panel, `node --test` für Sperren und `tools/tests`. Laufzeit, rote Tests (die acht aus `TODO.md`, zugeschrieben der CLI 2.1.304), exportierte Funktionen ohne Test, Tests, die nur den Glücksfall prüfen, Tests an der Umsetzung statt am Verhalten.
6. **Token-Einsparung.** Was kostet das Kit je Sitzung und je Runde? Gemessen: Größe von `CLAUDE.md` und Ausgabestil in Tokens (jede Sitzung lädt beide), Kontextzeile und Teamzeile je Prompt, Ausgaben des Sperr-Hooks, Texte der Panel-Aufträge, Auftragsköpfe an Arbeiter. Bewertet: Dopplungen zwischen `CLAUDE.md` und Stil, Regeln, die nur in einer Rolle gelten und trotzdem immer geladen werden (§3c, §7, §8), Regeln ohne Wirkung. Dazu ein Lauf von `tools/verbrauch-analyse.cjs` über die vorhandenen Verläufe, falls es nur liest.
7. **Geschwindigkeit.** Sperr-Hook: ein Node-Start je Bash-, PowerShell- und Edit-Aufruf, gemessen in ms an einem Wegwerf-Repo im Scratchpad. Panel: Abfragen im Takt (Pause-Uhr, Übergabeordner, Titel), Speicherzugriffe je Runde, Wartezeiten der Ketten (`RUNDE_MS`, `SCHRITT_MS`, Pausen beim Beanspruchen), Update-Prüfung beim Sitzungsstart. Chrome-Proxy: zusätzliche Latenz je Aufruf.
8. **Design und Bedienung.** Leiste, Knöpfe, Einstellungsfenster, Toasts, Texte in DE und EN: Zustände (leer, lädt, gesperrt, Fehler), Benennung, was ein Mensch ohne README versteht, Rückmeldung nach einem Klick, Zugänglichkeit. Grundlage sind der Elementbaum im Code und `docs/panel.png`; das laufende Panel in VS Code ist von hier aus nicht sichtbar.
9. **Installation, Update, Doku.** Wiederholbarkeit von `install.ps1`, Weg ohne Windows, Rückbau, Verhalten bei alter CLI; stimmen README und `INSTALL.md` mit dem Code, steht `TODO.md` auf dem Stand von `dev`?

## Ablauf

1. **Messen und Tests** (Hauptsitzung): Suiten laufen lassen, Tokens und Hook-Laufzeit messen. Schreibt nur ins Scratchpad.
2. **Fünf Prüfer parallel** (Agent, jeweils `model: opus`, `effort: high`, nur lesend, jeder mit den Prüffragen seiner Spur und dem Auftrag, Fehler zu suchen statt zu bestätigen):
   - A: `kern.ts` samt `hinweis.test.ts`, `team.test.ts` (Dimensionen 1, 3, 4, 5).
   - B: `register.tsx` Zeilen 1–1730, Aktionen, Auto-Modus, Pause, Rechnerwechsel, Update (1, 2, 4, 7).
   - C: `register.tsx` ab Zeile 1730, Controller und Arbeiter, Leiste, Einstellungsfenster, Ereignisse, dazu `zeile.test.tsx` (1, 2, 3, 8).
   - D: `may-kit-sperren` vollständig (1, 2, 3, 5, 7).
   - E: `tools/`, `install.ps1`, `set-user-settings.cjs`, `INSTALL.md` (2, 3, 7, 9).
3. **Regeln, Stil, Token** (Hauptsitzung, Dimensionen 1, 6, 9): `CLAUDE.md`, `output-styles/marius.md`, README gegen den Code.
4. **Gegenprüfung** (Hauptsitzung): jeder Befund Critical oder High wird am Code nachgelesen oder mit einem Befehl nachgestellt, bevor er in den Bericht kommt; was sich nicht belegen lässt, steht als „nicht belegt“ darin oder fällt weg. Doppelte Befunde der Spuren werden zusammengelegt.
5. **Bericht** schreiben, mit `git commit --only` auf `dev` committen und pushen (zusammen mit diesem Plan).

## Form des Berichts

- Urteil je Dimension in einem Satz, dazu eine Tabelle Dimension | Critical | High | Medium | Low.
- Die zehn wichtigsten Befunde, jeder mit Datei:Zeile und Beleg.
- Alle Befunde als Tabelle je Teil.
- Messwerte: Tokens je Sitzung und Runde, ms je Hook-Aufruf, Laufzeit und Stand der Suiten.
- Vorschlag der Stufen: schnelle Gewinne zuerst, dann was einen eigenen Plan braucht.

## Grenzen

- Keine Änderung an Code, Regeln, Einstellungen oder Sperren; kein `/code-review` (im Worktree können andere Sitzungen arbeiten).
- Kein Release, kein Push auf `main`.
- Die Messung der Hook-Laufzeit läuft an einem Wegwerf-Repo, nicht in `may-kit-ohne-klick`.
- Aufwand, geschätzt und nicht gemessen: fünf Prüfer auf Opus high mit zusammen rund 8000 Zeilen Code und 7000 Zeilen Tests, grob 1 bis 1,5 Mio. Tokens und 20 bis 30 Minuten.

## Offen vor dem Start

- Bericht als Datei auf `dev` committen und pushen (Vorschlag) oder nur im Chat?

Entschieden (Marius 21.12.): `dev` bleibt, `CLAUDE.md` §8 gilt weiter. Geprüft wird einmal, am Commit `db077cd`; kommt während des Reviews Neues auf `dev` dazu, gilt der Bericht für `db077cd` und nennt das.

**Model:** Fable high fits, because die Gegenprüfung systemweiter Befunde (Nebenläufigkeit, Sicherheit, schwer bemerkbare Fehler) ein Kriterium der obersten Stufe ist; die Prüfer bekommen ihr Modell ausdrücklich.
