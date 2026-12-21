# Handover restbefunde-umsetzung

Panel-Rolle: keine (Einzelchat, Lead der Umsetzung)

**Aufgabe:** die 83 offenen Funde des Gesamtreviews (`docs/reviews/2026-12-21-gesamtreview.md`) beheben, nach `docs/plans/2026-12-21-restbefunde.md`.
**Plan:** `docs/plans/2026-12-21-restbefunde.md`, Abschnitt „Stand der Umsetzung“ (Statustabelle, Abweichungen, Weitermachen). Teilpläne `docs/plans/2026-12-21-restbefunde-{sperren,auto,team,werkzeuge,regeln}.md`.

## Erledigt
- Spuren G, S (Sperr-Hook 1.4.0, 108 Tests), W (Werkzeuge, Installer), R (Regeln, `CLAUDE.md` 36.179 → 25.372 Zeichen), P1 und P2 (Panel, 367 Tests grün). Alles auf `origin/dev`, 40 Commits seit `0153b07`, Stand `5c62f70`.
- Ruleset für `main` gesetzt (deletion, non_fast_forward, pull_request). Nichts ist live; PR #24 `dev` → `main` offen, nicht gemergt.

## Woran ich war
Marius hat angehalten („halte dann irgendwann erstmal an“). Die laufenden Agenten sind fertig, der Baum ist sauber. Keine neue Spur gestartet.

## Annahmen mit Beleg
- P2 lässt den Knopf 🏋 unberührt; er leuchtet jetzt bei „○“ (Sperre aus). Beleg: Bericht P2, Plan-Abschnitt „Stand“.
- Der vierte Chrome-Befund (Zeilenzahl gegen alle Tabs) ist absichtlich nicht umgesetzt: auf Chrome 159 nicht auslösbar, würde im geteilten Chrome oft fälschlich ablehnen. Geht ins Opus-Review.

## Verworfene Wege
- Kein Feature-Branch, kein `git stash/reset`: Regeln §8 und Parallelsitzungen.
- Kein `/code-review` im Worktree, solange andere Sitzungen laufen.

## Offene Entscheidungen und Fragen an Marius
- 🏋-Knopf: bei „●“ statt „○“ leuchten lassen? (am Gerät ansehen)
- Release `dev` → `main` nur auf sein Wort.

## Nächster konkreter Schritt
Auf sein Wort: P3 als Sonnet-Subagent (A2, A3, A15, A7-Kommentar; Teamzeile nennt `regeln/team.md`, Kommentare „§3c“ in `kern.ts` und `register.tsx`; Review-Block „Fable“, R1-Regex `kern.ts:675`). Danach P4 (Opus high: K4, K11, K5, Zustellgrund `kennung`), P5 (`plugin.json` 0.19.1 → 0.20.0, `claude plugin validate`), D (README, INSTALL, TODO), Gesamtprüfung, dann ein Review in drei parallelen Opus-Läufen (S; P1–P5; W, R, D), zuletzt P6.
Modell: P3 Sonnet high, P4 Opus high, Review Opus high.

## Läuft noch / unfertig
Nichts läuft. Keine ungespeicherten Änderungen.

## Vor dem Release
- PR #24 zuerst oder zusammen.
- may-code `guard.ts` muss die Anfänge „Aufträge nicht zugestellt (“ und „Orders not delivered (“ kennen (eigene Sitzung).
- Gerätetests laut Hauptplan und `TODO.md` (Spur D).
- `regeln/team.md` Satz für Satz gegen den alten §3c prüfen (`git show 80273fa`).

## Fallen
Keine Marker wörtlich zitieren; nur im Worktree `may-kit-ohne-klick` arbeiten; `node --test` mit Datei, nicht Ordner; Commits mit `git commit --only`.
