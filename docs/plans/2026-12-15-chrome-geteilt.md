# Gemeinsames Chrome ins may-kit (2026-12-15)

Auftrag: Marius 15.12. über den Controller „Übergabe Rechnerwechsel per Controller/Arbeiter“, umgesetzt von Arbeiter „3“.
Arbeitsort: Worktree `may-kit-chrome` neben dem Klon (Branch `chrome-geteilt`), **nie im Ordner `may-kit` selbst** —
daraus lädt das Panel aller Sessions heiß. Push, PR nach `main`, nicht mergen; der Controller mergt nach dem Review.

## Ist-Stand

- `~/.claude/tools/chrome-geteilt.mjs` (81 Zeilen, unversioniert, je Rechner von Hand gepflegt): startet, falls auf
  `127.0.0.1:<Port>` keins antwortet, ein Chrome mit Debug-Port 9333 und eigenem Profil
  (`~/.cache/chrome-devtools-mcp/chrome-profile`, dort angemeldet), dann `chrome-devtools-mcp --browserUrl`.
  Env `CHROME_GETEILT_PORT`, `CHROME_GETEILT_PROFIL`, `CHROME_GETEILT_EXE`.
- `~/.claude/tools/chrome-devtools-mcp/` — `npm --prefix`-Ordner, `package.json` mit `^1.12.0`, installiert 1.12.0.
- MCP `chrome-devtools` im User-Scope: `node <home>\.claude\tools\chrome-geteilt.mjs`, Env
  `CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS=1`; auf diesem PC zusätzlich `CHROME_GETEILT_EXE` (Chrome liegt hier unter
  `%LOCALAPPDATA%`, nicht unter `Program Files`).
