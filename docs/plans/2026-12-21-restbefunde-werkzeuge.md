> Teilplan „Werkzeuge, Installer, Doku“ zu `docs/plans/2026-12-21-restbefunde.md`. Wo dieser Teilplan und der Hauptplan sich widersprechen, gilt der Hauptplan (Spuren, Dateibesitz, Commit-Zuschnitt, Version, Doku, `CLAUDE.md`). Die Rückfragen am Ende sind im Hauptplan entschieden.

# Plan: Werkzeuge, Installer, Update-Ablauf, Doku (Review 2026-12-21, Teil W und A2, A3, A7, A15, R8)

Geprüft am Worktree `may-kit-ohne-klick`, Branch `dev`, Stand `c4999bb`. `install.ps1`, `set-user-settings.cjs`, `tools/*` und die Doku sind seit `db077cd` unverändert. In `register.tsx` liegt der Update-Teil jetzt 3 Zeilen tiefer: `GIT_ENV` 1601, `laeufer` 1606, `beanspruchen` 1628, `aktualisieren` 1642, `installerPruefen` 1690, `pflegen` 1718, Pause-Takt 1487–1499, `gehalten` 1837. Paketcode geprüft: `~/.claude/tools/chrome-devtools-mcp/node_modules/chrome-devtools-mcp` 1.12.0 (unten kurz „Paket“). Preise aus dem Skill claude-api (Tabellenstand 2026-11-03).

## 1. Übersicht

| Nr | Stand | Änderung in einem Satz |
|---|---|---|
| W1 | bestätigt | Paket in einen frischen Ordner installieren und erst nach Erfolg tauschen; ein Chrome-Fehler im unbeaufsichtigten Lauf endet mit Exit 3 und Meldung auf stderr. |
| W2 | anders | Der Proxy merkt sich die `pageId` der eigenen Tabs und weist Aufrufe mit fremder `pageId` ab. |
| W3 | bestätigt | Der Weg ohne Windows übergibt alle Mods (`mods/*/`); die Prüfliste nennt beide. |
| W4 | bestätigt | Ruleset für `main` per `gh api`; die README benennt die Vertrauensgrenze; die Zeile in CLAUDE.md §8 wird angepasst. |
| W5 | bestätigt | INSTALL.md, README und Kopfkommentar sagen, dass jedes Modell jeder Sitzung die Logins erreicht, und raten zu Testkonten. |
| W6 | in Probe nicht nachstellbar | Trotzdem laufen alle nativen Aufrufe über `Invoke-KitNative` (stderr gefangen); `mklink` steht in try/catch, damit die Sicherung immer zurückkommt. |
| W7 | bestätigt | Die Auswertung liest auch `<sitzung>/subagents/*.jsonl` (eigener Schlüssel „subagent“); Preise für Haiku 5.5 und Opus 4.8 kommen dazu. |
| W8 | bestätigt | BOM und leere Datei werden verkraftet; ungültiges JSON bricht mit klarer Meldung ab, ohne etwas zu ändern. |
| W9 | bestätigt | Ein Mod gleichen Namens aus einem anderen `mods`-Ordner wird ersetzt statt verdoppelt; install.ps1 warnt außerhalb von `main`. |
| W10 | bestätigt | Nur Ordner mit `.claude-plugin/plugin.json` gelten als Mod; Einträge des Repos, die keine Mods mehr sind, fallen heraus. |
| W11 | bestätigt | `resize_page` wird im Proxy abgewiesen, mit Verweis auf `emulate` mit `viewport`. |
| W12 | bestätigt | Auf die Sperre um `new_page` wird höchstens 10 s gewartet; `notifications/cancelled` gibt Sperren früher frei. |
| W13 | bestätigt | Die Buchdatei heißt `<pid>-<kennung>.json` und trägt ein Lebenszeichen; ein lebender PID mit altem Lebenszeichen gilt als tot. |
| W14 | bestätigt | Die Buchdatei wird nur gelöscht, wenn alle eigenen Tabs nachweislich zu sind; sonst bleibt sie mit dem Rest. |
| W15 | bestätigt | Vor dem ersten Datei-Link wird ein Probe-Link versucht; ohne Recht bricht der Installer ab, bevor er etwas ändert; INSTALL.md nennt die Voraussetzung. |
| W16 | bestätigt | Atomar schreiben (Temp-Datei, dann rename); die neuesten 5 eigenen Sicherungen behalten. |
| W17 | bestätigt | `auto-analyse transkripte` liest zeilenweise und behält nur schlanke Datensätze. |
| W18 | bestätigt | README und INSTALL.md nennen genau, was mit `settings.json` geschieht. |
| W19 | bestätigt | Verzeichnisbaum ergänzt, deutscher Satzrest übersetzt, Knopflisten in INSTALL.md vervollständigt. |
| W20 | bestätigt | `CLAUDE_CONFIG_DIR` gilt überall: install.ps1, chrome-geteilt.mjs, beide Analyse-Werkzeuge. |
| A2 | bestätigt (Codepfad), Auslöser vermutet | Kein Pull, solange die Pause gilt oder ein anderer Chat beschäftigt gemeldet ist; dann neuer Versuch nach 30 min. |
| A3 | bestätigt | Der Installer läuft unbeaufsichtigt nur auf `main` und nur, wenn die Dateien, die er ausführt, unverändert sind. |
| A7 | verworfen | Nur ein Kommentar an `GIT_ENV`, dass die Engine `env` über die Host-Umgebung legt. |
| A15 | bestätigt | `beanspruchen` setzt mit Store-Version (`ifVersion`); der alte Weg bleibt Rückfall. |
| R8 | bestätigt | Testaufruf je Datei in INSTALL.md, im Testkopf und in der README. |
| model-line | bestätigt | `hooks/model-line.mjs` löschen; die Bereinigung in `set-user-settings.cjs:80` bleibt. |
| §7 (Zusatz) | geprüft | Der Proxy setzt bzw. ergänzt `result.instructions` in der `initialize`-Antwort; §7 fällt aus CLAUDE.md. |

## 2. Je Befund

### W1 Paket-Update

**Stand.** `install.ps1:156` löscht `node_modules\chrome-devtools-mcp` vor `npm` (:158). Der catch-Block :178–182 macht im unbeaufsichtigten Lauf eine Warnung daraus, Exit 0. Das Panel speichert dann `{stand, ok:true}` (`register.tsx:1710`) und versucht es nie wieder.

**Änderung in `install.ps1`, Block `if ($ready)`:**
- Zeilen 155–156 entfallen (ein frischer Ordner braucht das Löschen nicht mehr).
- Neu, vor der Versionsprüfung: Reste früherer Läufe aufräumen. Ordner in `$toolsDir`, deren Name auf `^chrome-devtools-mcp\.(neu|alt)-\d{4}-\d{2}-\d{2}-\d{6}$` passt, je einzeln mit `try { Remove-Item … -Recurse -Force -ErrorAction Stop } catch { }` entfernen.
- Statt :158–160:

```powershell
$mcpNeu = "$mcpDir.neu-$stamp"; $mcpAlt = "$mcpDir.alt-$stamp"
$out = @(Invoke-KitNative { npm.cmd install --prefix $mcpNeu "chrome-devtools-mcp@$chromeMcpVersion" --save-exact --no-audit --no-fund })
if ($LASTEXITCODE -ne 0 -or -not (Test-Path (Join-Path $mcpNeu 'node_modules\chrome-devtools-mcp\build\src\bin\chrome-devtools-mcp.js'))) {
    Remove-Item $mcpNeu -Recurse -Force -ErrorAction SilentlyContinue
    throw "npm could not install chrome-devtools-mcp@$chromeMcpVersion ($(($out | Select-Object -Last 1))) - the installed version stays."
}
if (Test-Path $mcpDir) { Move-Item -LiteralPath $mcpDir -Destination $mcpAlt }
try { Move-Item -LiteralPath $mcpNeu -Destination $mcpDir }
catch { if (Test-Path $mcpAlt) { Move-Item -LiteralPath $mcpAlt -Destination $mcpDir }; throw }
if (Test-Path $mcpAlt) { try { Remove-Item $mcpAlt -Recurse -Force -ErrorAction Stop } catch { Write-Host "note      $mcpAlt stays until the next run" } }
Write-Host "installed chrome-devtools-mcp $chromeMcpVersion"
```

