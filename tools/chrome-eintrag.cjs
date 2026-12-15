// Tells install.ps1 whose the user-scope MCP server "chrome-devtools" is: prints "missing", "ours" or "other".
// It reads the config file itself, because `claude mcp get` starts the server (and with it a Chrome) as a
// health check, and PowerShell 5.1 cannot parse the file. It prints that one word and never a value from the
// file, which can hold tokens of other servers; a file it cannot read ends with exit 1 and a fixed message.
const fs = require("fs");
const os = require("os");
const path = require("path");

const file = path.join(process.env.CLAUDE_CONFIG_DIR || os.homedir(), ".claude.json");

let server;
try {
  if (fs.existsSync(file)) server = JSON.parse(fs.readFileSync(file, "utf8")).mcpServers?.["chrome-devtools"];
} catch {
  console.error(`chrome-eintrag: cannot read ${file}`);
  process.exit(1);
}

if (!server) console.log("missing");
else {
  const teile = [server.command, ...(server.args || [])];
  console.log(teile.some((t) => String(t).endsWith("chrome-geteilt.mjs")) ? "ours" : "other");
}
