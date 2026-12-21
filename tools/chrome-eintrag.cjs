// Tells install.ps1 whose the user-scope MCP server "chrome-devtools" is. Usage: node chrome-eintrag.cjs <link path>
// Prints "missing", "ours" (runs exactly <link path>), "stale" (runs a file of the same name elsewhere: another
// user's path, another clone) or "other" (anything else).
// It reads the config file itself, because `claude mcp get` starts the server (and with it a Chrome) as a
// health check, and PowerShell 5.1 cannot parse the file. It prints that one word and never a value from the
// file, which can hold tokens of other servers; a file it cannot read ends with exit 1 and a fixed message.
const fs = require("fs");
const os = require("os");
const path = require("path");

const erwartet = process.argv[2] ? norm(process.argv[2]) : null;
const file = path.join(process.env.CLAUDE_CONFIG_DIR || os.homedir(), ".claude.json");

function norm(p) {
  const r = path.resolve(String(p));
  return process.platform === "win32" ? r.toLowerCase() : r;
}

let server;
try {
  if (fs.existsSync(file)) {
    const roh = fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
    if (roh.trim()) server = JSON.parse(roh).mcpServers?.["chrome-devtools"]; // an empty file: no entry
  }
} catch {
  console.error(`chrome-eintrag: cannot read ${file}`);
  process.exit(1);
}

if (!server) console.log("missing");
else {
  const teile = [server.command, ...(server.args || [])];
  const gleichnamig = teile.filter((t) => /(^|[\\/])chrome-geteilt\.mjs$/.test(String(t)));
  console.log(!gleichnamig.length ? "other" : erwartet && gleichnamig.some((t) => norm(t) === erwartet) ? "ours" : "stale");
}