- Vor dem Chrome-Block `$chromeFehler = $null`. Im catch statt :181: `if ($Chrome) { throw }`, dann `$chromeFehler = "$($_.Exception.Message) - run install.ps1 -Chrome to see it and repair"` und `Write-Host "warning   chrome: $chromeFehler"`.
- Am Dateiende, nach „Done“: `if ($chromeFehler) { [Console]::Error.WriteLine("chrome not updated: $chromeFehler"); exit 3 }`.

Das Panel sieht dann Exit ≠ 0. `meldung(stderr)` zeigt genau diese Zeile, weil `npm` dank `Invoke-KitNative` nichts mehr auf stderr schreibt. Es speichert `ok:false` und versucht es nach einem Tag erneut. In `register.tsx` ist dafür keine Änderung nötig.

**Grenzfälle.**
- Laufende Sitzungen halten keine Handles auf die `.js`-Dateien.
- Scheitert das erste `Move-Item` (Virenscanner), bleibt der alte Ordner unberührt; `.neu-*` räumt der nächste Lauf weg.
- Ein Erstinstall hat kein `$mcpDir`, dann wird nur verschoben.

**Prüfung.** `tools/tests/install.test.mjs`, Fall „Chrome-Fehler“ (siehe W6): Exit 3, stderr enthält `chrome not updated`, die Markerdatei im alten Paket ist noch da, kein `.neu-*` bleibt liegen. Danach `claude plugin test mods/may-kit-panel`; der vorhandene Test „a failed installer run…“ deckt den Exit ≠ 0 ab.

### W2 Fremde Tabs

**Stand.** Anders als im Bericht. In 1.12.0 ist `pageIdRouting` standardmäßig an (Paket `build/src/config/mcp-options.js:26-31`). Seitenbezogene Werkzeuge verlangen `pageId` (`tools/ToolDefinition.js:17`, `:46-48`; das Schema der laufenden Sitzung zeigt `required: ["pageId"]`). `ToolHandler.js:340-346` nimmt `getPageById(pageId)`. Einen stillen „ersten Tab“ gibt es damit nicht mehr. Das Risiko ist eine fremde `pageId` (etwa aus `list_pages`), auch bei `select_page` und `close_page`. Der Proxy (`chrome-geteilt-kern.mjs:501-550`) prüft das nicht.

**Änderung in `chrome-geteilt-kern.mjs`:**
- Neuer Zustand in `starteProxy`: `const eigeneSeitenIds = new Set()` (`pageId`s des MCP-Prozesses dieser Sitzung; jede Sitzung hat einen eigenen Zähler, Paket `McpContext.js:110`).
- Neue reine Export-Funktion `seitenIdsAus(antwort)` → `{ ausgewaehlt: number|null, geoeffnet: number[], neuVerbunden: boolean }`:
  - Text = alle `result.content[]` vom Typ `text`, mit `\n` verbunden.
  - `ausgewaehlt` ist die erste Zeile unter `## Pages`, die auf `/^(\d+): .* \[selected\](?: isolatedContext=\S+)?$/` passt.
  - `geoeffnet` sind die Zeilen `/^(\d+): /` direkt unter der ersten Zeile `## Opened pages`, bis zur nächsten Zeile mit `## `.
  - `neuVerbunden`, wenn der Text mit `Note: the browser was restarted or reconnected` beginnt (Paket `McpResponse.js:571-574`, steht als erste Zeile).
- `const AKTION_WERKZEUGE = new Set(["click","click_at","hover","fill","type_text","drag","fill_form","upload_file","press_key","evaluate_script","navigate_page","handle_dialog"])`.
- `behandleAnfrage`, Zweig `tools/call`, in dieser Reihenfolge:
  1. W11 (`resize_page`).
  2. Hat `args` die Eigenschaft `pageId` und ist der Name nicht `new_page`: Ist `Number(args.pageId)` nicht in `eigeneSeitenIds`, lokal antworten wie bei „Browser belegt“ (`isError: true`, Text `fremderTabText(pageId)`) und `return`. Text: „Tab ${pageId} gehört nicht dieser Sitzung (der Proxy kennt nur Tabs, die sie mit new_page geöffnet hat oder die eine Aktion in ihrem Tab öffnete). Mit new_page einen eigenen Tab öffnen und dessen pageId nutzen; fremde Tabs gehören anderen Sitzungen oder dem Menschen.“
  3. `new_page` wie bisher (W12: `warteMs`).
  4. FOKUS und STOPP wie bisher.
  5. `close_page`: `wartend.set(key, {art:"zu", seite:Number(args.pageId), seit})`.
  6. Name in `AKTION_WERKZEUGE`: `wartend.set(key, {art:"aktion", seit})`.
- `nachAntwort`:
  - `neu`, nicht misslungen: `const s = seitenIdsAus(antwort); if (s.ausgewaehlt !== null) eigeneSeitenIds.add(s.ausgewaehlt)` (`new_page` wählt den neuen Tab immer; Paket `McpContext.js:477-494`, `pages.js:160`).
  - `aktion`: `s.geoeffnet` hinzufügen.
  - `zu`, nicht misslungen: `delete(seite)`.
- `vomKind` (siehe §7) prüft nach dem Schreiben jeder geparsten Antwort `seitenIdsAus(antwort).neuVerbunden`. Ist es wahr: `eigeneSeitenIds.clear()` und `protokoll("seiten-ids verworfen")`. Geparst wird, wenn `wartend.size > 0 || zeile.includes("Page ids have changed")`.

**Grenzfälle.**
- Ein Seitentitel kann kein ` [selected]` am Zeilenende erzeugen: Bei Titel folgt `(url)`, eine URL enthält kein Leerzeichen.
- Ein `## Opened pages` im Ergebnis von `evaluate_script` steht JSON-kodiert in einer Zeile und erzeugt keinen Zeilenanfang. Der Schutz fängt Irrtümer ab, er ist keine Sicherheitsgrenze.
- Schließt der Mensch den eigenen Tab, antwortet das MCP mit „not found“.
- Nach einem Reconnect muss das Modell `new_page` neu aufrufen.
- Mit `CHROME_GETEILT_PROXY=aus` gibt es keinen Schutz.

**Tests** (`tools/tests/chrome-geteilt.test.mjs`, `fake-mcp.mjs`):
- Fake:
  - Zähler `seitenId` beginnt bei 1. `new_page` antwortet mit `content: [{text:"opened"}, {text:"## Pages\n1: about:blank\n<id>: <url> [selected]"}]`; `args.dauerMs` ersetzt die 150 ms.
  - `click` mit `{popup:true}` öffnet `https://popup2.test/` und antwortet mit `Successfully clicked\n## Opened pages\n<id>: https://popup2.test/`.
  - `take_snapshot` mit `{neuVerbunden:true}` antwortet mit der Reconnect-Notiz.
- Unit `seitenIdsAus`: ausgewählt, isolatedContext, Opened pages, Reconnect, kein Text.
- E2E:
  - `take_snapshot {pageId:1}` wird abgewiesen; nach `new_page` geht die eigene ID durch.
  - Popup-ID aus `click` gilt als eigen.
  - Nach `close_page` wird dieselbe ID abgewiesen.
  - Nach der Reconnect-Antwort wird die eigene ID abgewiesen.
- Lauf: `node --test tools/tests/chrome-geteilt.test.mjs`.

### W3 Weg ohne Windows

**Stand.** `README.md:154` und `INSTALL.md:16` übergeben nur `mods/may-kit-panel`; `INSTALL.md:20` prüft nur diesen Mod.

**Änderung.**
- README:154 → `node ~/may-kit/set-user-settings.cjs ~/.claude/settings.json "$(date +%Y%m%d%H%M%S)" Marius ~/may-kit/mods/*/`.
- INSTALL.md:16 → `<repo>/mods/*/` mit dem Zusatz „(every mod folder)“.
- INSTALL.md:20 → „names `…/mods/may-kit-panel` and `…/mods/may-kit-sperren`“.

**Grenzfall.** Liegengebliebene Ordner filtert ab jetzt set-user-settings.cjs selbst (W10).

**Prüfung.** Lesen; der Test von set-user-settings.cjs deckt den Filter ab.

