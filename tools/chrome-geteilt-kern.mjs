/**
 * Core of chrome-geteilt.mjs: closes the tabs of a session when it ends, lets only one session at a
 * time measure (trace, screencast, lighthouse) in the shared Chrome, and refuses a pageId that this session
 * did not open (it works only in tabs of its own).
 *
 * Everything here is free of side effects on import, so node --test can load it. The wrapper
 * chrome-geteilt.mjs wires it to the real process (stdin, stdout, the chrome-devtools-mcp child).
 *
 * State, per machine, in the folder `ordner` (default ~/.claude/tools):
 *   chrome-geteilt.lock            short lock around new_page: "<pid> <ms>"
 *   chrome-geteilt-fokus.lock      measurement lock: JSON {pid, seit, werkzeug}
 *   chrome-geteilt-tabs/<pid>-<kennung>.json  tabs a session opened: {pid, port, kennung, ziele}; the proxy
 *                                  touches it every minute (a sign of life), so a reused pid with an old file
 *                                  does not hide a dead session. Files of older proxies are <pid>.json.
 *
 * Rules that must hold (plan docs/plans/2026-12-15-chrome-geteilt.md, Teil 2):
 *   - stdout carries only whole JSON-RPC lines.
 *   - Only tabs that the diff under the lock attributes to this session are closed; ambiguous = none.
 *   - The last page is never closed (Chrome would quit), Chrome is never ended.
 *   - Every lock ages out and checks the PID of its holder: nobody blocks forever.
 *   - An error in this logic must never break the MCP stream: forward the line unchanged.
 *
 * Write to stderr only (or the log function): stdout belongs to the MCP protocol.
 */
import fs from "node:fs";
import path from "node:path";
import { StringDecoder } from "node:string_decoder";

const HTTP_MS = 2000;
const FOKUS_ALT_MS = 30 * 60 * 1000;
const NEU_ABLAUF_MS = 120 * 1000;
/** A url of the new tab that does not match the answer is read a second time after this long. */
const URL_NACHLESE_MS = 200;
const FOKUS_ABLAUF_MS = 15 * 60 * 1000;
/** A measurement call the client cancelled lets go of the lock after this long. */
const ABBRUCH_FOKUS_MS = 120 * 1000;
/** How long new_page waits for the lock of another new_page before it goes on without it (strict attribution). */
const NEU_WARTE_MS = 10_000;
const ALT_REGISTER_MS = 7 * 24 * 3600 * 1000;
const LEBENSZEICHEN_MS = 60 * 1000;
const LEBENSZEICHEN_ALT_MS = 5 * 60 * 1000;

/** Tools that need the whole browser: value = the tool that ends the measurement (null = just the call). */
const FOKUS_WERKZEUGE = {
  // autoStop defaults to true in chrome-devtools-mcp 1.12.0: only an explicit false keeps the trace running.
  performance_start_trace: (args) => (args?.autoStop === false ? "performance_stop_trace" : null),
  screencast_start: () => "screencast_stop",
  lighthouse_audit: () => null,
};
const STOPP_WERKZEUGE = new Set(["performance_stop_trace", "screencast_stop"]);

/** The three files of the state folder. */
export function dateien(ordner) {
  return {
    sperre: path.join(ordner, "chrome-geteilt.lock"),
    fokus: path.join(ordner, "chrome-geteilt-fokus.lock"),
    tabs: path.join(ordner, "chrome-geteilt-tabs"),
  };
}

const pause = (ms, abloesen = false) =>
  new Promise((r) => {
    const t = setTimeout(r, ms);
    if (abloesen) t.unref();
  });

/**
 * Splits a byte stream into lines at "\n". Returns `(chunk) => void`. A multibyte character cut by a chunk
 * border stays whole (StringDecoder). The text of a chunk is searched once, so a 5 MB line costs no more
 * than its length. `beiFehler(e)` gets an exception of `beiZeile`; the other lines still arrive.
 */
export function zeilenTeiler(beiZeile, beiFehler = () => {}) {
  const decoder = new StringDecoder("utf8");
  let rest = "";
  return (chunk) => {
    const text = typeof chunk === "string" ? chunk : decoder.write(chunk);
    let von = 0;
    for (let i = text.indexOf("\n", von); i >= 0; i = text.indexOf("\n", von)) {
      const zeile = rest + text.slice(von, i);
      rest = "";
      von = i + 1;
      try {
        beiZeile(zeile);
      } catch (e) {
        beiFehler(e);
      }
    }
    rest += text.slice(von);
  };
}

async function anfrage(port, pfad, methode = "GET") {
  try {
    const res = await fetch(`http://127.0.0.1:${port}${pfad}`, { method: methode, signal: AbortSignal.timeout(HTTP_MS) });
    await res.arrayBuffer().catch(() => {});
    return { ok: res.ok, status: res.status };
  } catch {
    return null;
  }
}

/** The page targets of the Chrome on `port`; `null` if it does not answer. */
export async function holeSeiten(port) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(HTTP_MS) });
    if (!res.ok) return null;
    const liste = await res.json();
    if (!Array.isArray(liste)) return null;
    return liste.filter((p) => p && p.type === "page" && typeof p.id === "string");
  } catch {
    return null;
  }
}

function ursprungPfad(url) {
  try {
    const u = new URL(url);
    return u.origin + u.pathname;
  } catch {
    return String(url);
  }
}

