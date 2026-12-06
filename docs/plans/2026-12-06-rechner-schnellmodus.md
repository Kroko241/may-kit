# Plan: Schnellmodus für jeden Chat, je Rechner schaltbar (Panel)

Stand 2026-12-06, Wunsch Phil: „das einfach in jedem Chat im may-kit, dort an- und ausmachen, standardmäßig an“ — Zweck: die volle Testsuite fällt weg (heute ~120 min Testläufe in 8 Splint-Sitzungen an einem Abend).

## Ist

- Modus nur je Repo: `.claude/working-mode` (`fast`/`careful`, alt `.claude/arbeitsmodus`). `umgebungLesen()` (`mods/may-kit-panel/hooks/register.tsx` ~650) setzt Atom `modus`; ohne Datei `null` → ⚡ unsichtbar (`sichtbar`-Filter ~1880).
- ⚡ sendet heute einen Auftrag „Modus schnell/sorgfältig“; die Sitzung schreibt und committet die Datei.
- Rechnerweiter Speicher existiert schon: `$.store` (Pause, `PAUSE_KEY`, Poll alle 2 s, `pauseLesen`).
- Claude erfährt den Modus nur aus der Datei (CLAUDE.md §5). Die Kontextzeile `kontextZeile()` (~932) nennt ihn nicht.

## Soll

Wirksamer Modus = Repo-Datei, falls vorhanden (unverändert, Vorrang) · sonst Rechner-Schalter im Store · sonst Standard aus `env.MAY_KIT_WORKING_MODE` der Nutzer-Settings (`fast`/`careful`) · sonst `careful` (Marius' Verhalten bleibt Standard).

## Änderungen

1. **`register.tsx`**
   - Neuer Store-Schlüssel `MODUS_KEY = 'modus'`, Wert `{ wert: 'schnell' | 'sorgfaeltig', seit: number }`.
   - Neues Atom `modusQuelle: 'repo' | 'rechner'` (Typ in `types/index.d.ts` ergänzen); `modus` wird nie mehr `null`.
   - `umgebungLesen()`: Repo-Datei wie bisher → Quelle `repo`; sonst Store → sonst `$.settings.read({ key: 'env' })?.MAY_KIT_WORKING_MODE` über `modusAus` → sonst `sorgfaeltig`; Quelle `rechner`. Den Store im selben 2-s-Takt mitlesen wie die Pause (oder in `pauseLesen` mitziehen), damit ein Umschalten in einem Chat alle Chats des Rechners erreicht.
   - ⚡ immer sichtbar (Filterbedingung `modusJetzt !== null` entfällt).
   - `blitzDruecken`: Quelle `repo` → wie bisher Auftrag senden. Quelle `rechner` → wie 🏋 ohne Sitzung: `$.store.set(MODUS_KEY, …)`, Atom setzen, Toast; geht auch, während Claude arbeitet (gilt ab dem nächsten Prompt).
   - Tooltips/Toasts DE+EN für die Rechner-Variante: „Schnellmodus an (dieser Rechner, alle Chats ohne eigenen Repo-Modus): keine Tests und Prüfläufe, Review-Empfehlung bleibt. Klick schaltet aus.“ — **ohne** „nach Production“: der Rechner-Schalter rollt nichts aus.
   - `kontextZeile(aktuell, modus, quelle)`: hängt `Working mode fast (this machine).` bzw. `(repo)` an; bei `careful` nichts (spart Tokens, careful ist Standard). Aufrufer anpassen.
2. **`CLAUDE.md` §5** (wirkt über den Import auch in `~/.claude/CLAUDE.md`): „Working mode `fast` (project file `.claude/working-mode` …; without one, the panel's machine switch, named in the line `may-kit: … Working mode fast`)“. Ergänzen: der Rechner-Schalter lässt nur die Prüfpflichten entfallen; ausgerollt wird nach Projektregeln wie im Modus careful.
3. **README.md / INSTALL.md**: ⚡-Zeile der Knopftabelle („immer; Repo-Datei hat Vorrang, sonst gilt der Schalter für alle Chats dieses Rechners“), `MAY_KIT_WORKING_MODE` erklären.
4. **Tests** (`tests/hinweis.test.ts`, `tests/zeile.test.tsx`): Vorrang Repo > Store > env > careful; ⚡ sichtbar ohne Repo-Datei; Druck mit Quelle `rechner` schreibt Store und sendet keinen Auftrag; Quelle `repo` sendet wie bisher; Kontextzeile mit/ohne Moduszusatz; bestehende Erwartung `['Modus schnell', …]` bleibt für den Repo-Fall grün.
5. **Phils Rechner (Beast, Laptop):** `~/.claude/settings.json` → `env.MAY_KIT_WORKING_MODE = "fast"` (Laptop per `ssh laptop`). Damit ist fast Standard, ⚡ schaltet je Rechner um.

## Invarianten / Grenzen

- Repo-Datei behält Vorrang; deren Semantik (inkl. Release) unverändert.
- Ohne env-Eintrag verhält sich das Panel für Marius exakt wie bisher, nur ⚡ ist zusätzlich sichtbar (zeigt careful).
- Migrationstests laufen in jedem Modus (§5 unverändert).
- Store-Fehler → Fallback auf env/careful, nie Absturz (fail-open wie die Pause).

## Risiken

- Kontextzeile wird länger → Prompt-Cache unberührt (steht hinter dem Prompt).
- Ein laufender Chat merkt den Wechsel erst beim nächsten Prompt — gewollt.
- may-kit ist Marius' Repo (`mariusmaydev/may-kit`): lokaler Commit kollidiert evtl. mit `git pull`. **Offen:** Weg zu Marius (Pull-Request vom eigenen Fork) und wie der Laptop den Stand bekommt (Fork-Branch pullen).

## Prüfung

- `npm test` bzw. Testbefehl des Panels in `mods/may-kit-panel` (Vorbild der vorhandenen Tests).
- Panel neu laden in einem Repo ohne `.claude/working-mode` (z. B. Steuerzentrale): ⚡ sichtbar, gelb; Klick → Toast, zweiter Chat zeigt den Wechsel binnen 2 s; Kontextzeile enthält `Working mode fast (this machine).`
- In aria (`.claude/working-mode` = fast) sendet ⚡ weiter den Auftrag.

**Next:** `/model` → Sonnet, Effort high.
