// may-kit-panel — the panel's reading of an answer, without the panel (Plan docs/plans/2026-12-13-werkstatt-neu.md).
// Pure functions only: no import from 'claude-code', no state, nothing that touches a session. The panel
// (register.tsx) imports them and carries them out; the Splint workshop on atlas loads this very file with
// plain Node (type stripping, so only erasable type syntax stands here: no enum, no namespace, no <T>x).
// What the markers mean and how the orders read is defined here once, for both.
import type { Hinweis, Modellwahl, Sprache, Vorher } from '../types'

/** A model's display name in the orders and labels. */
export const modellName = (m: Modellwahl['modell']) => (m === 'opus' ? 'Opus' : m === 'fable' ? 'Fable' : 'Sonnet')

// The panel's own texts and the orders it sends, per language. The German side is the wording the
// panel always had; German orders stay character-identical, because projects' CLAUDE.md files
// refer to them ("Review starten", "Release nach production", "Modus schnell").
export const DE = {
  modell: 'Modell + Effort',
  zurueck: 'Zurück',
  review: 'Review',
  compact: 'Komprimieren',
  live: 'Live',
  reviewLaeuft: 'Review läuft',
  reviewHintergrund: 'Review im Hintergrund',
  compactLaeuft: 'Komprimiere',
  liveLaeuft: 'Live läuft',
  hilfeZu: '? schließen',
  unterwegs: {
    review: 'Das Review wird schon gestartet',
    compact: 'Es wird schon komprimiert',
    release: 'Der Release wird schon gestartet',
    modus: 'Der Modus wird schon umgestellt',
    modell: 'Das Modell wird schon gewechselt',
    zurueck: 'Das Modell wird schon zurückgestellt',
  },
  arbeitet: 'Claude arbeitet noch, danach nochmal',
  keinReview: 'Kein Review empfohlen',
  keinWechsel: 'Kein Modellwechsel empfohlen',
  nichtsZurueck: 'Nichts zurückzustellen',
  reviewLaeuftNoch: 'Das Review läuft noch',
  reviewErledigt: 'Review als erledigt markiert',
  nichtGesendet: (g: string) => `Nicht gesendet: ${g}`,
  reviewNichtGestartet: (g: string) => `Review nicht gestartet: ${g}`,
  nichtKomprimiert: (g: string) => `Nicht komprimiert: ${g}`,
  effortNichtGesetzt: (effort: string) => `Effort nicht gesetzt: ${effort} bitte per /config`,
  nichtGewechselt: (g: string) => `Modell nicht gewechselt: ${g}`,
  zurueckAuf: (name: string) => `Zurück auf ${name}`,
  nichtZurueckgestellt: (g: string) => `Nicht zurückgestellt: ${g}`,
  // the orders the panel sends
  umsetzen: (plan: string | null, modell: string, effort: string) => `Umsetzen${plan ? ` nach Plan ${plan}` : ''} (jetzt ${modell} ${effort}).`,
  planen: (modell: string, effort: string) => `Planen (jetzt ${modell} ${effort}).`,
  reviewStarten: (shas: string, modell: string, effort: string) =>
    `Review starten: Commits ${shas}, Subagent ${modell}/${effort}. Befunde nach CLAUDE.md §5: Low/Medium in deinen Dateien beheben, testen, committen; Critical/High in den Plan schreiben und eskalieren, auf Opus selbst entscheiden.`,
  reviewStartenParallel: (shas: string, modell: string, effort: string) =>
    `Review starten (parallel): Commits ${shas}, Subagent ${modell}/${effort}, im Hintergrund. Warte nicht darauf, beende die Runde mit einer Zeile. Kommt das Ergebnis: Befunde nach CLAUDE.md §5: Low/Medium in deinen Dateien beheben und getrennt committen; Critical/High in den Plan schreiben und eskalieren, auf Opus selbst entscheiden.`,
  weiter: 'Komprimiert. Weiter mit dem nächsten Abschnitt.',
  release: 'Release nach production',
  modusSchnell: 'Modus schnell',
  modusSorgfaeltig: 'Modus sorgfältig',
  tipp: {
    modellMit: (name: string, compactOffen: boolean, plan: string | null, planung = false) =>
      `Wechselt auf ${name}${compactOffen ? ' (vorher komprimieren)' : ''} und schickt den Auftrag zur ${planung ? 'Planung' : `Umsetzung${plan ? ` nach ${plan}` : ''}`}.`,
    modellOhne: 'Stellt Modell und Effort nach dem letzten „Weiter:“-Hinweis um: /compact (falls genannt), /model, /effort, dann der Auftrag zur Umsetzung.',
    zurueck: (vorher: string | null) => `Stellt Modell und Effort zurück auf ${vorher ?? 'den Stand vor dem ersten Wechsel'}. Schickt keinen Auftrag.`,
    reviewLaeuft: 'Das Review läuft. Ein Klick hakt es von Hand ab.',
    reviewHintergrund: 'Das Review läuft im Hintergrund, die Arbeit geht weiter, Komprimieren ist frei. Ein Klick hakt es von Hand ab.',
    review: 'Schickt „Review starten“ mit den Commits der letzten REVIEW-EMPFEHLUNG: ein Subagent prüft, die Session behebt, testet und committet.',
    compactLaeuft: 'Komprimiert gerade. Ein Klick setzt die Anzeige zurück.',
    compact:
      'Komprimiert den Chat sofort, mit der Anweisung aus dem letzten /compact-Hinweis (sonst ohne). Direkt nach einem solchen Hinweis geht die Arbeit danach von selbst weiter.',
    liveLaeuft: 'Der Release läuft. Ein Klick setzt die Anzeige zurück.',
    live: 'Schickt „Release nach production“ sofort ab: Schema und Functions auf Prod, danach merge.ps1 -Production.',
    blitzAn: 'Schnellmodus an: jede fertige Änderung geht ungefragt und ungeprüft nach Production, für alle Sessions. Klick schaltet aus.',
    blitzAus:
      'Schnellmodus aus (sorgfältig). Klick schaltet ein: dann geht jede fertige Änderung ungefragt und ungeprüft nach Production, für alle Sessions.',
    schwerAn:
      'Schwerlast-Sperre aus, nur auf diesem Rechner (.claude/sperren.local): Typprüfung und volle Tests laufen ohne Warten auf andere Sessions. Klick schaltet die Sperre wieder ein.',
    schwerAus:
      'Schwerlast-Sperre an: Typprüfung und volle Tests laufen nur eine Session zugleich. Klick schaltet sie auf diesem Rechner aus (.claude/sperren.local), sinnvoll bei viel Arbeitsspeicher.',
  },
  schwerToastAus: 'Schwerlast-Sperre aus (nur dieser Rechner)',
  schwerToastAn: 'Schwerlast-Sperre an',
  schwerNichtGeschrieben: (g: string) => `Schwerlast-Sperre nicht umgestellt: ${g}`,
  updateFertig: (n: number, betreff: string) => `may-kit aktualisiert (${n} ${n === 1 ? 'Commit' : 'Commits'}): ${betreff}. Neue Chats nutzen es.`,
  updateInstallerSelbst: 'may-kit wurde geändert: Installer bitte selbst laufen lassen (INSTALL.md).',
  updateInstallerFehler: (g: string) => `may-kit gezogen, der Installer meldet: ${g}`,
  updateWartet: (grund: string) => `may-kit-Update wartet: ${grund}`,
  updateGrund: {
    branch: (b: string) => `der Klon steht auf ${b}, nicht auf main`,
    aenderungen: 'lokale Änderungen im Klon',
    voraus: 'eigene Commits im Klon, noch nicht gepusht',
    pull: (g: string) => `git pull fehlgeschlagen (${g})`,
  },
  hilfeUpdate: 'Updates: Das Panel prüft einmal am Tag auf GitHub und installiert neue Versionen selbst. Neue Chats nutzen sie.',
  auto: 'Auto',
  autoAn: 'Automodus an (dieser Chat)',
  autoAus: 'Automodus aus (dieser Chat)',
  autoNichtGeschrieben: (g: string) => `Automodus nicht umgestellt: ${g}`,
  autoSchritt: {
    modell: (name: string) => `Auto: wechsle auf ${name}`,
    review: 'Auto: starte das Review',
    compact: 'Auto: komprimiere',
    compactWartet: 'Auto: komprimiere, danach wartet der Chat auf deine Antwort',
    eskalation: 'Auto: Eskalation geht ans stärkere Modell',
  },
  autoNicht: (g: string) => `Auto handelt nicht: ${g}`,
  autoGrund: {
    person: 'du hast in die Runde geschrieben',
    schritt: 'ein eigener Schritt läuft noch',
    sperre: 'ein Knopfdruck wird noch übergeben',
    abbruch: 'die Runde endete nicht mit einer Antwort (abgebrochen oder Fehler)',
    leer: 'die Runde endete ohne Schlusstext',
    nichts: 'zu diesem Hinweis gibt es keinen Schritt (etwa Review ohne Commits oder schon gestartet, /clear statt /compact, Eskalation schon auf dem stärkeren Modell)',
  },
  autoPause: {
    frage: 'Auto wartet: Die Antwort stellt dir eine Frage',
    gleich: 'Auto pausiert: Derselbe Modellwechsel wurde zweimal hintereinander empfohlen',
    grenze: (n: number) => `Auto pausiert nach ${n} Schritten ohne dich. Dein nächster Prompt setzt fort.`,
  },
  autoHalt: {
    agenten: 'Auto setzt diesen Schritt aus: Ein Subagent arbeitet noch. Der Knopf bleibt, danach selbst drücken',
    person: 'Auto angehalten: Du hast selbst geschrieben',
    runde: 'Auto angehalten: Eine Nachricht kam dazwischen',
    aus: 'Auto angehalten: ausgeschaltet',
    pause: 'Auto angehalten: Pause',
    review: 'Auto: Dieses Review wurde schon gestartet',
    reviewRunde: 'Auto: Die Review-Runde endete nicht binnen 10 Minuten, nicht komprimiert. Der Knopf bleibt',
  },
  schrittLaeuftNoch: 'Ein Schritt läuft noch, danach nochmal',
  eskalation: (modell: string) => `Eskalation übernehmen: Problem prüfen und neu entscheiden (jetzt ${modell}).`,
  tippAutoAn:
    'Automodus an, nur in diesem Chat: Modellwechsel (nach einer Eskalation auch wieder hoch), Review und Komprimieren laufen nach jeder Antwort von selbst, auf dem Modell der Sitzung. Fragt die Antwort dich etwas, wartet der Modellwechsel; komprimiert wird trotzdem, danach wartet der Chat auf dich. Klick schaltet aus.',
  tippAutoAus:
    'Automodus aus. Klick schaltet ihn für diesen Chat ein: Dann laufen Modellwechsel (nach einer Eskalation auch wieder hoch), Review und Komprimieren nach jeder Antwort von selbst, auf dem Modell der Sitzung.',
  pauseWeiterLabel: '▶ Weiter',
  pauseBefehl:
    'Pause: Ich muss unterbrechen, gleich ist vielleicht das Internet weg. Beginne keinen neuen Schritt. Bring nur die angefangene Änderung in einen sauberen Zustand, committe deine fertigen eigenen Änderungen (`git commit --only`) oder notiere den Stand im Plan, und beende die Runde mit einer Zeile Stand.',
  pauseZeile: 'may-kit: PAUSE ist an. Beginne nichts Neues; sichere höchstens den Stand und beende die Runde mit einer Zeile Stand.',
  pauseAgent: 'may-kit: PAUSE. Keine weiteren Werkzeugaufrufe; melde knapp, was fertig und was offen ist, und beende dich.',
  pauseFortsetzen: 'Pause vorbei. Mach da weiter, wo du aufgehört hast. War ein Review unterbrochen, starte es für die noch nicht geprüften Commits neu.',
  pauseAnToast: 'Pause für alle Chats: laufende Runden kommen zum Halt',
  pauseAusToast: 'Pause aufgehoben',
  pauseWeiter: 'Pause vorbei: dieser Chat macht weiter',
  pauseFrage: 'Pause vorbei: Dieser Chat wartet auf deine Antwort',
  pauseNichtGeschrieben: (g: string) => `Pause nicht umgestellt: ${g}`,
  tippPauseAn:
    'Pause an, für alle Chats auf diesem Rechner: Laufende Runden sichern ihren Stand und halten an, Subagenten hören auf, Auto ruht. Klick hebt die Pause auf; nur die angehaltenen Chats machen dann weiter.',
  tippPauseAus:
    'Pause für alle Chats auf diesem Rechner, etwa bevor das Internet weg ist: Jede laufende Runde sichert ihren Stand und hält am nächsten sicheren Punkt an. Nichts wird hart abgebrochen.',
  // the account-switch pause (2026-12-09): the same mechanics, its own orders
  kontoBefehl:
    'Pause für einen Kontowechsel: Gleich wechselt das Claude-Konto. Dein Thinking aus dieser Session ist danach weg, nur Chat und Dateien bleiben. Beginne keinen neuen Schritt. Bring die angefangene Änderung in einen sauberen Zustand und committe deine fertigen eigenen Änderungen (`git commit --only`). Schreib dann unter der Überschrift „Stand vor Kontowechsel“ in die Plandatei, oder ohne Plandatei als deine Antwort: was erledigt ist, woran du gerade warst, deine Hypothesen mit Begründung, verworfene Wege mit Grund, offene Entscheidungen, den nächsten konkreten Schritt. Beende die Runde mit einer Zeile Stand und dem Ort der Notiz.',
  kontoZeile:
    'may-kit: PAUSE (Kontowechsel) ist an. Beginne nichts Neues; sichere den Stand samt deinen Überlegungen (Notiz „Stand vor Kontowechsel“) und beende die Runde mit einer Zeile Stand.',
  kontoAgent: 'may-kit: PAUSE (Kontowechsel). Keine weiteren Werkzeugaufrufe; melde, was fertig und was offen ist, mit deinen Zwischenergebnissen und ihrer Begründung, und beende dich.',
  kontoFortsetzen:
    'Konto gewechselt, Pause vorbei. Dein früheres Thinking ist weg: Lies zuerst deine Notiz „Stand vor Kontowechsel“ (Plandatei oder deine letzte Antwort), dann mach da weiter. War ein Review unterbrochen, starte es für die noch nicht geprüften Commits neu.',
  kontoAnToast: 'Kontowechsel-Pause: Sessions sichern ihr Thinking. Wenn alle ihre Zeile Stand haben: claude-switch',
  kontoGewechselt: (k: string) => `Konto gewechselt (→ ${k}): Pause aufgehoben`,
  kontoUmgestellt: 'Die Pause gilt jetzt dem Kontowechsel. Angehaltene Chats bekommen keinen neuen Auftrag; nach claude-switch lesen sie ihre letzte Antwort',
  kontoNichtLesbar: 'Kontowechsel-Pause an, aber die Kontodatei ist nicht lesbar: Pause nach claude-switch bitte von Hand aufheben',
  tippKonto:
    'Pause vor einem Kontowechsel, für alle Chats auf diesem Rechner: Jede laufende Runde sichert Stand und Überlegungen in einer Notiz und hält an. Sobald claude-switch das Konto gewechselt hat, geht es von selbst weiter.',
  tippKontoAn: 'Wartet auf claude-switch. Klick hebt die Pause von Hand auf.',
}

