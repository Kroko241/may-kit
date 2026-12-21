/**
 * The two buttons above the prompt: review first, then compact (CLAUDE.md §3a/§5).
 * `review` — a review was recommended; `review-laeuft` — the review order was sent;
 * `compact` — the last answer asks to compact (or the review reported its findings).
 */
export type Hinweis = {
  phase: 'review' | 'review-laeuft' | 'compact'
  reviewBefehl: string | null
  compactBefehl: string | null
  reviewErledigt: boolean
  /** The recommendation says "Parallel: Yes" (since 2026-12-09): its review runs in the background, the next stage goes on. Absent: no. */
  parallel?: boolean
}

/**
 * A review started with "Parallel: Yes": the order sent and when, the subagents of the main loop that ran
 * before it, and, once the review's own turn has ended, the ones it started (the reviewer).
 */
export type ReviewHintergrund = { befehl: string; seit: number; vorher?: string[]; reviewer?: string[] }

/**
 * A model switch the last "**Next:**" hint recommends (CLAUDE.md §3; the former "**Weiter:**" counts
 * too): which model and effort, whether a /compact comes first and is still to run, and the plan
 * file the hint names.
 */
export type Modellwahl = {
  modell: 'opus' | 'sonnet' | 'haiku' | 'fable'
  effort: 'low' | 'medium' | 'high' | 'xhigh'
  compactBefehl: string | null
  compactOffen: boolean
  plan: string | null
  /** The switch comes before a planning (line `Phase: planning`): the order then says to plan, not to implement. */
  planung: boolean
}

/** This chat's team role (set by the person with `/team`, kept with the conversation). `name` null: the tab title counts. */
export type TeamRolle = { rolle: 'controller' | 'arbeiter'; name: string | null; teamName: string | null }

/** The controller's picture of its team, for the chip: living workers, orders still lying in the store, two controllers claiming it. */
export type TeamStand = { mitglieder: number; offen: number; konflikt: 'mehrere' | null; /** Orders held for the "Send orders" button (auto mode off, or its bound reached). */ gehalten?: number; /** Orders the panel could not hand over yet (worker busy, none free) and tries again for up to 30 min. */ wartend?: number }

/** The model and effort the session ran on before the first switch: what the "↺" button restores. */
export type Vorher = { modell: string; effort: string | null }

/**
 * The settings window's switches (plan docs/plans/2026-12-21-einstellungen-und-haiku.md), kept machine-wide in the
 * store under `einstellungen`. All off by default: the context line then reads exactly as before.
 */
export type Einstellungen = { haiku: boolean; sonnetXhigh: boolean; at: number }

/** One round that ran on Haiku (pilot log, at most 50 in the store under `haikuProtokoll`): what it ended with, and whether it handed over. */
export type HaikuEintrag = { at: number; titel: string; ordner: string; kern: string; art: string }

/** The panel's language: German when the `language` setting says so, English otherwise. */
export type Sprache = 'de' | 'en'

/**
 * Controller and workers (plan docs/plans/2026-12-15-controller-und-arbeiter.md): the result of the last
 * order a worker ran or turned down. Written by the worker's panel into its own `mitglied:<sessionId>`.
 */
export type Quittung = { id: string; status: 'ausgefuehrt' | 'abgelehnt' | 'fehler'; grund?: string; at: number }

/** One piece of background work (a shell command, a monitor, a workflow) that a turn left running. */
export type Hintergrund = { id: string; seit: number; was: string }

/**
 * One chat that carries a team role, as it shows in the machine-wide `$.store` under `mitglied:<sessionId>`.
 * Only the session itself writes its entry. `lebt` is the last sign of life in ms.
 */
export type Mitglied = {
  sessionId: string
  /** `teamId()`: repo root plus the optional team name. */
  team: string
  rolle: 'controller' | 'arbeiter'
  /** "1", "2" … for a worker; free for a controller (display only). */
  name: string
  modell: string | null
  effort: string | null
  /** No turn runs and no step of the panel runs. */
  ruht: boolean
  /** The last answer ends with an open question to the person. */
  frage: boolean
  /** Wall clock (ms) at the end of the turn that asked the open question; only while `frage`. */
  frageSeit?: number
  /** Since when the session rests or is busy, ms. */
  seit: number
  lebt: number
  /** The order run last: `text` shortened to 120 characters for the team line. */
  auftrag?: { id: string; text: string; at: number }
  quittung?: Quittung
  /** Core line of the last answer (any turn that ends with one), at most 200 characters. */
  meldung?: string
  /** Wall clock (ms) of `meldung`. */
  meldungAt?: number
  /** Auto mode is on in this chat. */
  auto?: boolean
  /** A review of these commits: recommended and not started yet, or running (also one an order started). */
  review?: { stand: 'empfohlen' | 'laeuft'; shas: string[] }
  /** A subagent of the main loop works, other than a review in the background (that one shows in `review`). */
  agenten?: boolean
  /** Background work other than subagents at the last turn's end (`classic.Stop`), at most 5; `seit` = first seen, ms. */
  hintergrund?: Hintergrund[]
  /** The order in `auftrag` is still being worked on: from its entry until this chat rests again. */
  auftragLaeuft?: boolean
  /**
   * This chat's earlier session ids, newest first, at most 3: a /clear goes on under a new id, and an
   * order the controller wrote before its own /clear still counts as its.
   */
  frueher?: string[]
}