/**
 * The tab ids this session opened: the pages in `nachher` whose id is not in `vorher`. Exactly one → it.
 * Several → only the one that has the url (or origin + path) that was asked for. Anything else → [] — a tab
 * that cannot be attributed is never closed. `streng`: a lone new tab counts only with the asked-for url too.
 */
export function neueTabs(vorher, nachher, url, { streng = false } = {}) {
  if (!Array.isArray(vorher) || !Array.isArray(nachher)) return [];
  const alt = new Set(vorher.map((p) => p.id));
  const neu = nachher.filter((p) => !alt.has(p.id));
  // streng: the call failed or ran without the lock, so a lone new tab may be a foreign popup. Then only
  // a tab with the url that was asked for counts.
  if (!streng && neu.length === 1) return [neu[0].id];
  if (neu.length === 0 || typeof url !== "string" || !url) return [];
  const gleich = neu.filter((p) => p.url === url || ursprungPfad(p.url) === ursprungPfad(url));
  return gleich.length === 1 ? [gleich[0].id] : [];
}

/**
 * Closes the tabs `ids` that are still open. Before the last page would go, one about:blank is opened:
 * Chrome ends with its last window. Errors and 404 (already closed) are ignored. Returns the closed ids.
 * With `sperre` (the lock file of new_page) the check and the closing run under that lock: two sessions
 * that end at the same moment must not both see "two pages left" and both close one.
 */
export async function schliesseTabs(port, ids, opts = {}) {
  return (await schliesseTabsGenau(port, ids, opts)).geschlossen;
}

/**
 * Like schliesseTabs, but says what stayed: `{ geschlossen, offen }`. `offen` holds the ids that are still
 * open and did not go (Chrome refused, or no replacement page could be opened); if Chrome does not answer at
 * all, every id. An id that is gone already is in neither list.
 */
export async function schliesseTabsGenau(port, ids, { sperre = null, pid = process.pid } = {}) {
  if (!Array.isArray(ids) || ids.length === 0) return { geschlossen: [], offen: [] };
  const freigabe = sperre ? await nimmSperre(sperre, { warteMs: 3000, pid }) : null;
  try {
    return await schliesseUnterSperre(port, ids);
  } finally {
    if (freigabe) freigabe();
  }
}

async function schliesseUnterSperre(port, ids) {
  const seiten = await holeSeiten(port);
  if (!seiten) return { geschlossen: [], offen: [...new Set(ids)] };
  const offen = new Set(seiten.map((p) => p.id));
  const zu = [...new Set(ids)].filter((id) => offen.has(id));
  if (zu.length === 0) return { geschlossen: [], offen: [] };
  if (seiten.length - zu.length < 1) {
    const neu = await anfrage(port, "/json/new?about:blank", "PUT");
    // Without a replacement page nothing is closed: better a tab too many than Chrome gone.
    if (!neu || !neu.ok) return { geschlossen: [], offen: zu };
  }
  const geschlossen = [];
  const blieb = [];
  for (const id of zu) {
    const antwort = await anfrage(port, `/json/close/${encodeURIComponent(id)}`);
    if (antwort && antwort.ok) geschlossen.push(id);
    else if (!antwort || antwort.status !== 404) blieb.push(id); // 404: closed in the meantime
  }
  return { geschlossen, offen: blieb };
}

/** Is the process alive? EPERM means it exists but belongs to someone else. */
export function istLebendig(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === "EPERM";
  }
}

function liesSperre(datei) {
  try {
    const roh = fs.readFileSync(datei, "utf8");
    const m = /^(\d+) (\d+)/.exec(roh);
    return { roh, pid: m ? Number(m[1]) : null, ms: m ? Number(m[2]) : null };
  } catch {
    return null;
  }
}

/** Removes a lock whose holder is dead or too old; true if the lock is gone (removed or never there). */
function raeumeAlteSperre(datei, altMs) {
  const stand = liesSperre(datei);
  if (!stand) return true;
  let alt;
  if (stand.pid !== null) {
    alt = !istLebendig(stand.pid) || Date.now() - stand.ms > altMs;
  } else {
    // Empty or foreign content: the writer may be in between, so only age decides.
    try {
      alt = Date.now() - fs.statSync(datei).mtimeMs > altMs;
    } catch {
      return true;
    }
  }
  if (!alt) return false;
  return entferneVeraltet(datei, stand.roh);
}

/**
 * Removes `datei` only if it still holds `roh`. The file is first moved to a name of our own (atomic, so only
 * one of several waiters gets it) and looked at there: if it turns out to be somebody's fresh lock, it goes
 * back. Returns true if the stale file is gone.
 */
function entferneVeraltet(datei, roh) {
  const weg = `${datei}.alt-${process.pid}-${Math.random().toString(36).slice(2)}`;
  try {
    fs.renameSync(datei, weg);
  } catch (e) {
    return e.code === "ENOENT";
  }
  let gleich = false;
  try {
    gleich = fs.readFileSync(weg, "utf8") === roh;
    if (!gleich) {
      try {
        fs.linkSync(weg, datei);
      } catch {
        /* a newer lock is there already: this one is lost, its owner will notice at the release */
      }
    }
  } catch {
    /* gone */
  } finally {
    try {
      fs.unlinkSync(weg);
    } catch {
      /* gone */
    }
  }
  return gleich;
}

/**
 * Takes the lock file `datei` (created with "wx"), waits up to `warteMs`. Returns a release function, or
 * `null` after the time limit or if the file cannot be created at all: then go on without the lock.
 * The release removes the file only if it still holds our own content.
 */