### W4 Branch-Schutz und Vertrauensgrenze

**Stand.**
- `gh api repos/mariusmaydev/may-kit/rulesets` liefert `[]`; `branches/main/protection` liefert 404 „Branch not protected“.
- Das Repo ist öffentlich, Standard-Branch `main`, `permissions.admin` true.
- `register.tsx:1667` zieht und `:1705` führt aus, ohne Rückfrage.

**Ruleset** (nur ausführen, Git Bash):

```bash
gh api --method POST -H "Accept: application/vnd.github+json" -H "X-GitHub-Api-Version: 2022-11-28" \
  repos/mariusmaydev/may-kit/rulesets --input - <<'JSON'
{
  "name": "main nur per PR",
  "target": "branch",
  "enforcement": "active",
  "bypass_actors": [],
  "conditions": { "ref_name": { "include": ["refs/heads/main"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "pull_request", "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": false,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": false } }
  ]
}
JSON
```

In PowerShell 5.1 denselben JSON-Text als `@' … '@` (`'@` in Spalte 0) an `gh api --method POST repos/mariusmaydev/may-kit/rulesets --input -` pipen. Der Text ist reines ASCII, daher ist `$OutputEncoding` egal.

**Felder.** `name`, `target`, `enforcement` sind Pflicht. `pull_request` verlangt die fünf genannten Parameter. Mit leerem `bypass_actors` gilt die Regel auch für den Admin. Kein `update`-Rule: die würde auch PR-Merges sperren.

**Prüfung.**
- `gh api repos/mariusmaydev/may-kit/rules/branches/main --jq '.[].type'` liefert `deletion`, `non_fast_forward`, `pull_request`.
- Rückweg: `gh api --method DELETE repos/mariusmaydev/may-kit/rulesets/<id>`.

**Ziehen.** Rulesets wirken nur auf Pushes zu GitHub. `git fetch` und `merge --ff-only @{u}` im Panel bleiben unberührt. `non_fast_forward` garantiert sogar, dass `main` nie umgeschrieben wird, und genau das braucht das ff-only-Update.

**README**, neuer Absatz „Trust boundary.“ unter „Updates“ (Englisch):
> Whatever reaches `main` runs on every machine with the kit within a day, without a question: the panel fast-forwards the clone and runs `install.ps1` (with `-ExecutionPolicy Bypass`), and every new session loads the rules, the style and the mods, which run code in it. Write access to `main` is code execution on all those machines. `main` is protected by a GitHub ruleset: changes only by pull request, no force push, no deletion; no second person's approval is required, so anyone with write access can still merge. The panel pulls only a fast-forward of `main` and runs the installer only from a clean `main`. In a fork, protect `main` the same way; to stop updates on a machine, keep its clone on another branch.

**CLAUDE.md:263** → „`main` is protected by a GitHub ruleset (pull request only, no force push, no deletion); never bypass or change it.“

**Grenzfall.** ⏏ aus einem Chat im `main`-Klon pusht nach `main` und wird abgewiesen. Das ist gewollt (§8).

### W5 Chrome-Logins

**Stand.** `chrome-geteilt.mjs:34-36` (Profil mit Logins); `INSTALL.md:17` fragt nur nach „every program“.

**Änderung.**
- INSTALL.md:17, Frage → „Set up one Chrome with a debug port that all sessions use for browser tests? Whatever accounts are logged in there, every model in every session in every repository on this machine can use, and every program on this machine can drive it over its port. Log in there only with accounts that may be used that way, e.g. test accounts. Needs Google Chrome.“
- README:19, Zeile ergänzen: „Every session reaches the logins of its profile: log in there only with accounts any session may use (test accounts).“
- `chrome-geteilt.mjs:22-23`, Kommentar: „…every model in every session reaches the logins; every program on the machine can drive it over the port.“
- Die MCP-Anweisungen (§7) nennen es ebenfalls.

Setup bleibt im User-Scope, angemeldet.

### W6 PowerShell-Fehlerpfade

**Stand.** Nicht nachstellbar. Probe mit `powershell.exe -NoProfile -NonInteractive -Command`, stdout und stderr umgeleitet, `$ErrorActionPreference='Stop'`:
- `node -e "console.error(…)" | Out-Null` wirft nicht.
- `$e = node …` wirft nicht.
- `cmd /c mklink` mit Fehler wirft nicht (Exit 1).
- Erst mit `2>&1` wirft es (`THROW: warn on stderr`).

install.ps1 hat kein `2>…`. Echt ist dagegen: `npm`- und `claude`-Warnungen landen auf der stderr des Prozesses und verdrängen im Toast die eigentliche Meldung (siehe W1).

**Änderung (Härtung).** Helfer am Dateianfang nach `$ErrorActionPreference`:

```powershell
# Runs native commands without their stderr stopping the script; stdout and stderr come back as strings,
# the exit code is in $LASTEXITCODE. Keeps npm/claude warnings off the process stderr the panel toasts.
function Invoke-KitNative([scriptblock]$Befehl) {
    $ErrorActionPreference = 'Continue'
    & $Befehl 2>&1 | ForEach-Object { "$_" }
}
```

Die Probe bestätigt Exit-Code, stderr-Zeilen und ein durchgereichtes `'--'`.

Verwendung, Ausgabe immer erst in eine Variable (`$o = @(Invoke-KitNative { … })`), nie direkt `| Select-Object -First`:
- `mklink` (:51, :53): in Set-KitLink zusätzlich `try { … } catch { }` um beide Aufrufe, damit :56–61 (Rücklegen der Sicherung) immer läuft.
- `node set-user-settings.cjs` (:81): Ausgabe mit `Write-Host` zeigen. Fehlertext :82 → `throw "settings.json not updated: $($o | Select-Object -Last 1)"`.
- `node chrome-eintrag.cjs` (:101): `$entry = ($o | Select-Object -Last 1).Trim()`.
- `node --chrome-pfad` (:136).
- `claude mcp remove` (:111), `npm.cmd` (W1), `claude mcp add` (:171): `'--'` bleibt in Anführungszeichen im Skriptblock.

**Prüfung.** Neue Datei `tools/tests/install.test.mjs`, nur Windows (`{ skip: process.platform !== 'win32' }`):
- Aufruf wie das Panel: `spawn('powershell.exe', ['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File', <repo>/install.ps1])`, stdio als Pipes.
- Umgebung: `USERPROFILE=<tmp>`, `CLAUDE_CONFIG_DIR` gelöscht.
- Schutz: `assert.notEqual(env.USERPROFILE, os.homedir())`.
- Ohne Symlink-Recht (`fs.symlinkSync` in tmp scheitert mit EPERM) überspringen.

