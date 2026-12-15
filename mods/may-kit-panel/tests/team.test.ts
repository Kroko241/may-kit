import { expect, test } from 'claude-code/testing'

import {
  ANTWORT_HALTEN,
  annehmen,
  antwortAuf,
  auftraegeAus,
  auftraegeLesen,
  auftragHalten,
  auftragText,
  befehlAus,
  controllerVon,
  kernzeile,
  mitgliedAus,
  nameNorm,
  teamArgs,
  teamId,
  teamZeile,
  textHash,
  titelAus,
  wiederholt,
  zielWaehlen,
} from '../hooks/kern.ts'
import type { Befehl, Mitglied } from '../types'

const JETZT = Date.parse('2026-12-15T14:00:00')
const TEAM = teamId('C:\\Repo\\planner', null)

const mitglied = (teil: Partial<Mitglied>): Mitglied => ({
  sessionId: 's1',
  team: TEAM,
  rolle: 'arbeiter',
  name: '1',
  modell: 'sonnet',
  effort: 'high',
  ruht: true,
  frage: false,
  seit: JETZT - 600_000,
  lebt: JETZT - 10_000,
  ...teil,
})

const befehl = (teil: Partial<Befehl> = {}): Befehl => ({
  id: 'b1',
  team: TEAM,
  von: 'c1',
  vonName: 'Controller',
  an: 's1',
  modell: 'sonnet',
  effort: 'high',
  compact: false,
  text: 'Sag Hallo.',
  at: JETZT - 1000,
  ...teil,
})

const controller = mitglied({ sessionId: 'c1', rolle: 'controller', name: 'Controller' })

// ── auftraegeAus ────────────────────────────────────────────────────────────────────────────────

test('auftraegeAus: ein Block', () => {
  const a = ['Done.', 'WORKER ORDER → 1 · Sonnet high · compact', '```', 'Zeile eins', 'Zeile zwei', '```', 'Open: nichts'].join('\n')
  expect(auftraegeAus(a)).toEqual([{ ziel: '1', modell: 'sonnet', effort: 'high', compact: true, antwort: false, text: 'Zeile eins\nZeile zwei' }])
})

test('auftraegeAus: zwei Blöcke, einer mit -> und „2“', () => {
  const a = [
    'WORKER ORDER → 1 · Opus xhigh',
    '```',
    'A',
    '```',
    'Text dazwischen',
    'WORKER ORDER -> „2“ · Fable low',
    '```',
    'B',
    '```',
  ].join('\n')
  const r = auftraegeAus(a)
  expect(r.map(x => [x.ziel, x.modell, x.effort, x.compact, x.text])).toEqual([
    ['1', 'opus', 'xhigh', false, 'A'],
    ['2', 'fable', 'low', false, 'B'],
  ])
})

test('auftraegeAus: Kleinschreibung bei Modell und Effort, free als Ziel', () => {
  const a = 'WORKER ORDER → free · sonnet HIGH\n```\nTu es.\n```'
  expect(auftraegeAus(a)).toEqual([{ ziel: 'free', modell: 'sonnet', effort: 'high', compact: false, antwort: false, text: 'Tu es.' }])
})

test('auftraegeAus: ohne Codeblock ungültig', () => {
  expect(auftraegeAus('WORKER ORDER → 1 · Sonnet high\nSag Hallo.')).toEqual([])
  expect(auftraegeAus('WORKER ORDER → 1 · Sonnet high\n```\nnie geschlossen')).toEqual([])
})

test('auftraegeAus: Block innerhalb eines Codezauns zählt nicht', () => {
  const a = ['Beispiel:', '````', 'WORKER ORDER → 1 · Sonnet high', '```', 'X', '```', '````', 'Ende'].join('\n')
  expect(auftraegeAus(a)).toEqual([])
  // after the fence closed, a real block counts again
  expect(auftraegeAus(`${a}\nWORKER ORDER → 2 · Sonnet high\n\`\`\`\nY\n\`\`\``).map(x => x.ziel)).toEqual(['2'])
})

test('auftraegeAus: leerer und zu langer Text werden verworfen', () => {
  expect(auftraegeAus('WORKER ORDER → 1 · Sonnet high\n```\n\n```')).toEqual([])
  expect(auftraegeAus(`WORKER ORDER → 1 · Sonnet high\n\`\`\`\n${'x'.repeat(8001)}\n\`\`\``)).toEqual([])
  expect(auftraegeAus(`WORKER ORDER → 1 · Sonnet high\n\`\`\`\n${'x'.repeat(8000)}\n\`\`\``)).toHaveLength(1)
})

