# TODO — may-kit

**Weiter geht es hier.** Stand 2026-12-16 abends (PC, Session 5 von emma-planner-pro).

Auf `main` steht may-kit-panel 0.16.0 (`6d1ce4d`). Offen ist der PR für `team-ohne-bestaetigung` (0.17.0, mit dem Ausbau der M2-Messung). Die Branches neben `main` enthalten nichts, was nicht auf `main` steht (geprüft 16.12.: ihre Plan-Commits sind dort ausführlicher angekommen).

## Offen

- [ ] **Team ohne Bestätigung (0.17, Weisung Marius 16.12.): Merge, Geräteprüfung.** Opus-Review erledigt (d595304). Dazu im selben PR: geprüfte Antwort gilt als Wort der Person (§3c, Weisung 16.12. ~20:08); offen, ob die Ausnahme für destruktive Eingriffe bleiben soll (Plan, Abschnitt „Geprüfte Antwort gilt als Wort der Person“). Vor dem Merge: Plan-Abschnitt „Bedingtes Wort und Entscheidung ohne Frage“ umsetzen (Weisung 16.12. abends: am 17.12. am Laptop), dann Opus-Review zusammen mit f5d9025, a929377 (may-code), 1fa4d6e26 (emma). Merge erst danach und wenn die Mietvertrags-Arbeiter „1“, „3“, „4“ ruhen (Wort Marius über den Controller). Plan `docs/plans/2026-12-16-team-ohne-bestaetigung.md`, Abschnitt „Verifikation am Gerät“, Punkte 1–3. Branch `team-ohne-bestaetigung`.
- [ ] **Geräteprüfung von PR #8** (Plan `docs/plans/2026-12-16-controller-befunde-2-5.md`, Abschnitt „Verifikation“, Punkte 1–4): Review-Sperre in der Teamzeile, Hintergrund-Befehl hält Aufträge an, Auftragskopf „Auftrag vom Controller (jetzt …)“, `reported HH:MM` ohne alten Auftrag. Panels < 0.15 melden Review, Subagent und Hintergrund nicht: Alle Chats nach dem Update neu laden.
- [ ] **Bewusst nicht behoben aus dem Review von PR #8** (Begründung im PR-Text):
  - L-b: die Gegenrichtung, nicht im Plan.
  - L-f: Reihenfolge `Stop` gegen `turn.complete` am Gerät belegen.
  - L-h: Teamnamen werden normalisiert, die Schreibweise lässt sich nicht halten.

  Nur angehen, wenn es im Alltag stört.
- [ ] **Alte Branches in origin löschen?** Gilt für `antwort-durchlass`, `befunde-2-5`, `befunde-2-5-bau`, `chrome-geteilt`, `chrome-teil2`, `controller-arbeiter`, `controller-befunde`, `doppelt-zustellung`, `origin-messung`, `rechnerwechsel`. Alle sind in `main` enthalten oder durch `main` überholt. Gelöscht wird nur auf Marius' Wort.
- [ ] **Sperren: Reserve bei Berechtigungsabfrage** (Entscheidung Marius: die Frist läuft schon während der Abfrage): `docs/plans/2026-12-16-sperren-20-min.md`.

## Erledigt am 16.12.

- M2 geschlossen: Ein in VS Code getippter Prompt kommt als `composer` an (Messung am PC, Claude Code 2.1.347 in VS Code, drei Prompts im Controller-Chat, Zeitstempel gleich denen im Verlauf). `TIPP_QUELLEN` zählt `composer` schon; die Messung ist ausgebaut. Plan `docs/plans/2026-12-16-team-ohne-bestaetigung.md`, Abschnitt „M2 geschlossen“.
- PR #4 (0.13, Antwort-Durchlass), #5 und #6 (gemeinsames Chrome, `install.ps1 -Chrome` auf PC und Laptop), #7 (0.14, Auftrag nur einmal zustellen), #8 (0.15, Befunde 2–5 und M1), #9 (0.16, Messung für M2).