Fälle:
1. Frisch: Exit 0; `<tmp>/.claude/CLAUDE.md` ist ein Link aufs Repo; `settings.json` enthält `outputStyle` und beide Mods; stdout enthält `skipped   chrome`.
2. Zweiter Lauf: `ok        CLAUDE.md (already points here)`, keine neue `.bak`.
3. Kaputte `<tmp>/.claude.json` („{kaputt“): Exit 0.
4. `CLAUDE_CONFIG_DIR=<tmp>/cfg`: Link liegt in `cfg` (W20).
5. W1-Fall:
   - `.claude.json` mit `mcpServers.chrome-devtools = {command:"node", args:[<tmp>\.claude\tools\chrome-geteilt.mjs]}` (Eintrag „ours“).
   - Altes Paket `…\chrome-devtools-mcp\node_modules\chrome-devtools-mcp\package.json {version:"0.0.1"}` plus Markerdatei.
   - Umgebung: `npm_config_registry=http://127.0.0.1:9/`, `npm_config_fetch_retries=0`, `npm_config_fetch_timeout=3000`, `npm_config_cache=<tmp>/npm-cache` (sonst käme das Paket aus dem Cache).
   - Erwartet: Exit 3, Marker noch da, kein `.neu-*`.

Lauf: `node --test tools/tests/install.test.mjs`.

**Trockenlauf von Hand** (PowerShell): `$env:USERPROFILE = "$env:TEMP\kit-probe"; New-Item -ItemType Directory -Force $env:USERPROFILE | Out-Null; powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1`. Danach die Variable in einer neuen Konsole prüfen, nicht im selben Fenster weiterarbeiten.

### W7 Verbrauch ohne Subagenten und Haiku-Preis

**Stand.**
- `verbrauch-analyse.cjs:69-73` liest nur die oberste Ebene; :105 überspringt `isSidechain`.
- Subagenten liegen in `<sitzung>/subagents/agent-*.jsonl`, alle Zeilen mit `isSidechain:true` (nachgesehen).
- `PRICES` (:25-29) fehlen `claude-haiku-5-5` (798 Vorkommen in `~/.claude/projects`) und `claude-opus-4-8` (38).

**Änderung.**
- `PRICES` ergänzen um `'claude-haiku-5-5': { in: 0.1, out: 0.5, read: 0.01, ueber: { ab: 100e3, in: 0.5, out: 2.5, read: 0.05 } }` und `'claude-opus-4-8': { in: 5, out: 25, read: 0.5 }`. Kommentar: Stand 2026-12-21, Skill claude-api; Lesen aus dem Cache 0,1 × Eingabe, wo der Skill nichts anderes nennt.
- Preiswahl: `const b = PRICES[modell]; const p = b?.ueber && gross > b.ueber.ab ? b.ueber : b`.
- Dateien:
  - `haupt` wie bisher.
  - `sub` = für jeden Unterordner `d` von `dir`: `path.join(dir, d, 'subagents', '*.jsonl')`, mit demselben mtime-Filter.
  - Schleife über `[[datei, false]…, [datei, true]…]`.
  - Für `sub = true`: `isSidechain` nicht überspringen. Kostenschlüssel `${modell ohne claude-} | subagent`. Ursache des ersten Neuaufbaus `subagent start`. Kein Eintrag in `erste` und `antworten`. Werkzeugname mit Zusatz ` (sub)`.
- Kopfzeile: `N transcripts + M subagent transcripts`, neue Zeile `subagents: x % of the cost`. Kopfkommentar :16 anpassen.

**Test.** `tools/tests/verbrauch-analyse.test.mjs`:
- Temp-Projektordner mit einer Hauptdatei (Opus, `usage`, `timestamp` jetzt) und `<sid>/subagents/agent-a.jsonl` (Haiku, `isSidechain:true`).
- Erwartet in stdout: `1 subagent transcripts`, `haiku-5-5 | subagent`, keine Zeile `without a price`.
- Lauf: `node --test tools/tests/verbrauch-analyse.test.mjs`.

### W8 BOM, leere Datei, falscher Hinweis auf die Sicherung

**Stand.** `set-user-settings.cjs:25-26` ruft `JSON.parse` auf, das an BOM und Leerstring scheitert; `install.ps1:82` verweist auf eine Sicherung, die erst :110 schreibt. `chrome-eintrag.cjs:21` hat dasselbe Problem.

**Änderung in `set-user-settings.cjs`:**
- `const roh = before.replace(/^\uFEFF/, "")`.
- `cfg = roh.trim() ? JSON.parse(roh) : {}` in try. Bei Fehler oder Nicht-Objekt: `console.error(\`settings.json is no valid JSON object (${msg}) - nothing was changed. Fix or move ${file}, then run the installer again.\`); process.exit(1)`.
- Vergleich :109 mit `roh` statt `before`.

**Änderung in `chrome-eintrag.cjs`:** BOM abziehen; ist die Datei leer, gilt der Eintrag als `missing`.

**Grenzfall.** Eine Datei mit BOM, aber ohne inhaltliche Änderung wird nicht neu geschrieben (BOM bleibt).

**Test.** `tools/tests/set-user-settings.test.mjs`, Aufruf per `spawnSync(process.execPath, [<repo>/set-user-settings.cjs, file, stamp, 'Marius', ...dirs])`:
- BOM: Exit 0, Schlüssel gesetzt.
- Leere Datei: Exit 0.
- `{kaputt`: Exit 1, stderr enthält `nothing was changed`, Datei byte-gleich, keine `.bak`.

### W9 Zwei Klone in `CLAUDE_CODE_PLUGIN_DIRS`

**Stand.** `set-user-settings.cjs:63-73` fügt nur hinzu und entfernt nur nicht vorhandene Einträge.

**Änderung** (zusammen mit W10, ersetzt :55–75):

```js
const mods = []; // only folders with .claude-plugin/plugin.json are mods (W10)
for (const d of dirs) { const abs = path.resolve(d);
  if (fs.existsSync(path.join(abs, ".claude-plugin", "plugin.json"))) mods.push(abs);
  else report.push(`skipped   mod ${path.basename(abs)} (no .claude-plugin/plugin.json - a leftover folder, can be deleted)`); }
const modParents = new Set(dirs.map((d) => norm(path.dirname(path.resolve(d)))));
const namen = new Set(mods.map((m) => path.basename(m).toLowerCase()));
current = current.filter((c) => {
  const parent = path.dirname(c), inRepo = modParents.has(norm(parent)), imMods = path.basename(parent).toLowerCase() === "mods";
  if (inRepo && !mods.some((m) => norm(m) === norm(c))) { report.push(`removed   mod ${path.basename(c)} (no longer a mod of this repo)`); return false; }
  if (!inRepo && imMods && namen.has(path.basename(c).toLowerCase())) { report.push(`replaced  mod ${path.basename(c)} (was ${parent})`); return false; } // W9
  if (imMods && !fs.existsSync(c)) { report.push(`removed   mod ${path.basename(c)} (no longer exists)`); return false; }
  return true; });
// then add `mods` as before (:69-73)
```

Zusätzlich in install.ps1 nach dem Settings-Block, nur wenn `git` vorhanden ist:
- `$o = @(Invoke-KitNative { git -C $repo rev-parse --abbrev-ref HEAD })`.
- Bei Exit 0 und Branch ≠ `main`: `Write-Host "note      this clone is on <branch>: new sessions load its rules and mods; the panel pulls nothing here and runs no installer"`.
- README, Development: „Running install.ps1 in the dev worktree switches the machine to it; run it again in the main clone to switch back.“

**Grenzfall.** Wer das Kit absichtlich aus zwei Klonen laden will, kann das nicht mehr. Nicht vorgesehen.

**Test.** Eintrag `<tmp>/anderer/mods/may-kit-panel` (Ordner existiert) wird durch den eigenen ersetzt, Bericht `replaced`.

### W10 Umbenannter Mod bleibt eingetragen

**Stand.** `install.ps1:77` nimmt alle Ordner; `.gitignore:5` lässt `mods/*/.claude-plugin/types/` liegen, der Ordner bleibt also bestehen.

**Änderung.** Nur in set-user-settings.cjs (siehe W9); install.ps1:77 bleibt.

**Test.**
- Ordner `mods/alt/.claude-plugin/types/` ohne `plugin.json` wird übersprungen; ein vorhandener Eintrag dafür wird entfernt.
- Ordner mit `plugin.json` wird eingetragen.

### W11 `resize_page`

**Stand.** Paket `tools/pages.js:297-334` ändert die Fenstergröße (`setWindowBounds`, `page.resize`). Kern :38 sperrt nur den Aufruf.

**Änderung.**
- `resize_page` aus `FOKUS_WERKZEUGE` entfernen.
- In `behandleAnfrage` als erste Prüfung: `if (name === "resize_page")` lokal mit `isError` antworten: „resize_page ändert das Fenster aller Tabs und ist hier gesperrt. Für eine andere Größe emulate mit viewport nutzen (z. B. "1280x800x1"); das gilt nur für den eigenen Tab.“ Paket `emulation.js:78-82` hat `viewport`.

**Tests.**
- E2E: `resize_page` → `isError`, Text passt auf `/emulate/`.
- Test „parallele Messaufrufe“ (:567, :572): `resize_page` durch `performance_start_trace` ersetzen (Sperre nur für den Aufruf).
- Test „Messsperre“ (:528–529): Zeilen streichen; der Fall steckt im neuen Test.

### W12 Wartezeit um `new_page` und abgebrochene Messung

**Stand.** Kern :509 wartet mit `nimmSperre(...)` bis zu 60 s; freigegeben wird erst nach der Antwort samt Navigation (:576). Ein Mess-Aufruf ohne Antwort hält die Sperre bis zu 15 min (:29, :610).

**Änderung.**
- `const NEU_WARTE_MS = 10_000`; `starteProxy`-Option `neuWarteMs = NEU_WARTE_MS`; :509 → `nimmSperre(d.sperre, { pid, warteMs: neuWarteMs })`.
- In `chrome-geteilt.mjs`: `neuWarteMs: Number(process.env.CHROME_GETEILT_NEU_WARTE_MS) || undefined`. Im Kopf unter „Only for tests and diagnosis“ nennen.
- In `behandleAnfrage` vor dem `tools/call`-Zweig:
  - `if (msg.method === "notifications/cancelled")`: `e = wartend.get(key(msg.params?.requestId))`.
  - Bei `e.art === "neu"`: `wartend.delete(…)` und `e.freigabe()`.
  - Bei `"fokus"`: `e.abgebrochen = Date.now()`.
  - Danach normal weiterreichen.
- `aufraeumTakt`: Für `fokus` mit `abgebrochen` gilt eine Grenze von `ABBRUCH_FOKUS_MS = 120_000` ab `abgebrochen`.

**Grenzfall.** Ein Tab, der nach dem Abbruch noch erscheint, wird nicht zugeordnet und bleibt offen.

**Tests** (Helfer `sitzung.sende(obj)` und `rufeOhneWarten`, das `{id, antwort}` liefert):
- A ruft `new_page {dauerMs:3000}` auf und sendet nach 200 ms `cancelled`; Bs `new_page` antwortet in unter 1,5 s.
- B mit `CHROME_GETEILT_NEU_WARTE_MS=300`, während A `new_page {dauerMs:3000}` hält: Bs Antwort kommt vor der von A und ist registriert (Zuordnung streng per URL).

### W13 Wiederverwendete PIDs

**Stand.** Kern :278-283: Die Datei `<pid>.json` wird überschrieben. :317: Ein lebender PID wird nie aufgeräumt.

**Änderung.**
- `registriere(ordner, port, ids, pid = process.pid, kennung = null)`: Dateiname `kennung ? \`${pid}-${kennung}.json\` : \`${pid}.json\``, `kennung` auch ins JSON. `vergiss(ordner, pid, kennung = null)` entsprechend.
- Neu `beruehre(ordner, pid, kennung)`: `fs.utimesSync` in try.
- `starteProxy`-Optionen `kennung` (Standard: zufällig, 8 Zeichen) und `lebensTakt = setInterval(() => eigene.length && beruehre(...), LEBENSZEICHEN_MS = 60_000).unref()`; in `beenden` aufräumen.
- `aufraeumen(ordner, port, eigenePid = process.pid, eigeneKennung = null)`:
  - Regex `/^\d+(-[a-z0-9]+)?\.json$/`.
  - Eigen = `eigeneKennung ? Dateiname gleich : pid gleich`.
  - Lebendig = `istLebendig(pid) && !(eintrag.kennung && Date.now() - mtimeMs > LEBENSZEICHEN_ALT_MS = 5*60_000)`.
- `chrome-geteilt.mjs` erzeugt die Kennung und übergibt sie an `starteProxy` und an `aufraeumen(ZUSTAND, PORT, process.pid, kennung)`.

**Grenzfall.** Alte Dateien `<pid>.json` laufender alter Proxys gelten weiter nach der PID-Regel.

**Tests.**
- Unit: zwei Dateien gleicher PID mit verschiedener Kennung bestehen nebeneinander.
- Unit: Datei eines lebenden PID mit Kennung und mtime −10 min (`fs.utimesSync`) wird aufgeräumt; eine frische bleibt.
- Der vorhandene Unit-Test (:324-344) bleibt unverändert grün.
- `registerDatei()` (:462) sucht künftig im Ordner nach `^${proc.pid}-.*\.json$` und liefert einen nicht existierenden Pfad, wenn keine Datei passt.

### W14 Buchdatei trotz offener Tabs gelöscht

**Stand.** Kern :654-666 ruft `vergiss` immer auf, auch nach dem Abbruch nach 5 s.

**Änderung.**
- Neu `schliesseTabsGenau(port, ids, opts)` → `{ geschlossen, offen }`. `offen` enthält die IDs, die noch offen sind und nicht zugingen; antwortet Chrome nicht oder fehlt eine Ersatzseite, alle IDs. `schliesseTabs` liefert weiter nur `geschlossen` (die Tests bleiben).
- In `beenden`, `tabsSchliessen`: Auszeit → `rest = eigene`, Ergebnis → `rest = r.offen`.
- Danach: `rest.length ? registriere(ordner, port, rest, pid, kennung) : vergiss(ordner, pid, kennung)`.

**Test.**
- Fake-Chrome bekommt den Schalter `schliessenKaputt` (`/json/close` → 500).
- A öffnet einen Tab und endet: die Datei bleibt mit der ID.
- Schalter aus, B startet: Tab und Datei verschwinden.

### W15 Ohne Entwicklermodus

**Stand.** `install.ps1:61` bricht beim ersten Link ab, vor den Einstellungen (:69); INSTALL.md:16 nennt die Voraussetzung nicht.

**Änderung.**
- Prüfung „zeigt schon hierher“ aus Set-KitLink :37-43 als `function Test-KitLinkOk([string]$Src,[string]$Dest)` herausziehen und in Set-KitLink nutzen.
- Neu:

```powershell
function Test-KitSymlink {
    $probe = Join-Path $target ".may-kit-link-probe-$stamp"
    $null = @(Invoke-KitNative { cmd /c "mklink `"$probe`" `"$PSCommandPath`"" })
    $ok = Test-Path $probe
    if ($ok) { [System.IO.File]::Delete($probe) }
    return $ok
}
```

- Vor der Link-Schleife :65: Fehlt für einen Eintrag mit `Kind = File` der Link (`Test-KitLinkOk` falsch) und liefert `Test-KitSymlink` falsch: `throw 'Cannot create symlinks - turn on Windows Developer Mode (Settings > System > For developers) or run as administrator. Nothing was changed.'`.
- INSTALL.md:16: „Needs Node, and Developer Mode or an elevated shell for the file link.“

**Prüfung.** Test 1 in install.test.mjs; kein Probe-Link bleibt in `<tmp>/.claude` liegen.

### W16 Schreiben und Sicherungen

**Stand.**
- `set-user-settings.cjs:111` schreibt direkt.
- In `~/.claude` liegen 14 `settings.json.bak-*`. Davon tragen 8 das Stempelformat des Kits (`yyyy-MM-dd-HHmmss` oder 14 Ziffern), die übrigen nicht (`deck`, `angleich-…`, Epoch, nur Datum, `20261103-143352`).

**Änderung.**
- Schreiben: `const tmp = \`${file}.tmp-${process.pid}\`; fs.writeFileSync(tmp, …); fs.renameSync(tmp, file)`.
- Danach bei jedem Lauf aufräumen:
  - Kandidaten im Ordner sind `${basename}.bak-<s>` mit `<s>` passend auf `/^\d{4}-\d{2}-\d{2}-\d{6}$/` oder `/^\d{14}$/`.
  - Nach mtime absteigend sortieren, ab Position 6 löschen.
  - Bericht `pruned    n old backups of settings.json`.