export async function nimmSperre(datei, { warteMs = 60000, altMs = 120000, takt = 100, pid = process.pid } = {}) {
  try {
    fs.mkdirSync(path.dirname(datei), { recursive: true });
  } catch {
    /* the open below reports it */
  }
  const inhalt = `${pid} ${Date.now()}`;
  const ende = Date.now() + warteMs;
  for (;;) {
    try {
      const fd = fs.openSync(datei, "wx");
      try {
        fs.writeSync(fd, inhalt);
      } finally {
        fs.closeSync(fd);
      }
      return () => {
        try {
          if (fs.readFileSync(datei, "utf8") === inhalt) fs.unlinkSync(datei);
        } catch {
          /* already gone */
        }
      };
    } catch (e) {
      if (e.code !== "EEXIST") return null;
    }
    if (raeumeAlteSperre(datei, altMs)) continue;
    if (Date.now() >= ende) return null;
    await pause(takt);
  }
}

function registerName(pid, kennung) {
  return kennung ? `${pid}-${kennung}.json` : `${pid}.json`;
}

/** Writes the tabs of session `pid` (all of them, replacing the file), atomically. */
export function registriere(ordner, port, ids, pid = process.pid, kennung = null) {
  const ziel = path.join(dateien(ordner).tabs, registerName(pid, kennung));
  fs.mkdirSync(path.dirname(ziel), { recursive: true });
  schreibeRegister(ziel, { pid, port, kennung, ziele: [...ids] });
}

function schreibeRegister(ziel, eintrag) {
  const tmp = `${ziel}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(eintrag));
  fs.renameSync(tmp, ziel);
}

/** Removes the register file of session `pid`. */
export function vergiss(ordner, pid = process.pid, kennung = null) {
  try {
    fs.unlinkSync(path.join(dateien(ordner).tabs, registerName(pid, kennung)));
  } catch {
    /* none */
  }
}

/** Renews the modification time of the register file: the sign of life that a session still runs. */
export function beruehre(ordner, pid = process.pid, kennung = null) {
  try {
    const jetzt = new Date();
    fs.utimesSync(path.join(dateien(ordner).tabs, registerName(pid, kennung)), jetzt, jetzt);
  } catch {
    /* no file (yet) */
  }
}

/**
 * Closes the tabs of sessions that died without cleaning up (killed, crashed) and deletes their register
 * files; a file with tabs that did not close keeps those, for the next start. Living sessions and our own stay. A session counts as dead when its pid is gone, or when its
 * file carries a `kennung` and has had no sign of life for 5 minutes (the pid may have been reused). Our own
 * file is the one named `<eigenePid>-<eigeneKennung>.json` (without a kennung: any file of our pid). A file
 * whose Chrome does not answer stays for a week, in case Chrome is only busy. Returns the pids that were cleaned.
 */
export async function aufraeumen(ordner, port, eigenePid = process.pid, eigeneKennung = null) {
  const ordnerTabs = dateien(ordner).tabs;
  let namen;
  try {
    namen = fs.readdirSync(ordnerTabs).filter((n) => /^\d+(-[a-z0-9]+)?\.json$/.test(n));
  } catch {
    return [];
  }
  const bereinigt = [];
  for (const name of namen) {
    const datei = path.join(ordnerTabs, name);
    let eintrag;
    try {
      eintrag = JSON.parse(fs.readFileSync(datei, "utf8"));
    } catch {
      continue;
    }
    if (!eintrag || !Number.isInteger(eintrag.pid)) continue;
    const eigen = eigeneKennung ? name === registerName(eigenePid, eigeneKennung) : eintrag.pid === eigenePid;
    if (eigen) continue;
    if (istLebendig(eintrag.pid)) {
      let verstummt = false;
      try {
        verstummt = Boolean(eintrag.kennung) && Date.now() - fs.statSync(datei).mtimeMs > LEBENSZEICHEN_ALT_MS;
      } catch {
        /* gone */
      }
      if (!verstummt) continue;
    }
    const ziel = Number.isInteger(eintrag.port) ? eintrag.port : port;
    const seiten = await holeSeiten(ziel);
    if (seiten === null) {
      let alt = false;
      try {
        alt = Date.now() - fs.statSync(datei).mtimeMs > ALT_REGISTER_MS;
      } catch {
        /* gone */
      }
      if (!alt) continue;
    } else {
      const { offen } = await schliesseTabsGenau(ziel, Array.isArray(eintrag.ziele) ? eintrag.ziele : [], {
        sperre: dateien(ordner).sperre,
        pid: eigenePid,
      });
      if (offen.length) {
        try {
          // The old modification time stays: a fresh one would count as a sign of life of that session.
          const { atime, mtime } = fs.statSync(datei);
          schreibeRegister(datei, { ...eintrag, ziele: offen });
          fs.utimesSync(datei, atime, mtime);
        } catch {
          /* the file stays as it was */
        }
        continue;
      }
    }
    try {
      fs.unlinkSync(datei);
    } catch {
      /* gone */
    }
    bereinigt.push(eintrag.pid);
  }
  return bereinigt;
}

function liesFokus(datei) {
  try {
    const d = JSON.parse(fs.readFileSync(datei, "utf8"));
    if (d && Number.isInteger(d.pid) && typeof d.seit === "number") return d;
  } catch {
    /* none or garbage */
  }
  return null;
}

/** "frei" | "eigen" | {fremd: {werkzeug, seit}}. A lock of a dead process or older than 30 min counts as free. */
export function fokusPruefen(datei, { pid = process.pid, jetzt = Date.now(), altMs = FOKUS_ALT_MS } = {}) {
  const d = liesFokus(datei);
  if (!d) return "frei";
  if (d.pid === pid) return "eigen";
  if (!istLebendig(d.pid) || jetzt - d.seit > altMs) return "frei";
  return { fremd: { werkzeug: d.werkzeug, seit: d.seit } };
}

/** Creates `datei` with `inhalt` only if it does not exist, and never visible half-written (tmp + link). */
function exklusivSchreiben(datei, inhalt) {
  const tmp = `${datei}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  try {
    fs.mkdirSync(path.dirname(datei), { recursive: true });
    fs.writeFileSync(tmp, inhalt);
    try {
      fs.linkSync(tmp, datei);
      return true;
    } catch (e) {
      if (e.code === "EEXIST") return false;
      // A file system without hard links: the plain exclusive create (the window of a half-read file is tiny).
      try {
        fs.writeFileSync(datei, inhalt, { flag: "wx" });
        return true;
      } catch {
        return false;
      }
    }
  } catch {
    return false;
  } finally {
    try {
      fs.unlinkSync(tmp);
    } catch {
      /* gone */
    }
  }
}