test('auftraegeAus: Kopfzeile mit Zusatz oder unbekanntem Modell ist keine', () => {
  expect(auftraegeAus('WORKER ORDER → 1 · Haiku high\n```\nA\n```')).toEqual([])
  expect(auftraegeAus('Siehe WORKER ORDER → 1 · Sonnet high\n```\nA\n```')).toEqual([])
})

test('auftraegeAus: die Kennungen answer und compact, in beiden Reihenfolgen', () => {
  const block = (zusatz: string) => auftraegeAus(`WORKER ORDER → 1 · Sonnet high${zusatz}\n\`\`\`\nA\n\`\`\``).map(x => [x.compact, x.antwort])
  expect(block(' · answer')).toEqual([[false, true]])
  expect(block(' · compact · answer')).toEqual([[true, true]])
  expect(block(' · Answer · compact')).toEqual([[true, true]])
  expect(block(' · answer · answer')).toEqual([])
  expect(block(' · urgent')).toEqual([])
})

test('auftraegeLesen: zählt Köpfe, aus denen kein Auftrag wurde, nicht aber Beispiele im Codezaun', () => {
  const gut = 'WORKER ORDER → 1 · Sonnet high\n```\nA\n```'
  expect(auftraegeLesen(gut)).toEqual({ auftraege: auftraegeAus(gut), verworfen: 0 })
  for (const schlecht of [
    'WORKER ORDER → 1 · Sonnet high · answer · answer\n```\nA\n```',
    'WORKER ORDER → 1 · Sonnet high · urgent\n```\nA\n```',
    'WORKER ORDER → 1 · Haiku high\n```\nA\n```',
    'WORKER ORDER → 1 · Sonnet high\nSag Hallo.',
    'WORKER ORDER → 1 · Sonnet high\n```\n\n```',
  ])
    expect(auftraegeLesen(`${schlecht}\n${gut}`).verworfen).toBe(1)
  // a fence never closed takes the rest of the answer with it: counted once
  expect(auftraegeLesen('WORKER ORDER → 1 · Sonnet high\n```\nnie geschlossen')).toEqual({ auftraege: [], verworfen: 1 })
  expect(auftraegeLesen(['````', 'WORKER ORDER → 1 · Haiku high', '````', 'WORKER ORDER blocks go to workers.'].join('\n')).verworfen).toBe(0)
})

// ── Antwort auf eine offene Frage ───────────────────────────────────────────────────────────────

test('antwortAuf: jede Antwort trägt eine Frage; ohne Frage oder Eingabe der Person den Wächterwert, der immer wartet', () => {
  const auftrag = { ziel: '1', modell: 'sonnet' as const, effort: 'high' as const, compact: false, antwort: true, text: 'Ja.' }
  const fragt = mitglied({ frage: true, frageSeit: JETZT })
  expect(antwortAuf({ ...auftrag, antwort: false }, fragt, JETZT + 1)).toBeNull()
  // review cc1d879, H1: no open question (answered in the worker's tab, a reload) is no ordinary order
  expect(antwortAuf(auftrag, mitglied({}), JETZT + 1)).toEqual({ antwort: ANTWORT_HALTEN, grund: 'ohne-frage' })
  expect(antwortAuf(auftrag, mitglied({ frage: true }), JETZT + 1)).toEqual({ antwort: ANTWORT_HALTEN, grund: 'ohne-frage' })
  expect(antwortAuf(auftrag, fragt, JETZT + 1)).toEqual({ antwort: JETZT, grund: null })
  expect(antwortAuf(auftrag, fragt, JETZT)).toEqual({ antwort: ANTWORT_HALTEN, grund: 'ohne-person' })
  expect(antwortAuf(auftrag, fragt, 0)).toEqual({ antwort: ANTWORT_HALTEN, grund: 'ohne-person' })
})

