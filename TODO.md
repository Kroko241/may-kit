# TODO — may-kit

**Weiter geht es hier.** Stand 2026-12-17 (Laptop, Arbeiter „2“).

**Branches:** nur `main` (Produktion) und `dev` (Arbeitsbranch), keine Feature-Branches (Weisung Marius 17.12.; CLAUDE.md §8). Auf `main` steht may-kit-panel 0.16.0. Auf `dev` liegt 0.18.0 (ehemals `team-ohne-bestaetigung`, PR #11 ersetzt, dazu bedingtes Wort und Entscheidung ohne Frage) samt `origin/main`; M2 ist dort geschlossen (`0ea6c8c`). Das Release `dev` → `main` kommt nur auf Marius' Wort.

## Offen

- [ ] **Team ohne Bestätigung (0.18 auf `dev`): Opus-Review, Release, Geräteprüfung.** Umgesetzt: Aufträge ohne Klick (0.17), Wort der Person mit Wortlaut, bedingtes Wort und Entscheidung ohne Frage (17.12.). Opus-Reviews 17.12. (6d9e68d fced665 3c6b431 838e1f11d, dann e6c8479 f63e835 db03ed2b1, dann abd57cf 7f96e77 18d40f006, dann f4e135b ecf721ff2, dann 0b02fb6 afd55f9ee, dann 35d85e6 3f4d414a9) erledigt, Befunde behoben; offen: Frage an Marius, ob Sitzungen vom Plugin-Ordner, `settings.json` und dem Store des Panels ausgesperrt werden (sonst kann jede Sitzung mit Schreibzugriff Wortlaut fälschen; Plan, Reviews 5 und 6, H3/H-B); may-code `splint.md` braucht die 0.16-Einschränkung aus Review 6 (H-A), sobald die dortige Session ihre Änderung committet; nach dem Release fällt die 0.16-Regel in emma-`CLAUDE.md` und `splint.md` weg; Gerätetest: gefälschte `SendMessage` mit Panel-Zeile und Kennung (Review 6, M1); Marius' Wort „danach A“ (Release) steht im Plan unter „Offene Worte der Person“; Gerätetest: nach Auto-Komprimieren mit offener Frage trägt „ja“ den Kontext, nach Doppel-Esc (Rewind) und beim Tippen in eine laufende Runde nicht; der Arbeiter sieht den Wortlaut zwischen den Zeilen mit Kennung (Plan, Reviews 2–4). Offen: Frage an Marius zu M4 (darf der Controller den Eintritt einer Bedingung allein melden? Plan „Review findings 6d9e68d …“); f5d9025, a929377 (may-code), 1fa4d6e26 (emma) noch ungeprüft. Release `dev` → `main` erst danach, nur auf Marius' Wort, und wenn die Mietvertrags-Arbeiter „1“, „3“, „4“ ruhen. Plan `docs/plans/2026-12-16-team-ohne-bestaetigung.md`, Abschnitte „Verifikation am Gerät“ (Punkte 1–3) und „Verifikation am Gerät (zusätzlich zu oben)“ (Punkt 4).
- [ ] **Geräteprüfung von PR #8** (Plan `docs/plans/2026-12-16-controller-befunde-2-5.md`, Abschnitt „Verifikation“, Punkte 1–4): Review-Sperre in der Teamzeile, Hintergrund-Befehl hält Aufträge an, Auftragskopf „Auftrag vom Controller (jetzt …)“, `reported HH:MM` ohne alten Auftrag. Panels < 0.15 melden Review, Subagent und Hintergrund nicht: Alle Chats nach dem Update neu laden.
- [ ] **Bewusst nicht behoben aus dem Review von PR #8** (Begründung im PR-Text):
  - L-b: die Gegenrichtung, nicht im Plan.
  - L-f: Reihenfolge `Stop` gegen `turn.complete` am Gerät belegen.
  - L-h: Teamnamen werden normalisiert, die Schreibweise lässt sich nicht halten.

  Nur angehen, wenn es im Alltag stört.
- [ ] **Drei Alt-Branches in origin: löschen?** `antwort-durchlass`, `befunde-2-5`, `controller-befunde`. Git zählt sie als nicht gemergt (je ein Plan-Commit), ihr Inhalt steht aber in `main` (zwei identisch, bei `controller-befunde` ist `main` ausführlicher). Gelöscht wird nur auf Marius' Wort.
- [ ] **Sperren: Reserve bei Berechtigungsabfrage** (Entscheidung Marius: die Frist läuft schon während der Abfrage): `docs/plans/2026-12-16-sperren-20-min.md`.

## Erledigt am 16.12.

- M2 geschlossen: Ein in VS Code getippter Prompt kommt als `composer` an (Messung am PC, Claude Code 2.1.347 in VS Code, drei Prompts im Controller-Chat, Zeitstempel gleich denen im Verlauf). `TIPP_QUELLEN` zählt `composer` schon; die Messung ist ausgebaut. Plan `docs/plans/2026-12-16-team-ohne-bestaetigung.md`, Abschnitt „M2 geschlossen“.
- PR #4 (0.13, Antwort-Durchlass), #5 und #6 (gemeinsames Chrome, `install.ps1 -Chrome` auf PC und Laptop), #7 (0.14, Auftrag nur einmal zustellen), #8 (0.15, Befunde 2–5 und M1), #9 (0.16, Messung für M2).