/**
 * Takes the measurement lock. `true` if it is ours now (or was), else `{fremd: {werkzeug, seit}}`. The
 * check and the creation are one step: two sessions cannot both get it.
 */
export function fokusNehmen(datei, werkzeug, { pid = process.pid, jetzt = Date.now(), altMs = FOKUS_ALT_MS } = {}) {
  for (let versuch = 0; versuch < 3; versuch++) {
    const stand = fokusPruefen(datei, { pid, jetzt, altMs });
    if (stand === "eigen") return true;
    if (typeof stand === "object") return stand;
    // Free: a leftover of a dead or old session may still be lying there.
    let roh = null;
    try {
      roh = fs.readFileSync(datei, "utf8");
    } catch {
      /* nothing there */
    }
    if (roh !== null) entferneVeraltet(datei, roh);
    if (exklusivSchreiben(datei, JSON.stringify({ pid, seit: jetzt, werkzeug }))) return true;
  }
  const d = liesFokus(datei);
  return { fremd: { werkzeug: d?.werkzeug ?? "unbekannt", seit: d?.seit ?? jetzt } };
}

/** Gives the measurement lock back; a lock that belongs to someone else stays. */
export function fokusAbgeben(datei, pid = process.pid) {
  const d = liesFokus(datei);
  if (!d || d.pid !== pid) return;
  try {
    fs.unlinkSync(datei);
  } catch {
    /* gone */
  }
}

/**
 * What an answer of chrome-devtools-mcp (1.12.0) says about page ids: `{ ausgewaehlt, neuVerbunden }`.
 * The text of all text parts is read as lines: `## Pages` lists `<id>: <title> (<url>)` with ` [selected]` on the
 * selected one, and a first line "Note: the browser was restarted or reconnected" says that every page id is void.
 * The text can contain text of a page (a dialog message, a title), so it is never trusted by itself: more than
 * one `[selected]` line anywhere in it means it was tampered with (or is unclear) and yields no `ausgewaehlt`.
 * Only the answer of `new_page` ever adds an id to the own list, and only with `pruefung`
 * `{ url, title, hoechste }` (the new tab as Chrome itself lists it, and the highest page id seen so far),
 * which then also demands: in the last `## Pages` block the selected line is `<id>: <title> (<url>)` or
 * `<id>: <url>` and names exactly the new tab's url, Chrome's title of the tab has no line break, and the selected
 * id is higher than every other id of the block and than every id seen before (chrome-devtools-mcp numbers pages
 * with one counter that only grows: McpContext.js `nextPageId++`). Other lines that are no page line (a foreign tab
 * with an empty url or a `data:` url with blanks) are skipped, a page number they start with still counts; such a
 * line with `[selected]` in it makes the list void.
 * Returns `hoechste` too: the highest id of the checked block; `andereUrl: true` when only the url did not match.
 */
export function seitenIdsAus(antwort, pruefung = null) {
  const leer = { ausgewaehlt: null, neuVerbunden: false, hoechste: null };
  const teile = antwort?.result?.content;
  if (!Array.isArray(teile)) return leer;
  const text = teile.filter((t) => t && t.type === "text" && typeof t.text === "string").map((t) => t.text).join("\n");
  if (!text) return leer;
  const gewaehlt = text.split("\n").flatMap((z) => {
    const m = /^(\d+): .* \[selected\](?: isolatedContext=\S+)?$/.exec(z);
    return m ? [Number(m[1])] : [];
  });
  const neuVerbunden = text.startsWith("Note: the browser was restarted or reconnected");
  if (gewaehlt.length !== 1) return { ...leer, neuVerbunden };
  if (!pruefung) return { ausgewaehlt: gewaehlt[0], neuVerbunden, hoechste: null };
  const geprueft = strengePagesListe(text, pruefung);
  return {
    ausgewaehlt: geprueft?.ausgewaehlt ?? null,
    neuVerbunden,
    hoechste: geprueft?.hoechste ?? null,
    ...(geprueft?.andereUrl ? { andereUrl: true } : {}),
  };
}