test('auftragHalten: ein Auftrag wartet bei offener Frage, eine Antwort läuft nur in ihre Frage', () => {
  const ruhig = { frageOffen: false, frageSeit: null, abgebrochen: false, personGetippt: false }
  const fragt = { ...ruhig, frageOffen: true, frageSeit: JETZT }
  expect(auftragHalten({}, ruhig)).toBe(false)
  expect(auftragHalten({}, fragt)).toBe(true)
  expect(auftragHalten({ antwort: JETZT }, fragt)).toBe(false)
  expect(auftragHalten({ antwort: JETZT - 1 }, fragt)).toBe(true)
  expect(auftragHalten({ antwort: JETZT }, ruhig)).toBe(true)
  expect(auftragHalten({ antwort: ANTWORT_HALTEN }, ruhig)).toBe(true)
  expect(auftragHalten({ antwort: ANTWORT_HALTEN }, fragt)).toBe(true)
  expect(auftragHalten({ antwort: ANTWORT_HALTEN }, { ...fragt, frageSeit: null })).toBe(true)
  for (const s of [{ abgebrochen: true }, { personGetippt: true }]) {
    expect(auftragHalten({}, { ...ruhig, ...s })).toBe(true)
    expect(auftragHalten({ antwort: JETZT }, { ...fragt, ...s })).toBe(true)
  }
})

test('wiederholt: gleicher Text unter neuer Id binnen 6 h; textHash unterscheidet Texte', () => {
  const lief = { auftrag: { id: 'b1', text: 'Sag Hallo.', at: JETZT - 1000, hash: textHash('Sag Hallo.') } }
  expect(textHash('Sag Hallo.')).toBe(textHash('Sag Hallo.'))
  expect(textHash('Sag Hallo.')).not.toBe(textHash('Sag Hallo!'))
  expect(wiederholt({ id: 'b2', text: 'Sag Hallo.' }, lief, JETZT)).toBe(true)
  // the same id is the other check's ('doppelt'); another text, an old one, an entry without hash: no repeat
  expect(wiederholt({ id: 'b1', text: 'Sag Hallo.' }, lief, JETZT)).toBe(false)
  expect(wiederholt({ id: 'b2', text: 'Sag Tschüss.' }, lief, JETZT)).toBe(false)
  expect(wiederholt({ id: 'b2', text: 'Sag Hallo.' }, lief, JETZT + 6 * 3_600_000)).toBe(false)
  expect(wiederholt({ id: 'b2', text: 'Sag Hallo.' }, { auftrag: { id: 'b1', text: 'Sag Hallo.', at: JETZT } }, JETZT)).toBe(false)
  expect(wiederholt({ id: 'b2', text: 'Sag Hallo.' }, {}, JETZT)).toBe(false)
  expect(auftragHalten({}, { frageOffen: false, frageSeit: null, abgebrochen: false, personGetippt: false, wiederholt: true })).toBe(true)
})

test('befehlAus: antwort ist eine Zahl oder fehlt', () => {
  expect(befehlAus(befehl({ antwort: JETZT }))?.antwort).toBe(JETZT)
  expect(befehlAus(befehl({ antwort: ANTWORT_HALTEN }))?.antwort).toBe(ANTWORT_HALTEN)
  expect(befehlAus({ ...befehl(), antwort: 'ja' })).toBeNull()
})

// ── teamId / nameNorm ───────────────────────────────────────────────────────────────────────────

test('teamId: Schreibweise der Wurzel egal, Teamname trennt', () => {
  expect(teamId('C:\\A\\b\\', null)).toBe(teamId('c:/a/b', null))
  expect(teamId('c:/a/b', 'X')).not.toBe(teamId('c:/a/b', null))
  expect(teamId('c:/a/b', 'X')).toBe(teamId('c:/a/b', ' x '))
})

test('nameNorm: Anführungszeichen und Leerraum', () => {
  expect(nameNorm('„1“')).toBe('1')
  expect(nameNorm(' "Zwei  A" ')).toBe('zwei a')
})

// ── titelAus ────────────────────────────────────────────────────────────────────────────────────

test('titelAus: custom-title schlägt ai-title, auch wenn ai-title später steht', () => {
  const t = ['{"type":"custom-title","customTitle":"3"}', '{"type":"ai-title","aiTitle":"Etwas"}', '{"type":"user"}'].join('\n')
  expect(titelAus(t)).toBe('3')
})

test('titelAus: ai-title, wenn kein custom-title; die letzte gewinnt', () => {
  const t = ['{"type":"ai-title","aiTitle":"Alt"}', '{"type":"ai-title","aiTitle":"Neu"}'].join('\n')
  expect(titelAus(t)).toBe('Neu')
})

test('titelAus: abgeschnittene erste Zeile und kaputtes JSON stören nicht', () => {
  const t = ['"type":"custom-title","customTitle":"kaputt"}', '{"type":"ai-title","aiTitle":"Heil"}', '{"type":"custom-title" kaputt'].join('\n')
  expect(titelAus(t, true)).toBe('Heil')
})

