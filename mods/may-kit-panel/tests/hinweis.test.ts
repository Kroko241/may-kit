import { expect, test } from 'claude-code/testing'

import {
  aktualisieren,
  antwortDerRunde,
  textDerRunde,
  AUTO_MAX,
  autoAusfuehren,
  autoNeu,
  autoSchritte,
  eskaliert,
  offeneFrage,
  vonPerson,
  rolleVonPerson,
  eingriff,
  compactAnweisung,
  compactAus,
  gehtWeiter,
  installerPruefen,
  kitFinden,
  kontextZeile,
  meldung,
  komprimieren,
  modellAus,
  nachBefehl,
  updateEntscheidung,
  updateFaellig,
  UPDATE_ABSTAND_MS,
  modellWechseln,
  modellStufe,
  modusAus,
  rechnerModus,
  kontoKnopfAn,
  modusBefehl,
  nachAntwort,
  releaseBefehl,
  reviewAus,
  schwerlastAusAus,
  schwerlastUmschalten,
  spracheAus,
  startetRelease,
  startetReview,
  umsetzBefehl,
  wahlNachAntwort,
  weiterBefehl,
  hinweisArt,
  protokollNeu,
  PROTOKOLL_MAX,
  PROTOKOLL_ALTER_MS,
  speicherAendern,
  reviewInfo,
  startetParallelReview,
  andereAgenten,
  hintergrundVorbei,
  reviewerFestlegen,
  nachParallelStart,
  pauseWert,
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
  sperreDauer,
  register,
} from '../hooks/register'
import { auftragUeberholt, verdichtungGelungen, eskalationsZiel, vorherBeimWechsel, vorherNachWechsel, OPUS_XHIGH, DE, EN, gliedern, meldetReview, traegtHinweis, einstellungenAus, einstellungsSatz, haikuProtokollAus, haikuProtokollNeu, HAIKU_PROTOKOLL_MAX, modellName, TEXTE } from '../hooks/kern.ts'
import { beschaeftigtGilt, updateAufschub, installerFaellig, installerEntscheidung } from '../hooks/kern.ts'

const REVIEW = [
  'Done: E12.c on dev.',
  '```',
  'REVIEW RECOMMENDATION',
  '- Opus review recommended: Yes',
  '- Model / Effort: Opus / xhigh',
  '- Reasoning: Art. 18',
  '- Commits: 3f2a1b9 7c0d4e2',
  '```',
].join('\n')

// The markers before 2026-11-03 (German): answers from old transcripts and projects still use them.
const REVIEW_DE = [
  'Fertig: E12.c auf Dev.',
  '```',
  'REVIEW-EMPFEHLUNG',
  '- Opus-Review empfohlen: Ja',
  '- Modell / Effort: Opus / xhigh',
  '- Begründung: Art. 18',
  '- Commits: 3f2a1b9 7c0d4e2',
  '```',
].join('\n')

const COMPACT = [
  '**Compact now:** E12.c done, state in the plan.',
  '',
  '```',
  '/compact Continue e-mail: E12.d; basis docs/plans/x.md §G',
  '```',
].join('\n')

const COMPACT_DE = [
  '**Jetzt komprimieren:** E12.c fertig, Stand im Plan.',
  '',
  '```',
  '/compact Weiter E-Mail: E12.d; Grundlage docs/plans/x.md §G',
  '```',
].join('\n')

const ORDER_EN = 'Start review: commits 3f2a1b9 7c0d4e2, subagent Opus/xhigh. Findings per CLAUDE.md §5: fix Low/Medium in your files, test, commit; write Critical/High into the plan and escalate, on Opus decide yourself.'
const ORDER_DE = 'Review starten: Commits 3f2a1b9 7c0d4e2, Subagent Opus/xhigh. Befunde nach CLAUDE.md §5: Low/Medium in deinen Dateien beheben, testen, committen; Critical/High in den Plan schreiben und eskalieren, auf Opus selbst entscheiden.'

test('the panel speaks German only when the language setting says so', async () => {
  for (const wert of ['german', 'German', 'deutsch', 'de', 'de-DE']) expect(spracheAus(wert)).toBe('de')
  for (const wert of ['english', 'czech', 'french', '', undefined, null, 7]) expect(spracheAus(wert)).toBe('en')
})

test('the review order names exactly the commits, model and effort of the block, in the panel language', async () => {
  expect(reviewAus(REVIEW)).toBe(ORDER_EN)
  expect(reviewAus(REVIEW, 'de')).toBe(ORDER_DE)
  // the former German block is still read; the order goes out in the panel language
  expect(reviewAus(REVIEW_DE)).toBe(ORDER_EN)
  expect(reviewAus(REVIEW_DE, 'de')).toBe(ORDER_DE)
})

// 2026-11-08: the Stop hook model-line.mjs blocked the turn after the recommendation, the model
// added a lone model line, and the Review button read only that line ("no review").
test('a model line the Stop hook asked for does not hide the review of the same turn', async () => {
  const MODELLZEILE = '**Model:** Opus xhigh fits, because the design decisions were made during the implementation.'
  const ru = (role: 'user' | 'assistant', text: string, toolResults?: unknown[]) => ({ role, text, toolResults })
  const runde = [
    ru('user', 'Build the new area kind.'),
    ru('assistant', 'Reading the code first.'),
    ru('user', '', [{ tool_use_id: 't1', text: 'ok' }]),
    ru('assistant', REVIEW),
    ru('user', 'Stop hook feedback:\nmay-kit, CLAUDE.md §3: this turn changed files, but no answer of it carries the model line.'),
    ru('assistant', MODELLZEILE),
  ]
  expect(antwortDerRunde(runde)).toBe(REVIEW)
  expect(reviewAus(antwortDerRunde(runde))).toBe(ORDER_EN)
  // the hook's text alone marks it, should the engine word the feedback differently
  runde[4] = ru('user', 'may-kit, CLAUDE.md §3: this turn changed files, but no answer of it carries the model line.')
  expect(antwortDerRunde(runde)).toBe(REVIEW)
  // a review result table after a forced model line still counts as the review's report
  const bericht = '| Finding | Result |\n|---|---|\n| H1 | fixed |'
  expect(antwortDerRunde([ru('user', 'Start review'), ru('assistant', bericht), ru('assistant', MODELLZEILE)])).toBe(bericht)
})

test('a review of an earlier turn is not read again once the person asked something new', async () => {
  const runde = [ru2('user', 'Build it.'), ru2('assistant', REVIEW), ru2('user', 'And now the colours?'), ru2('assistant', 'The colours are done.')]
  expect(antwortDerRunde(runde)).toBe('The colours are done.')
  // a turn without any text falls back to the answer before it, as before
  expect(antwortDerRunde([ru2('user', 'Build it.'), ru2('assistant', 'Done.'), ru2('user', 'Go on.'), ru2('assistant', '')])).toBe('Done.')
  expect(antwortDerRunde([])).toBe('')
})
const ru2 = (role: 'user' | 'assistant', text: string) => ({ role, text })

test('a review without commits gives no order (it would review other sessions)', async () => {
  expect(reviewAus(REVIEW.replace(' 3f2a1b9 7c0d4e2', ''))).toBe(null)
  expect(reviewAus(REVIEW_DE.replace(' 3f2a1b9 7c0d4e2', ''))).toBe(null)
  expect(reviewAus('No review needed.')).toBe(null)
})

test('the order and /code-review both count as starting the review, in either language', async () => {
  expect(startetReview('Start review: commits 3f2a1b9, subagent Opus/high.')).toBe(true)
  expect(startetReview('Review starten: Commits 3f2a1b9, Subagent Opus/high.')).toBe(true)
  expect(startetReview('', 'code-review')).toBe(true)
  expect(startetReview('How was the review?')).toBe(false)
  expect(startetReview('Wie war das Review?')).toBe(false)
})

test('the compact command is the /compact line, inline mentions do not count', async () => {
  expect(compactAus(COMPACT)).toBe('/compact Continue e-mail: E12.d; basis docs/plans/x.md §G')
  expect(compactAus(COMPACT_DE)).toBe('/compact Weiter E-Mail: E12.d; Grundlage docs/plans/x.md §G')
  expect(compactAus('Use `/compact` later, when everything is done.')).toBe(null)
})

test('review first, even when the same answer offers /compact', async () => {
  const h = nachAntwort(null, `${REVIEW}\n\n${COMPACT}`)
  expect(h?.phase).toBe('review')
  expect(h?.compactBefehl).toBe('/compact Continue e-mail: E12.d; basis docs/plans/x.md §G')
})

test('after the review ran, a compact hint makes compact due with review ticked', async () => {
  const laeuft = { phase: 'review-laeuft' as const, reviewBefehl: '/code-review xhigh 3f2a1b9', compactBefehl: null, reviewErledigt: false }
  for (const hinweis of [COMPACT, COMPACT_DE]) {
    const h = nachAntwort(laeuft, hinweis)
    expect(h?.phase).toBe('compact')
    expect(h?.reviewErledigt).toBe(true)
  }
})

// 2026-12-17: the review's own turn ended with a new recommendation for its fixes; it kept review due and held the Compact button back.
test('a recommendation at the end of a running review is ignored, the row goes on to compact', async () => {
  const laeuft = { phase: 'review-laeuft' as const, reviewBefehl: 'Start review: commits 3f2a1b9', compactBefehl: null, reviewErledigt: false }
  for (const [review, compact] of [[REVIEW, COMPACT], [REVIEW_DE, COMPACT_DE]] as const) {
    const h = nachAntwort(laeuft, `${compact}\n\n${review}`)
    expect(h?.phase).toBe('compact')
    expect(h?.reviewErledigt).toBe(true)
    expect(h?.compactBefehl).toBe(compactAus(compact))
  }
  // without a running review the same recommendation still counts
  expect(nachAntwort(null, REVIEW)?.phase).toBe('review')
})

test('the result table of a running review ticks it off, even without a compact hint', async () => {
  const laeuft = { phase: 'review-laeuft' as const, reviewBefehl: 'Start review: commits 3f2a1b9', compactBefehl: null, reviewErledigt: false }
  for (const tabelle of ['| Finding | Result |\n|---|---|\n| 1 | fixed |', '| Befund | Ergebnis |\n|---|---|\n| 1 | behoben |']) {
    const h = nachAntwort(laeuft, tabelle)
    expect(h?.phase).toBe('compact')
    expect(h?.reviewErledigt).toBe(true)
  }
  // the same table without a running review changes nothing
  expect(nachAntwort(null, '| Finding | Result |')).toBe(null)
})

// 2026-11-03: the review ended without a result table (no such commit) and the spinner stayed.
test('a running review ends when no subagent works any more, even without a result table', async () => {
  const laeuft = { phase: 'review-laeuft' as const, reviewBefehl: 'Start review: commits 3f2a1b9', compactBefehl: null, reviewErledigt: false }
  const antwort = 'I did not start a review, because the commit does not exist.'
  // the reviewer still runs in the background: keep the spinner
  expect(nachAntwort(laeuft, 'The review is running.', true)).toEqual(laeuft)
  // nothing runs any more: the row goes neutral, no tick
  expect(nachAntwort(laeuft, antwort, false)).toBe(null)
})

test('a compact hint while the review is still open keeps review due', async () => {
  const offen = { phase: 'review' as const, reviewBefehl: '/code-review high 3f2a1b9', compactBefehl: null, reviewErledigt: false }
  expect(nachAntwort(offen, COMPACT)?.phase).toBe('review')
})

test('the compact button passes only the instructions after /compact', async () => {
  expect(compactAnweisung('/compact Continue e-mail: E12.d')).toBe('Continue e-mail: E12.d')
  expect(compactAnweisung('/compact ')).toBe(undefined)
  expect(compactAnweisung(null)).toBe(undefined)
})

test('an answer without a hint leaves the state as it was', async () => {
  expect(nachAntwort(null, 'All done.')).toBe(null)
})

// Review 2026-11-03 (H2, N1): the test engine has no SDK session, so the fallback is driven
// through a stand-in for `$` holding just what komprimieren calls.
function attrappe(fehler: string, runFehler?: string) {
  const befehle: unknown[] = []
  const toasts: string[] = []
  const $ = {
    session: { compact: () => Promise.reject(new Error(fehler)) },
    command: {
      run: (a: unknown) => (befehle.push(a), runFehler ? Promise.reject(new Error(runFehler)) : Promise.resolve({ text: '' })),
    },
    ui: { toast: (t: string) => void toasts.push(t) },
  }
  return { $: $ as unknown as Parameters<typeof komprimieren>[0], befehle, toasts }
}

test('a headless refusal runs /compact as a command, with the instructions', async () => {
  const a = attrappe('Compaction is not available in a headless (-p / SDK) session')
  await komprimieren(a.$, '/compact Continue with E12.d')
  expect(a.befehle).toEqual([{ command: 'compact', args: 'Continue with E12.d' }])
  expect(a.toasts).toEqual([])
})

test('any other error, even one naming the SDK, is reported, not retried', async () => {
  const a = attrappe('@anthropic-ai/sdk: 529 overloaded')
  await komprimieren(a.$, null)
  expect(a.befehle).toEqual([])
  expect(a.toasts).toEqual(['Not compacted: @anthropic-ai/sdk: 529 overloaded'])
  // the same report in the panel's German
  const de = attrappe('@anthropic-ai/sdk: 529 overloaded')
  await komprimieren(de.$, null, undefined, 'de')
  expect(de.toasts).toEqual(['Nicht komprimiert: @anthropic-ai/sdk: 529 overloaded'])
})

// A6 (review 2026-12-21): a /compact command that ran through did not necessarily compact
test('verdichtungGelungen (A6): an error or an interrupted turn does not count, a begun compaction must have finished', () => {
  const l = (aufgeloest: boolean, abbruch: boolean, begonnen: number, fertig: number) => verdichtungGelungen({ aufgeloest, abbruch, begonnen, fertig })
  expect(l(true, false, 0, 0)).toBe(true)
  expect(l(true, false, 1, 1)).toBe(true)
  expect(l(true, false, 1, 0)).toBe(false)
  expect(l(true, true, 0, 0)).toBe(false)
  expect(l(false, false, 0, 0)).toBe(false)
})

// A6: the engine of the test cannot refuse `$.session.compact` the way the VS Code extension's SDK session does (a hook
// that throws is skipped), so the module's own hooks are registered on a stand-in and called by hand: the /compact
// command's turn ends with Esc, or the engine reports the compaction it begun as finished
test('/compact interrupted with Esc does not count: nothing follows it (A6)', async () => {
  const hooks = new Map<string, (...a: any[]) => any>()
  const on = (name: string, ...rest: any[]) => {
    hooks.set(name, rest.at(-1))
    return Promise.resolve()
  }
  register(on as never, {} as never)
  const lauf = async (wie: 'esc' | 'fertig' | 'begonnen' | 'still') => {
    const toasts: string[] = []
    const gesendet: string[] = []
    const $: any = {
      session: { compact: () => Promise.reject(new Error('Compaction is not available in a headless (-p / SDK) session')) },
      command: {
        run: async () => {
          // the engine's reports while the /compact turn runs
          if (wie === 'esc') await hooks.get('turn.complete')!($, { reason: 'aborted', answer: '', isAborted: true }, async () => ({}))
          if (wie === 'fertig') await hooks.get('session.compact')!($, { trigger: 'manual' }, async () => ({}))
          if (wie === 'begonnen') await hooks.get('session.compact')!($, { trigger: 'manual' }, async () => ({ skip: 'interrupted by the engine' }))
          return { text: '' }
        },
      },
      prompt: { submit: (a: { text: string }) => (gesendet.push(a.text), Promise.resolve({})) },
      ui: { toast: (t: string) => void toasts.push(t) },
    }
    await komprimieren($, null, undefined, 'en', true)
    return { toasts, gesendet }
  }
  const esc = await lauf('esc')
  expect(esc.toasts).toEqual(['Not compacted: interrupted'])
  expect(esc.gesendet).toEqual([])
  // a begun compaction that did not finish
  expect((await lauf('begonnen')).gesendet).toEqual([])
  // a finished one, and one the engine reports nothing about: the order to go on follows
  expect((await lauf('fertig')).gesendet).toEqual(['Compacted. Continue with the next section.'])
  expect((await lauf('still')).gesendet).toEqual(['Compacted. Continue with the next section.'])
})

// A17: the /compact command has a time like any step; without it the wait never ends and the switch hangs for good
test('a /compact command that never comes back ends after 10 minutes (A17)', async () => {
  const toasts: string[] = []
  const gesendet: string[] = []
  let frist: { ms: number; ende: () => void } | null = null
  const $ = {
    session: { compact: () => Promise.reject(new Error('Compaction is not available in a headless (-p / SDK) session')) },
    command: { run: () => new Promise(() => {}) },
    clock: { after: (ms: number, f: () => void) => ((frist = { ms, ende: f }), { cancel: () => undefined }) },
    prompt: { submit: (a: { text: string }) => (gesendet.push(a.text), Promise.resolve({})) },
    ui: { toast: (t: string) => void toasts.push(t) },
  }
  const lauf = komprimieren($ as unknown as Parameters<typeof komprimieren>[0], null, undefined, 'en', true)
  for (let i = 0; i < 20; i++) await Promise.resolve()
  expect(frist).not.toBe(null)
  expect(frist!.ms).toBe(600000)
  frist!.ende()
  await lauf
  expect(toasts).toEqual(['Not compacted: no answer within 10 minutes'])
  expect(gesendet).toEqual([])
})

test('a refused /compact command is reported', async () => {
  const a = attrappe('not available in a headless (-p / SDK) session', 'unknown command')
  await komprimieren(a.$, null)
  expect(a.befehle).toEqual([{ command: 'compact', args: '' }])
  expect(a.toasts).toEqual(['Not compacted: unknown command'])
})