const URL_MUSTER = "[A-Za-z][A-Za-z0-9+.-]*:\\S*";
const NUR_URL = new RegExp(`^${URL_MUSTER}$`);
const TITEL_URL = new RegExp(`^(.*) \\((${URL_MUSTER})\\)$`);

/** One line of a `## Pages` block: `{ id, url, gewaehlt }`, or null if it is none (see seitenIdsAus). */
function seitenZeile(z) {
  const m = /^(\d+): (.*?)( \[selected\])?(?: isolatedContext=\S+)?$/.exec(z);
  if (!m) return null;
  const url = NUR_URL.test(m[2]) ? m[2] : TITEL_URL.exec(m[2])?.[2];
  return url ? { id: Number(m[1]), url, gewaehlt: Boolean(m[3]) } : null;
}

function strengePagesListe(text, { url, title = "", hoechste = 0 }) {
  if (typeof url !== "string" || /[\r\n]/.test(String(title))) return null;
  const zeilen = text.split("\n");
  const kopf = zeilen.lastIndexOf("## Pages");
  if (kopf < 0) return null;
  const block = [];
  /** Page numbers of skipped lines: they still count for "the selected id is the highest". */
  const uebergangen = [];
  for (let i = kopf + 1; i < zeilen.length && !zeilen[i].startsWith("## "); i++) {
    if (zeilen[i] === "") continue;
    const z = seitenZeile(zeilen[i]);
    if (z) {
      block.push(z);
      continue;
    }
    if (zeilen[i].includes("[selected]")) return null;
    const nummer = /^(\d+):/.exec(zeilen[i]);
    if (nummer) uebergangen.push(Number(nummer[1]));
  }
  const gewaehlt = block.filter((z) => z.gewaehlt);
  if (gewaehlt.length !== 1) return null;
  if (gewaehlt[0].url !== url) return { andereUrl: true };
  const rest = [...block.filter((z) => !z.gewaehlt).map((z) => z.id), ...uebergangen];
  const id = gewaehlt[0].id;
  if (id <= Math.max(hoechste, 0, ...rest)) return null;
  return { ausgewaehlt: id, hoechste: id };
}

/**
 * The rules for sessions that use this shared Chrome, as the MCP server's `instructions` (they came from
 * CLAUDE.md §7 until 2026-12-21). Only sessions where this server runs get them. English, short.
 */
export function anweisungen({ port, profil }) {
  return [
    `Shared Chrome (may-kit tools/chrome-geteilt.mjs): all Claude sessions on this machine drive this one Chrome (port ${port}, profile ${profil}). It is logged in with the person's accounts, and every session in every repository can use them.`,
    "- Work only in a tab of your own: open it with new_page and pass its pageId to every page tool. Never select, operate or close another tab (list_pages shows them all); the proxy refuses a pageId this session did not open. A tab that an action in your tab opened is not yours: open its URL again with new_page. Close your tab at the end with close_page; a forgotten one closes when the session ends (chat or window closed; /clear and /compact keep it).",
    '- Measuring (performance_start_trace, screencast_start, lighthouse_audit) needs the whole browser: while another session measures, the call is answered with "Browser belegt" and not run; try later or go on without it. A trace with autoStop: false and a screencast hold the lock until performance_stop_trace / screencast_stop: always end them.',
    "- resize_page is refused (it resizes the window of every tab): use emulate with viewport, which changes your tab only.",
    "- Don't log out or switch accounts; the login belongs to all sessions.",
    "- If Chrome doesn't answer, usually another Chrome with the same profile but no debug port is still running: ask the person to close it, don't kill it.",
  ].join("\n");
}

/** The `initialize` answer with `text` added to its `instructions` (after the server's own, if any); anything else unchanged. */
export function mitAnweisungen(antwort, text) {
  const result = antwort?.result;
  if (!result || typeof result !== "object" || Array.isArray(result)) return antwort;
  const vorhanden = typeof result.instructions === "string" ? result.instructions.trim() : "";
  return { ...antwort, result: { ...result, instructions: (vorhanden ? vorhanden + "\n\n" : "") + text } };
}

function fremderTabText(pageId) {
  return (
    `Tab ${pageId} gehört nicht dieser Sitzung (der Proxy kennt nur Tabs, die sie mit new_page geöffnet hat). ` +
    "Mit new_page einen eigenen Tab öffnen (auch für einen Tab, den eine Aktion geöffnet hat: dieselbe URL) und dessen " +
    "pageId nutzen; fremde Tabs gehören anderen Sitzungen oder dem Menschen."
  );
}

const RESIZE_TEXT =
  "resize_page ändert das Fenster aller Tabs und ist hier gesperrt. Für eine andere Größe emulate mit viewport nutzen " +
  '(z. B. "1280x800x1"); das gilt nur für den eigenen Tab.';

function belegtText(fremd) {
  const uhr = new Date(fremd.seit).toTimeString().slice(0, 5);
  return (
    `Browser belegt: Eine andere Session misst gerade (${fremd.werkzeug} seit ${uhr}). ` +
    "Später erneut versuchen, oder ohne Messung weiterarbeiten."
  );
}

