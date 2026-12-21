/**
 * Test of tools/verbrauch-analyse.cjs: subagent transcripts are read and priced, Haiku 5.5 has a price.
 * Run: node --test tools/tests/verbrauch-analyse.test.mjs
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const SKRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "verbrauch-analyse.cjs");
let tmp;
before(() => { tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kit-verbrauch-")); });
after(() => { fs.rmSync(tmp, { recursive: true, force: true }); });

const zeile = (o) => JSON.stringify(o) + "\n";
const antwort = (id, model, sidechain) => ({
  type: "assistant",
  isSidechain: sidechain,
  timestamp: new Date().toISOString(),
  message: { id, model, content: [{ type: "text", text: "ok" }], usage: { input_tokens: 10, output_tokens: 100, cache_read_input_tokens: 50000, cache_creation_input_tokens: 50000 } },
});

describe("verbrauch-analyse.cjs", () => {
  it("W7: reads <session>/subagents/*.jsonl as its own cost key and prices Haiku 5.5", () => {
    const proj = path.join(tmp, "projekt");
    fs.mkdirSync(path.join(proj, "sid1", "subagents"), { recursive: true });
    fs.writeFileSync(path.join(proj, "sid1.jsonl"), zeile(antwort("m1", "claude-opus-5-5", false)));
    fs.writeFileSync(path.join(proj, "sid1", "subagents", "agent-a.jsonl"), zeile(antwort("m2", "claude-haiku-5-5", true)));
    const r = spawnSync(process.execPath, [SKRIPT, proj, "14"], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /1 transcripts \+ 1 subagent transcripts/);
    assert.match(r.stdout, /haiku-5-5 \| subagent/);
    assert.match(r.stdout, /subagents: \d+\.\d %/);
    assert.doesNotMatch(r.stdout, /without a price/);
    assert.match(r.stdout, /opus-5-5 \| /);
    // the sub's first big cache write is no "session start"
    assert.match(r.stdout, /subagent start/);
  });

  it("a folder without subagents works as before", () => {
    const proj = path.join(tmp, "ohne");
    fs.mkdirSync(proj, { recursive: true });
    fs.writeFileSync(path.join(proj, "s.jsonl"), zeile(antwort("m3", "claude-sonnet-5-5", false)));
    const r = spawnSync(process.execPath, [SKRIPT, proj], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /1 transcripts \+ 0 subagent transcripts/);
  });
});