test('titelAus: kein Fund → null; Titel auf 60 Zeichen gekürzt', () => {
  expect(titelAus('{"type":"user"}\n')).toBeNull()
  expect(titelAus(`{"type":"custom-title","customTitle":"${'a'.repeat(80)}"}`)).toHaveLength(60)
})

// ── zielWaehlen / controllerVon ─────────────────────────────────────────────────────────────────

test('zielWaehlen: Name im Team; anderes Team unsichtbar', () => {
  const alle = [mitglied({ sessionId: 'a', name: '1' }), mitglied({ sessionId: 'b', name: '1', team: teamId('c:/anders', null) })]
  const r = zielWaehlen('„1“', TEAM, alle, 'sonnet', JETZT)
  expect(r).toEqual({ ok: alle[0] })
  expect(zielWaehlen('1', teamId('c:/leer', null), alle, 'sonnet', JETZT)).toEqual({ grund: 'unbekannt' })
})

test('zielWaehlen: zwei gleiche Namen → mehrdeutig, ein toter daneben stört nicht', () => {
  const zwei = [mitglied({ sessionId: 'a' }), mitglied({ sessionId: 'b' })]
  expect(zielWaehlen('1', TEAM, zwei, 'sonnet', JETZT)).toEqual({ grund: 'mehrdeutig' })
  const tot = [mitglied({ sessionId: 'a' }), mitglied({ sessionId: 'b', lebt: JETZT - 600_000 })]
  expect(zielWaehlen('1', TEAM, tot, 'sonnet', JETZT)).toEqual({ ok: tot[0] })
})

test('zielWaehlen: tot', () => {
  expect(zielWaehlen('1', TEAM, [mitglied({ lebt: JETZT - 600_000 })], 'sonnet', JETZT)).toEqual({ grund: 'tot' })
})

test('zielWaehlen: free bevorzugt das gleiche Modell, dann das am längsten ruhende', () => {
  const alle = [
    mitglied({ sessionId: 'a', name: '1', modell: 'opus', seit: JETZT - 900_000 }),
    mitglied({ sessionId: 'b', name: '2', modell: 'sonnet', seit: JETZT - 100_000 }),
    mitglied({ sessionId: 'c', name: '3', modell: 'sonnet', seit: JETZT - 500_000 }),
  ]
  expect(zielWaehlen('free', TEAM, alle, 'sonnet', JETZT)).toEqual({ ok: alle[2] })
  expect(zielWaehlen('free', TEAM, alle, 'fable', JETZT)).toEqual({ ok: alle[0] })
})

test('zielWaehlen: free nimmt nie eine Session mit offener Frage, eine beschäftigte oder tote', () => {
  const alle = [
    mitglied({ sessionId: 'a', name: '1', frage: true }),
    mitglied({ sessionId: 'b', name: '2', ruht: false }),
    mitglied({ sessionId: 'c', name: '3', lebt: JETZT - 600_000 }),
  ]
  expect(zielWaehlen('free', TEAM, alle, 'sonnet', JETZT)).toEqual({ grund: 'kein-freier' })
})

test('controllerVon: keiner, einer, mehrere (Tote und andere Teams zählen nicht)', () => {
  expect(controllerVon(TEAM, [mitglied({})], JETZT)).toBe('keiner')
  expect(controllerVon(TEAM, [controller], JETZT)).toBe(controller)
  expect(controllerVon(TEAM, [controller, { ...controller, sessionId: 'c2' }], JETZT)).toBe('mehrere')
  expect(controllerVon(TEAM, [controller, { ...controller, sessionId: 'c2', lebt: JETZT - 600_000 }], JETZT)).toBe(controller)
  expect(controllerVon(TEAM, [controller, { ...controller, sessionId: 'c2', team: teamId('c:/x', null) }], JETZT)).toBe(controller)
})

// ── annehmen ────────────────────────────────────────────────────────────────────────────────────

const ich = mitglied({})
const alle = [controller, ich]

test('annehmen: gültiger Auftrag', () => {
  expect(annehmen(befehl(), ich, alle, JETZT)).toBe(true)
})

test('annehmen: anderes Team', () => {
  expect(annehmen(befehl({ team: teamId('c:/x', null) }), ich, alle, JETZT)).toBe('team')
})

test('annehmen: Absender ist nicht der Controller, oder es gibt keinen', () => {
  expect(annehmen(befehl({ von: 'fremd' }), ich, alle, JETZT)).toBe('controller')
  expect(annehmen(befehl(), ich, [ich], JETZT)).toBe('controller')
})

