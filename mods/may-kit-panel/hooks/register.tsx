import { atom, read, update } from 'claude-code'
import type { CoreEngineInterface, ElementConstructor, Register, RenderChildren, SvgProps } from 'claude-code'

import type { Befehl, Einstellungen, HaikuEintrag, Hinweis, Hintergrund, Mitglied, Modellwahl, ReviewHintergrund, Sprache, TeamRolle, TeamStand, Vorher } from '../types'
import {
  modellKurz,
  modellStufe,
  modellAus,
  umsetzBefehl,
  wahlNachAntwort,
  startetParallelReview,
  releaseBefehl,
  startetRelease,
  modusAus,
  modusBefehl,
  rechnerModus,
  kontoKnopfAn,
  schwerlastAusAus,
  schwerlastUmschalten,
  startetReview,
  compactAus,
  compactAnweisung,
  gehtWeiter,
  auftragUeberholt,
  verdichtungGelungen,
  eskaliert,
  gleichesModell,
  vorherBeimWechsel,
  vorherNachWechsel,
  nachAntwort,
  offeneFrage,
  autoSchritte,
  hinweisArt,
  traegtHinweis,
  kontextZeile,
  einstellungenAus,
  haikuProtokollAus,
  haikuProtokollNeu,
  modellName,
  DE,
  EN,
  TEXTE,
  gehoertZumWechsel,
  meldetReview,
  teamId,
  teamAnzeige,
  titelAus,
  mitgliedAus,
  befehlAus,
  auftraegeLesen,
  zielWaehlen,
  teamZeile,
  kernzeile,
  hintergrundNach,
  hintergrundHaelt,
  reviewStand,
  reviewSchonDa,
  shasAus,
  istReviewAuftrag,
  annehmen,
  auftragText,
  ahmtKennungNach,
  antwortFelder,
  personWortDazu,
  vorherFuerPrompt,
  seitTippDazu,
  gehaltenDazu,
  BEFEHL_ALT_MS,
  teamArgs,
  controllerVon,
  lebendig,
  istRechnerBefehl,
  UEBERGABE_ORDNER,
  uebergabeSchluessel,
  rolleZeile,
  rechnerPauseAlt,
  uebergabeDateien,
  uebergabeWaehlen,
  uebergabeBelegen,
  uebergabeBelegtAus,
  uebergabeRolle,
  uebergabeDateiname,
  uebergabeBasis,
  uebergabeBelegtZurueck,
  uebergabeId8,
  UEBERGABE_BELEGT_MS,
  ruhtFuerTeam,
  zweiterDruck,
  nameNorm,
  WARTEN_TAKT,
  ANSTOSS_MAX,
  wartendeTeilen,
  zustellMeldung,
  UPDATE_ABSTAND_MS,
  UPDATE_AUFSCHUB_MS,
  BESCHAEFTIGT_PRAEFIX,
  BESCHAEFTIGT_MS,
  beschaeftigtGilt,
  updateAufschub,
  INSTALLER_DATEIEN,
  installerFaellig,
  installerEntscheidung,
} from './kern.ts'
import type { AutoSchritt, AutoWartet, HinweisArt, Auftrag, PersonWort, SeitTipp, UebergabeBeleg, ZustellEintrag, ZustellGrund, Bestaetigung } from './kern.ts'
export {
  modellKurz,
  modellStufe,
  modellAus,
  umsetzBefehl,
  wahlNachAntwort,
  reviewInfo,
  reviewAus,
  startetParallelReview,
  releaseBefehl,
  startetRelease,
  modusAus,
  modusBefehl,
  rechnerModus,
  kontoKnopfAn,
  schwerlastAusAus,
  schwerlastUmschalten,
  startetReview,
  compactAus,
  compactAnweisung,
  gehtWeiter,
  weiterBefehl,
  nachAntwort,
  offeneFrage,
  eskaliert,
  autoSchritte,
  hinweisArt,
  kontextZeile,
  uebergabeSchluessel,
  uebergabeWaehlen,
  uebergabeDateien,
  uebergabeBelegen,
  uebergabeBelegtAus,
  uebergabeRolle,
  uebergabeDateiname,
  uebergabeBasis,
  uebergabeBelegtZurueck,
  uebergabeId8,
  rolleZeile,
  rechnerPauseAlt,
  istRechnerBefehl,
  UPDATE_ABSTAND_MS,
} from './kern.ts'
export type { ReviewInfo, AutoSchritt, AutoLage, AutoWartet, HinweisArt } from './kern.ts'

// may-kit-panel — buttons above the prompt: "Model + Effort", "Review" and "Compact" (plus Live and ⚡).
// "Model + Effort" follows a "**Next:**" hint (CLAUDE.md §3): a press runs the /compact the hint puts
// first, then /model and /effort, and sends the order to carry out the task.
// "Compact", pressed right after a "**Compact now:**" hint, sends the order to go on once compacted.
// They follow the last answer (CLAUDE.md §3a/§5): the step that is due is drawn
// as the surface's primary button, a press runs it at once. For the review that
// is the order "Start review" with the commits from the "Commits:" line of a
// REVIEW RECOMMENDATION (CLAUDE.md §5: a subagent reviews exactly those commits, the
// session fixes the findings). Without commits the button does nothing: an
// untargeted /code-review would review the parallel sessions' files too.
// While a review or a compaction runs, a spinner stands in for the button.
//
// Language: the markers Claude writes are English and stay verbatim in every answer language; the
// former German markers ("**Weiter:**", "REVIEW-EMPFEHLUNG", …) are still recognised. The panel's
// own texts and the orders it sends follow the `language` setting (German → "de", else "en").

// The state scan needs string literals here, not a constant.
// hinweis-3 (2026-12-09): the field `parallel`; a value stored under hinweis-2 reads as null, the buttons
// then read the last answer themselves
const hinweis = atom({ plugin: 'may-kit-panel', key: 'hinweis' } as const, null, { shape: 'hinweis-3' })
// A review started with "Parallel: Yes" (2026-12-09): it runs in the background, beside the row's phase.
// Not kept past a reload: the spinner is ticked off by hand as any other.
const reviewHintergrund = atom({ plugin: 'may-kit-panel', key: 'reviewHintergrund' } as const, null)
const komprimiert = atom({ plugin: 'may-kit-panel', key: 'komprimiert' } as const, false)
const modellwahl = atom({ plugin: 'may-kit-panel', key: 'modellwahl' } as const, null)
const vorher = atom({ plugin: 'may-kit-panel', key: 'vorher' } as const, null)
// The working mode in effect (CLAUDE.md §5), null until first read. Since 2026-12-06 from the repo's
// `.claude/working-mode` where it has one, else from this machine's switch (store key MODUS_KEY), else
// from the user setting `env.MAY_KIT_WORKING_MODE`, else careful; `modusQuelle` says which of the two.
const modus = atom({ plugin: 'may-kit-panel', key: 'modus' } as const, null)
const modusQuelle = atom({ plugin: 'may-kit-panel', key: 'modusQuelle' } as const, 'rechner')
const MODUS_KEY = 'modus'
// Whether the row shows ⇄ (account-switch pause): not where the user setting `env.MAY_KIT_KONTOWECHSEL`
// says `aus`/`off` — a machine without claude-switch has no use for it (Phil, 2026-12-10).
const kontoKnopf = atom({ plugin: 'may-kit-panel', key: 'kontoKnopf' } as const, true)
// Whether the repo has the release script, and whether a release the Live button sent still runs.
const hatRelease = atom({ plugin: 'may-kit-panel', key: 'hatRelease' } as const, false)
// Whether the repo has the session-lock hook (`.claude/hooks/sperren.mjs`), and whether this machine's
// override file `.claude/sperren.local` switches its heavy-load lock ("schwerlast") off.
const hatSperren = atom({ plugin: 'may-kit-panel', key: 'hatSperren' } as const, false)
const schwerlastAus = atom({ plugin: 'may-kit-panel', key: 'schwerlastAus' } as const, false)
const releaseLaeuft = atom({ plugin: 'may-kit-panel', key: 'releaseLaeuft' } as const, false)
// Whether the "?" button has the explanations open beneath the row (VS Code draws no hover).
const hilfe = atom({ plugin: 'may-kit-panel', key: 'hilfe' } as const, false)
// The settings window (since 0.19.0): its switches (copy of the store's `einstellungen`), whether the band shows the window
// where the surface draws no panes, and the last Haiku rounds of the pilot log (copy of the store's `haikuProtokoll`).
const einstellungen = atom({ plugin: 'may-kit-panel', key: 'einstellungen' } as const, { haiku: false, sonnetXhigh: false, at: 0 }, { shape: 'einstellungen-1' })
const einstellungenBand = atom({ plugin: 'may-kit-panel', key: 'einstellungenBand' } as const, false)
const haikuRunden = atom({ plugin: 'may-kit-panel', key: 'haikuRunden' } as const, [], { shape: 'haikuRunden-1' })
// The language of the panel's texts and orders, read from the `language` setting.
const sprache = atom({ plugin: 'may-kit-panel', key: 'sprache' } as const, 'en')
// Auto mode (2026-11-17): after each turn the panel presses its own buttons. Since 2026-12-05 per chat
// (the person: "pro Session, nicht overall"): written with `lasts`, so a resume and a compaction keep it,
// a new chat starts with it off. The store key "auto" of the machine-wide switch before is read no more.
const auto = atom({ plugin: 'may-kit-panel', key: 'auto' } as const, false)
// Pause (2026-12-05): one switch for every chat on this machine, in the store under PAUSE_KEY; this
// atom is its copy for the row: false, or the kind of pause ("netz" before the internet goes, "konto"
// before an account switch, since 2026-12-09).
const pause = atom({ plugin: 'may-kit-panel', key: 'pause' } as const, false)
const PAUSE_KEY = 'pause'
// Machine switch (2026-12-15, plan docs/plans/2026-12-15-rechnerwechsel.md): the start of the machine-switch pause
// this chat has had its order for (a reload keeps it, so the order goes out once per chat and pause), and whether
// this session ran before (a reload keeps it, a new process does not).
const rechnerAuftrag = atom({ plugin: 'may-kit-panel', key: 'rechnerAuftrag' } as const, null)
const gestartet = atom({ plugin: 'may-kit-panel', key: 'gestartet' } as const, false)
// The handover files lying in the repo (names), for the button's number on the new machine; and the claims on them
// in the store (per machine): which chat took which file over, lapsing after an hour.
const uebergaben = atom({ plugin: 'may-kit-panel', key: 'uebergaben' } as const, [] as string[])
const UEBERGABE_KEY = 'uebergabeBelegt'
// The handover this chat took over on the new machine (a reload keeps it): from then on ⏏ is the pause button here, and
// a second press takes nothing over a second time.
const uebernommen = atom({ plugin: 'may-kit-panel', key: 'uebernommen' } as const, null)
// Controller and workers (2026-12-15, plan docs/plans/2026-12-15-controller-und-arbeiter.md): this chat's team
// role, set by the person with /team and kept with the conversation like the auto switch; the controller's
// picture of its team for the chip. A worker holds no order for the person's word (Marius, 16.12.: no click).
const team = atom({ plugin: 'may-kit-panel', key: 'team' } as const, null)
const teamStand = atom({ plugin: 'may-kit-panel', key: 'teamStand' } as const, null)

type Dollar = CoreEngineInterface

/** The panel language for the value of the `language` setting: German → "de", anything else or unset → "en". */
export const spracheAus = (wert: unknown): Sprache =>
  typeof wert === 'string' && /^(german|deutsch|de)\b/i.test(wert.trim()) ? 'de' : 'en'



// Set from the press until the action has handed over (review: the prompt accepted; compact: the
// compaction finished). A second press inside that window would send a second review order or a
// second /compact; the stored state only redraws after the press, so it cannot guard this.
// A module variable on purpose (a reload starts it over), and it lapses after SPERRE_MS: a
// compaction or command that never comes back must not lock the buttons for good. A compaction and a model
// switch (which compacts first) take minutes: their lock holds as long as a step may (A13, review 2026-12-21).
const SPERRE_MS = 30_000
const SPERRE_LANG_MS = 10 * 60_000
// A double click's second press, for the tick-off on the spinner; longer, it would block the
// way out exactly when an action hangs.
const DOPPELKLICK_MS = 1_500
type Sperre = { art: 'review' | 'compact' | 'release' | 'modus' | 'modell' | 'zurueck'; seit: number; bis: number }
let unterwegs: Sperre | null = null
/** How long an action's lock holds: a compaction and a switch as long as a step may, the rest 30 s. */
export const sperreDauer = (art: Sperre['art']) => (art === 'compact' || art === 'modell' ? SPERRE_LANG_MS : SPERRE_MS)
/** The action still handing over, or null once none is or the lock has lapsed. */
const sperre = () => (unterwegs && Date.now() < unterwegs.bis ? unterwegs.art : null)
/** Whether a press on this action's spinner is the second press of the click that started it. */
const doppelklick = (art: Sperre['art']) => unterwegs?.art === art && Date.now() - unterwegs.seit < DOPPELKLICK_MS
const sperren = (art: Sperre['art']): Sperre => {
  const seit = Date.now()
  return (unterwegs = { art, seit, bis: seit + sperreDauer(art) })
}
/** Frees the lock only if it is still this action's: a late finally must not free a newer one. */
const freigeben = (s: Sperre) => {
  if (unterwegs === s) unterwegs = null
}


/**
 * Why auto mode did or did not act at a turn's end that carried a hint (2026-12-05: "it does not always
 * take hold", on the laptop, cause not evidenced). `ok`: a chain started; `frage`, `agenten`: a step held
 * back, with its toast; `pause`: the pause holds it; the rest used to pass in silence.
 */
export type AutoGrund = 'ok' | 'frage' | 'agenten' | 'pause' | 'person' | 'schritt' | 'sperre' | 'abbruch' | 'leer' | 'nichts'

/** The reasons that passed without a word before 2026-12-05: now they get a toast. */
type StillerGrund = keyof typeof DE.autoGrund
const istStill = (g: AutoGrund): g is StillerGrund => Object.prototype.hasOwnProperty.call(DE.autoGrund, g)

export type AutoEintrag = { at: number; sitzung: string; art: HinweisArt; grund: AutoGrund; version: string }
const PROTOKOLL_KEY = 'autoProtokoll'
// R9 (review 2026-12-21): 50 entries were one working day (10:54 to 16:28), too short to see a pattern; 500 entries are
// about 45 KB in the store, and an entry older than 14 days says nothing about today.
export const PROTOKOLL_MAX = 500
export const PROTOKOLL_ALTER_MS = 14 * 86_400_000

/**
 * The protocol with one entry more, the oldest dropped past PROTOKOLL_MAX and any older than PROTOKOLL_ALTER_MS (counted
 * from the new entry; one without a time is dropped); anything unreadable starts it over.
 */
export function protokollNeu(alt: unknown, eintrag: AutoEintrag): AutoEintrag[] {
  const liste = Array.isArray(alt)
    ? (alt.filter(x => typeof x === 'object' && x !== null && typeof (x as AutoEintrag).at === 'number' && (x as AutoEintrag).at >= eintrag.at - PROTOKOLL_ALTER_MS) as AutoEintrag[])
    : []
  return [...liste, eintrag].slice(-PROTOKOLL_MAX)
}

/** Whether a submitted prompt is the person's own: typed, sent from a phone, from Slack or by the host, not a plugin's or a notification. */
export const vonPerson = (e: { isMeta?: boolean; origin?: { kind: string } }) =>
  !e.isMeta && (e.origin === undefined || ['composer', 'bridge', 'sdk', 'unclassified', 'slack-ping'].includes(e.origin.kind))

/** Where `/team` may come from: the person's typing (composer, phone, Slack) or an SDK host acting for them (C7). */
const ROLLEN_QUELLEN = new Set(['composer', 'bridge', 'slack-ping', 'sdk'])
/**
 * Whether a command is the person's own for setting a team role: stricter than `vonPerson`, which also takes a missing origin
 * and `unclassified` as theirs. A chat's role decides who may send it orders, so it must be certain (C7).
 */
export const rolleVonPerson = (e: { isMeta?: boolean; origin?: { kind: string } }) => !e.isMeta && e.origin !== undefined && ROLLEN_QUELLEN.has(e.origin.kind)

// Local commands with which the person takes the session's course into their own hands. Any other
// local command (/cost, /context, /status) only looks: it stops no chain and spends no turn's end.
const EINGRIFF = new Set(['clear', 'compact', 'effort', 'fast', 'model', 'resume', 'rewind'])

/**
 * What a submitted prompt is to a chain of auto mode: the person stepping in, another source's message
 * (a notification, a peer, a schedule: its turn's answer wants reading before anything goes on), or
 * nothing (the panel's own orders and commands, a local command that only looks).
 */
export function eingriff(e: { isMeta?: boolean; origin?: { kind: string; name?: string }; command?: { name: string } }): 'person' | 'andere' | null {
  if (vonPerson(e)) return e.command && LOKALE_BEFEHLE.has(e.command.name) && !EINGRIFF.has(e.command.name) ? null : 'person'
  return e.origin?.kind === 'plugin' && e.origin.name === 'may-kit-panel' ? null : 'andere'
}

// ── Settings window (plan docs/plans/2026-12-21-einstellungen-und-haiku.md) ──────────────────────────
const EINST_KEY = 'einstellungen'
const HAIKU_KEY = 'haikuProtokoll'
const EINST_PANE = 'einstellungen'
const HAIKU_ANZEIGE = 10

/** The switches from the store (kept for every chat on this machine) into the atom; anything unreadable counts as off. */
async function einstellungenLesen($: Dollar): Promise<Einstellungen> {
  const neu = einstellungenAus(await $.store.get(EINST_KEY).catch(() => undefined))
  const alt = await read($, einstellungen).catch(() => null)
  if (!alt || alt.haiku !== neu.haiku || alt.sonnetXhigh !== neu.sonnetXhigh || alt.at !== neu.at) await update($, einstellungen, () => neu).catch(() => undefined)
  return neu
}

/** Sets one switch: store first (all chats), then the atom (this window). */
async function einstellungSetzen($: Dollar, feld: 'haiku' | 'sonnetXhigh', wert: boolean) {
  const neu: Einstellungen = { ...(await einstellungenLesen($)), [feld]: wert, at: Date.now() }
  // the window shows only what the store holds: a failed write would switch back silently at the next prompt (review 9e4af7e, L2)
  const gespeichert = await $.store.set(EINST_KEY, neu).then(
    () => true,
    () => false,
  )
  if (!gespeichert) {
    $.ui.toast(TEXTE[await read($, sprache).catch((): Sprache => 'en')].einstellungen.nichtGespeichert)
    return
  }
  await update($, einstellungen, () => neu).catch(() => undefined)
}

/** The pilot log's last rounds into the atom the window draws. */
async function haikuRundenLesen($: Dollar): Promise<HaikuEintrag[]> {
  const liste = haikuProtokollAus(await $.store.get(HAIKU_KEY).catch(() => undefined))
  await update($, haikuRunden, () => liste.slice(-HAIKU_ANZEIGE)).catch(() => undefined)
  return liste
}

async function haikuProtokollLeeren($: Dollar) {
  await $.store.set(HAIKU_KEY, []).catch(() => undefined)
  await update($, haikuRunden, () => []).catch(() => undefined)
}

/** A turn that ran on Haiku: what it ended with and whether it handed over (`art` next or eskalation), for the pilot. */
async function haikuProtokollieren($: Dollar, antwort: string) {
  // a compaction turn (VS Code) or an empty answer is no round of work (review 9e4af7e, L3)
  if (verdichtungLaeuft() || !antwort.trim()) return
  const lauf = await laufendLesen($).catch(() => null)
  if (!lauf || modellKurz(lauf.modell) !== 'Haiku') return
  const wurzel = await wurzelLesen($)
  const eintrag: HaikuEintrag = {
    at: Date.now(),
    titel: (await titelLesen($)) ?? '',
    ordner: wurzel.split(/[\\/]/).filter(Boolean).pop() ?? '',
    kern: kernzeile(antwort),
    art: hinweisArt(antwort) ?? '',
  }
  // versioned (A16): two chats ending a Haiku round at the same moment lose no entry
  const neu = await speicherAendern($, HAIKU_KEY, alt => haikuProtokollNeu(alt, eintrag)).catch(() => null)
  if (neu) await update($, haikuRunden, () => neu.slice(-HAIKU_ANZEIGE)).catch(() => undefined)
}

/** Opens the window; where the surface draws no panes the same content opens in the band (and closes there again). */
async function einstellungenOeffnen($: Dollar) {
  const t = TEXTE[await read($, sprache).catch((): Sprache => 'en')].einstellungen
  // opened before any store read: the person's press is what places it at any width (review 9e4af7e, L5)
  const r = await $.ui.open({ id: EINST_PANE, title: t.titel, focus: true, closeOnEscape: true }).catch(() => ({ isPlaced: false as const }))
  await einstellungenLesen($).catch(() => undefined)
  await haikuRundenLesen($).catch(() => undefined)
  if (r.isPlaced) {
    await update($, einstellungenBand, () => false).catch(() => undefined)
    return
  }
  // not drawn: it must not appear later by itself (a wider terminal)
  await $.ui.close({ id: EINST_PANE }).catch(() => undefined)
  await update($, einstellungenBand, offen => !offen).catch(() => undefined)
}

async function einstellungenSchliessen($: Dollar) {
  await $.ui.close({ id: EINST_PANE }).catch(() => undefined)
  await update($, einstellungenBand, () => false).catch(() => undefined)
}

/** What the window's buttons do. */
const einstellungenAktion = ($: Dollar) => ({
  schalten: (feld: 'haiku' | 'sonnetXhigh', wert: boolean) => void einstellungSetzen($, feld, wert).catch(() => undefined),
  leeren: () => void haikuProtokollLeeren($).catch(() => undefined),
  schliessen: () => void einstellungenSchliessen($).catch(() => undefined),
})

/** The settings window's content, for the pane and the band alike (`els`: the surface's elements, `$.ui.resolve(e)`). */
function einstellungenInhalt(
  els: any,
  spr: Sprache,
  einst: Einstellungen,
  runden: HaikuEintrag[],
  aktion: { schalten: (feld: 'haiku' | 'sonnetXhigh', wert: boolean) => void; leeren: () => void; schliessen: () => void },
) {
  const { Box, Text, Button } = els
  const t = TEXTE[spr].einstellungen
  const schalter = (feld: 'haiku' | 'sonnetXhigh', titel: string, info: string) => (
    <Box key={`einst-${feld}`} flexDirection="column">
      <Box flexDirection="row" alignItems="center" columnGap={1}>
        <Text>{titel}</Text>
        <Button key={`einst-${feld}-knopf`} label={einst[feld] ? t.an : t.aus} variant={einst[feld] ? 'primary' : 'secondary'} onPress={() => aktion.schalten(feld, !einst[feld])} />
      </Box>
      <Text dimColor wrap="wrap">
        {info}
      </Text>
    </Box>
  )
  const uhr = (at: number) => new Date(at).toLocaleTimeString(spr === 'de' ? 'de-DE' : 'en-GB', { hour: '2-digit', minute: '2-digit' })
  return (
    <Box flexDirection="column" rowGap={1}>
      {schalter('haiku', t.haiku, t.haikuInfo)}
      {schalter('sonnetXhigh', t.xhigh, t.xhighInfo)}
      <Box key="einst-runden" flexDirection="column">
        <Text>{t.runden}</Text>
        {runden.length === 0 ? <Text dimColor>{t.keine}</Text> : null}
        {runden.map((r, i) => (
          <Text key={`einst-runde-${i}`} dimColor wrap="wrap">
            {uhr(r.at)} · {r.titel || r.ordner} · {r.kern}
            {r.art === 'next' || r.art === 'eskalation' ? ` ${t.abgegeben}` : ''}
          </Text>
        ))}
        {runden.length > 0 ? <Button key="einst-leeren" label={t.leeren} variant="secondary" dimColor onPress={aktion.leeren} /> : null}
      </Box>
      <Button key="einst-zu" label={t.schliessen} variant="secondary" onPress={aktion.schliessen} />
    </Box>
  )
}

/** Reads the panel language, the repo's mode and its release script into the atoms; at session start and after each turn. */
async function umgebungLesen($: Dollar) {
  // A read by key answers the key's value; a host that answers the whole settings object (the test
  // kit does) is read the same way.
  const sp = await $.settings.read({ key: 'language' }).then(
    wert => spracheAus(typeof wert === 'object' && wert !== null ? (wert as { language?: unknown }).language : wert),
    () => 'en' as Sprache,
  )
  await modusNacheinander(() => modusErmitteln($))
  const k = kontoKnopfAn(await envLesen($))
  if ((await read($, kontoKnopf)) !== k) await update($, kontoKnopf, () => k).catch(() => undefined)
  const r = await $.fs.exists('scripts/merge.ps1').catch(() => false)
  const hs = await $.fs.exists('.claude/hooks/sperren.mjs').catch(() => false)
  const sa = await $.fs.read('.claude/sperren.local').then(t => schwerlastAusAus(String(t)), () => false)
  if ((await read($, hatSperren)) !== hs) await update($, hatSperren, () => hs).catch(() => undefined)
  if ((await read($, schwerlastAus)) !== sa) await update($, schwerlastAus, () => sa).catch(() => undefined)
  if ((await read($, sprache)) !== sp) await update($, sprache, () => sp).catch(() => undefined)
  if ((await read($, hatRelease)) !== r) await update($, hatRelease, () => r).catch(() => undefined)
  await einstellungenLesen($).catch(() => undefined)
}

// Live and lightning: the order goes out as the person's own prompt, like the review's. The
// session runs it by the repo's CLAUDE.md (release procedure, mode switch with commit).
async function befehlSenden($: Dollar, text: string, s: Sperre, istRelease = false, spr: Sprache = 'en') {
  const t = TEXTE[spr]
  try {
    if (istRelease) await update($, releaseLaeuft, () => true).catch(() => undefined)
    const r = await $.prompt.submit({ text, asUser: true })
    if (r.drop !== undefined) {
      if (istRelease) await update($, releaseLaeuft, () => false).catch(() => undefined)
      $.ui.toast(t.nichtGesendet(r.drop))
    }
  } catch (err) {
    if (istRelease) await update($, releaseLaeuft, () => false).catch(() => undefined)
    $.ui.toast(t.nichtGesendet(err instanceof Error ? err.message : String(err)))
  } finally {
    freigeben(s)
  }
}

/** The ids of the subagents the main loop started that are still at work. */
async function laufendeAgenten($: Dollar): Promise<string[]> {
  const agenten = await $.agent.list().catch(() => [])
  return agenten.filter(a => a.parentId === undefined && (a.status === 'pending' || a.status === 'running' || a.status === 'waiting')).map(a => a.id)
}

/** Whether a subagent the main loop started is still at work. */
async function agentenLaufen($: Dollar): Promise<boolean> {
  return (await laufendeAgenten($)).length > 0
}

