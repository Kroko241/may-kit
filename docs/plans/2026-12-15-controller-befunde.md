# Befunde aus dem ersten Einsatz Controller/Arbeiter (15.12., Panel 0.12.0)

Notiz, kein freigegebener Plan: Am Panel ist nichts geändert. Vor einer Umsetzung braucht jeder Punkt einen Plan (CLAUDE.md §1).

Fundstellen gegen `main` `cfae256`. `register.tsx` und `kern.ts` liegen unter `mods/may-kit-panel/hooks/`.

## Übersicht

| Nr | Befund | Im Code belegt | Vorschlag | Entscheidung offen |
|---|---|---|---|---|
| 1 | Antwort auf die offene Frage wartet auf „Ausführen“ | ja, so geplant | Durchlass mit `· answer` (Plan `2026-12-15-antwort-durchlass.md`) | nein, Marius 15.12.: Durchlass |
| 2 | Reviews laufen doppelt | ja | Regel in §3c, Teamzeile zeigt offene Empfehlung | nein |
| 3 | Teamzeile zeigt alte Meldung, alten Auftrag, „idle“ | ja | Meldung je Turn mit Uhrzeit, Auftrag nur solange er läuft | nein |
| 4 | Absender ist der Tab-Titel | ja | Absender „Controller“ | nein |
| 5 | Neuer Auftrag, während ein Hintergrund-Befehl läuft | ja (Code), einmal beobachtet | erst API prüfen | nein |

## 1. Auftrag wartet, obwohl er die offene Frage beantwortet

**Beobachtet:** Arbeiter „8“ fragte wegen `tar`, der Controller gab Marius' Antwort als `WORKER ORDER` weiter, Marius musste im Tab „8“ bestätigen.

**Code:** `register.tsx:1915–1918` hält den Auftrag bei offener Frage (`frageOffen`), abgebrochenem Turn oder getippter Eingabe. Die Kopfzeile kennt keine Kennung „Antwort“ (`kern.ts:801`), `Befehl` kein solches Feld. So geplant (`2026-12-15-controller-und-arbeiter.md` §3f).

**Vorschlag:** Kein Durchlass über eine Kennung im Header. Die Kennung schriebe das Controller-Modell selbst; das Panel kann nicht prüfen, ob der Text Marius' Antwort wiedergibt, und §3c sagt „An order is no approval by the person“. Stattdessen:

- §3c ergänzen: Eine Antwort auf die Frage eines Arbeiters tippt die Person in dessen Tab; der Controller nennt den Tab und schickt keinen Auftrag.
- `auftraegeZustellen` (`register.tsx:1713`): Steht beim Ziel `frage`, ein Toast „‚8‘ fragt dich: der Auftrag wartet dort auf ‚Ausführen‘“.

**Alternative, falls Marius den Klick sparen will:** Kennung `· answer`, die nur gilt, wenn im Controller-Chat nach der Frage des Arbeiters eine getippte Eingabe kam (das misst der Code, nicht das Modell). Sie belegt weiterhin nicht den Inhalt. Braucht einen eigenen Plan und eine ausdrückliche Entscheidung.

**Entscheidung (Marius, 15.12.):** Durchlass, also die Alternative. Der Vorschlag oben entfällt. Plan: `2026-12-15-antwort-durchlass.md`. Eine Antwort läuft ohne Klick, wenn drei Bedingungen gelten: Der Kopf trägt `· answer`, die Person hat nach der Frage im Controller-Chat geschrieben, und genau diese Frage ist beim Arbeiter noch offen. Eine Freigabe ersetzt die Antwort weiterhin nicht.

## 2. Doppelte Steuerung der Reviews

**Beobachtet:** Arbeiter im Auto-Modus starteten ihre `REVIEW RECOMMENDATION` selbst, der Controller schickte zusätzlich Review-Aufträge: `2b3c729c3` lief in „2“ und „7“, E1 in „4“ doppelt.

**Code:** Auto startet das Review selbst (`register.tsx:792–797`). Die Teamzeile sagt nichts über eine offene Empfehlung (`kern.ts:977–1008`, `Mitglied` hat kein Feld dafür), und `auftraegeZustellen` (`register.tsx:1713–1761`) prüft nichts davon. §3c der `CLAUDE.md` hat keine Regel dazu.