test('annehmen: zwei lebende Controller → controller', () => {
  expect(annehmen(befehl(), ich, [...alle, { ...controller, sessionId: 'c2' }], JETZT)).toBe('controller')
})

test('annehmen: älter als 6 Stunden', () => {
  expect(annehmen(befehl({ at: JETZT - 7 * 3_600_000 }), ich, alle, JETZT)).toBe('alt')
  expect(annehmen(befehl({ at: JETZT - 5 * 3_600_000 }), ich, alle, JETZT)).toBe(true)
})

test('annehmen: derselbe Auftrag lief schon', () => {
  const lief = mitglied({ auftrag: { id: 'b1', text: 'x', at: JETZT - 5000 } })
  expect(annehmen(befehl(), lief, [controller, lief], JETZT)).toBe('doppelt')
})

test('annehmen: ungültige Felder', () => {
  expect(annehmen(befehl({ modell: 'haiku' as never }), ich, alle, JETZT)).toBe('ungueltig')
  expect(annehmen(befehl({ effort: 'max' as never }), ich, alle, JETZT)).toBe('ungueltig')
  expect(annehmen(befehl({ text: '  ' }), ich, alle, JETZT)).toBe('ungueltig')
  expect(annehmen(befehl({ text: 'x'.repeat(8001) }), ich, alle, JETZT)).toBe('ungueltig')
})

// ── auftragText / teamZeile ─────────────────────────────────────────────────────────────────────

test('auftragText: Rahmen mit „(jetzt …)“, Text darunter', () => {
  expect(auftragText(befehl(), 'de')).toBe('Auftrag von Controller „Controller“ (jetzt Sonnet high):\n\nSag Hallo.')
  expect(auftragText(befehl({ modell: 'opus', effort: 'xhigh' }), 'en')).toBe('Order from controller "Controller" (now Opus xhigh):\n\nSag Hallo.')
})

test('auftragText: eine Antwort trägt ihren eigenen Kopf mit „(now …)“ und der Regel, dass sie keine Sperre aufhebt', () => {
  const en = auftragText(befehl({ antwort: JETZT }), 'en')
  expect(en.startsWith('Answer from controller "Controller" to your open question (now Sonnet high). ')).toBe(true)
  expect(en).toContain('it lifts no gate of your rules')
  expect(en.endsWith(':\n\nSag Hallo.')).toBe(true)
  const de = auftragText(befehl({ antwort: JETZT }), 'de')
  expect(de.startsWith('Antwort von Controller „Controller“ auf deine offene Frage (jetzt Sonnet high). ')).toBe(true)
  expect(de).toContain('hebt aber keine Sperre deiner Regeln auf')
})

test('teamZeile: Zustände, wartende Aufträge, Quittungen', () => {
  const w1 = mitglied({ sessionId: 'a', name: '1', ruht: false, seit: JETZT - 12 * 60_000, auftrag: { id: 'x', text: 'Etappe 3', at: JETZT } })
  const w2 = mitglied({ sessionId: 'b', name: '2', modell: 'opus', effort: 'xhigh', frage: true, quittung: { id: 'q', status: 'abgelehnt', grund: 'controller', at: JETZT - 60_000 } })
  const w3 = mitglied({ sessionId: 'c', name: '3', lebt: JETZT - 900_000 })
  const z = teamZeile(controller, [controller, w1, w2, w3], [befehl({ an: 'a' })], JETZT)
  expect(z).toContain('may-kit team planner:')
  expect(z).toContain('„1“ Sonnet high, busy 12 min (order Etappe 3)')
  expect(z).toContain('„2“ Opus xhigh, idle, asks the person')
  expect(z).toContain('„3“ gone')
  expect(z).toContain('Orders pending: „1“ (busy)')
  expect(z).toContain('„2“ rejected')
})

test('teamZeile: höchstens 600 Zeichen bei zehn Arbeitern', () => {
  const viele = Array.from({ length: 10 }, (_, i) =>
    mitglied({ sessionId: `s${i}`, name: String(i + 1), ruht: false, auftrag: { id: `x${i}`, text: 'Ein langer Auftragstext, der gekürzt werden muss', at: JETZT }, quittung: { id: 'q', status: 'fehler', grund: 'ein langer Grund', at: JETZT - 1000 } }),
  )
  const z = teamZeile(controller, [controller, ...viele], viele.map((m, i) => befehl({ id: `b${i}`, an: m.sessionId })), JETZT)
  expect(z.length).toBeLessThanOrEqual(600)
})