/**
 * The review in the background once its own turn has ended: the reviewer is what that turn started, the
 * agents running now that did not run when the order went out (review 2026-12-09, M4: taking any single
 * running agent for it let a long test run hold up nothing). Already known: unchanged.
 */
export function reviewerFestlegen(h: ReviewHintergrund, laufend: readonly string[]): ReviewHintergrund {
  if (h.reviewer) return h
  return { ...h, reviewer: laufend.filter(id => !(h.vorher ?? []).includes(id)) }
}

/**
 * Whether a subagent other than the review in the background works: those are what holds compaction and
 * switches back. While the review's own turn still runs (reviewer not yet known) one new agent is taken
 * for it, the ones that ran before never.
 */
export function andereAgenten(laufend: readonly string[], h: ReviewHintergrund | null): boolean {
  if (!h) return laufend.length > 0
  if (h.reviewer) return laufend.some(id => !h.reviewer!.includes(id))
  const vorher = h.vorher ?? []
  return laufend.some(id => vorher.includes(id)) || laufend.filter(id => !vorher.includes(id)).length > 1
}

/** Whether the review in the background is over: its table came, or its reviewer runs no more (none started counts too). */
export function hintergrundVorbei(antwort: string, laufend: readonly string[], h: ReviewHintergrund): boolean {
  if (meldetReview(antwort)) return true
  if (!h.reviewer) return laufend.length === 0
  return !h.reviewer.some(id => laufend.includes(id))
}

/** Feedback of a blocking Stop hook (may-kit's own model-line.mjs did this until it was removed), handed to the model as a user message: part of the turn, no prompt. */
const istHookRueckmeldung = (text: string) => /^\s*Stop hook feedback:|may-kit, CLAUDE\.md §3:/.test(text)

/**
 * The answer the row reads: within the last turn the newest assistant message that carries a hint,
 * else the turn's newest text; a turn without any text falls back to the newest text before it
 * (not with `rueckgriff` false: then '', so an earlier turn's hint is not taken for this one's).
 * The turn reaches back to the person's last prompt; tool results and hook feedback lie inside it.
 * 2026-11-08: the Stop hook model-line.mjs made the model add a lone "**Model:**" line after the
 * REVIEW RECOMMENDATION. Read alone, that last message hid the recommendation, and the Review
 * button had nothing to send.
 */
export function antwortDerRunde(msgs: readonly { role: string; text: string; toolResults?: readonly unknown[] }[], rueckgriff = true): string {
  let i = msgs.length - 1
  let neueste = ''
  for (; i >= 0; i--) {
    const m = msgs[i]
    if (!m) continue
    if (m.role === 'user') {
      if (m.toolResults?.length || !m.text.trim() || istHookRueckmeldung(m.text)) continue
      break
    }
    if (m.role !== 'assistant' || !m.text.trim()) continue
    if (traegtHinweis(m.text)) return m.text
    if (!neueste) neueste = m.text
  }
  if (neueste || !rueckgriff) return neueste
  for (; i >= 0; i--) {
    const m = msgs[i]
    if (m && m.role === 'assistant' && m.text.trim()) return m.text
  }
  return ''
}

/**
 * Everything the assistant wrote in the turn the last prompt started, its messages joined: a `WORKER ORDER`
 * block may stand in a text before a tool call, not only in the closing one `antwortDerRunde` picks.
 */
export function textDerRunde(msgs: readonly { role: string; text: string; toolResults?: readonly unknown[] }[]): string {
  const teile: string[] = []
  for (let i = msgs.length - 1; i >= 0; i--) {
    const m = msgs[i]
    if (!m) continue
    if (m.role === 'user') {
      if (m.toolResults?.length || !m.text.trim() || istHookRueckmeldung(m.text)) continue
      break
    }
    if (m.role === 'assistant' && m.text.trim()) teile.unshift(m.text)
  }
  return teile.join('\n')
}

async function letzteAntwort($: Dollar): Promise<string> {
  const msgs = await $.session.messages()
  return Array.isArray(msgs) ? antwortDerRunde(msgs) : ''
}

/**
 * The answer the row reads, and the same without falling back before the turn: what this turn itself said.
 * `ab`: the uuid of the newest message when the turn began (A1, review 2026-12-21): only what came after it is read. The
 * boundary "the last user message with text" is wrong where `session.messages()` leaves out meta messages (a subagent's
 * report starts a turn without one): the turn then reached back into the one before and read ITS hint again.
 * Without the mark (its read took over 1 s or failed, a reload in the middle of the turn), or with it gone (a compaction or
 * a rewind in the turn) `schluss` is all there is: the turn's closing text (review 05233ff, M1: the read of the last
 * messages reached back into the turn before and ran its hint again). Only on a host that gives no uuids at all
 * (`hostOhneUuids`) the last 400 messages as before, not the whole transcript (A19).
 */
async function rundeLesen($: Dollar, ab: string | null, schluss: string): Promise<{ antwort: string; inRunde: string }> {
  if (ab === null && !hostOhneUuids) return { antwort: schluss, inRunde: schluss }
  if (ab !== null) {
    const neu = await mitFrist($, () => $.session.messages({ after: ab }))
    if (Array.isArray(neu)) {
      const r = antwortDerRunde(neu, false)
      return { antwort: r, inRunde: r }
    }
    return { antwort: schluss, inRunde: schluss }
  }
  const msgs = await $.session.messages({ last: 400 }).catch(() => $.session.messages())
  if (!Array.isArray(msgs)) return { antwort: '', inRunde: '' }
  return { antwort: antwortDerRunde(msgs), inRunde: antwortDerRunde(msgs, false) }
}

const zurueck = ($: Dollar, alt: Hinweis | null) => update($, hinweis, () => alt).catch(() => undefined)

// Review: the order goes out as the person's own prompt, nothing lands in the prompt box.
// The state flips first so the spinner shows at once, and flips back if the prompt is refused.
async function reviewSenden($: Dollar, stand: Hinweis, befehl: string, s: Sperre, spr: Sprache = 'en') {
  try {
    await reviewAbschicken($, stand, befehl, spr)
  } finally {
    freigeben(s)
  }
}

/** The row once a review in the background has started: the compaction of its answer is due, else nothing. */
export const nachParallelStart = (stand: Hinweis): Hinweis | null =>
  stand.compactBefehl ? { ...stand, phase: 'compact', reviewErledigt: false } : null

/** Sends the review order; true once it entered the session. */
async function reviewAbschicken($: Dollar, stand: Hinweis, befehl: string, spr: Sprache): Promise<boolean> {
  const t = TEXTE[spr]
  const parallel = stand.parallel === true && startetParallelReview(befehl)
  await update($, hinweis, (): Hinweis | null => (parallel ? nachParallelStart(stand) : { ...stand, phase: 'review-laeuft' })).catch(() => undefined)
  if (parallel) {
    const vorher = await laufendeAgenten($)
    await update($, reviewHintergrund, (): ReviewHintergrund => ({ befehl, seit: Date.now(), vorher })).catch(() => undefined)
  }
  const zuruecknehmen = async () => {
    await zurueck($, stand)
    if (parallel) await update($, reviewHintergrund, () => null).catch(() => undefined)
  }
  try {
    // without wait: false it resolves once the session rests: in auto mode the compaction of a review in
    // the background follows only after the review's own turn
    const r = await $.prompt.submit({ text: befehl, asUser: true })
    if (r.drop !== undefined) {
      await zuruecknehmen()
      $.ui.toast(t.reviewNichtGestartet(r.drop))
      return false
    }
    return true
  } catch (err) {
    await zuruecknehmen()
    $.ui.toast(t.reviewNichtGestartet(err instanceof Error ? err.message : String(err)))
    return false
  }
}

// The end of the main loop's next turn, for a chain that must not act while that turn runs (the compaction
// after a review in the background: `$.prompt.submit` resolves as the order enters, not when its turn ends).
// Released by turn.complete a moment after the turn's end, or by the time limit. Module variables: a reload
// starts them over, and the chain they belonged to ends with it.
const RUNDE_MS = 10 * 60_000
/** How the awaited turn ended: with an answer, interrupted or failed (review 2026-12-09, M1), or not within the time. */
export type RundenEnde = 'antwort' | 'abbruch' | 'zeit'
let rundenWarter: Array<(ende: RundenEnde) => void> = []
function rundeAbwarten($: Dollar, ms = RUNDE_MS): Promise<RundenEnde> {
  return new Promise(resolve => {
    let fertig = false
    const einmal = (ende: RundenEnde) => {
      if (fertig) return
      fertig = true
      rundenWarter = rundenWarter.filter(w => w !== einmal)
      resolve(ende)
    }
    rundenWarter.push(einmal)
    try {
      $.clock.after(ms, () => einmal('zeit'))
    } catch {
      einmal('zeit')
    }
  })
}
/** Called at a turn's end of the main loop: the waiting chains go on a moment later, once the turn has wound up. */
function rundenWarterWecken($: Dollar, ende: RundenEnde) {
  if (rundenWarter.length === 0) return
  const alle = rundenWarter
  try {
    $.clock.after(AUTO_START_MS, () => alle.forEach(w => w(ende)))
  } catch {
    alle.forEach(w => w(ende))
  }
}

/**
 * The order the panel itself sends as a follow-up (the order to go on after a compaction, a switch's order, an
 * escalation) and what it was sent against (N1, review 2026-12-21): the `prompt.submit` hook compares it as the order
 * enters. Without `wait: false` the engine holds the prompt until the session rests, and the person may have typed
 * meanwhile (57cff503: "carry on" went out behind "yes, do that"). A module variable: one at a time.
 */
let eigenerAuftrag: { text: string; person: number; andere: number } | null = null

/**
 * Sends one follow-up order; true once it entered the session, false if it was dropped (said) or refused. `seit`: the
 * counts it was decided on, where that lies before the call (the order to go on after a pause, sent a moment later: L1).
 */
async function folgeAuftrag($: Dollar, text: string, spr: Sprache, seit?: { person: number; andere: number }): Promise<boolean> {
  const t = TEXTE[spr]
  const marke = { text, person: seit?.person ?? personBei, andere: seit?.andere ?? andereBei }
  eigenerAuftrag = marke
  try {
    const r = await $.prompt.submit({ text, asUser: true })
    if (r.drop !== undefined) {
      // the panel's own drop (a newer message or the pause came first) says itself, not as "Not sent: …"
      $.ui.toast(r.drop === DE.auftragUeberholt || r.drop === EN.auftragUeberholt ? t.auftragUeberholt : t.nichtGesendet(r.drop))
      return false
    }
    return true
  } finally {
    if (eigenerAuftrag === marke) eigenerAuftrag = null
  }
}

// Compact: straight through the engine, as /compact does. The session.compact hook
// below shows the spinner and clears the hint once the compaction stands. With `weiter` the order
// to go on follows a compaction that ran (see gehtWeiter); a skipped or failed one sends nothing.
export async function komprimieren($: Dollar, befehl: string | null, s?: Sperre, spr: Sprache = 'en', weiter = false, halt?: Halt) {
  const t = TEXTE[spr]
  try {
    const lief = await verdichten($, befehl, spr)
    // No order to go on after this compaction (the answer asks something, or the button was not due): a pause that
    // began meanwhile has nothing of this chat to carry on with, the person decides afterwards (N1)
    if (!weiter && pausiert && !pausiert.plan) pausiert = null
    if (!weiter) weiterNachRunde = null
    if (!lief || !weiter) return
    // a compaction takes a while: what the person wrote meanwhile comes before the order to go on
    if (await halt?.()) return
    await folgeAuftrag($, t.weiter, spr)
  } catch (err) {
    $.ui.toast(t.nichtGesendet(err instanceof Error ? err.message : String(err)))
  } finally {
    if (s) freigeben(s)
  }
}

/** Compacts; true when the compaction ran (a skip or a failure is toasted). */
async function verdichten($: Dollar, befehl: string | null, spr: Sprache): Promise<boolean> {
  const nr = schrittBeginn()
  try {
    // a rewind before the compaction stays one: the compaction replaces the messages, so it is looked for now (review 0b02fb6, L1)
    if (!(await verlaufUnveraendert($))) seitTipp = [null]
    const lief = await verdichtenLauf($, befehl, spr)
    // the compaction replaced the conversation: that is no rewind, the newest message is the new mark (review f4e135b, M3)
    if (lief) {
      const n = ++endeFolge
      const u = await letzteUuid($)
      if (n === endeFolge) endeUuid = u
    }
    return lief
  } finally {
    schrittEnde(nr)
  }
}

/** The promise's value, or 'zeit' once `ms` have passed; without a clock no deadline (A17). The timer is cancelled when the promise comes first. */
async function mitZeit<T>($: Dollar, p: Promise<T>, ms: number): Promise<T | 'zeit'> {
  let uhr: { cancel?: () => void } | undefined
  try {
    return await Promise.race([
      p,
      new Promise<'zeit'>(r => {
        try {
          uhr = $.clock.after(ms, () => r('zeit')) as { cancel?: () => void } | undefined
        } catch {
          // no clock: no deadline
        }
      }),
    ])
  } finally {
    uhr?.cancel?.()
  }
}

async function verdichtenLauf($: Dollar, befehl: string | null, spr: Sprache, zweiter = false): Promise<boolean> {
  const t = TEXTE[spr]
  try {
    const r = await $.session.compact({ instructions: compactAnweisung(befehl) })
    if (r.skip !== undefined) $.ui.toast(t.nichtKomprimiert(r.skip))
    return r.skip === undefined
  } catch (err) {
    const grund = err instanceof Error ? err.message : String(err)
    // `$.session.compact` rejects while a turn runs; auto mode asks right after one ended. Once more,
    // a moment later.
    if (!zweiter && /\bturn\b/i.test(grund) && !/headless/i.test(grund)) {
      await $.clock.sleep(1500).catch(() => undefined)
      return verdichtenLauf($, befehl, spr, true)
    }
    // The VS Code extension runs an SDK session: there compaction only runs as a /compact prompt
    // inside a turn ("not available in a headless (-p / SDK) session"). Run /compact as the
    // person would type it ($.prompt.submit refuses a text starting with "/").
    // Matched on "headless" alone: "SDK" also stands in API errors (@anthropic-ai/sdk), which a
    // second attempt would only hide.
    if (/headless/i.test(grund)) {
      // only the /compact turn itself, not the wait before it: a report turn ending meanwhile counts (review abd57cf, M1)
      const nr = ++verdichtungNr
      // taken right before the command, after the direct attempt that failed (A6)
      const begonnen0 = kompaktBegonnen
      const fertig0 = kompaktFertig
      verdichtung = { nr, bis: Date.now() + SCHRITT_MS }
      verdichtungAbbruch = false
      try {
        // a command that never comes back ends after the time a step may take (A17)
        const lauf = await mitZeit(
          $,
          $.command.run({ command: 'compact', args: compactAnweisung(befehl) ?? '' }).then(
            () => ({ fehler: null as string | null }),
            (e2: unknown) => ({ fehler: e2 instanceof Error ? e2.message : String(e2) }),
          ),
          SCHRITT_MS,
        )
        if (lauf === 'zeit') return ($.ui.toast(t.nichtKomprimiert(t.verdichtungZeit)), false)
        if (lauf.fehler !== null) return ($.ui.toast(t.nichtKomprimiert(lauf.fehler)), false)
        // Esc or an error in the /compact turn, or the engine reporting a begun compaction that never finished (A6); with no signal at all it counts as done
        const gelungen = verdichtungGelungen({ aufgeloest: true, abbruch: verdichtungAbbruch, begonnen: kompaktBegonnen - begonnen0, fertig: kompaktFertig - fertig0 })
        if (!gelungen) $.ui.toast(t.nichtKomprimiert(t.verdichtungAbgebrochen))
        return gelungen
      } finally {
        if (verdichtung?.nr === nr) verdichtung = null
      }
    }
    $.ui.toast(t.nichtKomprimiert(grund))
    return false
  }
}

// Model: the steps the hint names, in its order (CLAUDE.md §3a: compact first, so the stronger
// model still writes the summary), each as the person would type it. A step that fails stops the
// rest: carrying out the task on the wrong model is what the button exists to prevent.
export async function modellWechseln($: Dollar, wahl: Modellwahl, s?: Sperre, aktuell?: Vorher | null, spr: Sprache = 'en', halt?: Halt): Promise<'ok' | 'vorAuftrag' | 'gestoppt'> {
  const t = TEXTE[spr]
  const nr = schrittBeginn()
  try {
    if (!(await modellSetzen($, wahl, aktuell, spr, halt))) return 'gestoppt'
    // model and effort are set, the order is not: a pause now lets the caller keep the order for afterwards (A5)
    if (await halt?.()) return 'vorAuftrag'
    await folgeAuftrag($, umsetzBefehl(wahl, spr), spr)
    return 'ok'
  } catch (err) {
    $.ui.toast(t.nichtGewechselt(err instanceof Error ? err.message : String(err)))
    return 'gestoppt'
  } finally {
    schrittEnde(nr)
    if (s) freigeben(s)
    void mitgliedSchreiben($).catch(() => undefined)
  }
}

/**
 * The part of a switch before its order: the compaction if one is due, /model, /effort. False when it
 * stopped (a compaction that did not run, a halt before /model); throws when /model or /effort fail, with
 * nothing switched that a "back" would have to undo. Not for /effort on Haiku (0.19.0): /model has run, a refused
 * effort is only said. The switch's order and the worker's order (below)
 * both come after it.
 */
async function modellSetzen($: Dollar, wahl: Modellwahl, aktuell: Vorher | null | undefined, spr: Sprache, halt?: Halt): Promise<boolean> {
  const t = TEXTE[spr]
  const vorWechsel = aktuell === undefined ? await aktuellLesen($) : aktuell
  if (wahl.compactOffen && !(await verdichten($, wahl.compactBefehl, spr))) return false
  // no order point: /model and /effort need no network, so a pause lets them run and holds the order
  if (await halt?.(false)) return false
  // saved only now: a switch that stopped before /model leaves nothing to go back from. The first switch saves the
  // model before it in every direction (A18, review 2026-12-21): "↺" shows it, also after a switch up (Sonnet → Opus
  // for a planning). Auto mode's way back up is the escalation's alone and goes through `eskalationsZiel`, so a saved
  // weaker model never leads it down.
  const neuGemerkt = vorherBeimWechsel(await read($, vorher).catch(() => null), vorWechsel ?? null, { modell: wahl.modell, effort: wahl.effort })
  const gemerkt = neuGemerkt !== null ? await vorherMerken($, neuGemerkt) : false
  try {
    await $.command.run({ command: 'model', args: wahl.modell })
  } catch (err) {
    // nothing was switched: what this call saved would be a way "back" to where the session stands
    if (gemerkt) await update($, vorher, () => null).catch(() => undefined)
    throw err
  }
  zuletzt = nachBefehl(zuletzt ?? vorWechsel, 'model', wahl.modell)
  const befehle = await $.command.list().catch(() => [])
  if (befehle.some(c => c.name === 'effort')) {
    try {
      await $.command.run({ command: 'effort', args: wahl.effort })
      zuletzt = nachBefehl(zuletzt, 'effort', wahl.effort)
    } catch (err) {
      // Haiku (0.19.0, pilot step V1): a Claude Code that refuses an effort for Haiku must not undo the switch that ran
      if (wahl.modell !== 'haiku') throw err
      // the old model's effort does not hold for Haiku: the prompt line names none until the next request reports one
      zuletzt = zuletzt && { ...zuletzt, effort: null }
      $.ui.toast(t.effortNichtGesetzt(wahl.effort))
    }
  } else $.ui.toast(t.effortNichtGesetzt(wahl.effort))
  // landed on exactly the saved model (and effort): "↺" has nothing to restore any more (A18)
  const nachher = await read($, vorher).catch(() => null)
  if (nachher !== null && vorherNachWechsel(nachher, { modell: wahl.modell, effort: zuletzt?.effort ?? null }) === null) await update($, vorher, () => null).catch(() => undefined)
  await update($, modellwahl, () => null).catch(() => undefined)
  return true
}

// The model and effort of the main loop's last request (turn.step): what actually ran. The merged
// settings are no stand-in for it, as a project's effortLevel hides the one /effort wrote. A module
// variable: a reload starts it over, and until the next request the settings answer.
let zuletzt: Vorher | null = null

/**
 * What runs after a /model or /effort (typed, or run by the switch buttons): the prompt line must name
 * it before the next request reports it. An argument that names no model or effort changes nothing.
 */
export function nachBefehl(basis: Vorher | null, befehl: 'model' | 'effort', args: string): Vorher | null {
  const wert = args.trim().split(/\s+/)[0]?.toLowerCase() ?? ''
  if (befehl === 'model') return /opus|sonnet|haiku|fable/.test(wert) ? { modell: wert, effort: basis?.effort ?? null } : basis
  if (!basis) return basis
  if (wert === 'auto') return { ...basis, effort: null }
  return /^(?:low|medium|high|xhigh|max)$/.test(wert) ? { ...basis, effort: wert } : basis
}

// Built-in commands that run locally and start no model turn: they get no prompt line.
const LOKALE_BEFEHLE = new Set([
  'add-dir', 'agents', 'clear', 'compact', 'config', 'context', 'cost', 'doctor', 'effort', 'exit', 'export', 'fast',
  'help', 'hooks', 'ide', 'login', 'logout', 'mcp', 'memory', 'model', 'permissions', 'plugin', 'plugins', 'quit',
  'resume', 'rewind', 'status', 'statusline', 'team', 'theme', 'usage', 'vim',
])

/**
 * Model and effort for the prompt line. The model live, as /model shows it: the VS Code dropdown,
 * /model without arguments or a fallback model leave `zuletzt` behind, and a line naming a model the
 * system prompt contradicts would cause exactly the wrong stop it exists to prevent. The effort from
 * the last request while that ran on the same model, else the setting.
 */
async function laufendLesen($: Dollar): Promise<Vorher | null> {
  const live = await $.session.model().catch(() => '')
  const modell = /opus|sonnet|haiku|fable/i.test(live) ? live : (zuletzt?.modell ?? live)
  if (!modell) return null
  const gleich = zuletzt !== null && modellKurz(zuletzt.modell) === modellKurz(modell)
  const effort = (gleich ? zuletzt?.effort : null) ?? (await $.settings.read({ key: 'effortLevel' }).then(w => (typeof w === 'string' ? w : null), () => null))
  return { modell, effort }
}


/** What the session runs on now: the last request's, else /model and the effort setting; null if unreadable. */
async function aktuellLesen($: Dollar): Promise<Vorher | null> {
  if (zuletzt) return zuletzt
  try {
    const modell = await $.session.model()
    const effort = await $.settings.read({ key: 'effortLevel' }).catch(() => undefined)
    return { modell, effort: typeof effort === 'string' ? effort : null }
  } catch {
    return null
  }
}

// Only the first switch saves: after Sonnet high → Sonnet medium, "back" still means the
// model the person had before the switches, not the one in between.
async function vorherMerken($: Dollar, aktuell: Vorher | null): Promise<boolean> {
  if (!aktuell) return false
  try {
    if ((await read($, vorher)) !== null) return false
    await update($, vorher, () => aktuell)
    return true
  } catch {
    // not saved: the reset button just stays away
    return false
  }
}

/** Back to the model and effort from before the first switch; sends no order. True when it worked. */
export async function modellZuruecksetzen($: Dollar, v: Vorher, s?: Sperre, spr: Sprache = 'en'): Promise<boolean> {
  const t = TEXTE[spr]
  try {
    await $.command.run({ command: 'model', args: v.modell })
    zuletzt = nachBefehl(zuletzt ?? v, 'model', v.modell)
    const befehle = await $.command.list().catch(() => [])
    if (v.effort && befehle.some(c => c.name === 'effort')) {
      await $.command.run({ command: 'effort', args: v.effort })
      zuletzt = nachBefehl(zuletzt, 'effort', v.effort)
    }
    // only a saved model this lands on goes: an escalation to Opus xhigh leaves a saved Sonnet for "↺" (A18)
    await update($, vorher, w => (w !== null && gleichesModell(w, v) && w.effort === v.effort ? null : w)).catch(() => undefined)
    $.ui.toast(t.zurueckAuf(`${modellKurz(v.modell)}${v.effort ? ` ${v.effort}` : ''}`))
    return true
  } catch (err) {
    $.ui.toast(t.nichtZurueckgestellt(err instanceof Error ? err.message : String(err)))
    return false
  } finally {
    if (s) freigeben(s)
  }
}

// A step that runs past a turn's end of its own: in VS Code a compaction runs as a /compact turn, and
// a switch compacts before its order goes out. While one runs, that turn's end is no answer for auto
// mode to act on (it would take the model back up in the middle of the switch down), and no button
// starts a second one beside it. Each step with its own start: one that never comes back stops counting
// after its time (SCHRITT_MS unless given) and holds up nothing else. Module variables: a reload starts
// them over.
const SCHRITT_MS = 10 * 60_000
const offeneSchritte = new Map<number, number>()
let schrittNr = 0
const schrittBeginn = (ms = SCHRITT_MS) => {
  const nr = ++schrittNr
  offeneSchritte.set(nr, Date.now() + ms)
  return nr
}
const schrittEnde = (nr: number) => void offeneSchritte.delete(nr)
const schrittLaeuft = () => {
  const jetzt = Date.now()
  for (const [nr, bis] of offeneSchritte) {
    if (jetzt < bis) return true
    offeneSchritte.delete(nr)
  }
  return false
}

// What came last, in order: a prompt of the person's, another source's message, or the start of a turn
// of the main loop. A prompt typed into a running turn comes after that turn's start: its end is then
// not auto mode's to act on, and a chain already under way stops before its next step (2026-11-17,
// review: "Stop, don't implement yet" typed into the turn was followed by the switch and the order all
// the same). A notification that comes in while a chain is under way stops it too: the turn it starts
// may report what changes everything, and that turn's end would not be read while the chain runs.
let folge = 0
let personBei = 0
let andereBei = 0
let rundeBei = 0
/**
 * The person's last prompt that starts a turn (not a local command), and its wall clock: between their send and the
 * start of that turn the chat looks at rest, and a worker's order must not slip in ahead of them. Bounded in time:
 * a prompt typed into a running turn starts no turn of its own. It holds nothing past that (Marius, 16.12.).
 */
let personTippBei = 0
let personTippUhr = 0
const PERSON_START_MS = 15_000
const personStartet = () => personTippBei > rundeBei && Date.now() - personTippUhr < PERSON_START_MS
/** When a pause ended last: the order to go on goes out a moment later, an order of the controller waits for it. */
let pauseEndeBei = 0
/**
 * Asked before a step; true stops the chain. `auftrag` false: no step that needs the network follows
 * at once (between a switch's compaction and its /model), so a pause does not stop it there.
 */
type Halt = (auftrag?: boolean) => Promise<boolean>
export type AutoAbbruch = 'person' | 'runde' | 'aus' | 'pause'
// Counts the pauses begun (review 2026-12-09, L4): a pause that began and ended while a chain waited sends
// its own order to go on; the chain must not act beside it.
let pauseFolge = 0
const AUTO_START_MS = 250