- README:157 entsprechend (W18).

**Test.**
- 7 passende Sicherungen mit gestaffelter mtime plus `settings.json.bak-deck`: 5 bleiben und `bak-deck` bleibt.
- Kein `.tmp-*` bleibt liegen.

### W17 `auto-analyse` liest ganze Dateien

**Stand.** `auto-analyse.cjs:106-117`.

**Änderung.**
- `transkripte` wird async; je Datei `readline.createInterface({ input: fs.createReadStream(datei), crlfDelay: Infinity })`.
- Jede Zeile parsen, filtern wie :117 und als schlanken Datensatz ablegen: `{type, timestamp, subtype, compactMetadata, isMeta, isCompactSummary, origin, entrypoint, text: text(o), tool: hatTool(o), toolResult: istToolResult(o)}`.
- Die Schleife :118-158 nutzt `L[i].text`, `.tool`, `.toolResult` statt der Funktionen.
- Aufruf :25: `.catch((e) => { console.error(e); process.exit(1) })`.

**Test.** `tools/tests/auto-analyse.test.mjs`:
- Temp-Projektordner mit Antwort „Compact now“ und folgendem Prompt `origin.kind:'plugin'` → stdout enthält `compact | auto/panel`.
- `protokoll` mit `CLAUDE_CONFIG_DIR=<tmp>` und `plugins/store/may-kit-panel_x.json` → `1 entries` (W20).