/**
 * An order for one worker: `$.store` key `befehl:<sessionId of the worker>`. Written only by the
 * controller's panel, deleted only by the worker's panel. `an` is the worker's sessionId (the key's tail).
 */
export type Befehl = {
  id: string
  team: string
  von: string
  vonName: string
  an: string
  modell: 'opus' | 'sonnet' | 'haiku' | 'fable'
  effort: 'low' | 'medium' | 'high' | 'xhigh'
  /** Compact first (with the worker's own last /compact hint, else without instructions). */
  compact: boolean
  /** The order text, 1–8000 characters. */
  text: string
  at: number
  /**
   * The order is an answer or decision of the person (`· answer`): since K12 always -1, only its being there counts
   * (older panels wrote the worker's `frageSeit` here; the worker reads any number as "unchecked"). Set by the
   * controller's panel alone; it decides nothing since the decision without a question (plan
   * docs/plans/2026-12-16-team-ohne-bestaetigung.md).
   */
  antwort?: number
  /**
   * With `antwort`: the prompts the person typed in the controller chat up to the turn that wrote the order, at
   * most 6 h before it, as the controller's panel recorded them (newest last, at most 3, each cut to 1200
   * characters), each with the end of what the controller wrote just before it (`vorher`, at most 400 characters,
   * taken by the panel at the turn's end; review 6d9e68d, H1). Only these words lift a gate at the worker, as far
   * as they cover the order (regeln/team.md; review a88b6e6, H1); without them the answer counts as unchecked.
   */
  wortlaut?: { at: number; text: string; vorher?: string }[]
}

declare module 'claude-code' {
  interface PluginState {
    'may-kit-panel': {
      hinweis: Shaped<Hinweis | null>
      /** A review running in the background (since 2026-12-09), beside the row's phase; null when none runs. */
      reviewHintergrund: ReviewHintergrund | null
      /** The recommended model switch, until it ran or the person sent the next prompt. */
      modellwahl: Modellwahl | null
      /** Set by the first switch, cleared by the reset button. */
      vorher: Vorher | null
      /** True while a compaction runs: the row shows a spinner instead of the button. */
      komprimiert: boolean
      /**
       * The working mode in effect: the repo's `.claude/working-mode` (or `.claude/arbeitsmodus`) where it has one,
       * else this machine's switch, else `env.MAY_KIT_WORKING_MODE`, else careful; null until first read.
       */
      modus: 'schnell' | 'sorgfaeltig' | null
      /** Where `modus` comes from: the repo's file, or this machine's switch (since 2026-12-06). */
      modusQuelle: 'repo' | 'rechner'
      /** False where the user setting `env.MAY_KIT_KONTOWECHSEL` is `aus`/`off`: the row leaves out ⇄ (Phil, 2026-12-10). */
      kontoKnopf: boolean
      /** Whether the repo has `scripts/merge.ps1`: only then the row shows the Live button. */
      hatRelease: boolean
      /** Whether the repo has the session-lock hook `.claude/hooks/sperren.mjs`: only then the row shows the heavy-load button. */
      hatSperren: boolean
      /** True while this machine's `.claude/sperren.local` switches the heavy-load lock ("schwerlast") off. */
      schwerlastAus: boolean
      /** True while a release the Live button (or a typed order) started still runs. */
      releaseLaeuft: boolean
      /** Whether the "?" button has the explanations open beneath the row. */
      hilfe: boolean
      /** The language of the panel's texts and orders, from the `language` setting; "en" until read. */
      sprache: Sprache
      /** Auto mode for this chat (since 2026-12-05 per chat, kept with the conversation). */
      auto: boolean
      /**
       * The pause: the row's copy of the store's switch, which holds for every chat on this machine. False,
       * or its kind since 2026-12-09: "netz" (the internet may go), "konto" (an account switch), since 2026-12-15
       * "rechner" (a machine switch: only git survives).
       */
      pause: false | 'netz' | 'konto' | 'rechner'
      /** The start of the machine-switch pause this chat has had its order for (since 2026-12-15); null: none yet. */
      rechnerAuftrag: number | null
      /** True once this session ran before: a reload of the panel keeps it, a new process does not. */
      gestartet: boolean
      /** The handover files lying in the repo's `.claude/uebergabe/` (names, since 2026-12-15): the number on ⏏ on the new machine. */
      uebergaben: string[]
      /** The handover file this chat took over on the new machine (since 2026-12-15); null: none. From then on ⏏ is the pause button here. */
      uebernommen: string | null
      /** Controller or worker (since 2026-12-15), kept with the conversation; null: no team role. */
      team: TeamRolle | null
      /** Controller only: the team as the store shows it, for the chip. */
      teamStand: TeamStand | null
      /** The settings window's switches (since 0.19.0), read from the store at start, after each turn and when the window opens. */
      einstellungen: Shaped<Einstellungen>
      /** Whether the band shows the settings window (where the surface draws no panes). */
      einstellungenBand: boolean
      /** The last rounds of the Haiku pilot log, for the window (copy of the store's `haikuProtokoll`). */
      haikuRunden: Shaped<HaikuEintrag[]>
    }
  }
}