/**
 * The halt of a button's own chain (the Compact button's order to go on, the switch's order; N1): true once the
 * person typed or another message came in since the press, said once. Auto mode's chain has its own, with the pause and
 * its switch (`ketteStarten`).
 */
function knopfHalt($: Dollar, spr: Sprache): Halt {
  const person = personBei
  const andere = andereBei
  let gemeldet = false
  return async () => {
    const gestoert = personBei !== person || andereBei !== andere
    if (gestoert && !gemeldet) {
      gemeldet = true
      $.ui.toast(TEXTE[spr].folgeNichtGesendet)
    }
    return gestoert
  }
}

// Bounds for auto mode, counted from the person's last own prompt: a model that answers every order
// with the same switch hint, or that keeps recommending, must not run on for good. In a worker the count
// starts over with each order of the controller as well: the orders are bounded by TEAM_MAX.
export const AUTO_MAX = 30
let autoFolge = 0
let autoLetzteWahl: string | null = null
let autoLetzterReview: string | null = null
/**
 * The controller's orders sent by auto mode since the person's last prompt. Controller and workers can set each
 * other off (a report starts the controller's turn, which writes an order again), and since 16.12. no click stops
 * a repeated order (plan docs/plans/2026-12-16-team-ohne-bestaetigung.md). 100: between two prompts of the person a
 * controller hands out 2–10 orders, a night run over a whole plan about 40; 100 never holds a working day, and
 * still ends a loop after hours instead of never. Kept apart from AUTO_MAX (review 2e9cabb, M5): a chat's own
 * chain stays bounded at 30.
 */
export const TEAM_MAX = 100
let teamFolge = 0
/** The bound was said in this stretch: the toast comes once, not at every answer. */
let teamGrenzeGemeldet = false
/** Prompts of its own the panel started for dropped orders since the person's last prompt (C1): bounded by ANSTOSS_MAX. */
let anstossFolge = 0
/** A new stretch of auto mode's chain: the same switch or review again is no loop. */
function ketteNeu() {
  autoFolge = 0
  autoLetzteWahl = null
  autoLetzterReview = null
}
/** The person's own prompt starts auto mode's counts over. */
export function autoNeu() {
  ketteNeu()
  teamFolge = 0
  teamGrenzeGemeldet = false
  anstossFolge = 0
}

/**
 * Carries out auto mode's steps in order; each is the same action its button runs. `abbruch` is asked
 * before every step and before an order goes out: the person wrote, another message came in, auto
 * mode was switched off, or the pause is on.
 */
export async function autoAusfuehren(
  $: Dollar,
  plan: { schritte: AutoSchritt[]; wartet: AutoWartet },
  spr: Sprache = 'en',
  abbruch?: (auftrag?: boolean) => Promise<AutoAbbruch | null>,
) {
  const t = TEXTE[spr]
  if (plan.wartet) $.ui.toast(plan.wartet === 'frage' ? t.autoPause.frage : t.autoHalt.agenten)
  if (plan.schritte.length === 0) return
  let gemeldet = false
  // why the chain stopped last: only a pause holds the rest of it for afterwards (A5)
  let haltGrund: AutoAbbruch | null = null
  const halt: Halt = async auftrag => {
    const grund = (await abbruch?.(auftrag)) ?? null
    if (grund && !gemeldet) $.ui.toast(t.autoHalt[grund])
    gemeldet = gemeldet || grund !== null
    if (grund) haltGrund = grund
    return grund !== null
  }
  const merken = (rest: AutoSchritt[]) => {
    if (haltGrund === 'pause') pauseKetteMerken(rest, spr)
  }
  const nr = schrittBeginn()
  let nachReviewFrage = false
  try {
    for (let i = 0; i < plan.schritte.length; i++) {
      const s = plan.schritte[i]!
      if (await halt()) return merken(plan.schritte.slice(i))
      // The way back up sends no order and starts no turn: it is not counted. If it fails, nothing
      // follows: the escalation must not be taken over by the model that raised it.
      if (s.art === 'zurueck') {
        if (!(await modellZuruecksetzen($, s.auf, undefined, spr))) return
        continue
      }
      if (autoFolge >= AUTO_MAX) return $.ui.toast(t.autoPause.grenze(AUTO_MAX))
      if (s.art === 'modell') {
        // without the /compact text: a model that repeats its hint words the command anew each time
        const marke = JSON.stringify([s.wahl.modell, s.wahl.effort, s.wahl.plan, s.wahl.planung])
        if (marke === autoLetzteWahl) return $.ui.toast(t.autoPause.gleich)
        autoLetzteWahl = marke
        autoFolge++
        $.ui.toast(t.autoSchritt.modell(`${modellName(s.wahl.modell)} ${s.wahl.effort}`))
        const lief = await modellWechseln($, s.wahl, undefined, undefined, spr, halt)
        // stopped by the pause between /model and the order: model and effort stand, the order follows the pause, not "carry on" (A5)
        if (lief === 'vorAuftrag') return merken([{ art: 'auftrag', text: umsetzBefehl(s.wahl, spr) }, ...plan.schritte.slice(i + 1)])
        continue
      }
      // anything else lies between two switches: the same hint after it is a new stage's, not a loop
      autoLetzteWahl = null
      if (s.art === 'review') {
        if (s.befehl === autoLetzterReview) return $.ui.toast(t.autoHalt.review)
        autoLetzterReview = s.befehl
        autoFolge++
        $.ui.toast(t.autoSchritt.review)
        if (!(await reviewAbschicken($, s.stand, s.befehl, spr))) return
        // a review in the background: what follows (its compaction) waits for the end of the review's own
        // turn; if that turn ends asking the person something, the compaction sends no order to go on
        if (s.stand.parallel && startetParallelReview(s.befehl)) {
          const ende = await rundeAbwarten($)
          // interrupted or failed: the review may never have started, the person decides (as at any turn's end)
          if (ende === 'abbruch') return $.ui.toast(t.autoNicht(t.autoGrund.abbruch))
          if (ende === 'zeit') return $.ui.toast(t.autoHalt.reviewRunde)
          // M2: a subagent other than the reviewer holds the compaction back, as without "Parallel"
          const h = await read($, reviewHintergrund).catch(() => null)
          if (andereAgenten(await laufendeAgenten($), h)) return $.ui.toast(t.autoHalt.agenten)
          nachReviewFrage = await letzteAntwort($).then(offeneFrage, () => true)
        }
      } else if (s.art === 'compact') {
        autoFolge++
        const weiter = s.weiter && !nachReviewFrage
        $.ui.toast(weiter ? t.autoSchritt.compact : t.autoSchritt.compactWartet)
        await komprimieren($, s.befehl, undefined, spr, weiter, halt)
      } else if (s.art === 'auftrag') {
        autoFolge++
        await folgeAuftrag($, s.text, spr)
      } else {
        autoFolge++
        $.ui.toast(t.autoSchritt.eskalation)
        const name = `${modellKurz(s.auf.modell)}${s.auf.effort ? ` ${s.auf.effort}` : ''}`
        await folgeAuftrag($, t.eskalation(name), spr)
      }
    }
  } catch (err) {
    $.ui.toast(t.nichtGesendet(err instanceof Error ? err.message : String(err)))
  } finally {
    schrittEnde(nr)
  }
}

type AutoPlan = { schritte: AutoSchritt[]; wartet: AutoWartet }

/** What a chain is compared with: the counts of the person's prompts, other messages and pauses when it was decided on. */
type KettenStand = { person: number; andere: number; pause: number }

/**
 * Starts a chain a moment from now. Held as a running step from now on, so no button starts beside it.
 * Started by the clock, not from the calling hook: a command is refused inside a hook the turn waits on,
 * and a compaction while the turn still runs. The hold covers the wait alone and lapses by itself: a
 * callback that never runs must not block the row. The chain holds its own step from its first line on.
 * `stand`: the counts from the start of the turn's end handler that decided the chain (A8), not from now: what came in
 * during the handler's reads must stop it. Default (a chain held for after a pause): now.
 */
function ketteStarten($: Dollar, plan: AutoPlan, spr: Sprache, stand: KettenStand = { person: personBei, andere: andereBei, pause: pauseFolge }) {
  const abbruch = async (auftrag = true): Promise<AutoAbbruch | null> => {
    if (personBei !== stand.person) return 'person'
    if (andereBei !== stand.andere) return 'runde'
    if ((pauseAn || pauseFolge !== stand.pause) && auftrag) return 'pause'
    // unreadable: off, the chain stops rather than acting on a guess
    return (await read($, auto).catch(() => false)) ? null : 'aus'
  }
  const nr = schrittBeginn(AUTO_START_MS + 10_000)
  try {
    $.clock.after(AUTO_START_MS, () => {
      const lauf = autoAusfuehren($, plan, spr, abbruch)
      schrittEnde(nr)
      void lauf.catch(() => undefined)
    })
  } catch {
    schrittEnde(nr)
  }
}

// ---------- Pause (2026-12-05) ----------
// One switch in the store for every chat on this machine ("gleich kein Internet mehr"). Soft: a running
// turn gets an order into it, after the tool calls under way, to secure its state and end; its subagents
// get their next tool calls refused; no chain of auto mode starts. Nothing is aborted the way Escape does.
// When the pause is lifted only the chats it stopped carry on, and not one the person wrote to meanwhile.
// The store has no watch: each session polls it. Module variables: a reload starts them over.

const PAUSE_POLL_MS = 2000
// the orders go out by the clock, never awaited inside the hook that noticed the switch
const PAUSE_SENDEN_MS = 50
let pauseAn = false
// Since 2026-12-09 two kinds: "netz" (the internet may go) and "konto" (an account switch with claude-switch:
// only what stands in the chat and in files counts afterwards, so the order asks for a note of the working state). The kind of the pause
// last seen on; it stays when the pause ends, so the order to go on knows which pause that was. A value
// without `art` (an older panel on this machine) is "netz".
// Since 2026-12-15 a third: "rechner" (a machine switch: only git survives, every chat leaves a handover file).
export type PauseArt = 'netz' | 'konto' | 'rechner'
let pauseArt: PauseArt = 'netz'
/** When the pause on now began (the store's `seit`), null when unknown. */
let pauseSeit: number | null = null
/** The machine-switch pause whose order is being sent (a variable, set before any wait: two reads at once send once). */
let rechnerImGang: number | null = null
/**
 * The pause on now was a machine-switch pause in this chat at some point (reset when a pause begins, set at each sight of
 * the kind). Its end never carries on, whatever kind it was turned into meanwhile (review 2026-12-15, H1).
 */
let warRechner = false
/**
 * The end of the latest machine-switch pause this chat knows (wall clock, 0: none): a worker turns down every order
 * written before it (review 2e9cabb, H1). Read from the store's pause value, which every way of lifting it writes as
 * `{ an: false, seit: <end>, art }`, so a chat that never saw the pause on knows it too.
 */
let rechnerEndeBei = 0
/** The account file's content when the account-switch pause began, and the file; null when unreadable. */
let pauseKonto: string | null = null
let pauseDatei: string | null = null
/** The main loop's running turn, and whether the pause order is in it (sent into it, or the turn it started). */
let laufend: { turnId: string; gewarnt: boolean } | null = null
/** This chat was stopped by the pause: what it carries on with afterwards (a held chain, else the order to go on), and after which kind of pause. */
type Pausiert = { personBei: number; plan?: AutoPlan; spr?: Sprache; art?: PauseArt }
let pausiert: Pausiert | null = null
/** The person wrote to this chat (or pressed one of its buttons) during the pause: it is theirs until the pause ends. */
let pauseUebernommen = false
/** Lifted while a turn still ran: whether to carry on is decided at that turn's end, on its answer. */
let weiterNachRunde: Pausiert | null = null
/**
 * The last real answer (not the panel's own compaction turn) asked the person something: the order to go on after a pause
 * must not go out over it, also when a compaction ran in between and the newest answer is its summary (N1).
 */
let letzteFrage = false
let pauseUhr: { cancel: () => void } | null = null
// reads that overtake each other: only the newest one applied counts
let pauseLeseNr = 0
let pauseAngewandt = 0

const istPauseBefehl = (text: string) => [DE.pauseBefehl, EN.pauseBefehl, DE.kontoBefehl, EN.kontoBefehl].includes(text) || istRechnerBefehl(text)

/** The store's pause switch as read: on or off, its kind, and the account it began on. */
export function pauseWert(w: unknown): { an: boolean; art: PauseArt; seit: number | null; konto: string | null; datei: string | null } {
  const o = (typeof w === 'object' && w !== null ? w : {}) as { an?: unknown; art?: unknown; seit?: unknown; konto?: unknown; datei?: unknown }
  const text = (x: unknown) => (typeof x === 'string' && x.trim() ? x.trim() : null)
  return {
    an: o.an === true,
    art: o.art === 'konto' ? 'konto' : o.art === 'rechner' ? 'rechner' : 'netz',
    seit: typeof o.seit === 'number' && Number.isFinite(o.seit) && o.seit > 0 ? o.seit : null,
    konto: text(o.konto),
    datei: text(o.datei),
  }
}

/**
 * The account claude-switch has active: `current` in its store (`CLAUDE_SWITCH_STORE`, else
 * `~/.claude-accounts`), trimmed; null when unreadable or empty, which never counts as a switch.
 */
async function kontoDateiPfad($: Dollar): Promise<string | null> {
  const lesen = (p: Promise<string | undefined>) => p.then(w => (w && w.trim() ? w.trim() : null), () => null)
  const eigen = await lesen($.env.get('CLAUDE_SWITCH_STORE'))
  const heim = eigen ? null : ((await lesen($.env.get('USERPROFILE'))) ?? (await lesen($.env.get('HOME'))))
  const ordner = eigen ?? (heim ? `${heim.replace(/[\\/]+$/, '')}/.claude-accounts` : null)
  return ordner ? `${ordner.replace(/[\\/]+$/, '')}/current` : null
}

/** The account in the file: `datei` as the pause names it (review 2026-12-09, L6: one file for every chat), else this process's own. */
async function kontoLesen($: Dollar, datei?: string | null): Promise<string | null> {
  const pfad = datei ?? (await kontoDateiPfad($))
  if (!pfad) return null
  return $.fs.read(pfad).then(t => String(t).trim() || null, () => null)
}

/**
 * An account-switch pause ends by itself once the account file names another account than at its start
 * (claude-switch has run). Every chat on the machine checks; several writing the same end is harmless.
 * The same account again, or an unreadable file, leaves the pause to be lifted by hand.
 */
async function kontoPruefen($: Dollar) {
  if (!pauseAn || pauseArt !== 'konto' || pauseKonto === null) return
  const jetzt = await kontoLesen($, pauseDatei)
  if (jetzt === null || jetzt === pauseKonto) return
  // still the pause this chat knows (not lifted, nor begun anew meanwhile)
  const w = pauseWert(await $.store.get(PAUSE_KEY).catch(() => undefined))
  if (!w.an || w.art !== 'konto' || w.konto !== pauseKonto) return
  await $.store.set(PAUSE_KEY, { an: false, seit: Date.now(), art: 'konto' })
  $.ui.toast(TEXTE[await read($, sprache).catch((): Sprache => 'en')].kontoGewechselt(jetzt))
}

const spaeter = ($: Dollar, fn: () => Promise<unknown>) => {
  try {
    $.clock.after(PAUSE_SENDEN_MS, () => void fn().catch(() => undefined))
  } catch {
    void fn().catch(() => undefined)
  }
}

/** Sends one order of the pause or the handover; true when it entered the session, false when it was dropped or refused (said). */
async function auftragSenden($: Dollar, text: (t: typeof DE) => string, wait: boolean): Promise<boolean> {
  const t = TEXTE[await read($, sprache).catch((): Sprache => 'en')]
  try {
    const r = wait ? await $.prompt.submit({ text: text(t), asUser: true }) : await $.prompt.submit({ text: text(t), wait: false, asUser: true })
    if (r.drop !== undefined) {
      $.ui.toast(t.nichtGesendet(r.drop))
      return false
    }
    return true
  } catch (err) {
    $.ui.toast(t.nichtGesendet(err instanceof Error ? err.message : String(err)))
    return false
  }
}

/**
 * Reads the switch; on a change starts or ends the pause for this chat, else checks the running turn again.
 * `amEnde`: read at a turn's end, which itself decides what follows (no order into the turn that ends).
 * `personJetzt`: the read comes from a prompt of the person's (A10): a pause this read finds begun makes the chat theirs
 * at once, no order of the pause goes into the turn they just wrote into.
 */
async function pauseLesen($: Dollar, amEnde = false, personJetzt = false) {
  const nr = ++pauseLeseNr
  const wert = await $.store.get(PAUSE_KEY).then(pauseWert, () => null)
  // unreadable: nothing changes; overtaken by a newer read: that one decides
  if (wert === null || nr < pauseAngewandt) return
  pauseAngewandt = nr
  const an = wert.an
  const warAn = pauseAn
  pauseAn = an
  // a running pause may change its kind (⇄ during a pause for the internet): no second order, the next
  // line and the order to go on take the new kind
  if (an) {
    pauseArt = wert.art
    pauseKonto = wert.konto
    pauseDatei = wert.datei
    pauseSeit = wert.seit
    if (!warAn) warRechner = false
    if (wert.art === 'rechner') warRechner = true
  }
  // a machine-switch pause that is over (also one this chat saw turned into another kind): orders from before it are void
  if (!an && wert.seit !== null && (wert.art === 'rechner' || (warAn && warRechner))) rechnerEndeBei = Math.max(rechnerEndeBei, wert.seit)
  // the transition first, before any wait: a read at the same moment then sees it done
  if (an && !warAn) await pauseBeginnt($, amEnde, personJetzt)
  else if (!an && warAn) pauseEndet($, amEnde)
  else if (an && !amEnde && !personJetzt) pauseWarnen($)
  if (an && personJetzt) {
    pauseUebernommen = true
    pausiert = null
  }
  if (an) await rechnerAuftragPruefen($, amEnde).catch(() => undefined)
  // overtaken by a newer read while this one waited: the newer one shows (A14)
  if (pauseAngewandt !== nr) return
  const zeigen = pauseAn ? pauseArt : false
  if ((await read($, pause).catch(() => null)) !== zeigen && pauseAngewandt === nr) await update($, pause, () => zeigen).catch(() => undefined)
}

/**
 * The order into the running turn, once per turn; none while the chat is the person's. Checked and
 * marked without a wait in between: two reads at the same moment send it once.
 */
function pauseWarnen($: Dollar): boolean {
  const l = laufend
  // the machine-switch order (it names a file) goes out from rechnerAuftragPruefen
  if (!pauseAn || pauseArt === 'rechner' || warRechner || !l || l.gewarnt || pauseUebernommen) return false
  l.gewarnt = true
  pausiert ??= { personBei }
  const art = pauseArt
  // the order goes out a moment later: by then the pause may have ended, become another kind or the chat the person's (A10)
  spaeter($, async () => {
    if (!pauseAn || pauseUebernommen || pauseArt !== art) return
    await auftragSenden($, t => (art === 'konto' ? t.kontoBefehl : t.pauseBefehl), false)
  })
  return true
}

/** The handover file of this chat: `<tab title key>-<first 8 characters of the session id>.md` (two chats never share one). */
async function rechnerPfad($: Dollar): Promise<string> {
  const id8 = uebergabeId8(await $.session.id().catch(() => '')) ?? Math.random().toString(16).slice(2, 10).padEnd(8, '0')
  return `${UEBERGABE_ORDNER}/${uebergabeDateiname(await titelLesen($, true), id8)}`
}

/** Whether the machine-switch pause that began at `seit` still holds and this chat is still the pause's. */
const rechnerPauseNoch = (seit: number) => pauseAn && pauseArt === 'rechner' && pauseSeit === seit && !pauseUebernommen

/**
 * The order of a machine-switch pause, once per chat and pause (the start of the pause is the mark): into the
 * running turn after its tool calls under way, else (a chat at rest, a turn's end) as a prompt of its own that waits
 * until the session rests. Also a chat at rest gets it, as it loses its history too; not one without a history
 * (no turn yet) and not one the person has taken over. The mark is set before the order goes out, and the order is
 * looked at once more right before it does (the pause may have ended in the moment between).
 */
async function rechnerAuftragPruefen($: Dollar, amEnde: boolean) {
  const seit = pauseSeit
  if (!pauseAn || pauseArt !== 'rechner' || seit === null || pauseUebernommen || rechnerImGang === seit) return
  // set before any wait: two reads at the same moment send once
  rechnerImGang = seit
  const vorbei = () => {
    if (rechnerImGang === seit) rechnerImGang = null
  }
  try {
    if ((await read($, rechnerAuftrag).catch(() => null)) === seit) return vorbei()
    if ((await $.session.turns().catch(() => 0)) === 0) return vorbei()
    // a turn that was warned by another pause's order ends first; its end brings the order (laufend is null then)
    if (!amEnde && laufend?.gewarnt === true) return vorbei()
    const pfad = await rechnerPfad($)
    const rolle = rolleZeile(await read($, team).catch(() => null))
    // the pause may have ended, or the chat become the person's, while we read
    if (!rechnerPauseNoch(seit)) return vorbei()
    // the chat is the pause's from here: marked before the write, taken back if the pause ended during it
    const hatte = pausiert
    const meine: Pausiert = hatte ?? { personBei }
    pausiert = meine
    await update($, rechnerAuftrag, () => seit)
    if (!rechnerPauseNoch(seit)) {
      if (pausiert === meine) pausiert = hatte
      return vorbei()
    }
    const senden = async (wait: boolean) => {
      // a moment passed since: the pause may have ended, nobody is to get an order of it then
      if (!rechnerPauseNoch(seit)) {
        vorbei()
        await update($, rechnerAuftrag, v => (v === seit ? null : v)).catch(() => undefined)
        return
      }
      await auftragSenden($, t => t.rechnerBefehl(pfad, rolle), wait)
    }
    const l = laufend
    if (l && !l.gewarnt && !amEnde) {
      l.gewarnt = true
      spaeter($, () => senden(false))
    } else {
      // without wait: false, so it waits until the session rests
      spaeter($, () => senden(true))
    }
  } catch {
    vorbei()
  }
}

// ---------- Machine switch, the new machine (2026-12-15) ----------

/** Last look into the handover folder (ms): at most one in UEBERGABEN_ABSTAND_MS unless forced. */
let uebergabenBei = 0
const UEBERGABEN_ABSTAND_MS = 30_000
/** A takeover is under way (set before any wait): a second press must not send a second order. */
let uebernimmt = false
/** The handover this chat took over (set before the order goes out; the atom `uebernommen` keeps it over a reload). */
let uebernommenDatei: string | null = null
/** The press of Live, ⚡ (towards fast) or ⏏ (starting the pause) that waits for its second within BESTAETIGEN_MS (C4). One at a time, over all three. */
let bestaetigung: Bestaetigung = null

/**
 * The handover files in `.claude/uebergabe/` of the repo, into the atom the button draws its number from. A missing
 * folder or a refused read is an empty list, never an error.
 */
async function uebergabenLesen($: Dollar, erzwingen = false): Promise<string[]> {
  const jetzt = Date.now()
  if (!erzwingen && jetzt - uebergabenBei < UEBERGABEN_ABSTAND_MS) return read($, uebergaben).catch(() => [])
  uebergabenBei = jetzt
  const wurzel = await wurzelLesen($)
  const dateien = wurzel
    ? await $.fs.list(`${wurzel.replace(/[\\/]+$/, '')}/${UEBERGABE_ORDNER}`).then(
        eintraege => uebergabeDateien(eintraege.filter(x => x.kind === 'file').map(x => x.name)),
        () => [] as string[],
      )
    : []
  const alt = await read($, uebergaben).catch(() => [] as string[])
  if (JSON.stringify(alt) !== JSON.stringify(dateien)) await update($, uebergaben, () => dateien).catch(() => undefined)
  return dateien
}

/**
 * Writes the claims of the handover store through `aendern` (old claims → new ones, null: nothing to write). Read and
 * written with the store's version, so two chats at once do not overwrite each other (three tries); an engine that
 * answers the versioned read with the bare value gets a plain write. Gives back what was written, null for nothing.
 */
const belegAendern = ($: Dollar, aendern: (alt: UebergabeBeleg) => UebergabeBeleg | null) =>
  speicherAendern($, UEBERGABE_KEY, alt => aendern(uebergabeBelegtAus(alt)))

/**
 * Writes the value of a store key through `aendern` (old value → new one, null: nothing to write). Read and written with
 * the store's version, so two chats at once do not overwrite each other (three tries); an engine that answers the
 * versioned read with the bare value gets a plain write. Gives back what was written, null for nothing; throws "store busy"
 * when three tries found the key changed under it (A16, review 2026-12-21: the protocols read, changed and wrote without it).
 */
export async function speicherAendern<T>($: Dollar, key: string, aendern: (alt: unknown) => T | null): Promise<T | null> {
  for (let versuch = 0; versuch < 3; versuch++) {
    let alt: unknown
    let stand: number | null = null
    try {
      const r = await $.store.get(key, { isVersioned: true })
      if (typeof r?.version !== 'number') throw new Error('unversioned')
      alt = r.value
      stand = r.version
    } catch {
      alt = await $.store.get(key).catch(() => undefined)
    }
    const neu = aendern(alt)
    if (neu === null) return null
    if (stand === null) {
      await $.store.set(key, neu)
      return neu
    }
    if ((await $.store.set(key, neu, { ifVersion: stand })).isSet) return neu
  }
  throw new Error('store busy')
}

/** Whether this chat can take a handover over: none taken yet (in this process or before a reload), no takeover under way, no history. */
async function uebernahmeFrei($: Dollar): Promise<boolean> {
  if (uebernimmt || uebernommenDatei !== null) return false
  if ((await read($, uebernommen).catch(() => 'x')) !== null) return false
  // an unreadable count counts as a history: nothing is taken over blind
  return (await $.session.turns().catch(() => 1)) === 0
}

/**
 * The press of ⏏ on the new machine with handovers lying there, in a chat without a history: this chat takes the one
 * that fits it (its tab title names it, else the next free one), the claim goes into the store first, the role of the
 * file is taken over, and the order to read it and carry on goes out. Once per chat. Nothing is written or deleted
 * here: the model deletes the file.
 */