// 2026-11-10: after the button's compaction the person had to write "compacted" before work went on.
test('the compact button goes on by itself only right after a compact hint without a pending switch', async () => {
  expect(gehtWeiter(COMPACT, false)).toBe(true)
  expect(gehtWeiter(COMPACT_DE, false)).toBe(true)
  // no hint in the last answer: the person just compacts
  expect(gehtWeiter('All done.', false)).toBe(false)
  // a model switch is due: going on is the "Model + Effort" button's part
  expect(gehtWeiter(COMPACT, true)).toBe(false)
  expect(gehtWeiter(WEITER, false)).toBe(false)
  // N1: never over a question, in the answer or in the turn's closing text; an "Open" note that asks nothing does not hold it
  expect(gehtWeiter('**Open:** Soll ich damit anfangen?\n\n' + COMPACT, false)).toBe(false)
  expect(gehtWeiter(COMPACT, false, 'Shall I push?')).toBe(false)
  expect(gehtWeiter(COMPACT, false, 'Stage done.')).toBe(true)
  expect(gehtWeiter(COMPACT + '\n\n**Open:** device test pending.', false)).toBe(true)
})

// N1 (review 2026-12-21): an order the panel sent as a follow-up is stale once the person or another source wrote, or a pause holds
test('auftragUeberholt (N1): the same counts hold, a newer message of any kind or a foreign pause overtakes', async () => {
  const marke = { person: 4, andere: 2 }
  expect(auftragUeberholt(marke, { person: 4, andere: 2, pauseFremd: false })).toBe(false)
  expect(auftragUeberholt(marke, { person: 5, andere: 2, pauseFremd: false })).toBe(true)
  expect(auftragUeberholt(marke, { person: 4, andere: 3, pauseFremd: false })).toBe(true)
  expect(auftragUeberholt(marke, { person: 4, andere: 2, pauseFremd: true })).toBe(true)
})

// A13: a compaction and a switch take minutes, their lock holds as long as a step may
test('the lock of a compaction or a switch holds 10 minutes, the others 30 seconds (A13)', async () => {
  expect(sperreDauer('compact')).toBe(600000)
  expect(sperreDauer('modell')).toBe(600000)
  expect(sperreDauer('review')).toBe(30000)
  expect(sperreDauer('zurueck')).toBe(30000)
})

test('after a compaction that ran the order to go on is sent; a skipped one sends nothing', async () => {
  const a = wechselAttrappe({ mitEffort: true })
  await komprimieren(a.$, '/compact Continue with E12.d', undefined, 'en', true)
  expect(a.schritte).toEqual([{ compact: { instructions: 'Continue with E12.d' } }, { submit: 'Compacted. Continue with the next section.' }])
  const de = wechselAttrappe({ mitEffort: true })
  await komprimieren(de.$, '/compact Weiter mit E12.d', undefined, 'de', true)
  expect(de.schritte.slice(-1)).toEqual([{ submit: 'Komprimiert. Weiter mit dem nächsten Abschnitt.' }])
  expect(weiterBefehl('de')).toBe('Komprimiert. Weiter mit dem nächsten Abschnitt.')
  // without the flag (no hint, or a switch pending) the button only compacts
  const ohne = wechselAttrappe({ mitEffort: true })
  await komprimieren(ohne.$, '/compact Continue with E12.d')
  expect(ohne.schritte).toEqual([{ compact: { instructions: 'Continue with E12.d' } }])
  const skip = wechselAttrappe({ mitEffort: true, compactSkip: 'nothing to compact' })
  await komprimieren(skip.$, '/compact Continue with E12.d', undefined, 'en', true)
  expect(skip.schritte).toHaveLength(1)
  expect(skip.toasts).toEqual(['Not compacted: nothing to compact'])
})

test('the mode file: only "fast" (or the former "schnell") is fast, anything else careful', async () => {
  expect(modusAus(`fast${String.fromCharCode(10)}`)).toBe('schnell')
  expect(modusAus('schnell')).toBe('schnell')
  expect(modusAus('careful')).toBe('sorgfaeltig')
  expect(modusAus('sorgfaeltig')).toBe('sorgfaeltig')
  expect(modusAus('Fast')).toBe('sorgfaeltig')
  expect(modusAus('Schnell')).toBe('sorgfaeltig')
})

// Projects' CLAUDE.md files name the German orders: with `language: german` they stay as they were.
test('the orders the panel sends follow the panel language; the German ones are unchanged', async () => {
  expect(modusBefehl('schnell')).toBe('Mode careful')
  expect(modusBefehl('sorgfaeltig')).toBe('Mode fast')
  expect(modusBefehl('schnell', 'de')).toBe('Modus sorgfältig')
  expect(modusBefehl('sorgfaeltig', 'de')).toBe('Modus schnell')
  expect(releaseBefehl()).toBe('Release to production')
  expect(releaseBefehl('de')).toBe('Release nach production')
})

const WEITER = [
  '**Next:** first `/compact`, then `/model` → Sonnet, Effort high. The plan is binding.',
  'Plan: `docs/plans/2026-11-03-x.md` · then Opus review',
  '',
  '```',
  '/compact Implement stage 4; basis docs/plans/2026-11-03-x.md §3',
  '```',
].join('\n')

const WEITER_DE = [
  '**Weiter:** erst `/compact`, dann `/model` → Sonnet, Effort high. Plan ist bindend.',
  'Plan: `docs/plans/2026-11-03-x.md` · danach Opus-Review',
  '',
  '```',
  '/compact Etappe 4 umsetzen; Grundlage docs/plans/2026-11-03-x.md §3',
  '```',
].join('\n')

test('a Next hint gives model, effort, its compaction and the plan', async () => {
  expect(modellAus(WEITER)).toEqual({
    modell: 'sonnet',
    effort: 'high',
    compactBefehl: '/compact Implement stage 4; basis docs/plans/2026-11-03-x.md §3',
    compactOffen: true,
    plan: 'docs/plans/2026-11-03-x.md',
    planung: false,
  })
  expect(modellAus('**Next:** `/model` → Opus, Effort xhigh. Cause unclear.')).toEqual({
    modell: 'opus',
    effort: 'xhigh',
    compactBefehl: null,
    compactOffen: false,
    plan: null,
    planung: false,
  })
})

// 2026-12-05: before the planning of a new task the hint switches (up, mostly) and says so in its own line.
const PLANUNG = '**Next:** `/model` → Opus, Effort xhigh. The architecture is still open.\nPhase: planning'

test('a Next hint before a planning says so; Fable is read as a model', async () => {
  expect(modellAus(PLANUNG)).toEqual({ modell: 'opus', effort: 'xhigh', compactBefehl: null, compactOffen: false, plan: null, planung: true })
  expect(modellAus('**Next:** `/model` → Opus, Effort xhigh. Open.\n  phase:  Planning')?.planung).toBe(true)
  // the word in running prose is no marker, nor a status line, nor a line before the hint
  expect(modellAus('**Next:** `/model` → Opus, Effort xhigh. Next phase: planning the rollout.')?.planung).toBe(false)
  expect(modellAus('**Next:** `/model` → Opus, Effort xhigh. Open.\nPhase: planning done')?.planung).toBe(false)
  expect(modellAus('Phase: planning\n\n**Next:** `/model` → Sonnet, Effort high. The plan stands.')?.planung).toBe(false)
  expect(modellAus('**Next:** `/model` → Fable, Effort high. Open.')?.modell).toBe('fable')
  const wahl = modellAus(PLANUNG)!
  expect(umsetzBefehl(wahl)).toBe('Plan the task (now Opus xhigh).')
  expect(umsetzBefehl(wahl, 'de')).toBe('Planen (jetzt Opus xhigh).')
  expect(umsetzBefehl({ ...wahl, modell: 'fable', effort: 'high' })).toBe('Plan the task (now Fable high).')
  // the same switch once to plan, once to implement: two different hints
  const umsetzend = { ...wahl, planung: false }
  expect(wahlNachAntwort(umsetzend, PLANUNG)).toEqual(wahl)
  expect(wahlNachAntwort(wahl, PLANUNG)).toBe(wahl)
  // a switch stored by 0.6.0 has no planung: the same hint read again keeps it (its compaction ran)
  const alt060 = { ...modellAus(WEITER)!, compactOffen: false } as Partial<typeof wahl>
  delete alt060.planung
  expect(wahlNachAntwort(alt060 as typeof wahl, WEITER)).toBe(alt060)
})

test('the former Weiter hint is read the same way', async () => {
  expect(modellAus(WEITER_DE)).toEqual({
    modell: 'sonnet',
    effort: 'high',
    compactBefehl: '/compact Etappe 4 umsetzen; Grundlage docs/plans/2026-11-03-x.md §3',
    compactOffen: true,
    plan: 'docs/plans/2026-11-03-x.md',
    planung: false,
  })
})

test('staying on the model, or a compact-only hint, is no switch', async () => {
  expect(modellAus('**Model:** Opus xhigh fits, because the cause is unclear.')).toBe(null)
  expect(modellAus('**Modell:** Opus xhigh passt, weil die Ursache unklar ist.')).toBe(null)
  expect(modellAus(COMPACT)).toBe(null)
})

// After the switch's compaction the same hint is read again: it must not compact a second time.
test('the same hint read again keeps the stored switch, a new hint replaces it', async () => {
  const erledigt = { ...modellAus(WEITER)!, compactOffen: false }
  expect(wahlNachAntwort(erledigt, WEITER)).toBe(erledigt)
  expect(wahlNachAntwort(erledigt, 'All clear.')).toBe(erledigt)
  expect(wahlNachAntwort(erledigt, '**Next:** `/model` → Opus, Effort xhigh.')?.modell).toBe('opus')
})

function wechselAttrappe(opts: { mitEffort: boolean; compactSkip?: string }) {
  const schritte: unknown[] = []
  const toasts: string[] = []
  const $ = {
    session: {
      compact: (a: unknown) => (schritte.push({ compact: a }), Promise.resolve(opts.compactSkip ? { skip: opts.compactSkip } : {})),
    },
    command: {
      run: (a: unknown) => (schritte.push(a), Promise.resolve({ text: '' })),
      list: () => Promise.resolve(opts.mitEffort ? [{ name: 'model' }, { name: 'effort' }] : [{ name: 'model' }]),
    },
    prompt: { submit: (a: { text: string }) => (schritte.push({ submit: a.text }), Promise.resolve({})) },
    state: { update: () => Promise.resolve(), read: () => Promise.resolve(null) },
    ui: { toast: (t: string) => void toasts.push(t) },
  }
  return { $: $ as unknown as Parameters<typeof modellWechseln>[0], schritte, toasts }
}

test('the switch compacts first, then sets model and effort, then sends the order', async () => {
  const a = wechselAttrappe({ mitEffort: true })
  const wahl = modellAus(WEITER)!
  await modellWechseln(a.$, wahl)
  expect(a.schritte).toEqual([
    { compact: { instructions: 'Implement stage 4; basis docs/plans/2026-11-03-x.md §3' } },
    { command: 'model', args: 'sonnet' },
    { command: 'effort', args: 'high' },
    { submit: umsetzBefehl(wahl) },
  ])
  expect(umsetzBefehl(wahl)).toBe('Implement per plan docs/plans/2026-11-03-x.md (now Sonnet high).')
  expect(umsetzBefehl(wahl, 'de')).toBe('Umsetzen nach Plan docs/plans/2026-11-03-x.md (jetzt Sonnet high).')
  expect(umsetzBefehl({ ...wahl, plan: null })).toBe('Implement (now Sonnet high).')
})

// A5 (review 2026-12-21): a pause between /model and the order lets the caller keep the order for afterwards
test('a halt before the order, after /model and /effort, ends the switch as "before the order" (A5)', async () => {
  const a = wechselAttrappe({ mitEffort: true })
  // the halt that lets /model run (`auftrag` false) and stops the order
  expect(await modellWechseln(a.$, modellAus(WEITER)!, undefined, undefined, 'en', async auftrag => auftrag !== false)).toBe('vorAuftrag')
  expect(a.schritte).toEqual([
    { compact: { instructions: 'Implement stage 4; basis docs/plans/2026-11-03-x.md §3' } },
    { command: 'model', args: 'sonnet' },
    { command: 'effort', args: 'high' },
  ])
  // the whole switch, and one that stopped before /model
  expect(await modellWechseln(wechselAttrappe({ mitEffort: true }).$, modellAus(WEITER)!)).toBe('ok')
  expect(await modellWechseln(wechselAttrappe({ mitEffort: true, compactSkip: 'nothing to compact' }).$, modellAus(WEITER)!)).toBe('gestoppt')
  expect(await modellWechseln(wechselAttrappe({ mitEffort: true }).$, modellAus(WEITER)!, undefined, undefined, 'en', async () => true)).toBe('gestoppt')
})

test('a skipped compaction stops the switch: nothing runs on the wrong model', async () => {
  const a = wechselAttrappe({ mitEffort: true, compactSkip: 'nothing to compact' })
  await modellWechseln(a.$, modellAus(WEITER)!)
  expect(a.schritte).toHaveLength(1)
  expect(a.toasts).toEqual(['Not compacted: nothing to compact'])
})

test('without an /effort command the effort is named, the switch goes on', async () => {
  const a = wechselAttrappe({ mitEffort: false })
  await modellWechseln(a.$, { ...modellAus(WEITER)!, compactOffen: false })
  expect(a.schritte).toEqual([{ command: 'model', args: 'sonnet' }, { submit: 'Implement per plan docs/plans/2026-11-03-x.md (now Sonnet high).' }])
  expect(a.toasts).toEqual(['Effort not set: high, please use /config'])
  // in German the order and the report are what the panel always sent
  const de = wechselAttrappe({ mitEffort: false })
  await modellWechseln(de.$, { ...modellAus(WEITER)!, compactOffen: false }, undefined, undefined, 'de')
  expect(de.schritte).toEqual([{ command: 'model', args: 'sonnet' }, { submit: 'Umsetzen nach Plan docs/plans/2026-11-03-x.md (jetzt Sonnet high).' }])
  expect(de.toasts).toEqual(['Effort nicht gesetzt: high bitte per /config'])
})

test('a typed or sent release order counts as a release start, in either language', async () => {
  expect(startetRelease('Release to production')).toBe(true)
  expect(startetRelease('Release nach production')).toBe(true)
  expect(startetRelease('When does the release to production come?')).toBe(false)
  expect(startetRelease('Wann kommt der Release nach production?')).toBe(false)
})

// The heavy-load button rewrites `.claude/sperren.local` (per machine, never tracked): only the
// "schwerlast" entry and an "aus" line change, other areas and lines stay.
test('the override file: reading whether the heavy-load lock is off', () => {
  expect(schwerlastAusAus('')).toBe(false)
  expect(schwerlastAusAus('ohne: pakete\n')).toBe(false)
  expect(schwerlastAusAus('ohne: schwerlast\n')).toBe(true)
  expect(schwerlastAusAus('ohne: pakete, schwerlast')).toBe(true)
  expect(schwerlastAusAus('aus\n')).toBe(true)
  expect(schwerlastAusAus('ohne: schwerlast-extra')).toBe(false)
})

test('the override file: the button switches only schwerlast', () => {
  expect(schwerlastUmschalten('')).toBe('ohne: schwerlast\n')
  expect(schwerlastUmschalten('ohne: schwerlast\n')).toBe('')
  expect(schwerlastUmschalten('ohne: pakete\n')).toBe('ohne: pakete, schwerlast\n')
  expect(schwerlastUmschalten('ohne: pakete, schwerlast\n')).toBe('ohne: pakete\n')
  expect(schwerlastUmschalten('# Haupt-PC\nohne: schwerlast\n')).toBe('# Haupt-PC\n')
  // "aus" switched every area off: the button ends that and keeps the listed areas as they were
  expect(schwerlastUmschalten('aus\n')).toBe('')
  expect(schwerlastUmschalten('aus\nohne: pakete\n')).toBe('ohne: pakete\n')
  // pressing twice returns to the start
  expect(schwerlastUmschalten(schwerlastUmschalten('ohne: pakete\n'))).toBe('ohne: pakete\n')
  expect(schwerlastUmschalten('ohne: pakete\r\n')).toBe('ohne: pakete, schwerlast\n')
})

// 2026-11-08: the line beside each prompt names model and effort, so Claude can tell "stays" from a switch.
test('the prompt line names the running model and effort, or only the rule', () => {
  const regel = 'Model choice per CLAUDE.md §3 (choose, then compare), compact hint per §3a.'
  expect(kontextZeile({ modell: 'claude-opus-5-5', effort: 'high' })).toBe(`may-kit: running Opus high. ${regel}`)
  expect(kontextZeile({ modell: 'sonnet', effort: null })).toBe(`may-kit: running Sonnet. ${regel}`)
  expect(kontextZeile({ modell: 'haiku', effort: 'medium' })).toBe(`may-kit: running Haiku medium. ${regel}`)
  expect(kontextZeile(null)).toBe(`may-kit: ${regel}`)
  // C12: the line is short, and its pointer names the sections that hold the rules
  expect(kontextZeile({ modell: 'claude-opus-5-5', effort: 'high' })).toHaveLength(103)
})

test('/model and /effort update what the line names; other arguments change nothing', () => {
  const opusHigh = { modell: 'claude-opus-5-5', effort: 'high' }
  expect(nachBefehl(opusHigh, 'effort', 'xhigh')).toEqual({ modell: 'claude-opus-5-5', effort: 'xhigh' })
  expect(nachBefehl(opusHigh, 'effort', 'auto')).toEqual({ modell: 'claude-opus-5-5', effort: null })
  expect(nachBefehl(opusHigh, 'effort', '')).toBe(opusHigh)
  expect(nachBefehl(opusHigh, 'model', 'sonnet')).toEqual({ modell: 'sonnet', effort: 'high' })
  expect(nachBefehl(opusHigh, 'model', '')).toBe(opusHigh)
  expect(nachBefehl(null, 'model', 'Opus')).toEqual({ modell: 'opus', effort: null })
  expect(nachBefehl(null, 'effort', 'high')).toBe(null)
})