test('teamZeile: zwei Controller werden gemeldet', () => {
  const z = teamZeile(controller, [controller, { ...controller, sessionId: 'c2' }], [], JETZT)
  expect(z).toContain('two controllers')
})

// ── teamArgs / mitgliedAus ──────────────────────────────────────────────────────────────────────

test('teamArgs: Rolle, Name und Teamname; ohne Wort der Stand, Unbekanntes ist ein Fehler', () => {
  expect(teamArgs('')).toEqual({ art: 'status' })
  expect(teamArgs(' off ')).toEqual({ art: 'aus' })
  expect(teamArgs('aus')).toEqual({ art: 'aus' })
  expect(teamArgs('controller')).toEqual({ art: 'controller', teamName: null })
  expect(teamArgs('controller A')).toEqual({ art: 'controller', teamName: 'A' })
  expect(teamArgs('arbeiter')).toEqual({ art: 'arbeiter', name: null, teamName: null })
  expect(teamArgs('worker „1“')).toEqual({ art: 'arbeiter', name: '1', teamName: null })
  expect(teamArgs('Arbeiter 2 Team A')).toEqual({ art: 'arbeiter', name: '2', teamName: 'Team A' })
  expect(teamArgs('chef')).toEqual({ art: 'fehler' })
})

test('mitgliedAus: ein Eintrag mit fehlenden oder falschen Feldern ist kein Mitglied', () => {
  const heil = mitglied({})
  expect(mitgliedAus(heil)).toEqual(heil)
  expect(mitgliedAus(null)).toBeNull()
  expect(mitgliedAus('x')).toBeNull()
  expect(mitgliedAus({ ...heil, rolle: 'chef' })).toBeNull()
  expect(mitgliedAus({ ...heil, lebt: 'gestern' })).toBeNull()
  expect(mitgliedAus({ ...heil, ruht: undefined })).toBeNull()
})

test('teamZeile: die Warnung vor zwei Controllern überlebt das Kürzen, Zeilenumbrüche im Auftrag stören nicht', () => {
  const viele = Array.from({ length: 10 }, (_, i) =>
    mitglied({ sessionId: `s${i}`, name: String(i + 1), ruht: false, auftrag: { id: `x${i}`, text: 'Zeile eins\nZeile zwei, und noch ein langer Rest', at: JETZT } }),
  )
  const z = teamZeile(controller, [controller, { ...controller, sessionId: 'c2' }, ...viele], [], JETZT)
  expect(z.length).toBeLessThanOrEqual(600)
  expect(z).toContain('two controllers')
  expect(z).not.toContain('\n')
})

test('annehmen: ein Auftrag von einer früheren ID des Controllers (vor seinem /clear) gilt', () => {
  const neu = { ...controller, sessionId: 'c-neu', frueher: ['c1'] }
  expect(annehmen(befehl(), ich, [neu, ich], JETZT)).toBe(true)
  expect(annehmen(befehl({ von: 'c-fremd' }), ich, [neu, ich], JETZT)).toBe('controller')
})

// ── kernzeile / meldung ─────────────────────────────────────────────────────────────────────────

test('kernzeile: die erste Zeile nach der Modellzeile, ohne Markdown, nie aus einem Codezaun', () => {
  expect(kernzeile('**Model:** Sonnet high fits.\n\n**Done:** Stage 3 — `x` wraps.\n- a')).toBe('Done: Stage 3 — x wraps.')
  expect(kernzeile('```\nignored\n```\n- **Cause:** a   b')).toBe('Cause: a b')
  expect(kernzeile('')).toBe('')
  expect(kernzeile('**Model:** only the model line')).toBe('')
  expect(kernzeile('x'.repeat(300))).toHaveLength(200)
})

test('teamZeile: die Meldung eines ruhenden Arbeiters steht gekürzt dabei, die eines beschäftigten nicht', () => {
  const lang = 'Done: ' + 'a'.repeat(100)
  const w1 = mitglied({ sessionId: 'a', name: '1', meldung: lang })
  const w2 = mitglied({ sessionId: 'b', name: '2', ruht: false, meldung: 'old' })
  const z = teamZeile(controller, [controller, w1, w2], [], JETZT)
  expect(z).toContain('„1“ Sonnet high, idle — reported: Done: ' + 'a'.repeat(53) + '…')
  expect(z).not.toContain('old')
  expect(z.length).toBeLessThanOrEqual(600)
})
