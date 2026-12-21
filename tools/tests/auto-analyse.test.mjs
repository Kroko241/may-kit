/**
 * Test of tools/auto-analyse.cjs: transcripts are read line by line, CLAUDE_CONFIG_DIR is honoured.
 * Run: node --test tools/tests/auto-analyse.test.mjs
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const SKRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "auto-analyse.cjs");
let tmp;
before(() => { tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kit-auto-")); });
after(() => { fs.rmSync(tmp, { recursive: true, force: true }); });

const lauf = (args, env = {}) =>
  spawnSync(process.execPath, [SKRIPT, ...args], { encoding: "utf8", env: { ...process.env, ...env } });

describe("auto-analyse.cjs", () => {
  it("W17: transkripte reads an answer with a compact hint and the panel's prompt after it", () => {
    const root = path.join(tmp, "projects");
    const proj = path.join(root, "p1");
    fs.mkdirSync(proj, { recursive: true });
    const zeit = new Date().toISOString();
    const zeilen = [
      { type: "assistant", timestamp: zeit, message: { content: [{ type: "text", text: "Fertig.\n\n**Compact now:** Stufe fertig." }] } },
      { type: "user", timestamp: new Date(Date.now() + 2000).toISOString(), origin: { kind: "plugin", name: "may-kit-panel" }, message: { content: "weiter" } },
      "kein json",
      { type: "user", isSidechain: true, timestamp: zeit, message: { content: "ignoriert" } },
    ];
    fs.writeFileSync(path.join(proj, "s.jsonl"), zeilen.map((z) => (typeof z === "string" ? z : JSON.stringify(z))).join("\n") + "\n");
    const r = lauf(["transkripte", root, "2020-01-01"]);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /compact \| auto\/panel/);
  });

  it("W20: protokoll reads the store under CLAUDE_CONFIG_DIR", () => {
    const cfg = path.join(tmp, "cfg");
    const store = path.join(cfg, "plugins", "store");
    fs.mkdirSync(store, { recursive: true });
    fs.writeFileSync(
      path.join(store, "may-kit-panel_x.json"),
      JSON.stringify({ autoProtokoll: [{ at: Date.now(), sitzung: "s1", version: "0.20.0", art: "compact", grund: "test" }] }),
    );
    const r = lauf(["protokoll"], { CLAUDE_CONFIG_DIR: cfg });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /1 entries/);
  });

  it("an unknown mode ends with usage and exit 2", () => {
    assert.equal(lauf(["gibtsnicht"]).status, 2);
  });
});