test('the daily check is due after a day, never before, and when the clock went back', () => {
  const jetzt = 1_800_000_000_000
  expect(updateFaellig(undefined, jetzt)).toBe(true)
  expect(updateFaellig({ at: 'gestern' }, jetzt)).toBe(true)
  expect(updateFaellig({ at: jetzt - 60 * 60 * 1000 }, jetzt)).toBe(false)
  expect(updateFaellig({ at: jetzt - UPDATE_ABSTAND_MS }, jetzt)).toBe(true)
  expect(updateFaellig({ at: jetzt + 2 * 60 * 60 * 1000 }, jetzt)).toBe(true)
})

test('only a clean main with nothing of its own ahead is pulled', () => {
  const lage = { branch: 'main', sauber: true, voraus: 0, zurueck: 2 }
  expect(updateEntscheidung(lage)).toBe('ziehen')
  expect(updateEntscheidung({ ...lage, zurueck: 0 })).toBe('aktuell')
  expect(updateEntscheidung({ ...lage, zurueck: 0, voraus: 3, sauber: false })).toBe('aktuell')
  expect(updateEntscheidung({ ...lage, branch: 'feature' })).toEqual({ grund: 'branch' })
  expect(updateEntscheidung({ ...lage, sauber: false })).toEqual({ grund: 'aenderungen' })
  expect(updateEntscheidung({ ...lage, voraus: 1 })).toEqual({ grund: 'voraus' })
})

test('an error toast shows git\'s fatal line or the message a PowerShell throw puts first', () => {
  expect(meldung('hint: Diverging branches can\'t be fast-forwarded\nfatal: Not possible to fast-forward, aborting.\n')).toBe(
    'fatal: Not possible to fast-forward, aborting.',
  )
  expect(meldung('Could not read settings.json\nIn C:\\kit\\install.ps1:70 Zeichen:5\n+ throw "x"\n    + FullyQualifiedErrorId : x\n')).toBe(
    'Could not read settings.json',
  )
  expect(meldung('')).toBe('')
})

type Antwort = { exitCode: number; stdout?: string; stderr?: string }
const JETZT = 1_800_000_000_000
const GIT: Record<string, Antwort> = {
  'git rev-parse --show-toplevel': { exitCode: 0, stdout: 'C:/kit\n' },
  'git ls-files': { exitCode: 0, stdout: 'install.ps1\nset-user-settings.cjs\n' },
  'git fetch': { exitCode: 0 },
  'git rev-list': { exitCode: 0, stdout: '0\t2\n' },
  'git rev-parse --abbrev-ref': { exitCode: 0, stdout: 'main\n' },
  'git status': { exitCode: 0, stdout: '' },
  'git log': { exitCode: 0, stdout: 'feat: neu\n' },
  'git merge': { exitCode: 0 },
  'git rev-parse HEAD:install.ps1': { exitCode: 0, stdout: 'aaa\r\nbbb\n' },
  'git ls-tree': { exitCode: 0, stdout: 'mods/may-kit-panel\n' },
  'powershell.exe': { exitCode: 0 },
}

/**
 * A `$` with store, clock, process and toast in memory. `fremd`: another session claims the key during
 * the pause; `wurf`: process.run rejects (a start failure or a timeout).
 */
// `versioniert`: the store answers versioned reads and conditional writes; `dazwischen`: another writer
// comes between such a read and the write
function updateAttrappe(abweichend: Record<string, Antwort> = {}, opts: { store?: Record<string, unknown>; fremd?: boolean; wurf?: boolean; root?: string; versioniert?: boolean; dazwischen?: boolean } = {}) {
  const antworten = { ...GIT, ...abweichend }
  const aufrufe: string[] = []
  const umgebung: unknown[] = []
  const toasts: string[] = []
  const speicher = new Map<string, unknown>(Object.entries(opts.store ?? {}))
  let letzterKey = ''
  const versionen = new Map<string, number>()
  const version = (k: string) => versionen.get(k) ?? 0
  const $ = {
    store: {
      get: (k: string, o?: { isVersioned?: boolean }) => {
        if (!opts.versioniert || !o?.isVersioned) return Promise.resolve(speicher.get(k))
        const stand = { value: speicher.get(k), version: version(k) }
        if (opts.dazwischen) versionen.set(k, version(k) + 1)
        return Promise.resolve(stand)
      },
      set: (k: string, v: unknown, o?: { ifVersion?: number }) => {
        if (o && o.ifVersion !== version(k)) return Promise.resolve({ isSet: false, version: version(k) })
        letzterKey = k
        speicher.set(k, v)
        versionen.set(k, version(k) + 1)
        return Promise.resolve({ isSet: true, version: version(k) })
      },
      keys: () => Promise.resolve([...speicher.keys()]),
      delete: (k: string) => (speicher.delete(k), Promise.resolve()),
    },
    session: { id: () => Promise.resolve('s1') },
    clock: { sleep: () => (opts.fremd ? speicher.set(letzterKey, { von: 'andere' }) : undefined, Promise.resolve()) },
    plugin: { name: 'may-kit-panel', root: opts.root ?? 'C:\\kit\\mods\\may-kit-panel' },
    process: {
      run: (argv: readonly string[], init?: { env?: unknown }) => {
        if (opts.wurf) return Promise.reject(new Error('timed out'))
        // "-C <dir>" dropped and the installer path shortened, so the calls read as commands
        const teile: string[] = []
        for (let i = 0; i < argv.length; i++) {
          const a = argv[i] ?? ''
          if (a === '-C') i++
          else teile.push(a.endsWith('install.ps1') && a.includes('/') ? 'install.ps1' : a)
        }
        const zeile = teile.join(' ')
        aufrufe.push(zeile)
        umgebung.push(init?.env)
        const r = Object.entries(antworten)
          .sort(([a], [b]) => b.length - a.length)
          .find(([k]) => zeile.startsWith(k))?.[1] ?? { exitCode: 0 }
        return Promise.resolve({ exitCode: r.exitCode, stdout: r.stdout ?? '', stderr: r.stderr ?? '' })
      },
    },
    ui: { toast: (t: string) => void toasts.push(t) },
  }
  return { $: $ as unknown as Parameters<typeof aktualisieren>[0], aufrufe, umgebung, toasts, speicher }
}