- Regeln: `CLAUDE.md` §7 („example from the author's machine“).

## Teil 1 — Skript und Einrichtung im Kit (umsetzen)

### Entscheidungen

1. **Verlinken statt kopieren, Pfad bleibt gleich.** Das Skript liegt als `tools/chrome-geteilt.mjs` im Repo;
   `install.ps1` verlinkt es nach `~/.claude/tools/chrome-geteilt.mjs`, genau wie `CLAUDE.md` (gleiche Schleife,
   Sicherung `.bak-<Zeit>`). Damit bleibt der vorhandene MCP-Eintrag auf PC und Laptop **unverändert gültig**, und jedes
   Update des Klons (Panel, täglich) wirkt ohne erneuten Installer-Lauf. Kopieren hieße: veraltet, sobald sich nur das
   Skript ändert (das Panel startet `install.ps1` nur, wenn sich `install.ps1`, `set-user-settings.cjs` oder die
   Mod-Liste ändern).
2. **Der Ordner von chrome-devtools-mcp bleibt je Rechner** unter `~/.claude/tools/chrome-devtools-mcp` (kein
   `node_modules` im Repo). Das Skript findet ihn über `os.homedir()`, nicht mehr über den eigenen Ordner — durch den
   Link wäre der eigene Ordner der Repo-Ordner.
3. **Feste Version an einer Stelle:** `$chromeMcpVersion = '1.12.0'` in `install.ps1`. Weicht die installierte Version
   ab oder fehlt das Paket: `npm install --prefix <Ordner> chrome-devtools-mcp@<Version> --save-exact --no-audit
   --no-fund`. Gleiche Version → nichts tun (der Normalfall bei jedem Panel-Lauf, kein Netz).
4. **Opt-in über den Zustand, nicht über einen Schalter beim Panel-Lauf.** Das Kit ist öffentlich; ein Chrome mit
   Debug-Port, das jedes Programm auf dem Rechner steuern kann, richtet niemand nebenbei ein. Regel in `install.ps1`:
   - Schalter `-Chrome` → einrichten (Link, Paket, MCP-Eintrag).
   - ohne Schalter, aber Einrichtung vorhanden (MCP-Eintrag `chrome-devtools` nennt `chrome-geteilt.mjs`, oder
     `~/.claude/tools/chrome-geteilt.mjs` existiert) → pflegen wie mit `-Chrome`. So halten die Panel-Läufe PC und
     Laptop aktuell.
   - sonst → überspringen, eine Zeile `skipped chrome: run install.ps1 -Chrome to set up the shared Chrome`.
5. **MCP-Eintrag erkennen, nie fremden überschreiben.** `claude mcp get chrome-devtools`:
   - fehlt → `claude mcp add --scope user -e CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS=1 chrome-devtools -- node
     "<home>\.claude\tools\chrome-geteilt.mjs"`;
   - nennt `chrome-geteilt.mjs` → `ok` (Env und Pfad bleiben, wie sie sind — der PC behält sein `CHROME_GETEILT_EXE`);
   - nennt etwas anderes (z. B. das Plugin mit `npx chrome-devtools-mcp`) → nicht anfassen, eine Zeile mit dem
     Befehl zum Umstellen. `claude` fehlt → Zeile mit dem Befehl zum Eintragen von Hand.
6. **Chrome-Pfad ohne Hardcode:** `CHROME_GETEILT_EXE`, sonst der erste vorhandene von
   `%ProgramFiles%`, `%ProgramFiles(x86)%`, `%LOCALAPPDATA%` + `Google\Chrome\Application\chrome.exe`
   (macOS: `/Applications/Google Chrome.app/…`, Linux: `google-chrome` im PATH). `install.ps1 -Chrome` bricht mit einer
   Zeile ab, wenn keins gefunden wird; die Pflege ohne Schalter überspringt dann nur.
7. **Umkehrbar:** `install.ps1 -RemoveChrome` → `claude mcp remove chrome-devtools -s user` (nur wenn der Eintrag
   `chrome-geteilt.mjs` nennt) und Link entfernen (nur wenn er ins Repo zeigt; eine Sicherung `.bak-*` daneben bleibt
   liegen). Der Paket-Ordner und **das Chrome-Profil bleiben immer unberührt**; das Profil mit den Logins fasst das Kit
   nie an, auch nicht beim Entfernen.

### Änderungen

| Datei | Änderung |
|---|---|
| `tools/chrome-geteilt.mjs` (neu) | Inhalt des Ist-Skripts (mit den drei `--disable-*`-Schaltern), dazu: Kopf ohne Rechnerpfade, Chrome-Suche (Ent. 6), `MCP_BIN` über `os.homedir()` (Ent. 2), Meldung auf stderr, wenn `MCP_BIN` fehlt („install.ps1 -Chrome“) statt eines kryptischen Node-Fehlers. Verhalten sonst gleich: Port 9333, Profil, `detached`, 60 × 250 ms warten, nur stderr. |
| `install.ps1` | `param([switch]$Chrome, [switch]$RemoveChrome)`; nach den Links und Settings ein Abschnitt „Shared Chrome“ nach Ent. 1–7. Der Link läuft über dieselbe Logik wie die übrigen (Funktion statt Kopie der Schleife), aber außerhalb von `$links`, weil er bedingt ist. `$ErrorActionPreference='Stop'` gilt; `claude`- und `npm`-Exitcodes prüfen, Meldungen im Stil `ok` / `linked` / `added` / `skipped`. |
| `INSTALL.md` | §1 Schritt 2: `-Chrome` als Frage an den Nutzer („shared Chrome for browser tests? needs Google Chrome“), Pflege ohne Schalter, `-RemoveChrome`; Schritt 3 Prüfzeilen: Link, `claude mcp list` zeigt `chrome-devtools … Connected`. Ohne Windows: drei Befehle von Hand (ln -s, npm install --prefix, claude mcp add), erst fragen. |
| `CLAUDE.md` §7 | Überschrift ohne „example from the author's machine“; Quelle `tools/chrome-geteilt.mjs` im Kit, Einrichtung `install.ps1 -Chrome`; Regeln (eigener Tab, kein Logout, fremdes Chrome nicht beenden) bleiben. |
| `README.md` | Eine Zeile in der Stück-Tabelle („`tools/chrome-geteilt.mjs` — one Chrome for all sessions' browser tests, opt-in“). |

### Prüfung

- `node --check tools/chrome-geteilt.mjs`.
- **Trockenlauf in einem Wegwerf-Zuhause** (Scratchpad, `USERPROFILE` und `CLAUDE_CONFIG_DIR` umgebogen, echtes
  `~/.claude.json` per Hash vorher/nachher unverändert): `-Chrome` legt Link, Paket 1.12.0 und Eintrag an; zweiter Lauf
  ohne Schalter meldet nur `ok`; fremder Eintrag bleibt stehen; `-RemoveChrome` räumt Link und Eintrag ab, Paket bleibt.
  (Läuft im Worktree, weil der Link sonst in den Worktree zeigen würde.)
- **Auf diesem PC, echt:** nur die Teile, die nicht vom Repo-Ort abhängen — Paketversion (1.12.0 = Soll, kein
  Download) und Eintragserkennung (`ok`). Der Link entsteht erst, wenn Marius den Klon `may-kit` nach dem Merge
  zieht: Das Panel sieht die geänderte `install.ps1` und startet sie selbst; die alte Datei wird
  `chrome-geteilt.mjs.bak-<Zeit>`. Danach `claude mcp list` → `chrome-devtools … Connected`.
- Das laufende Chrome wird nie beendet; das Skript startet nur, wenn keins antwortet.

### Risiken

- Der Panel-Lauf von `install.ps1` hat 120 s Zeitlimit; ein `npm install` (nur bei Versionswechsel) braucht
  10–40 s. Bei einem Fehler meldet das Panel „installer-fehler“, der übrige Installer ist da schon durch (Chrome-Teil
  steht am Ende).
- Ein Versionswechsel überschreibt Dateien, die laufende MCP-Prozesse geladen haben; Node hält geladene Module im
  Speicher, neue Sessions bekommen die neue Version. Versionswechsel daher nur mit Absicht (Konstante ändern).
- Symlink auf eine Datei braucht den Entwicklermodus wie `CLAUDE.md`; schlägt er fehl, legt der Installer die
  Sicherung zurück und bricht ab (vorhandenes Verhalten).

## Teil 2 — Anbindung an may-kit-sperren (nur geplant)

Rahmen: `may-kit-sperren` ist **je Arbeitsbaum** (Zustand im Repo, nur aktiv bei `.claude/sperren` = `an`), das Chrome
ist **je Rechner**. Beides braucht einen rechnerweiten Teil.

1. **Eigene Tabs schließen.** Jede Session hat ihren eigenen `chrome-geteilt.mjs`-Prozess (stdio-MCP je Session). Der
   Wrapper wird zum dünnen stdio-Proxy: Bei jedem `tools/call` `new_page` nimmt er vor und nach dem Aufruf die
   Ziel-Liste (`/json/list`) unter einer kurzen rechnerweiten Dateisperre (`~/.claude/tools/chrome-geteilt.lock`,
   damit zwei gleichzeitige `new_page` sich nicht vermischen) und merkt sich die neue Target-ID. Beim Ende des
   MCP-Prozesses (Session zu, stdin geschlossen, SIGTERM) schließt er genau diese Tabs per `/json/close/<id>`; was
   schon zu ist, wird übergangen.
   **Offene Entscheidung, Vorschlag:** schließen beim **Session-Ende**, nicht bei jedem `Stop` — `Stop` ist das Ende
   jedes Turns, ein Test über mehrere Turns verlöre sonst seinen Tab. Wer „beim Stop“ wörtlich will: ein Stop-Hook
   kann es zusätzlich, abschaltbar, aber nicht als Vorgabe.
2. **Sperre „browser“ für Tests im Vordergrund.** Ein neuer Bereich `browser` in `may-kit-sperren`, aber mit
   rechnerweitem Zustand (`~/.claude/sperren-rechner/`), unabhängig vom Repo-Schalter. Automatisch genommen von einem
   PreToolUse-Hook auf `mcp__chrome-devtools__.*` nur für Werkzeuge, die das Fenster oder den Fokus brauchen
   (`performance_start_trace`/`stop`, `lighthouse_audit`, `screencast_*`, `emulate`, `resize_page`, `handle_dialog`);
   ausdrücklich mit `node …/sperren.mjs nehmen browser "<grund>"` für eine Testreihe. Normales Klicken, Füllen und
   Snapshots im eigenen Tab bleiben ohne Sperre parallel möglich.
3. Prüfung dann: zwei Sessions öffnen gleichzeitig Tabs, eine schließt sich → nur ihre Tabs zu; Testreihe mit Sperre
   blockt einen fremden Trace mit Wartehinweis.

Vor Teil 2 zu klären: Schließen bei Session-Ende statt Stop (Vorschlag oben); ob die rechnerweite Sperre ins Mod
`may-kit-sperren` gehört oder in ein kleines eigenes Mod `may-kit-browser`.

## Review findings 9befe76

Opus/high, keine Critical/High. Behoben in der Folge von 9befe76 (Trockenlauf im Wegwerf-Zuhause, 17 Fälle):

| Befund | Ergebnis |
|---|---|
| M1 `-RemoveChrome` kann von späterem Lauf rückgängig gemacht werden (claude fehlt, Konfig unlesbar, Link auf anderen Klon) | fixed: erst Eintrag klären, bei `unknown`/„claude fehlt“ Abbruch ohne Änderung; Link jedes Ziels namens `chrome-geteilt.mjs` wird entfernt |
| M2 Lauf ohne Schalter trägt von Hand entfernten Eintrag wieder ein | fixed: Eintrag nur mit `-Chrome`; ohne Schalter nur Pflege, und nur bei Eintrag „ours“ |
| M3 Eigentümerschaft nur am Dateinamen | fixed: `chrome-eintrag.cjs <Link>` vergleicht den Pfad; gleicher Name, anderer Pfad = `stale`, bleibt unangetastet |
| L1 halb installiertes Paket gilt als fertig | fixed: Version **und** `build\…\chrome-devtools-mcp.js`; fehlt eins, Paketordner löschen, neu installieren (npm hielt die Version sonst für vorhanden) |
| L2 Chrome-Fehler lassen den Panel-Lauf scheitern | fixed: ohne `-Chrome` nur `warning`, mit `-Chrome` Abbruch |
| L5 fehlgeschlagener Chrome-Start wartet 15 s | fixed: Schleife endet beim `error` |
| L7 Doku (Paketordner bleibt, `mkdir -p`, `--`-Kommentar) | fixed |
| L3 npm offline über 120 s Panel-Zeitlimit | discarded: tritt nur bei Versionswechsel auf; ein abgebrochener Lauf wird durch L1 beim nächsten repariert |
| L4 `CLAUDE_CONFIG_DIR` ≠ `%USERPROFILE%\.claude` (mehrere claude-switch-Konten) | discarded: Eintrag liegt je Konfig-Ordner, Link/Paket immer unter dem Benutzerordner; gewollt, `-RemoveChrome` wirkt je Konfig-Ordner |
| L6 veralteter Link (entfernter Worktree) wird erst bei geänderter `install.ps1` repariert | discarded: Panel-Auslöser ist der Blob; von Hand repariert ihn jeder Lauf |

## Stand

- 2026-12-15: Plan (Arbeiter „3“).
- 2026-12-15: Teil 1 umgesetzt. Abweichungen: Die Eintragserkennung liest `.claude.json` (`tools/chrome-eintrag.cjs`,
  gibt nur `missing`/`ours`/`other` aus) statt `claude mcp get`, weil dessen Health-Check den Server und damit ein
  Chrome startet. Chrome wird nur vor einem neuen Eintrag gesucht (ein vorhandener kann seinen eigenen Pfad in `env`
  tragen). `-RemoveChrome` sichert auch eine alte Kopie am Zielort weg, sonst käme die Einrichtung beim nächsten Lauf
  wieder. Trockenlauf im Wegwerf-Zuhause (9 Fälle) wie erwartet, `claude mcp list` dort „Connected“, echte
  `mcpServers` unverändert.
