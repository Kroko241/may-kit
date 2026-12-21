# Rechnerwechsel-Pause (may-kit-panel 0.12.0)

Stand 2026-12-15 abends. Auftrag von Marius: „Ich will im may-kit auch einen Button haben, mit dem ich den Rechner wechseln kann, eine Art Pause-Button, nur für den Rechnerwechsel." Freigegeben zur autonomen Umsetzung („starte den Vorgang dann autonom"). Geplant vom Controller (Opus xhigh), umgesetzt von Arbeiter „4“ (Sonnet high), danach Opus-Review.

## Ziel

Ein dritter Pausen-Knopf **⏏** neben ⏸ (Netz) und ⇄ (Konto). Er ist zweierlei, je nach Rechner:

1. **Am alten Rechner** (Pause starten): Jeder Chat mit Verlauf schreibt eine Übergabedatei ins Repo, committet und pusht sie samt allen fertigen eigenen Änderungen und hält dann an. Danach kann Marius VS Code schließen.
2. **Am neuen Rechner** (übernehmen): Nach `git pull` liegen die Übergabedateien im Repo. Der Knopf zeigt ihre Zahl; ein Druck in einem frischen Chat übergibt ihm die passende Datei mit dem Auftrag, dort weiterzumachen.

Unterschied zu ⇄: Beim Kontowechsel bleibt der Chat-Verlauf erhalten, nur das Thinking geht. Beim Rechnerwechsel bleibt **nichts** außer git: Verlauf, Thinking, Scratchpad, lokales Auto-Memory, `$.store`, Sperren und Hintergrundläufe bleiben am alten Rechner.

## Invarianten (fett = Pflicht)

- **Das Aufheben der Rechnerwechsel-Pause am alten Rechner schickt nie einen Fortsetzen-Auftrag und startet keine Auto-Kette.** Die Arbeit liegt dann am anderen Rechner; zwei Rechner an derselben Aufgabe wären ein Schaden. (`pauseEndet` für `art: 'rechner'`: nur Toast.)
- **Der Auftrag am alten Rechner geht auch an ruhende Chats**, nicht nur an laufende Runden (anders als ⏸ und ⇄): auch ein ruhender Chat verliert seinen Verlauf. Ausgenommen sind Chats ohne Verlauf (`$.session.turns()` = 0).
- **Je Chat und Pause genau ein Auftrag**, auch über einen Hot-Reload des Panels hinweg (Merker in `$.state`, nicht in einer Modulvariable).
- **Je Chat eine eigene Datei** (`.claude/uebergabe/<schlüssel>.md`), nie eine gemeinsame: parallele Sessions teilen den Arbeitsbaum, gemeinsames Editieren einer Datei verliert Abschnitte.
- **Das Panel schreibt keine Datei und führt kein git aus.** Es schickt nur Aufträge; schreiben, committen, pushen und löschen tut das Modell (Regeln der jeweiligen CLAUDE.md gelten, z. B. `git commit --only`).
- Bestehendes Verhalten von ⏸ und ⇄ bleibt unverändert (Tests in `tests/hinweis.test.ts` bleiben grün).

## Datenmodell

`PAUSE_KEY` im `$.store` (je Rechner), erweitert:

```ts
export type PauseArt = 'netz' | 'konto' | 'rechner'
// gespeichert: { an: boolean, seit: number, art: PauseArt, konto?: string, datei?: string }
```