export const EN: typeof DE = {
  modell: 'Model + Effort',
  zurueck: 'Back',
  review: 'Review',
  compact: 'Compact',
  live: 'Live',
  reviewLaeuft: 'Review running',
  reviewHintergrund: 'Review in background',
  compactLaeuft: 'Compacting',
  liveLaeuft: 'Live running',
  hilfeZu: '? close',
  unterwegs: {
    review: 'The review is already starting',
    compact: 'Already compacting',
    release: 'The release is already starting',
    modus: 'The mode is already being switched',
    modell: 'The model is already being switched',
    zurueck: 'The model is already being restored',
  },
  arbeitet: 'Claude is still working, try again afterwards',
  keinReview: 'No review recommended',
  keinWechsel: 'No model switch recommended',
  nichtsZurueck: 'Nothing to restore',
  reviewLaeuftNoch: 'The review is still running',
  reviewErledigt: 'Review marked as done',
  nichtGesendet: (g: string) => `Not sent: ${g}`,
  reviewNichtGestartet: (g: string) => `Review not started: ${g}`,
  nichtKomprimiert: (g: string) => `Not compacted: ${g}`,
  effortNichtGesetzt: (effort: string) => `Effort not set: ${effort}, please use /config`,
  nichtGewechselt: (g: string) => `Model not switched: ${g}`,
  zurueckAuf: (name: string) => `Back to ${name}`,
  nichtZurueckgestellt: (g: string) => `Not restored: ${g}`,
  umsetzen: (plan: string | null, modell: string, effort: string) => `Implement${plan ? ` per plan ${plan}` : ''} (now ${modell} ${effort}).`,
  planen: (modell: string, effort: string) => `Plan the task (now ${modell} ${effort}).`,
  reviewStarten: (shas: string, modell: string, effort: string) =>
    `Start review: commits ${shas}, subagent ${modell}/${effort}. Findings per CLAUDE.md §5: fix Low/Medium in your files, test, commit; write Critical/High into the plan and escalate, on Opus decide yourself.`,
  reviewStartenParallel: (shas: string, modell: string, effort: string) =>
    `Start review (parallel): commits ${shas}, subagent ${modell}/${effort}, in the background. Do not wait for it, end the turn with one line. When the result comes: findings per CLAUDE.md §5: fix Low/Medium in your files and commit them separately; write Critical/High into the plan and escalate, on Opus decide yourself.`,
  weiter: 'Compacted. Continue with the next section.',
  release: 'Release to production',
  modusSchnell: 'Mode fast',
  modusSorgfaeltig: 'Mode careful',
  tipp: {
    modellMit: (name: string, compactOffen: boolean, plan: string | null, planung = false) =>
      `Switches to ${name}${compactOffen ? ' (compacting first)' : ''} and sends the order to ${planung ? 'plan' : `carry out the task${plan ? ` per ${plan}` : ''}`}.`,
    modellOhne: 'Switches model and effort after the last “Next:” hint: /compact (if named), /model, /effort, then the order to carry out the task.',
    zurueck: (vorher: string | null) => `Restores model and effort to ${vorher ?? 'the state before the first switch'}. Sends no order.`,
    reviewLaeuft: 'The review is running. A click ticks it off by hand.',
    reviewHintergrund: 'The review runs in the background, the work goes on, compacting is free. A click ticks it off by hand.',
    review: 'Sends “Start review” with the commits of the last REVIEW RECOMMENDATION: a subagent reviews, the session fixes, tests and commits.',
    compactLaeuft: 'Compacting now. A click resets the indicator.',
    compact:
      'Compacts the chat at once, with the instructions from the last /compact hint (none otherwise). Right after such a hint the work then goes on by itself.',
    liveLaeuft: 'The release is running. A click resets the indicator.',
    live: 'Sends “Release to production” at once; the project’s CLAUDE.md defines what that means.',
    blitzAn: 'Fast mode on: every finished change goes to production unasked and unchecked, for all sessions. Click switches it off.',
    blitzAus: 'Fast mode off (careful). Click switches it on: every finished change then goes to production unasked and unchecked, for all sessions.',
    schwerAn:
      'Heavy-load lock off, on this machine only (.claude/sperren.local): type check and full tests run without waiting for other sessions. Click switches the lock back on.',
    schwerAus:
      'Heavy-load lock on: type check and full tests run one session at a time. Click switches it off on this machine (.claude/sperren.local), sensible with plenty of memory.',
  },
  schwerToastAus: 'Heavy-load lock off (this machine only)',
  schwerToastAn: 'Heavy-load lock on',
  schwerNichtGeschrieben: (g: string) => `Heavy-load lock not switched: ${g}`,
  updateFertig: (n: number, betreff: string) => `may-kit updated (${n} ${n === 1 ? 'commit' : 'commits'}): ${betreff}. New chats use it.`,
  updateInstallerSelbst: 'may-kit changed: please run the installer yourself (INSTALL.md).',
  updateInstallerFehler: (g: string) => `may-kit pulled, the installer reports: ${g}`,
  updateWartet: (grund: string) => `may-kit update waiting: ${grund}`,
  updateGrund: {
    branch: (b: string) => `the clone is on ${b}, not on main`,
    aenderungen: 'local changes in the clone',
    voraus: 'commits of its own in the clone, not pushed yet',
    pull: (g: string) => `git pull failed (${g})`,
  },
  hilfeUpdate: 'Updates: once a day the panel checks GitHub and installs new versions by itself. New chats use them.',
  auto: 'Auto',
  autoAn: 'Auto mode on (this chat)',
  autoAus: 'Auto mode off (this chat)',
  autoNichtGeschrieben: (g: string) => `Auto mode not switched: ${g}`,
  autoSchritt: {
    modell: (name: string) => `Auto: switching to ${name}`,
    review: 'Auto: starting the review',
    compact: 'Auto: compacting',
    compactWartet: 'Auto: compacting, then the chat waits for your answer',
    eskalation: 'Auto: the escalation goes to the stronger model',
  },
  autoNicht: (g: string) => `Auto does not act: ${g}`,
  autoGrund: {
    person: 'you wrote into the turn',
    schritt: 'a step of its own is still running',
    sperre: 'a button press is still handing over',
    abbruch: 'the turn did not end with an answer (interrupted or an error)',
    leer: 'the turn ended without closing text',
    nichts: 'this hint leads to no step (e.g. a review without commits or already started, /clear instead of /compact, an escalation already on the stronger model)',
  },
  autoPause: {
    frage: 'Auto waits: the answer asks you a question',
    gleich: 'Auto paused: the same model switch was recommended twice in a row',
    grenze: (n: number) => `Auto paused after ${n} steps without you. Your next prompt resumes it.`,
  },
  autoHalt: {
    agenten: 'Auto skips this step: a subagent is still at work. The button stays, press it afterwards',
    person: 'Auto stopped: you wrote yourself',
    runde: 'Auto stopped: a message came in between',
    aus: 'Auto stopped: switched off',
    pause: 'Auto stopped: pause',
    review: 'Auto: this review was already started',
    reviewRunde: 'Auto: the review turn did not end within 10 minutes, nothing compacted. The button stays',
  },
  schrittLaeuftNoch: 'A step is still running, try again afterwards',
  eskalation: (modell: string) => `Take over the escalation: check the problem and decide anew (now ${modell}).`,
  tippAutoAn:
    'Auto mode on, in this chat only: model switches (and back up after an escalation), review and compaction run by themselves after each answer, on the model the chat has. When the answer asks you something, the switch waits; compaction still runs, and the chat then waits for you. Click switches it off.',
  tippAutoAus:
    'Auto mode off. Click switches it on for this chat: model switches (and back up after an escalation), review and compaction then run by themselves after each answer, on the model the chat has.',
  pauseWeiterLabel: '▶ Resume',
  pauseBefehl:
    'Pause: I have to break off, the internet may be gone shortly. Start no new step. Only bring the change under way into a clean state, commit your own finished changes (`git commit --only`) or note the state in the plan, and end the turn with one line of state.',
  pauseZeile: 'may-kit: PAUSE is on. Start nothing new; at most secure the state and end the turn with one line of state.',
  pauseAgent: 'may-kit: PAUSE. No further tool calls; report briefly what is done and what is open, and finish.',
  pauseFortsetzen: 'Pause over. Carry on where you left off. If a review was cut off, start it again for the commits not yet reviewed.',
  pauseAnToast: 'Pause for every chat: running turns come to a halt',
  pauseAusToast: 'Pause lifted',
  pauseWeiter: 'Pause over: this chat carries on',
  pauseFrage: 'Pause over: this chat waits for your answer',
  pauseNichtGeschrieben: (g: string) => `Pause not switched: ${g}`,
  tippPauseAn:
    'Pause on, for every chat on this machine: running turns secure their state and stop, subagents finish, auto mode rests. Click lifts the pause; only the chats it stopped then carry on.',
  tippPauseAus:
    'Pause for every chat on this machine, e.g. before the internet goes: each running turn secures its state and stops at the next safe point. Nothing is cut off hard.',
  kontoBefehl:
    'Pause for an account switch: the Claude account changes shortly. Your thinking from this session is gone afterwards; only the chat and the files stay. Start no new step. Bring the change under way into a clean state and commit your own finished changes (`git commit --only`). Then write under the heading "State before account switch" into the plan file, or without a plan file as your answer: what is done, what you were at, your hypotheses with their reasons, discarded paths with the reason, open decisions, the next concrete step. End the turn with one line of state and where the note is.',
  kontoZeile:
    'may-kit: PAUSE (account switch) is on. Start nothing new; secure the state together with your reasoning (note "State before account switch") and end the turn with one line of state.',
  kontoAgent: 'may-kit: PAUSE (account switch). No further tool calls; report what is done and what is open, with your intermediate results and their reasons, and finish.',
  kontoFortsetzen:
    'Account switched, pause over. Your earlier thinking is gone: first read your note "State before account switch" (plan file or your last answer), then carry on from there. If a review was cut off, start it again for the commits not yet reviewed.',
  kontoAnToast: 'Account-switch pause: sessions secure their thinking. Once each has its line of state: claude-switch',
  kontoGewechselt: (k: string) => `Account switched (→ ${k}): pause lifted`,
  kontoUmgestellt: 'The pause is now for an account switch. Chats already stopped get no new order; after claude-switch they read their last answer',
  kontoNichtLesbar: 'Account-switch pause on, but the account file is not readable: please lift the pause by hand after claude-switch',
  tippKonto:
    'Pause before an account switch, for every chat on this machine: each running turn secures its state and reasoning in a note and stops. Once claude-switch has switched the account, the chats carry on by themselves.',
  tippKontoAn: 'Waiting for claude-switch. A click lifts the pause by hand.',
}

