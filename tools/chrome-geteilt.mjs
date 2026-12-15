#!/usr/bin/env node
/**
 * One Chrome with a debug port for the browser tests of all Claude sessions on this machine.
 *
 * Runs as an MCP server (stdio): makes sure exactly one Chrome with a debug port on 127.0.0.1 and a
 * persistent profile (where the logins live) is running, then starts chrome-devtools-mcp with
 * --browserUrl. So no session locks the profile of another one, and there is one Chrome instead of one
 * per session.
 *
 * Set up with `install.ps1 -Chrome`, which links this file to ~/.claude/tools/chrome-geteilt.mjs and
 * registers it in the user scope as MCP server chrome-devtools. `--chrome-pfad` only prints the Chrome
 * it would start (exit 1 if there is none).
 *
 * Env: CHROME_GETEILT_PORT (9333), CHROME_GETEILT_PROFIL, CHROME_GETEILT_EXE.
 * Rules for sessions: CLAUDE.md §7. Don't use this Chrome for private browsing: every program on the
 * machine can drive it over the port.
 *
 * Write to stderr only: stdout belongs to the MCP protocol.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";

// Not 9222: the everyday Chrome takes that port when its built-in remote control is on.
const PORT = Number(process.env.CHROME_GETEILT_PORT || 9333);
const PROFIL =
  process.env.CHROME_GETEILT_PROFIL || path.join(os.homedir(), ".cache", "chrome-devtools-mcp", "chrome-profile");
const BROWSER_URL = `http://127.0.0.1:${PORT}`;

/** Where Google Chrome usually is, per platform; CHROME_GETEILT_EXE wins. */
function findeChrome() {
  const kandidaten = [];
  if (process.env.CHROME_GETEILT_EXE) {
    kandidaten.push(process.env.CHROME_GETEILT_EXE);
  } else if (process.platform === "win32") {
    for (const ordner of [process.env.ProgramFiles, process.env["ProgramFiles(x86)"], process.env.LOCALAPPDATA]) {
      if (ordner) kandidaten.push(path.join(ordner, "Google", "Chrome", "Application", "chrome.exe"));
    }
  } else if (process.platform === "darwin") {
    kandidaten.push("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome");
  } else {
    for (const ordner of (process.env.PATH || "").split(path.delimiter).filter(Boolean)) {
      kandidaten.push(path.join(ordner, "google-chrome"), path.join(ordner, "google-chrome-stable"));
    }
  }
  return kandidaten.find((k) => existsSync(k));
}

if (process.argv.includes("--chrome-pfad")) {
  const gefunden = findeChrome();
  if (gefunden) console.log(gefunden);
  process.exit(gefunden ? 0 : 1);
}

// The package lives in the user's folder, not beside this file: beside a link means inside the repo.
const MCP_BIN = path.join(
  os.homedir(), ".claude", "tools", "chrome-devtools-mcp",
  "node_modules", "chrome-devtools-mcp", "build", "src", "bin", "chrome-devtools-mcp.js",
);
if (!existsSync(MCP_BIN)) {
  console.error(`chrome-geteilt: ${MCP_BIN} is missing - run "install.ps1 -Chrome" in may-kit.`);
  process.exit(1);
}

async function chromeErreichbar() {
  try {
    const res = await fetch(`${BROWSER_URL}/json/version`, { signal: AbortSignal.timeout(1000) });
    return res.ok;
  } catch {
    return false;
  }
}

/** Starts the shared Chrome and waits for its port; a failure is only reported, the MCP server starts anyway. */
async function starteChrome() {
  const exe = findeChrome();
  if (!exe) {
    console.error("chrome-geteilt: Google Chrome not found - install it or set CHROME_GETEILT_EXE.");
    return;
  }
  // detached: Chrome outlives the session that started it. If a second session starts one at the same
  // time, Chrome hands the call over to the first instance.
  const chrome = spawn(
    exe,
    [
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${PROFIL}`,
      "--no-first-run",
      "--no-default-browser-check",
      // Several sessions share this Chrome, each in its own tab, and the window is often minimized or
      // behind others. Without these flags Chrome throttles timers, pauses rendering and stalls
      // screenshots in background tabs and hidden windows, so browser checks hang or time out.
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding",
      "about:blank",
    ],
    { detached: true, stdio: "ignore" },
  );
  let fehler = false;
  chrome.on("error", (e) => {
    fehler = true;
    console.error(`chrome-geteilt: cannot start ${exe}: ${e.message}`);
  });
  chrome.unref();
  for (let i = 0; i < 60 && !fehler; i++) {
    await new Promise((r) => setTimeout(r, 250));
    if (await chromeErreichbar()) return;
  }
  if (fehler) return;
  console.error(
    `chrome-geteilt: Chrome does not answer on ${BROWSER_URL}. Is another Chrome with the profile ${PROFIL} still running without the debug port? Then close that Chrome.`,
  );
}

if (!(await chromeErreichbar())) await starteChrome();

const mcp = spawn(process.execPath, [MCP_BIN, "--browserUrl", BROWSER_URL], { stdio: "inherit" });
mcp.on("exit", (code) => process.exit(code ?? 0));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => mcp.kill(signal));
