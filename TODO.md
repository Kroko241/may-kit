# TODO — may-kit

**Weiter geht es hier.** Stand 2026-12-16 nachts (PC, Controller-Session von emma-planner-pro). Fortsetzung am Laptop.

Alles Fertige steht auf `main` (`accfe0e`, may-kit-panel 0.16.0), PC und Laptop sind gezogen. Es liegt kein offener PR vor. Die Branches neben `main` enthalten nichts, was nicht auf `main` steht (geprüft 16.12.: ihre Plan-Commits sind dort ausführlicher angekommen).

## Offen

- [ ] **Team ohne Bestätigung (0.17, Weisung Marius 16.12.): Opus-Review, Merge, Geräteprüfung.** Plan `docs/plans/2026-12-16-team-ohne-bestaetigung.md`, Abschnitt „Verifikation am Gerät“, Punkte 1–3. Branch `team-ohne-bestaetigung`.
- [ ] **M2: Antwort an einen Arbeiter trägt in VS Code den Kopf „ungeprüft“** (Review 0f419fb zu PR #4, zurückgestellt in PR #8, Messung in PR #9; seit 0.17 nur noch Rahmung).
  - Seit 0.17: Die Antwort `· answer` läuft beim Arbeiter von selbst, ohne „Ausführen“. In VS Code sagt ihr Kopf aber „das Panel konnte nicht prüfen, ob die Person nach deiner Frage beim Controller geschrieben hat“, weil der getippte Prompt dort nicht als Wort der Person zählt. Keine Sicherheitsschranke mehr, nur eine ehrliche Rahmung.
  - Ursache offen: Ungemessen ist, welche `origin` die Engine einem in VS Code getippten Prompt gibt (`sdk`, `unclassified` oder keine). Eine pauschale Lockerung hat der Review als zu breit abgelehnt; L6 gilt wie vor PR #8.
  - **Schritt 1 (Marius, am Gerät):** `git pull` in `may-kit` (oder auf das Tages-Update des Panels warten), in VS Code **Developer: Reload Window**, dann in **einem Arbeiter-Chat** (in VS Code, nicht im Terminal) einen beliebigen Prompt tippen, z. B. „ok“. Ein Toast „Herkunft des Prompts gemessen (…)“ bestätigt es.
  - Ergebnis: `~/.claude/may-kit-origin-messung.log` (Laptop: `C:\Users\avatis\.claude\may-kit-origin-messung.log`). Je Prompt eine JSON-Zeile mit `origin`, Fläche, Rolle, Panel-Version, ohne Prompt-Text. Nach 8 Zeilen hört es auf; Datei löschen = neu messen.
  - **Schritt 2 (Claude, Sonnet high):** Datei lesen und `origin.kind` für `surface === 'vscode'` bestimmen. Die Zählung von `vonPerson` gezielt dafür erweitern (nur diese Fläche, nur dieser Stempel) und die Messung (`ursprungMessen`, `ursprungZeile`, `ursprungOffen`, `URSPRUNG_MAX`, Text `ursprungGemessen`) im selben PR wieder ausbauen. Danach ein Opus-Review: L6 entscheidet, ob der Kopf die Antwort als Wort der Person ausgibt.
- [ ] **Geräteprüfung von PR #8** (Plan `docs/plans/2026-12-16-controller-befunde-2-5.md`, Abschnitt „Verifikation“, Punkte 1–4): Review-Sperre in der Teamzeile, Hintergrund-Befehl hält Aufträge an, Auftragskopf „Auftrag vom Controller (jetzt …)“, `reported HH:MM` ohne alten Auftrag. Panels < 0.15 melden Review, Subagent und Hintergrund nicht: Alle Chats nach dem Update neu laden.
- [ ] **Bewusst nicht behoben aus dem Review von PR #8** (Begründung im PR-Text):
  - L-b: die Gegenrichtung, nicht im Plan.
  - L-f: Reihenfolge `Stop` gegen `turn.complete` am Gerät belegen.
  - L-h: Teamnamen werden normalisiert, die Schreibweise lässt sich nicht halten.

  Nur angehen, wenn es im Alltag stört.
- [ ] **Alte Branches in origin löschen?** Gilt für `antwort-durchlass`, `befunde-2-5`, `befunde-2-5-bau`, `chrome-geteilt`, `chrome-teil2`, `controller-arbeiter`, `controller-befunde`, `doppelt-zustellung`, `origin-messung`, `rechnerwechsel`. Alle sind in `main` enthalten oder durch `main` überholt. Gelöscht wird nur auf Marius' Wort.

## Erledigt am 16.12.

- PR #4 (0.13, Antwort-Durchlass), #5 und #6 (gemeinsames Chrome, `install.ps1 -Chrome` auf PC und Laptop), #7 (0.14, Auftrag nur einmal zustellen), #8 (0.15, Befunde 2–5 und M1), #9 (0.16, Messung für M2).