### W18 „genau drei Schlüssel“

**Änderung.**
- README:157: Statt „changes exactly three keys“ alle Eingriffe aufzählen:
  - setzt `outputStyle`;
  - setzt `env.CLAUDE_CODE_PLUGIN_DIRS` (jeder Mod unter `mods/`; Einträge eines umbenannten Mods oder eines anderen may-kit-Klons fallen heraus);
  - setzt `language` nur, wenn noch nicht gesetzt;
  - entfernt den alten Stop-Hook-Eintrag `hooks/model-line.mjs`;
  - deckelt `modelSettings.<model>.autoCompactWindow` (Begründung bleibt);
  - schreibt nur bei Änderung, legt eine Sicherung `settings.json.bak-<stamp>` an und behält die neuesten 5 eigenen.
- INSTALL.md:16: „sets three keys“ ebenso umformulieren.
- INSTALL.md:59 → „Change `~/.claude/settings.json` only through `install.ps1` or `set-user-settings.cjs`; add no keys of your own.“

### W19 Verzeichnisbaum, Satzrest, Knopflisten

**Änderung.**
- README:176-186 ergänzen:
  - `mods/may-kit-sperren/  locks between parallel sessions (hooks/sperren.mjs, tests/)`
  - `tools/chrome-geteilt-kern.mjs  the proxy: own tabs, measurement lock, the rules for sessions as MCP instructions`
  - `tools/tests/  node --test tools/tests/<file>.test.mjs`
  - `docs/  plans, reviews, panel.png`
- README:18: „git höchstens 5 min ab Beginn, auch bei Folgebefehlen“ → „git at most 5 min from its start, follow-up commands included“. Die S-Planer haben dieselbe Zeile womöglich im Blick; nur diesen Satzteil tauschen.
- INSTALL.md:11, Liste → „Model + Effort, ↺, Review, Compact, Auto, ⏸, ⇄, ⚙, ⏏, Live, ⚡, 🏋, ?“.
- Tabelle INSTALL.md:32-44, zwei Zeilen dazu:
  - „⚙ | always | settings window: Haiku for mechanical work, Sonnet xhigh for interlocked stages (README)“
  - „🏋 | `.claude/hooks/sperren.mjs` exists | switches the heavy-load lock off or on for this machine (`.claude/sperren.local`)“ (Erkennung `register.tsx:408`)

### W20 `CLAUDE_CONFIG_DIR`

**Stand.** Beachtet nur in `chrome-eintrag.cjs:12`. Fest verdrahtet sind `install.ps1:21`, `chrome-geteilt.mjs:37`, `:68`, `auto-analyse.cjs:25`, `:32`, `verbrauch-analyse.cjs:44`.

**Änderung.**
- install.ps1:21 → `$target = if ($env:CLAUDE_CONFIG_DIR) { $env:CLAUDE_CONFIG_DIR } else { Join-Path $env:USERPROFILE '.claude' }`.
- Die drei JS-Dateien: `const CLAUDE_DIR = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), ".claude")`, dann für `ZUSTAND`, `MCP_BIN`, `projects` und `plugins/store` verwenden.
- README und INSTALL.md je ein Satz: „With `CLAUDE_CONFIG_DIR` set, everything that would go to `~/.claude` goes there.“

**Tests.** install.test.mjs Fall 4; auto-analyse-Test `protokoll`.

### A2 Update während fremder Ketten oder Pause

**Stand.** `pflegen` (1718) prüft nur die eigene Kette (Aufruf 2871 `!kette && !schrittLaeuft()`); `aktualisieren` (1642) liest weder die Pause noch andere Chats. Am Code bestätigt. Ob das Neuladen des Mods eine Kette abbricht, hängt an der Engine; laut README nur dort, wo der Mod-Ordner beobachtet wird.

**Änderung in `kern.ts`**, neuer Block „// ---------- Update und Installer (Plan Werkzeuge 2026-12-21) ----------“:

```ts
export const UPDATE_ABSTAND_MS = 24 * 60 * 60 * 1000          // moved from register.tsx:1570
export const UPDATE_AUFSCHUB_MS = 30 * 60_000
export const BESCHAEFTIGT_PRAEFIX = 'beschaeftigt:'
export const BESCHAEFTIGT_MS = 3 * 60_000
/** A busy mark of another chat that still holds: an object with a numeric `bis` after `jetzt`. */
export function beschaeftigtGilt(wert: unknown, jetzt: number): boolean
/** What holds a due pull back: the pause, or another chat's panel at work; null: pull. */
export function updateAufschub(l: { pause: boolean; fremdBeschaeftigt: number }): 'pause' | 'beschaeftigt' | null
```

**Änderung in `register.tsx`:**
- :1570 durch einen Import aus `./kern.ts` ersetzen und `UPDATE_ABSTAND_MS` in die Re-Export-Liste :80-119 aufnehmen (die Tests importieren ihn aus `register`).
- Neue benannte Funktionen nach `pflegen`:
  - `beschaeftigtMelden($)`:
    - `ist = schrittLaeuft() || gehalten.length > 0`.
    - Ist `!ist && beschaeftigtBis === 0`, sofort zurück.
    - Bei `ist`, wenn `beschaeftigtBis - jetzt < BESCHAEFTIGT_MS - 60_000`: `store.set(BESCHAEFTIGT_PRAEFIX + sid, { bis: jetzt + BESCHAEFTIGT_MS })`.
    - Bei `!ist`: `store.delete(...)` und `beschaeftigtBis = 0`.
  - `updateAufschubLesen($, jetzt)`:
    - Pause = `pauseWert(store.get(PAUSE_KEY)).an`.
    - Über `store.keys()` mit dem Präfix, ohne den eigenen Schlüssel: gültige zählen, abgelaufene löschen.
    - Ergebnis `updateAufschub(...)`.
- Pause-Takt 1490-1499: `.then(() => beschaeftigtMelden($)).catch(() => undefined)` anhängen.
- In `aktualisieren`, nach `if (was !== 'ziehen') {…}` (1664) und vor `betreff` (1666):
  - `const aufschub = await updateAufschubLesen($, jetzt)`.
  - Ist er gesetzt: `await $.store.set(UPDATE_KEY, { at: jetzt - UPDATE_ABSTAND_MS + UPDATE_AUFSCHUB_MS }).catch(() => undefined); return \`aufschub-${aufschub}\``. Kein Toast.

**Grenzfälle.**
- Eine Kette, die vor weniger als 2 s begann, ist noch nicht gemeldet (Takt).
- Ein abgestürzter Chat blockiert höchstens 3 min.
- Gehaltene Aufträge (C-Bereich, nur gelesen) können das Update stundenlang verschieben (Frage 5).

**Tests** (`hinweis.test.ts`; Attrappe :568 um `keys` und `delete` erweitern):
- `store: { pause: {an:true, seit:1, art:'netz'} }` → `aufschub-pause`, kein `git merge`, `updateGeprueft.at === JETZT - UPDATE_ABSTAND_MS + 30*60_000`.
- `'beschaeftigt:s2': { bis: JETZT + 60_000 }` → `aufschub-beschaeftigt`.
- Abgelaufener Eintrag → `aktualisiert` und der Schlüssel ist gelöscht.
- Eigener `beschaeftigt:s1` → `aktualisiert`.
- Unit-Tests `beschaeftigtGilt` und `updateAufschub` aus `../hooks/kern.ts`.

### A3 Installer aus der Arbeitskopie

**Stand.** `installerPruefen` liest den Stand aus `HEAD:` (1693), führt aber `${repo}/install.ps1` aus der Arbeitskopie aus (1705). Branch und Änderungen werden nicht geprüft.

**Änderung in `kern.ts`:**

```ts
export const INSTALLER_DATEIEN = ['install.ps1', 'set-user-settings.cjs', 'tools/chrome-eintrag.cjs', 'tools/chrome-geteilt.mjs'] as const
/** Whether the installer state differs from the last successful run, or a failed one is a day old (was register.tsx:1698). */
export function installerFaellig(alt: unknown, stand: string, jetzt: number): boolean
export function installerEntscheidung(l: { windows: boolean; branch: string; sauber: boolean }): 'ausfuehren' | 'selbst' | { grund: 'branch' | 'aenderungen' }
```

