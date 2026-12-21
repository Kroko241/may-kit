# Links the user-scope Claude Code configuration from this repo into ~/.claude.
# Run once per machine after cloning. Afterwards the may-kit panel keeps the clone up to date and runs
# this script again whenever install.ps1, set-user-settings.cjs or the list of mods changed. After a
# `git pull` by hand, run it again yourself (or let the panel do it at the next session start).
#
#   powershell -ExecutionPolicy Bypass -File .\install.ps1
#
# Existing files/folders in ~/.claude are moved to <name>.bak-<timestamp> before linking,
# never deleted. Re-running is safe: entries that already point here are left alone.
# Symlinks need Windows Developer Mode (or an elevated shell); folders fall back to a junction.
# The "language" setting is derived from the Windows display language, only if it is not set yet.
#
# Shared Chrome for browser tests (opt-in, CLAUDE.md section 7):
#   install.ps1 -Chrome         set it up (needs Google Chrome, Node and claude); later runs keep it up to date
#   install.ps1 -RemoveChrome   remove the MCP server and the link again; the Chrome profile stays

param([switch]$Chrome, [switch]$RemoveChrome)

$ErrorActionPreference = 'Stop'
$repo   = $PSScriptRoot
$target = Join-Path $env:USERPROFILE '.claude'
$stamp  = Get-Date -Format 'yyyy-MM-dd-HHmmss'
if ($Chrome -and $RemoveChrome) { throw 'Use either -Chrome or -RemoveChrome.' }

# Repo entry -> name in ~/.claude. Extend this list when more config moves into the repo.
$links = @(
    @{ Source = 'CLAUDE.md';     Kind = 'File' },
    @{ Source = 'output-styles'; Kind = 'Directory' }
)

if (-not (Test-Path $target)) { New-Item -ItemType Directory -Path $target | Out-Null }

# Links $Dest to $Src. Whatever is there is kept as <name>.bak-<stamp> and put back if linking fails.
function Set-KitLink([string]$Src, [string]$Dest, [string]$Kind, [string]$Name) {
    if (-not (Test-Path $Src)) { throw "Missing in the repo: $Src" }

    $existing = Get-Item $Dest -Force -ErrorAction SilentlyContinue
    $backup = $null
    if ($existing) {
        if ($existing.LinkType -and ($existing.Target | Select-Object -First 1) -eq $Src) {
            Write-Host "ok        $Name (already points here)"
            return
        }
        $backup = "$Dest.bak-$stamp"
        Move-Item $Dest $backup
        Write-Host "backed up $Name -> $(Split-Path $backup -Leaf)"
    }

    # mklink honours Developer Mode; New-Item -ItemType SymbolicLink in PowerShell 5.1 does not.
    $flag = if ($Kind -eq 'Directory') { '/D' } else { '' }
    cmd /c "mklink $flag `"$Dest`" `"$Src`"" | Out-Null
    if (-not (Test-Path $Dest) -and $Kind -eq 'Directory') {
        cmd /c "mklink /J `"$Dest`" `"$Src`"" | Out-Null
    }

    if (Test-Path $Dest) {
        Write-Host "linked    $Name"
    } else {
        # Never leave ~/.claude without the file: put the backup back before failing.
        if ($backup) { Move-Item $backup $Dest; Write-Host "restored  $Name (backup put back)" }
        throw "Cannot link $Name - turn on Windows Developer Mode or run as administrator."
    }
}

foreach ($l in $links) {
    Set-KitLink (Join-Path $repo $l.Source) (Join-Path $target $l.Source) $l.Kind $l.Source
}