export const TEXTE: Record<Sprache, typeof DE> = { de: DE, en: EN }

/** A short name for a model id or alias: `claude-opus-5-5` → `Opus`. */
export function modellKurz(modell: string): string {
  const m = modell.match(/opus|sonnet|haiku|fable/i)?.[0]
  return m ? m[0].toUpperCase() + m.slice(1).toLowerCase() : modell
}

/** Up and down between models: Opus and Fable above Sonnet above Haiku, an unknown name lowest. */
export function modellRang(modell: string): number {
  return ({ Opus: 3, Fable: 3, Sonnet: 2, Haiku: 1 } as Record<string, number>)[modellKurz(modell)] ?? 0
}

/** The model switch of a "**Next:**" hint (CLAUDE.md §3; the former "**Weiter:**" counts too), or null when the answer has none. */
export function modellAus(antwort: string): Modellwahl | null {
  const zeile = antwort.match(/\*\*(?:Weiter|Next):\*\*([^\n]*)/)?.[1]
  if (!zeile) return null
  const m = zeile.match(/\/model`?\s*(?:→|->)\s*(Opus|Sonnet|Fable)\b/i)
  if (!m) return null
  const e = zeile.match(/Effort\s+(low|medium|high|xhigh)\b/i)
  const compactBefehl = /\/compact\b/.test(zeile) ? compactAus(antwort) ?? '/compact' : null
  const plan = antwort.match(/^[ \t]*Plan:\s*`?([^`\s·]+)`?/m)?.[1] ?? null
  return {
    modell: m[1].toLowerCase() as Modellwahl['modell'],
    effort: (e?.[1]?.toLowerCase() ?? 'high') as Modellwahl['effort'],
    compactBefehl,
    compactOffen: compactBefehl !== null,
    plan,
    // only the hint's own block, and only the marker alone on its line ("Phase: planning done" is prose)
    planung: /^[ \t]*Phase:[ \t]*planning[ \t]*$/im.test(antwort.slice(antwort.search(/\*\*(?:Weiter|Next):\*\*/))),
  }
}

/** The order sent once the model is switched: plan the task (line `Phase: planning`), else carry it out, by the plan when there is one. */
export const umsetzBefehl = (w: Modellwahl, sprache: Sprache = 'en') =>
  w.planung ? TEXTE[sprache].planen(modellName(w.modell), w.effort) : TEXTE[sprache].umsetzen(w.plan, modellName(w.modell), w.effort)

/**
 * Next pending switch after an answer. The same hint read again (a turn after its compaction)
 * keeps the stored one: its compaction already ran and must not run a second time.
 */
export function wahlNachAntwort(alt: Modellwahl | null, antwort: string): Modellwahl | null {
  const neu = modellAus(antwort)
  if (!neu) return alt
  if (alt && alt.modell === neu.modell && alt.effort === neu.effort && alt.compactBefehl === neu.compactBefehl && alt.plan === neu.plan && !!alt.planung === neu.planung) return alt
  return neu
}

/** Whether a submitted prompt keeps a pending model switch: the steps of the switch itself. */
export const gehoertZumWechsel = (befehl?: string) => befehl === 'compact' || befehl === 'model' || befehl === 'effort'

/** What a REVIEW RECOMMENDATION (or the former REVIEW-EMPFEHLUNG) asks for; null without one or without commits. */
export type ReviewInfo = { shas: string[]; modell: string; effort: string; parallel: boolean }

/** The REVIEW RECOMMENDATION block: from its marker up to the closing fence or the first blank line. */
const reviewBlock = (antwort: string) => {
  const ab = antwort.slice(Math.max(0, antwort.search(/REVIEW RECOMMENDATION|REVIEW-EMPFEHLUNG/)))
  return ab.split(/```|\r?\n[ \t]*\r?\n/)[0] ?? ''
}

export function reviewInfo(antwort: string): ReviewInfo | null {
  if (!/REVIEW RECOMMENDATION|REVIEW-EMPFEHLUNG/.test(antwort) || !/(?:Opus review recommended|Opus-Review empfohlen):\s*(?:Yes|Ja)/i.test(antwort)) return null
  const zeile = antwort.match(/Commits:\s*([^\n]*)/)?.[1] ?? ''
  const shas = zeile.match(/\b[0-9a-f]{7,40}\b/g) ?? []
  if (shas.length === 0) return null
  const m = antwort.match(/(?:Model|Modell)\s*\/\s*Effort:\s*(Opus|Sonnet)\s*\/\s*(low|medium|high|xhigh)\b/i)
  return {
    shas,
    modell: m?.[1] ?? 'Opus',
    effort: (m?.[2] ?? 'high').toLowerCase(),
    // 2026-12-09: the next stage goes on while the review runs; without the field, No. Read in the block
    // alone (up to its fence or a blank line): a "Parallel:" line elsewhere is prose
    parallel: /^[ \t]*-?[ \t]*Parallel:[ \t]*(?:Yes|Ja)\b/im.test(reviewBlock(antwort)),
  }
}

/** The "Start review" order for a REVIEW RECOMMENDATION, only when it names commits; with "Parallel: Yes" the order to run it in the background. */
export function reviewAus(antwort: string, sprache: Sprache = 'en'): string | null {
  const r = reviewInfo(antwort)
  if (!r) return null
  return (r.parallel ? TEXTE[sprache].reviewStartenParallel : TEXTE[sprache].reviewStarten)(r.shas.join(' '), r.modell, r.effort)
}

/** Whether a submitted prompt starts a review in the background (in either panel language). */
export const startetParallelReview = (text: string) => /^\s*(?:Review starten|Start review) \(parallel\)/i.test(text)

/** The order the Live button sends: the release procedure of the repo's CLAUDE.md. */
export const releaseBefehl = (sprache: Sprache = 'en') => TEXTE[sprache].release

/** Whether a submitted prompt starts a release to production (in either panel language). */
export const startetRelease = (text: string) => /^\s*(?:Release nach production|Release to production)\b/i.test(text)

/** The mode in `.claude/working-mode` (or the former `.claude/arbeitsmodus`); anything but `fast`/`schnell` counts as careful. */
export const modusAus = (text: string): 'schnell' | 'sorgfaeltig' => (['schnell', 'fast'].includes(text.trim()) ? 'schnell' : 'sorgfaeltig')

/** The order the lightning button sends to switch the mode (CLAUDE.md: the session writes and commits it). */
export const modusBefehl = (jetzt: 'schnell' | 'sorgfaeltig' | null, sprache: Sprache = 'en') =>
  jetzt === 'schnell' ? TEXTE[sprache].modusSorgfaeltig : TEXTE[sprache].modusSchnell

/** The areas listed in the "ohne:" line of a lock switch file (`.claude/sperren` or `.claude/sperren.local`). */
const ohneListe = (text: string): string[] => ((text.match(/^[ \t]*ohne:[ \t]*(.*)$/im) || [])[1] || '').split(/[\s,]+/).filter(Boolean)

/** Whether the machine's override file switches the heavy-load lock off: first word "aus", or "schwerlast" in its "ohne:" line. */
export const schwerlastAusAus = (text: string): boolean => /^\s*aus\b/i.test(text) || ohneListe(text).includes('schwerlast')

/**
 * The override file's text after the heavy-load button was pressed. Only "schwerlast" (and an "aus"
 * line, which switches every area off) is touched; other areas in "ohne:" and other lines stay.
 */
export function schwerlastUmschalten(text: string): string {
  const warAus = schwerlastAusAus(text)
  const zeilen = text.split(/\r?\n/).filter(z => !/^\s*aus\b/i.test(z))
  const liste = ohneListe(zeilen.join('\n')).filter(b => b !== 'schwerlast')
  if (!warAus) liste.push('schwerlast')
  const uebrig = zeilen.filter(z => z.trim() !== '' && !/^[ \t]*ohne:/i.test(z))
  const aus = liste.length > 0 ? [`ohne: ${liste.join(', ')}`] : []
  const alle = [...uebrig, ...aus]
  return alle.length > 0 ? `${alle.join('\n')}\n` : ''
}

/** Whether a submitted prompt starts the review (in either panel language). */
export const startetReview = (text: string, befehl?: string) =>
  befehl === 'code-review' || /^\s*(?:Review starten|Start review)\b/i.test(text)

/** The `/compact …` line of a compact hint (a line of its own, as §3a prescribes), or null. */
export function compactAus(antwort: string): string | null {
  if (!/Compact now|Jetzt komprimieren|\*\*(?:Weiter|Next):\*\*/.test(antwort)) return null
  return antwort.match(/^[ \t]*(\/compact\b[^\n]*)$/m)?.[1]?.trim() ?? null
}

/** The instructions of a `/compact …` line, what `$.session.compact` takes; undefined when there are none. */
export function compactAnweisung(befehl: string | null): string | undefined {
  const rest = (befehl ?? '').replace(/^\s*\/compact\b/, '').trim()
  return rest || undefined
}

/**
 * Whether the Compact button sends the order to go on once its compaction stands (2026-11-10: the
 * person had to write "compacted" by hand each time). Only when the last answer itself carries the
 * compact hint: a hint from turns ago names a goal the conversation has left behind. And never while
 * a model switch is pending: going on is then the "Model + Effort" button's part, on the right model.
 */
export const gehtWeiter = (antwort: string, wechselOffen: boolean) =>
  compactAus(antwort) !== null && !wechselOffen && modellAus(antwort) === null

/** The order the Compact button sends after its compaction. */
export const weiterBefehl = (sprache: Sprache = 'en') => TEXTE[sprache].weiter

/** Whether an answer reports the review's result (the table "Finding | Result", or "Befund | Ergebnis", §5 step 3). */
export const meldetReview = (antwort: string) => /\|\s*(?:Finding|Befund)\s*\|\s*(?:Result|Ergebnis)\s*\|/.test(antwort)

/**
 * Next state after an answer; `alt` is the state before it. `agentenLaufen`: a subagent of the
 * main loop is still at work (the review's reviewer runs in the background past the turn).
 * `sprache` is the language of the review order a recommendation turns into.
 *
 * A review with "Parallel: Yes" never enters `review-laeuft`: its start moves the row on to the compaction
 * (reviewAbschicken) and its spinner comes from `reviewHintergrund`. Its result table, arriving later, is no
 * cut point: with no review running in the row's phase it changes nothing below, only a compact hint of its
 * own answer does.
 */
export function nachAntwort(alt: Hinweis | null, antwort: string, agentenLaufen = false, sprache: Sprache = 'en'): Hinweis | null {
  const review = reviewAus(antwort, sprache)
  const compact = compactAus(antwort)
  // A review recommendation always comes first, even if the same answer also offers /compact.
  if (review) {
    const h: Hinweis = { phase: 'review', reviewBefehl: review, compactBefehl: compact, reviewErledigt: false }
    return reviewInfo(antwort)?.parallel ? { ...h, parallel: true } : h
  }
  const laeuft = alt?.phase === 'review-laeuft'
  if (compact || (laeuft && meldetReview(antwort))) {
    if (alt?.phase === 'review') return { ...alt, compactBefehl: compact ?? alt.compactBefehl }
    const erledigt = laeuft || alt?.reviewErledigt === true
    return { phase: 'compact', reviewBefehl: alt?.reviewBefehl ?? null, compactBefehl: compact ?? alt?.compactBefehl ?? null, reviewErledigt: erledigt }
  }
  // 2026-11-03: a review that ended without a result table (refused, no commits found, answered
  // otherwise) kept the spinner for good. With no subagent left at work, nothing runs any more:
  // the row goes neutral rather than claiming a finished review.
  if (laeuft && !agentenLaufen) return null
  return alt
}

// ---------- Auto mode (2026-11-17) ----------
// The rules for Claude stay as they are (CLAUDE.md §3, §3a, §5): the answer still ends with its hint.
// With auto mode on, the panel acts on the hint itself instead of highlighting a button. What the
// person decides stays with the person: plan approval, a question in the answer, the release.

const HINWEISZEILE = /^\*\*(?:Compact now|Jetzt komprimieren|Next|Weiter|Model|Modell):\*\*|^Plan:|^Phase:[ \t]*planning[ \t]*$/
// a question mark that ends a sentence: behind it a blank, a closing mark or the line's end ("?.", "?x=1" are code)
const FRAGT = /\?(?=[\s"'“”’«»‹›)\]*_|<]|$)/
const ohneCode = (z: string) => z.replace(/`[^`]*`/g, '')

/**
 * Whether an answer asks the person something: a question mark that ends a sentence, anywhere in it,
 * be it prose, a list, a table or a quote. Code is none (the /compact command, the review block, inline
 * code), nor are the hint lines. An "**Open:**" point that merely notes what is pending (a device test)
 * asks nothing: §3a lets the compaction go on.
 *
 * Wide on purpose (review 2026-11-19): a question read as none makes auto mode compact and send the
 * order to go on over the person's head; a rhetorical question read as one only holds a step back,
 * with a toast and the button still there. Where in the answer the question stands is no measure: it
 * came as a bullet under "Open", as a numbered list, before a table of options, three lines from the end.
 */
export function offeneFrage(antwort: string): boolean {
  return antwort
    .replace(/```[\s\S]*?```/g, '')
    .split(/\r?\n/)
    .map(z => z.trim())
    .some(z => !HINWEISZEILE.test(z) && FRAGT.test(ohneCode(z)))
}

/** Whether an answer is the executing model's escalation (CLAUDE.md §4). */
export const eskaliert = (antwort: string) => /OPUS ESCALATION RECOMMENDED|OPUS-ESKALATION EMPFOHLEN/.test(antwort)

export type AutoSchritt =
  | { art: 'modell'; wahl: Modellwahl }
  | { art: 'zurueck'; auf: Vorher }
  | { art: 'eskalation'; auf: Vorher }
  | { art: 'review'; stand: Hinweis; befehl: string }
  | { art: 'compact'; befehl: string; weiter: boolean }

/**
 * What a turn's end looks like to auto mode: the answer, the row's state before and after it, the
 * switch it recommends, the model from before the first switch, and whether a subagent still works.
 */
export type AutoLage = {
  antwort: string
  /** The turn's closing text, when the hint stood in a message before it: a question there counts too. */
  schluss?: string
  alt: Hinweis | null
  neu: Hinweis | null
  wahl: Modellwahl | null
  vorher: Vorher | null
  /** A subagent of the main loop still works, other than a review in the background (that one holds nothing up). */
  agentenLaufen: boolean
}

/** Why a step was held back: the answer asks the person something, or a subagent still works. */
export type AutoWartet = null | 'frage' | 'agenten'

/**
 * The steps auto mode takes after an answer, in order; `wartet` says why one was held back. Only hints
 * of this very answer count: the row keeps a hint for turns, and acting on a kept one would repeat a
 * step with every answer that follows. A step held back is therefore not made up for later: the turn a
 * finished subagent starts no longer carries the hint. The toast says so, and the button stays.
 *
 * A "**Next:**" hint is carried out (compact, model, effort, order). The way back up to the model from
 * before the first switch is taken only for an escalation (§4), ahead of its order. A review
 * recommendation and a compact hint no longer take the work up (2026-12-10, plan token-und-antwortstil):
 * review and compaction run on the model the session has, since a switch rebuilds the whole context in the
 * cache and Opus then fixes what Sonnet could. A question stops the switch (plan approval is the person's),
 * not the review and not the escalation.
 * Since 2026-12-05 it no longer stops the compaction, only the order to go on after it: §3a lets a
 * question and the compact hint stand together, and what the review of 2026-11-19 feared was the order
 * "go on" over the person's head. The chat then waits for the answer, on a compacted context.
 */
export function autoSchritte(l: AutoLage): { schritte: AutoSchritt[]; wartet: AutoWartet } {
  const frage = offeneFrage(l.antwort) || (l.schluss !== undefined && offeneFrage(l.schluss))
  // an escalation decides, not a Next hint beside it: that would send "implement per plan" (review 2026-12-10, M1)
  if (l.wahl && modellAus(l.antwort) && !eskaliert(l.antwort)) {
    if (frage) return { schritte: [], wartet: 'frage' }
    // its result would come in after the compaction, on the other model
    if (l.agentenLaufen) return { schritte: [], wartet: 'agenten' }
    return { schritte: [{ art: 'modell', wahl: l.wahl }], wartet: null }
  }

  const review = l.neu?.phase === 'review' && l.neu.reviewBefehl && l.alt?.phase !== 'review-laeuft' && reviewAus(l.antwort) !== null ? l.neu : null
  // the answer's own compact hint, or the one that stood beside the review whose result just came in
  const befehl = compactAus(l.antwort) ?? (l.alt?.phase === 'review-laeuft' ? l.neu?.compactBefehl ?? null : null)
  const compact = l.neu?.phase === 'compact' ? befehl : null
  const eskalation = eskaliert(l.antwort)

  const schritte: AutoSchritt[] = []
  // while a subagent of the turn still works, its result comes in on this model: no way up yet
  const hoch = l.vorher !== null && !l.agentenLaufen && eskalation ? l.vorher : null
  if (hoch) schritte.push({ art: 'zurueck', auf: hoch })
  if (eskalation) {
    // on the stronger model already there is nobody to hand it to: the person decides
    if (hoch) schritte.push({ art: 'eskalation', auf: hoch })
    // held back by a working subagent: said, not passed over in silence
    return { schritte, wartet: l.vorher !== null && l.agentenLaufen ? 'agenten' : null }
  }
  if (review?.reviewBefehl) {
    schritte.push({ art: 'review', stand: review, befehl: review.reviewBefehl })
    // a review in the background (2026-12-09) stands in nothing's way: the compaction of the same answer
    // follows in the same chain, once the review's own turn has ended. Another subagent at work holds it
    // back, as without "Parallel" (review 2026-12-09, M2); the chain asks again after the review's turn.
    if (review.parallel && review.compactBefehl) {
      if (l.agentenLaufen) return { schritte, wartet: 'agenten' }
      schritte.push({ art: 'compact', befehl: review.compactBefehl, weiter: !frage })
    }
    return { schritte, wartet: null }
  }
  if (compact !== null) {
    if (l.agentenLaufen) return { schritte, wartet: 'agenten' }
    schritte.push({ art: 'compact', befehl: compact, weiter: !frage })
  }
  return { schritte, wartet: null }
}

/** The kind of hint auto mode acts on that an answer carries, or null: what the protocol records. */
export type HinweisArt = 'review' | 'compact' | 'next' | 'eskalation'

export function hinweisArt(antwort: string): HinweisArt | null {
  if (eskaliert(antwort)) return 'eskalation'
  if (modellAus(antwort)) return 'next'
  if (/REVIEW RECOMMENDATION|REVIEW-EMPFEHLUNG/.test(antwort) && /(?:Opus review recommended|Opus-Review empfohlen):\s*(?:Yes|Ja)/i.test(antwort)) return 'review'
  if (/Compact now|Jetzt komprimieren/.test(antwort)) return 'compact'
  return null
}

/**
 * The line the panel puts beside each prompt, unseen by the person (CLAUDE.md §3 "Compare before you
 * recommend"): the system prompt names the model, but nothing names the effort, and a guessed one made
 * Claude stop with "**Next:**" for nothing. Since 2026-11-11 it also reminds of the compaction hint at a
 * cut point (§3a), which a review recommendation used to block for good. Since 2026-11-17 it names the order
 * "choose, then compare": "Same model → carry on" as the first words read as "stay where you are", and a
 * switch to Sonnet was hardly ever recommended. About 110 tokens, behind the prompt: no extra request, the
 * prompt cache stays. Since 2026-12-05 it names the planning and both directions: it spoke only of
 * Opus → Sonnet, and a session switched down planned the next task on Sonnet. It also says that the panel's
 * own order has settled the choice: it carries this line too, and without that two models could hand the
 * phase back and forth.
 */
export function kontextZeile(aktuell: Vorher | null): string {
  const lauf = aktuell ? `running ${modellKurz(aktuell.modell)}${aktuell.effort ? ` ${aktuell.effort}` : ''}. ` : ''
  return `may-kit: ${lauf}A new task that needs planning (CLAUDE.md §1) and every turn that changes files start with the model choice (§3, for planning §2): pick by the criteria as if nothing ran, then compare — same model → **Model:** line and carry on; other model, either way → **Next:** (before planning with the line Phase: planning). The panel's order "… (now <model> <effort>)." has settled the choice for its phase. At a cut point end with **Compact now:** (§3a); a review recommendation or an open question does not block it.`
}