Reihenfolge in `installerEntscheidung`: nicht Windows → `selbst`; Branch ≠ `main` → `branch`; nicht sauber → `aenderungen`; sonst `ausfuehren`.

TEXTE in DE und EN (der Typ erzwingt beide):
- `updateInstallerWartet: (g) => 'may-kit-Installer nicht gestartet: ' + g` / `'may-kit installer not run: ' + g`
- `updateGrund.installer: 'lokale Änderungen an install.ps1 oder den Dateien, die er ausführt'` / `'local changes to install.ps1 or the files it runs'`

**Änderung in `installerPruefen`** (1697–1704):
1. `if (!installerFaellig(alt, stand, jetzt)) return 'aktuell'`.
2. `git rev-parse --abbrev-ref HEAD` und `git status --porcelain --untracked-files=no -- ...INSTALLER_DATEIEN`; scheitert einer davon → `'unlesbar'`.
3. `was = installerEntscheidung({ windows: /^[A-Za-z]:[\\/]/.test(repo), branch, sauber })`.
4. `beanspruchen(..., a => installerFaellig(a, stand, jetzt))` (A15).
5. `selbst` wie bisher.
6. `branch` → still, `return 'installer-branch'`.
7. `aenderungen` → Toast `t.updateInstallerWartet(t.updateGrund.installer)`, `return 'installer-aenderungen'`.
8. Danach wie bisher. Der Anspruch steht mit `ok:false`, also täglich ein neuer Versuch.

`-ExecutionPolicy Bypass` bleibt; die Begründung steht in der README unter „Trust boundary“. README:163 ergänzen: „…runs it only from a clean `main`“.

**Tests.**
- `{'git rev-parse --abbrev-ref': {exitCode:0, stdout:'dev\n'}}` → `installer-branch`, kein `powershell`, kein Toast.
- `{'git status': {exitCode:0, stdout:' M install.ps1\n'}}` → `installer-aenderungen`, ein Toast mit dem neuen EN-Text.
- Die vorhandenen Installer-Tests (:672-703) bleiben grün, weil die Standardantworten `main` und sauber sind.

### A7 Umgebung von `process.run`

**Stand.** Verworfen. Typdefinition CLI 2.1.353 (`plugin-authoring/types/claude-code.d.ts`, `ProcessRunInit.env`): „Variables set over the host process's own environment.“ PATH und USERPROFILE bleiben also erhalten.

**Änderung.** Kommentar über `GIT_ENV` (1600): „set over the host's environment (ProcessRunInit.env), PATH and profile stay“. Kein Test.

### A15 Anspruch ohne Versionsvergleich

**Stand.** `beanspruchen` (1628-1634) macht schreiben, warten, zurücklesen; zwei Chats können beide gewinnen. Andernorts nutzt das Panel schon Versionen (1324-1345, 2317).

**Änderung:**

```ts
async function beanspruchen($: Dollar, key: string, wert: Record<string, unknown>, pause: number, frei: (alt: unknown) => boolean = () => true): Promise<boolean> {
  const ich = { ...wert, von: `${await $.session.id().catch(() => '')}-${Math.random()}` }
  try {
    const r = await $.store.get(key, { isVersioned: true })
    if (typeof r?.version === 'number') return frei(r.value) && (await $.store.set(key, ich, { ifVersion: r.version })).isSet
  } catch { /* a host without versions: the old way below */ }
  await $.store.set(key, ich)
  if (pause > 0) await $.clock.sleep(pause)
  const stand = (await $.store.get(key).catch(() => undefined)) as { von?: unknown } | undefined
  return stand?.von === ich.von
}
```

Aufrufe:
- 1647: `frei = a => updateFaellig(a, jetzt)`.
- Installer siehe A3.

**Tests.** Attrappe mit den Optionen `versioniert` (get mit `isVersioned` liefert `{value, version}`; set mit `ifVersion` vergleicht und liefert `{isSet}`) und `dazwischen` (erhöht die Version zwischen get und set):
- `aktualisieren` mit `versioniert` → `aktualisiert`.
- Mit `versioniert` und `dazwischen` → `andere-session`, `aufrufe` leer.
- Dasselbe für `installerPruefen`.
- Der Test mit `fremd` (:657) bleibt für den Rückfallweg.

### R8 Testaufruf

**Änderung.**
- INSTALL.md:17: `node --test tools/tests` → `node --test tools/tests/chrome-geteilt.test.mjs` (Node 24 nimmt keinen Ordner).
- Kopfkommentar `chrome-geteilt.test.mjs:3` ebenso.
- README Development (:192-195) um die Zeilen ergänzen:
  - `node --test mods/may-kit-sperren/tests/sperren.test.mjs`
  - `node --test tools/tests/chrome-geteilt.test.mjs`
  - `node --test tools/tests/set-user-settings.test.mjs`
  - `node --test tools/tests/install.test.mjs` (Windows)
  - `node --test tools/tests/verbrauch-analyse.test.mjs`
  - `node --test tools/tests/auto-analyse.test.mjs`

### model-line.mjs

**Stand.** Nichts prüft, ob die Datei existiert. `set-user-settings.cjs:80` erkennt den Eintrag per Regex über den Befehlstext. In `register.tsx` und den Tests steht der Name nur in Kommentaren.

**Änderung.** `git rm hooks/model-line.mjs`; der Ordner `hooks/` entfällt damit. README:157 und INSTALL.md:16/:20 behalten den Satz zur Bereinigung des alten Eintrags.

### §7 in die MCP-Anweisungen (Zusatz)

**Stand.** Der Proxy reicht `initialize` unverändert durch: `behandleAnfrage` behandelt nur `tools/call` (:505), `vomKind` (:587-604) schreibt jede Zeile zuerst und parst nur bei `wartend.size > 0`. chrome-devtools-mcp 1.12.0 setzt selbst keine `instructions` (Paket `index.js:124-132`).

**Änderung in `chrome-geteilt-kern.mjs`:**
- Neu `export function anweisungen({ port, profil })` gibt den Text unten zurück.
- Neu `export function mitAnweisungen(antwort, text)`: Ist `result` kein Objekt, `antwort` unverändert zurückgeben. Sonst `{ ...antwort, result: { ...antwort.result, instructions: (vorhanden?.trim() ? vorhanden.trim() + "\n\n" : "") + text } }`.
- `starteProxy`-Option `profil`.
- In `behandleAnfrage`: `if (msg.method === "initialize" && msg.id != null) wartend.set(key(msg.id), { art: "init", seit: Date.now() })`.
- `vomKind` umbauen:
  - Parsen nur bei `wartend.size > 0 || zeile.includes("Page ids have changed")`, in try.
  - Ist der Eintrag `init`: entfernen, `schreibe(JSON.stringify(mitAnweisungen(antwort, anweisungen({port, profil}))))`; bei einem Fehler `schreibe(zeile)` und `meldeFehler`.
  - Sonst wie bisher: erst `schreibe(zeile)`, dann W2-Reconnect, dann `nachAntwort`.
  - `aufraeumTakt` behandelt `init`, `aktion`, `zu` ohne Freigabe; das ist schon so, weil nur `neu` und `fokus` etwas freigeben.
- `chrome-geteilt.mjs` übergibt `profil: PROFIL`.

Text (Englisch, unter 2000 Zeichen; im Test prüfen):
```
Shared Chrome (may-kit tools/chrome-geteilt.mjs): all Claude sessions on this machine drive this one Chrome (port ${port}, profile ${profil}). It is logged in with the person's accounts, and every session in every repository can use them.
- Work only in a tab of your own: open it with new_page and pass its pageId to every page tool. Never select, operate or close another tab (list_pages shows them all); the proxy refuses a pageId this session did not open. A tab that an action in your tab opened counts as yours but is not closed for you. Close your tab at the end with close_page; a forgotten one closes when the session ends (chat or window closed; /clear and /compact keep it).
- Measuring (performance_start_trace, screencast_start, lighthouse_audit) needs the whole browser: while another session measures, the call is answered with "Browser belegt" and not run; try later or go on without it. A trace with autoStop: false and a screencast hold the lock until performance_stop_trace / screencast_stop: always end them.
- resize_page is refused (it resizes the window of every tab): use emulate with viewport, which changes your tab only.
- Don't log out or switch accounts; the login belongs to all sessions.
- If Chrome doesn't answer, usually another Chrome with the same profile but no debug port is still running: ask the person to close it, don't kill it.
```