async function uebergabeUebernehmen($: Dollar) {
  if (uebernimmt || uebernommenDatei !== null) return
  uebernimmt = true
  const t = TEXTE[await read($, sprache).catch((): Sprache => 'en')]
  try {
    if ((await read($, uebernommen).catch(() => 'x')) !== null) return
    const dateien = await uebergabenLesen($, true)
    const schluessel = uebergabeSchluessel(await titelLesen($, true))
    const sitzung = (await $.session.id().catch(() => '')).slice(0, 8)
    const belegt = uebergabeBelegtAus(await $.store.get(UEBERGABE_KEY).catch(() => undefined))
    const wahl = uebergabeWaehlen(dateien, schluessel, belegt, sitzung, Date.now())
    if (wahl.datei === null) return void $.ui.toast(wahl.grund === 'belegt' ? t.uebergabeBelegt : t.uebergabeKeine)
    const datei = wahl.datei
    // before any wait: from here ⏏ is the pause button of this chat again, and a second press takes nothing over
    uebernommenDatei = datei
    const jetzt = Date.now()
    const belegung = await belegAendern($, alt => {
      const b = alt[datei]
      // another chat claimed it in the moment since we looked
      return b && b.sitzung !== sitzung && jetzt - b.at <= UEBERGABE_BELEGT_MS ? null : uebergabeBelegen(alt, datei, sitzung, jetzt)
    }).then(
      b => ({ b }),
      (err: unknown) => ({ fehler: err instanceof Error ? err.message : String(err) }),
    )
    // not written (the store stayed busy, or refused): said as that, not as "another chat has it" (A12)
    if ('fehler' in belegung) {
      uebernommenDatei = null
      return void $.ui.toast(t.uebergabeNichtGespeichert(belegung.fehler))
    }
    if (belegung.b === null) {
      uebernommenDatei = null
      return void $.ui.toast(t.uebergabeBelegt)
    }
    const wurzel = (await wurzelLesen($)).replace(/[\\/]+$/, '')
    let text: string
    try {
      text = String(await $.fs.read(`${wurzel}/${UEBERGABE_ORDNER}/${datei}`))
    } catch (err) {
      // not read: only this chat's own claim goes back (another chat's stays), so another try or chat can have the file
      uebernommenDatei = null
      await belegAendern($, alt => uebergabeBelegtZurueck(alt, datei, sitzung)).catch(() => undefined)
      return void $.ui.toast(t.uebergabeNichtGelesen(err instanceof Error ? err.message : String(err)))
    }
    await update($, uebernommen, () => datei).catch(() => undefined)
    // the role the file names, unless the person has given this chat one already; a worker without a name gets the file's key
    const rolle = uebergabeRolle(text)
    const rolleGesetzt = rolle !== null && !(await read($, team).catch(() => null))
    if (rolle && rolleGesetzt) {
      await teamSetzen($, rolle.rolle === 'arbeiter' && !rolle.name ? { ...rolle, name: uebergabeBasis(datei) } : rolle)
      await mitgliedSchreiben($)
    }
    const titel = uebergabeBasis(datei)
    const gesendet = await auftragSenden($, tt => tt.rechnerWeiter(`${UEBERGABE_ORDNER}/${datei}`, titel), true)
    if (!gesendet) {
      // the order did not enter the session: the takeover is taken back, the file and the role are free again (A12)
      uebernommenDatei = null
      await update($, uebernommen, () => null).catch(() => undefined)
      await belegAendern($, alt => uebergabeBelegtZurueck(alt, datei, sitzung)).catch(() => undefined)
      if (rolleGesetzt) {
        await teamSetzen($, null).catch(() => undefined)
        await mitgliedLoeschen($).catch(() => undefined)
      }
      return
    }
    $.ui.toast(t.uebergabeUebernommen(datei))
    if (wahl.grund === 'frei' && schluessel !== titel) $.ui.toast(t.uebergabeUmbenennen(titel))
  } finally {
    uebernimmt = false
  }
}

/** Lifts an old machine-switch pause: the person is back on this machine. Never an order to carry on. */
async function rechnerZurueck($: Dollar) {
  const w = pauseWert(await $.store.get(PAUSE_KEY).catch(() => undefined))
  if (!rechnerPauseAlt(w, Date.now())) return
  await $.store.set(PAUSE_KEY, { an: false, seit: Date.now(), art: 'rechner' })
  $.ui.toast(TEXTE[await read($, sprache).catch((): Sprache => 'en')].rechnerZurueck)
}

async function pauseBeginnt($: Dollar, amEnde: boolean, personJetzt = false) {
  pauseFolge++
  // the person's own prompt is what this read comes from: the chat is theirs from the start of the pause (A10)
  pauseUebernommen = personJetzt
  weiterNachRunde = null
  if (personJetzt) {
    pausiert = null
    return
  }
  if (!amEnde && pauseWarnen($)) return
  // no turn runs, but a subagent in the background or a step of auto mode's (a compaction) does
  const stand = personBei
  const arbeitet = schrittLaeuft() || (await agentenLaufen($))
  // lifted again meanwhile, or the person wrote while the agents were asked (A9): nothing left to mark
  if (arbeitet && pauseAn && !pauseUebernommen && personBei === stand) pausiert ??= { personBei: stand }
}

function pauseEndet($: Dollar, amEnde: boolean) {
  // the kind of the pause that ended decides the order to go on (an account switch: read the note first)
  const p: Pausiert | null = pausiert ? { ...pausiert, art: pauseArt } : null
  pausiert = null
  pauseUebernommen = false
  pauseEndeBei = Date.now()
  // a machine-switch pause never carries on: the work lies on the other machine now, two machines at one task would be harm.
  // It counts whatever kind it was turned into since (⇄ during it is refused, an older panel may still write it): no held
  // chain, no order to go on.
  if (warRechner) {
    pausiert = null
    weiterNachRunde = null
    // a controller's orders held from before the switch go too (review 2e9cabb, H1); one held later still carries the
    // time its answer wrote it, and a worker turns it down
    if (gehalten.length > 0 || wartend.length > 0)
      void inVerteilKette(async () => {
        const ende = rechnerEndeBei || pauseEndeBei
        const n = gehalten.filter(g => g.at < ende).length + wartend.filter(g => g.at < ende).length
        if (n === 0) return
        gehalten = gehalten.filter(g => g.at >= ende)
        wartend = wartend.filter(g => g.at >= ende)
        $.ui.toast(TEXTE[await read($, sprache).catch((): Sprache => 'en')].auftraegeRechner(n))
        await gehaltenZeigen($)
      })
    return
  }
  // only a chat the pause stopped, and only if the person has not written to it since
  if (!p || p.personBei !== personBei) return
  // the turn the pause order ended still runs (or ends right now): its answer decides
  if (laufend || amEnde) weiterNachRunde = p
  else void weiterMachen($, p).catch(() => undefined)
}

/** Esc in a turn of the pause: the person took the chat over; what the pause would carry on with is void (A11). */
function abbruchDurchPerson() {
  if (pauseAn) {
    pauseUebernommen = true
    pausiert = null
  }
  weiterNachRunde = null
}

/**
 * A chain that stopped at the pause with steps left (the order of a switch whose /model has run): they are kept for the
 * pause's end, in place of the order to go on (A5). Not in a chat the person took over, not in a machine-switch pause.
 */
function pauseKetteMerken(schritte: AutoSchritt[], spr: Sprache) {
  if (!pauseAn || pauseUebernommen || warRechner || schritte.length === 0) return
  pausiert = { personBei: pausiert?.personBei ?? personBei, plan: { schritte, wartet: null }, spr }
}

/**
 * After the pause: the chain it held, else the order to go on, but not over an answer that asks the person
 * something (review 2026-12-05, H1: "Carry on" went out after "Shall I implement plan X?").
 */
async function weiterMachen($: Dollar, p: Pausiert, antwort?: string) {
  const text = antwort ?? (await letzteAntwort($).catch(() => '?'))
  const t = TEXTE[await read($, sprache).catch((): Sprache => 'en')]
  // paused again meanwhile: it waits for that one; written to meanwhile: it is the person's
  if (pauseAn) {
    pausiert ??= p
    return
  }
  if (p.personBei !== personBei) return
  if (p.plan && p.spr) {
    $.ui.toast(t.pauseWeiter)
    return ketteStarten($, p.plan, p.spr)
  }
  if (offeneFrage(text) || letzteFrage) return $.ui.toast(t.pauseFrage)
  $.ui.toast(t.pauseWeiter)
  // without wait: false, so it waits until the session rests; a message of the person's or another source's, or a
  // pause, that comes before it enters overtakes it (review 05233ff, L1: the same check as every follow-up order). After
  // another source's (a report) it is decided anew on what that turn answers, not lost (review 8ef967c, L1)
  const seit = { person: personBei, andere: andereBei }
  const spr = await read($, sprache).catch((): Sprache => 'en')
  // not beside a chain auto mode started at that turn's end (review 422b170, Low 4): known once the end is handled
  const neuEntscheiden = async (): Promise<unknown> => (rundeEndet ? spaeter($, neuEntscheiden) : schrittLaeuft() ? undefined : weiterMachen($, p))
  spaeter($, async () => {
    // written to in the moment before it goes: dropped here already (the submit hook checks the wait until the chat rests)
    const ueberholt = auftragUeberholt(seit, { person: personBei, andere: andereBei, pauseFremd: pauseAn && !pauseUebernommen })
    if (!ueberholt && (await folgeAuftrag($, p.art === 'konto' ? TEXTE[spr].kontoFortsetzen : TEXTE[spr].pauseFortsetzen, spr, seit))) return
    if (personBei === seit.person && andereBei !== seit.andere) {
      // the message's turn runs or is about to: its end decides; over already: now
      if (laufend !== null || andereBei > rundeBei) weiterNachRunde = p
      else await neuEntscheiden()
    } else if (ueberholt) $.ui.toast(TEXTE[spr].auftragUeberholt)
  })
}

/** The lines the panel puts beside a prompt: the context line and the team line, read together (A19). */
async function kontextZeilen($: Dollar): Promise<string[]> {
  // the line names the mode: a read or switch still under way ends first, and a prompt right after the start reads it
  await modusNacheinander(async () => {
    if ((await read($, modus)) === null) await modusErmitteln($)
  }).catch(() => undefined)
  const [lauf, einst, teamLinie, mz, mq] = await Promise.all([
    laufendLesen($).catch(() => null),
    einstellungenLesen($).catch(() => null),
    teamZeileLesen($).catch(() => null),
    read($, modus).catch(() => null),
    read($, modusQuelle).catch((): 'repo' | 'rechner' => 'rechner'),
  ])
  return [kontextZeile(lauf, einst, mz === 'schnell' ? mq : null), ...(teamLinie ? [teamLinie] : [])]
}

/** The machine's mode: the store's switch, else the user setting `env.MAY_KIT_WORKING_MODE`, else careful. */
async function rechnerModusLesen($: Dollar): Promise<'schnell' | 'sorgfaeltig'> {
  const gespeichert = await $.store.get(MODUS_KEY).catch(() => undefined)
  return rechnerModus(gespeichert, await envLesen($))
}

/** The user setting `env`; a read by key answers the key's value, a host that answers the whole settings object is read the same way. */
async function envLesen($: Dollar): Promise<unknown> {
  return $.settings.read({ key: 'env' }).then(
    w => (typeof w === 'object' && w !== null && 'env' in w ? (w as { env?: unknown }).env : w),
    () => undefined,
  )
}

/** Reading and writing the mode run one after the other: an older read must not overwrite a newer one. */
let modusKette: Promise<unknown> = Promise.resolve()
function modusNacheinander(lauf: () => Promise<unknown>): Promise<unknown> {
  const dran = modusKette.then(lauf)
  modusKette = dran.catch(() => undefined)
  return dran
}

/** The mode in effect and where it comes from, into the atoms. */
async function modusErmitteln($: Dollar) {
  // `.claude/working-mode` first; projects that predate it keep `.claude/arbeitsmodus`
  // a file that is there but cannot be read counts as the repo's careful, not as no file
  const datei = (pfad: string) =>
    $.fs.read(pfad).then(
      t => modusAus(String(t)),
      async () => ((await $.fs.exists(pfad).catch(() => false)) ? ('sorgfaeltig' as const) : null),
    )
  const repoModus = (await datei('.claude/working-mode')) ?? (await datei('.claude/arbeitsmodus'))
  // without a repo file the machine's switch holds (2026-12-06)
  const q: 'repo' | 'rechner' = repoModus !== null ? 'repo' : 'rechner'
  const m = repoModus ?? (await rechnerModusLesen($))
  if ((await read($, modusQuelle)) !== q) await update($, modusQuelle, () => q).catch(() => undefined)
  if ((await read($, modus)) !== m) await update($, modus, () => m).catch(() => undefined)
}

/** With the pause's poll: a switch pressed in another chat of this machine reaches this one's row. */
async function modusPollen($: Dollar) {
  if ((await read($, modusQuelle)) !== 'rechner' || (await read($, modus)) === null) return
  const g = await $.store.get(MODUS_KEY).catch(() => undefined)
  const w = (g as { wert?: unknown } | null | undefined)?.wert
  if ((w === 'schnell' || w === 'sorgfaeltig') && (await read($, modus)) !== w) await update($, modus, () => w)
}

/** Starts the poll; a reload stops the old one and runs session.start again. */
function pauseUhrStarten($: Dollar) {
  pauseUhr?.cancel()
  try {
    pauseUhr = $.clock.every(PAUSE_POLL_MS, () => {
      void kontoPruefen($)
        .catch(() => undefined)
        .then(() => pauseLesen($))
        .catch(() => undefined)
        .then(() => nachClear($))
        .catch(() => undefined)
        .then(() => uebergabenLesen($))
        .catch(() => undefined)
        .then(() => herzschlag($))
        .then(() => void befehlAbholen($).catch(() => undefined))
        .then(() => void wartendeVersuchen($).catch(() => undefined))
        .catch(() => undefined)
        .then(() => beschaeftigtMelden($))
        .catch(() => undefined)
      void modusNacheinander(() => modusPollen($)).catch(() => undefined)
    })
  } catch {
    pauseUhr = null
  }
}

// ---------- Protocol (2026-12-05) ----------
// Each turn's end with a hint while auto mode is on, with the reason it did or did not act: the store is
// this machine's, so the laptop's own protocol shows what happened there.

