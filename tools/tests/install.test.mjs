/**
 * Tests of install.ps1 on Windows, run like the panel runs it (powershell.exe -File, stdio as pipes) with
 * USERPROFILE pointing into a temp folder. Skipped elsewhere, and where the process may not make symlinks.
 * Run: node --test tools/tests/install.test.mjs
 * Never touches the real ~/.claude: every case gets its own USERPROFILE, and a guard checks it.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const INSTALL = path.join(REPO, "install.ps1");
const WINDOWS = process.platform === "win32";
let tmp;
let n = 0;
let linkOk = false;

before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kit-install-"));
  if (!WINDOWS) return;
  try {
    fs.symlinkSync(INSTALL, path.join(tmp, "probe-link"));
    linkOk = true;
  } catch { /* no right to make symlinks */ }
});
after(() => { fs.rmSync(tmp, { recursive: true, force: true }); });

function neuesHeim() {
  const heim = path.join(tmp, `h${++n}`);
  fs.mkdirSync(heim, { recursive: true });
  return heim;
}

function laufe(heim, extraEnv = {}, args = []) {
  const env = { ...process.env, USERPROFILE: heim, HOME: heim, ...extraEnv };
  delete env.CLAUDE_CONFIG_DIR;
  for (const [k, v] of Object.entries(extraEnv)) if (v === undefined) delete env[k]; else env[k] = v;
  assert.notEqual(env.USERPROFILE, os.homedir(), "the test must never run against the real profile");
  return new Promise((resolve) => {
    const p = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", INSTALL, ...args], {
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    p.stdout.on("data", (c) => (stdout += c));
    p.stderr.on("data", (c) => (stderr += c));
    p.on("close", (code) => resolve({ code, stdout, stderr }));
  });
}

const opts = { skip: !WINDOWS ? "Windows only" : undefined, timeout: 120_000 };

describe("install.ps1", () => {
  it("fresh profile: links, settings, no chrome, no probe link left", opts, async (t) => {
    if (!linkOk) return t.skip("no right to make symlinks");
    const heim = neuesHeim();
    const r = await laufe(heim);
    assert.equal(r.code, 0, r.stdout + r.stderr);
    const claude = path.join(heim, ".claude");
    assert.ok(fs.lstatSync(path.join(claude, "CLAUDE.md")).isSymbolicLink());
    assert.ok(fs.lstatSync(path.join(claude, "output-styles")).isSymbolicLink());
    const cfg = JSON.parse(fs.readFileSync(path.join(claude, "settings.json"), "utf8"));
    assert.equal(cfg.outputStyle, "ChatGPT"); // Phil's fork: his style
    assert.match(cfg.env.CLAUDE_CODE_PLUGIN_DIRS, /may-kit-panel/);
    assert.match(cfg.env.CLAUDE_CODE_PLUGIN_DIRS, /may-kit-sperren/);
    assert.match(r.stdout, /skipped {3}chrome/);
    assert.deepEqual(fs.readdirSync(claude).filter((x) => x.includes("probe")), []);
  });

  it("second run: already pointing here, no new backup", opts, async (t) => {
    if (!linkOk) return t.skip("no right to make symlinks");
    const heim = neuesHeim();
    assert.equal((await laufe(heim)).code, 0);
    const vorher = fs.readdirSync(path.join(heim, ".claude")).filter((x) => x.includes(".bak-")).length;
    const r = await laufe(heim);
    assert.equal(r.code, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /ok {8}CLAUDE\.md \(already points here\)/);
    assert.equal(fs.readdirSync(path.join(heim, ".claude")).filter((x) => x.includes(".bak-")).length, vorher);
  });

  it("a broken .claude.json does not stop the install", opts, async (t) => {
    if (!linkOk) return t.skip("no right to make symlinks");
    const heim = neuesHeim();
    fs.writeFileSync(path.join(heim, ".claude.json"), "{kaputt");
    const r = await laufe(heim);
    assert.equal(r.code, 0, r.stdout + r.stderr);
  });

  it("W20: CLAUDE_CONFIG_DIR is the target", opts, async (t) => {
    if (!linkOk) return t.skip("no right to make symlinks");
    const heim = neuesHeim();
    const cfg = path.join(heim, "cfg");
    const r = await laufe(heim, { CLAUDE_CONFIG_DIR: cfg });
    assert.equal(r.code, 0, r.stdout + r.stderr);
    assert.ok(fs.lstatSync(path.join(cfg, "CLAUDE.md")).isSymbolicLink());
    assert.ok(!fs.existsSync(path.join(heim, ".claude", "CLAUDE.md")));
  });

  it("W1: a failed package install ends with exit 3, the old package and no .neu folder stay", opts, async (t) => {
    if (!linkOk) return t.skip("no right to make symlinks");
    const heim = neuesHeim();
    const claude = path.join(heim, ".claude");
    const pkg = path.join(claude, "tools", "chrome-devtools-mcp", "node_modules", "chrome-devtools-mcp");
    fs.mkdirSync(pkg, { recursive: true });
    fs.writeFileSync(path.join(pkg, "package.json"), JSON.stringify({ version: "0.0.1" }));
    fs.writeFileSync(path.join(pkg, "marker.txt"), "alt");
    fs.writeFileSync(
      path.join(heim, ".claude.json"),
      JSON.stringify({ mcpServers: { "chrome-devtools": { command: "node", args: [path.join(claude, "tools", "chrome-geteilt.mjs")] } } }),
    );
    const r = await laufe(heim, {
      npm_config_registry: "http://127.0.0.1:9/",
      npm_config_fetch_retries: "0",
      npm_config_fetch_timeout: "3000",
      npm_config_cache: path.join(heim, "npm-cache"),
    });
    assert.equal(r.code, 3, r.stdout + r.stderr);
    assert.match(r.stderr, /chrome not updated/);
    assert.ok(fs.existsSync(path.join(pkg, "marker.txt")), "the installed package must stay");
    assert.deepEqual(fs.readdirSync(path.join(claude, "tools")).filter((x) => /\.(neu|alt)-/.test(x)), []);
  });

  it("a failed install with the package missing keeps the .alt folder of a cut-off swap", opts, async (t) => {
    if (!linkOk) return t.skip("no right to make symlinks");
    const heim = neuesHeim();
    const claude = path.join(heim, ".claude");
    const rest = path.join(claude, "tools", "chrome-devtools-mcp.alt-2026-01-01-000000");
    fs.mkdirSync(rest, { recursive: true });
    fs.writeFileSync(path.join(rest, "marker.txt"), "alt");
    fs.writeFileSync(
      path.join(heim, ".claude.json"),
      JSON.stringify({ mcpServers: { "chrome-devtools": { command: "node", args: [path.join(claude, "tools", "chrome-geteilt.mjs")] } } }),
    );
    const r = await laufe(heim, {
      npm_config_registry: "http://127.0.0.1:9/",
      npm_config_fetch_retries: "0",
      npm_config_fetch_timeout: "3000",
      npm_config_cache: path.join(heim, "npm-cache"),
    });
    assert.equal(r.code, 3, r.stdout + r.stderr);
    assert.ok(fs.existsSync(path.join(rest, "marker.txt")), "the only copy must stay");
  });
});