**Vorschlag:**

- §3c: „Der Controller schickt keinen Review-Auftrag zu einer Empfehlung, die der Arbeiter selbst ausgesprochen hat; er startet nur Neues.“ Im planner-Repo gilt das schon (`.claude/memory/feedback_controller_kein_next_fuer_andere.md`).
- `Mitglied` um `offen?: 'review' | 'compact'` aus dem Atom `hinweis` erweitern, in der Teamzeile als „review pending (auto)“ zeigen.
- `auftraegeZustellen`: Beginnt der Auftragstext wie ein Review (`startetReview`, `kern.ts:555`) und hat das Ziel `offen: 'review'` bei Auto an, nicht zustellen und das im Toast sagen.

## 3. Teamzeile zeigt Veraltetes

**Beobachtet:** „4“ meldete „E1 vorbereitet, noch nicht geschrieben“, als E1 schon live war; „2“ stand mit altem Bericht auf „idle“, während sie arbeitete; als Auftragstitel erschien der alte Auftrag statt des laufenden.

**Code:**

- `meldung` entsteht nur am Ende des Turns, den ein Auftrag gestartet hat (`register.tsx:1960`, `2254–2255`), und bleibt bis zum nächsten Auftrag stehen (`register.tsx:1627–1628`). Spätere Turns (eigene Eingaben, Auto-Schritte, Ergebnis eines Hintergrundlaufs) ändern sie nicht. §3c verspricht „its latest closing line“.
- `auftrag` bleibt ebenfalls stehen (`register.tsx:1625`); `teamZeile` hängt ihn an jeden laufenden Turn (`kern.ts:984`), auch an einen ohne Auftrag.
- `ruht` heißt nur „kein Turn, kein Panel-Schritt“ (`register.tsx:1614`). Ein Arbeiter, dessen Subagent im Hintergrund läuft, gilt als „idle“. `ruhtGanz` prüft Subagenten (`register.tsx:1860–1865`), der Mitglieds-Eintrag nicht. Ob das bei „2“ der Fall war, ist nicht nachgestellt.

**Vorschlag:**

- `meldung` an jedem Turn-Ende mit Antwort neu schreiben (`kernzeile`), mit Zeitstempel; Teamzeile: „reported 14:02: …“.
- `auftrag` nur anzeigen, solange der von ihm gestartete Turn läuft (Merker am Turn statt am Eintrag).
- Dritter Zustand „waiting on subagent“, wenn `andereAgenten` wahr ist.
- Tests in `tests/team.test.ts` für die drei Zeilen.

## 4. Absender heißt wie der Tab

**Beobachtet:** Die Arbeiter lasen „Auftrag von Controller „Übergabe Rechnerwechsel per Controller/Arbeiter““.

**Code:** `/team controller` nimmt keinen Namen, nur den Teamnamen (`kern.ts:1040`). Der Name kommt dann aus dem Tab-Titel (`register.tsx:1619`), wird `vonName` (`register.tsx:1744`) und steht im Kopf des Auftrags (`kern.ts:223`, `429`, `938`).

**Vorschlag:** Kopf ohne Namen: „Auftrag vom Controller (jetzt Sonnet high):“, mit Teamnamen „Auftrag vom Controller ‚planner‘ …“. Die Wendung „(jetzt …)“ bleibt, §3 hängt an ihr. `vonName` kann für die Wartezeile bleiben.

## 5. Auftrag während eines Hintergrund-Befehls

**Beobachtet:** Arbeiter „5“ wartete noch per Hintergrund-Befehl auf die `git`-Sperre (Commit offen), da lief schon der nächste Auftrag ein.

**Code:** `ruhtGanz` (`register.tsx:1860–1865`) sieht Turns, Panel-Schritte, Sperren, Komprimieren und Subagenten, aber keine Hintergrund-Befehle.

**Vorschlag:** Zuerst prüfen, ob die Mod-API laufende Hintergrund-Befehle zeigt (nicht geprüft). Wenn ja: wie Subagenten behandeln. Ein Dauerlauf (Dev-Server) darf Aufträge aber nicht für immer aufhalten, deshalb erst mit dieser Antwort planen. Wenn nein: liegen lassen.