let versionGelesen: string | null = null
async function version($: Dollar): Promise<string> {
  versionGelesen ??= await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`).then(
    t => String((JSON.parse(String(t)) as { version?: unknown }).version ?? '?'),
    () => '?',
  )
  return versionGelesen
}

async function protokollieren($: Dollar, art: HinweisArt, grund: AutoGrund) {
  const sitzung = (await $.session.id().catch(() => '')).slice(0, 8)
  const eintrag: AutoEintrag = { at: Date.now(), sitzung, art, grund, version: await version($) }
  // versioned (A16): the protocol is this machine's, every chat writes into it
  await speicherAendern($, PROTOKOLL_KEY, alt => protokollNeu(alt, eintrag)).catch(() => undefined)
}

// /clear starts the conversation without the values kept with it: auto mode stays as it was in the chat.
let autoNachClear: boolean | null = null

/**
 * Writes this chat's auto switch, kept with the conversation. `lasts` came with Claude Code 2.1.337: an
 * engine before it that refuses the option gets the plain write (the switch then holds until the
 * process ends, not past a resume).
 */
async function autoSetzen($: Dollar, wert: boolean) {
  try {
    await update($, auto, () => wert, { lasts: 'transcript' })
  } catch {
    await update($, auto, () => wert)
  }
}

// The mode button: the bolt emoji (the person's choice, 2026-11-03). A Button holds only text, so
// no SVG icon; a bolt-shaped glyph (U+03DF) and a word were tried and dropped.
const BLITZ = '⚡'
// The heavy-load button (weightlifter). Highlighted: this machine runs without the lock.
const SCHWER = '🏋'
// The pause button while no pause holds; during one it reads "▶ Resume" and is highlighted.
const PAUSE = '⏸'
// The account-switch pause, right of it (2026-12-09); highlighted while that pause holds.
const KONTO = '⇄'
// The machine-switch pause, right of it (2026-12-15); highlighted while that pause holds.
const RECHNER = '⏏'

// A small turning arc, grey at half strength so it reads on light and dark themes.
const SPINNER =
  '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 16 16">' +
  '<circle cx="8" cy="8" r="6" fill="none" stroke="#888" stroke-opacity="0.3" stroke-width="2"/>' +
  '<path d="M8 2a6 6 0 0 1 6 6" fill="none" stroke="#888" stroke-width="2" stroke-linecap="round">' +
  '<animateTransform attributeName="transform" type="rotate" from="0 8 8" to="360 8 8" dur="0.9s" repeatCount="indefinite"/>' +
  '</path></svg>'

// ---------- Daily update (2026-11-08) ----------
// Once a day the panel brings the may-kit clone it was loaded from up to date: git and the installer,
// run by the panel itself — no prompt, no model, so no tokens. Only a clean `main` with nothing of
// its own ahead is pulled; anything else is left alone with a toast. Running chats keep the old
// state: mod, CLAUDE.md and style load at session start.

const UPDATE_KEY = 'updateGeprueft'

/** Whether the daily check is due: never checked, a day passed, or the clock went back. */
export function updateFaellig(letzte: unknown, jetzt: number): boolean {
  const at = typeof letzte === 'object' && letzte !== null ? (letzte as { at?: unknown }).at : undefined
  if (typeof at !== 'number' || !Number.isFinite(at)) return true
  return jetzt - at >= UPDATE_ABSTAND_MS || at - jetzt > 60_000
}

export type UpdateLage = { branch: string; sauber: boolean; voraus: number; zurueck: number }
export type UpdateGrund = { grund: 'branch' | 'aenderungen' | 'voraus' }

/** What becomes of the clone: nothing new, pull, or leave it with a reason. */
export function updateEntscheidung(l: UpdateLage): 'aktuell' | 'ziehen' | UpdateGrund {
  if (l.zurueck <= 0) return 'aktuell'
  if (l.branch !== 'main') return { grund: 'branch' }
  if (!l.sauber) return { grund: 'aenderungen' }
  if (l.voraus > 0) return { grund: 'voraus' }
  return 'ziehen'
}

/**
 * The line of a git or installer error worth a toast: git's "fatal:"/"error:" line (hints come before
 * it), else the first line — a PowerShell `throw` puts its message first and its "+ …" noise after.
 */
export function meldung(text: string): string {
  const zeilen = text.split(/\r?\n/).map(z => z.trim()).filter(Boolean)
  return zeilen.find(z => /^(?:fatal|error):/i.test(z)) ?? zeilen[0] ?? ''
}

// Git never asks: a background session must not open a login window or wait on a console prompt. These are
// set over the host's environment (ProcessRunInit.env), PATH and profile stay.
const GIT_ENV = { GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' }

type Lauf = (argv: string[], timeoutMs?: number) => Promise<{ exitCode: number; stdout: string; stderr: string }>

/** Runs a command; a start failure or a timeout reads as exit -1 with its message, never as a rejection. */
const laeufer = ($: Dollar): Lauf => (argv, timeoutMs = 30_000) =>
  $.process
    .run(argv, { timeoutMs, env: GIT_ENV })
    .catch((e: unknown) => ({ exitCode: -1, stdout: '', stderr: e instanceof Error ? e.message : String(e) }))

const pfad = (p: string) => p.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase()

/**
 * The may-kit clone the panel was loaded from, or null. Only a repo that holds the plugin under
 * `mods/` and tracks the installer counts: a copy of the mod inside another repo (dotfiles, a vendored
 * folder) must never be pulled, nor its install.ps1 run.
 */
export async function kitFinden($: Dollar, lauf: Lauf = laeufer($)): Promise<string | null> {
  const top = await lauf(['git', '-C', $.plugin.root, 'rev-parse', '--show-toplevel'])
  if (top.exitCode !== 0) return null
  const repo = top.stdout.trim()
  if (!repo || !pfad($.plugin.root).startsWith(`${pfad(repo)}/mods/`)) return null
  const kit = await lauf(['git', '-C', repo, 'ls-files', '--error-unmatch', 'install.ps1', 'set-user-settings.cjs'])
  return kit.exitCode === 0 ? repo : null
}

/**
 * Claims `key` for this session, only while `frei` takes the value found there. With versions the write holds
 * only if nobody wrote since the read (A15); a host without them: write, wait, read back, false when another
 * session wrote last.
 */
async function beanspruchen($: Dollar, key: string, wert: Record<string, unknown>, pause: number, frei: (alt: unknown) => boolean = () => true): Promise<boolean> {
  const ich = { ...wert, von: `${await $.session.id().catch(() => '')}-${Math.random()}` }
  try {
    const r = await $.store.get(key, { isVersioned: true })
    if (typeof r?.version === 'number') return frei(r.value) && (await $.store.set(key, ich, { ifVersion: r.version })).isSet
  } catch {
    // a host without versions: the old way below
  }
  await $.store.set(key, ich)
  if (pause > 0) await $.clock.sleep(pause)
  const stand = (await $.store.get(key).catch(() => undefined)) as { von?: unknown } | undefined
  return stand?.von === ich.von
}

/**
 * The daily network part: fetch, and fast-forward a clean `main` with nothing of its own ahead.
 * `jetzt` and `pause` are parameters for the tests; resolves to what happened (the person sees only
 * the toast). One fetch, then `merge --ff-only @{u}`: no second contact with the remote, so count and
 * subject in the toast are what came in, and the person's pull.rebase setting plays no part.
 */
export async function aktualisieren($: Dollar, repo: string, spr: Sprache = 'en', jetzt = Date.now(), pause = 2000, lauf: Lauf = laeufer($)): Promise<string> {
  const t = TEXTE[spr]
  if (!updateFaellig(await $.store.get(UPDATE_KEY).catch(() => undefined), jetzt)) return 'nicht-faellig'
  // Claimed before git runs: offline, the next try comes the next day, not with every turn. The store
  // gives no promise across processes; two sessions that both go on are harmless (see the merge).
  if (!(await beanspruchen($, UPDATE_KEY, { at: jetzt }, pause, a => updateFaellig(a, jetzt)))) return 'andere-session'
  const git = (args: string[], timeoutMs?: number) => lauf(['git', '-C', repo, ...args], timeoutMs)

  if ((await git(['fetch', '--quiet', 'origin'], 60_000)).exitCode !== 0) return 'offline'
  const zaehlung = await git(['rev-list', '--left-right', '--count', 'HEAD...@{u}'])
  const [voraus, zurueck] = zaehlung.stdout.trim().split(/\s+/).map(Number)
  if (zaehlung.exitCode !== 0 || !Number.isInteger(voraus) || !Number.isInteger(zurueck)) return 'kein-upstream'
  const kopf = await git(['rev-parse', '--abbrev-ref', 'HEAD'])
  const status = await git(['status', '--porcelain', '--untracked-files=no'])
  if (kopf.exitCode !== 0 || status.exitCode !== 0) return 'kein-upstream'
  const branch = kopf.stdout.trim()
  const was = updateEntscheidung({ branch, sauber: status.stdout.trim() === '', voraus: voraus!, zurueck: zurueck! })
  if (was === 'aktuell') return 'aktuell'
  if (was !== 'ziehen') {
    const g = t.updateGrund
    $.ui.toast(t.updateWartet(was.grund === 'branch' ? g.branch(branch) : g[was.grund]))
    return was.grund
  }

  // A pull reloads the mod: not during a pause, not while another chat's panel is at work (A2). Asked again soon.
  const aufschub = await updateAufschubLesen($, jetzt)
  if (aufschub) {
    await $.store.set(UPDATE_KEY, { at: jetzt - UPDATE_ABSTAND_MS + UPDATE_AUFSCHUB_MS }).catch(() => undefined)
    return `aufschub-${aufschub}`
  }

  const betreff = (await git(['log', '-1', '--format=%s', '@{u}'])).stdout.trim()
  const merge = await git(['merge', '--ff-only', '--quiet', '@{u}'], 120_000)
  if (merge.exitCode !== 0) {
    // a second session merging at the same moment holds the index: it does the update
    if (/index\.lock/.test(merge.stderr)) return 'andere-session'
    $.ui.toast(t.updateWartet(t.updateGrund.pull(meldung(merge.stderr || merge.stdout))))
    return 'pull-fehler'
  }
  // At once after the merge: where the mod folder is watched, the new files reload this module about a
  // quarter second later, and what still awaits here may not run. The installer is no part of this:
  // installerPruefen catches it, after a reload in its session.start.
  $.ui.toast(t.updateFertig(zurueck!, betreff))
  return 'aktualisiert'
}

const INSTALL_KEY = 'installiert'

/**
 * Runs the installer whenever the clone's installer state differs from the last successful run: the
 * blobs of install.ps1 and set-user-settings.cjs plus the list of mods. State, not the diff of one
 * pull: a failed or interrupted run, a reload, or a pull by hand is caught at the next session start.
 * Local git only, no network. A failed run is retried at most once a day; elsewhere than Windows the
 * installer needs paths the panel does not know, so a toast asks for it, once per state.
 * The installer runs out of the working copy, so only from a clean `main` (A3): on another branch silently
 * not, with local changes to what it runs with a toast, tried again the next day.
 */
export async function installerPruefen($: Dollar, repo: string, spr: Sprache = 'en', jetzt = Date.now(), pause = 2000, lauf: Lauf = laeufer($)): Promise<string> {
  const t = TEXTE[spr]
  const git = (args: string[]) => lauf(['git', '-C', repo, ...args])
  const blobs = await git(['rev-parse', 'HEAD:install.ps1', 'HEAD:set-user-settings.cjs'])
  const mods = await git(['ls-tree', '-d', '--name-only', 'HEAD', 'mods/'])
  if (blobs.exitCode !== 0 || mods.exitCode !== 0) return 'unlesbar'
  const stand = `${blobs.stdout.trim()}\n${mods.stdout.trim()}`.replace(/\r/g, '')
  if (!installerFaellig(await $.store.get(INSTALL_KEY).catch(() => undefined), stand, jetzt)) return 'aktuell'
  const kopf = await git(['rev-parse', '--abbrev-ref', 'HEAD'])
  const status = await git(['status', '--porcelain', '--untracked-files=no', '--', ...INSTALLER_DATEIEN])
  if (kopf.exitCode !== 0 || status.exitCode !== 0) return 'unlesbar'
  const was = installerEntscheidung({ windows: /^[A-Za-z]:[\\/]/.test(repo), branch: kopf.stdout.trim(), sauber: status.stdout.trim() === '' })
  if (!(await beanspruchen($, INSTALL_KEY, { stand, ok: false, at: jetzt }, pause, a => installerFaellig(a, stand, jetzt)))) return 'andere-session'
  if (was === 'selbst') {
    $.ui.toast(t.updateInstallerSelbst)
    await $.store.set(INSTALL_KEY, { stand, ok: true, at: jetzt })
    return 'selbst'
  }
  if (was !== 'ausfuehren') {
    if (was.grund === 'branch') return 'installer-branch'
    $.ui.toast(t.updateInstallerWartet(t.updateGrund.installer))
    return 'installer-aenderungen'
  }
  const inst = await lauf(['powershell.exe', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', `${repo}/install.ps1`], 120_000)
  if (inst.exitCode !== 0) {
    $.ui.toast(t.updateInstallerFehler(meldung(inst.stderr || inst.stdout)))
    return 'installer-fehler'
  }
  await $.store.set(INSTALL_KEY, { stand, ok: true, at: jetzt })
  return 'installiert'
}

/**
 * The upkeep: the daily update, then (at session start, or right after an update) the installer
 * check. After a turn only the daily update is asked, one store read when nothing is due.
 */
async function pflegen($: Dollar, spr: Sprache, sitzungsstart: boolean) {
  if (!sitzungsstart && !updateFaellig(await $.store.get(UPDATE_KEY).catch(() => undefined), Date.now())) return
  const repo = await kitFinden($)
  if (!repo) return
  const r = await aktualisieren($, repo, spr)
  if (sitzungsstart || r === 'aktualisiert') await installerPruefen($, repo, spr)
}

/** How long this chat's busy mark in the store holds; 0: none written. */
let beschaeftigtBis = 0

/**
 * With the 2-s clock: while a step of the panel's runs or orders are held or waiting here (a reload would lose
 * them), a busy mark lies in the store, renewed once a minute, so no other chat pulls the update meanwhile (A2).
 */
async function beschaeftigtMelden($: Dollar) {
  const ist = schrittLaeuft() || gehalten.length > 0 || wartend.length > 0
  if (!ist && beschaeftigtBis === 0) return
  const key = BESCHAEFTIGT_PRAEFIX + (await $.session.id())
  if (!ist) {
    await $.store.delete(key)
    beschaeftigtBis = 0
    return
  }
  const jetzt = Date.now()
  if (beschaeftigtBis - jetzt >= BESCHAEFTIGT_MS - 60_000) return
  await $.store.set(key, { bis: jetzt + BESCHAEFTIGT_MS })
  beschaeftigtBis = jetzt + BESCHAEFTIGT_MS
}

/**
 * What holds a due pull back now (A2); marks of other chats that ran out are cleared on the way. This chat's own
 * work counts too: the pull reloads this module, and orders held or waiting here would be lost with it. The turn's
 * end hands its WORKER ORDER blocks over in the chain after the update began, so the chain is waited for first.
 */
async function updateAufschubLesen($: Dollar, jetzt: number) {
  await verteilKette
  const selbst = schrittLaeuft() || gehalten.length > 0 || wartend.length > 0
  const pause = pauseWert(await $.store.get(PAUSE_KEY).catch(() => undefined)).an
  const eigen = BESCHAEFTIGT_PRAEFIX + (await $.session.id().catch(() => ''))
  let fremdBeschaeftigt = 0
  for (const k of await $.store.keys().catch(() => [] as string[])) {
    if (!k.startsWith(BESCHAEFTIGT_PRAEFIX) || k === eigen) continue
    const wert = await $.store.get(k).catch(() => undefined)
    if (beschaeftigtGilt(wert, jetzt)) fremdBeschaeftigt++
    else await $.store.delete(k).catch(() => undefined)
  }
  return updateAufschub({ pause, fremdBeschaeftigt, eigen: selbst })
}


// ---------- Controller and workers (2026-12-15) ----------
// Plan docs/plans/2026-12-15-controller-und-arbeiter.md. A chat the person gave a role with /team writes
// `mitglied:<sessionId>` into the machine-wide store (who it is, on which model, whether it rests); the
// controller's panel turns `WORKER ORDER` blocks of its answers into `befehl:<sessionId>` entries, a worker's
// panel runs them. NO SECURITY BOUNDARY: the store is a file of the person's own, any process of theirs can
// write it, as with the pause switch. The checks (resting session, set role, the team's one living
// controller, age) keep honest sessions from tripping over each other; they stop nobody who means harm.

const MITGLIED_PRAEFIX = 'mitglied:'
const BEFEHL_PRAEFIX = 'befehl:'
const TITEL_ABSTAND_MS = 30_000
const TRANSKRIPT_ENDE = 512 * 1024
const HERZSCHLAG_MS = 60_000
const AUFRAEUMEN_MS = 24 * 3_600_000

/** The tab title as read last, and when; the title changes rarely, a read is a file tail. */
let titelStand: { titel: string | null; at: number } | null = null
let wurzelStand = ''
/** Whether this chat rested at the last write and since when: what the controller reads as "idle for n min". */
let ruhtZustand = true
let ruhtSeit = Date.now()
/** The last answer ends with an open question to the person. */
let frageOffen = false
/** Wall clock at the end of the turn that asked it: an answer from the controller names this question by it. */
let frageSeit: number | null = null
/**
 * Wall clock of the person's last prompt here, typed or sent from a phone or Slack (not `sdk`, `unclassified`
 * or no origin: review cc1d879, L6). A prompt typed in VS Code arrives as `composer` (measured 2026-12-16 on
 * the PC, Claude Code 2.1.347: 0f419fb, M2 closed), so the gate needs no widening for it. As controller,
 * what an answer block needs to pass (0: none since the load or the last /clear).
 */
let personTippZeit = 0
/** The person's typed prompts here with their text (TIPP_QUELLEN, no local command): the words of a checked answer (review a88b6e6, H1). */
let personWorte: PersonWort[] = []
/**
 * The turns of the main loop that ended since the person last typed (`turn.complete`, never an order's text): the end
 * of the one answer goes with their next prompt as what they read (`vorherAus`, reviews 6d9e68d and e6c8479, H1).
 * Empty after a load or /clear.
 */
let seitTipp: SeitTipp = []
/**
 * The panel's /compact command runs (`verdichtenLauf`, headless path): its turn is no answer the person reads (reviews e6c8479 M2, abd57cf M1).
 * With a deadline (A17): a command that never comes back must not hold it for good; `nr` tells a late `finally` from a newer run.
 */
let verdichtung: { nr: number; bis: number } | null = null
let verdichtungNr = 0
const verdichtungLaeuft = () => verdichtung !== null && Date.now() < verdichtung.bis
/** Compactions the engine reports in the main loop: begun and finished (A6), and whether a turn of the /compact command ended without an answer. */
let kompaktBegonnen = 0
let kompaktFertig = 0
/**
 * The `folge` count at which the last compaction of the person's `/compact` or of a plugin began (C3). One that began after the
 * turn it falls in began (`kompaktBei > rundeBei`) is that turn: its answer is a summary that quotes what was written
 * before, and the controller reads no `WORKER ORDER` block in it. The engine's own `auto` compaction runs in the middle of a
 * turn that goes on, and `precompute` installs nothing: neither counts.
 */
let kompaktBei = 0
let verdichtungAbbruch = false
/**
 * When the main loop's last turn ended, and the uuid of the conversation's newest message then (null: not known
 * yet); `endeFolge` counts the reads, so a late one does not overwrite a newer (review 0b02fb6, M3).
 */
let rundeEndeUhr = 0
let endeUuid: string | null = null
let endeFolge = 0
/**
 * The uuid of the conversation's newest message when the main loop's running turn began (null: not known), for the read of that
 * turn's own messages at its end (A1); `rundeAbNr` counts the reads, so a late one does not overwrite a newer.
 */
let rundeAbUuid: string | null = null
let rundeAbNr = 0
/** How long the panel waits for the host's transcript before it gives no context (review 0b02fb6, M2). */
const VERLAUF_FRIST_MS = 1000
/** The host's answer within VERLAUF_FRIST_MS, else null: a slow transcript never holds the person's prompt. */
async function mitFrist<T>($: Dollar, f: () => Promise<T>): Promise<T | null> {
  let uhr: { cancel?: () => void } | undefined
  try {
    return await Promise.race([
      f().catch(() => null),
      new Promise<null>(r => {
        try {
          uhr = $.clock.after(VERLAUF_FRIST_MS, () => r(null)) as { cancel?: () => void } | undefined
        } catch {
          r(null)
        }
      }),
    ])
  } catch {
    return null
  } finally {
    // no timer left behind once the host answered (review 35d85e6, L1)
    uhr?.cancel?.()
  }
}
/** Marks where the turn that begins now starts: what the turn's end reads begins after it (A1). */
async function rundeAbMerken($: Dollar) {
  const nr = ++rundeAbNr
  rundeAbUuid = null
  const u = await letzteUuid($)
  if (nr === rundeAbNr) rundeAbUuid = u
}
/**
 * Whether the host gives its messages no uuid (M1): learnt from the first read that returns a message, at the session's
 * start or a turn's. Until then, and after a failed or slow read, the panel takes the host for one with uuids.
 */
let hostOhneUuids = false
/** The uuid of the conversation's newest message, or null. */
async function letzteUuid($: Dollar): Promise<string | null> {
  const msgs = (await mitFrist($, () => $.session.messages({ last: 1 }))) as { uuid?: string }[] | { deny: string } | null
  if (!Array.isArray(msgs) || msgs.length === 0) return null
  const u = msgs.at(-1)?.uuid
  hostOhneUuids = typeof u !== 'string' || u === ''
  return typeof u === 'string' && u !== '' ? u : null
}
/**
 * Whether the message the last turn ended with is still in the conversation: a rewind by any path (double Esc
 * included) removes it and the host refuses the read. Unknown, slow or refused: false (review 0b02fb6, M2).
 */
async function verlaufUnveraendert($: Dollar): Promise<boolean> {
  const nach = endeUuid
  if (nach === null) return false
  const neu = await mitFrist($, () => $.session.messages({ after: nach }))
  return Array.isArray(neu)
}
/** Background work (not subagents) the last turn of the main loop left running, from `classic.Stop` (Befund 5). */
let hintergrundListe: Hintergrund[] = []
/** The commits of a review an order started in this turn (not yet over): the entry shows it as running (Befund 2). */
let rundeReview: string[] | null = null
/** The order in the entry is being worked on: from its entry until the entry finds this chat at rest (Befund 3). */
let auftragAktiv = false
/** The main loop's turn end is being handled: until its chain has started the chat is not at rest (M-a). */
let rundeEndet = false
/** The own entry is gone for good (the chat ended): no write brings it back (L-c). */
let endet = false
let letzterHerzschlag = 0
/**
 * An order of the controller held for the "Send orders" button (auto mode off, or its bound reached), with what the turn
 * that wrote it knew: `personTippZeit` and `personWorte`, what an answer is checked by and carries when it goes, by the
 * button or by auto mode (the press itself is no word of the person: review a88b6e6, H2),
 * `at` when the answer wrote it: the order goes out with it, so the worker's 6-h and machine-switch checks see its real
 * age (review 2e9cabb, M1 and H1).
 */
type Gehalten = { auftrag: Auftrag; personTippZeit: number; personWorte: PersonWort[]; at: number }
/**
 * Orders held for the button, oldest first. The button, auto mode, a /clear, the end of a machine-switch pause and an
 * age over 6 h take them away; a reload loses them.
 */
let gehalten: Gehalten[] = []
/**
 * An order the panel could not hand over yet (the worker still has one lying, no worker is free, the store
 * or a second controller in the way): it waits here and is tried again every 10 s, 30 min at most, then it is
 * dropped and told (C1). `seit` is when it began to wait, `grund` why. A /clear and a reload lose them.
 */
type Wartend = Gehalten & { seit: number; grund: ZustellGrund }
let wartend: Wartend[] = []
/** The beats of the 2-s clock since an order began to wait: every WARTEN_TAKT-th tries again. */
let wartTakt = 0
/**
 * The `uuid` of the newest message the controller has searched for `WORKER ORDER` blocks (Befund 6): the next
 * answer's end reads only what came after it. `session.messages()` leaves out messages marked meta (a peer's
 * `SendMessage`, a plugin's order): without this, a turn begun by one reached back over it into the turn before
 * and sent that turn's orders again. null: not known (no ranged read yet, a host without uuids, after /clear).
 */
let verteiltBis: string | null = null
/** The conversation held no message when `verteiltBis` was last set (a new chat, a /clear): all of it is new. */
let verteiltLeer = false
/** The team role carried over a /clear, like auto mode. undefined: nothing to carry. */
let teamNachClear: TeamRolle | null | undefined
/**
 * What a /clear left of this chat's place in the team (review 2026-12-15, H1): the process goes on under a
 * NEW session id, no session.start fires. The old id, the order that lay for it, and the entry's history,
 * carried to the new id by nachClear().
 */
let clearVon: { sid: string; befehl: unknown; frueher: string[]; auftrag?: Mitglied['auftrag']; quittung?: Mitglied['quittung'] } | null = null
/** Writes of the member entry run one after the other: a late one must not drop what an earlier one added. */
let schreibKette: Promise<unknown> = Promise.resolve()

async function wurzelLesen($: Dollar): Promise<string> {
  if (!wurzelStand) wurzelStand = await $.session.root().catch(() => '')
  return wurzelStand
}

/**
 * The tab title as `may-kit-sperren` reads it: the tail of the transcript, the last `custom-title` (the
 * person's own name for the tab) before the last `ai-title`. At most one read in TITEL_ABSTAND_MS unless
 * forced; a transcript without a title keeps the one read before. Never throws.
 */
async function titelLesen($: Dollar, erzwingen = false): Promise<string | null> {
  const jetzt = Date.now()
  if (!erzwingen && titelStand && jetzt - titelStand.at < TITEL_ABSTAND_MS) return titelStand.titel
  let titel = titelStand?.titel ?? null
  try {
    const pfad = (await $.session.info()).transcriptPath
    if (pfad) {
      const { size } = await $.fs.stat(pfad)
      const start = Math.max(0, size - TRANSKRIPT_ENDE)
      const text = await $.fs.read(pfad, { offset: start, length: size - start })
      titel = titelAus(typeof text === 'string' ? text : '', start > 0) ?? titel
    }
  } catch {
    // no title is no reason to stop
  }
  titelStand = { titel, at: jetzt }
  return titel
}

/** Writes this chat's team role, kept with the conversation; an engine that refuses `lasts` gets the plain write. */
async function teamSetzen($: Dollar, wert: TeamRolle | null) {
  try {
    await update($, team, () => wert, { lasts: 'transcript' })
  } catch {
    await update($, team, () => wert)
  }
}

/** Every member entry of the store that reads as one. */
async function mitgliederLesen($: Dollar): Promise<Mitglied[]> {
  const keys = await $.store.keys().catch(() => [] as string[])
  const alle = await Promise.all(keys.filter(k => k.startsWith(MITGLIED_PRAEFIX)).map(k => $.store.get(k).then(mitgliedAus, () => null)))
  return alle.filter((m): m is Mitglied => m !== null)
}

/**
 * Writes this chat's member entry (who it is, model, resting or busy, open question, sign of life), keeping
 * the fields only it writes (`auftrag`, `quittung`, `meldung`) unless `teil` brings new ones. Nothing without a
 * role. A failed write (the store file is locked) is silent: the next beat writes again.
 */
function mitgliedSchreiben($: Dollar, teil?: Partial<Pick<Mitglied, 'auftrag' | 'quittung' | 'meldung' | 'meldungAt' | 'frueher'>>): Promise<void> {
  const lauf = schreibKette.then(() => mitgliedSchreibenJetzt($, teil)).catch(() => undefined)
  schreibKette = lauf
  return lauf as Promise<void>
}

async function mitgliedSchreibenJetzt($: Dollar, teil?: Partial<Pick<Mitglied, 'auftrag' | 'quittung' | 'meldung' | 'meldungAt' | 'frueher'>>): Promise<void> {
  if (endet) return
  const rolle = await read($, team).catch(() => null)
  if (!rolle) return
  const sid = await $.session.id()
  const jetzt = Date.now()
  const ruht = ruhtFuerTeam({ laufend: laufend !== null, rundeEndet, schritt: schrittLaeuft(), sperre: sperre() !== null, komprimiert: await read($, komprimiert).catch(() => false) })
  if (ruht !== ruhtZustand) {
    ruhtZustand = ruht
    ruhtSeit = jetzt
  }
  // the order is over once this chat is found resting (a chain after it still belongs to it, a later turn does not)
  // not in the gap between a turn's end and the step that follows it, nor while a background command still holds
  if (ruht && !rundeEndet && !hintergrundHaelt(hintergrundListe, jetzt)) auftragAktiv = false
  const name = rolle.name ?? (await titelLesen($)) ?? ''
  const lauf = await aktuellLesen($)
  const key = MITGLIED_PRAEFIX + sid
  const alt = mitgliedAus(await $.store.get(key).catch(() => undefined))
  const t = TEXTE[await read($, sprache).catch((): Sprache => 'en')]
  // what the controller sees of this chat besides rest and question (Befunde 2, 3, 5): always read afresh, never carried over
  const autoAn = await read($, auto).catch(() => false)
  const hgReview = await read($, reviewHintergrund).catch(() => null)
  const review = reviewStand(await read($, hinweis).catch(() => null), hgReview, rundeReview)
  const agenten = andereAgenten(await laufendeAgenten($), hgReview)
  // the whole list, also what no longer holds: a reload then knows `seit` and a long run is not held again
  const hintergrundJetzt = hintergrundListe
  const m: Mitglied = {
    ...(alt?.auftrag ? { auftrag: alt.auftrag } : {}),
    ...(alt?.quittung ? { quittung: alt.quittung } : {}),
    // a new order starts the report over; text and time go together
    ...(alt?.meldung && !teil?.auftrag ? { meldung: alt.meldung, ...(typeof alt.meldungAt === 'number' ? { meldungAt: alt.meldungAt } : {}) } : {}),
    ...(Array.isArray(alt?.frueher) ? { frueher: alt.frueher } : {}),
    ...(teil ?? {}),
    sessionId: sid,
    team: teamId(await wurzelLesen($), rolle.teamName),
    rolle: rolle.rolle,
    name: name || (rolle.rolle === 'controller' ? t.controllerWort : ''),
    modell: lauf ? modellKurz(lauf.modell).toLowerCase() : null,
    effort: lauf?.effort ?? null,
    ruht,
    frage: frageOffen,
    ...(frageOffen && frageSeit !== null ? { frageSeit } : {}),
    ...(autoAn ? { auto: true } : {}),
    ...(review ? { review } : {}),
    ...(agenten ? { agenten: true } : {}),
    ...(hintergrundJetzt.length > 0 ? { hintergrund: hintergrundJetzt } : {}),
    ...(auftragAktiv ? { auftragLaeuft: true } : {}),
    seit: ruhtSeit,
    lebt: jetzt,
  }
  await $.store.set(key, m)
  letzterHerzschlag = jetzt
  if (rolle.rolle === 'controller') await teamStandSetzen($, m)
}

/** The controller's chip: living workers of its team, orders lying in the store, whether two controllers claim the team. */
async function teamStandSetzen($: Dollar, ich: Mitglied) {
  const jetzt = Date.now()
  const alle = await mitgliederLesen($)
  const keys = await $.store.keys().catch(() => [] as string[])
  const offen = (
    await Promise.all(keys.filter(k => k.startsWith(BEFEHL_PRAEFIX)).map(k => $.store.get(k).then(b => (b as { team?: unknown } | undefined)?.team === ich.team, () => false)))
  ).filter(Boolean).length
  const stand: TeamStand = {
    mitglieder: alle.filter(m => m.team === ich.team && m.rolle === 'arbeiter' && lebendig(m, jetzt)).length,
    offen,
    konflikt: controllerVon(ich.team, alle, jetzt) === 'mehrere' ? 'mehrere' : null,
    ...(gehalten.length > 0 ? { gehalten: gehalten.length } : {}),
    ...(wartend.length > 0 ? { wartend: wartend.length } : {}),
  }
  if (JSON.stringify(stand) !== JSON.stringify(await read($, teamStand))) await update($, teamStand, () => stand).catch(() => undefined)
}

/** Takes this chat's entry out (the session ends, or the person gave the role up). */
async function mitgliedLoeschen($: Dollar) {
  const sid = await $.session.id().catch(() => '')
  if (sid) {
    await $.store.delete(MITGLIED_PRAEFIX + sid).catch(() => undefined)
    // an order nobody can take any more
    await $.store.delete(BEFEHL_PRAEFIX + sid).catch(() => undefined)
  }
  await update($, teamStand, () => null).catch(() => undefined)
}

/** Clears what a closed session left: member entries without a sign of life for a day, orders as old. */
async function teamAufraeumen($: Dollar) {
  const jetzt = Date.now()
  const keys = await $.store.keys().catch(() => [] as string[])
  for (const k of keys) {
    if (!k.startsWith(MITGLIED_PRAEFIX) && !k.startsWith(BEFEHL_PRAEFIX)) continue
    const wert = (await $.store.get(k).catch(() => undefined)) as { lebt?: unknown; at?: unknown } | undefined
    const zeit = k.startsWith(MITGLIED_PRAEFIX) ? wert?.lebt : wert?.at
    if (typeof zeit !== 'number' || jetzt - zeit > AUFRAEUMEN_MS) await $.store.delete(k).catch(() => undefined)
  }
}

/** The beat: once a minute a chat with a role writes its entry again (the pause clock calls it every 2 s). */
function herzschlag($: Dollar) {
  if (Date.now() - letzterHerzschlag < HERZSCHLAG_MS) return
  letzterHerzschlag = Date.now() // a slow write must not start a second one
  void mitgliedSchreiben($).catch(() => undefined)
}


/**
 * A review in the background was started, typed, sent or ordered: the row moves on to the compaction (the panel's
 * own start has done both already, this changes nothing then), and the review is noted so that compaction waits
 * for the reviewer and the team line shows it.
 */
async function parallelReviewMerken($: Dollar, text: string) {
  await update($, hinweis, (alt): Hinweis | null => (alt && alt.phase === 'review' ? nachParallelStart(alt) : alt)).catch(() => undefined)
  if ((await read($, reviewHintergrund).catch(() => null)) === null) {
    const vorher = await laufendeAgenten($)
    await update($, reviewHintergrund, (): ReviewHintergrund => ({ befehl: text, seit: Date.now(), vorher })).catch(() => undefined)
  }
}

/** Where the person's own typing comes from (L6): the composer (terminal and VS Code alike), a phone (bridge), Slack. */
const TIPP_QUELLEN = new Set(['composer', 'bridge', 'slack-ping'])

/**
 * After a reload of the panel the module starts with no open question, while the chat still waits for the
 * person's answer: the own entry in the store (written at that turn's end) brings it back, with its time, so
 * the team line still shows it and the controller's answer still finds its question (review cc1d879, H2). A new process
 * finds no entry (the session's end took it out) and starts as before.
 */
async function frageZurueckholen($: Dollar) {
  const ich = await ichLesen($)
  // the background work a reload must not forget either (Befund 5): a new process finds no entry and starts empty
  if (Array.isArray(ich?.hintergrund)) {
    const dazu = ich.hintergrund.filter(h => typeof h?.id === 'string' && typeof h.seit === 'number' && typeof h.was === 'string' && !hintergrundListe.some(x => x.id === h.id))
    hintergrundListe = [...hintergrundListe, ...dazu].slice(0, 5)
  }
  if (frageOffen) return
  if (!ich?.frage) return
  frageOffen = true
  frageSeit = typeof ich.frageSeit === 'number' ? ich.frageSeit : null
}

/** This chat's own member entry as the store has it (null before its first write). */
async function ichLesen($: Dollar): Promise<Mitglied | null> {
  const sid = await $.session.id().catch(() => '')
  return sid ? mitgliedAus(await $.store.get(MITGLIED_PRAEFIX + sid).catch(() => undefined)) : null
}

/** Every order entry of the store that reads as one, by the key's tail (the worker's session id). */
async function befehleLesen($: Dollar): Promise<Befehl[]> {
  const keys = await $.store.keys().catch(() => [] as string[])
  const alle = await Promise.all(keys.filter(k => k.startsWith(BEFEHL_PRAEFIX)).map(k => $.store.get(k).then(befehlAus, () => null)))
  return alle.filter((b): b is Befehl => b !== null)
}

/** What `auftraegeZustellen` did with each order of the list: written, kept waiting (and why), or dropped (and why). */
type ZustellErgebnis = {
  zugestellt: Gehalten[]
  warten: { g: Gehalten; grund: ZustellGrund }[]
  verworfen: { g: Gehalten; e: ZustellEintrag }[]
}

/** The line for one order in what the controller is told (C1). */
const zustellEintrag = (g: Gehalten, grund: ZustellGrund, mehr: Partial<ZustellEintrag> = {}): ZustellEintrag => ({ ziel: g.auftrag.ziel, grund, text: g.auftrag.text, ...mehr })

/**
 * Hands orders to the workers: the target is chosen afresh (a worker may have closed since the answer),
 * the entry `befehl:<worker>` is written only while none lies there (`ifVersion: 0`: an older order is not
 * overwritten). Every order ends in one of three ways, and the result says which (C1): written; kept waiting
 * (a worker still has an order, none is free, the store or a second controller in the way: WIEDERHOLBAR); or
 * dropped with a reason. The toasts say it as before, the waiting ones only the first time (`still`: a retry).
 * An order carries what the turn that wrote it knew: `personTippZeit`, the person's last typed prompt as the
 * answer's turn knew it (wall clock) and `personWorte` their prompts: a checked answer carries the words typed after the
 * question (regeln/team.md, only they lift a gate). Neither decides whether it runs.
 */
async function auftraegeZustellen($: Dollar, liste: Gehalten[], spr: Sprache, still = false): Promise<ZustellErgebnis> {
  const t = TEXTE[spr]
  const erg: ZustellErgebnis = { zugestellt: [], warten: [], verworfen: [] }
  const verwerfen = (g: Gehalten, grund: ZustellGrund, mehr?: Partial<ZustellEintrag>) => void erg.verworfen.push({ g, e: zustellEintrag(g, grund, mehr) })
  const warten = (g: Gehalten, grund: ZustellGrund) => void erg.warten.push({ g, grund })
  const sagen = (text: string) => void (still || $.ui.toast(text))
  const rolle = await read($, team).catch(() => null)
  let ich = await ichLesen($)
  if (!ich && rolle?.rolle === 'controller') {
    await mitgliedSchreiben($)
    ich = await ichLesen($)
  }
  if (rolle?.rolle !== 'controller' || (ich && ich.rolle !== 'controller')) {
    $.ui.toast(t.teamKeine)
    for (const g of liste) verwerfen(g, 'keine-rolle')
    return erg
  }
  if (!ich) {
    // the own entry cannot be written or read: the store is in the way, the next try may find it
    for (const g of liste) warten(g, 'speicher')
    return erg
  }
  const jetzt = Date.now()
  const alle = await mitgliederLesen($)
  if (controllerVon(ich.team, alle, jetzt) === 'mehrere') {
    sagen(t.zweiController)
    for (const g of liste) warten(g, 'zwei-controller')
    return erg
  }
  for (const g of liste) {
    const { auftrag: a, personTippZeit: zeit, personWorte: worte, at } = g
    // an answer is for the one worker that asked: `free` never picks one that asks (review cc1d879, H1)
    if (a.antwort && a.ziel === 'free') {
      $.ui.toast(t.antwortFrei)
      verwerfen(g, 'antwort-free')
      continue
    }
    // a text with something like the panel's mark is not sent (K5): the worker's frame would hold it, but no honest order needs one
    if (ahmtKennungNach(a.text)) {
      $.ui.toast(t.auftragKennung(a.ziel))
      verwerfen(g, 'kennung')
      continue
    }
    const offen = await befehleLesen($)
    // a review of commits that a worker already reviews, or will start by itself (auto mode), is not ordered twice (Befund 2)
    const schon = reviewSchonDa(a.text, ich.team, alle, offen, jetzt)
    if (schon) {
      $.ui.toast(t.reviewSchon(schon.name, schon.sha.slice(0, 7)))
      verwerfen(g, 'review-schon', { wer: schon.name, sha: schon.sha.slice(0, 7) })
      continue
    }
    // `free` skips a worker that still has an order lying: a second block of the same answer takes another one
    const belegt = new Set(offen.map(b => b.an))
    const kandidaten = a.ziel === 'free' ? alle.filter(m => !belegt.has(m.sessionId)) : alle
    const z = zielWaehlen(a.ziel, ich.team, kandidaten, a.modell, jetzt)
    if ('grund' in z) {
      if (z.grund === 'kein-freier') {
        sagen(t.keinFreier)
        warten(g, 'kein-freier')
      } else {
        $.ui.toast(z.grund === 'unbekannt' ? t.zielUnbekannt(a.ziel) : z.grund === 'mehrdeutig' ? t.zielMehrdeutig(a.ziel) : t.zielTot(a.ziel))
        verwerfen(g, z.grund)
      }
      continue
    }
    const felder = antwortFelder(a, zeit, worte, Date.now())
    const b: Befehl = {
      id: `${jetzt}-${Math.random().toString(36).slice(2, 8)}`,
      team: ich.team,
      von: ich.sessionId,
      vonName: ich.name,
      an: z.ok.sessionId,
      modell: a.modell,
      effort: a.effort,
      compact: a.compact,
      text: a.text,
      // when the answer wrote it, not when it went out (review 2e9cabb, M1, H1)
      at,
      ...felder,
    }
    try {
      const r = await $.store.set(BEFEHL_PRAEFIX + z.ok.sessionId, b, { ifVersion: 0 })
      if (r && r.isSet === false) {
        sagen(t.auftragBelegt(z.ok.name))
        warten(g, 'belegt')
      } else erg.zugestellt.push(g)
    } catch (err) {
      sagen(t.nichtGesendet(err instanceof Error ? err.message : String(err)))
      warten(g, 'speicher')
    }
  }
  return erg
}

/**
 * `auftraegeZustellen` and what follows from its result (C1, C2): orders that wait are kept in `wartend` (the
 * first time said to the controller), dropped ones are told as a message of its own, ones that had waited and
 * now went are told too. `erneut`: the list is the waiting orders themselves, `wartend` has been emptied for it.
 */
async function zustellenUndMerken($: Dollar, liste: (Gehalten & { seit?: number })[], spr: Sprache, erneut = false) {
  const r = await auftraegeZustellen($, liste, spr, erneut)
  const jetzt = Date.now()
  const seitVon = (g: Gehalten) => (g as Partial<Wartend>).seit
  wartend = [
    ...wartend,
    ...r.warten.map(({ g, grund }): Wartend => ({ auftrag: g.auftrag, personTippZeit: g.personTippZeit, personWorte: g.personWorte, at: g.at, seit: seitVon(g) ?? jetzt, grund })),
  ]
  const neuWartend = r.warten.filter(w => seitVon(w.g) === undefined)
  if (neuWartend.length > 0) await melden($, 'wartet', neuWartend.map(w => zustellEintrag(w.g, w.grund)), spr)
  if (r.verworfen.length > 0) await melden($, 'verworfen', r.verworfen.map(v => v.e), spr)
  const nachgeholt = r.zugestellt.filter(g => seitVon(g) !== undefined)
  if (nachgeholt.length > 0) await melden($, 'zugestellt', nachgeholt.map(g => zustellEintrag(g, (g as Wartend).grund)), spr)
  await gehaltenZeigen($)
}

/**
 * Tells the controller what the panel did not hand over (C1): as a message of its own, never as the person's word.
 * What was dropped goes, with auto mode on and the chat at rest, as a prompt of the panel that starts the controller's
 * turn (at most ANSTOSS_MAX in a stretch of the person's prompt, then only the line, so two chats cannot set each other
 * off); otherwise, and when the prompt is refused, it is appended as a row the next request carries along.
 */
async function melden($: Dollar, art: 'verworfen' | 'wartet' | 'zugestellt', eintraege: ZustellEintrag[], spr: Sprache, kopf = 0) {
  if (eintraege.length === 0 && kopf === 0) return
  const text = zustellMeldung(art, eintraege, spr, kopf)
  const anhaengen = () => $.session.append({ message: { type: 'user', content: [{ type: 'text', text }] } }).then(() => undefined, () => undefined)
  const darfAnstossen = () => !pauseAn && laufend === null && !personStartet()
  if (art === 'verworfen' && anstossFolge < ANSTOSS_MAX && darfAnstossen() && (await read($, auto).catch(() => false))) {
    anstossFolge++
    spaeter($, async () => {
      if (!darfAnstossen()) return anhaengen()
      try {
        const r = await $.prompt.submit({ text })
        if (r.drop !== undefined) await anhaengen()
      } catch {
        await anhaengen()
      }
    })
    return
  }
  await anhaengen()
}

/**
 * Every WARTEN_TAKT-th beat of the clock, while orders wait: the ones that waited too long (30 min) or grew older than
 * 6 h are dropped and told, the rest is tried again (C1). In the chain of the orders, one thing at a time.
 */
function wartendeVersuchen($: Dollar): Promise<void> {
  if (wartend.length === 0 || ++wartTakt % WARTEN_TAKT !== 0) return Promise.resolve()
  return inVerteilKette(async () => {
    if (wartend.length === 0) return
    const spr = await read($, sprache).catch((): Sprache => 'en')
    const jetzt = Date.now()
    const { bleiben, abgelaufen } = wartendeTeilen(wartend, jetzt)
    wartend = []
    if (abgelaufen.length > 0) {
      $.ui.toast(TEXTE[spr].auftraegeAbgelaufen(abgelaufen.length))
      await melden($, 'verworfen', abgelaufen.map(w => zustellEintrag(w, jetzt - w.at > BEFEHL_ALT_MS ? 'alt' : 'zeit', jetzt - w.at > BEFEHL_ALT_MS ? {} : { wegen: w.grund })), spr)
    }
    if (bleiben.length > 0) await zustellenUndMerken($, bleiben, spr, true)
    else await gehaltenZeigen($)
  })
}

/**
 * The end of the controller's answer: with auto mode on, its `WORKER ORDER` blocks go out at once, together with
 * any held before, up to TEAM_MAX since the person's last prompt; with auto mode off they wait for the button.
 * Nothing else holds them (Marius, 16.12.): not the person writing into the turn, not a pause (the worker runs
 * nothing during one, and nothing written before a machine switch after it), not an open question in the same
 * answer (it is the person's, the order another chat's).
 */
function auftraegeVerteilen($: Dollar, schluss: string, antwort: boolean, lage: RundenLage): Promise<void> {
  return inVerteilKette(() => auftraegeVerteilenJetzt($, schluss, antwort, lage))
}

/** One after the other: two turn ends close together must not both read from the same mark (review bc3a4ff), nor auto mode's switch-on send beside them. */
function inVerteilKette(f: () => Promise<void>): Promise<void> {
  const lauf = verteilKette.then(f).catch(() => undefined)
  verteilKette = lauf
  return lauf
}

/**
 * What the ending turn knew when it ended (review of cc3456d, M-d): the person may type and start the next turn
 * while the orders are read, and then the module's variables already belong to that turn.
 */
type RundenLage = {
  personTippZeit: number
  personWorte: PersonWort[]
  /** A compaction ran in this turn (C3): the turn is the summary's, it sends no order. */
  verdichtung: boolean
  /** The uuid of the newest message when the turn ended (C6): the end of what this turn's answer may read. */
  bis: Promise<string | null>
}

async function auftraegeVerteilenJetzt($: Dollar, schluss: string, antwort: boolean, lage: RundenLage) {
  const rolle = await read($, team).catch(() => null)
  if (rolle?.rolle !== 'controller') return
  // a compaction's turn: its summary quotes the blocks of the turns before it, and no order of this turn is meant (C3)
  if (lage.verdichtung) {
    await verteiltBisSetzen($).catch(() => undefined)
    return
  }
  // read at every end of a main turn, also an interrupted one: what such a turn wrote is passed over, never
  // sent with a later answer (review bc3a4ff, High)
  const text = await neueBloeckeLesen($, schluss, await lage.bis.catch(() => null))
  if (!antwort) return
  const { auftraege: liste, verworfen } = auftraegeLesen(text)
  const spr = await read($, sprache).catch((): Sprache => 'en')
  const t = TEXTE[spr]
  if (verworfen > 0) {
    $.ui.toast(t.kopfVerworfen(verworfen))
    await melden($, 'verworfen', [], spr, verworfen)
  }
  gehaltenFrisch($, spr)
  // an answer without orders takes nothing back (16.12.); a newer order for a named worker replaces the held one, said in a toast
  if (liste.length > 0) {
    const jetzt = Date.now()
    const nun = liste.map(a => ({ auftrag: a, personTippZeit: lage.personTippZeit, personWorte: lage.personWorte, at: jetzt }))
    const neu = gehaltenDazu(gehalten, nun)
    gehalten = neu.liste
    // an order that still waits for a named worker is replaced by the newer one as well (C1)
    const wartendErsetzt = new Set<Gehalten>(gehaltenDazu<Gehalten>(wartend, nun).ersetzt)
    wartend = wartend.filter(w => !wartendErsetzt.has(w))
    for (const ziel of new Set([...neu.ersetzt, ...wartendErsetzt].map(g => g.auftrag.ziel))) $.ui.toast(t.auftragErsetzt(ziel))
  }
  if (gehalten.length === 0) return gehaltenZeigen($)
  if (await read($, auto).catch(() => false)) await gehalteneMitAuto($, spr)
  else await gehaltenZeigen($)
}

/** Held orders older than 6 h go, with a toast (review 2e9cabb, M1): the worker would turn them down as `alt` anyway. */
function gehaltenFrisch($: Dollar, spr: Sprache) {
  const grenze = Date.now() - BEFEHL_ALT_MS
  const alt = gehalten.filter(g => g.at < grenze)
  if (alt.length === 0) return
  gehalten = gehalten.filter(g => g.at >= grenze)
  $.ui.toast(TEXTE[spr].auftraegeAlt(alt.length))
  void melden($, 'verworfen', alt.map(g => zustellEintrag(g, 'alt')), spr).catch(() => undefined)
}

/**
 * Auto mode sends what is held, all or nothing: while that would go past TEAM_MAX they stay held (the toast once in
 * the stretch, the chip counts them), and the person's next prompt (it starts the count over) lets the next answer's
 * end take them along. An answer goes by the person's last typed prompt as its turn knew it.
 */
async function gehalteneMitAuto($: Dollar, spr: Sprache) {
  if (teamFolge + gehalten.length > TEAM_MAX) {
    if (!teamGrenzeGemeldet) $.ui.toast(TEXTE[spr].autoPause.grenze(TEAM_MAX))
    teamGrenzeGemeldet = true
    return gehaltenZeigen($)
  }
  const raus = gehalten
  gehalten = []
  teamFolge += raus.length
  await zustellenUndMerken($, raus, spr)
}

/** The chip and the button follow the held orders. */
async function gehaltenZeigen($: Dollar) {
  const ich = await ichLesen($)
  if (ich) await teamStandSetzen($, ich).catch(() => undefined)
}

/** `auftraegeVerteilen` runs one at a time. */
let verteilKette: Promise<void> = Promise.resolve()
/** What one `{ after }` read returns at most: a fuller batch means more lies behind it. */
const NACHRICHTEN_MAX = 4096

/**
 * The text the controller wrote since the last turn's end: every assistant message after `verteiltBis`, read
 * on in batches. When the marked message is gone (compaction, rewind: the read is refused), only this turn's
 * closing text `schluss`, which certainly is this turn's (review bc3a4ff: the reach-back of textDerRunde would
 * bring the old duplicate back), and the mark goes to the newest message. The same without a mark whose read failed
 * (review 8ef967c, Medium: the last 400 messages held an order already sent). Where nothing can have been sent before
 * (`verteiltLeer`) every text of the last 400 messages up to the turn's end; on a host without uuids the last turn of
 * them as before (a turn longer than that loses its earliest blocks there).
 */
async function neueBloeckeLesen($: Dollar, schluss: string, bis: string | null = null): Promise<string> {
  type Zeile = { role: string; text: string; toolResults?: readonly unknown[]; uuid?: string }
  if (verteiltBis !== null) {
    // nothing came after the newest message the turn's end saw (C6)
    if (bis !== null && bis === verteiltBis) return ''
    const teile: string[] = []
    for (;;) {
      const neu = (await $.session.messages({ after: verteiltBis }).catch(() => null)) as Zeile[] | { deny: string } | null
      if (!Array.isArray(neu)) {
        await verteiltBisSetzen($).catch(() => undefined)
        return [...teile, schluss].join('\n')
      }
      // up to the message this turn ended with: what the next turn already wrote is read at that turn's own end (C6)
      const i = bis !== null ? neu.findIndex(m => m.uuid === bis) : -1
      const stueck = i >= 0 ? neu.slice(0, i + 1) : neu
      teile.push(...stueck.filter(m => m.role === 'assistant' && m.text.trim()).map(m => m.text))
      if (i >= 0) {
        verteiltBis = bis
        return teile.join('\n')
      }
      const letzte = neu.at(-1)?.uuid
      if (!letzte || neu.length < NACHRICHTEN_MAX) {
        if (letzte) verteiltBis = letzte
        return teile.join('\n')
      }
      verteiltBis = letzte
    }
  }
  const leer = verteiltLeer
  verteiltLeer = false
  if (!leer && !hostOhneUuids) {
    if (bis !== null) verteiltBis = bis
    else await verteiltBisSetzen($).catch(() => undefined)
    return schluss
  }
  const msgs = (await $.session.messages({ last: 400 }).catch(() => $.session.messages())) as Zeile[] | { deny: string }
  if (!Array.isArray(msgs)) return schluss
  if (leer && !hostOhneUuids) {
    // all of it is new: every text up to the turn's end, also before a message typed into the turn (review 422b170, Medium 1)
    const i = bis !== null ? msgs.findIndex(m => m.uuid === bis) : -1
    const stueck = i >= 0 ? msgs.slice(0, i + 1) : msgs
    verteiltBis = stueck.at(-1)?.uuid ?? null
    return stueck.filter(m => m.role === 'assistant' && m.text.trim()).map(m => m.text).join('\n')
  }
  verteiltBis = msgs.at(-1)?.uuid ?? null
  return textDerRunde(msgs)
}

/**
 * The mark goes to the newest message, so nothing written before is sent (again): at the panel's load (a
 * reload in the middle of a turn passes over that turn's earlier blocks, a rare loss taken for no duplicate)
 * and when the chat becomes controller (review bc3a4ff: blocks written before must not go out with its first answer).
 */
async function verteiltBisSetzen($: Dollar) {
  const msgs = (await $.session.messages({ last: 1 }).catch(() => null)) as { uuid?: string }[] | { deny: string } | null
  verteiltBis = Array.isArray(msgs) ? (msgs.at(-1)?.uuid ?? null) : null
  verteiltLeer = Array.isArray(msgs) && msgs.length === 0
}

/**
 * The "Send orders" button (auto mode off): the held orders go out now. The press releases them; it is no word of the
 * person for an answer (review a88b6e6, H2): an answer is checked by what its turn knew, as with auto mode.
 */
function gehalteneSenden($: Dollar, spr: Sprache): Promise<void> {
  return inVerteilKette(async () => {
    gehaltenFrisch($, spr)
    const liste = gehalten
    gehalten = []
    await zustellenUndMerken($, liste, spr)
  })
}

/** Auto mode switched on in a controller: what waited for the button goes out now, within TEAM_MAX. */
function gehalteneNachAutoAn($: Dollar, spr: Sprache): Promise<void> {
  return inVerteilKette(async () => {
    gehaltenFrisch($, spr)
    if (gehalten.length > 0) await gehalteneMitAuto($, spr)
    else await gehaltenZeigen($)
  })
}

/** The clone whose `regeln/team.md` the team line names, once found: kitFinden asks git twice, not with every prompt. */
let regelnKlon: string | null = null

/**
 * The path of regeln/team.md in the clone this panel was loaded from, or null. The controller's team line and a
 * worker's order name it; it never comes from the text of an order.
 */
async function regelnPfad($: Dollar): Promise<string | null> {
  regelnKlon ??= await kitFinden($).catch(() => null)
  return regelnKlon ? `${regelnKlon}/regeln/team.md` : null
}

/** The team line for the controller's prompt (English): null unless the chat is a controller with a living worker beside it. */
async function teamZeileLesen($: Dollar): Promise<string | null> {
  const rolle = await read($, team).catch(() => null)
  if (rolle?.rolle !== 'controller') return null
  const ich = await ichLesen($)
  if (!ich) return null
  const jetzt = Date.now()
  const alle = await mitgliederLesen($)
  if (!alle.some(m => m.team === ich.team && m.sessionId !== ich.sessionId && lebendig(m, jetzt))) return null
  return teamZeile(ich, alle, await befehleLesen($), jetzt, await regelnPfad($))
}

// ---------- Worker: take over the controller's order ----------

/** One poll at a time: a slow store read must not start a second pick-up beside it. */
let abholenLaeuft = false

/**
 * An order as the worker finds it, with how to claim it: deleting it with `ifVersion` decides across
 * processes who runs it (two processes carrying one session, a reload that overlaps). An engine that
 * refuses the versioned read gets the plain read and an unconditional delete.
 */
async function befehlHolen($: Dollar): Promise<{ roh: unknown; nehmen: () => Promise<boolean> } | null> {
  const sid = await $.session.id().catch(() => '')
  if (!sid) return null
  const key = BEFEHL_PRAEFIX + sid
  let roh: unknown
  let stand: number | null = null
  try {
    const r = await $.store.get(key, { isVersioned: true })
    // a host that answers the versioned read with the bare value (the test kit does) has no version to hand back
    if (typeof r?.version !== 'number') throw new Error('unversioned')
    roh = r.value
    stand = r.version
  } catch {
    roh = await $.store.get(key).catch(() => undefined)
  }
  if (roh === undefined || roh === null) return null
  return {
    roh,
    nehmen: async () => {
      if (stand === null) {
        await $.store.delete(key)
        return true
      }
      return (await $.store.delete(key, { ifVersion: stand })).isDeleted
    },
  }
}

/** Whether this chat is at rest: no turn, no step of the panel, no button handing over, no pause, no compaction, no background command, no subagent but a review in the background. */
async function ruhtGanz($: Dollar): Promise<boolean> {
  // the turn's end is still being handled: its chain has not taken its step yet (review 2e9cabb, M4)
  if (pauseAn || !ruhtFuerTeam({ laufend: laufend !== null, rundeEndet, schritt: schrittLaeuft(), sperre: sperre() !== null, komprimiert: await read($, komprimiert).catch(() => false) })) return false
  // a background command of the last turn (a wait for a lock, a long run) holds the next order, 20 min at most (Befund 5)
  if (hintergrundHaelt(hintergrundListe, Date.now())) return false
  const ids = await laufendeAgenten($)
  return !andereAgenten(ids, await read($, reviewHintergrund).catch(() => null))
}

/**
 * The poll of a worker (every 2 s, not awaited): looks at the order lying for this session. Not valid:
 * turned down with the reason, deleted, receipt "abgelehnt". Valid but the chat is busy: waits. Valid and at
 * rest: runs, whatever the last answer asked or the person typed (Marius, 16.12.: no click; plan
 * docs/plans/2026-12-16-team-ohne-bestaetigung.md). A question to the person stays in the chat's history.
 */
async function befehlAbholen($: Dollar) {
  if (abholenLaeuft) return
  abholenLaeuft = true
  try {
    const rolle = await read($, team).catch(() => null)
    if (rolle?.rolle !== 'arbeiter') return
    const gefunden = await befehlHolen($)
    if (!gefunden) return
    const spr = await read($, sprache).catch((): Sprache => 'en')
    const t = TEXTE[spr]
    let ich = await ichLesen($)
    if (!ich) {
      await mitgliedSchreiben($)
      ich = await ichLesen($)
    }
    if (!ich) return
    const b = befehlAus(gefunden.roh)
    if (!b) {
      // not an order of ours (a foreign or torn value): nothing to answer, nothing to keep
      await gefunden.nehmen().catch(() => false)
      return
    }
    const alle = await mitgliederLesen($)
    const urteil = annehmen(b, ich, alle, Date.now(), rechnerEndeBei)
    // no living controller right now (it is waking up, or its beat is late): the order waits, it is not turned down
    if (urteil === 'controller' && controllerVon(ich.team, alle, Date.now()) === 'keiner') return
    // run twice: dropped without a word (plan, edge case "already has the order")
    if (urteil === 'doppelt') {
      await gefunden.nehmen().catch(() => false)
      return
    }
    if (urteil !== true) {
      if (!(await gefunden.nehmen())) return
      await mitgliedSchreiben($, { quittung: { id: b.id, status: 'abgelehnt', grund: urteil, at: Date.now() } })
      $.ui.toast(t.auftragAbgelehnt(t.ablehnGrund[urteil] ?? urteil))
      return
    }
    if (Date.now() - pauseEndeBei < 5_000 || personStartet() || !(await ruhtGanz($))) return
    await auftragAusfuehren($, b, gefunden.nehmen, spr)
  } finally {
    abholenLaeuft = false
  }
}

/**
 * Runs an order: claims it first (a second runner finds it gone), then compaction if asked for, /model,
 * /effort, and the text submitted FRAMED (no `asUser`: the session reads a teammate's message, never a
 * word of the person). A step that fails ends the run: the order never goes in on the wrong model. The
 * receipt says what came of it.
 */
async function auftragAusfuehren($: Dollar, b: Befehl, nehmen: () => Promise<boolean>, spr: Sprache) {
  const t = TEXTE[spr]
  const nr = schrittBeginn()
  const quittung = (status: 'ausgefuehrt' | 'fehler', grund?: string) => ({ id: b.id, status, ...(grund ? { grund: grund.slice(0, 100) } : {}), at: Date.now() })
  // the entry as written before submit, and whether submit got it in (null: not that far yet)
  let eintrag: { id: string; text: string; at: number } | null = null
  let gelaufen: boolean | null = null
  try {
    if (!(await nehmen())) return
    // the question open here when the order is taken, before a /compact it may ask for: the person answered the chat as
    // it stood then; it marks their words before or after it (review 6d9e68d, L4)
    const frage = { frageOffen, frageSeit }
    // an order for a review is the team's review from here on, not only once the compaction before it is done (M-b);
    // the framed text that goes in later is no `Start review …` to prompt.submit
    if (istReviewAuftrag(b.text)) {
      rundeReview = shasAus(b.text).length > 0 ? shasAus(b.text) : null
      if (startetParallelReview(b.text)) await parallelReviewMerken($, b.text)
      await mitgliedSchreiben($)
    }
    const stand = await read($, hinweis).catch(() => null)
    const compactBefehl = b.compact ? (stand?.compactBefehl ?? compactAus(await letzteAntwort($).catch(() => ''))) : null
    // the compaction is this function's own step (C5): had `modellSetzen` run it, an order laid back after it (a pause, the
    // person writing, a failed /model) would compact a second time when it runs again
    const wahl: Modellwahl = { modell: b.modell, effort: b.effort, compactBefehl: null, compactOffen: false, plan: null, planung: false }
    // A pause that begins, or the person stepping in, while the order runs (the compaction takes minutes) stops
    // it: it is laid back into the store and runs after the pause, or at the end of the turn the person started.
    const personVorher = personBei
    const halt: Halt = async auftrag => (pauseAn && auftrag !== false) || personBei > personVorher
    // a newer order may lie there meanwhile (the key was empty since the claim): then this one is lost, and says so (review 2e9cabb, L1)
    let verdichtet = false
    const zurueckLegen = async (grund: 'pause' | 'person') => {
      // a compaction that ran does not run again with the order laid back (C5)
      const r = await $.store.set(BEFEHL_PRAEFIX + (await $.session.id()), { ...b, compact: b.compact && !verdichtet }, { ifVersion: 0 }).catch(() => null)
      if (r && r.isSet !== false) return $.ui.toast(t.auftragZurueck[grund])
      await mitgliedSchreiben($, { quittung: quittung('fehler', grund) })
      $.ui.toast(t.auftragNichtAusgefuehrt(grund))
    }
    const stopGrund = () => (pauseAn ? 'pause' : 'person')
    if (b.compact) {
      if (!(await verdichten($, compactBefehl, spr))) {
        if (pauseAn || personBei > personVorher) return zurueckLegen(stopGrund())
        await mitgliedSchreiben($, { quittung: quittung('fehler', 'compaction') })
        return $.ui.toast(t.auftragNichtAusgefuehrt('compaction'))
      }
      verdichtet = true
    }
    if (!(await modellSetzen($, wahl, undefined, spr, halt))) {
      if (pauseAn || personBei > personVorher) return zurueckLegen(stopGrund())
      await mitgliedSchreiben($, { quittung: quittung('fehler', 'compaction') })
      return $.ui.toast(t.auftragNichtAusgefuehrt('compaction'))
    }
    // where the rules for workers stand, from this panel's own clone (a worker gets no team line)
    const regeln = await regelnPfad($)
    if (await halt()) return zurueckLegen(stopGrund())
    // The order is entered before it goes in: that starts the report over, and the turn's end (which may come
    // before submit returns) writes the new one behind it.
    eintrag = { id: b.id, text: b.text.slice(0, 120), at: Date.now() }
    auftragAktiv = true
    // the order starts a new stretch of auto mode's chain here; the orders themselves are bounded by the controller's TEAM_MAX (review 2e9cabb, M5)
    ketteNeu()
    await mitgliedSchreiben($, { auftrag: eintrag })
    gelaufen = false
    const r = await $.prompt.submit({ text: auftragText(b, spr, frage, Date.now(), undefined, undefined, regeln) })
    if (r.drop !== undefined) {
      auftragAktiv = false
      rundeReview = null
      await mitgliedSchreiben($, { quittung: quittung('fehler', r.drop) })
      return $.ui.toast(t.nichtGesendet(r.drop))
    }
    gelaufen = true
    await mitgliedSchreiben($, { quittung: quittung('ausgefuehrt') })
  } catch (err) {
    const grund = err instanceof Error ? err.message : String(err)
    if (gelaufen === false) {
      auftragAktiv = false
      rundeReview = null
    }
    await mitgliedSchreiben($, { quittung: quittung('fehler', grund) }).catch(() => undefined)
    $.ui.toast(t.auftragNichtAusgefuehrt(grund))
  } finally {
    // never got as far as the turn: neither the order nor its review is under way
    if (gelaufen !== true) {
      auftragAktiv = false
      rundeReview = null
    }
    schrittEnde(nr)
    void mitgliedSchreiben($).catch(() => undefined)
  }
}

/**
 * After a /clear, once the session answers with its new id: the role comes back (a value kept with the
 * conversation starts empty after /clear), the entry is written under the new id with the old one in
 * `frueher`, and an order that lay for the old id lies now for the new one and runs once the chat rests
 * (16.12.: no longer held for the person's word). Called by the 2-s clock and by the next prompt, whichever comes first.
 */
async function nachClear($: Dollar) {
  if (teamNachClear === undefined) return
  const sid = await $.session.id().catch(() => '')
  // still the old conversation's id: the engine has not gone on yet
  if (!sid || sid === clearVon?.sid) return
  const rolle = teamNachClear
  const c = clearVon
  teamNachClear = undefined
  clearVon = null
  if (!rolle) return
  await teamSetzen($, rolle)
  const b = c ? befehlAus(c.befehl) : null
  // the order that lay for the old id goes to the new one (C8): written only where none lies (`ifVersion: 0`), once more after
  // a failed write; one that did not go over is said, not lost in silence
  let nichtUebernommen = false
  if (b && rolle.rolle === 'arbeiter') {
    const umsetzen = () => $.store.set(BEFEHL_PRAEFIX + sid, { ...b, an: sid }, { ifVersion: 0 })
    let r: { isSet?: boolean } | null = await umsetzen().catch(() => null)
    if (r === null) {
      await $.clock.sleep(500).catch(() => undefined)
      r = await umsetzen().catch(() => null)
    }
    nichtUebernommen = r === null || r.isSet === false
  }
  if (nichtUebernommen && b) $.ui.toast(TEXTE[await read($, sprache).catch((): Sprache => 'en')].auftragNichtAusgefuehrt('/clear'))
  await mitgliedSchreiben($, {
    ...(c ? { frueher: c.frueher } : {}),
    ...(c?.auftrag ? { auftrag: c.auftrag } : {}),
    ...(nichtUebernommen && b ? { quittung: { id: b.id, status: 'fehler' as const, grund: 'clear', at: Date.now() } } : c?.quittung ? { quittung: c.quittung } : {}),
  })
}

/** `/team …`: sets, shows or removes this chat's role. The answer is the command's output line. */
async function teamBefehl($: Dollar, args: string, spr: Sprache): Promise<string> {
  const t = TEXTE[spr]
  const a = teamArgs(args)
  const wort = (r: TeamRolle['rolle']) => (r === 'controller' ? t.controllerWort : t.arbeiterWort)
  if (a.art === 'fehler') return t.teamHilfe
  if (a.art === 'status') {
    const rolle = await read($, team)
    if (!rolle) return `${t.teamKeine}\n${t.teamHilfe}`
    const id = teamId(await wurzelLesen($), rolle.teamName)
    const jetzt = Date.now()
    const lebende = (await mitgliederLesen($)).filter(m => m.team === id && m.rolle === 'arbeiter' && lebendig(m, jetzt)).length
    return t.teamStatus(rolle.name ? `${wort(rolle.rolle)} „${rolle.name}“` : wort(rolle.rolle), teamAnzeige(id), lebende)
  }
  if (a.art === 'aus') {
    await teamSetzen($, null)
    await mitgliedLoeschen($)
    return t.teamAus
  }
  let rolle: TeamRolle
  if (a.art === 'controller') rolle = { rolle: 'controller', name: null, teamName: a.teamName }
  else {
    // without a name the tab title is the worker's name, as long as it stays unset; `free` is the target of the next free worker (K13)
    const name = a.name ?? (await titelLesen($, true))
    if (!name) return t.teamNameFehlt
    if (nameNorm(name) === 'free') return t.teamNameFree
    rolle = { rolle: 'arbeiter', name: a.name, teamName: a.teamName }
  }
  await teamSetzen($, rolle)
  if (rolle.rolle === 'controller') await verteiltBisSetzen($).catch(() => undefined)
  await mitgliedSchreiben($)
  const id = teamId(await wurzelLesen($), rolle.teamName)
  return t.teamGesetzt(`${wort(rolle.rolle)}${rolle.name ? ` „${rolle.name}“` : ''} · ${teamAnzeige(id)}`)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const r = await next(e)
    endet = false
    // before the clock polls: a reload of the panel must not forget the open question (review cc1d879, H2)
    await frageZurueckholen($).catch(() => undefined)
    await verteiltBisSetzen($).catch(() => undefined)
    // whether the host gives uuids: known from the start where the conversation has a message (M1)
    void letzteUuid($).catch(() => undefined)
    pauseUhrStarten($)
    // the takeover and the press to confirm are this process's: the atom `uebernommen` keeps what a reload must not forget
    uebernommenDatei = null
    bestaetigung = null
    void uebergabenLesen($, true).catch(() => undefined)
    // a new interactive process (not a reload of the panel, not a headless run) meeting a machine-switch pause that is old:
    // the person is back on this machine
    if ((await read($, gestartet).catch(() => null)) !== true) {
      if (e.isInteractive === true) await rechnerZurueck($).catch(() => undefined)
      await update($, gestartet, () => true).catch(() => undefined)
    }
    void pauseLesen($).catch(() => undefined)
    // /team (2026-12-15): the command, the clean-up of what closed sessions left, this chat's own entry
    void $.command
      .register({ name: 'team', description: 'Controller or worker role of this chat (orders between chats)', argumentHint: 'controller | worker [name] | off' })
      .catch(() => undefined)
    const stand = await read($, teamStand).catch(() => null)
    if ((stand?.gehalten || stand?.wartend) && gehalten.length === 0 && wartend.length === 0) {
      // a reload of the panel (the atoms stay, the module's variables do not): said to the person and to the controller (C1)
      const spr = await read($, sprache).catch((): Sprache => 'en')
      $.ui.toast(TEXTE[spr].auftraegeVerloren)
      void $.session.append({ message: { type: 'user', content: [{ type: 'text', text: TEXTE[spr].zustellung.verloren }] } }).catch(() => undefined)
      await update($, teamStand, s => (s ? { mitglieder: s.mitglieder, offen: s.offen, konflikt: s.konflikt } : s)).catch(() => undefined)
    }
    void teamAufraeumen($)
      .catch(() => undefined)
      .then(() => mitgliedSchreiben($))
      .catch(() => undefined)
    void umgebungLesen($)
      .catch(() => undefined)
      .then(async () => pflegen($, await read($, sprache), true))
      .catch(() => undefined)
    return r
  })

  // /clear: the conversation ends, the process goes on without a new session.start. Auto mode is carried
  // over to the next prompt; what the pause knew of this conversation's turns is over.
  on('session.end', async ($, e, next) => {
    // a write of the own entry still on its way must not land after the delete below and bring the entry back;
    // waited for 2 s at most, and none begins once the chat is over
    if (e.reason !== 'clear') endet = true
    await Promise.race([schreibKette.catch(() => undefined), $.clock.sleep(2000).catch(() => undefined)])
    if (e.reason === 'clear') {
      autoNachClear = await read($, auto).catch(() => null)
      laufend = null
      pausiert = null
      pauseUebernommen = false
      weiterNachRunde = null
      teamNachClear = await read($, team).catch(() => null)
      // the conversation ends, the id goes with it (H1): the old entry leaves the store at once, so nobody
      // counts this chat twice; an order lying for the old id is taken along to the new one
      clearVon = null
      if (teamNachClear) {
        const alt = mitgliedAus(await $.store.get(MITGLIED_PRAEFIX + e.sessionId).catch(() => undefined))
        const befehl = await $.store.get(BEFEHL_PRAEFIX + e.sessionId).catch(() => undefined)
        await $.store.delete(MITGLIED_PRAEFIX + e.sessionId).catch(() => undefined)
        if (befehl !== undefined) await $.store.delete(BEFEHL_PRAEFIX + e.sessionId).catch(() => undefined)
        clearVon = {
          sid: e.sessionId,
          befehl,
          frueher: [e.sessionId, ...(Array.isArray(alt?.frueher) ? alt.frueher : [])].slice(0, 3),
          ...(alt?.auftrag ? { auftrag: alt.auftrag } : {}),
          ...(alt?.quittung ? { quittung: alt.quittung } : {}),
        }
      }
      // what the old conversation said is over: no open question, no held orders (their answer has left the chat)
      frageOffen = false
      letzteFrage = false
      frageSeit = null
      personTippZeit = 0
      personWorte = []
      seitTipp = []
      endeUuid = null
      endeFolge++
      rundeAbUuid = null
      rundeAbNr++
      verteiltBis = null
      verteiltLeer = true
      hintergrundListe = []
      rundeReview = null
      auftragAktiv = false
      gehalten = []
      wartend = []
      ruhtSeit = Date.now()
    } else {
      // the chat is over: its entry goes, so the controller does not wait for a worker that is gone
      await mitgliedLoeschen($).catch(() => undefined)
    }
    return next(e)
  })

  // Only watches the request go out (model, effort) and passes the stream through untouched.
  on('turn.step', async function* ($, e, next) {
    if (e.agentId === undefined) zuletzt = { modell: e.model, effort: typeof e.effort === 'string' ? e.effort : null }
    return yield* next(e)
  })

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      rundeBei = ++folge
      // the pause order that came too late for the turn before starts a turn of its own: that one is
      // warned already (review 2026-12-05, M1: it got a second order)
      laufend = { turnId: e.turnId, gewarnt: istPauseBefehl(e.text) }
      void mitgliedSchreiben($).catch(() => undefined)
      // a turn that started after the pause began (a notification's, a chain order's): warned here; the mark for
      // the turn's end is read beside it (A19: two reads at once)
      await Promise.all([pauseLesen($).catch(() => undefined), rundeAbMerken($).catch(() => undefined)])
    }
    return next(e)
  })

  // During the pause a subagent's next tool call is refused: it reports and ends, and the turn waiting
  // on it reaches the pause order. The main loop keeps its tools (it secures its state with them), and so
  // do the engine's own forks (compaction, memory), whose ids no agent list names. Outside a pause no
  // wait at all. A guard that fails lets the call through: the pause coordinates the person's own
  // sessions and is no security boundary; a fault in it must not take tools away.
  on('tool.call', async ($, e, next) => {
    if (pauseAn && pausiert !== null && e.agentId !== undefined) {
      const agenten = await $.agent.list().catch(() => [])
      if (agenten.some(a => a.id === e.agentId)) {
        const t = TEXTE[await read($, sprache).catch((): Sprache => 'en')]
        return { deny: pauseArt === 'konto' ? t.kontoAgent : pauseArt === 'rechner' ? t.rechnerAgent : t.pauseAgent }
      }
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  on('prompt.submit', async ($, e, next) => {
    const wer = eingriff(e)
    if (wer === 'person') {
      personBei = ++folge
      if (!(e.command && LOKALE_BEFEHLE.has(e.command.name))) {
        personTippBei = personBei
        personTippUhr = Date.now()
        if (e.origin && TIPP_QUELLEN.has(e.origin.kind)) {
          const nun = Date.now()
          // with what the controller wrote just before: the question a short "yes" answers, only when the panel
          // knows which answer that was (reviews 6d9e68d, e6c8479, abd57cf, f4e135b, 0b02fb6: vorherFuerPrompt). Only a
          // controller reads the transcript for it (its words are the only ones that go anywhere).
          // the turn's end handler still running counts as the turn (review 35d85e6, M3)
          const laeuft = laufend !== null || rundeEndet
          const msSeitEnde = nun - rundeEndeUhr
          const seit = seitTipp
          seitTipp = []
          const controller = !laeuft && (await read($, team).catch(() => null))?.rolle === 'controller'
          const gleich = controller && (await verlaufUnveraendert($))
          const davor = vorherFuerPrompt(seit, { laeuft, msSeitEnde, verlaufGleich: gleich })
          // both together, after the read: a turn that ends meanwhile takes neither (review 0b02fb6, L5)
          personTippZeit = nun
          personWorte = personWortDazu(personWorte, { at: nun, text: typeof e.text === 'string' ? e.text : '', ...(davor ? { vorher: davor } : {}) }, nun)
        }
      }
    }
    else if (wer === 'andere') andereBei = ++folge
    // the conversation went back or elsewhere: what the person reads next is no answer the panel saw end (review abd57cf, M2)
    if (e.command?.name === 'rewind' || e.command?.name === 'resume') {
      seitTipp = [null]
      // the messages of the conversation it goes to are not new: their orders went out already
      verteiltLeer = false
    }
    // after the count: a pause lifted at this very moment does not send its order to go on beside the
    // person's own prompt
    await pauseLesen($, false, wer === 'person' && !(e.command && LOKALE_BEFEHLE.has(e.command.name))).catch(() => undefined)
    if (autoNachClear !== null) {
      const war = autoNachClear
      autoNachClear = null
      if (war) await autoSetzen($, true).catch(() => undefined)
    }
    // the team role stays over a /clear; the id changes, nachClear moves the entry (if the clock has not yet)
    if (teamNachClear !== undefined) await nachClear($).catch(() => undefined)
    // the tab title may have been renamed since: the person's prompt is the moment to look again (30 s at most)
    if (wer === 'person') void titelLesen($).catch(() => undefined)
    // a typed /model or /compact is no prompt of the person's that would start auto mode's count over
    if (vonPerson(e) && !(e.command && LOKALE_BEFEHLE.has(e.command.name))) autoNeu()
    if (startetRelease(e.text)) await update($, releaseLaeuft, () => true).catch(() => undefined)
    // the person answered otherwise (or the switch's own order went out): the hint is spent
    // (written only where one is set: a write at every prompt is a host call for nothing, A19)
    if (!gehoertZumWechsel(e.command?.name) && (await read($, modellwahl).catch(() => null)) !== null) await update($, modellwahl, () => null).catch(() => undefined)
    // a review the order starts (not a recommendation's own button): the entry shows it as running (Befund 2)
    if (startetReview(e.text, e.command?.name) || startetParallelReview(e.text)) {
      const shas = shasAus(e.text)
      rundeReview = shas.length > 0 ? shas : null
    }
    if (startetParallelReview(e.text)) {
      await parallelReviewMerken($, e.text)
    } else if (startetReview(e.text, e.command?.name)) {
      await update($, hinweis, (alt): Hinweis | null => (alt && alt.phase === 'review' ? { ...alt, phase: 'review-laeuft' } : alt)).catch(() => undefined)
    }
    const befehl = e.command?.name
    if (befehl === 'model' || befehl === 'effort') {
      const basis = zuletzt ?? (await aktuellLesen($))
      zuletzt = nachBefehl(basis, befehl, e.command?.args ?? '') ?? zuletzt
    }
    const lokal = befehl !== undefined && LOKALE_BEFEHLE.has(befehl)
    const eigen = e.origin?.kind === 'plugin' && e.origin.name === 'may-kit-panel'
    const pauseAuftrag = eigen && istPauseBefehl(e.text)
    const zusatz: string[] = []
    if (pauseAn && !lokal) {
      // a press on one of the panel's buttons hands its order over while its lock holds; a chain's order
      // (one that slipped past its last check) and the pause order are no step of the person's
      const knopf = eigen && !pauseAuftrag && sperre() !== null
      if (wer === 'person' || knopf) {
        // the chat is theirs until the pause ends: no order, no refused subagents, nothing after it
        pauseUebernommen = true
        pausiert = null
      } else if (wer === 'andere' && !pauseUebernommen) {
        // a notification, a peer, another plugin: told of the pause where a rewrite is taken (an engine
        // message that starts a turn takes none: that turn gets the order at its start)
        if (!e.isMeta || e.turnId !== undefined) {
          const t = TEXTE[await read($, sprache).catch((): Sprache => 'en')]
          zusatz.push(pauseArt === 'konto' ? t.kontoZeile : pauseArt === 'rechner' ? t.rechnerZeile : t.pauseZeile)
        }
        // it wakes a resting chat: that one carries on afterwards, unless it waits for the person's answer
        if (laufend === null && pausiert === null && !(await letzteAntwort($).then(offeneFrage, () => true))) pausiert = { personBei }
      }
    }
    // an order the panel sent as a follow-up that a newer message of the person's, another source's, or the pause has
    // overtaken is dropped as it enters (N1: "carry on" must not go out behind what the person just wrote)
    if (eigen && eigenerAuftrag && e.text === eigenerAuftrag.text && auftragUeberholt(eigenerAuftrag, { person: personBei, andere: andereBei, pauseFremd: pauseAn && !pauseUebernommen })) {
      eigenerAuftrag = null
      return { drop: TEXTE[await read($, sprache).catch((): Sprache => 'en')].auftragUeberholt }
    }
    // The engine's own message (a notification) and a local built-in command get no line: no model
    // turn of the person's begins with them. Skills and prompt commands (/code-review, …) do.
    if (!lokal && !e.isMeta && !pauseAuftrag) zusatz.push(...(await kontextZeilen($)))
    return zusatz.length > 0 ? next({ ...e, context: [...(e.context ?? []), ...zusatz] }) : next(e)
  })

  // Background work the turn leaves running (Befund 5): the main loop's only; it holds the next order. The hook
  // writes module state and the own entry and passes the event on unchanged, whatever fails.
  on('classic.Stop', async ($, e, next) => {
    if (e.agent_id === undefined) {
      hintergrundListe = hintergrundNach(hintergrundListe, e.background_tasks, Date.now())
      void mitgliedSchreiben($).catch(() => undefined)
    }
    return next(e)
  }).catch(($, e, next) => next(e))

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      // before any wait: where this turn began (A1), and what the chain it may start is compared with (A8)
      const ab = rundeAbUuid
      // the mark is this turn's: a next turn whose start the panel missed (a reload) must not read from it (M1)
      rundeAbUuid = null
      rundeAbNr++
      const stand: KettenStand = { person: personBei, andere: andereBei, pause: pauseFolge }
      // taken first: what the controller's orders are judged by (M-d), and the order's end is not decided while this runs (M-a)
      // where the conversation ends now (C6): the controller reads no further than this, whatever a next turn adds while
      // the orders are read; started first, so a short wait is no later than the turn's end
      const uuidJetzt = letzteUuid($)
      const lage: RundenLage = { personTippZeit, personWorte, verdichtung: kompaktBei > rundeBei, bis: uuidJetzt }
      // what the person reads before their next prompt (review e6c8479, H1): every turn counts, an interrupted one
      // as unknown text (L2); the panel's compaction, while it runs, does not (M2). A typed /compact, or a compaction
      // turn that ends after the panel's call returned, counts: then no text goes along (fails closed).
      if (!verdichtungLaeuft()) seitTipp = seitTippDazu(seitTipp, e.reason === 'answer' && e.answer.trim() !== '' ? e.answer : null)
      // where the conversation stood at this turn's end, a compaction's included: a rewind removes that message
      // (review 0b02fb6, M2); only the newest read counts (M3)
      // a turn of the panel's /compact command that ended without an answer (Esc, an error): the compaction did not run (A6)
      if (verdichtungLaeuft() && e.reason !== 'answer') verdichtungAbbruch = true
      rundeEndeUhr = Date.now()
      const endeNr = ++endeFolge
      endeUuid = null
      void uuidJetzt.then(u => {
        if (endeNr === endeFolge) endeUuid = u
      })
      rundeEndet = true
      // the turn the pause order went into: what it ends with is the pause's, not a stage's
      const warGewarnt = laufend?.gewarnt === true
      laufend = null
      frageOffen = e.reason === 'answer' && offeneFrage(e.answer)
      frageSeit = frageOffen ? Date.now() : null
      // every turn's closing line is what the worker reports (an interrupted turn reports nothing, the old line stays)
      const gemeldet = e.reason === 'answer' ? kernzeile(e.answer) : ''
      // a review an order started ran in this turn: it is over with it
      rundeReview = null
      await pauseLesen($, true).catch(() => undefined)
      // Esc during the pause: the person's own step, the chat is theirs, nothing of the pause carries on (A11)
      if (e.reason === 'aborted') abbruchDurchPerson()
      // lifted while this turn ran: what follows is decided on its answer, below
      let nachPause = weiterNachRunde
      weiterNachRunde = null
      let gelesen: string | undefined
      let kette = false
      try {
        // the language first: the review order a recommendation turns into is worded in it
        await umgebungLesen($).catch(() => undefined)
        const spr = await read($, sprache)
        const alt = await read($, hinweis)
        const ids = await laufendeAgenten($)
        const laufen = ids.length > 0
        const { antwort, inRunde } = await rundeLesen($, ab, e.reason === 'answer' ? e.answer : '')
        gelesen = antwort
        // what the last real answer asked, for the order to go on after a pause (the panel's own compaction turn is none)
        if (!verdichtungLaeuft() && e.reason === 'answer') letzteFrage = offeneFrage(antwort) || offeneFrage(e.answer)
        // the pilot log: a round that ran on Haiku, with its closing line and whether it handed over
        if (e.reason === 'answer') await haikuProtokollieren($, antwort).catch(() => undefined)
        // A review in the background: the first turn's end after its order is its own turn's, which started the
        // reviewer; it ends with its result table, or once its reviewer runs no more.
        let hintergrund = await read($, reviewHintergrund).catch(() => null)
        if (hintergrund) {
          const jetzt = reviewerFestlegen(hintergrund, ids)
          if (hintergrundVorbei(inRunde, ids, jetzt)) {
            await update($, reviewHintergrund, () => null).catch(() => undefined)
            hintergrund = null
          } else if (jetzt !== hintergrund) {
            await update($, reviewHintergrund, () => jetzt).catch(() => undefined)
            hintergrund = jetzt
          }
        }
        const neu = nachAntwort(alt, antwort, alt?.phase === 'review-laeuft' && laufen, spr)
        const wahlAlt = await read($, modellwahl)
        const wahlNeu = wahlNachAntwort(wahlAlt, antwort)
        if (wahlNeu !== wahlAlt) await update($, modellwahl, () => wahlNeu).catch(() => undefined)
        // a release runs within its turn (merge script, deploys); once no subagent works on, it is done
        if (!laufen && (await read($, releaseLaeuft))) await update($, releaseLaeuft, () => false).catch(() => undefined)
        if (JSON.stringify(neu) !== JSON.stringify(alt)) await update($, hinweis, () => neu)
        // Auto mode: only after an answer (not an interrupt, an error or a refusal), not when the person
        // wrote into the turn, and never while a step of its own or a button's still hands over. During
        // the pause the chain is held for afterwards. Each reason is said and logged (2026-12-05).
        let grund: AutoGrund | null = null
        // read before the checks, so no wait lies between them and the chain's start (A8): the model from before the first
        // switch, and the one running (only an escalation needs it: where it goes, A4)
        const gemerkt = await read($, vorher).catch(() => null)
        const laeuftJetzt = eskaliert(antwort) ? await laufendLesen($).catch(() => null) : null
        if (await read($, auto)) {
          if (e.reason !== 'answer') grund = 'abbruch'
          else if (e.answer.trim() === '') grund = 'leer'
          else if (personBei > rundeBei) grund = 'person'
          else if (schrittLaeuft()) grund = 'schritt'
          else if (sperre() !== null) grund = 'sperre'
          else {
            // a review in the background holds up neither compaction nor a switch; any other subagent does
            const andere = andereAgenten(ids, hintergrund)
            const plan = autoSchritte({ antwort, schluss: e.answer, alt, neu, wahl: wahlNeu, vorher: gemerkt, jetzt: laeuftJetzt, agentenLaufen: andere })
            const mitSchritt = plan.schritte.length > 0
            grund = !mitSchritt ? (plan.wartet ?? 'nichts') : pauseAn || warGewarnt ? 'pause' : 'ok'
            if (grund === 'pause') {
              // held for after the pause, not in a chat the person took over during it (review, L4)
              if (pauseAn) {
                if (!pauseUebernommen) pausiert = { personBei, plan, spr }
              } else if (nachPause) nachPause = { ...nachPause, plan, spr }
            } else if (mitSchritt || plan.wartet) {
              kette = mitSchritt
              ketteStarten($, plan, spr, stand)
            }
          }
        }
        const art = grund === null ? null : hinweisArt(inRunde)
        if (art !== null && grund !== null) {
          // a step or a press of the panel's own: said only if this turn's closing text carries the hint
          // (an own compaction turn in VS Code must not report itself)
          const eigeneArbeit = grund === 'schritt' || grund === 'sperre'
          if (istStill(grund) && (!eigeneArbeit || hinweisArt(e.answer) !== null)) $.ui.toast(TEXTE[spr].autoNicht(TEXTE[spr].autoGrund[grund]))
          void protokollieren($, art, grund).catch(() => undefined)
        }
        // The daily update, one store read when nothing is due; not awaited, git may take a while. Not
        // beside a chain: after a pull the module reloads and would cut the chain off in the middle.
        // nor beside a chain that waits for this turn's end (review 2026-12-09, L3)
        if (!kette && !schrittLaeuft()) void pflegen($, spr, false).catch(() => undefined)
      } catch {
        // reading the transcript failed: keep the buttons as they were
      }
      // controller: the WORKER ORDER blocks of this answer (not awaited, and apart from the evaluation above)
      void auftraegeVerteilen($, e.reason === 'answer' ? e.answer : '', e.reason === 'answer', lage).catch(() => undefined)
      // after the pause: a chain started on this answer carries on in place of the order to go on; without
      // the answer read, weiterMachen reads it itself
      if (nachPause && !kette) void weiterMachen($, nachPause, gelesen).catch(() => undefined)
      // a chain that waited for this turn to end (the compaction after a review in the background)
      rundenWarterWecken($, e.reason === 'answer' ? 'antwort' : 'abbruch')
      // again once this handler's awaits are done: a host that hands over a prompt queued in the turn only now still
      // falls in the window (review 0b02fb6, M1)
      rundeEndeUhr = Date.now()
      rundeEndet = false
      void mitgliedSchreiben($, gemeldet ? { meldung: gemeldet, meldungAt: Date.now() } : undefined).catch(() => undefined)
    }
    return next(e)
  })

  // /team: only the person gives a chat its role. A model cannot (a peer's message or a plugin's run is
  // no word of the person's), as no role may be set by whoever happens to write.
  on('command.run', { command: 'team' }, async ($, e) => {
    const spr = await read($, sprache).catch((): Sprache => 'en')
    if (!rolleVonPerson(e)) return { text: TEXTE[spr].teamNurPerson }
    return { text: await teamBefehl($, e.args, spr) }
  })

  // Any compaction (button, /compact, automatic): spinner while it runs; a compaction
  // that stands starts the row over, a skipped or failed one leaves the hint as it was.
  on('session.compact', async ($, e, next) => {
    if (e.trigger === 'precompute' || e.agentId !== undefined) return next(e)
    if (e.trigger === 'manual' || e.trigger === 'plugin') kompaktBei = ++folge
    kompaktBegonnen++
    await update($, komprimiert, () => true).catch(() => undefined)
    // the team's entry shows "busy" for as long as the compaction runs (C9)
    void mitgliedSchreiben($).catch(() => undefined)
    try {
      const r = await next(e)
      if (r.skip === undefined) {
        kompaktFertig++
        await update($, hinweis, () => null).catch(() => undefined)
        // the switch's compaction is done (by its button or by hand); model and effort remain
        await update($, modellwahl, (w): Modellwahl | null => (w ? { ...w, compactOffen: false } : w)).catch(() => undefined)
      }
      return r
    } finally {
      await update($, komprimiert, () => false).catch(() => undefined)
      void mitgliedSchreiben($).catch(() => undefined)
    }
  })

  // The settings window (since 0.19.0): the ⚙ button opens this pane; where the surface draws none, the band shows the same content.
  on('ui.render', { component: 'Pane', requestId: EINST_PANE }, async ($, e) => {
    const els = $.ui.resolve(e)
    return einstellungenInhalt(els, await read($, sprache), await read($, einstellungen), await read($, haikuRunden), einstellungenAktion($))
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    // Never name a variable `h`: JSX compiles to the global `h`, a local one shadows it.
    const spr = await read($, sprache)
    const t = TEXTE[spr]
    const stand = await read($, hinweis)
    const laeuftCompact = await read($, komprimiert)
    const modusJetzt = await read($, modus)
    const quelleJetzt = await read($, modusQuelle)
    const mitRelease = await read($, hatRelease)
    const laeuftRelease = await read($, releaseLaeuft)
    const schnell = modusJetzt === 'schnell'
    const mitSperren = await read($, hatSperren)
    const schwerOhne = await read($, schwerlastAus)
    const hilfeOffen = await read($, hilfe)
    const einstellungenImBand = await read($, einstellungenBand)
    const wahl = await read($, modellwahl)
    const zurueckZu = await read($, vorher)
    const autoJetzt = await read($, auto)
    // false, or the kind of pause (a `true` an older version left in the session reads as "netz")
    const pauseWertJetzt = (await read($, pause)) as boolean | PauseArt
    const pauseJetzt = pauseWertJetzt !== false
    const kontoPauseJetzt = pauseWertJetzt === 'konto'
    // ⇄ left out where the setting switches it off; a running account-switch pause still shows it, so it can be lifted
    const mitKonto = (await read($, kontoKnopf)) || kontoPauseJetzt
    const rechnerPauseJetzt = pauseWertJetzt === 'rechner'
    // handovers lying in the repo: the button then takes one over (only while no pause holds)
    const uebergabenJetzt = await read($, uebergaben).catch(() => [] as string[])
    const uebernehmbar = !pauseJetzt && uebergabenJetzt.length > 0 && (await uebernahmeFrei($))
    const hintergrundJetzt = await read($, reviewHintergrund)
    // controller or worker: the chip names the role and the team (the repo's folder unless the person named one)
    const teamJetzt = await read($, team)
    const teamStandJetzt = teamJetzt?.rolle === 'controller' ? await read($, teamStand) : null
    const teamChip = teamJetzt
      ? `${teamStandJetzt?.konflikt ? '⚠ ' : ''}${teamJetzt.rolle === 'controller' ? t.controllerWort : `${t.arbeiterWort}${teamJetzt.name ? ` „${teamJetzt.name}“` : ''}`} · ${teamAnzeige(teamId(await wurzelLesen($), teamJetzt.teamName))}${teamStandJetzt ? ` (${teamStandJetzt.mitglieder})` : ''}${teamStandJetzt?.gehalten && autoJetzt ? ` · ${t.gehaltenChip(teamStandJetzt.gehalten)}` : ''}${teamStandJetzt?.wartend ? ` · ${t.wartendChip(teamStandJetzt.wartend)}` : ''}`
      : null
    const els = $.ui.resolve(e)
    const { Box, Text, Button } = els
    const Svg = 'Svg' in els ? (els.Svg as ElementConstructor<SvgProps>) : undefined
    const arbeitet = e.props.isWorking

    const reviewDran = stand?.phase === 'review'
    const reviewLaeuft = stand?.phase === 'review-laeuft'
    const reviewErledigt = stand?.reviewErledigt === true
    const compactDran = stand?.phase === 'compact'
    const reviewBefehl = stand?.reviewBefehl ?? null
    const compactBefehl = stand?.compactBefehl ?? null

    // Spinner plus the running action's name as a plain button: pressed, it clears the indicator
    // by hand, the way out when the end never got reported (a reload, a process that died).
    const laedt = (key: 'review' | 'compact' | 'live', text: string, onPress: () => void) => (
      <Box key={`${key}-laeuft`} flexDirection="row" alignItems="center" columnGap={1}>
        {Svg ? <Svg source={SPINNER} alt="" width={12} height={12} /> : <Text dimColor>◌</Text>}
        <Button key={key} label={text} plain dimColor onPress={onPress} />
      </Box>
    )

    // Nothing stored (a reload or rename lost it, or the answer came before the mod loaded):
    // the press reads the last answer itself, so the buttons never depend on what was stored.
    const reviewDruecken = async () => {
      if (arbeitet) return $.ui.toast(t.arbeitet)
      if (schrittLaeuft()) return $.ui.toast(t.schrittLaeuftNoch)
      const r = sperre()
      if (r) return $.ui.toast(t.unterwegs[r])
      const s = sperren('review')
      const jetzt = stand && reviewBefehl ? stand : nachAntwort(null, await letzteAntwort($).catch(() => ''), false, spr)
      if (!jetzt?.reviewBefehl || jetzt.phase !== 'review') {
        freigeben(s)
        return $.ui.toast(t.keinReview)
      }
      void reviewSenden($, jetzt, jetzt.reviewBefehl, s, spr) // not awaited, as with compacting below
    }
    // A double click's second press lands here once the row redrew (the spinner keeps the
    // button's key): right after the start it is that press, not a tick-off.
    const reviewAbhaken = () => {
      if (doppelklick('review')) return
      void update($, hinweis, (alt): Hinweis | null => (alt ? { ...alt, phase: 'compact', reviewErledigt: true } : alt)).catch(() => undefined)
      $.ui.toast(t.reviewErledigt)
    }
    // Always compacts at once (the person's choice, 2026-11-03): with the instructions of the
    // stored hint, else of the last answer's /compact line, else with none. A review that is
    // merely due does not stand in the way (the person may skip it); a running one does, as the
    // reviewer's commits and findings would be compacted away under it.
    const compactDruecken = async () => {
      if (reviewLaeuft) return $.ui.toast(t.reviewLaeuftNoch)
      if (arbeitet) return $.ui.toast(t.arbeitet)
      if (schrittLaeuft()) return $.ui.toast(t.schrittLaeuftNoch)
      const r = sperre()
      if (r) return $.ui.toast(t.unterwegs[r])
      const s = sperren('compact')
      // what came in after this press holds the order to go on back (N1)
      const halt = knopfHalt($, spr)
      // read once: the answer, and everything the turn said (a question may stand before the closing text)
      const msgs = await $.session.messages().catch(() => null)
      const antwort = Array.isArray(msgs) ? antwortDerRunde(msgs) : ''
      const rundeText = Array.isArray(msgs) ? textDerRunde(msgs) : ''
      const befehl = compactBefehl ?? compactAus(antwort)
      // Not awaited: a press has 10 s, a compaction takes longer (2026-11-03 "ui.press hook
      // skipped: ran past its 10s budget"). The engine lets work a press leaves running finish.
      // after a review in the background the last answer is its one-line turn: the compact hint that is due
      // stood beside the recommendation, and the next stage goes on after it (review 2026-12-09, L5)
      const nachParallel = compactDran && stand?.parallel === true && wahl === null && !offeneFrage(antwort) && !offeneFrage(rundeText)
      // a hint beside a question compacts and stops there: the chat waits for the answer
      if (compactAus(antwort) !== null && (offeneFrage(antwort) || offeneFrage(rundeText))) $.ui.toast(t.knopfWartet)
      void komprimieren($, befehl, s, spr, gehtWeiter(antwort, wahl !== null, rundeText) || nachParallel, halt)
    }

    // As with the review: nothing stored, the press reads the last answer itself.
    const modellDruecken = async () => {
      if (arbeitet) return $.ui.toast(t.arbeitet)
      if (schrittLaeuft()) return $.ui.toast(t.schrittLaeuftNoch)
      const r = sperre()
      if (r) return $.ui.toast(t.unterwegs[r])
      const s = sperren('modell')
      const jetzt = wahl ?? modellAus(await letzteAntwort($).catch(() => ''))
      if (!jetzt) {
        freigeben(s)
        return $.ui.toast(t.keinWechsel)
      }
      void modellWechseln($, jetzt, s, undefined, spr, knopfHalt($, spr)) // not awaited: a compaction runs past the press's 10 s
    }
    const wahlName = wahl ? `${modellName(wahl.modell)} ${wahl.effort}` : null
    const vorherName = zurueckZu ? `${modellKurz(zurueckZu.modell)}${zurueckZu.effort ? ` ${zurueckZu.effort}` : ''}` : null
    const zurueckDruecken = () => {
      if (arbeitet) return $.ui.toast(t.arbeitet)
      if (schrittLaeuft()) return $.ui.toast(t.schrittLaeuftNoch)
      const r = sperre()
      if (r) return $.ui.toast(t.unterwegs[r])
      if (!zurueckZu) return $.ui.toast(t.nichtsZurueck)
      void modellZuruecksetzen($, zurueckZu, sperren('zurueck'), spr)
    }

    const liveDruecken = () => {
      if (arbeitet) return $.ui.toast(t.arbeitet)
      if (schrittLaeuft()) return $.ui.toast(t.schrittLaeuftNoch)
      const r = sperre()
      if (r) return $.ui.toast(t.unterwegs[r])
      // a release cannot be taken back: the first press only says so (C4)
      const z = zweiterDruck(bestaetigung, 'live', Date.now())
      bestaetigung = z.stand
      if (!z.los) return $.ui.toast(t.bestaetigen.live)
      void befehlSenden($, releaseBefehl(spr), sperren('release'), true, spr)
    }
    const releaseAbhaken = () => {
      if (doppelklick('release')) return
      void update($, releaseLaeuft, () => false).catch(() => undefined)
    }
    const blitzDruecken = () => {
      // Without a repo file (2026-12-06) like the heavy-load button: nothing goes through the session, the
      // press writes this machine's switch, which every chat here reads with the pause's poll.
      if (quelleJetzt === 'rechner') {
        const neu = schnell ? 'sorgfaeltig' : 'schnell'
        // like every press of another kind it takes back an armed second press (Live)
        bestaetigung = null
        void modusNacheinander(async () => {
          // a repo file that appeared since the row was drawn wins: nothing is switched, the row shows it
          await modusErmitteln($)
          if ((await read($, modusQuelle)) !== 'rechner') return
          await $.store.set(MODUS_KEY, { wert: neu, seit: Date.now() })
          await update($, modus, () => neu)
          $.ui.toast(neu === 'schnell' ? t.modusRechnerAn : t.modusRechnerAus)
        }).catch(err => $.ui.toast(t.modusNichtGeschrieben(err instanceof Error ? err.message : String(err))))
        return
      }
      if (arbeitet) return $.ui.toast(t.arbeitet)
      if (schrittLaeuft()) return $.ui.toast(t.schrittLaeuftNoch)
      const r = sperre()
      if (r) return $.ui.toast(t.unterwegs[r])
      // towards fast mode (everything goes to production unasked) a second press is due; back to careful needs one (C4)
      if (modusJetzt !== 'schnell') {
        const z = zweiterDruck(bestaetigung, 'blitz', Date.now())
        bestaetigung = z.stand
        if (!z.los) return $.ui.toast(t.bestaetigen.blitz)
      }
      void befehlSenden($, modusBefehl(modusJetzt, spr), sperren('modus'), false, spr)
    }

    // Unlike the other buttons nothing goes through the session: the press rewrites this machine's
    // untracked `.claude/sperren.local` itself; the lock hook reads it afresh with every command.
    const schwerDruecken = async () => {
      try {
        const alt = await $.fs.read('.claude/sperren.local').then(String, () => '')
        const neu = schwerlastUmschalten(alt)
        await $.fs.write('.claude/sperren.local', neu)
        const aus = schwerlastAusAus(neu)
        await update($, schwerlastAus, () => aus).catch(() => undefined)
        $.ui.toast(aus ? t.schwerToastAus : t.schwerToastAn)
      } catch (err) {
        $.ui.toast(t.schwerNichtGeschrieben(err instanceof Error ? err.message : String(err)))
      }
    }

    // Like the heavy-load button nothing goes through the session: the press switches this chat's auto
    // mode, kept with the conversation. A hint already on the row is not carried out by the press; its
    // own button is right beside.
    const autoDruecken = async () => {
      try {
        const neu = !autoJetzt
        autoNachClear = null
        await autoSetzen($, neu)
        $.ui.toast(neu ? t.autoAn : t.autoAus)
        // a controller's orders that waited for "Send orders" go out now (16.12.: the button is for auto mode off)
        if (neu && teamJetzt?.rolle === 'controller') void gehalteneNachAutoAn($, spr).catch(() => undefined)
      } catch (err) {
        $.ui.toast(t.autoNichtGeschrieben(err instanceof Error ? err.message : String(err)))
      }
    }

    // Works while Claude works, that is its point. The press writes the store for every chat on this
    // machine (each reads it every 2 s) and acts on this chat at once.
    const pauseDruecken = async () => {
      try {
        const neu = !pauseJetzt
        await $.store.set(PAUSE_KEY, neu ? { an: true, seit: Date.now(), art: 'netz' } : { an: false, seit: Date.now(), art: kontoPauseJetzt ? 'konto' : rechnerPauseJetzt ? 'rechner' : 'netz' })
        $.ui.toast(neu ? t.pauseAnToast : rechnerPauseJetzt ? t.rechnerAusToast : t.pauseAusToast)
      } catch (err) {
        return $.ui.toast(t.pauseNichtGeschrieben(err instanceof Error ? err.message : String(err)))
      }
      void pauseLesen($).catch(() => undefined)
    }
    // The account-switch pause (2026-12-09): the same switch with the kind "konto" and the account it began
    // on; it ends by itself once claude-switch has changed the account (kontoPruefen). During it a press lifts
    // it as ▶ does; during a pause for the internet a press turns that one into an account-switch pause,
    // without a second order to the chats it has stopped already.
    const kontoDruecken = async () => {
      // during a machine-switch pause ⇄ would turn it into one that carries on afterwards (review 2026-12-15, H1)
      if (rechnerPauseJetzt) return $.ui.toast(t.kontoWaehrendRechner)
      try {
        if (kontoPauseJetzt) {
          await $.store.set(PAUSE_KEY, { an: false, seit: Date.now(), art: 'konto' })
          $.ui.toast(t.pauseAusToast)
        } else {
          const datei = await kontoDateiPfad($)
          const konto = await kontoLesen($, datei)
          await $.store.set(PAUSE_KEY, { an: true, seit: Date.now(), art: 'konto', ...(konto && datei ? { konto, datei } : {}) })
          // a pause for the internet turned into this one sends no second order: no note gets written (L7)
          $.ui.toast(!konto ? t.kontoNichtLesbar : pauseJetzt ? t.kontoUmgestellt : t.kontoAnToast)
        }
      } catch (err) {
        return $.ui.toast(t.pauseNichtGeschrieben(err instanceof Error ? err.message : String(err)))
      }
      void pauseLesen($).catch(() => undefined)
    }
    // The machine-switch pause (2026-12-15): the same switch with the kind "rechner" and its start as the mark of
    // each chat's order. A press lifts it as ▶ does, and lifting never sends an order to carry on (the work lies on the
    // other machine now); a press during a pause for the internet or an account switch turns that one into it.
    const rechnerDruecken = async () => {
      const gedrueckt = Date.now()
      let liste: string[] = []
      if (!pauseJetzt) {
        // the list as it is now, not the poll's of up to 30 s ago
        liste = await uebergabenLesen($, true).catch(() => [] as string[])
        // the takeover of a handover stays one press
        if (liste.length > 0 && (await uebernahmeFrei($))) {
          if (arbeitet) return $.ui.toast(t.arbeitet)
          if (schrittLaeuft()) return $.ui.toast(t.schrittLaeuftNoch)
          return uebergabeUebernehmen($).catch(err => $.ui.toast(t.nichtGesendet(err instanceof Error ? err.message : String(err))))
        }
      }
      // starting the pause for every chat needs a second press, with handovers lying there or not; lifting it needs none (C4)
      if (!rechnerPauseJetzt) {
        const z = zweiterDruck(bestaetigung, 'rechner', gedrueckt, Date.now())
        bestaetigung = z.stand
        if (!z.los) return $.ui.toast(liste.length > 0 ? t.rechnerBestaetigen(liste.length) : t.bestaetigen.rechner)
      }
      try {
        if (rechnerPauseJetzt) {
          await $.store.set(PAUSE_KEY, { an: false, seit: Date.now(), art: 'rechner' })
          $.ui.toast(t.rechnerAusToast)
        } else {
          await $.store.set(PAUSE_KEY, { an: true, seit: Date.now(), art: 'rechner' })
          $.ui.toast(t.rechnerAnToast)
        }
      } catch (err) {
        return $.ui.toast(t.pauseNichtGeschrieben(err instanceof Error ? err.message : String(err)))
      }
      void pauseLesen($).catch(() => undefined)
    }
    const hintergrundAbhaken = () => {
      // the second press of the double click that started it (review 2026-12-09, L1)
      if (doppelklick('review')) return
      void update($, reviewHintergrund, () => null).catch(() => undefined)
      $.ui.toast(t.reviewErledigt)
    }

    // Hover help: each button sits in a Box of its hover group; the matching text, drawn hidden
    // right of the row, shows while the pointer rests on the button (no hook runs, BoxHoverProps).
    // The order of the row, left to right, and of this list: what a repo has once comes first, what comes and goes with a
    // session (the reset, the team chip, the held orders) stands to the right behind ⚙ (C10)
    const auftraegeKnopf = !!(teamStandJetzt?.gehalten && !autoJetzt)
    const tipps: Array<[string, string]> = [
      ['modell', wahl && wahlName ? t.tipp.modellMit(wahlName, wahl.compactOffen, wahl.plan, wahl.planung) : t.tipp.modellOhne],
      ['review', reviewDran ? t.tipp.review : reviewLaeuft ? t.tipp.reviewLaeuft : hintergrundJetzt ? t.tipp.reviewHintergrund : t.tipp.review],
      ['compact', laeuftCompact ? t.tipp.compactLaeuft : t.tipp.compact],
      ['auto', autoJetzt ? t.tippAutoAn : t.tippAutoAus],
      ['pause', pauseJetzt ? (rechnerPauseJetzt ? t.tippRechnerAn : t.tippPauseAn) : t.tippPauseAus],
      ['konto', kontoPauseJetzt ? t.tippKontoAn : t.tippKonto],
      ['rechner', rechnerPauseJetzt ? t.tippRechnerAn : uebernehmbar ? t.tippRechnerUebergabe(uebergabenJetzt.length) : t.tippRechner],
      ['live', laeuftRelease ? t.tipp.liveLaeuft : t.tipp.live],
      ['blitz', quelleJetzt === 'rechner' ? (schnell ? t.tipp.blitzRechnerAn : t.tipp.blitzRechnerAus) : schnell ? t.tipp.blitzAn : t.tipp.blitzAus],
      ['schwer', schwerOhne ? t.tipp.schwerAn : t.tipp.schwerAus],
      ['einstellungen', t.tipp.einstellungen],
      ['zurueck', t.tipp.zurueck(vorherName)],
      ['team', teamStandJetzt?.konflikt ? t.zweiController : t.tippTeam],
      ['auftraege', t.tipp.auftraege],
    ]
    // The same texts as a list beneath the row, for the buttons drawn now; "?" opens and closes it.
    const namen: Record<string, string> = {
      modell: t.modell,
      review: t.review,
      compact: t.compact,
      auto: t.auto,
      pause: PAUSE,
      konto: KONTO,
      rechner: t.rechnerName,
      live: t.live,
      blitz: BLITZ,
      schwer: SCHWER,
      einstellungen: t.einstellungen.knopf,
      zurueck: t.zurueck,
      team: 'Team',
      auftraege: t.auftraegeName,
    }
    const sichtbar = tipps.filter(
      ([id]) =>
        (id !== 'live' || mitRelease) &&
        (id !== 'blitz' || modusJetzt !== null) &&
        (id !== 'schwer' || mitSperren) &&
        (id !== 'konto' || mitKonto) &&
        (id !== 'zurueck' || zurueckZu !== null) &&
        (id !== 'team' || teamJetzt !== null) &&
        (id !== 'auftraege' || auftraegeKnopf),
    )
    const auftraegeSendenDruecken = () => void gehalteneSenden($, spr).catch(() => undefined)
    const hilfeUmschalten = () => {
      void update($, hilfe, offen => !offen).catch(() => undefined)
    }
    const einstellungenDruecken = () => void einstellungenOeffnen($).catch(() => undefined)

    const mitTipp = (id: string, inhalt: RenderChildren) => (
      <Box key={`tipp-${id}`} hover={{ scope: `may-kit-panel-${id}` }}>
        {inhalt}
      </Box>
    )

    const compactAbhaken = () => {
      if (doppelklick('compact')) return
      void update($, komprimiert, () => false).catch(() => undefined)
    }

    return (
      <Box flexDirection="column">
      <Box flexDirection="row" alignItems="center" columnGap={1}>
        {mitTipp(
          'modell',
          <Button
            key="modell"
            label={wahlName ? `→ ${wahlName}` : t.modell}
            variant={wahl ? 'primary' : 'secondary'}
            dimColor={!wahl}
            onPress={modellDruecken}
          />,
        )}
        {mitTipp(
          'review',
          // a review that is due comes first, then one running in the foreground, then the one in the
          // background (review 2026-12-09, M3: the spinner hid a new recommendation)
          !reviewDran && reviewLaeuft ? (
            laedt('review', t.reviewLaeuft, reviewAbhaken)
          ) : !reviewDran && hintergrundJetzt ? (
            laedt('review', t.reviewHintergrund, hintergrundAbhaken)
          ) : (
            <Button
              key="review"
              label={reviewErledigt ? `✓ ${t.review}` : t.review}
              variant={reviewDran ? 'primary' : 'secondary'}
              dimColor={!reviewDran}
              onPress={reviewDruecken}
            />
          ),
        )}
        {mitTipp(
          'compact',
          laeuftCompact ? (
            laedt('compact', t.compactLaeuft, compactAbhaken)
          ) : (
            <Button
              key="compact"
              label={t.compact}
              variant={compactDran ? 'primary' : 'secondary'}
              dimColor={!compactDran || reviewLaeuft}
              onPress={compactDruecken}
            />
          ),
        )}
        {mitTipp('auto', <Button key="auto" label={`${t.auto} ${autoJetzt ? '●' : '○'}`} variant={autoJetzt ? 'primary' : 'secondary'} dimColor={!autoJetzt} onPress={autoDruecken} />)}
        {mitTipp(
          'pause',
          <Button
            key="pause"
            label={pauseJetzt ? t.pauseWeiterLabel : PAUSE}
            variant={pauseJetzt ? 'primary' : 'secondary'}
            dimColor={!pauseJetzt}
            onPress={pauseDruecken}
          />,
        )}
        {mitKonto
          ? mitTipp(
              'konto',
              <Button key="konto" label={kontoPauseJetzt ? `${KONTO} ●` : KONTO} variant={kontoPauseJetzt ? 'primary' : 'secondary'} dimColor={!kontoPauseJetzt} onPress={kontoDruecken} />,
            )
          : null}
        {mitTipp(
          'rechner',
          <Button
            key="rechner"
            label={uebernehmbar ? `${RECHNER} ${uebergabenJetzt.length}` : rechnerPauseJetzt ? `${RECHNER} ●` : RECHNER}
            variant={rechnerPauseJetzt || uebernehmbar ? 'primary' : 'secondary'}
            dimColor={!rechnerPauseJetzt && !uebernehmbar}
            onPress={rechnerDruecken}
          />,
        )}
        {mitRelease
          ? mitTipp(
              'live',
              laeuftRelease ? (
                laedt('live', t.liveLaeuft, releaseAbhaken)
              ) : (
                <Button key="live" label={t.live} variant="secondary" dimColor onPress={liveDruecken} />
              ),
            )
          : null}
        {modusJetzt !== null
          ? mitTipp(
              'blitz',
              // The state stands in the label (● fast mode, every finished change goes to production unasked; ○ careful), as
              // beside Auto: an emoji keeps its own colour, the button's own highlight says the same (C11).
              <Button key="blitz" label={`${BLITZ} ${schnell ? '●' : '○'}`} variant={schnell ? 'primary' : 'secondary'} dimColor={!schnell} onPress={blitzDruecken} />,
            )
          : null}
        {mitSperren
          ? mitTipp(
              'schwer',
              // ● the heavy-load lock is on, ○ the person switched it off on this machine (C11)
              <Button key="schwer" label={`${SCHWER} ${schwerOhne ? '○' : '●'}`} variant={schwerOhne ? 'primary' : 'secondary'} dimColor={!schwerOhne} onPress={schwerDruecken} />,
            )
          : null}
        <Button key="hilfe" label={hilfeOffen ? t.hilfeZu : '?'} variant="secondary" dimColor onPress={hilfeUmschalten} />
        {mitTipp('einstellungen', <Button key="einstellungen" label={t.einstellungen.knopf} variant="secondary" dimColor onPress={einstellungenDruecken} />)}
        {zurueckZu ? mitTipp('zurueck', <Button key="zurueck" label={`↺ ${vorherName}`} variant="secondary" onPress={zurueckDruecken} />) : null}
        {teamChip ? mitTipp('team', <Button key="team" label={teamChip} variant="secondary" dimColor={!teamStandJetzt?.konflikt} onPress={hilfeUmschalten} />) : null}
        {auftraegeKnopf ? mitTipp('auftraege', <Button key="auftraege" label={t.auftraegeSenden(teamStandJetzt!.gehalten!)} variant="primary" onPress={auftraegeSendenDruecken} />) : null}
        {tipps.map(([id, text]) => (
          <Box key={`tipptext-${id}`} display="none" hover={{ display: 'flex', scope: `may-kit-panel-${id}` }}>
            <Text dimColor>{text}</Text>
          </Box>
        ))}
      </Box>
      {hilfeOffen
        ? sichtbar.map(([id, text]) => (
            <Box key={`hilfe-${id}`}>
              <Text dimColor wrap="wrap">
                {namen[id]}: {text}
              </Text>
            </Box>
          ))
        : null}
      {einstellungenImBand ? <Box key="einstellungen-band">{einstellungenInhalt(els, spr, await read($, einstellungen), await read($, haikuRunden), einstellungenAktion($))}</Box> : null}
      {hilfeOffen ? (
        <Box key="hilfe-update">
          <Text dimColor wrap="wrap">
            {t.hilfeUpdate}
          </Text>
        </Box>
      ) : null}
      </Box>
    )
  })
}
