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

## Teil 2 — Tabs schließen und Messsperre (ausgeplant, umsetzen)

Branch `chrome-teil2` im Worktree `may-kit-chrome` (von `origin/main` nach dem Merge von PR #5). Push, PR, nicht mergen.

### Entscheidungen

1. **Schließen beim Session-Ende, nicht bei `Stop`** (Controller 15.12.): `Stop` feuert nach jeder Antwort und würde
   laufende Browsertests abschießen. „Session-Ende“ heißt: Der MCP-Prozess der Session endet (Chat oder Fenster zu,
   `/mcp`-Neustart). `/clear` und `/compact` lassen den Prozess leben, die Tabs bleiben.
2. **Die Messsperre liegt im Proxy, nicht in `may-kit-sperren` und nicht in einem eigenen Mod** (Arbeiter „3“, auf
   Opus entschieden). Grund: `may-kit-sperren` arbeitet je Arbeitsbaum und nur bei `.claude/sperren` = `an`, das
   Chrome ist rechnerweit. Ein eigener Mod bräuchte Hooks auf jedem Browser-Aufruf. Der Proxy sieht jeden
   `tools/call` seiner Session ohnehin, und seine Lebensdauer ist die der Session. Abgabe bei Absturz erkennt er
   über die PID.
3. **Keine ausdrückliche Sperre für eine Testreihe in v1.** Ein CLI-Aufruf kennt den Proxy seiner Session nicht. Die
   automatischen Paare (Trace, Screencast) decken die Messungen ab. Später möglich: ein eigenes Werkzeug, das der
   Proxy in `tools/list` einhängt.
4. **Gesperrte Werkzeuge:** `performance_start_trace` bis zur Antwort von `performance_stop_trace` (mit
   `autoStop` — Standard `true` in 1.12.0, fehlt der Parameter, gilt er — nur der Aufruf selbst; nur bei
   `autoStop: false` hält die Sperre bis zum Stopp), `screencast_start` bis `screencast_stop`, `lighthouse_audit` und
   `resize_page` je für den Aufruf. Frei bleiben `emulate` und `handle_dialog` (wirken je Tab) sowie alle übrigen.
5. **Notausgang:** `CHROME_GETEILT_PROXY=aus` startet chrome-devtools-mcp wie in Teil 1 (`stdio: "inherit"`), ohne
   Proxy.

### Dateien

| Datei | Änderung |
|---|---|
| `tools/chrome-geteilt-kern.mjs` (neu) | reine Teile und Proxy-Logik, **ohne Nebenwirkung beim Import** (testbar) |
| `tools/chrome-geteilt.mjs` | Chrome-Start bleibt; danach `aufraeumen()`, dann Proxy statt `stdio: "inherit"` |
| `tools/tests/chrome-geteilt.test.mjs` (neu), `tools/tests/fake-mcp.mjs` (neu) | `node --test tools/tests` |
| `CLAUDE.md` §7, `INSTALL.md` | Tabs schließen sich beim Session-Ende; Antwort „Browser belegt“ |

Der Link `~/.claude/tools/chrome-geteilt.mjs` ist ein Symlink (mklink). Node löst ihn für das Hauptskript auf, deshalb
findet `import "./chrome-geteilt-kern.mjs"` die Datei neben dem Ziel im Repo. install.ps1 bleibt unverändert.

### Zustand (rechnerweit)

Ordner `CHROME_GETEILT_ZUSTAND`, Standard `~/.claude/tools`:

- `chrome-geteilt.lock`: kurze Sperre um `new_page`. Inhalt `<pid> <ms>`, angelegt mit `openSync(…, "wx")`.
- `chrome-geteilt-fokus.lock`: Messsperre. JSON `{pid, seit, werkzeug}`.
- `chrome-geteilt-tabs/<pid>.json`: `{pid, port, ziele: [targetId…]}`, atomar geschrieben (tmp + rename).

### Kern (`chrome-geteilt-kern.mjs`), Schnittstellen

- `zeilenTeiler(beiZeile)`: liefert `(chunk) => void`, teilt an `\n` (StringDecoder, Multibyte über Chunk-Grenzen),
  ruft `beiZeile(zeile)` ohne `\n`.
- `holeSeiten(port)`: `GET /json/list`, 2 s; nur `type === "page"`; Fehler → `null`.
- `neueTabs(vorher, nachher, url)`: Seiten in `nachher`, deren `id` nicht in `vorher` steht. Genau eine → `[id]`.
  Mehrere → nur die mit gleicher `url` oder gleichem Origin und Pfad wie `url`. Bleibt es nicht genau eine → `[]`
  (nicht zuordenbar, also nie schließen).
- `schliesseTabs(port, ids)`: Nimmt nur ids, die noch in `/json/list` stehen. Wären danach keine Seiten mehr übrig,
  erst `PUT /json/new?about:blank`, sonst beendet sich Chrome mit dem letzten Fenster (am 15.12. hatte es nur eine
  Seite). Dann `GET /json/close/<id>` je id. Fehler und 404 übergehen; jede Anfrage 2 s.
- `istLebendig(pid)`: `process.kill(pid, 0)`; `EPERM` → lebt, sonst tot.
- `nimmSperre(datei, {warteMs: 60000, altMs: 120000})`: `wx` in einer Schleife (100 ms). Bei `EEXIST` gilt: Halter
  tot oder älter als `altMs` → löschen, neu versuchen. Nach `warteMs` → `null` (ohne Sperre weiter). Ergebnis ist eine
  Freigabe-Funktion; sie löscht nur, wenn der Inhalt noch der eigene ist.
- `registriere(ordner, port, ids)`, `aufraeumen(ordner, port)`: Für Dateien fremder, toter PIDs ruft
  `aufraeumen` `schliesseTabs(datei.port, datei.ziele)` und löscht die Datei. Lebende und eigene bleiben.
- `fokusPruefen(datei, werkzeug)` → `"frei" | "eigen" | {fremd: {werkzeug, seit}}`. Eine Sperre mit toter PID oder
  älter als 30 min gilt als frei. Dazu `fokusNehmen` und `fokusAbgeben`; abgeben löscht nur die eigene Sperre.
- `starteProxy({kind, ein, aus, port, ordner})`: die Logik unten. Gibt `beenden(grund)` zurück. Die Streams kommen
  als Parameter, damit Tests ohne echte Prozesse laufen.

### Proxy-Ablauf

1. **Client → Server** (stdin): `zeilenTeiler`; jede Zeile hängt an eine Promise-Kette, damit die Reihenfolge
   bleibt. Zeile parsen, bei Fehler unverändert weiterreichen (auch Arrays und Nicht-JSON).
   - `tools/call` `new_page`: `nimmSperre`, `vorher = holeSeiten`, `wartend.set(key(id), {art: "neu", url, vorher,
     freigeben, seit})`, dann weiterreichen.
   - Werkzeug aus Entscheidung 4: `fokusPruefen`. Gehört die Sperre einer anderen Session, reicht der Proxy die
     Zeile **nicht** weiter. Er antwortet selbst mit `{"jsonrpc":"2.0","id":…,"result":{"content":[{"type":"text",
     "text":"Browser belegt: Eine andere Session misst gerade (<werkzeug> seit <hh:mm>). Später erneut versuchen,
     oder ohne Messung weiterarbeiten."}],"isError":true}}`. Ist sie frei oder eigen: `fokusNehmen`, für den
     Abschluss eines Paars bzw. Einzelaufruf `wartend.set(key(id), {art: "fokus-ende"})`, dann weiterreichen.
   - Alles andere unverändert weiterreichen (`kind.stdin.write(zeile + "\n")`).
2. **Server → Client** (Kind-stdout): `zeilenTeiler`. **Nur ganze Zeilen** nach stdout schreiben, auch die eigenen
   Antworten aus 1. Gibt `write` `false` zurück, wird das Kind-stdout pausiert, bis `drain` kommt. JSON parsen nur,
   wenn `wartend` nicht leer ist. Bei einer Antwort mit wartendem `id` erst die Zeile schreiben, dann:
   - `neu`: `nachher = holeSeiten`, `eigene.push(...neueTabs(...))`, `registriere`, `freigeben()`.
   - `fokus-ende`: Bei `performance_start_trace` mit `autoStop: false` und bei `screencast_start` hält die Sperre bis
     zur Antwort auf das Gegenstück. Sonst `fokusAbgeben`.
3. **Wartende ohne Antwort** (abgebrochen, `notifications/cancelled`): Ein Takt alle 10 s gibt `neu`-Einträge nach
   120 s frei, ohne Zuordnung.
4. **Ende**, einmalig über `beenden(grund)`: Messsperre abgeben, `kind.stdin.end()`, bis 3 s auf das Kind warten,
   dann `kind.kill()`, `schliesseTabs(port, eigene)` (alles zusammen höchstens 5 s), Registerdatei löschen, Exit.
   Auslöser:
   - stdin `end`/`close` (Claude Code schließt die Leitung)
   - `exit` des Kinds (dann dessen Code)
   - `SIGINT`, `SIGTERM`, `SIGHUP`, `SIGBREAK`
   - Wachhund alle 5 s (`unref`): `!istLebendig(process.ppid)`
   Ein hartes Beenden unter Windows (TerminateProcess) lässt nichts mehr laufen. Dann räumt `aufraeumen()` beim
   nächsten Start eines beliebigen Proxys auf, über die Registerdatei.
5. Fehler in der eigenen Logik dürfen den MCP-Strom nie brechen: try/catch je Zeile, im Zweifel unverändert
   weiterreichen. Nur stderr für eigene Meldungen.

### Invarianten

- stdout trägt nur ganze JSON-RPC-Zeilen.
- Geschlossen wird nur, was der Diff unter Sperre dieser Session zuordnet. Mehrdeutig heißt: nichts schließen.
- Nie die letzte Seite schließen, nie Chrome beenden.
- Jede Sperre hat eine Alterung und eine PID-Prüfung, kein Halter blockiert für immer.

### Prüfung

- **Unit** (`node --test tools/tests`): `zeilenTeiler` (Grenze mitten in einer Zeile und in einem UTF-8-Zeichen,
  5-MB-Zeile); `neueTabs` (eine, keine, zwei mit URL-Treffer, zwei mehrdeutig); `nimmSperre` (zwei gleichzeitig,
  Halter tot, Halter zu alt, Zeitlimit → `null`); `schliesseTabs` gegen einen Fake-Chrome (`node:http`:
  `/json/version`, `/json/list`, `PUT /json/new`, `/json/close/<id>`), darunter die Schutzregel für die letzte Seite
  und 404 bei schon geschlossenem Tab; `aufraeumen` (tote PID → schließt, lebende bleibt); `fokusPruefen` (frei,
  eigen, fremd, tot, zu alt).
- **Ende-zu-Ende**: echter Proxy-Prozess mit `CHROME_GETEILT_MCP_BIN=tools/tests/fake-mcp.mjs` (neue Env, nur für
  Tests) und Fake-Chrome-Port. Das Fake-MCP antwortet auf `new_page` mit `PUT /json/new?<url>` am Fake-Chrome und
  auf jeden anderen Aufruf mit einem leeren Ergebnis. Fälle:
  - Zwei Proxys öffnen gleichzeitig je einen Tab; stdin des einen endet → nur dessen Tab ist zu.
  - Proxy A `performance_start_trace` → B `lighthouse_audit` bekommt „Browser belegt“ (`isError`), A
    `performance_stop_trace` → B kommt durch.
  - Eine Antwortzeile von 5 MB kommt unverändert an.
  - A wird hart beendet (`kill`) → beim Start von B schließt `aufraeumen` A's Tab.
  - Mit `CHROME_GETEILT_PROXY=aus` läuft der alte Weg.
- **Von Hand auf diesem PC, nie am Chrome 9333:** eigenes Chrome mit `CHROME_GETEILT_PORT=9444` und Profil im
  Temp-Ordner. Eine Session mit `claude -p --mcp-config <temp.json> --strict-mcp-config` öffnet per `new_page`
  einen Tab und endet; der Tab ist danach zu. Mit `CHROME_GETEILT_LOG=<datei>` (neu, nur Diagnose) zeigt das Log,
  welcher Auslöser aus Schritt 4 gefeuert hat. Das Ergebnis kommt unter „Stand“.
- `node --check` auf beide Dateien, `claude mcp list` bleibt „Connected“ (nach dem Merge).

### Risiken

- **Ein Proxy-Fehler legt jeden Browser-Test lahm.** Dagegen stehen die Ende-zu-Ende-Tests, „im Zweifel
  weiterreichen“ und der Notausgang `CHROME_GETEILT_PROXY=aus`.
- **Fremden Tab geschlossen:** nur bei falscher Zuordnung. Dagegen stehen die Sperre um `new_page` und die Regel
  „mehrdeutig heißt nichts schließen“. Ein Popup einer anderen Session genau im Zeitfenster mit gleicher URL bleibt
  als Restgrenze.
- **Tabs aus Popups** (Klick mit `target=_blank`) zählt die Session nicht als eigene, sie bleiben offen.
  Restgrenze, im Dokument genannt.
- **Laufende Sessions** behalten nach dem Pull den alten Wrapper, bis ihr MCP-Prozess neu startet.

### Vorherige Fassung (Gliederung vom ersten Plan)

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
- 2026-12-15: Teil 2 ausgeplant (Arbeiter „3“, Opus): Schließen beim Session-Ende (Controller), Messsperre im Proxy
  statt in `may-kit-sperren` (Entscheidung 2). Branch `chrome-teil2`. Nächster Schritt: Umsetzung auf Sonnet high,
  danach Opus-Review.
- 2026-12-16: Teil 2 umgesetzt (Arbeiter „3“, Sonnet high), Branch `chrome-teil2`. `node --test tools/tests`: 37 von 37
  grün, dreimal hintereinander. Handtest mit eigenem Chrome auf Port 9444, Temp-Profil und Temp-Zustandsordner (Chrome
  9333 nicht berührt): `claude -p` öffnet per `new_page` einen Tab und endet; das Log zeigt `tab: …`, dann
  `ende: stdin-ende`, `geschlossen: …`; danach steht nur noch `about:blank` im Chrome, der Registerordner ist leer.
  Abweichungen vom Plan: (1) `fokusNehmen` prüft und nimmt in einem Schritt (tmp + `link`, nie halb sichtbar), damit
  zwei Sitzungen sie nicht beide bekommen; `fokusPruefen` bleibt für die reine Abfrage. (2) `aufraeumen()` läuft im
  Hintergrund nach dem Start des Proxys, damit ein langsames Chrome den MCP-Start nicht aufhält. (3) Die Sperre hält
  bei `performance_stop_trace` und `screencast_stop` nur, wenn diese Sitzung sie hält; Fehlantworten von `*_start`
  geben die Sperre sofort zurück. (4) Fällt das Laden des Kerns aus, startet der Wrapper ohne Proxy (wie
  `CHROME_GETEILT_PROXY=aus`). (5) Eine Registerdatei, deren Chrome nicht antwortet, bleibt eine Woche liegen statt
  sofort gelöscht zu werden. Nicht geprüft: `claude mcp list` nach dem Merge, ein Lauf auf dem Laptop. Nächster Schritt:
  Opus-Review (Nebenläufigkeit, Proxy), dann Merge durch den Controller.

### Review findings 3e8fca1 (Opus/high, 2026-12-16)

Behoben in der Folge (Sonnet high, 41 Tests grün, dreimal): **M1** parallele Messaufrufe einer Sitzung gaben die
Sperre mit der ersten Antwort frei (`fokusLoesen` prüft jetzt auch offene `fokus`-Einträge); **M2** bei Fehlantwort oder
ohne Sperre ordnet `neueTabs(..., {streng: true})` nur noch bei URL-Treffer zu (ein fremdes Popup wurde sonst als eigener
Tab registriert); **L1** `schliesseTabs` läuft unter `chrome-geteilt.lock` (zwei gleichzeitig endende Sitzungen
konnten die letzte Seite schließen); **L2** veraltete Sperren werden per `rename` übernommen (`entferneVeraltet`);
**L3** `beenden` gibt die Sperre eines laufenden `new_page` frei; **L5** nach `exit` des Kindes bis zu 500 ms auf das
Ende von stdout warten, vor dem Exit `aus` leeren. Test „fehlt das Kern-Modul“ prüft jetzt den echten Fallback.
**L4** (PID-Wiederverwendung unter Windows) bleibt Restgrenze: nur ein Leck (Tabs einer toten Session bleiben offen,
Messsperre bis zu 30 min belegt, Wachhund feuert nie), kein Fehlschließen; Abhilfe wäre die Startzeit des Prozesses in
den Dateien.

**H1 offen, Eskalation an Opus (nicht behoben):** `notifications/cancelled` wird nicht ausgewertet. chrome-devtools-mcp
beantwortet abgebrochene Anfragen nicht (SDK bricht bei `signal.aborted` ab, `third_party/index.js:28851`, `:28867`),
der `wartend`-Eintrag löst sich erst durch den Takt. (a) Esc auf ein langsames `new_page`: `chrome-geteilt.lock` bleibt
120–130 s belegt, das nächste `new_page` wartet 60 s in `nimmSperre`, und weil `behandleAnfrage` in der Promise-Kette
awaited wird, steht in der Zeit jede weitere Zeile der Session (im Versuch erreichte `take_snapshot` das Kind nach
60 208 ms). (b) Abgebrochenes `lighthouse_audit`, `resize_page`, `performance_start_trace`: Messsperre 15 min, alle
anderen Sitzungen bekommen „Browser belegt“. Vorschlag des Reviews: `notifications/cancelled` mit `requestId` in
`wartend` sofort wie eine Fehlantwort abschließen (bei `neu` nachher holen, streng zuordnen, freigeben; bei `fokus`
lösen); dazu die Sperre nicht in der Kette awaiten, sodass andere Zeilen nicht hinter `nimmSperre` stehen. Entscheidung
und Umsetzung auf Opus (Nebenläufigkeit im Proxy), Tests: Abbruch eines `new_page`, Abbruch einer Messung, Zeile
hinter wartender Sperre kommt durch.
