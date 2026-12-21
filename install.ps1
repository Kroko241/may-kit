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
# With CLAUDE_CONFIG_DIR set, everything that would go to ~/.claude goes there.
#
# Shared Chrome for browser tests (opt-in; rules for sessions: the MCP server's instructions, tools/chrome-geteilt-kern.mjs):
#   install.ps1 -Chrome         set it up (needs Google Chrome, Node and claude); later runs keep it up to date
#   install.ps1 -RemoveChrome   remove the MCP server and the link again; the Chrome profile stays
# Whatever accounts are logged in in that Chrome, every model in every session on the machine can use: log in there
# only with accounts that may be used that way (test accounts).

param([switch]$Chrome, [switch]$RemoveChrome)

$ErrorActionPreference = 'Stop'

# Runs native commands without their stderr stopping the script; stdout and stderr come back as strings,
# the exit code is in $LASTEXITCODE. Keeps npm/claude warnings off the process stderr the panel toasts.
# Always collect the output first (`$o = @(Invoke-KitNative { ... })`), never pipe it straight into Select-Object -First.
function Invoke-KitNative([scriptblock]$Befehl) {
    $ErrorActionPreference = 'Continue'
    & $Befehl 2>&1 | ForEach-Object { "$_" }
}

$repo   = $PSScriptRoot
$target = if ($env:CLAUDE_CONFIG_DIR) { $env:CLAUDE_CONFIG_DIR } else { Join-Path $env:USERPROFILE '.claude' }
$stamp  = Get-Date -Format 'yyyy-MM-dd-HHmmss'
if ($Chrome -and $RemoveChrome) { throw 'Use either -Chrome or -RemoveChrome.' }

# Repo entry -> name in ~/.claude. Extend this list when more config moves into the repo.
$links = @(
    @{ Source = 'CLAUDE.md';     Kind = 'File' },
    @{ Source = 'output-styles'; Kind = 'Directory' }
)

if (-not (Test-Path $target)) { New-Item -ItemType Directory -Path $target | Out-Null }

# Whether $Dest is a link that already points to $Src.
function Test-KitLinkOk([string]$Src, [string]$Dest) {
    $existing = Get-Item $Dest -Force -ErrorAction SilentlyContinue
    return [bool]($existing -and $existing.LinkType -and ($existing.Target | Select-Object -First 1) -eq $Src)
}