/**
 * The proxy between the MCP client (`ein`/`aus`: Claude Code's stdin and stdout) and chrome-devtools-mcp
 * (`kind`: the spawned child with stdin and stdout pipes). Lines go through unchanged, except:
 *   - `new_page`: taken under a lock, with a before and after list of the pages, to find out which tab is ours;
 *   - a measurement tool while another session measures: answered here with "Browser belegt", not forwarded;
 *   - a call with a `pageId` this session did not open, and `resize_page`: answered here with an error.
 * When the session ends (stdin closed, child gone, signal, parent dead) the own tabs are closed.
 *
 * Options: `kind`, `ein`, `aus`, `port`, `ordner`; `pid` (for tests), `beiEnde(code)` (default process.exit),
 * `protokoll(text)`, `fehler(text)` (stderr), `signale`/`wachhund` (false in tests inside one process),
 * `elternPid`, `kennung` (names the register file: <pid>-<kennung>.json), `lebenszeichenMs`,
 * `neuWarteMs` (how long new_page waits for the lock of another one), `profil` (the Chrome profile
 * folder, named in the instructions the proxy adds to the MCP server's `initialize` answer). Returns `beenden(grund, code)`, which runs once.
 */
export function starteProxy({
  kind,
  ein,
  aus,
  port,
  ordner,
  pid = process.pid,
  beiEnde = (code) => process.exit(code),
  protokoll = () => {},
  fehler = (text) => process.stderr.write(`chrome-geteilt: ${text}\n`),
  signale = true,
  wachhund = true,
  elternPid = process.ppid,
  kennung = Math.random().toString(36).slice(2, 10).padEnd(8, "0"),
  lebenszeichenMs = LEBENSZEICHEN_MS,
  neuWarteMs = NEU_WARTE_MS,
  profil = "",
}) {
  const d = dateien(ordner);
  /** key(id) → {art: "neu"|"fokus"|"stopp", ...}; only requests that need work after the answer. */
  const wartend = new Map();
  const eigene = [];
  /** The pageIds of the MCP process of this session (its own counter) that this session opened. */
  const eigeneSeitenIds = new Set();
  /** The highest page id of a checked new_page answer: every new page has a higher one. */
  let hoechsteSeitenId = 0;
  /** Stop tools we wait for before the measurement lock goes back. */
  const gehalten = new Set();
  const nachArbeit = new Set();
  let kette = Promise.resolve();
  let beendet = null;
  let kindFertig = false;
  let wartetAufDrain = false;
  let wachTakt = null;
  const kindExit = new Promise((r) => kind.once("exit", r));

  const key = (id) => JSON.stringify(id);
  const meldeFehler = (e, wo) => fehler(`${wo}: ${e?.message ?? e}`);

  function schreibe(zeile) {
    try {
      if (!aus.write(zeile + "\n") && !wartetAufDrain) {
        wartetAufDrain = true;
        kind.stdout.pause();
        aus.once("drain", () => {
          wartetAufDrain = false;
          kind.stdout.resume();
        });
      }
    } catch (e) {
      meldeFehler(e, "stdout");
    }
  }

  /** Gives the measurement lock back once nothing of ours measures any more: no held pair, no call under way. */
  function fokusLoesen() {
    if (gehalten.size > 0) return;
    for (const eintrag of wartend.values()) if (eintrag.art === "fokus") return;
    fokusAbgeben(d.fokus, pid);
  }

  // Client → server -----------------------------------------------------------------------------------

  async function behandleAnfrage(zeile) {
    let freigabe = null;
    try {
      const msg = JSON.parse(zeile);
      if (msg && !Array.isArray(msg) && msg.method === "initialize" && msg.id !== undefined && msg.id !== null) {
        wartend.set(key(msg.id), { art: "init", seit: Date.now() });
      } else if (msg && !Array.isArray(msg) && msg.method === "notifications/cancelled") {
        // The client gave up on a request: a new_page lock or a measurement lock must not wait for its answer.
        const e = wartend.get(key(msg.params?.requestId));
        if (e?.art === "neu") {
          wartend.delete(key(msg.params.requestId));
          e.freigabe();
        } else if (e?.art === "fokus") e.abgebrochen = Date.now();
      } else if (msg && !Array.isArray(msg) && msg.method === "tools/call" && msg.id !== undefined && msg.id !== null) {
        const name = msg.params?.name;
        const args = msg.params?.arguments;
        const lokal = (text) =>
          schreibe(JSON.stringify({ jsonrpc: "2.0", id: msg.id, result: { content: [{ type: "text", text }], isError: true } }));
        if (name === "resize_page") {
          lokal(RESIZE_TEXT);
          return;
        }
        if (name !== "new_page" && args && typeof args === "object" && Object.hasOwn(args, "pageId") && !eigeneSeitenIds.has(Number(args.pageId))) {
          protokoll(`fremder tab: ${name} ${args.pageId}`);
          lokal(fremderTabText(args.pageId));
          return;
        }
        if (name === "new_page") {
          const genommen = await nimmSperre(d.sperre, { pid, warteMs: neuWarteMs });
          freigabe = genommen ?? (() => {});
          const vorher = await holeSeiten(port);
          wartend.set(key(msg.id), {
            art: "neu",
            url: args?.url,
            vorher,
            freigabe,
            gesperrt: genommen !== null,
            seit: Date.now(),
          });
          freigabe = null;
        } else if (Object.hasOwn(FOKUS_WERKZEUGE, name)) {
          const stand = fokusNehmen(d.fokus, name, { pid });
          if (stand !== true) {
            protokoll(`belegt: ${name} (${stand.fremd.werkzeug})`);
            lokal(belegtText(stand.fremd));
            return;
          }
          wartend.set(key(msg.id), { art: "fokus", halten: FOKUS_WERKZEUGE[name](args), seit: Date.now() });
        } else if (STOPP_WERKZEUGE.has(name)) {
          wartend.set(key(msg.id), { art: "stopp", name, seit: Date.now() });
        } else if (name === "close_page") {
          wartend.set(key(msg.id), { art: "zu", seite: Number(args?.pageId), seit: Date.now() });
        }
      }
    } catch (e) {
      // Not JSON, a batch, or our own logic failed: forward the line as it is.
      if (freigabe) freigabe();
      if (!(e instanceof SyntaxError)) meldeFehler(e, "Anfrage");
    }
    if (beendet) return;
    try {
      kind.stdin.write(zeile + "\n");
    } catch (e) {
      meldeFehler(e, "Kind-stdin");
    }
  }

  const vomClient = zeilenTeiler(
    (zeile) => {
      kette = kette.then(() => behandleAnfrage(zeile)).catch((e) => meldeFehler(e, "Kette"));
    },
    (e) => meldeFehler(e, "stdin"),
  );

  // Server → client -----------------------------------------------------------------------------------

  async function nachAntwort(eintrag, antwort) {
    const misslungen = antwort.error !== undefined || antwort.result?.isError === true;
    if (eintrag.art === "neu") {
      try {
        const nachher = await holeSeiten(port);
        // A failed call or one without the lock: a lone new tab may be a foreign popup, so be strict.
        const neu = neueTabs(eintrag.vorher, nachher, eintrag.url, { streng: misslungen || !eintrag.gesperrt });
        const ids = neu.filter((id) => !eigene.includes(id));
        // new_page selects the new page: its pageId is ours, but only if the answer has exactly one selected page
        // and the call demonstrably opened exactly one new tab (the same check as for the tab ids above). Anything
        // unclear leaves the list as it is: that session cannot use page tools then, which is the safe side.
        if (!misslungen && neu.length === 1) {
          const pruefe = (seiten) => {
            const tab = seiten?.find((p) => p.id === neu[0]);
            return seitenIdsAus(antwort, { url: tab?.url, title: tab?.title ?? "", hoechste: hoechsteSeitenId });
          };
          let s = pruefe(nachher);
          // The tab may have moved on (redirect) between the answer and the list: look once more, at the same tab.
          if (s.andereUrl) {
            await pause(URL_NACHLESE_MS);
            s = pruefe(await holeSeiten(port));
          }
          if (s.ausgewaehlt !== null) {
            eigeneSeitenIds.add(s.ausgewaehlt);
            hoechsteSeitenId = s.hoechste;
          } else protokoll("seiten-id nicht übernommen: Antwort passt nicht zum neuen Tab");
        }
        if (ids.length) {
          eigene.push(...ids);
          registriere(ordner, port, eigene, pid, kennung);
          protokoll(`tab: ${ids.join(",")}`);
        }
      } finally {
        eintrag.freigabe();
      }
    } else if (eintrag.art === "fokus") {
      if (eintrag.halten && !misslungen) gehalten.add(eintrag.halten);
      fokusLoesen();
    } else if (eintrag.art === "stopp") {
      gehalten.delete(eintrag.name);
      fokusLoesen();
    } else if (eintrag.art === "zu") {
      if (!misslungen) eigeneSeitenIds.delete(eintrag.seite);
    }
  }

  /** Set while an answer to new_page is held back until its pageId is taken: later lines queue behind it. */
  let stau = null;

  function stelleAn(schritt) {
    const eigener = (stau ?? Promise.resolve())
      .then(schritt)
      .catch((e) => meldeFehler(e, "Server-Zeile"))
      .finally(() => {
        if (stau === eigener) stau = null;
        nachArbeit.delete(eigener);
      });
    stau = eigener;
    // beenden waits for it: a held answer should still leave.
    nachArbeit.add(eigener);
  }

  /** One line of the server; returns a promise only when the answer is written later (new_page). */
  function verarbeite(zeile) {
    // Parsed only when something waits for an answer, or the line may say that all page ids are void.
    if (wartend.size === 0 && !zeile.includes("Page ids have changed")) return schreibe(zeile);
    let antwort;
    try {
      antwort = JSON.parse(zeile);
    } catch {
      return schreibe(zeile);
    }
    const istAntwort =
      antwort && !Array.isArray(antwort) && antwort.method === undefined && ("result" in antwort || "error" in antwort);
    const eintrag = istAntwort ? wartend.get(key(antwort.id)) : undefined;
    if (eintrag?.art === "init") {
      // The rules for sessions go into the instructions of the server's initialize answer.
      wartend.delete(key(antwort.id));
      try {
        schreibe(JSON.stringify(mitAnweisungen(antwort, anweisungen({ port, profil }))));
      } catch (e) {
        meldeFehler(e, "Anweisungen");
        schreibe(zeile);
      }
      return;
    }
    // new_page: the client gets the answer only after the pageId is ours, or its next call would be refused.
    const halten = eintrag?.art === "neu";
    if (!halten) schreibe(zeile);
    if (!istAntwort) return;
    if (seitenIdsAus(antwort).neuVerbunden) {
      eigeneSeitenIds.clear();
      protokoll("seiten-ids verworfen");
    }
    if (!eintrag) return;
    wartend.delete(key(antwort.id));
    const arbeit = nachAntwort(eintrag, antwort).catch((e) => meldeFehler(e, "Antwort"));
    if (halten) return arbeit.then(() => schreibe(zeile));
    nachArbeit.add(arbeit);
    arbeit.finally(() => nachArbeit.delete(arbeit));
  }

  const vomKind = zeilenTeiler(
    (zeile) => {
      if (stau) return stelleAn(() => verarbeite(zeile));
      const spaeter = verarbeite(zeile);
      if (spaeter) stelleAn(() => spaeter);
    },
    (e) => {
      if (!(e instanceof SyntaxError)) meldeFehler(e, "Server-Zeile");
    },
  );

  // Cancelled or never answered requests must not hold a lock for good.
  const aufraeumTakt = setInterval(() => {
    const jetzt = Date.now();
    for (const [k, eintrag] of wartend) {
      const grenze = eintrag.art === "fokus" ? FOKUS_ABLAUF_MS : NEU_ABLAUF_MS;
      const abgelaufen = jetzt - eintrag.seit >= grenze || (eintrag.abgebrochen && jetzt - eintrag.abgebrochen >= ABBRUCH_FOKUS_MS);
      if (!abgelaufen) continue;
      wartend.delete(k);
      if (eintrag.art === "neu") eintrag.freigabe();
      else if (eintrag.art === "fokus") fokusLoesen();
      protokoll(`verworfen: ${eintrag.art}`);
    }
  }, 10000);
  aufraeumTakt.unref();

  // The sign of life of the register file (only while there is one).
  const lebensTakt = setInterval(() => {
    if (eigene.length) beruehre(ordner, pid, kennung);
  }, lebenszeichenMs);
  lebensTakt.unref();

  // End -----------------------------------------------------------------------------------------------

  function beenden(grund, code = 0) {
    if (beendet) return beendet;
    beendet = (async () => {
      protokoll(`ende: ${grund}`);
      clearInterval(aufraeumTakt);
      clearInterval(lebensTakt);
      if (wachTakt) clearInterval(wachTakt);
      try {
        fokusAbgeben(d.fokus, pid);
      } catch (e) {
        meldeFehler(e, "Fokus");
      }
      // Registering a tab that came just now: wait a moment for it.
      await Promise.race([Promise.allSettled([...nachArbeit]), pause(1000, true)]);
      // A new_page still under way leaves its lock behind otherwise (its tab can no longer be attributed).
      for (const eintrag of wartend.values()) if (eintrag.art === "neu") eintrag.freigabe();
      wartend.clear();
      const kindStoppen = async () => {
        if (kindFertig) return;
        try {
          kind.stdin.end();
        } catch {
          /* closed */
        }
        await Promise.race([kindExit, pause(3000, true)]);
        if (!kindFertig) {
          try {
            kind.kill();
          } catch {
            /* gone */
          }
        }
      };
      // What did not demonstrably close stays in the register file, for the next start to clean up.
      let rest = [...eigene];
      const tabsSchliessen = async () => {
        try {
          const r = await Promise.race([
            schliesseTabsGenau(port, eigene, { sperre: d.sperre, pid }),
            pause(5000, true).then(() => null),
          ]);
          if (r) {
            rest = r.offen;
            if (r.geschlossen.length) protokoll(`geschlossen: ${r.geschlossen.join(",")}`);
          } else protokoll("tabs: zeitlich abgebrochen");
        } catch (e) {
          meldeFehler(e, "Tabs");
        }
      };
      await Promise.all([kindStoppen(), tabsSchliessen()]);
      try {
        if (rest.length) {
          registriere(ordner, port, rest, pid, kennung);
          protokoll(`tabs offen: ${rest.join(",")}`);
        } else vergiss(ordner, pid, kennung);
      } catch (e) {
        meldeFehler(e, "Register");
      }
      // Let what is already written to stdout leave before the process may exit.
      await new Promise((r) => {
        try {
          aus.write("", r);
        } catch {
          r();
        }
        pause(500, true).then(r);
      });
      beiEnde(code);
    })();
    return beendet;
  }

  ein.on("data", vomClient);
  ein.on("end", () => beenden("stdin-ende"));
  ein.on("close", () => beenden("stdin-zu"));
  ein.on("error", () => beenden("stdin-fehler"));
  aus.on("error", () => beenden("stdout-fehler"));
  kind.stdout.on("data", vomKind);
  kind.stdin.on("error", () => {});
  let stdoutEnde = false;
  kind.stdout.on("end", () => {
    stdoutEnde = true;
  });
  kind.on("exit", (code) => {
    kindFertig = true;
    // "exit" can come before the last lines on the pipe: give them a moment (the pipe may stay open if a
    // grandchild holds it, so not forever).
    const gelesen = stdoutEnde ? Promise.resolve() : Promise.race([new Promise((r) => kind.stdout.once("end", r)), pause(500, true)]);
    gelesen.then(() => beenden("kind-ende", code ?? 0));
  });
  if (signale) {
    for (const signal of ["SIGINT", "SIGTERM", "SIGHUP", "SIGBREAK"]) {
      process.on(signal, () => beenden(`signal-${signal}`));
    }
  }
  // A parent that is gone without closing the pipe (killed): the watchdog notices.
  if (wachhund && Number.isInteger(elternPid) && elternPid > 1) {
    wachTakt = setInterval(() => {
      if (!istLebendig(elternPid)) beenden("eltern-tot");
    }, 5000);
    wachTakt.unref();
  }
  return beenden;
}