**CLAUDE.md:** Zeilen 245–254 löschen (§7 samt folgendem `---`); `## 8.` bleibt vorerst (Frage 4). Verweise anpassen:
- `install.ps1:13` → „rules for sessions: the MCP server's instructions, tools/chrome-geteilt-kern.mjs“.
- `chrome-geteilt.mjs:22` ebenso.
- README:171 → „**Machine-specific parts.** The shared Chrome's rules live in the MCP server's instructions (`tools/chrome-geteilt-kern.mjs`), so only sessions where that server runs load them; adapt port and profile there.“
- INSTALL.md:17: „With `CHROME_GETEILT_PROXY=aus` the sessions get neither the rules nor the tab guard.“

**Grenzfall.** Der Server steht im User-Scope. Auf Rechnern mit `-Chrome` lädt jede Sitzung den Text weiter, auf allen anderen entfällt er.

**Tests.**
- Unit `mitAnweisungen`: ohne `result`, mit `error`, mit vorhandenen `instructions` (angehängt nach einer Leerzeile).
- Unit `anweisungen`: enthält `new_page`, `Browser belegt`, den Port; Länge ≤ 2000.
- E2E: `bereit()` gibt die Antwort zurück; `init.result.instructions` passt auf `/new_page/`.
- Mit `FAKE_MCP_ANWEISUNG=x` (fake-mcp setzt dann `instructions:"x"`) beginnt der Text mit `x\n\n`.

## 3. Reihenfolge und Commits (auf `dev`)

1. `chore: hooks/model-line.mjs entfernt (Review W-Hinweis)`
2. `fix(werkzeuge): set-user-settings – BOM und leere Datei, nur echte Mods, kein zweiter Klon, atomar, Sicherungen begrenzt (W8, W9, W10, W16)`: set-user-settings.cjs, chrome-eintrag.cjs, `tools/tests/set-user-settings.test.mjs`.
3. `fix(installer): Paket-Update mit Tausch und Exit-Code, native Aufrufe gekapselt, Symlink-Probe, CLAUDE_CONFIG_DIR (W1, W6, W15, W20, W9-Warnung)`: install.ps1, `tools/tests/install.test.mjs`. Setzt Commit 2 voraus (Mod-Filter).
4. `fix(chrome): Buchdatei mit Kennung und Lebenszeichen, Löschen nur nach Schließen (W13, W14)`.
5. `fix(chrome): eigene Tabs per pageId, resize_page gesperrt, kürzere Wartezeit, Abbruch gibt frei (W2, W11, W12)`.
6. `feat(chrome): Regeln als MCP-Anweisungen, §7 aus CLAUDE.md (R2-Zusatz, W5)`: Kern, Wrapper, Tests, CLAUDE.md §7, Verweise. Nicht trennen, sonst fehlen die Regeln zeitweise.
7. `fix(panel): Update wartet auf Pause und fremde Schritte, Installer nur auf sauberem main, Anspruch mit Version (A2, A3, A15, A7)`: kern.ts (eigener Block), register.tsx (benannte Funktionen), hinweis.test.ts. Danach `claude plugin validate mods/may-kit-panel` und `claude plugin test mods/may-kit-panel` (CLI ≥ 2.1.337).
8. `fix(werkzeuge): verbrauch-analyse mit Subagenten und Haiku-Preis, auto-analyse streamt (W7, W17, W20)` plus zwei Testdateien.
9. `docs: Vertrauensgrenze, Chrome-Logins, Weg ohne Windows, settings.json genau, Baum und Knöpfe, Testaufrufe (W3, W4, W5, W18, W19, R8, W20)`: README, INSTALL.md, CLAUDE.md §8.
10. Ruleset (W4) per `gh api`, unabhängig von den Commits, auf das Wort der Person.

Nach jedem Commit läuft der jeweilige `node --test <datei>`, am Ende alle. Die Plugin-Version wird einmal je Release erhöht, nicht je Planer.

## 4. Risiken und Regressionen

- **W2:**
  - Der Schutz kann echte Abläufe sperren: Tabs, die der Mensch geöffnet hat; Tabs vor einem Reconnect; Fenster aus `window.open`, die das MCP nicht als „Opened pages“ meldet.
  - Das Parsen hängt am Textformat von 1.12.0. Ein Paket-Update muss `seitenIdsAus` mitprüfen (in `install.ps1` neben `$chromeMcpVersion` notieren).
- **W11:** Abläufe mit `resize_page` brechen, der Fehlertext zeigt den Ausweg.
- **§7:** Ohne Proxy (`CHROME_GETEILT_PROXY=aus`) oder ohne geladenes Kern-Modul fehlen die Regeln. Die Zeichengrenze für MCP-Anweisungen in Claude Code ist unbekannt, daher der Test auf ≤ 2000 Zeichen.
- **W13:** Laufende alte Proxys schreiben während des Updates noch `<pid>.json`; `aufraeumen` versteht beide Formate.
- **W1:** Exit 3 lässt das Panel täglich toasten, bis Chrome repariert ist (gewollt). Die Toast-Vorsilbe „may-kit pulled“ passt beim Sitzungsstart nicht ganz; das war schon vorher so.
- **A2:** Store-Schreibzugriffe einmal pro Minute je beschäftigtem Chat; gehaltene Aufträge verschieben Updates.
- **A3:** Im dev-Worktree läuft der Installer nie unbeaufsichtigt (gewollt).
- **Konflikte mit anderen Planern:**
  - `register.tsx`: neue Funktionen nach `pflegen`, eine Zeile im Pause-Takt, Einschub in `aktualisieren` und `installerPruefen`.
  - `kern.ts`: eigener Block am Ende, TEXTE-Schlüssel.
  - CLAUDE.md: §7 und eine Zeile in §8 (R2 verschiebt ebenfalls Abschnitte).
  - README:18 (S-Planer).
- **install.test.mjs:** braucht npm, PowerShell und das Recht auf Symlinks und ist langsam (~10 s); ohne Recht wird er übersprungen.

## 5. Offene Fragen an die Person

1. **W11:** `resize_page` im Proxy sperren und auf `emulate` mit `viewport` verweisen? Vorschlag: ja. Die Alternative, es zu erlauben und die Messsperre bis zum Sitzungsende zu halten, sperrt andere zu lange.
2. **W2:** Tabs, die die Sitzung nicht selbst geöffnet hat, hart abweisen, auch wenn der Mensch einen Tab zeigen will? Vorschlag: ja; Ausweg `new_page` mit derselben URL.
3. **W16:** Alte `settings.json`-Sicherungen löschen und die neuesten 5 im Stempelformat des Kits behalten? Vorschlag: ja; fremd benannte (`bak-deck`, `bak-angleich-…`) bleiben.
4. **Nummerierung:** Nach dem Wegfall von §7 bleibt `## 8.` stehen, bis die Umzüge aus R2 fertig sind, dann einmal neu nummerieren (Verweise in TODO.md, docs/recherche)? Vorschlag: ja.
5. **A2:** Gehaltene Aufträge zählen als „beschäftigt“, das Update wartet dann bis zu Stunden (neuer Versuch alle 30 min)? Vorschlag: ja.
6. **W4:** Wer führt den `gh`-Aufruf für das Ruleset aus? Vorschlag: die Person selbst; sonst die umsetzende Sitzung nur auf ihr ausdrückliches Wort.

### Critical Files for Implementation
- C:\Users\avatis\Documents\GitHub\may-kit-ohne-klick\tools\chrome-geteilt-kern.mjs
- C:\Users\avatis\Documents\GitHub\may-kit-ohne-klick\install.ps1
- C:\Users\avatis\Documents\GitHub\may-kit-ohne-klick\set-user-settings.cjs
- C:\Users\avatis\Documents\GitHub\may-kit-ohne-klick\mods\may-kit-panel\hooks\register.tsx
- C:\Users\avatis\Documents\GitHub\may-kit-ohne-klick\tools\tests\chrome-geteilt.test.mjs