# Whether a file symlink can be made here (Developer Mode or an elevated shell). The probe link is removed again.
function Test-KitSymlink {
    $probe = Join-Path $target ".may-kit-link-probe-$stamp"
    try { $null = @(Invoke-KitNative { cmd /c "mklink `"$probe`" `"$PSCommandPath`"" }) } catch { }
    $ok = Test-Path $probe
    if ($ok) { [System.IO.File]::Delete($probe) }
    return $ok
}

# Links $Dest to $Src. Whatever is there is kept as <name>.bak-<stamp> and put back if linking fails.
function Set-KitLink([string]$Src, [string]$Dest, [string]$Kind, [string]$Name) {
    if (-not (Test-Path $Src)) { throw "Missing in the repo: $Src" }

    $existing = Get-Item $Dest -Force -ErrorAction SilentlyContinue
    $backup = $null
    if ($existing) {
        if (Test-KitLinkOk $Src $Dest) {
            Write-Host "ok        $Name (already points here)"
            return
        }
        $backup = "$Dest.bak-$stamp"
        Move-Item $Dest $backup
        Write-Host "backed up $Name -> $(Split-Path $backup -Leaf)"
    }

    # mklink honours Developer Mode; New-Item -ItemType SymbolicLink in PowerShell 5.1 does not. Whatever it
    # does, the backup comes back below if the link is not there afterwards.
    $flag = if ($Kind -eq 'Directory') { '/D' } else { '' }
    try {
        $null = @(Invoke-KitNative { cmd /c "mklink $flag `"$Dest`" `"$Src`"" })
        if (-not (Test-Path $Dest) -and $Kind -eq 'Directory') {
            $null = @(Invoke-KitNative { cmd /c "mklink /J `"$Dest`" `"$Src`"" })
        }
    } catch { }

    if (Test-Path $Dest) {
        Write-Host "linked    $Name"
    } else {
        # Never leave ~/.claude without the file: put the backup back before failing.
        if ($backup) { Move-Item $backup $Dest; Write-Host "restored  $Name (backup put back)" }
        throw "Cannot link $Name - turn on Windows Developer Mode or run as administrator."
    }
}

# Without the right to make file links the first link would fail halfway; say so before anything is changed.
foreach ($l in $links) {
    if ($l.Kind -eq 'File' -and -not (Test-KitLinkOk (Join-Path $repo $l.Source) (Join-Path $target $l.Source))) {
        if (-not (Test-KitSymlink)) {
            throw 'Cannot create symlinks - turn on Windows Developer Mode (Settings > System > For developers) or run as administrator. Nothing was changed.'
        }
        break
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
    $o = @(Invoke-KitNative { node (Join-Path $repo 'set-user-settings.cjs') $settings $stamp $outputStyle @mods })
    $o | ForEach-Object { Write-Host $_ }
    if ($LASTEXITCODE -ne 0) { throw "settings.json not updated: $($o | Select-Object -Last 1)" }
}

# New sessions load this clone's rules and mods, and the panel updates only a clone on main: say so on any other branch.
if (Get-Command git -ErrorAction SilentlyContinue) {
    $o = @(Invoke-KitNative { git -C $repo rev-parse --abbrev-ref HEAD })
    $branch = "$($o | Select-Object -Last 1)".Trim()
    if ($LASTEXITCODE -eq 0 -and $branch -and $branch -ne 'main') {
        Write-Host "note      this clone is on ${branch}: new sessions load its rules and mods; the panel pulls nothing here and runs no installer"
    }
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
$chromeFehler = $null

# missing | ours (runs the link) | stale (runs another file of that name) | other | unknown (node is missing or
# the config file cannot be read)
$entry = 'unknown'
if ($hasNode) {
    $o = @(Invoke-KitNative { node (Join-Path $repo 'tools\chrome-eintrag.cjs') $chromeLink })
    $word = "$($o | Select-Object -Last 1)".Trim()
    if ($LASTEXITCODE -eq 0 -and $word -in @('missing', 'ours', 'stale', 'other')) { $entry = $word }
}

if ($RemoveChrome) {
    # Decide on the entry before the link is touched: with the link gone and the entry left, the next run would
    # not know where the setup stood. So no entry reading or no claude means stop, nothing changed.
    if ($entry -eq 'unknown') { throw 'Cannot tell whether the MCP server chrome-devtools is ours (node missing or ~/.claude.json unreadable) - nothing was changed.' }
    if ($entry -eq 'ours') {
        if (-not $hasClaude) { throw 'claude is missing - nothing was changed. By hand: claude mcp remove chrome-devtools -s user, then run this again.' }
        $null = @(Invoke-KitNative { claude mcp remove chrome-devtools --scope user })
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
        $null = @(Invoke-KitNative { node $chromeSrc --chrome-pfad })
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
            # Install into a fresh folder and swap only after it worked: a failed npm leaves the installed package alone.
            # npm.cmd, not npm: PowerShell would pick npm.ps1, which changes how arguments arrive.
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
        }

        # Leftovers of earlier package swaps (a cut-off run, a folder a virus scanner held): clear them away. Only
        # here, with the package in place: after a swap that was cut off, a .alt- folder may hold the only copy.
        foreach ($rest in @(Get-ChildItem $toolsDir -Directory -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^chrome-devtools-mcp\.(neu|alt)-\d{4}-\d{2}-\d{2}-\d{6}$' })) {
            try { Remove-Item $rest.FullName -Recurse -Force -ErrorAction Stop } catch { }
        }

        if ($entry -eq 'ours') {
            Write-Host 'ok        MCP server chrome-devtools'
        } elseif ($entry -eq 'other' -or $entry -eq 'stale') {
            Write-Host 'kept      MCP server chrome-devtools does not run the link above. To switch: claude mcp remove chrome-devtools -s user, then:'
            Write-Host "          $addByHand"
        } elseif ($entry -eq 'missing' -and $Chrome -and $hasClaude) {
            # Only on request: a plain run never brings back an entry the user took out on purpose.
            # The quoted '--' keeps every PowerShell version from reading it as its own end-of-parameters marker.
            $null = @(Invoke-KitNative { claude mcp add -e CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS=1 --scope user chrome-devtools '--' node $chromeLink })
            if ($LASTEXITCODE -ne 0) { throw 'Could not add the MCP server chrome-devtools.' }
            Write-Host 'added     MCP server chrome-devtools'
        } else {
            Write-Host "skipped   MCP server chrome-devtools - add by hand: $addByHand"
        }
    }
  } catch {
    # An unattended run (the panel) must not fail the whole installer over the optional Chrome, but it must not
    # report success either (the panel would never try again): the settings are done, then the run ends with exit 3.
    # A requested one fails at once.
    if ($Chrome) { throw }
    $chromeFehler = "$($_.Exception.Message) - run install.ps1 -Chrome to see it and repair"
    Write-Host "warning   chrome: $chromeFehler"
  }
} else {
    Write-Host 'skipped   chrome: run "install.ps1 -Chrome" to set up the shared Chrome for browser tests'
}

Write-Host ''
Write-Host 'Done. Takes effect with the next Claude Code session.'
if ($chromeFehler) { [Console]::Error.WriteLine("chrome not updated: $chromeFehler"); exit 3 }