- `pauseWert()` liest `art: 'rechner'` (bisher fällt alles außer `'konto'` auf `'netz'`) und gibt zusätzlich `seit: number | null` zurück (Zahl > 0, sonst null). Die bestehenden Testerwartungen bekommen `seit` ergänzt.
- Neues `$.state`-Atom `rechnerAuftrag: number | null` (in `types/index.d.ts` deklarieren): der `seit`-Wert der Rechnerwechsel-Pause, für die dieser Chat seinen Auftrag schon bekommen hat.
- Neues `$.state`-Atom `gestartet: boolean` (Merker „diese Session lief schon"; ein Hot-Reload behält `$.state`, ein neuer Prozess nicht).
- Neuer Store-Schlüssel `UEBERGABE_KEY = 'uebergabeBelegt'` (je Rechner): `Record<string /* dateiname */, { sitzung: string /* id, 8 Zeichen */; at: number }>`; ein Eintrag älter als 60 min gilt als frei.

## Reine Funktionen (in `hooks/kern.ts` oder `register.tsx` exportiert, mit Tests)

```ts
/** Dateischlüssel aus dem Tabtitel: klein, „“"' entfernt, alles außer Buchstaben (auch äöüß), Ziffern und - zu -, mehrfache - zu einem, - am Rand weg; leer → null. */
export function uebergabeSchluessel(titel: string | null): string | null
/** Welche Übergabe ein Chat am neuen Rechner bekommt: passt sein Schlüssel zu einer Datei, diese (auch wenn belegt, aber nur von ihm selbst oder abgelaufen); sonst die erste freie in Namensordnung; sonst null. */
export function uebergabeWaehlen(dateien: string[], schluessel: string | null, belegt: Record<string, { sitzung: string; at: number }>, sitzung: string, jetzt: number): { datei: string; grund: 'titel' | 'frei' } | { datei: null; grund: 'belegt' | 'keine' }
/** Ob eine Rechnerwechsel-Pause als „Person ist zurück" aufgehoben werden darf: an, art rechner, seit bekannt und jetzt - seit > 15 min. */
export function rechnerPauseAlt(w: ReturnType<typeof pauseWert>, jetzt: number): boolean
/** Liest aus dem Kopf einer Übergabedatei die Panel-Rolle: Zeile `Panel-Rolle: controller` oder `Panel-Rolle: arbeiter „<name>“` (Name optional); sonst null. */
export function uebergabeRolle(text: string): TeamRolle | null
```

`dateien` sind nur `*.md` aus `<root>/.claude/uebergabe/`, ohne `README.md`. `TeamRolle` ist der bestehende Typ, den `teamSetzen` nimmt (Form dort ablesen, `register.tsx:1312`).

## Ablauf am alten Rechner

**Knopf ⏏, keine Pause an, keine Übergabedateien da** → Rechnerwechsel-Pause starten:
- `$.store.set(PAUSE_KEY, { an: true, seit: Date.now(), art: 'rechner' })`, Toast `rechnerAnToast`, dann `pauseLesen($)` wie bei ⏸.
- Läuft gerade eine ⏸- oder ⇄-Pause, wird sie zur Rechnerwechsel-Pause umgestellt (gleicher Weg wie `kontoDruecken`); anders als bei ⇄ bekommen die schon angehaltenen Chats trotzdem den Auftrag (sie haben noch keine Übergabe geschrieben).

**Auftrag zustellen** — neue Funktion `rechnerAuftragPruefen($, amEnde)`, aufgerufen am Ende von `pauseLesen` (nach dem Übergang) und damit alle 2 s:
1. Nichts tun, wenn nicht `pauseAn && pauseArt === 'rechner'`, wenn `seit` fehlt, wenn `read($, rechnerAuftrag) === seit`, wenn `pauseUebernommen` gilt (Chat gehört gerade der Person, bestehende Logik) oder wenn `await $.session.turns()` 0 ist.
2. Merker zuerst setzen (`update($, rechnerAuftrag, () => seit)`), dann senden — zwei Lesungen im selben Moment senden so nur einmal.
3. Läuft eine Runde (`laufend`) und ist sie noch nicht gewarnt: in die Runde wie `pauseWarnen` (dort für `'rechner'` den `rechnerBefehl` wählen, `wait: false`). Sonst (ruhender Chat oder `amEnde`): `spaeter($, () => auftragSenden($, t => t.rechnerBefehl(pfad, rolle), true))`.
4. `pfad`: `.claude/uebergabe/<schlüssel>.md`, Schlüssel aus `uebergabeSchluessel(await titelLesen($, true))`, ohne Titel die ersten 8 Zeichen der Session-ID. `rolle`: aus `read($, team)` die Zeile `Panel-Rolle: controller` bzw. `Panel-Rolle: arbeiter „<name>“`, ohne Rolle leer.

**Während der Pause** wie bei ⇄: Zeile im Kontext jedes Prompts (`rechnerZeile`, Stelle `register.tsx:1949`), Subagenten bekommen `rechnerAgent` als `deny` (Stelle `register.tsx:1886`), Auto ruht.

**Aufheben am alten Rechner** (nie mit Fortsetzen-Auftrag, siehe Invarianten):
- Knopf ⏏ während der Rechnerwechsel-Pause → `{ an: false, seit: Date.now(), art: 'rechner' }`, Toast `rechnerAusToast`.
- Von selbst, wenn die Person zurück ist: (a) in `session.start`, wenn `read($, gestartet)` nicht `true` ist (neuer Prozess, kein Reload) und `rechnerPauseAlt(...)`; (b) in `prompt.submit` bei einem Prompt der Person (kein Panel-Auftrag: `istPauseBefehl` falsch und nicht `asUser` vom Panel; keine Cross-Session-Nachricht) und `rechnerPauseAlt(...)`. Beide Fälle: Pause aus, Toast `rechnerZurueck`. `gestartet` danach auf `true`.
- `pauseEndet`: Für `p.art === 'rechner'` (bzw. die Art der beendeten Pause) `pausiert = null` und nur `$.ui.toast(t.rechnerAusToast)`; kein `auftragSenden`, kein `ketteStarten`.

## Ablauf am neuen Rechner

**Übergaben erkennen** — `uebergabenLesen($)`: `$.fs.list(<$.session.root()>/.claude/uebergabe)`, nur `*.md` ohne `README.md`, sortiert; Fehler oder fehlender Ordner → `[]`. Aufruf in `session.start` und in der Pausen-Uhr höchstens alle 30 s (eigener Zeitstempel), Ergebnis in ein `$.state`-Atom `uebergaben: string[]` (deklarieren), damit der Knopf neu zeichnet.

**Knopf ⏏, keine Pause an, Übergaben da** → zeigt `⏏ <n>`, `variant="primary"`; Druck = übernehmen:
1. `uebergabeWaehlen(dateien, schlüssel aus titelLesen($, true), belegt, sitzung, Date.now())`.
2. `null` → Toast `uebergabeKeine` bzw. `uebergabeBelegt`. Sonst Beleg in `UEBERGABE_KEY` schreiben (Einträge älter 60 min dabei entfernen).
3. Datei lesen (`$.fs.read`), `uebergabeRolle(text)`; ist eine Rolle da und der Chat hat keine, `teamSetzen($, rolle)` (gleiche Funktion wie `/team`).
4. `auftragSenden($, t => t.rechnerWeiter(pfad, titel), true)`; Toast `uebergabeUebernommen(datei)`; trägt der Tab einen anderen Titel als der Dateischlüssel (Grund `'frei'`), Toast zusätzlich `uebergabeUmbenennen(schluessel)` („Tab mit /rename <schlüssel> benennen").

Ein Druck auf ⏏ ohne Pause und ohne Übergaben startet die Rechnerwechsel-Pause (oben). Damit hat der Knopf drei Zustände: aus (dim) · Pause an (primary, Tipp „wartet; Klick hebt auf") · Übergaben da (primary mit Zahl).

## Texte (DE in `kern.ts`, EN sinngemäß gleich)

- `rechnerBefehl(pfad, rolle)`: „Pause für einen Rechnerwechsel: Marius macht gleich an einem anderen Rechner weiter. Dort ist nur, was in git auf origin liegt; dein Verlauf, Thinking, Scratchpad, lokales Memory, Sperren und Hintergrundläufe bleiben hier. Beginne keinen neuen Schritt. Bring die angefangene Änderung in einen sauberen Zustand und committe deine fertigen eigenen Änderungen (`git commit --only`). Hast du eine Plandatei, schreib dort unter „Stand vor Rechnerwechsel“ den Stand. Schreib dann die Übergabedatei `${pfad}` (Ordner anlegen, falls er fehlt) mit genau diesen Zeilen: `# Übergabe <Sessionname>`, `${rolle}` (nur wenn nicht leer), dann Aufgabe · Plandatei mit Abschnitt (oder „keine“) · erledigt · woran du gerade warst · Hypothesen mit Begründung · verworfene Wege mit Grund · offene Entscheidungen und Fragen an Marius · nächster konkreter Schritt · Modell und Effort dafür · was noch läuft oder nicht abgeschlossen ist (Review im Hintergrund mit seinen Commits, Deploy, Sperre) · ungesicherte Änderungen (keine, oder welche und warum). Committe sie mit `git add <datei> && git commit --only <datei>` und prüfe mit `git status -sb`, dass nichts mehr vor origin liegt (sonst pushen). Gib eigene Sperren frei. Starte keine Hintergrundläufe, warte nicht auf laufende. Hattest du in dieser Session keine Aufgabe, schreib keine Datei und antworte nur „nichts zu übergeben“. Beende die Runde mit einer Zeile: Pfad der Übergabe, Commit, gepusht ja/nein.“
- `rechnerZeile`: „may-kit: PAUSE (Rechnerwechsel) ist an. Beginne nichts Neues; sichere Stand und Übergabedatei, committe und pushe, und beende die Runde mit einer Zeile Stand.“
- `rechnerAgent`: „may-kit: PAUSE (Rechnerwechsel). Keine weiteren Werkzeugaufrufe; melde, was fertig und was offen ist, mit deinen Zwischenergebnissen und ihrer Begründung, und beende dich.“
- `rechnerWeiter(pfad, titel)`: „Rechnerwechsel: Du übernimmst die Session „${titel}“ vom anderen Rechner; ihr Verlauf und Thinking sind nicht hier. Lies zuerst `${pfad}` und die dort genannte Plandatei (Abschnitt „Stand vor Rechnerwechsel“). Prüf mit `git log -3` und `git status`, dass dieser Stand angekommen ist; fehlt er, stopp und melde es (kein `git pull`, solange andere Sessions laufen). Lösch dann die Übergabedatei in einem eigenen Commit (`git rm <datei> && git commit --only <datei>`) und mach mit dem nächsten Schritt weiter, Modellzeile nach CLAUDE.md §3.“ (`titel` = Dateischlüssel)
- Toasts: `rechnerAnToast` „Rechnerwechsel: Jeder Chat schreibt seine Übergabe, committet und pusht. Wenn alle ihre Zeile haben: VS Code schließen, am anderen Rechner git pull, dort ⏏“ · `rechnerAusToast` „Rechnerwechsel-Pause aufgehoben; die Chats machen nicht von selbst weiter“ · `rechnerZurueck` „Du bist wieder an diesem Rechner: Rechnerwechsel-Pause aufgehoben, die Chats machen nicht von selbst weiter“ · `uebergabeUebernommen(d)` „Übergabe ${d} übernommen“ · `uebergabeUmbenennen(s)` „Tab umbenennen: /rename ${s}“ · `uebergabeKeine` „Keine Übergabe mehr frei“ · `uebergabeBelegt` „Diese Übergabe hat schon ein anderer Chat übernommen“
- Tipps: `tippRechner` „Rechnerwechsel für alle Chats auf diesem Rechner: Jeder Chat mit Verlauf schreibt eine Übergabedatei ins Repo, committet, pusht und hält an. Am anderen Rechner nach git pull hier drücken.“ · `tippRechnerAn` „Wartet auf den Wechsel. Klick hebt die Pause auf (ohne dass die Chats weitermachen).“ · `tippRechnerUebergabe(n)` „${n} Übergaben vom anderen Rechner: Klick übergibt diesem Chat die passende (nach Tabtitel, sonst die nächste freie).“
- Knopfname in der „?“-Liste: „Rechnerwechsel“.

## Dateien

| Datei | Änderung |
|---|---|
| `mods/may-kit-panel/hooks/register.tsx` | `PauseArt`, `pauseWert` (+`seit`), Knopf ⏏ mit `rechnerDruecken`, `rechnerAuftragPruefen`, `uebergabenLesen`, `pauseEndet`/`pauseWarnen`/Zeile/Agent-Deny für `'rechner'`, Aufheben in `session.start`/`prompt.submit`, Tipps-Liste, Konstante `RECHNER = '⏏'` neben `KONTO` |
| `mods/may-kit-panel/hooks/kern.ts` | Texte DE und EN, ggf. die reinen Funktionen |
| `mods/may-kit-panel/types/index.d.ts` | Atome `rechnerAuftrag`, `gestartet`, `uebergaben`; `pause`-Atom nimmt `'rechner'` |
| `mods/may-kit-panel/tests/hinweis.test.ts` | `pauseWert` mit `'rechner'` und `seit`; `uebergabeSchluessel` („„4“" → `4`, „Controller" → `controller`, „Übergabe Prüfrunde" → `übergabe-prüfrunde`, „“ → null); `uebergabeWaehlen` (Titeltreffer, Titel belegt von anderem < 60 min → belegt, abgelaufener Beleg → frei, ohne Titel erste freie, alles belegt → belegt, leer → keine); `rechnerPauseAlt` (14 min nein, 16 min ja, art konto nein); `uebergabeRolle` (controller, arbeiter mit/ohne Name, keine Zeile) |
| `mods/may-kit-panel/tests/zeile.test.tsx` | Knopf ⏏ in den drei Zuständen gezeichnet; Druck ohne Pause schreibt `art: 'rechner'`; Aufheben schickt keinen Auftrag |
| `mods/may-kit-panel/.claude-plugin/plugin.json` | Version 0.12.0 |
| `CLAUDE.md` (may-kit, Vorlage der globalen) | §3 „Mechanics“: nach dem Absatz „Pause for an account switch“ ein Absatz „Pause for a machine switch:“ (oder `may-kit: PAUSE (machine switch)`): Übergabedatei je Chat unter `.claude/uebergabe/`, Inhalt wie `rechnerBefehl`, committen und pushen; am neuen Rechner liest die Session ihre Datei, prüft den Stand, löscht die Datei, macht weiter. Plus: „Mach da weiter, wo wir aufgehört haben" ohne Panel-Auftrag → `.claude/uebergabe/` nach Tabtitel durchsuchen, sonst fragen |
| `README.md`, `INSTALL.md` | Knopftabelle um ⏏, Abschnitt Pause/Kontowechsel um Rechnerwechsel |

## Etappen

1. Reine Funktionen + Texte + Tests (`claude plugin test mods/may-kit-panel` grün, bestehende Tests unverändert grün).
2. Verdrahtung am alten Rechner: Knopf, Auftrag an laufende und ruhende Chats, Zeile, Agent-Deny, Aufheben ohne Fortsetzen.
3. Verdrahtung am neuen Rechner: Übergaben lesen, Knopf mit Zahl, Übernehmen samt Rolle.
4. Doku (CLAUDE.md, README, INSTALL), Version, `claude plugin validate mods/may-kit-panel`, `tsc -p mods/may-kit-panel` (falls die Typen gelegt sind).
5. Commit je Etappe auf Branch `rechnerwechsel`, Push, PR nach `main` (mariusmaydev/may-kit), **nicht mergen** — der Controller mergt nach dem Opus-Review.

Arbeitsort: Worktree `C:\Users\avatis\Documents\GitHub\may-kit-wechsel` (Branch `rechnerwechsel`). **Nie im Ordner `may-kit` selbst** — daraus lädt das Panel aller Sessions heiß; der Rollout ist ein `git pull` dort und macht Marius.

## Prüfung

- Tests und Validate wie oben.
- Gerätetest durch Marius beim nächsten echten Wechsel (offen, nicht automatisierbar: zwei Rechner).

## Risiken

- **Doppelte Arbeit an zwei Rechnern**, wenn die alte Seite nach dem Aufheben weitermacht → Invariante 1, Test in `zeile.test.tsx`.
- **Auftrag mehrfach** nach Hot-Reload → Merker in `$.state`, vor dem Senden gesetzt.
- **Übergabe nicht gepusht** (Auto-Push fehlt, Netz weg) → der Auftrag verlangt `git status -sb` und meldet „gepusht ja/nein“ in der letzten Zeile; Marius sieht es je Chat.
- **Zwei Chats am neuen Rechner greifen dieselbe Datei** → Beleg im Store (je Rechner); greift ein Chat am selben Rechner doppelt, gewinnt der Titeltreffer.
- `$.fs.list` außerhalb des Projekts ist evtl. eingeschränkt: `$.session.root()` liegt im Projekt, sollte gehen; schlägt es fehl, zeigt der Knopf keine Zahl (kein Fehler) — dann in der Umsetzung melden.

## Stand

- 2026-12-15: Plan geschrieben (Controller). Umsetzung an „4“ übergeben.
- 2026-12-15: Etappen 1–4 umgesetzt (Branch `rechnerwechsel`, Panel 0.12.0), Review durch den Controller offen. Abweichungen und Befunde:
  - `$.session.turns(): Promise<number>` und `$.fs.list(path): Promise<FsEntry[]>` verhalten sich wie angenommen; `list` liefert Einträge `{ name, kind, … }`, keine Namen, `uebergabenLesen` filtert `kind === 'file'`.
  - Texte: „Marius“ durch „die Person“ ersetzt (das Panel ist öffentlich, die übrigen Texte sagen auch „the person“); dazu `uebergabeNichtGelesen` (Lesefehler beim Übernehmen: Beleg wird zurückgenommen).
  - `pauseEndet` für `'rechner'` zeigt keinen Toast (jeder Chat der Maschine ruft es, das gäbe n Toasts); die Toasts kommen vom Knopf (`rechnerAusToast`) und vom Zurück-Aufheben (`rechnerZurueck`).
  - Ein Turn, den eine andere Pause schon gewarnt hat (⏸ → ⏏), bekommt den Rechnerauftrag nicht zusätzlich in die Runde, sondern an ihrem Ende (`rechnerAuftragPruefen` wartet auf `laufend === null`).
  - `teamName` einer Rolle steht nicht in der Übergabedatei (Format wie im Plan): am neuen Rechner gilt der Repo-Ordner als Team.
  - Prüfung: `claude plugin test` 184 pass, 2 fail; beide (`auto mode … lasts: 'transcript'`) schlagen schon auf `aa055d6` fehl (CLI 2.1.304 kennt `lasts` nicht, das Panel verlangt 2.1.337). `tsc` mit der Typdatei des Skills: 22 Fehler, alle schon vor der Änderung (`noUncheckedIndexedAccess` in team-Code), keiner neu.
  - Gerätetest (zwei Rechner) bleibt offen, nicht automatisierbar.
- Review 15.12.: 9 Befunde (H1, M1–M4, L1–L5) und Testlücken, behoben in 80f80c2 (Panel 0.12.0). Änderungen am Plan: Dateiname `<schlüssel>-<id8>.md` (Auswahl nach Schlüssel ohne `-<id8>`); ⏏ übernimmt nur in einem Chat ohne Verlauf und ohne frühere Übernahme (Atom `uebernommen`), sonst Bestätigungsdruck binnen 5 s; Auto-Aufheben nur beim Start eines neuen interaktiven Prozesses, nach mehr als 60 min, nichts mehr im Prompt; ⇄ während ⏏ verweigert; Merker `warRechner` je Pause; `rechnerWeiter` verlangt `git fetch` und `git status -sb`. Prüfung: 201 pass, 2 fail (dieselben zwei auf `aa055d6`), `validate` ok, `tsc` 22 alte Fehler, keine neuen. Titeltreffer nur an den reinen Funktionen getestet (der installierte Test-Host kennt `$.session.info()` nicht).

**Model:** Sonnet high setzt um (Architektur steht, Plan bindend), danach Opus-Review.
