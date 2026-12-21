# TODO — may-kit

**Weiter geht es hier.** Stand 2026-12-21.

**Branches:** nur `main` (Produktion) und `dev` (Arbeitsbranch), keine Feature-Branches (Weisung Marius 17.12.; CLAUDE.md §8). Auf `main` steht may-kit-panel 0.19.0: PR #18 (0.17, 0.18, 19.12.), PR #21 (0.19, 21.12.), PR #22 (Umbenennung `modellStufe`), danach die Bereinigung der Validator-Warnungen (21.12., `claude plugin validate` ohne Typwarnung, nur noch „kein Icon“ für das Plugin-Verzeichnis). Chats nach dem Update neu laden. Das Release `dev` → `main` kommt nur auf Marius' Wort.

## Offen

- [ ] **Restbefunde des Gesamtreviews (Panel 0.20.0, Sperr-Hook 1.4.0): vor dem Release `dev` → `main`** (nur auf Marius' Wort). PR #24 (Stufen 1 und 2) hat `dev` als Quelle und enthält damit auch diese Commits: erst nach dem Review mergen. Plan `docs/plans/2026-12-21-restbefunde.md`, Abschnitt „Vor dem Release“.
  - [ ] may-code, eigene Sitzung: `services/splint/src/guard.ts` muss die Anfänge „Aufträge nicht zugestellt (“ und „Orders not delivered (“ als automatische Zeilen kennen, sonst gilt der Anstoß-Prompt des Panels dort als Wort des Menschen.
  - [ ] Gerätetest Sperren: die `systemMessage` eines verweigerten Pre-Hooks erscheint; ein getipptes `baum frei` steht als `human` im Verlauf und gibt frei; Esc an der Berechtigungsabfrage gibt beim nächsten Prompt frei; eine Hintergrund-Sperre wird nach der Meldung frei.
  - [ ] Gerätetest Panel: Esc während `/compact`; Tippen während einer Komprimierung des Panels; Meldung eines Subagenten nach einem Compact-Hinweis; Komprimierung im Controller (keine Aufträge aus der Zusammenfassung); `/team` in VS Code (Herkunft des Befehls); Leiste ansehen (auch die Hervorhebung von 🏋 bei „○“) und `docs/panel.png` neu aufnehmen.
  - [ ] Gerätetest Regeln: `/context all` in einer Sitzung im may-kit-Repo zeigt `.claude/rules/may-kit.md`, in einem anderen Repo nicht.
  - [ ] Gerätetest Team-Regeln: Ein Arbeiter-Chat liest `regeln/team.md` außerhalb seines Projektordners. Kommt dabei eine Rechtefrage, die den Auto-Modus anhält?
- [ ] **Einstellungsfenster, Haiku und Sonnet xhigh (0.19, auf `main` seit PR #21): Pilot-Fazit.** Plan `docs/plans/2026-12-21-einstellungen-und-haiku.md`. Opus-Review 9e4af7e erledigt (`49fd8c6`). V1–V3 am Gerät erledigt (Marius 21.12.). V4, drei mechanische Aufgaben auf Haiku medium: Umbenennung `modellRang` → `modellStufe` (PR #22); TODO-Punkt ausgetragen (`4a9ccda`, dabei zwei Zeilen verschmolzen, von Haiku per Diff bemerkt, behoben in `3039b01`); Testfall Haiku in `kontextZeile` (`c585521`). Die Textangleichung `TEXTE` DE/EN hat Haiku zu Recht als nicht mechanisch liegen lassen. Offen: Test in einem anderen Workspace, dann entscheidet Marius, ob der Schalter dauerhaft an bleibt. Nicht verfolgt: lokales Modell (Mac mini, Heimrechner). Zurückgestellt (Marius 21.12.: „erstmal Haiku, den Rest merken“): Fremdanbieter als Worker, Recherche `docs/recherche/2026-12-21-worker-modelle.md` (Vorgaben: Abo statt API, chinesische Anbieter erlaubt).
- [ ] **Team ohne Bestätigung (0.18, auf `main` seit PR #18, 19.12.): Geräteprüfung.** Umgesetzt: Aufträge ohne Klick (0.17), Wort der Person mit Wortlaut, bedingtes Wort und Entscheidung ohne Frage (17.12.). Opus-Reviews 17.12. (6d9e68d fced665 3c6b431 838e1f11d, dann e6c8479 f63e835 db03ed2b1, dann abd57cf 7f96e77 18d40f006, dann f4e135b ecf721ff2, dann 0b02fb6 afd55f9ee, dann 35d85e6 3f4d414a9) erledigt, Befunde behoben; Sitzungen werden nicht ausgesperrt, Marius trägt das Restrisiko (17.12., Plan „Entscheidungen von Marius“). Offen: may-code `splint.md` braucht die 0.16-Einschränkung aus Review 6 (H-A), sobald die dortige Session ihre Änderung committet; nach dem Release fällt die 0.16-Regel in emma-`CLAUDE.md` und `splint.md` weg; Gerätetest: gefälschte `SendMessage` mit Panel-Zeile und Kennung (Review 6, M1); Gerätetest: nach Auto-Komprimieren mit offener Frage trägt „ja“ den Kontext, nach Doppel-Esc (Rewind) und beim Tippen in eine laufende Runde nicht; der Arbeiter sieht den Wortlaut zwischen den Zeilen mit Kennung (Plan, Reviews 2–4). Offen: f5d9025, a929377 (may-code), 1fa4d6e26 (emma) noch ungeprüft. Release erledigt (PR #18). Plan `docs/plans/2026-12-16-team-ohne-bestaetigung.md`, Abschnitte „Verifikation am Gerät“ (Punkte 1–3) und „Verifikation am Gerät (zusätzlich zu oben)“ (Punkt 4).
- [ ] **Geräteprüfung von PR #8** (Plan `docs/plans/2026-12-16-controller-befunde-2-5.md`, Abschnitt „Verifikation“, Punkte 1–4): Review-Sperre in der Teamzeile, Hintergrund-Befehl hält Aufträge an, Auftragskopf „Auftrag vom Controller (jetzt …)“, `reported HH:MM` ohne alten Auftrag. Panels < 0.15 melden Review, Subagent und Hintergrund nicht: Alle Chats nach dem Update neu laden.
- [ ] **Bewusst nicht behoben aus dem Review von PR #8** (Begründung im PR-Text):
  - L-b: die Gegenrichtung, nicht im Plan.
  - L-f: Reihenfolge `Stop` gegen `turn.complete` am Gerät belegen.
  - L-h: Teamnamen werden normalisiert, die Schreibweise lässt sich nicht halten.

  Nur angehen, wenn es im Alltag stört.
- [ ] **Sperren: Reserve bei Berechtigungsabfrage** (Entscheidung Marius: die Frist läuft schon während der Abfrage): `docs/plans/2026-12-16-sperren-20-min.md`.

## Erledigt am 16.12.

- M2 geschlossen: Ein in VS Code getippter Prompt kommt als `composer` an (Messung am PC, Claude Code 2.1.347 in VS Code, drei Prompts im Controller-Chat, Zeitstempel gleich denen im Verlauf). `TIPP_QUELLEN` zählt `composer` schon; die Messung ist ausgebaut. Plan `docs/plans/2026-12-16-team-ohne-bestaetigung.md`, Abschnitt „M2 geschlossen“.
- PR #4 (0.13, Antwort-Durchlass), #5 und #6 (gemeinsames Chrome, `install.ps1 -Chrome` auf PC und Laptop), #7 (0.14, Auftrag nur einmal zustellen), #8 (0.15, Befunde 2–5 und M1), #9 (0.16, Messung für M2).