# Activate the output style and the mods in ~/.claude/settings.json. Node rewrites the JSON, because
# PowerShell 5.1's ConvertTo-Json truncates nesting and escapes umlauts. A backup is kept.
# Phil's fork: his style "ChatGPT" (output-styles/chatgpt.md) instead of Marius (Phil 2026-12-10).
$outputStyle = 'ChatGPT'
$settings = Join-Path $target 'settings.json'
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "skipped   outputStyle: node is missing - set `"outputStyle`": `"$outputStyle`" by hand"
} else {
    # Every folder under mods/ is loaded by every new session via env.CLAUDE_CODE_PLUGIN_DIRS.
    $mods = @(Get-ChildItem (Join-Path $repo 'mods') -Directory -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
    # The display language (not the regional format) decides the answer language, e.g. "de-DE".
    $env:MAY_KIT_LOCALE = (Get-UICulture).Name
    # The JS lives in its own file: PowerShell 5.1 strips quotes from inline `node -e` arguments.
    node (Join-Path $repo 'set-user-settings.cjs') $settings $stamp $outputStyle @mods
    if ($LASTEXITCODE -ne 0) { throw "Could not read settings.json - the backup lies next to it." }
}

# Shared Chrome for browser tests (opt-in): one Chrome with a debug port for all sessions, run by
# tools\chrome-geteilt.mjs as the MCP server chrome-devtools. Set up with -Chrome, kept up to date by every
# later run, undone with -RemoveChrome. The Chrome profile with its logins is never touched.
$chromeMcpVersion = '1.12.0'
$toolsDir   = Join-Path $target 'tools'
$chromeSrc  = Join-Path $repo 'tools\chrome-geteilt.mjs'
$chromeLink = Join-Path $toolsDir 'chrome-geteilt.mjs'
$mcpDir     = Join-Path $toolsDir 'chrome-devtools-mcp'
$addByHand  = "claude mcp add -e CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS=1 --scope user chrome-devtools -- node `"$chromeLink`""
$hasNode    = [bool](Get-Command node -ErrorAction SilentlyContinue)
$hasClaude  = [bool](Get-Command claude -ErrorAction SilentlyContinue)

# missing | ours (runs the link) | stale (runs another file of that name) | other | unknown (node is missing or
# the config file cannot be read)
$entry = 'unknown'
if ($hasNode) {
    $entry = node (Join-Path $repo 'tools\chrome-eintrag.cjs') $chromeLink
    if ($LASTEXITCODE -ne 0) { $entry = 'unknown' }
}

if ($RemoveChrome) {
    # Decide on the entry before the link is touched: with the link gone and the entry left, the next run would
    # not know where the setup stood. So no entry reading or no claude means stop, nothing changed.
    if ($entry -eq 'unknown') { throw 'Cannot tell whether the MCP server chrome-devtools is ours (node missing or ~/.claude.json unreadable) - nothing was changed.' }
    if ($entry -eq 'ours') {
        if (-not $hasClaude) { throw 'claude is missing - nothing was changed. By hand: claude mcp remove chrome-devtools -s user, then run this again.' }
        claude mcp remove chrome-devtools --scope user | Out-Null
        if ($LASTEXITCODE -ne 0) { throw 'Could not remove the MCP server chrome-devtools.' }
        Write-Host 'removed   MCP server chrome-devtools'
    } elseif ($entry -ne 'missing') {
        Write-Host 'kept      MCP server chrome-devtools is not ours (it does not run tools\chrome-geteilt.mjs here)'
    }
    $item = Get-Item $chromeLink -Force -ErrorAction SilentlyContinue
    # Any link to a file of that name is the kit's: a link into another clone or a removed worktree goes too.
    if ($item -and $item.LinkType -and (Split-Path ($item.Target | Select-Object -First 1) -Leaf) -eq 'chrome-geteilt.mjs') {
        [System.IO.File]::Delete($chromeLink)
        Write-Host 'removed   tools\chrome-geteilt.mjs (link)'
    } elseif ($item -and -not $item.LinkType) {
        # A copy from before the kit: left in place it would count as "set up" and come back on the next run.
        Move-Item $chromeLink "$chromeLink.bak-$stamp"
        Write-Host "backed up tools\chrome-geteilt.mjs -> chrome-geteilt.mjs.bak-$stamp"
    }
} elseif ($Chrome -or $entry -eq 'ours') {
  try {
    $ready = $true
    if (-not $hasNode) {
        if ($Chrome) { throw 'The shared Chrome needs Node.' }
        Write-Host 'skipped   chrome: node is missing'
        $ready = $false
    } elseif ($entry -eq 'missing') {
        # Only a new setup needs Chrome at a known place; an existing entry may name its own.
        node $chromeSrc --chrome-pfad | Out-Null
        if ($LASTEXITCODE -ne 0) {
            if ($Chrome) { throw 'Google Chrome not found - install it or set CHROME_GETEILT_EXE.' }
            Write-Host 'skipped   chrome: Google Chrome not found'
            $ready = $false
        }
    }

    if ($ready) {
        if (-not (Test-Path $toolsDir)) { New-Item -ItemType Directory -Path $toolsDir | Out-Null }
        Set-KitLink $chromeSrc $chromeLink 'File' 'tools\chrome-geteilt.mjs'

        # The version file alone proves nothing: an install that was cut off leaves it without the program.
        $pkgDir = Join-Path $mcpDir 'node_modules\chrome-devtools-mcp'
        $have = $null
        try { $have = (Get-Content (Join-Path $pkgDir 'package.json') -Raw -ErrorAction Stop | ConvertFrom-Json).version } catch { }
        if ($have -eq $chromeMcpVersion -and (Test-Path (Join-Path $pkgDir 'build\src\bin\chrome-devtools-mcp.js'))) {
            Write-Host "ok        chrome-devtools-mcp $chromeMcpVersion"
        } else {
            # A leftover of a cut-off install counts as installed for npm (same version in its tree): clear it first.
            if (Test-Path $pkgDir) { Remove-Item $pkgDir -Recurse -Force }
            # npm.cmd, not npm: PowerShell would pick npm.ps1, which changes how arguments arrive.
            npm.cmd install --prefix $mcpDir "chrome-devtools-mcp@$chromeMcpVersion" --save-exact --no-audit --no-fund | Out-Null
            if ($LASTEXITCODE -ne 0) { throw "npm could not install chrome-devtools-mcp@$chromeMcpVersion." }
            Write-Host "installed chrome-devtools-mcp $chromeMcpVersion"
        }

        if ($entry -eq 'ours') {
            Write-Host 'ok        MCP server chrome-devtools'
        } elseif ($entry -eq 'other' -or $entry -eq 'stale') {
            Write-Host 'kept      MCP server chrome-devtools does not run the link above. To switch: claude mcp remove chrome-devtools -s user, then:'
            Write-Host "          $addByHand"
        } elseif ($entry -eq 'missing' -and $Chrome -and $hasClaude) {
            # Only on request: a plain run never brings back an entry the user took out on purpose.
            # The quoted '--' keeps every PowerShell version from reading it as its own end-of-parameters marker.
            claude mcp add -e CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS=1 --scope user chrome-devtools '--' node $chromeLink | Out-Null
            if ($LASTEXITCODE -ne 0) { throw 'Could not add the MCP server chrome-devtools.' }
            Write-Host 'added     MCP server chrome-devtools'
        } else {
            Write-Host "skipped   MCP server chrome-devtools - add by hand: $addByHand"
        }
    }
  } catch {
    # An unattended run (the panel) must not fail the whole installer over the optional Chrome; a requested one does.
    if ($Chrome) { throw }
    Write-Host "warning   chrome: $($_.Exception.Message) - run install.ps1 -Chrome to see it and repair"
  }
} else {
    Write-Host 'skipped   chrome: run "install.ps1 -Chrome" to set up the shared Chrome for browser tests'
}

Write-Host ''
Write-Host 'Done. Takes effect with the next Claude Code session.'