test('the daily update fast-forwards a clean main without a second fetch and names what came in', async () => {
  const a = updateAttrappe()
  expect(await aktualisieren(a.$, 'C:/kit', 'en', JETZT, 0)).toBe('aktualisiert')
  expect(a.aufrufe.filter(z => z.startsWith('git fetch'))).toHaveLength(1)
  expect(a.aufrufe).toContain('git merge --ff-only --quiet @{u}')
  expect(a.aufrufe.some(z => z.startsWith('git pull'))).toBe(false)
  expect(a.toasts).toEqual(['may-kit updated (2 commits): feat: neu. New chats use it.'])
  expect((a.speicher.get('updateGeprueft') as { at: number }).at).toBe(JETZT)
  // git never asks for credentials in the background
  expect(a.umgebung[0]).toEqual({ GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' })
  // an hour later nothing is due: no process starts, no toast
  const b = updateAttrappe({}, { store: { updateGeprueft: { at: JETZT - 60 * 60 * 1000, von: 'x' } } })
  expect(await aktualisieren(b.$, 'C:/kit', 'en', JETZT, 0)).toBe('nicht-faellig')
  expect(b.aufrufe).toEqual([])
  expect(b.toasts).toEqual([])
})

test('local changes, another branch, own commits or a failed merge leave the clone alone with one toast', async () => {
  const fall = async (abweichend: Record<string, Antwort>, erwartet: string, toast: string) => {
    const a = updateAttrappe(abweichend)
    expect(await aktualisieren(a.$, 'C:/kit', 'en', JETZT, 0)).toBe(erwartet)
    expect(a.toasts).toEqual([toast])
    if (erwartet !== 'pull-fehler') expect(a.aufrufe.some(z => z.startsWith('git merge'))).toBe(false)
  }
  await fall({ 'git status': { exitCode: 0, stdout: ' M CLAUDE.md\n' } }, 'aenderungen', 'may-kit update waiting: local changes in the clone')
  await fall({ 'git rev-parse --abbrev-ref': { exitCode: 0, stdout: 'feature\n' } }, 'branch', 'may-kit update waiting: the clone is on feature, not on main')
  await fall({ 'git rev-list': { exitCode: 0, stdout: '1\t2\n' } }, 'voraus', 'may-kit update waiting: commits of its own in the clone, not pushed yet')
  await fall(
    { 'git merge': { exitCode: 128, stderr: 'hint: see git help\nfatal: Not possible to fast-forward, aborting.' } },
    'pull-fehler',
    'may-kit update waiting: git pull failed (fatal: Not possible to fast-forward, aborting.)',
  )
})

test('offline, no upstream, unreadable git output, a failing process or a parallel merge: silent', async () => {
  const still = async (abweichend: Record<string, Antwort>, erwartet: string, opts: { wurf?: boolean } = {}) => {
    const a = updateAttrappe(abweichend, opts)
    expect(await aktualisieren(a.$, 'C:/kit', 'en', JETZT, 0)).toBe(erwartet)
    expect(a.toasts).toEqual([])
    expect(a.aufrufe.some(z => z.startsWith('git merge')) && erwartet !== 'andere-session').toBe(false)
    return a
  }
  const offline = await still({ 'git fetch': { exitCode: 128, stderr: 'Could not resolve host' } }, 'offline')
  // the claim stands: the next try comes the next day, not with every turn
  expect((offline.speicher.get('updateGeprueft') as { at: number }).at).toBe(JETZT)
  await still({ 'git rev-list': { exitCode: 128, stderr: 'no upstream' } }, 'kein-upstream')
  await still({ 'git rev-list': { exitCode: 0, stdout: 'kaputt\n' } }, 'kein-upstream')
  await still({ 'git status': { exitCode: 128 } }, 'kein-upstream')
  await still({}, 'offline', { wurf: true })
  await still({ 'git merge': { exitCode: 128, stderr: "fatal: Unable to create 'C:/kit/.git/index.lock': File exists." } }, 'andere-session')
  const fremd = updateAttrappe({}, { fremd: true })
  expect(await aktualisieren(fremd.$, 'C:/kit', 'en', JETZT, 5)).toBe('andere-session')
  expect(fremd.aufrufe).toEqual([])
})

test('only the clone that holds the plugin under mods/ and tracks the installer is updated', async () => {
  expect(await kitFinden(updateAttrappe().$)).toBe('C:/kit')
  // a copy of the mod inside another repo (dotfiles): not ours
  expect(await kitFinden(updateAttrappe({}, { root: 'C:\\dotfiles\\claude\\may-kit-panel' }).$)).toBe(null)
  expect(await kitFinden(updateAttrappe({ 'git rev-parse --show-toplevel': { exitCode: 0, stdout: 'C:/dotfiles\n' } }).$)).toBe(null)
  expect(await kitFinden(updateAttrappe({ 'git ls-files': { exitCode: 1 } }).$)).toBe(null)
  expect(await kitFinden(updateAttrappe({ 'git rev-parse --show-toplevel': { exitCode: 128 } }).$)).toBe(null)
  expect(await kitFinden(updateAttrappe({}, { wurf: true }).$)).toBe(null)
})

test('the installer runs whenever its state differs from the last successful run, not only after a pull', async () => {
  // first check on a machine: nothing stored, the installer runs once and its state is kept
  const erst = updateAttrappe()
  expect(await installerPruefen(erst.$, 'C:/kit', 'en', JETZT, 0)).toBe('installiert')
  expect(erst.aufrufe).toContain('powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -File install.ps1')
  const stand = erst.speicher.get('installiert') as { stand: string; ok: boolean }
  expect(stand).toEqual({ stand: 'aaa\nbbb\nmods/may-kit-panel', ok: true, at: JETZT })
  // the same state again: nothing runs
  const wieder = updateAttrappe({}, { store: { installiert: stand } })
  expect(await installerPruefen(wieder.$, 'C:/kit', 'en', JETZT, 0)).toBe('aktuell')
  expect(wieder.aufrufe.some(z => z.startsWith('powershell'))).toBe(false)
  // a pulled installer (by hand or by the panel) changes the blob: it runs again
  const neu = updateAttrappe({ 'git rev-parse HEAD:install.ps1': { exitCode: 0, stdout: 'ccc\nbbb\n' } }, { store: { installiert: stand } })
  expect(await installerPruefen(neu.$, 'C:/kit', 'en', JETZT, 0)).toBe('installiert')
})

test('a failed installer run is toasted and retried the next day, not at every start', async () => {
  const kaputt = updateAttrappe({ 'powershell.exe': { exitCode: 1, stderr: 'Could not read settings.json\n+ throw "x"\n' } })
  expect(await installerPruefen(kaputt.$, 'C:/kit', 'en', JETZT, 0)).toBe('installer-fehler')
  expect(kaputt.toasts).toEqual(['may-kit pulled, the installer reports: Could not read settings.json'])
  const versuch = kaputt.speicher.get('installiert') as Record<string, unknown>
  expect(versuch.ok).toBe(false)
  const gleichTag = updateAttrappe({ 'powershell.exe': { exitCode: 1 } }, { store: { installiert: versuch } })
  expect(await installerPruefen(gleichTag.$, 'C:/kit', 'en', JETZT + 60_000, 0)).toBe('aktuell')
  const naechsterTag = updateAttrappe({}, { store: { installiert: versuch } })
  expect(await installerPruefen(naechsterTag.$, 'C:/kit', 'en', JETZT + 25 * 60 * 60 * 1000, 0)).toBe('installiert')
  // elsewhere than Windows a toast asks for it, once per state
  const linux = updateAttrappe()
  expect(await installerPruefen(linux.$, '/home/u/may-kit', 'en', JETZT, 0)).toBe('selbst')
  expect(linux.toasts).toEqual(['may-kit changed: please run the installer yourself (INSTALL.md).'])
  expect(linux.aufrufe.some(z => z.startsWith('powershell'))).toBe(false)
})

// ---------- auto mode (2026-11-17) ----------
// The panel presses its own buttons after an answer. What it must never do: act on a hint kept from an
// earlier answer, pass over a question to the person or over what the person wrote meanwhile, run on in
// a loop, or carry on after a step failed.

const VORHER = { modell: 'claude-fable-5-2', effort: 'high' }
const COMPACT_BEFEHL = '/compact Continue e-mail: E12.d; basis docs/plans/x.md §G'
const lage = (antwort: string, mehr: Partial<Parameters<typeof autoSchritte>[0]> = {}) => {
  const alt = mehr.alt ?? null
  return { antwort, alt, neu: nachAntwort(alt, antwort), wahl: wahlNachAntwort(null, antwort), vorher: null, agentenLaufen: false, ...mehr }
}

// Review 2026-11-17 (P6): an Open point always stopped auto mode, a question followed by its options never did.
test('auto mode: an Open point that asks, or a question at the end, belongs to the person', () => {
  expect(offeneFrage('Shall I implement it this way?')).toBe(true)
  expect(offeneFrage('Done.\n**Open:** the push is blocked. Shall I push on your word?')).toBe(true)
  expect(offeneFrage('Fertig.\n**Offen:** Pushst du selbst, oder soll ich es tun?')).toBe(true)
  expect(offeneFrage('Done.\n**Open:**\n- Shall the old column go?\n- device test pending')).toBe(true)
  // an Open point that only notes what is pending hands over no decision (§3a: no blocker)
  expect(offeneFrage('Done.\n**Open:** device test on the iPhone pending.')).toBe(false)
  // the question stands before the hint: hint lines and code blocks are no prose
  expect(offeneFrage(`Shall I go on with stage 5?\n\n${COMPACT}`)).toBe(true)
  // a question, then its options or a closing sentence
  expect(offeneFrage('Which variant do you want?\n\n- A: fast\n- B: safe')).toBe(true)
  expect(offeneFrage('Which variant do you want?\n\n| Option | Consequence |\n|---|---|\n| A | fast |')).toBe(true)
  expect(offeneFrage('Proceed? (y/n)')).toBe(true)
  expect(offeneFrage('Shall I push? Until then nothing goes out.')).toBe(true)
  expect(offeneFrage(`${REVIEW}\n${COMPACT}`)).toBe(false)
  // Review 2026-11-19: where the question stands is no measure. Each of these was read as "no question"
  // while only the last two lines of prose counted, and auto mode compacted over it.
  const mitHinweis = (text: string) => `Stage 4 is committed.\n\n${text}\n\n${COMPACT}`
  expect(offeneFrage(mitHinweis('- **Open:** Soll die alte Spalte weg?'))).toBe(true)
  expect(offeneFrage(mitHinweis('**Open**: Soll die alte Spalte weg?\nBis dahin bleibt sie.\nDer Trigger schreibt sie weiter.'))).toBe(true)
  expect(offeneFrage(mitHinweis('Zwei Entscheidungen brauche ich von dir:\n1. Soll die alte Spalte weg?\n2. Soll der Trigger bleiben?'))).toBe(true)
  expect(offeneFrage(mitHinweis('Welche Variante willst du?\n\n| Option | Folge |\n|---|---|\n| A | schnell |\n| **B (empfohlen)** | sicher |\n\nIch empfehle B.\nA spart nur eine Migration.'))).toBe(true)
  expect(offeneFrage(mitHinweis('Soll ich die Migration auf Prod ausrollen?\nDev ist geprüft.\nDer Probelauf war sauber.'))).toBe(true)
  expect(offeneFrage(mitHinweis('**Frage:** Darf der Mieter die Nummer sehen?\n\n**Ursache:** Die Spalte ist öffentlich.\nSie steht im Portal-View.'))).toBe(true)
  expect(offeneFrage(mitHinweis('> Soll das so bleiben?'))).toBe(true)
  expect(offeneFrage(mitHinweis('Er schreibt: «Soll das so bleiben?» Das entscheidest du.'))).toBe(true)
  expect(offeneFrage(mitHinweis('| Punkt | Frage |\n|---|---|\n| Spalte | weg?|'))).toBe(true)
  // the price of reading wide: a question the answer puts to itself holds a step back as well
  expect(offeneFrage('Why did it fail?\n\nThe lock was never released.\n\nFixed and committed.\n\nThe tests are green.')).toBe(true)
  expect(offeneFrage(mitHinweis('**Open:** device test on the iPhone pending.'))).toBe(false)
  // code is no question: optional chaining, a ternary, a query string, the /compact command
  expect(offeneFrage('Fixed: `a?.b` no longer throws, `x ? y : z` stays.')).toBe(false)
  expect(offeneFrage('See https://example.com/a?b=1 for the log.')).toBe(false)
  expect(offeneFrage('Done.\n**Compact now:** stage done.\n```\n/compact next stage; open: push?\n```')).toBe(false)
})

test('auto mode: a Next hint is carried out, unless the answer asks the person something or a subagent works', () => {
  const plan = autoSchritte(lage(WEITER))
  expect(plan.wartet).toBe(null)
  expect(plan.schritte).toEqual([{ art: 'modell', wahl: modellAus(WEITER) }])
  expect(autoSchritte(lage(`Which of the two variants do you want?\n\n${WEITER}`))).toEqual({ schritte: [], wartet: 'frage' })
  expect(autoSchritte(lage(WEITER, { agentenLaufen: true }))).toEqual({ schritte: [], wartet: 'agenten' })
  // P8: the hint stood in a message before the turn's closing text, the question in that text
  expect(autoSchritte(lage(WEITER, { schluss: 'One thing first: shall the old table go?' }))).toEqual({ schritte: [], wartet: 'frage' })
  expect(autoSchritte(lage(WEITER, { schluss: 'The plan stands.' })).schritte).toHaveLength(1)
  // before a planning the same: one switch, which then sends the order to plan; a question holds it
  expect(autoSchritte(lage(PLANUNG))).toEqual({ schritte: [{ art: 'modell', wahl: modellAus(PLANUNG) }], wartet: null })
  expect(autoSchritte(lage(`Do you mean the web app or the panel?\n\n${PLANUNG}`))).toEqual({ schritte: [], wartet: 'frage' })
  expect(offeneFrage(PLANUNG)).toBe(false)
  // only the marker line is hidden from the question check: another "Phase:" line is prose
  expect(offeneFrage(`Phase: shall we split the migration?\n\n${PLANUNG}`)).toBe(true)
})

// Review 2026-11-17 (P4): every turn's end on the switched model went back up, the next answer down
// again, compacting each time. Since 2026-12-10 not even at a stage's end: review and compaction run on
// the model the session has; only an escalation goes back up.
test('auto mode: review and compaction stay on the session\'s model, a plain turn changes nothing', () => {
  const antwort = `${REVIEW}\n${COMPACT}`
  const plan = autoSchritte(lage(antwort, { vorher: VORHER }))
  expect(plan.schritte.map(s => s.art)).toEqual(['review'])
  expect(plan.schritte[0]).toMatchObject({ befehl: ORDER_EN })
  expect(autoSchritte(lage(COMPACT, { vorher: VORHER })).schritte.map(s => s.art)).toEqual(['compact'])
  // a question in between, a report on a run in the background, a plain result: the work stays where it is
  expect(autoSchritte(lage('Stage 4 is in.', { vorher: VORHER }))).toEqual({ schritte: [], wartet: null })
  expect(autoSchritte(lage('Which column did you mean?', { vorher: VORHER }))).toEqual({ schritte: [], wartet: null })
  expect(autoSchritte(lage('The tests run in the background.', { vorher: VORHER, agentenLaufen: true })).schritte).toEqual([])
  // a subagent of the turn still works: the review starts all the same
  expect(autoSchritte(lage(antwort, { vorher: VORHER, agentenLaufen: true })).schritte.map(s => s.art)).toEqual(['review'])
  expect(autoSchritte(lage('Stage 4 is in.')).schritte).toEqual([])
})

// 2026-12-05: a question no longer holds the compaction back, only the order to go on after it (§3a
// lets both stand together; the person had to press Compact by hand each time).
test('auto mode: a compact hint compacts and goes on; with a question it compacts and waits; a working subagent holds it back', () => {
  expect(autoSchritte(lage(COMPACT))).toEqual({ schritte: [{ art: 'compact', befehl: COMPACT_BEFEHL, weiter: true }], wartet: null })
  // an Open point that asks nothing does not block the compaction
  expect(autoSchritte(lage(`${COMPACT}\n\n**Open:** device test pending.`)).schritte.map(s => s.art)).toEqual(['compact'])
  expect(autoSchritte(lage(`**Open:** Shall I push?\n\n${COMPACT}`))).toEqual({ schritte: [{ art: 'compact', befehl: COMPACT_BEFEHL, weiter: false }], wartet: null })
  // no way back up at a compact hint, with or without the question
  expect(autoSchritte(lage(`**Open:** Shall I push?\n\n${COMPACT}`, { vorher: VORHER }))).toEqual({
    schritte: [{ art: 'compact', befehl: COMPACT_BEFEHL, weiter: false }],
    wartet: null,
  })
  // a Next hint with a question stays held: the plan approval is the person's
  expect(autoSchritte(lage(`Which of the two variants do you want?\n\n${WEITER}`)).wartet).toBe('frage')
  // P10: held back because a subagent works, and said so
  expect(autoSchritte(lage(COMPACT, { agentenLaufen: true }))).toEqual({ schritte: [], wartet: 'agenten' })
  expect(autoSchritte(lage(COMPACT, { agentenLaufen: true, vorher: VORHER }))).toEqual({ schritte: [], wartet: 'agenten' })
})

test('auto mode: the review result compacts with the hint that stood beside the recommendation', () => {
  const laeuft = { phase: 'review-laeuft' as const, reviewBefehl: ORDER_EN, compactBefehl: COMPACT_BEFEHL, reviewErledigt: false }
  const ergebnis = '| Finding | Result |\n|---|---|\n| lock renewed by 30 min | fixed |'
  expect(autoSchritte(lage(ergebnis, { alt: laeuft })).schritte).toEqual([{ art: 'compact', befehl: COMPACT_BEFEHL, weiter: true }])
  // without any compact command nothing is compacted on its own account
  expect(autoSchritte(lage(ergebnis, { alt: { ...laeuft, compactBefehl: null } })).schritte).toEqual([])
  // while the reviewer still works, an answer that quotes the recommendation starts no second review
  expect(autoSchritte(lage(REVIEW, { alt: laeuft, agentenLaufen: true })).schritte).toEqual([])
})

test('auto mode: a hint the row merely kept from an earlier answer is not carried out again', () => {
  const reviewDran = nachAntwort(null, REVIEW)
  expect(reviewDran?.phase).toBe('review')
  expect(autoSchritte(lage('A side question, answered.', { alt: reviewDran, vorher: VORHER })).schritte).toEqual([])
  const compactDran = nachAntwort(null, COMPACT)
  expect(compactDran?.phase).toBe('compact')
  expect(autoSchritte(lage('A side question, answered.', { alt: compactDran, vorher: VORHER })).schritte).toEqual([])
})

test('auto mode: an escalation goes back up with an order; on the stronger model it stays with the person', () => {
  const eskalation = 'OPUS ESCALATION RECOMMENDED\n- Problem: the plan assumes a column that does not exist'
  expect(eskaliert(eskalation)).toBe(true)
  // held back by a working subagent: said so, not passed over in silence
  expect(autoSchritte(lage(eskalation, { vorher: VORHER, agentenLaufen: true }))).toEqual({ schritte: [], wartet: 'agenten' })
  expect(autoSchritte(lage(eskalation, { agentenLaufen: true }))).toEqual({ schritte: [], wartet: null })
  expect(autoSchritte(lage(eskalation, { vorher: VORHER })).schritte.map(s => s.art)).toEqual(['zurueck', 'eskalation'])
  expect(autoSchritte(lage(eskalation)).schritte).toEqual([])
  // M1 (review 2026-12-10): a Next hint beside the escalation does not turn it into an order to implement
  const mitNext = `${eskalation}\n\n${WEITER}`
  expect(autoSchritte(lage(mitNext, { vorher: VORHER })).schritte.map(s => s.art)).toEqual(['zurueck', 'eskalation'])
  expect(autoSchritte(lage(mitNext)).schritte).toEqual([])
})

// What the chain runs on: the switch attrappe, with commands and compactions that can fail, a clock
// for the retry, and the writes to the plugin's state.
function autoAttrappe(opts: { modellFehler?: string; effortFehler?: string; compactFehler?: string[]; vorher?: unknown } = {}) {
  const schritte: unknown[] = []
  const toasts: string[] = []
  const geschrieben: string[] = []
  const compactFehler = [...(opts.compactFehler ?? [])]
  const $ = {
    session: {
      compact: (a: unknown) => {
        schritte.push({ compact: a })
        const fehler = compactFehler.shift()
        return fehler ? Promise.reject(new Error(fehler)) : Promise.resolve({})
      },
    },
    command: {
      run: (a: { command: string }) => {
        schritte.push(a)
        if (a.command === 'effort' && opts.effortFehler) return Promise.reject(new Error(opts.effortFehler))
        return a.command === 'model' && opts.modellFehler ? Promise.reject(new Error(opts.modellFehler)) : Promise.resolve({ text: '' })
      },
      list: () => Promise.resolve([{ name: 'model' }, { name: 'effort' }]),
    },
    prompt: { submit: (a: { text: string }) => (schritte.push({ submit: a.text }), Promise.resolve({})) },
    state: {
      // read and update of 'claude-code' arrive here as get, and get then set
      get: (ref: { key: string }) => Promise.resolve({ value: ref.key === 'vorher' ? opts.vorher : undefined, version: 0 }),
      set: (ref: { key: string }, wert?: unknown) => {
        geschrieben.push(ref.key)
        if (ref.key === 'vorher') opts.vorher = wert
        return Promise.resolve({ isSet: true, version: 1 })
      },
      update: (ref: { key: string }) => (geschrieben.push(ref.key), Promise.resolve()),
      read: () => Promise.resolve(null),
    },
    clock: { sleep: (ms: number) => (schritte.push({ sleep: ms }), Promise.resolve()) },
    ui: { toast: (t: string) => void toasts.push(t) },
  }
  return { $: $ as unknown as Parameters<typeof modellWechseln>[0], schritte, toasts, geschrieben, vorher: () => opts.vorher ?? null }
}

test('auto mode: the steps run as their buttons do, in order', async () => {
  autoNeu()
  const a = wechselAttrappe({ mitEffort: true })
  // the review starts on the model the chat has, with no way back up (2026-12-10)
  await autoAusfuehren(a.$, autoSchritte(lage(`${REVIEW}\n${COMPACT}`, { vorher: VORHER })))
  expect(a.schritte).toEqual([{ submit: ORDER_EN }])
  expect(a.toasts).toEqual(['Auto: starting the review'])

  // an escalation goes back up first, then sends its order
  const e = wechselAttrappe({ mitEffort: true })
  await autoAusfuehren(e.$, autoSchritte(lage('OPUS ESCALATION RECOMMENDED\n- Problem: x', { vorher: VORHER })))
  expect(e.schritte.slice(0, 2)).toEqual([{ command: 'model', args: 'claude-fable-5-2' }, { command: 'effort', args: 'high' }])
  expect(e.schritte[2]).toHaveProperty('submit')
  expect(e.toasts[0]).toBe('Back to Fable high')

  const c = wechselAttrappe({ mitEffort: true })
  await autoAusfuehren(c.$, autoSchritte(lage(COMPACT)))
  expect(c.schritte).toEqual([{ compact: { instructions: 'Continue e-mail: E12.d; basis docs/plans/x.md §G' } }, { submit: weiterBefehl() }])

  const w = wechselAttrappe({ mitEffort: true })
  await autoAusfuehren(w.$, { schritte: [], wartet: 'frage' })
  await autoAusfuehren(w.$, { schritte: [], wartet: 'agenten' })
  expect(w.schritte).toEqual([])
  // a step held back for a subagent is not made up for later: the toast says what to do
  expect(w.toasts).toEqual(['Auto waits: the answer asks you a question', 'Auto skips this step: a subagent is still at work. The button stays, press it afterwards'])
})

// Review 2026-11-17 (P3): the way up failed, and review and compaction ran on the weaker model.
test('auto mode: when the way back up fails, nothing follows', async () => {
  autoNeu()
  const a = autoAttrappe({ modellFehler: 'unknown model' })
  await autoAusfuehren(a.$, autoSchritte(lage('OPUS ESCALATION RECOMMENDED\n- Problem: x', { vorher: VORHER })))
  expect(a.schritte).toEqual([{ command: 'model', args: 'claude-fable-5-2' }])
  expect(a.toasts).toEqual(['Not restored: unknown model'])
})

// Review 2026-11-17 (P1, P9): "Stop" typed into the turn was followed by the switch and the order;
// the chain could not be stopped and did not read "Auto off" between its steps.
test('auto mode: what the person wrote meanwhile, or Auto switched off, stops the chain before its next step', async () => {
  autoNeu()
  const vorDemStart = autoAttrappe()
  await autoAusfuehren(vorDemStart.$, autoSchritte(lage(WEITER)), 'en', async () => 'person')
  expect(vorDemStart.schritte).toEqual([])
  expect(vorDemStart.toasts).toEqual(['Auto stopped: you wrote yourself'])

  // during the switch's compaction: no /model, no order, and nothing saved to go back from
  autoNeu()
  const mitten = autoAttrappe()
  let gefragt = 0
  await autoAusfuehren(mitten.$, autoSchritte(lage(WEITER)), 'en', async () => (++gefragt > 1 ? 'aus' : null))
  expect(mitten.schritte).toEqual([{ compact: { instructions: 'Implement stage 4; basis docs/plans/2026-11-03-x.md §3' } }])
  expect(mitten.toasts.at(-1)).toBe('Auto stopped: switched off')
  expect(mitten.toasts.filter(t => t.startsWith('Auto stopped'))).toHaveLength(1)
  expect(mitten.geschrieben).not.toContain('vorher')

  // after /model and /effort, before the order
  autoNeu()
  const vorAuftrag = autoAttrappe()
  let n = 0
  await autoAusfuehren(vorAuftrag.$, autoSchritte(lage(WEITER)), 'en', async () => (++n > 2 ? 'person' : null))
  expect(vorAuftrag.schritte.map(s => (s as { command?: string }).command ?? Object.keys(s as object)[0])).toEqual(['compact', 'model', 'effort'])

  // during a stage's compaction: no order to go on
  autoNeu()
  const compact = autoAttrappe()
  let m = 0
  await autoAusfuehren(compact.$, autoSchritte(lage(COMPACT)), 'en', async () => (++m > 1 ? 'person' : null))
  expect(compact.schritte).toEqual([{ compact: { instructions: 'Continue e-mail: E12.d; basis docs/plans/x.md §G' } }])

  // nobody intervened: the whole switch, and the model from before is saved
  autoNeu()
  const frei = autoAttrappe()
  await autoAusfuehren(frei.$, autoSchritte(lage(WEITER)), 'en', async () => null)
  expect(frei.schritte.at(-1)).toEqual({ submit: umsetzBefehl(modellAus(WEITER)!) })
})

// Review 2026-11-17 (P2): the engine refuses a compaction while a turn runs; auto mode asks right after one.
test('auto mode: a compaction refused because a turn still runs is tried once more, a moment later', async () => {
  autoNeu()
  const a = autoAttrappe({ compactFehler: ['Cannot compact while a turn is running'] })
  await autoAusfuehren(a.$, autoSchritte(lage(COMPACT)))
  expect(a.schritte.map(s => Object.keys(s as object)[0])).toEqual(['compact', 'sleep', 'compact', 'submit'])
  // twice refused: said so, and no order to go on
  autoNeu()
  const b = autoAttrappe({ compactFehler: ['Cannot compact while a turn is running', 'Cannot compact while a turn is running'] })
  await autoAusfuehren(b.$, autoSchritte(lage(COMPACT)))
  expect(b.schritte.map(s => Object.keys(s as object)[0])).toEqual(['compact', 'sleep', 'compact'])
  expect(b.toasts.at(-1)).toBe('Not compacted: Cannot compact while a turn is running')
  // any other failure is not retried
  autoNeu()
  const c = autoAttrappe({ compactFehler: ['API error 529'] })
  await autoAusfuehren(c.$, autoSchritte(lage(COMPACT)))
  expect(c.schritte).toHaveLength(1)
})

test('auto mode: the same switch twice in a row pauses it; the person\'s prompt or a stage between resumes', async () => {
  autoNeu()
  const a = wechselAttrappe({ mitEffort: true })
  const plan = autoSchritte(lage(WEITER))
  await autoAusfuehren(a.$, plan)
  const einmal = a.schritte.length
  expect(einmal).toBeGreaterThan(0)
  await autoAusfuehren(a.$, plan)
  expect(a.schritte).toHaveLength(einmal)
  expect(a.toasts.at(-1)).toBe('Auto paused: the same model switch was recommended twice in a row')
  // a compaction between two switches: the next stage may name the same switch again
  await autoAusfuehren(a.$, autoSchritte(lage(COMPACT)))
  const vorDemZweiten = a.schritte.length
  await autoAusfuehren(a.$, plan)
  expect(a.schritte.length).toBe(vorDemZweiten + einmal)
  autoNeu()
  await autoAusfuehren(a.$, plan)
  expect(a.schritte.length).toBe(vorDemZweiten + 2 * einmal)
  // P4: the hint repeated with its /compact line worded anew is still the same switch
  const andersGesagt = WEITER.replace('/compact Implement stage 4;', '/compact Carry out stage 4;')
  expect(modellAus(andersGesagt)?.compactBefehl).not.toBe(modellAus(WEITER)?.compactBefehl)
  const vorher = a.schritte.length
  await autoAusfuehren(a.$, autoSchritte(lage(andersGesagt)))
  expect(a.schritte).toHaveLength(vorher)
  expect(a.toasts.at(-1)).toBe('Auto paused: the same model switch was recommended twice in a row')
})

test('auto mode: a review order is started once, a repeated recommendation is said and left', async () => {
  autoNeu()
  const a = wechselAttrappe({ mitEffort: true })
  const plan = autoSchritte(lage(REVIEW))
  await autoAusfuehren(a.$, plan)
  await autoAusfuehren(a.$, plan)
  expect(a.schritte).toEqual([{ submit: ORDER_EN }])
  expect(a.toasts.at(-1)).toBe('Auto: this review was already started')
})

test('auto mode: bounded by the orders sent since the person\'s last prompt', async () => {
  autoNeu()
  const a = wechselAttrappe({ mitEffort: true })
  const compact = autoSchritte(lage(COMPACT))
  for (let i = 0; i < AUTO_MAX; i++) await autoAusfuehren(a.$, compact)
  const voll = a.schritte.length
  await autoAusfuehren(a.$, compact)
  expect(a.schritte).toHaveLength(voll)
  expect(a.toasts.at(-1)).toBe(`Auto paused after ${AUTO_MAX} steps without you. Your next prompt resumes it.`)
  autoNeu()
  await autoAusfuehren(a.$, compact)
  expect(a.schritte.length).toBeGreaterThan(voll)
})

test('auto mode: only the person\'s own prompt starts the count over', () => {
  expect(vonPerson({})).toBe(true)
  expect(vonPerson({ origin: { kind: 'composer' } })).toBe(true)
  expect(vonPerson({ origin: { kind: 'sdk' } })).toBe(true)
  expect(vonPerson({ origin: { kind: 'plugin' } })).toBe(false)
  expect(vonPerson({ origin: { kind: 'task-notification' } })).toBe(false)
  expect(vonPerson({ isMeta: true })).toBe(false)
})

// Review 2026-11-19: /cost typed during a chain stopped it; a notification's turn between the turn's
// end and the chain was never read.
test('auto mode: who steps in on a chain: the person, another message, never the panel itself or a look', () => {
  expect(eingriff({ origin: { kind: 'composer' } })).toBe('person')
  expect(eingriff({ origin: { kind: 'slack-ping' } })).toBe('person')
  expect(eingriff({ origin: { kind: 'composer' }, command: { name: 'model' } })).toBe('person')
  expect(eingriff({ origin: { kind: 'composer' }, command: { name: 'compact' } })).toBe('person')
  expect(eingriff({ origin: { kind: 'composer' }, command: { name: 'code-review' } })).toBe('person')
  expect(eingriff({ origin: { kind: 'composer' }, command: { name: 'cost' } })).toBe(null)
  expect(eingriff({ origin: { kind: 'sdk' }, command: { name: 'context' } })).toBe(null)
  expect(eingriff({ isMeta: true, origin: { kind: 'task-notification' } })).toBe('andere')
  expect(eingriff({ origin: { kind: 'peer' } })).toBe('andere')
  expect(eingriff({ origin: { kind: 'plugin', name: 'another-mod' } })).toBe('andere')
  expect(eingriff({ origin: { kind: 'plugin', name: 'may-kit-panel' } })).toBe(null)
  expect(eingriff({ origin: { kind: 'plugin', name: 'may-kit-panel' }, command: { name: 'model' } })).toBe(null)
})

// 2026-12-05: with a question the compaction runs, but no order to go on follows; the toast says so.
test('auto mode: a compaction with a question sends no order to go on', async () => {
  autoNeu()
  const a = autoAttrappe()
  await autoAusfuehren(a.$, autoSchritte(lage(`**Open:** Shall I push?\n\n${COMPACT}`)), 'en', async () => null)
  expect(a.schritte).toEqual([{ compact: { instructions: 'Continue e-mail: E12.d; basis docs/plans/x.md §G' } }])
  expect(a.toasts).toEqual(['Auto: compacting, then the chat waits for your answer'])
})

// 2026-12-05: the pause stops a chain before anything that needs the network, but lets a switch that
// already compacted set /model and /effort, so the chat carries on on the right model afterwards.
test('auto mode: the pause holds the order, not the /model after a switch\'s compaction', async () => {
  autoNeu()
  const a = autoAttrappe()
  let gefragt = 0
  const pauseNachCompact = async (auftrag = true) => (++gefragt > 1 && auftrag ? ('pause' as const) : null)
  await autoAusfuehren(a.$, autoSchritte(lage(WEITER)), 'en', pauseNachCompact)
  expect(a.schritte.map(s => (s as { command?: string }).command ?? Object.keys(s as object)[0])).toEqual(['compact', 'model', 'effort'])
  expect(a.toasts.at(-1)).toBe('Auto stopped: pause')
  // before the first step: nothing at all
  autoNeu()
  const b = autoAttrappe()
  await autoAusfuehren(b.$, autoSchritte(lage(COMPACT)), 'en', async (auftrag = true) => (auftrag ? 'pause' : null))
  expect(b.schritte).toEqual([])
})

test('the protocol: the kind of hint, and at most the last entries', () => {
  expect(hinweisArt(`${REVIEW}\n${COMPACT}`)).toBe('review')
  expect(hinweisArt(COMPACT)).toBe('compact')
  expect(hinweisArt(WEITER)).toBe('next')
  expect(hinweisArt('OPUS ESCALATION RECOMMENDED\n- Problem: x')).toBe('eskalation')
  expect(hinweisArt('Stage 4 is in.')).toBe(null)
  const eintrag = (n: number) => ({ at: n, sitzung: 'abcd1234', art: 'compact' as const, grund: 'ok' as const, version: '0.6.0' })
  expect(protokollNeu(undefined, eintrag(1))).toEqual([eintrag(1)])
  expect(protokollNeu('kaputt', eintrag(1))).toEqual([eintrag(1)])
  let liste: unknown = []
  for (let i = 0; i < PROTOKOLL_MAX + 5; i++) liste = protokollNeu(liste, eintrag(i))
  expect((liste as unknown[]).length).toBe(PROTOKOLL_MAX)
  expect((liste as Array<{ at: number }>)[0]?.at).toBe(5)
})

// R9: the protocol holds 500 entries and nothing older than 14 days
test('the protocol drops entries older than 14 days and those without a time (R9)', () => {
  const tag = 86_400_000
  const jetzt = 100 * tag
  const eintrag = (at: unknown) => ({ at, sitzung: 'abcd1234', art: 'compact', grund: 'ok', version: '0.20.0' })
  const alt = [eintrag(jetzt - 15 * tag), eintrag(jetzt - 13 * tag), eintrag('x'), eintrag(undefined)]
  const neu = protokollNeu(alt, eintrag(jetzt) as never)
  expect(neu.map(e => e.at)).toEqual([jetzt - 13 * tag, jetzt])
  expect(PROTOKOLL_MAX).toBe(500)
  expect(PROTOKOLL_ALTER_MS).toBe(14 * tag)
})

// A16: a store as the engine's, with versions: a write that finds the key changed is refused and tried again
function versionierterSpeicher(mehr: { immerBelegt?: boolean; ohneVersion?: boolean } = {}) {
  const m = new Map<string, { value: unknown; version: number }>()
  const $ = {
    store: {
      get: (k: string, o?: { isVersioned?: boolean }) => {
        const e = m.get(k)
        return Promise.resolve(o?.isVersioned && !mehr.ohneVersion ? { value: e?.value, version: e?.version ?? 0 } : mehr.ohneVersion && o?.isVersioned ? { value: e?.value } : e?.value)
      },
      set: (k: string, v: unknown, o?: { ifVersion?: number }) => {
        const stand = m.get(k)?.version ?? 0
        if (mehr.immerBelegt || (o?.ifVersion !== undefined && o.ifVersion !== stand)) return Promise.resolve({ isSet: false, version: stand })
        m.set(k, { value: v, version: stand + 1 })
        return Promise.resolve({ isSet: true, version: stand + 1 })
      },
    },
  }
  return { m, $: $ as unknown as Parameters<typeof speicherAendern>[0] }
}

test('speicherAendern (A16): two interleaved writers keep both entries; a busy key says "store busy"; no version, a plain write', async () => {
  const mehr = (e: string) => (alt: unknown) => [...(Array.isArray(alt) ? alt : []), e]
  const v = versionierterSpeicher()
  const [a, b] = await Promise.all([speicherAendern(v.$, 'k', mehr('a')), speicherAendern(v.$, 'k', mehr('b'))])
  expect([...(v.m.get('k')?.value as string[])].sort()).toEqual(['a', 'b'])
  // the one that lost the race wrote last, with both
  expect([a, b].some(x => x?.length === 2)).toBe(true)
  // three tries that all find it changed
  const belegt = versionierterSpeicher({ immerBelegt: true })
  await expect(speicherAendern(belegt.$, 'k', mehr('a'))).rejects.toThrow('store busy')
  // a read without a version: written plainly
  const ohne = versionierterSpeicher({ ohneVersion: true })
  expect(await speicherAendern(ohne.$, 'k', mehr('a'))).toEqual(['a'])
  expect(ohne.m.get('k')?.value).toEqual(['a'])
  // nothing to write
  expect(await speicherAendern(v.$, 'k', () => null)).toBe(null)
})

test('the turn\'s own answer: without falling back to an earlier turn', () => {
  const vorher = [{ role: 'user', text: 'go' }, { role: 'assistant', text: COMPACT }, { role: 'user', text: 'and now?' }]
  expect(antwortDerRunde(vorher)).toBe(COMPACT)
  expect(antwortDerRunde(vorher, false)).toBe('')
  expect(antwortDerRunde([...vorher, { role: 'assistant', text: 'Done.' }], false)).toBe('Done.')
})

// Review 2026-11-19: /model failed after the model from before was saved; "back" then led to where the
// session already stood.
// 2026-12-05: Sonnet high → Opus xhigh for a planning leads back to the model from before the first
// switch. "↺" then has nothing to restore, and the next switch down saves Opus xhigh, not Opus high.
// A18 (2026-12-21): only a switch that lands on exactly the saved model (and effort) forgets it; one that lands on the
// same model with another effort, or on another family (Opus for a saved Fable), leaves it for "↺".
test('a switch back to the model from before forgets it; a further switch down keeps it', async () => {
  const opusHigh = { modell: 'claude-opus-5-5', effort: 'high' }
  const opusXhigh = { modell: 'claude-opus-5-5', effort: 'xhigh' }
  const hoch = autoAttrappe({ vorher: opusHigh })
  await modellWechseln(hoch.$, modellAus(PLANUNG)!, undefined, { modell: 'sonnet', effort: 'high' })
  expect(hoch.schritte).toEqual([{ command: 'model', args: 'opus' }, { command: 'effort', args: 'xhigh' }, { submit: 'Plan the task (now Opus xhigh).' }])
  // saved was Opus high, it lands on Opus xhigh: "↺" still shows Opus high
  expect(hoch.vorher()).toEqual(opusHigh)
  // saved was exactly Opus xhigh: forgotten
  const genau = autoAttrappe({ vorher: opusXhigh })
  await modellWechseln(genau.$, modellAus(PLANUNG)!, undefined, { modell: 'sonnet', effort: 'high' })
  expect(genau.vorher()).toBe(null)
  // up to Opus does not forget a saved Fable
  const fable = autoAttrappe({ vorher: opusHigh })
  await modellWechseln(fable.$, { ...modellAus(PLANUNG)!, modell: 'fable' }, undefined, { modell: 'sonnet', effort: 'high' })
  expect(fable.vorher()).toEqual(opusHigh)
  // Sonnet high → Sonnet medium: "back" still means Opus high
  const runter = autoAttrappe({ vorher: opusHigh })
  await modellWechseln(runter.$, { ...modellAus(WEITER)!, compactOffen: false, effort: 'medium' }, undefined, { modell: 'sonnet', effort: 'high' })
  expect(runter.vorher()).toEqual(opusHigh)
  expect(runter.geschrieben.filter(k => k === 'vorher')).toHaveLength(0)
  // the first switch saves what ran before, also when only the effort changes, and does not clear it again
  const erst = autoAttrappe()
  await modellWechseln(erst.$, modellAus(PLANUNG)!, undefined, opusHigh)
  expect(erst.vorher()).toEqual(opusHigh)
})

// Review ff09c6b: a first switch up saved the weaker model, and auto mode went "back up" to it, i.e. down,
// at every stage end that followed. A18 (review 2026-12-21) turns it around: the first switch saves the model before it
// in every direction ("↺" shows it), and the only way up, the escalation, goes through `eskalationsZiel`, which never
// leads to a model below Opus rank.
const SONNET_HIGH = { modell: 'claude-sonnet-5-5', effort: 'high' }
const ESKALATION = 'OPUS ESCALATION RECOMMENDED\n- Problem: the plan assumes a column that does not exist'
test('a first switch up saves the model before it; an escalation from it goes to Opus xhigh (A18)', async () => {
  const a = autoAttrappe()
  await modellWechseln(a.$, modellAus(PLANUNG)!, undefined, SONNET_HIGH)
  expect(a.schritte.at(-1)).toEqual({ submit: 'Plan the task (now Opus xhigh).' })
  expect(a.vorher()).toEqual(SONNET_HIGH)
  expect(autoSchritte(lage(ESKALATION, { vorher: a.vorher() as typeof SONNET_HIGH, jetzt: SONNET_HIGH })).schritte[0]).toEqual({ art: 'zurueck', auf: OPUS_XHIGH })
  // the escalation runs: /model opus, /effort xhigh, the order; "↺" still shows Sonnet high
  const e = autoAttrappe({ vorher: SONNET_HIGH })
  await autoAusfuehren(e.$, autoSchritte(lage(ESKALATION, { vorher: SONNET_HIGH, jetzt: SONNET_HIGH })))
  expect(e.schritte).toEqual([
    { command: 'model', args: 'opus' },
    { command: 'effort', args: 'xhigh' },
    { submit: 'Take over the escalation: check the problem and decide anew (now Opus xhigh).' },
  ])
  expect(e.vorher()).toEqual(SONNET_HIGH)
  expect(modellStufe('claude-opus-5-5')).toBeGreaterThan(modellStufe('sonnet'))
  expect(modellStufe('fable')).toBe(modellStufe('opus'))
  expect(modellStufe('sonnet')).toBeGreaterThan(modellStufe('claude-haiku-5-5'))
})

test('a switch whose /model fails leaves nothing saved to go back to', async () => {
  const a = autoAttrappe({ modellFehler: 'unknown model' })
  await modellWechseln(a.$, { ...modellAus(WEITER)!, compactOffen: false }, undefined, VORHER)
  expect(a.schritte).toEqual([{ command: 'model', args: 'sonnet' }])
  expect(a.toasts).toEqual(['Model not switched: unknown model'])
  // saved, then taken back
  expect(a.geschrieben.filter(k => k === 'vorher')).toHaveLength(2)
  const gut = autoAttrappe()
  await modellWechseln(gut.$, { ...modellAus(WEITER)!, compactOffen: false }, undefined, VORHER)
  expect(gut.geschrieben.filter(k => k === 'vorher')).toHaveLength(1)
})

// 2026-12-06: without a repo file the machine's switch holds; pressed once it beats the setting.
test('the machine mode: store switch, else env MAY_KIT_WORKING_MODE, else careful', () => {
  expect(rechnerModus(undefined, undefined)).toBe('sorgfaeltig')
  expect(rechnerModus(undefined, { MAY_KIT_WORKING_MODE: 'fast' })).toBe('schnell')
  expect(rechnerModus(undefined, { MAY_KIT_WORKING_MODE: 'careful' })).toBe('sorgfaeltig')
  expect(rechnerModus(undefined, { MAY_KIT_WORKING_MODE: 'schnell' })).toBe('schnell')
  expect(rechnerModus(undefined, { ANDERES: 'fast' })).toBe('sorgfaeltig')
  expect(rechnerModus({ wert: 'sorgfaeltig', seit: 1 }, { MAY_KIT_WORKING_MODE: 'fast' })).toBe('sorgfaeltig')
  expect(rechnerModus({ wert: 'schnell', seit: 1 }, undefined)).toBe('schnell')
  // a broken store value falls back to the setting
  expect(rechnerModus({ wert: 'egal' }, { MAY_KIT_WORKING_MODE: 'fast' })).toBe('schnell')
  expect(rechnerModus(null, null)).toBe('sorgfaeltig')
})

test('the prompt line names fast mode and where it comes from, careful goes unnamed', () => {
  const ohne = kontextZeile({ modell: 'sonnet', effort: 'high' })
  expect(kontextZeile({ modell: 'sonnet', effort: 'high' }, null, null)).toBe(ohne)
  expect(kontextZeile({ modell: 'sonnet', effort: 'high' }, null, 'rechner')).toBe(`${ohne} Working mode fast (this machine).`)
  expect(kontextZeile({ modell: 'sonnet', effort: 'high' }, null, 'repo')).toBe(`${ohne} Working mode fast (repo).`)
})

test('eskalationsZiel (A4): a saved model from Opus rank exactly, else Opus xhigh, nobody above Opus rank', () => {
  const m = (modell: string, effort: string | null) => ({ modell, effort })
  expect(eskalationsZiel(null, m('sonnet', 'high'))).toEqual(OPUS_XHIGH)
  expect(eskalationsZiel(null, m('claude-haiku-5-5', 'medium'))).toEqual(OPUS_XHIGH)
  expect(eskalationsZiel(null, m('mystery-1', 'high'))).toEqual(OPUS_XHIGH)
  expect(eskalationsZiel(null, m('claude-opus-5-5', 'high'))).toBe(null)
  expect(eskalationsZiel(null, m('claude-fable-5-2', 'high'))).toBe(null)
  expect(eskalationsZiel(null, null)).toBe(null)
  expect(eskalationsZiel(m('claude-fable-5-2', 'xhigh'), m('sonnet', 'high'))).toEqual(m('claude-fable-5-2', 'xhigh'))
  expect(eskalationsZiel(m('sonnet', 'high'), m('haiku', 'medium'))).toEqual(OPUS_XHIGH)
  expect(eskalationsZiel(m('mystery', 'high'), m('sonnet', 'high'))).toEqual(OPUS_XHIGH)
  expect(eskalationsZiel(m('opus', 'xhigh'), m('opus', 'xhigh'))).toBe(null)
  expect(eskalationsZiel(m('opus', 'xhigh'), m('opus', 'high'))).toEqual(m('opus', 'xhigh'))
})

test('an escalation without a saved model (A4): from below Opus to Opus xhigh, on Opus rank nobody; a working subagent holds it', () => {
  expect(autoSchritte(lage(ESKALATION, { jetzt: SONNET_HIGH })).schritte.map(s => s.art)).toEqual(['zurueck', 'eskalation'])
  expect(autoSchritte(lage(ESKALATION, { jetzt: SONNET_HIGH })).schritte[0]).toEqual({ art: 'zurueck', auf: OPUS_XHIGH })
  expect(autoSchritte(lage(ESKALATION, { jetzt: { modell: 'claude-opus-5-5', effort: 'high' } })).schritte).toEqual([])
  expect(autoSchritte(lage(ESKALATION, { jetzt: { modell: 'claude-fable-5-2', effort: 'high' } })).schritte).toEqual([])
  expect(autoSchritte(lage(ESKALATION, { jetzt: SONNET_HIGH, agentenLaufen: true }))).toEqual({ schritte: [], wartet: 'agenten' })
  // nothing known at all: no step, as before
  expect(autoSchritte(lage(ESKALATION, { jetzt: null })).schritte).toEqual([])
})

test('vorherBeimWechsel / vorherNachWechsel (A18): the first switch saves, a landing on the saved model forgets', () => {
  const m = (modell: string, effort: string | null) => ({ modell, effort })
  const opusXhigh = m('opus', 'xhigh')
  // the first switch up saves what ran before; a second keeps the first
  expect(vorherBeimWechsel(null, m('claude-sonnet-5-5', 'high'), opusXhigh)).toEqual(m('claude-sonnet-5-5', 'high'))
  expect(vorherBeimWechsel(m('claude-sonnet-5-5', 'high'), opusXhigh, m('sonnet', 'medium'))).toBe(null)
  // nothing known before, or the same model and effort: nothing to save
  expect(vorherBeimWechsel(null, null, opusXhigh)).toBe(null)
  expect(vorherBeimWechsel(null, m('claude-opus-5-5', 'xhigh'), opusXhigh)).toBe(null)
  // landing on the saved model with its effort forgets it; elsewhere it stays
  expect(vorherNachWechsel(m('claude-sonnet-5-5', 'high'), m('sonnet', 'high'))).toBe(null)
  expect(vorherNachWechsel(m('claude-sonnet-5-5', 'high'), opusXhigh)).toEqual(m('claude-sonnet-5-5', 'high'))
  // Fable stays saved over Sonnet and then Opus xhigh
  const fable = m('claude-fable-5-2', 'xhigh')
  expect(vorherNachWechsel(fable, m('sonnet', 'high'))).toEqual(fable)
  expect(vorherNachWechsel(fable, opusXhigh)).toEqual(fable)
  // an unknown name stays saved
  expect(vorherNachWechsel(m('mystery-7', 'high'), opusXhigh)).toEqual(m('mystery-7', 'high'))
  // a saved effort that is not known counts as the same
  expect(vorherNachWechsel(m('claude-sonnet-5-5', null), m('sonnet', 'high'))).toBe(null)
  expect(vorherNachWechsel(null, opusXhigh)).toBe(null)
})

// 2026-12-09: "Parallel: Yes" in the block runs the review in the background while the next stage goes on.
const PARALLEL = REVIEW.replace('- Commits:', '- Parallel: Yes\n- Commits:')
const ORDER_PARALLEL_EN =
  'Start review (parallel): commits 3f2a1b9 7c0d4e2, subagent Opus/xhigh, in the background. Do not wait for it, end the turn with one line. When the result comes: findings per CLAUDE.md §5: fix Low/Medium in your files and commit them separately; write Critical/High into the plan and escalate, on Opus decide yourself.'
const ORDER_PARALLEL_DE =
  'Review starten (parallel): Commits 3f2a1b9 7c0d4e2, Subagent Opus/xhigh, im Hintergrund. Warte nicht darauf, beende die Runde mit einer Zeile. Kommt das Ergebnis: Befunde nach CLAUDE.md §5: Low/Medium in deinen Dateien beheben und getrennt committen; Critical/High in den Plan schreiben und eskalieren, auf Opus selbst entscheiden.'

test('parallel review: the field decides the order; without it, or with No, everything stays as in 0.7.0', () => {
  expect(reviewInfo(PARALLEL)).toEqual({ shas: ['3f2a1b9', '7c0d4e2'], modell: 'Opus', effort: 'xhigh', parallel: true })
  expect(reviewAus(PARALLEL)).toBe(ORDER_PARALLEL_EN)
  expect(reviewAus(PARALLEL, 'de')).toBe(ORDER_PARALLEL_DE)
  expect(reviewAus(REVIEW_DE.replace('- Commits:', '- Parallel: Ja\n- Commits:'), 'de')).toBe(ORDER_PARALLEL_DE)
  expect(reviewInfo(REVIEW)?.parallel).toBe(false)
  expect(reviewAus(REVIEW.replace('- Commits:', '- Parallel: No\n- Commits:'))).toBe(ORDER_EN)
  // the word in prose is no field
  expect(reviewAus(REVIEW.replace('- Reasoning: Art. 18', '- Reasoning: Parallel: Yes would not fit here'))).toBe(ORDER_EN)
  // the row: the flag only where the block says so, the old state object otherwise
  expect(nachAntwort(null, PARALLEL)).toEqual({ phase: 'review', reviewBefehl: ORDER_PARALLEL_EN, compactBefehl: null, reviewErledigt: false, parallel: true })
  expect(nachAntwort(null, REVIEW)).toEqual({ phase: 'review', reviewBefehl: ORDER_EN, compactBefehl: null, reviewErledigt: false })
  // both orders count as the review's start; only the one says background
  expect(startetReview(ORDER_PARALLEL_EN)).toBe(true)
  expect(startetReview(ORDER_PARALLEL_DE)).toBe(true)
  expect(startetParallelReview(ORDER_PARALLEL_EN)).toBe(true)
  expect(startetParallelReview(ORDER_PARALLEL_DE)).toBe(true)
  expect(startetParallelReview(ORDER_EN)).toBe(false)
})

test('parallel review: its start moves the row on to the compaction; its result later is no cut point', () => {
  const stand = nachAntwort(null, `${PARALLEL}\n${COMPACT}`)!
  expect(nachParallelStart(stand)).toEqual({ ...stand, phase: 'compact', reviewErledigt: false })
  expect(nachParallelStart({ ...stand, compactBefehl: null })).toBe(null)
  const tabelle = '| Finding | Result |\n|---|---|\n| M1 | fixed |'
  // the compaction is still due, or already ran: the table changes nothing
  expect(nachAntwort(nachParallelStart(stand), tabelle)).toEqual(nachParallelStart(stand))
  expect(nachAntwort(null, tabelle)).toBe(null)
  // only a compact hint of its own answer makes compact due
  expect(nachAntwort(null, `${tabelle}\n\n${COMPACT}`)?.phase).toBe('compact')
  // a turn of the next stage carries no hint: nothing to do
  expect(autoSchritte(lage(tabelle)).schritte).toEqual([])
})

test('parallel review in auto mode: review and compaction in one chain, on the session\'s model', () => {
  const antwort = `${PARALLEL}\n${COMPACT}`
  const plan = autoSchritte(lage(antwort))
  expect(plan.wartet).toBe(null)
  expect(plan.schritte.map(s => s.art)).toEqual(['review', 'compact'])
  expect(plan.schritte[1]).toEqual({ art: 'compact', befehl: COMPACT_BEFEHL, weiter: true })
  expect(autoSchritte(lage(antwort, { vorher: VORHER })).schritte.map(s => s.art)).toEqual(['review', 'compact'])
  // a question: compacted, but no order to go on
  expect(autoSchritte(lage(`**Open:** Shall I push?\n\n${antwort}`)).schritte[1]).toEqual({ art: 'compact', befehl: COMPACT_BEFEHL, weiter: false })
  // without a compact hint the review alone; without the field the compaction waits for the result, as before
  expect(autoSchritte(lage(PARALLEL)).schritte.map(s => s.art)).toEqual(['review'])
  expect(autoSchritte(lage(`${REVIEW}\n${COMPACT}`)).schritte.map(s => s.art)).toEqual(['review'])
})

test('parallel review: the reviewer is what its own turn started; any other agent still holds the chain', () => {
  // its own turn still runs: one new agent is taken for the reviewer, one that ran before never
  const start = { befehl: 'x', seit: 1, vorher: ['x1'] }
  expect(andereAgenten([], start)).toBe(false)
  expect(andereAgenten(['r1'], start)).toBe(false)
  expect(andereAgenten(['x1', 'r1'], start)).toBe(true)
  expect(andereAgenten(['r1', 'r2'], start)).toBe(true)
  // its turn ended: the agents it started are the reviewer (review 2026-12-09, M4)
  const fest = reviewerFestlegen(start, ['x1', 'r1'])
  expect(fest.reviewer).toEqual(['r1'])
  expect(reviewerFestlegen(fest, ['x1', 'r1', 'y'])).toBe(fest)
  expect(andereAgenten(['r1'], fest)).toBe(false)
  expect(andereAgenten(['r1', 'x1'], fest)).toBe(true)
  // the reviewer finished before its notification was read, another agent runs: that one holds
  expect(andereAgenten(['y'], fest)).toBe(true)
  expect(andereAgenten(['a'], null)).toBe(true)
  expect(andereAgenten([], null)).toBe(false)
  // over: its table, its reviewer gone, or none started
  expect(hintergrundVorbei('| Finding | Result |\n|---|---|', ['r1'], fest)).toBe(true)
  expect(hintergrundVorbei('Stage 5 goes on.', ['y'], fest)).toBe(true)
  expect(hintergrundVorbei('Stage 5 goes on.', ['r1', 'y'], fest)).toBe(false)
  expect(hintergrundVorbei('One line.', ['x1'], reviewerFestlegen(start, ['x1']))).toBe(true)
  expect(hintergrundVorbei('One line.', [], start)).toBe(true)
  // with the reviewer excepted a Next hint and the compaction go on, as without any agent
  expect(autoSchritte(lage(WEITER, { agentenLaufen: andereAgenten(['r1'], fest) })).schritte.map(s => s.art)).toEqual(['modell'])
  expect(autoSchritte(lage(COMPACT, { agentenLaufen: andereAgenten(['r1'], fest), vorher: VORHER })).schritte.map(s => s.art)).toEqual(['compact'])
  expect(autoSchritte(lage(COMPACT, { agentenLaufen: andereAgenten(['r1', 'y'], fest) })).wartet).toBe('agenten')
  // M2: another agent at work when the recommendation comes: the review starts, the compaction waits
  expect(autoSchritte(lage(`${PARALLEL}\n${COMPACT}`, { agentenLaufen: true }))).toEqual({
    schritte: [{ art: 'review', stand: nachAntwort(null, `${PARALLEL}\n${COMPACT}`), befehl: ORDER_PARALLEL_EN }],
    wartet: 'agenten',
  })
})

test('parallel review: the field counts inside the block only', () => {
  expect(reviewInfo(`Parallel: Yes, stage 5 could run beside it.\n\n${REVIEW.replace('- Commits:', '- Parallel: No\n- Commits:')}`)?.parallel).toBe(false)
  expect(reviewInfo(`${REVIEW}\n\n- Parallel: Yes`)?.parallel).toBe(false)
})

test('the pause switch: kind, start and account read from the store; a value of an older panel is a pause for the internet', () => {
  expect(pauseWert({ an: true, seit: 1 })).toEqual({ an: true, art: 'netz', seit: 1, konto: null, datei: null })
  expect(pauseWert({ an: true, seit: 1, art: 'konto', konto: ' c\n', datei: 'C:/u/.claude-accounts/current' })).toEqual({ an: true, art: 'konto', seit: 1, konto: 'c', datei: 'C:/u/.claude-accounts/current' })
  expect(pauseWert({ an: true, art: 'konto', konto: '  ' })).toEqual({ an: true, art: 'konto', seit: null, konto: null, datei: null })
  expect(pauseWert({ an: 'yes', art: 'other' })).toEqual({ an: false, art: 'netz', seit: null, konto: null, datei: null })
  expect(pauseWert(undefined)).toEqual({ an: false, art: 'netz', seit: null, konto: null, datei: null })
  // the machine switch (2026-12-15); a start that is no positive number reads as unknown
  expect(pauseWert({ an: true, seit: 1_700_000_000_000, art: 'rechner' })).toEqual({ an: true, art: 'rechner', seit: 1_700_000_000_000, konto: null, datei: null })
  expect(pauseWert({ an: true, seit: 0, art: 'rechner' }).seit).toBeNull()
  expect(pauseWert({ an: true, seit: '5', art: 'rechner' }).seit).toBeNull()
})

test('machine switch: the file key out of the tab title', () => {
  expect(uebergabeSchluessel('„4“')).toBe('4')
  expect(uebergabeSchluessel('Controller')).toBe('controller')
  expect(uebergabeSchluessel('Übergabe Prüfrunde')).toBe('übergabe-prüfrunde')
  expect(uebergabeSchluessel('Straße: M4 / HVQuadrat!')).toBe('straße-m4-hvquadrat')
  expect(uebergabeSchluessel('  --a--  b-- ')).toBe('a-b')
  expect(uebergabeSchluessel('„“')).toBeNull()
  expect(uebergabeSchluessel('')).toBeNull()
  expect(uebergabeSchluessel(null)).toBeNull()
})

test('machine switch: the handover files of a folder are *.md without README.md, in name order', () => {
  expect(uebergabeDateien(['controller.md', 'README.md', '4.md', 'notiz.txt', '2.MD', 'readme.md'])).toEqual(['2.MD', '4.md', 'controller.md'])
  expect(uebergabeDateien([])).toEqual([])
})

test('machine switch: which handover a chat gets', () => {
  const jetzt = 10_000_000
  const min = 60_000
  const dateien = ['1.md', '4.md', 'controller.md']
  // the title's file, free
  expect(uebergabeWaehlen(dateien, '4', {}, 'aaaaaaaa', jetzt)).toEqual({ datei: '4.md', grund: 'titel' })
  // the title's file, held by this very chat: still its own
  expect(uebergabeWaehlen(dateien, '4', { '4.md': { sitzung: 'aaaaaaaa', at: jetzt - 5 * min } }, 'aaaaaaaa', jetzt)).toEqual({ datei: '4.md', grund: 'titel' })
  // held by another chat for less than 60 minutes: taken
  expect(uebergabeWaehlen(dateien, '4', { '4.md': { sitzung: 'bbbbbbbb', at: jetzt - 59 * min } }, 'aaaaaaaa', jetzt)).toEqual({ datei: null, grund: 'belegt' })
  // a claim older than 60 minutes lapsed
  expect(uebergabeWaehlen(dateien, '4', { '4.md': { sitzung: 'bbbbbbbb', at: jetzt - 61 * min } }, 'aaaaaaaa', jetzt)).toEqual({ datei: '4.md', grund: 'titel' })
  // no title: the first free one in name order, skipping the held ones
  expect(uebergabeWaehlen(dateien, null, { '1.md': { sitzung: 'bbbbbbbb', at: jetzt - min } }, 'aaaaaaaa', jetzt)).toEqual({ datei: '4.md', grund: 'frei' })
  // a title without a file: the first free one
  expect(uebergabeWaehlen(dateien, 'unbekannt', {}, 'aaaaaaaa', jetzt)).toEqual({ datei: '1.md', grund: 'frei' })
  // all held by others
  const alle = Object.fromEntries(dateien.map(d => [d, { sitzung: 'bbbbbbbb', at: jetzt - min }]))
  expect(uebergabeWaehlen(dateien, null, alle, 'aaaaaaaa', jetzt)).toEqual({ datei: null, grund: 'belegt' })
  // none at all
  expect(uebergabeWaehlen([], '4', {}, 'aaaaaaaa', jetzt)).toEqual({ datei: null, grund: 'keine' })
})

test('machine switch: the claim keeps the live ones and drops the lapsed; a store value of another shape reads as none', () => {
  const jetzt = 10_000_000
  const neu = uebergabeBelegen({ 'alt.md': { sitzung: 'x', at: jetzt - 61 * 60_000 }, 'frisch.md': { sitzung: 'y', at: jetzt - 1000 } }, '4.md', 'aaaaaaaa', jetzt)
  expect(neu).toEqual({ 'frisch.md': { sitzung: 'y', at: jetzt - 1000 }, '4.md': { sitzung: 'aaaaaaaa', at: jetzt } })
  expect(uebergabeBelegtAus({ 'a.md': { sitzung: 'x', at: 5 }, 'b.md': { sitzung: 1 }, 'c.md': null })).toEqual({ 'a.md': { sitzung: 'x', at: 5 } })
  expect(uebergabeBelegtAus('x')).toEqual({})
  expect(uebergabeBelegtAus(null)).toEqual({})
})

test('machine switch: a pause counts as "the person is back" only when it is old enough', () => {
  const jetzt = 100_000_000
  const min = 60_000
  const rechner = (vor: number | null) => ({ an: true, art: 'rechner', seit: vor === null ? null : jetzt - vor * min })
  expect(rechnerPauseAlt(rechner(59), jetzt)).toBe(false)
  expect(rechnerPauseAlt(rechner(61), jetzt)).toBe(true)
  expect(rechnerPauseAlt(rechner(null), jetzt)).toBe(false)
  expect(rechnerPauseAlt({ an: true, art: 'konto', seit: jetzt - 120 * min }, jetzt)).toBe(false)
  expect(rechnerPauseAlt({ an: false, art: 'rechner', seit: jetzt - 120 * min }, jetzt)).toBe(false)
})

test('machine switch: the file name carries the chat (key and 8 characters of its id); the key of a file is read back without them', () => {
  expect(uebergabeDateiname('„4“', 'a1b2c3d4')).toBe('4-a1b2c3d4.md')
  expect(uebergabeDateiname('Straße: M4', 'a1b2c3d4')).toBe('straße-m4-a1b2c3d4.md')
  // no title: the id alone; two chats of one title get two files
  expect(uebergabeDateiname(null, 'a1b2c3d4')).toBe('a1b2c3d4.md')
  expect(uebergabeDateiname('Review', 'aaaaaaaa')).not.toBe(uebergabeDateiname('Review', 'bbbbbbbb'))
  expect(uebergabeBasis('4-a1b2c3d4.md')).toBe('4')
  expect(uebergabeBasis('straße-m4-a1b2c3d4.md')).toBe('straße-m4')
  expect(uebergabeBasis('4.md')).toBe('4')
  expect(uebergabeBasis('a1b2c3d4.md')).toBe('a1b2c3d4')
  // the name never is a Windows device name: the id always follows the key
  expect(uebergabeDateiname('CON', 'a1b2c3d4')).toBe('con-a1b2c3d4.md')
  // the id: its own first 8 characters when hex, a stable hash of anything else, none without
  expect(uebergabeId8('A1B2C3D4-0000-4000-8000-123456789abc')).toBe('a1b2c3d4')
  expect(uebergabeId8('s-1')).toMatch(/^[0-9a-f]{8}$/)
  expect(uebergabeId8('s-1')).toBe(uebergabeId8('s-1'))
  expect(uebergabeId8('s-1')).not.toBe(uebergabeId8('s-2'))
  expect(uebergabeId8('')).toBeNull()
})

test('machine switch: a title takes the files of its key; of several the first free one; a decomposed umlaut is the same key', () => {
  const jetzt = 100_000_000
  const min = 60_000
  const dateien = ['review-aaaaaaaa.md', 'review-bbbbbbbb.md', 'review-extra-cccccccc.md', 'x-dddddddd.md']
  expect(uebergabeWaehlen(dateien, 'review', {}, 's1', jetzt)).toEqual({ datei: 'review-aaaaaaaa.md', grund: 'titel' })
  // the first is held by another chat: the second one is this chat's
  const erste = { 'review-aaaaaaaa.md': { sitzung: 's2', at: jetzt - min } }
  expect(uebergabeWaehlen(dateien, 'review', erste, 's1', jetzt)).toEqual({ datei: 'review-bbbbbbbb.md', grund: 'titel' })
  // both held: told, and no file of another title instead
  const beide = { ...erste, 'review-bbbbbbbb.md': { sitzung: 's3', at: jetzt - min } }
  expect(uebergabeWaehlen(dateien, 'review', beide, 's1', jetzt)).toEqual({ datei: null, grund: 'belegt' })
  // "review" is not the key of "review-extra"
  expect(uebergabeWaehlen(['review-extra-cccccccc.md'], 'review', {}, 's1', jetzt)).toEqual({ datei: 'review-extra-cccccccc.md', grund: 'frei' })
  // an umlaut typed as a base letter and a combining mark is the same key
  expect(uebergabeSchluessel('Pru\u0308fung')).toBe(uebergabeSchluessel('Prüfung'))
})

test('machine switch: a claim is taken back only where it is this chat\'s own', () => {
  const b = { 'a.md': { sitzung: 'x', at: 5 }, 'b.md': { sitzung: 'y', at: 6 } }
  expect(uebergabeBelegtZurueck(b, 'a.md', 'x')).toEqual({ 'b.md': { sitzung: 'y', at: 6 } })
  // a foreign claim, or none, stays as it is (null: nothing to write)
  expect(uebergabeBelegtZurueck(b, 'a.md', 'y')).toBeNull()
  expect(uebergabeBelegtZurueck(b, 'c.md', 'x')).toBeNull()
  // the input is not changed
  expect(Object.keys(b)).toEqual(['a.md', 'b.md'])
})

test('machine switch: the role line is read as models write it (list item, quote, bold, backticks), names in NFC', () => {
  const arbeiter = { rolle: 'arbeiter', name: 'M4', teamName: null }
  expect(uebergabeRolle('- Panel-Rolle: arbeiter „M4“')).toEqual(arbeiter)
  expect(uebergabeRolle('> Panel-Rolle: arbeiter „M4“')).toEqual(arbeiter)
  expect(uebergabeRolle('**Panel-Rolle:** arbeiter „M4“')).toEqual(arbeiter)
  expect(uebergabeRolle('`Panel-Rolle: arbeiter „M4“`')).toEqual(arbeiter)
  expect(uebergabeRolle('  * `Panel-Rolle: controller`')).toEqual({ rolle: 'controller', name: null, teamName: null })
  expect(uebergabeRolle('Panel-Rolle: controller**')).toEqual({ rolle: 'controller', name: null, teamName: null })
  // still only at the start of a line
  expect(uebergabeRolle('Aufgabe - Panel-Rolle: controller')).toBeNull()
  // a name typed with a combining mark is the precomposed one
  expect(uebergabeRolle('Panel-Rolle: arbeiter „Pru\u0308fung“')?.name).toBe('Prüfung')
})

test('machine switch: the role line of a handover file, written and read', () => {
  expect(uebergabeRolle('# Übergabe 4\nPanel-Rolle: controller\n\nAufgabe: …')).toEqual({ rolle: 'controller', name: null, teamName: null })
  expect(uebergabeRolle('# Übergabe 4\nPanel-Rolle: arbeiter „4“\n')).toEqual({ rolle: 'arbeiter', name: '4', teamName: null })
  expect(uebergabeRolle('Panel-Rolle: Arbeiter "M4 Import"')).toEqual({ rolle: 'arbeiter', name: 'M4 Import', teamName: null })
  expect(uebergabeRolle('Panel-Rolle: arbeiter\r\nrest')).toEqual({ rolle: 'arbeiter', name: null, teamName: null })
  expect(uebergabeRolle('# Übergabe 4\nAufgabe: Panel-Rolle: controller')).toBeNull()
  expect(uebergabeRolle('# Übergabe ohne Rolle')).toBeNull()
  expect(uebergabeRolle('Panel-Rolle: chef')).toBeNull()
  // what the order asks for reads back as the same role
  expect(uebergabeRolle(rolleZeile({ rolle: 'arbeiter', name: 'M4', teamName: null }))).toEqual({ rolle: 'arbeiter', name: 'M4', teamName: null })
  expect(uebergabeRolle(rolleZeile({ rolle: 'controller', name: null, teamName: null }))?.rolle).toBe('controller')
  expect(rolleZeile(null)).toBe('')
})

test('machine switch: the order names the file and the role, and is recognised by its start in both languages', () => {
  const de = DE.rechnerBefehl('.claude/uebergabe/4.md', 'Panel-Rolle: arbeiter „4“')
  expect(de).toContain('.claude/uebergabe/4.md')
  expect(de).toContain('Panel-Rolle: arbeiter „4“')
  expect(DE.rechnerBefehl('x.md', '')).not.toContain('Panel-Rolle')
  expect(istRechnerBefehl(de)).toBe(true)
  expect(istRechnerBefehl(EN.rechnerBefehl('x.md', ''))).toBe(true)
  expect(istRechnerBefehl(DE.kontoBefehl)).toBe(false)
  expect(DE.rechnerWeiter('.claude/uebergabe/4.md', '4')).toContain('.claude/uebergabe/4.md')
  // the stand has to have arrived: fetch first, then the status against origin
  expect(DE.rechnerWeiter('x.md', '4')).toMatch(/git fetch.*git status -sb/)
  expect(EN.rechnerWeiter('x.md', '4')).toMatch(/git fetch.*git status -sb/)
})

test('textDerRunde: alle Texte des Turns, nicht der vorherigen Runde, Tool-Ergebnisse stören nicht', () => {
  const runde = [
    { role: 'user', text: 'old prompt' },
    { role: 'assistant', text: 'old answer' },
    { role: 'user', text: 'go' },
    { role: 'assistant', text: 'WORKER ORDER → 1 · Sonnet high' },
    { role: 'user', text: '', toolResults: [{}] },
    { role: 'assistant', text: 'closing text' },
  ]
  expect(textDerRunde(runde)).toBe('WORKER ORDER → 1 · Sonnet high\nclosing text')
  expect(textDerRunde([])).toBe('')
})

// ── Einstellungsfenster und Haiku (0.19.0, plan docs/plans/2026-12-21-einstellungen-und-haiku.md) ─────────────

test('Haiku: a **Next:** hint to Haiku is read, the name is spelled right', () => {
  const w = modellAus('**Next:** `/model` → Haiku, Effort medium. Mechanical.')
  expect(w).toMatchObject({ modell: 'haiku', effort: 'medium' })
  expect(modellName('haiku')).toBe('Haiku')
  expect(umsetzBefehl(w!)).toContain('Haiku medium')
  expect(modellAus('**Next:** `/model` → Gpt, Effort high.')).toBe(null)
})

test('the prompt line carries the settings sentence only while a switch is on; all off it is the old line, character for character', () => {
  const alt = kontextZeile({ modell: 'sonnet', effort: 'high' })
  const aus = { haiku: false, sonnetXhigh: false, at: 1 }
  expect(kontextZeile({ modell: 'sonnet', effort: 'high' }, aus)).toBe(alt)
  expect(kontextZeile({ modell: 'sonnet', effort: 'high' }, null)).toBe(alt)
  expect(kontextZeile(null, aus)).toBe(kontextZeile(null))
  expect(kontextZeile({ modell: 'sonnet', effort: 'high' }, { ...aus, haiku: true })).toBe(`${alt} Settings: Haiku on.`)
  expect(kontextZeile({ modell: 'sonnet', effort: 'high' }, { ...aus, sonnetXhigh: true })).toBe(`${alt} Settings: Sonnet xhigh on.`)
  expect(einstellungsSatz({ haiku: true, sonnetXhigh: true, at: 1 })).toBe(' Settings: Haiku on, Sonnet xhigh on.')
})

test('einstellungenAus: broken or foreign store values count as off', () => {
  const aus = { haiku: false, sonnetXhigh: false, at: 0 }
  for (const x of [undefined, null, 'ja', 7, [], { haiku: 'true' }, { haiku: 1, sonnetXhigh: 'x' }]) expect(einstellungenAus(x)).toEqual(aus)
  expect(einstellungenAus({ haiku: true, sonnetXhigh: false, at: 5 })).toEqual({ haiku: true, sonnetXhigh: false, at: 5 })
  expect(einstellungenAus({ haiku: true, at: Infinity })).toEqual({ haiku: true, sonnetXhigh: false, at: 0 })
})

test('haikuProtokollNeu: at most 50 entries, the oldest drop, junk in the store starts over', () => {
  const e = (at: number) => ({ at, titel: 't', ordner: 'o', kern: 'k', art: '' })
  let liste: unknown = undefined
  for (let i = 0; i < HAIKU_PROTOKOLL_MAX + 5; i++) liste = haikuProtokollNeu(liste, e(i))
  expect(liste).toHaveLength(HAIKU_PROTOKOLL_MAX)
  expect((liste as { at: number }[])[0]?.at).toBe(5)
  expect(haikuProtokollNeu('kaputt', e(1))).toEqual([e(1)])
  expect(haikuProtokollAus([e(1), null, { at: 'x', kern: 'k' }, 3, e(2)])).toEqual([e(1), e(2)])
  // every field is drawn: an object or an endless time would break the window (review 9e4af7e, L4)
  expect(haikuProtokollAus([{ ...e(3), titel: { x: 1 } }, { ...e(4), at: Infinity }, { ...e(5), art: undefined }, e(6)])).toEqual([e(6)])
})

// Review 9e4af7e, M1: Sonnet high → Haiku saves Sonnet as "before"; Haiku's escalation block must reach Opus, not Sonnet.
test('an escalation from below Opus rank goes to Opus xhigh, from Opus or Fable back to that model', () => {
  const eskalation = 'OPUS ESCALATION RECOMMENDED\n- Problem: x'
  expect(autoSchritte(lage(eskalation, { vorher: { modell: 'claude-sonnet-5-5', effort: 'high' } })).schritte[0]).toEqual({ art: 'zurueck', auf: { modell: 'opus', effort: 'xhigh' } })
  expect(autoSchritte(lage(eskalation, { vorher: VORHER })).schritte[0]).toEqual({ art: 'zurueck', auf: VORHER })
})

// Review 9e4af7e, L8: the one changed branch of the switch chain.
test('a refused /effort on Haiku keeps the switch and sends the order; on Sonnet it still stops it', async () => {
  const haiku = autoAttrappe({ effortFehler: 'effort not supported' })
  await modellWechseln(haiku.$, modellAus('**Next:** `/model` → Haiku, Effort medium. Mechanical.')!, undefined, { modell: 'claude-sonnet-5-5', effort: 'high' })
  expect(haiku.schritte.slice(0, 2)).toEqual([{ command: 'model', args: 'haiku' }, { command: 'effort', args: 'medium' }])
  expect(haiku.schritte.at(-1)).toHaveProperty('submit')
  expect(haiku.toasts.join()).toContain('Effort not set: medium')

  const sonnet = autoAttrappe({ effortFehler: 'effort not supported' })
  await modellWechseln(sonnet.$, modellAus('**Next:** `/model` → Sonnet, Effort medium. Mechanical.')!, undefined, { modell: 'claude-opus-5-5', effort: 'xhigh' })
  expect(sonnet.schritte.some(s => typeof s === 'object' && s !== null && 'submit' in s)).toBe(false)
})

// 2026-12-10 (Phil): ⇄ only where the user setting does not switch it off.
test('⇄ shows unless env MAY_KIT_KONTOWECHSEL says aus or off', () => {
  expect(kontoKnopfAn(undefined)).toBe(true)
  expect(kontoKnopfAn({})).toBe(true)
  expect(kontoKnopfAn({ MAY_KIT_KONTOWECHSEL: 'an' })).toBe(true)
  expect(kontoKnopfAn({ MAY_KIT_KONTOWECHSEL: 'aus' })).toBe(false)
  expect(kontoKnopfAn({ MAY_KIT_KONTOWECHSEL: ' Off ' })).toBe(false)
  expect(kontoKnopfAn({ MAY_KIT_KONTOWECHSEL: 0 })).toBe(true)
})

// ── Markerparser (Stufe 2 des Plans 2026-12-21-stufe-1-2): ein Marker zählt dort, wo der Stil ihn setzt ──

const F = '```'
const bl = (...zeilen: string[]) => zeilen.join('\n')

test('gliedern: frei, Zaunkopf, Zaunzeilen, Zitat; ~~~ und längere Zäune; ein offener Zaun läuft bis zum Ende', () => {
  const z = gliedern(bl('frei', '> zitat', F + 'bash', '', 'kopf', 'innen', F, '~~~~', 'a', '~~~', 'b', '~~~~', 'danach', F, 'offen'))
  expect(z.map(l => l.art)).toEqual(['frei', 'zitat', 'zaun', 'innen', 'kopf', 'innen', 'zaun', 'zaun', 'kopf', 'innen', 'innen', 'zaun', 'frei', 'zaun', 'kopf'])
  expect(z[4]).toEqual({ t: 'kopf', art: 'kopf', block: 1 })
  // ein Zitat mit bis zu drei Leerzeichen davor, vier Leerzeichen sind Code im Einzug und kein Zitat
  expect(gliedern('   > a')[0]!.art).toBe('zitat')
  expect(gliedern('    > a')[0]!.art).toBe('frei')
})

test('Wechselhinweis: zählt frei am Zeilenanfang mit Modell, nicht in Zaun, Zitat, Prosa oder als Listenpunkt', () => {
  const hinweis = '**Next:** `/model` → Sonnet, Effort high. Grund.'
  expect(modellAus(hinweis)?.modell).toBe('sonnet')
  expect(modellAus(bl(F, hinweis, F))).toBeNull()
  expect(modellAus(bl('> ' + hinweis))).toBeNull()
  expect(modellAus('Der Stil nennt ' + hinweis)).toBeNull()
  expect(modellAus('- ' + hinweis)).toBeNull()
  // ohne Modell auf derselben Zeile ist es kein Wechsel
  expect(modellAus(bl('**Next:** zuerst `/compact`.', 'danach `/model` → Sonnet'))).toBeNull()
  // ein Beispiel im Fließtext davor verdeckt den echten Hinweis nicht mehr
  expect(modellAus(bl('Siehe die Zeile **Next:** `/model` → Haiku, Effort low im Stil.', '', hinweis))?.modell).toBe('sonnet')
})

test('Wechselhinweis: bei mehreren gewinnt der letzte', () => {
  const w = modellAus(bl('**Next:** `/model` → Haiku, Effort low. a', '', '**Next:** `/model` → Opus, Effort xhigh. b'))
  expect(w?.modell).toBe('opus')
  expect(w?.effort).toBe('xhigh')
})

test('Plan und Planung zählen nur in den freien Zeilen des Hinweises, Plan nur mit Pfad in derselben Zeile', () => {
  const kopf = '**Next:** `/model` → Opus, Effort xhigh. Offen.'
  expect(modellAus(bl(kopf, 'Plan: docs/plans/a.md · then Opus review'))?.plan).toBe('docs/plans/a.md')
  expect(modellAus(bl(kopf, 'Plan:', 'docs/plans/a.md'))?.plan).toBeNull()
  expect(modellAus(bl(kopf, 'Phase: planning'))?.planung).toBe(true)
  // eine Planungszeile nach einer Leerzeile oder im Zaun gehört nicht zum Hinweis
  expect(modellAus(bl(kopf, '', 'Phase: planning'))?.planung).toBe(false)
  expect(modellAus(bl(kopf, F, 'Plan: docs/plans/b.md', 'Phase: planning', F))).toMatchObject({ plan: null, planung: false })
  // ein früheres "Plan:" in Prosa vor dem Hinweis zählt nicht
  expect(modellAus(bl('Plan: docs/plans/alt.md', '', kopf))?.plan).toBeNull()
  expect(modellAus(bl(kopf, 'Phase: planning done'))?.planung).toBe(false)
})

test('Effort: mit Doppelpunkt gelesen, ersatzweise die Stufe hinter dem Modell, max und fehlend fallen still auf high', () => {
  expect(modellAus('**Next:** `/model` → Sonnet, Effort: medium. x')?.effort).toBe('medium')
  expect(modellAus('**Next:** `/model` → Sonnet high. x')?.effort).toBe('high')
  expect(modellAus('**Next:** `/model` → Haiku low. x')?.effort).toBe('low')
  // das Wort Effort hat Vorrang vor der Stufe hinter dem Modell
  expect(modellAus('**Next:** `/model` → Sonnet medium, Effort xhigh. x')?.effort).toBe('xhigh')
  expect(modellAus('**Next:** `/model` → Opus, Effort max. x')?.effort).toBe('high')
  expect(modellAus('**Next:** `/model` → Opus. x')?.effort).toBe('high')
})

test('Compact-Befehl: Zaunkopf hinter dem Hinweis; eine /compact-Zeile in Prosa davor oder ein Beispiel-Zaun nach einem Wort davor zählt nicht', () => {
  const cmd = '/compact Weiter mit Stufe 3; Basis plan.md'
  const hinweis = bl('**Compact now:** Stufe 2 fertig.', '', F, cmd, F)
  expect(compactAus(hinweis)).toBe(cmd)
  // in Prosa vor dem Hinweis genannt, dahinter der echte Befehl
  expect(compactAus(bl('Der Befehl lautet', '/compact Beispiel nur', '', hinweis))).toBe(cmd)
  // ohne Hinweis kein Befehl
  expect(compactAus(bl(F, cmd, F))).toBeNull()
  // der Hinweis im Zaun oder im Zitat ist ein Beispiel
  expect(compactAus(bl(F, '**Compact now:** x', cmd, F))).toBeNull()
  expect(compactAus(bl('> **Compact now:** x', F, cmd, F))).toBeNull()
  // eine freie Zeile gilt ersatzweise, der Zaunkopf geht vor
  expect(compactAus(bl('**Compact now:** x', cmd))).toBe(cmd)
  expect(compactAus(bl('**Compact now:** x', '/compact frei', F, cmd, F))).toBe(cmd)
  // Wechselhinweis nach dem Compact-Hinweis, der Befehl steht hinter dem ersten
  expect(compactAus(bl('**Compact now:** x', F, cmd, F, '', '**Next:** `/model` → Sonnet, Effort high. y'))).toBe(cmd)
})

test('Eskalation: der Marker allein auf der Zeile, frei oder als Zaunkopf; sonst ein Beispiel', () => {
  expect(eskaliert(bl('OPUS ESCALATION RECOMMENDED', '- Problem: x'))).toBe(true)
  expect(eskaliert(bl(F, 'OPUS ESCALATION RECOMMENDED', '- Problem: x', F))).toBe(true)
  expect(eskaliert(bl(F, 'beispiel', 'OPUS ESCALATION RECOMMENDED', F))).toBe(false)
  expect(eskaliert('Schreib OPUS ESCALATION RECOMMENDED, wenn der Plan nicht reicht.')).toBe(false)
  expect(eskaliert('**OPUS ESCALATION RECOMMENDED**')).toBe(false)
  expect(eskaliert('> OPUS ESCALATION RECOMMENDED')).toBe(false)
})

test('Review-Block: Felder nur im Block, fette Feldnamen, große SHAs klein, bei mehreren der letzte', () => {
  const block = (commits: string) => bl('REVIEW RECOMMENDATION', '- Opus review recommended: Yes', '- Model / Effort: Opus / high', '- Parallel: No', '- Commits: ' + commits)
  expect(reviewInfo(bl(F, block('abc1234 DEF5678'), F))?.shas).toEqual(['abc1234', 'def5678'])
  // fette Feldnamen
  expect(reviewInfo(bl('REVIEW RECOMMENDATION', '- **Opus review recommended:** Yes', '- **Commits:** abc1234'))?.shas).toEqual(['abc1234'])
  // eine Commits-Zeile in Prosa vor dem Block oder im Compact-Befehl danach ist keine
  expect(reviewInfo(bl('Commits: 1111111 stehen unten.', '', block('abc1234')))?.shas).toEqual(['abc1234'])
  // ohne Commits-Zeile im Block liest der Parser keine aus dem Compact-Befehl danach (der alte nahm die erste Zeile der ganzen Antwort)
  expect(reviewInfo(bl('REVIEW RECOMMENDATION', '- Opus review recommended: Yes', '', '/compact Commits: 2222222'))).toBeNull()
  expect(reviewInfo(bl(block('abc1234'), '', '/compact Commits: 2222222'))?.shas).toEqual(['abc1234'])
  // eine Migrationsnummer in einer Prosa-Zeile "Commits:" vor dem Block ist kein SHA
  expect(reviewInfo(bl('Commits: Migration 20261210132000 steht aus.', '', block('abc1234')))?.shas).toEqual(['abc1234'])
  // Windows-Zeilenenden ändern nichts
  expect(reviewInfo(bl(F, block('abc1234'), F).replace(/\n/g, '\r\n'))?.shas).toEqual(['abc1234'])
  // das Beispiel im Zaun mitten im Text zählt nicht, wenn der Marker nicht am Kopf steht
  expect(reviewInfo(bl(F, 'siehe unten', block('abc1234'), F))).toBeNull()
  // der letzte Block gewinnt
  expect(reviewInfo(bl(block('aaaaaaa'), '', 'Danach neu:', '', block('bbbbbbb')))?.shas).toEqual(['bbbbbbb'])
  // ein Zitat ist ein Beispiel
  expect(reviewInfo(bl('> REVIEW RECOMMENDATION', '> - Opus review recommended: Yes', '> - Commits: abc1234'))).toBeNull()
  // frei zählen die Felder bis zur ersten Leerzeile; Parallel hinter der Leerzeile gehört nicht dazu
  expect(reviewInfo(bl(block('abc1234'), '', 'Parallel: Yes'))?.parallel).toBe(false)
  expect(reviewInfo(bl('REVIEW RECOMMENDATION', '- Opus review recommended: Yes', '- Parallel: Yes', '- Commits: abc1234'))?.parallel).toBe(true)
})

test('gliedern: eine Zeile mit Backticks im Info-Text ist Inline-Code und kein Zaun (sie verschluckt den Rest nicht)', () => {
  const text = bl(F + 'bash' + F + ' ist Inline-Code am Zeilenanfang.', '', '**Compact now:** fertig.', '', F, '/compact Weiter', F)
  expect(gliedern(text)[0]!.art).toBe('frei')
  expect(compactAus(text)).toBe('/compact Weiter')
  expect(hinweisArt(text)).toBe('compact')
  expect(gliedern(F + 'bash')[0]!.art).toBe('zaun')
})

test('Ergebnistabelle: der Kopf frei am Zeilenanfang; im Fließtext, im Zaun oder im Zitat nicht', () => {
  expect(meldetReview(bl('7 Befunde', '| Finding | Result |', '|---|---|'))).toBe(true)
  expect(meldetReview(bl('| Befund | Ergebnis |', '|---|---|'))).toBe(true)
  expect(meldetReview('Die Tabelle | Finding | Result | steht unten.')).toBe(false)
  expect(meldetReview(bl(F, '| Finding | Result |', F))).toBe(false)
  expect(meldetReview('> | Finding | Result |')).toBe(false)
})

test('hinweisArt: Reihenfolge Eskalation, Wechsel, Review, Compact; ein Beispiel im Zaun trägt keinen Hinweis', () => {
  expect(hinweisArt(bl('OPUS ESCALATION RECOMMENDED', '', '**Next:** `/model` → Opus, Effort xhigh. x'))).toBe('eskalation')
  expect(hinweisArt('**Next:** `/model` → Opus, Effort xhigh. x')).toBe('next')
  expect(hinweisArt(bl('REVIEW RECOMMENDATION', '- Opus review recommended: Yes', '- Commits: abc1234'))).toBe('review')
  // Review ohne Commits zählt weiter als Review, mit "No" nicht
  expect(hinweisArt(bl('REVIEW RECOMMENDATION', '- Opus review recommended: Yes'))).toBe('review')
  expect(hinweisArt(bl('REVIEW RECOMMENDATION', '- Opus review recommended: No'))).toBeNull()
  expect(hinweisArt('**Compact now:** fertig.')).toBe('compact')
  expect(hinweisArt('Das Muster heißt **Compact now:** und kommt ans Ende.')).toBeNull()
  expect(hinweisArt(bl(F, '**Compact now:** x', F))).toBeNull()
})

test('traegtHinweis: Wechselhinweis (mit oder ohne Modell), Compact-Hinweis, Review-Block und Ergebnistabelle, nur wo sie zählen', () => {
  expect(traegtHinweis('**Next:** zuerst `/compact`.')).toBe(true)
  expect(traegtHinweis('**Compact now:** x')).toBe(true)
  expect(traegtHinweis(bl('REVIEW RECOMMENDATION', '- Opus review recommended: Yes'))).toBe(true)
  expect(traegtHinweis(bl('| Finding | Result |', '|---|---|'))).toBe(true)
  expect(traegtHinweis('Der Hinweis **Next:** steht im Stil.')).toBe(false)
  expect(traegtHinweis(bl(F, '**Next:** x', F))).toBe(false)
  expect(traegtHinweis('Fertig.')).toBe(false)
})

test('rolleVonPerson (C7): nur Tippen der Person setzt eine Team-Rolle, nicht eine unklare oder fehlende Herkunft', () => {
  for (const kind of ['composer', 'bridge', 'slack-ping', 'sdk']) expect(rolleVonPerson({ origin: { kind } })).toBe(true)
  for (const kind of ['unclassified', 'plugin', 'peer', 'task-notification']) expect(rolleVonPerson({ origin: { kind } })).toBe(false)
  expect(rolleVonPerson({})).toBe(false)
  expect(rolleVonPerson({ isMeta: true, origin: { kind: 'composer' } })).toBe(false)
  // the looser reading stays for everything else
  expect(vonPerson({ origin: { kind: 'unclassified' } })).toBe(true)
})

test('Hover-Texte höchstens 200 Zeichen (C11)', () => {
  for (const sprache of ['de', 'en'] as const) {
    const t = TEXTE[sprache]
    const zu = (name: string, wert: unknown) => {
      const text = typeof wert === 'function' ? (wert as (...a: unknown[]) => unknown)('Opus high', true, 'docs/plans/2026-12-21-x.md', false, 3) : wert
      if (typeof text === 'string') expect(text.length, `${sprache} ${name}`).toBeLessThanOrEqual(200)
    }
    for (const [k, v] of Object.entries(t.tipp)) zu(`tipp.${k}`, v)
    for (const [k, v] of Object.entries(t)) if (k.startsWith('tipp') && k !== 'tipp') zu(k, v)
    zu('zweiController', t.zweiController)
    zu('tipp.zurueck(null)', t.tipp.zurueck(null))
    zu('tipp.modellMit', t.tipp.modellMit('Sonnet high', true, 'docs/plans/2026-12-21-restbefunde-team.md', false))
  }
})

test('beschaeftigtGilt and updateAufschub: a mark holds until its time, the pause goes first (A2)', async () => {
  expect(beschaeftigtGilt({ bis: JETZT + 1 }, JETZT)).toBe(true)
  expect(beschaeftigtGilt({ bis: JETZT }, JETZT)).toBe(false)
  expect(beschaeftigtGilt({ bis: 'morgen' }, JETZT)).toBe(false)
  expect(beschaeftigtGilt(undefined, JETZT)).toBe(false)
  expect(beschaeftigtGilt(null, JETZT)).toBe(false)
  expect(updateAufschub({ pause: true, fremdBeschaeftigt: 2 })).toBe('pause')
  expect(updateAufschub({ pause: false, fremdBeschaeftigt: 1 })).toBe('beschaeftigt')
  expect(updateAufschub({ pause: false, fremdBeschaeftigt: 0 })).toBe(null)
  // this chat's own held or waiting orders, or a step of its own: the reload after the pull would lose them
  expect(updateAufschub({ pause: false, fremdBeschaeftigt: 0, eigen: true })).toBe('beschaeftigt')
  expect(updateAufschub({ pause: true, fremdBeschaeftigt: 0, eigen: true })).toBe('pause')
  expect(updateAufschub({ pause: false, fremdBeschaeftigt: 0, eigen: false })).toBe(null)
})

test('the daily update waits during a pause and is asked again half an hour later (A2)', async () => {
  const a = updateAttrappe({}, { store: { pause: { an: true, seit: 1, art: 'netz' } } })
  expect(await aktualisieren(a.$, 'C:/kit', 'en', JETZT, 0)).toBe('aufschub-pause')
  expect(a.aufrufe.some(z => z.startsWith('git merge'))).toBe(false)
  expect(a.toasts).toEqual([])
  const geprueft = a.speicher.get('updateGeprueft') as { at: number }
  expect(geprueft.at).toBe(JETZT - UPDATE_ABSTAND_MS + 30 * 60_000)
  expect(updateFaellig(geprueft, JETZT + 29 * 60_000)).toBe(false)
  expect(updateFaellig(geprueft, JETZT + 30 * 60_000)).toBe(true)
})

test('another chat at work holds the update back; a mark that ran out and the own one do not (A2)', async () => {
  const fremd = updateAttrappe({}, { store: { 'beschaeftigt:s2': { bis: JETZT + 60_000 } } })
  expect(await aktualisieren(fremd.$, 'C:/kit', 'en', JETZT, 0)).toBe('aufschub-beschaeftigt')
  expect(fremd.aufrufe.some(z => z.startsWith('git merge'))).toBe(false)

  const alt = updateAttrappe({}, { store: { 'beschaeftigt:s2': { bis: JETZT - 1 } } })
  expect(await aktualisieren(alt.$, 'C:/kit', 'en', JETZT, 0)).toBe('aktualisiert')
  expect(alt.speicher.has('beschaeftigt:s2')).toBe(false)

  const eigen = updateAttrappe({}, { store: { 'beschaeftigt:s1': { bis: JETZT + 60_000 } } })
  expect(await aktualisieren(eigen.$, 'C:/kit', 'en', JETZT, 0)).toBe('aktualisiert')
})

test('the installer runs only from a clean main: another branch silently, local changes with a toast (A3)', async () => {
  const zweig = updateAttrappe({ 'git rev-parse --abbrev-ref': { exitCode: 0, stdout: 'dev\n' } })
  expect(await installerPruefen(zweig.$, 'C:/kit', 'en', JETZT, 0)).toBe('installer-branch')
  expect(zweig.aufrufe.some(z => z.startsWith('powershell'))).toBe(false)
  expect(zweig.toasts).toEqual([])

  const geaendert = updateAttrappe({ 'git status': { exitCode: 0, stdout: ' M install.ps1\n' } })
  expect(await installerPruefen(geaendert.$, 'C:/kit', 'en', JETZT, 0)).toBe('installer-aenderungen')
  expect(geaendert.aufrufe.some(z => z.startsWith('powershell'))).toBe(false)
  expect(geaendert.aufrufe).toContain('git status --porcelain --untracked-files=no -- install.ps1 set-user-settings.cjs tools/chrome-eintrag.cjs tools/chrome-geteilt.mjs')
  expect(geaendert.toasts).toEqual(['may-kit installer not run: local changes to install.ps1 or the files it runs'])
  // claimed as not done: tried again a day later, not at every start
  expect(geaendert.speicher.get('installiert')).toMatchObject({ ok: false, at: JETZT })

  const unlesbar = updateAttrappe({ 'git status': { exitCode: 128 } })
  expect(await installerPruefen(unlesbar.$, 'C:/kit', 'en', JETZT, 0)).toBe('unlesbar')
  expect(unlesbar.speicher.has('installiert')).toBe(false)
})

test('installerFaellig and installerEntscheidung (A3)', async () => {
  expect(installerFaellig(undefined, 'a', JETZT)).toBe(true)
  expect(installerFaellig({ stand: 'b', ok: true, at: JETZT }, 'a', JETZT)).toBe(true)
  expect(installerFaellig({ stand: 'a', ok: true, at: 0 }, 'a', JETZT)).toBe(false)
  expect(installerFaellig({ stand: 'a', ok: false, at: JETZT - 60_000 }, 'a', JETZT)).toBe(false)
  expect(installerFaellig({ stand: 'a', ok: false, at: JETZT - UPDATE_ABSTAND_MS }, 'a', JETZT)).toBe(true)
  const lage = { windows: true, branch: 'main', sauber: true }
  expect(installerEntscheidung(lage)).toBe('ausfuehren')
  expect(installerEntscheidung({ ...lage, windows: false, branch: 'dev' })).toBe('selbst')
  expect(installerEntscheidung({ ...lage, branch: 'dev', sauber: false })).toEqual({ grund: 'branch' })
  expect(installerEntscheidung({ ...lage, sauber: false })).toEqual({ grund: 'aenderungen' })
})

test('with versions the claim holds only if nobody wrote between read and write (A15)', async () => {
  const allein = updateAttrappe({}, { versioniert: true })
  expect(await aktualisieren(allein.$, 'C:/kit', 'en', JETZT, 0)).toBe('aktualisiert')
  const zweite = updateAttrappe({}, { versioniert: true, dazwischen: true })
  expect(await aktualisieren(zweite.$, 'C:/kit', 'en', JETZT, 0)).toBe('andere-session')
  expect(zweite.aufrufe).toEqual([])
  const installiert = updateAttrappe({}, { versioniert: true })
  expect(await installerPruefen(installiert.$, 'C:/kit', 'en', JETZT, 0)).toBe('installiert')
  const installiertDort = updateAttrappe({}, { versioniert: true, dazwischen: true })
  expect(await installerPruefen(installiertDort.$, 'C:/kit', 'en', JETZT, 0)).toBe('andere-session')
  expect(installiertDort.aufrufe.some(z => z.startsWith('powershell'))).toBe(false)
})

test('the review block may name Fable (R1)', async () => {
  const antwort = 'REVIEW RECOMMENDATION\n- Opus review recommended: Yes\n- Model / Effort: Fable / high\n- Commits: 1a2b3c4'
  expect(reviewInfo(antwort)).toMatchObject({ modell: 'Fable', effort: 'high' })
  expect(reviewAus(antwort)).toContain('Fable')
})
