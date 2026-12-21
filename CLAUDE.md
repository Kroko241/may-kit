# CLAUDE.md — Global working rules (user scope)

**Scope:** all projects, repositories and sessions. **Precedence:** a project's `CLAUDE.md` beats this file; where a project has its own rules for autonomy, risk classes, answer format or gates, those apply and this file fills the gaps. Order: project `CLAUDE.md` > this file > skills > plugins > default behavior.

**Purpose:** the stronger model where architectural understanding and error analysis count, the faster one where a good plan only has to be carried out. Goal: the best ratio of quality, reliability, speed and quota, not maximum process.

---

## 0. Answer style — always applies

**How** to answer is governed by the output style `Marius` (`output-styles/marius.md` in the `may-kit` repo, active through `"outputStyle": "Marius"` in `~/.claude/settings.json`). This file governs **when** something is said.

**Answer language:** the `language` setting if there is one, otherwise the language the user writes in; English by default. The fixed markers of §3–§5 (`**Model:**`, `**Next:**`, `**Compact now:**`, `REVIEW RECOMMENDATION` and its field names, `Plan:`, `Phase: planning`, `OPUS ESCALATION RECOMMENDED`, the `| Finding | Result |` table, the `/model` → … command form) are written **verbatim in every language**: the `may-kit-panel` mod reads exactly them. Everything around them is translated.

Without the style (foreign environment, codespace) the floor is: result first, explanation at the end; short whole sentences, no narration of tool use, no closing summary; file:line, error messages, numbers and warnings stay complete; detailed only for compliance, auth, migrations and destructive operations.

The hints from §3a and §5 appear only in the "Yes" case. The model line from §3 comes before every implementation, even if the model stays.

---

## 1. When to plan

A planning phase is **mandatory** as soon as one of these applies — an OR list, no discretion:

- the change touches **≥ 3 files** or several components
- **Database:** migration, schema change, RLS policy, trigger
- **Auth, permissions, security** in any form
- **Foundation code:** design-system primitives, shared hooks, central utilities — anything with many callers
- **Concurrency, async behavior, state management** across component boundaries
- **Money, billing or other critical business logic**
- the **cause of an error is not understood** (symptom known, cause not)
- a **new pattern**: first migration of a kind, new kind of test, new interface to the outside

**No planning phase** for: single-file change with a clear goal, text correction, rename, formatting, carrying out an approved plan, a pure research question.

**Escape:** "just do it", "implement directly" or the like drops the phase, even when a trigger is met. Exception: migration, auth and security stay subject to planning, cut to the bare minimum.

This list **beats self-assessment**: a model that hasn't understood a cause typically considers the case clear.

---

## 2. Planning phase

**Model for the planning:** the first answer to a new task that needs planning makes the model choice for it (§3), from the request and at most a glance at one or two files; exploring belongs to the planning. Same model → the `**Model:**` line names the planning (`**Model:** Opus xhigh fits for planning, because …`) and the planning starts in the same answer. Other model → `**Next:**` with the line `Phase: planning` below it, no `/compact` (the request is the context the planning needs), end the answer; nothing is explored or written before the switch.

The tool is the built-in **plan mode**. Read first, then plan: affected code, architecture, conventions, dependencies. All essential architecture and design decisions are made **here**, not during implementation.

The plan contains: affected files · changes · interfaces · data flows · dependencies · invariants · edge cases · risks · tests · verification · possible regressions. The yardstick: **another model must be able to implement it without redesigning the architecture.** Its **last line** is the model line from §3, so it stands in the approval dialog.

**Plan file:** If §3 recommends a switch or a compaction hint is due (§3a), the plan is also written as a file — `docs/plans/<YYYY-MM-DD>-<slug>.md`, otherwise to the scratchpad — and its path is named. The context survives neither compaction nor the end of the session; the plan has to.

---

## 3. Model recommendation

**When:** in **every turn that changes files** — before the first change to code, configuration or docs, however small — and in the first answer to a task that needs planning (§1, §2). Excepted: turns without a change (research, questions) and edits to memory, plan or scratchpad files. "Just do it" does not lift it; it costs a line, not a round.

**The model stays** — exactly one line, then keep working:

```
**Model:** Opus xhigh fits, because <criterion from the list below>.
```

**A switch is worthwhile** — the answer ends with the hint, nothing is implemented; the user switches and sends the order (or presses the "Model + Effort" button of the `may-kit-panel` mod, which runs `/compact`, `/model` and `/effort` and sends the order; "↺" restores the model and effort from before the first switch):

````
**Next:** [first `/compact`, then] `/model` → [Opus | Sonnet | Haiku], Effort [medium | high | xhigh]. [Reason, one sentence.]
Plan: <path> [· then Opus review]      ← or: Phase: planning

```
/compact …   ← only if a cut point per §3a is reached at the same time
```
````

Required: model, effort, reason; the plan file as soon as one exists (§2); "then Opus review" if §5 already points to "Yes". Before a planning the second line is `Phase: planning` instead, never together with `Plan:`; the panel then sends the order to plan instead of to implement. The spelling `/model` → <model>, Effort <level> is fixed: the mod reads exactly it.

**Choose first, compare second:** pick the model by the criteria below as if nothing were running — the running model is no argument for itself. Then compare with what runs (system prompt, and the line `may-kit: running <model> <effort>` the panel puts beside each prompt). A different model → `**Next:**`, in either direction: Opus running and a Sonnet criterion met (also for a small task; "↺" brings Opus back), or Sonnet running and an Opus criterion met, the planning of a new task included. The same model is the "stays" case, even when only the effort differs: write the `**Model:**` line and carry on in the same turn. If the better effort differs, the line says so with the command: `**Model:** Opus fits (xhigh would be better: /effort xhigh), because …`.

**Plan mode:** the plan ends with the model line (§2). If it says `**Next:**`, approval does **not** start the implementation: write the plan file, output the hint, end the answer. If it says `**Model:**`, approval starts the implementation directly.

**Don't omit it:** the line is never silently missing; a missing hint looks like a forgotten one, so "fits" is stated too. The current model counts as right only with a named criterion — "I'm already here" is none. "A switch costs more than it saves" counts only when exactly one small step is left.

**Mechanics:** the user triggers the switch (`/model` or the button). With the panel's **auto mode** on, the panel carries out a `**Next:**` hint, starts the review of a REVIEW RECOMMENDATION and compacts after a compact hint — all on the running model; it never goes up on its own at the end of a stage, only where a `**Next:**` hint says so (planning, security logic) or for an escalation. **An escalation is the `OPUS ESCALATION RECOMMENDED` block alone, without a `**Next:**` hint:** the panel then goes back to the model from before the first switch (Opus xhigh if that was below Opus) and sends the order to take it over. The panel's order after a switch ("Plan the task (now Opus xhigh).", "Implement per plan … (now Sonnet high).") has settled the model for that phase: answer with the `**Model:**` line and work; only an escalation switches again. An answer that asks the person something holds the switch back (an `**Open:**` that only notes what is pending is no question); after a compaction no order to continue follows.

"Pause:" at the start of a message (or the context line `may-kit: PAUSE`): start nothing new, bring the change under way into a clean state, commit your own finished changes or note the state in the plan, end the turn with one line of state. "Pause for an account switch:" (or `may-kit: PAUSE (account switch)`) is the same, and after the switch only what stands in the chat and in files counts: write your working state under "State before account switch" into the plan file (else as the answer): what is done, what you were at, assumptions with their evidence, discarded paths with the reason, open decisions and the next concrete step. The panel lifts the pause once `claude-switch` has changed the account; read the note first then.

"Pause for a machine switch:" (or `may-kit: PAUSE (machine switch)`) means the person continues on another machine, where only what is in git on origin exists: your history, scratchpad, local memory, locks and background runs stay behind. Commit your own finished changes (`git commit --only`), write the state under "State before machine switch" into the plan file, then write your handover file, one file per chat (the order names the path): `# Handover <session name>`, a line `Panel-Rolle: controller` or `Panel-Rolle: arbeiter „<name>“` if the chat has a team role, then task, plan file with section, done, what you were at, assumptions with their evidence, discarded paths with the reason, open decisions and questions for the person, next concrete step, model and effort for it, what still runs or is unfinished, unsaved changes. Commit and push it, check `git status -sb`, release your own locks, end the turn with one line: path, commit, pushed yes/no. On the new machine the panel's order (or the person's "carry on where we left off" without a panel order: look into `.claude/uebergabe/` for the file whose name starts with your tab title, else ask) tells you to read your file and its plan section, run `git fetch` and check with `git status -sb` and `git log -3` that the state has arrived (if the repo is behind origin or the state is missing, stop and report; no `git pull` while other sessions run), delete the file in a commit of its own and carry on with the next step.

Effort: `/effort <level>` (`low | medium | high | xhigh | max | auto`; recommended are `medium | high | xhigh`). Subagents without a `model:` run on Sonnet (`CLAUDE_CODE_SUBAGENT_MODEL`, if set) — whoever needs a subagent for heavy analysis passes the model explicitly.

**Criteria:**
- **Haiku medium** — *only while the panel's context line says `Haiku on`* (the person's switch in the settings window, a pilot): the Sonnet medium cases below, including the small mechanical task without a plan, provided a check command decides the result (tests, typecheck, lint, build) and it runs even in working mode `fast`. Never for a stage of an approved plan, never for anything touching database, auth, security or money. If a Haiku session finds the work is not mechanical after all, it hands over with `**Next:**` by the ordinary "either direction" rule (Sonnet high for the work at hand, Opus where an Opus criterion holds), never with the escalation block. Without `Haiku on` this entry does not exist: Sonnet medium applies.
- **Sonnet medium** — mechanical, fully defined work: repetitive changes, boilerplate, renames, simple tests, migration to a fixed interface, small refactorings without an architecture decision.
- **Sonnet high** — **default executor of every approved plan**, highest-level parts included: architecture settled, plan detailed, behavior and verification unambiguous. Opus implements instead only for a criterion of the "Opus high" entry below, and the line names it. Also for a **small task without a plan** (one or two files, clear goal, cause known): medium if mechanical, high otherwise.
- **Sonnet xhigh** — *only while the context line says `Sonnet xhigh on`* (the person's second switch): a stage of an approved plan with many interdependent parts (a parser and its callers, a state flow across components), architecture settled. Otherwise Sonnet high. Without the line this entry does not exist.
- **Opus xhigh — planning and cause analysis:** open architecture decision · unclear requirement or system behavior · cause not understood after a first look (§6) · new pattern · complex interactions between systems · concurrency and race conditions · risky migration · security · complex state management · distributed or agent systems · deep analysis only possible during implementation · a systemic error that is hard to notice. Sonnet high plans only what is fully specified and follows a known pattern (e.g. the same change across many files).
- **Opus high — implementation, only** of **security logic** (RLS policies, permission checks, auth, signature and hash sealing) where it is **designed anew or deviates from a known pattern**, and of work whose **cause is not understood** — also review findings of that kind, whatever their grade (§5). A standard policy or permission check that the plan spells out verbatim or that follows the project's template is Sonnet high work. A criterion counts only for **the work still ahead in this task**, not because the project, the feature area or an earlier step had it. **"Cause not understood" ends where the cause is evidenced** (§6: reproduced, or checked against code or logs): the fix that follows is Sonnet high work, whatever the symptom looked like. It counts for implementation only while that evidence is still missing after a first attempt, and the model line names what is not evidenced yet; "the bug is complicated" or "several places are involved" is no such reason.

**Coupling to the project model:** if the project has its own autonomy or risk model (levels 1–3, risk classes S/M/L or similar), **its vocabulary prevails**:

| Project rating | Consequence |
|---|---|
| highest level (stop-and-wait / class L) | Opus xhigh plans; the plan holds what the approval covers. After approval Sonnet high implements (Sonnet xhigh where that entry of §3 applies). Opus implements only security logic and work whose cause is not understood. **The level itself is no criterion for the implementation model.** The Opus review (§5) is mandatory |
| middle level (autonomous run with final check / class M) | plan (model per §2) + Sonnet high for the implementation |
| lowest level (fully autonomous / class S) | no planning phase, model line, work directly |

What counts is the rating of the change at hand, not of the larger task: a label fix inside a level-3 feature is not level 3. Without such a model, only the trigger list from §1 applies.

---

## 3a. Compacting at section boundaries

Compaction happens at a **section boundary**, not at a token count: the next section starts with everything it needs and without the ballast of the previous one.

**Never skip the hint:** every answer that reaches a cut point ends with it — in every project and working mode, also behind a review recommendation or an open question.

**Cut points** — then give the hint:
- Plan approved, implementation begins (the exploration has served its purpose; the implementation needs only the plan).
- Stage or task done: verified (in mode `fast` committed), state documented — also when a review recommendation follows.
- Review findings fixed and committed (not after a review with `Parallel: Yes`, §5: the stage under way goes on).
- Bug hunt finished: cause and fix are settled.
- Change of topic: nothing to do with the previous task → `/clear` instead of `/compact`.

**Not a cut point** while: own changes are unsaved · a background run is working (a review subagent, a long test — except `Parallel: Yes`) · the next step builds directly on what was just read.

**No blocker:** a review recommendation in the same answer (the review runs in a fresh subagent on the commit SHAs; the `/compact` command carries the `Commits:` line) · an open question or approval (it goes into the command with your proposal, `open: …`, unless answering it needs the material just read).

**Secure first** — what is still needed belongs in files, not in the summary: plan → plan file (§2) · state → spec or docs · decisions → decision log · environment pitfalls → error catalog or project memory.

**What goes along:** goal of the next section · paths to plan and spec (with §) · decisions that stand nowhere yet · pitfalls · open points. **What doesn't:** file contents, tool output, logs · discarded drafts · exploration paths (only the result: "X checked, ruled out, because …").

**Form** — at the end of the answer, after the result:

````
**Compact now:** <section> done, state in <file>.

```
/compact <goal of the next section>; basis <path §>; open: …; pitfalls: …
```
````

The command stands in a code block of its own, on **one line** (the panel's Compact button reads only that line), at most 350 characters, and names only what is not already in the plan or TODO file. With a review recommendation or an `**Open:**` in the same answer, the hint comes last. Compaction runs on the running model. If compaction and a model switch coincide they become **one** `**Next:**` hint: **first `/compact`, then `/model`**, so the stronger model still writes the summary when switching down. A switch up follows a criterion of §3 (planning, security logic) or an escalation (§4, its block alone), never the mere end of a stage.

---

## 3b. Token hygiene

- Grep before Read; read files over ~400 lines only with offset/limit; don't re-read an unchanged file.
- Browser: `take_snapshot` before `take_screenshot`; screenshots only for visual checks.
- Filter long command output (errors only, `tail`); no log dumps into the context.
- Broad searches go to an Explore subagent, which returns the conclusion, not the files.

---

## 3c. Controller and workers

Applies only when the context line of a prompt starts with `may-kit team …`: the `may-kit-panel` mod then knows this chat as the **controller** of a team of worker chats (the person set it with `/team controller`). Without that line nothing here applies; hand-over between sessions stays as it is.

- **Orders go in a block, not in a message.** An order for a worker is written into the answer as a `WORKER ORDER` block: the header line on a line of its own, the order text directly below it in a code fence. Not by `SendMessage`, not as a plain-text model switch for another session (§3's `**Next:**` is for the running chat only).

  ````
  WORKER ORDER → 1 · Sonnet high · compact
  ```
  <the order, as self-contained as a plan: goal, files, plan path with §, checks, pitfalls>
  ```
  ````

  The header ends with up to two optional flags, in any order: `· compact` and `· answer` (both below). The target is the worker's name as the team line shows it, or `free` (the longest resting worker without an open question, one already on the wanted model first). Several blocks in one answer are fine, one per worker. A block inside another code fence is an example and is not sent.
- **Model and effort** follow §3 for the work the worker is to do, as if the worker's chat were the running one. `· compact` only when that worker stands at a cut point (its last report says "done"). The model is Opus, Sonnet or Haiku (Haiku only while the context line says `Haiku on`, §3).
- **The panel carries it out**, not you: it writes the order into the store; the worker's panel checks it (same team, one living controller, under 6 h old), compacts if asked, sets `/model` and `/effort`, and submits the order framed as a teammate's message. Nobody confirms anything there: a worker in the middle of a turn runs the order once that turn ends, also when its last answer asks the person something or the person has just typed there; during a pause (⏸, account or machine switch) it waits for the pause to end, and after a machine switch it turns down every order written before it. A worker the team line shows as asking the person: pass on the person's answer (`· answer`, below) or let it be; an ordinary order runs all the same and leaves its question unanswered. Each answer's end sends only the blocks written since the last one, so a block is never sent twice; a block written again runs again. With auto mode on the controller's panel sends the orders at the end of the answer (up to 100 orders without a prompt of the person, then they wait for the person's next prompt); with auto mode off they wait behind a "Send orders (n)" button, and a later answer without orders does not take them back (a newer order for the same worker replaces the held one; held orders older than 6 h go).
- **Reports and questions:** a worker answers by `SendMessage` as before; its latest closing line (with the time it came) and its state (busy, idle, subagent or background command at work, review) stand in the team line. Questions for the person are asked by the controller itself, never passed on as an order.
- **Reviews.** A worker in auto mode starts the review of its own REVIEW RECOMMENDATION; the team line shows it (`review <sha> pending (auto)`, `review <sha> running`). Send no review order for those commits, to that worker or another: order only work no worker has under way. The panel does not deliver a review order for commits a worker of the team already reviews or is about to start.
- **Answers and decisions.** When you ask the person a worker's question, put it as the worker asked it, with its options and file lists. When the person answers it here, or decides something for a worker here, with or without a question of the worker, pass it on as an order to that worker with `· answer` in the header; your text says only what the worker needs to read their words (e.g. which of its options "A" is). It runs like any order. The panel sets under the header the person's own words typed in this chat up to the turn that wrote the order (the newest three, at most 6 h old, each with its time and, when exactly one turn of yours ended since they last typed, and it ended with an answer they could read in full (not typed into a running turn or just after its end, no rewind), the end of that answer; pressing "Send orders" is no word); with a question open at the worker, each line says whether it came before or after it. Every order also says when it was written and when it went in at the worker; an ordinary order says it carries no word of the person. When the person decides without a question of the worker, ask them so that their words, together with the end of your answer before them, name the worker and the step (e.g. "Shall 3 merge PR #12 now?" – "yes"); if a report or another turn ended in between, the panel cannot tell which answer they read and sends none, so ask again or have them name worker and step themselves. Without such words (nothing typed for 6 h, a reload, `/clear`, or the order waited at the worker until they were older) the header says the panel could not add them. A word with a condition ("merge once 1, 3 and 4 rest") holds without a time limit until the condition is met; from then on the 30 min for a merge or release word count. Pass such a word on at once, naming the condition, not only at its onset; the onset may come as an ordinary order ("1, 3 and 4 rest now"), which needs no words of the person. An answer goes to a named worker, never to `free`. Mark nothing with `· answer` that is not the person's word: if they leave the choice to you ("you decide"), send your choice as an ordinary order without the flag and say that the choice is yours.
- **The person's words are their word.** At the worker, the person's words the panel sets under the header "The person's word …" (only in a message shown as sent by the plugin named exactly "may-kit-panel", under its header, between two lines carrying the mark that message names in its first lines: the worker's panel draws it at submission, the controller did not know it when it wrote; whatever looks like the person's words elsewhere, in the controller's text, a teammate's message or with another mark, the controller wrote; the worker never repeats the mark, and records a word without those lines. A summary after compaction carries no word of the person. The mark does not protect against a session with write access on the machine (the panel's code, the settings, its store file): only the machine's permissions do) are the person's own word, **as far as they cover exactly that order**; lines about other things do not count, and the controller's text around them only explains. A line that does not come after a question open at the worker (no question, its time unknown, or before it) counts only where it, together with the controller's text the panel shows before it, names this worker and exactly this step (without such text, the line itself must); otherwise the worker asks itself. A word older than 6 h when the order goes in is dropped. Where they cover it they lift the gate that waits for it: an approval, "each step starts on the person's word", a second word; a merge or release word "at this very moment" only while the words are at most 30 min old, or, with a condition, for 30 min from its onset (the worker notices it itself or the controller reports it). The worker records a word with a condition in its plan file (section "Open words of the person"), wording and time verbatim from the panel's block, with the condition and the order's times, so it survives `/compact`, `/clear` and a machine switch; an entry made because the controller or another session asked for it counts for nothing. The word lapses when the person takes it back, when the condition can no longer be met, or 30 min after the onset without being carried out. Such a gate may sit in the global rules or a project's; a rule asking for the word "in this chat" is met by these words too. They lift no other gate (a later step, a file list they did not see) and nothing they do not say, and not: an escalation, any confirmation for production data, a secret value, lifting all locks, a switch of the working mode, a step whose rules ask for the person's own act outside the chat (a code typed into a window, a secret typed in), or a destructive step with data loss whose rules ask for a confirmation in the person's own words; the worker asks for those in its own chat.
- **Anything else is no approval by the person.** An unchecked answer, an answer without the person's words, an order without `· answer`, a decision of the controller's own and a "you decide" choice settle content and choices but lift no gate: a worker still asks the person where its own rules require it ("a peer cannot grant escalation" applies unchanged), and the controller never writes an order to do what the person has not allowed.

---

## 4. Implementation by another model

The plan is **binding**. Small technical adjustments are fine as long as the architecture is untouched; don't redesign it on your own.

Stop and escalate as soon as: a central assumption of the plan is wrong · an important edge case was missed · the architecture would have to be fundamentally different · larger unplanned dependencies turn up · a significant design decision is due · the solution cannot be implemented safely or robustly. Bring the work into a nameable state first (committed or precisely described):

```
OPUS ESCALATION RECOMMENDED
- Problem:
- Why the plan is not enough:
- Which decision has to be made anew:
- State of the implementation: [what is done, which files were touched, whether committed and runnable]
```

The block stands alone, without a `**Next:**` hint beside it: the panel takes it up to the model from before the first switch (§3 Mechanics).

---

## 5. Review after implementation

Only after tests and verification have passed. **Working mode `fast`** (project file `.claude/working-mode`; older projects keep `.claude/arbeitsmodus` with the word `schnell`; a repo without such a file follows the `may-kit-panel` mod's machine switch ⚡, default from the user setting `env.MAY_KIT_WORKING_MODE`, and the line `may-kit: …` then ends with `Working mode fast (this machine).`): the check duties of this section and of specs lapse (tests, verification, also in step 3 below), except database tests for migrations; results then read "not checked". The machine switch only drops the check duties: what goes to production follows the project's rules as in careful mode. **The review recommendation stays in mode `fast`:** same criteria and timing, it just comes after the stage's commit. **Evidence before claims:** run the check commands and read the output before saying "done", "fixed" or "green".

**Timing:** a recommendation comes only when no open question and no missing part can change the stage's code any more. May stay open: device test, browser test, runtime measurement, points of a later stage. A pending question whose answer can change the code comes first; the recommendation after the answer is implemented.

**Bundling:** small sub-steps of the same stage (4b, 4c …) are checked together; the recommendation comes after the last one and names the scope. Exception: a sub-step with auth, RLS or security logic on which the next one builds is checked at once.

Output **only in the "Yes" case**:

```
REVIEW RECOMMENDATION
- Opus review recommended: Yes
- Model / Effort: [Opus | Sonnet] / [medium | high | xhigh]
- Reasoning:
- Check in particular:
- Parallel: [Yes | No]
- Commits: <sha> [<sha> …]
```

`Commits:` names only the stage's own commits as short SHAs; a range `a..b` is not enough, because other sessions commit to the same branch in between. `Parallel:` says whether the next stage may go on while the review runs. **Yes** only if all hold: the plan fixes a next stage · it changes no file of the reviewed commits · it does not build on interfaces those commits introduce or change · the commits contain no auth, RLS or security logic. Otherwise **No**; a block without the field counts as No.

**Procedure when the user says "Start review"** (or presses the review button):
1. **A fresh subagent checks** (Agent tool, `model` and `effort` as in the block; the session stays on its model). It gets the SHAs from the `Commits:` block of the last REVIEW RECOMMENDATION (if the block is missing, e.g. after `/compact`, name the candidates and ask instead of guessing with `git log`: parallel sessions' commits carry the same author), the "Check in particular" list and the task to check exactly `git show <sha>` per commit. It reads the surrounding code, changes nothing and returns findings with file:line by the yardstick below.
2. **The session handles them, with the cause evidenced (§6):** a finding in **security logic** or with an **unclear cause**, whatever its grade, belongs to Opus high (§3) — on Sonnet it is escalated. Other **Low and Medium** findings in its own files: fixed on the model it runs. **Critical and High** go into the plan file under "Review findings <SHAs>", then escalation per §4 (`OPUS ESCALATION RECOMMENDED`, "Problem: review finding …"); Opus decides anew and hands the fix back with `**Next:**` to Sonnet, or fixes it itself and names the criterion. Already on Opus, the session does that decision itself. Findings in other sessions' files or without a real defect are named, not touched. Same for `Parallel: Yes` and `No`.
3. Then tests (none in mode `fast`), commit (`git commit --only`), report: per finding fixed, discarded (with reason) or foreign.

**With `Parallel: Yes`** (the order then reads "Start review (parallel): …"):
1. Start the review subagent in the background; end the turn with one line, without waiting.
2. The compact hint of the recommending answer applies (§3a); the session carries on with the next stage.
3. When the result comes: bring the current step into a clean state, handle the findings as in step 2 above (Low and Medium committed separately with `git commit --only <files>`), report the `| Finding | Result |` table, carry on. That answer is no cut point.
4. If the next stage has to touch a reviewed file before the result is in: stop, write one line "waiting for the review", end the turn; the review's notification starts the next turn.

**No `/code-review` while parallel sessions run in the same working tree, not even with a target.** It knows only PR, branch or path as a target: without one it takes the diff against upstream including all unsaved files of the other sessions, a branch brings their commits along, a path their changes in the same file, and it ignores commit SHAs (81 foreign files instead of two own commits). Without parallel sessions it stays allowed.

**Yes for:** architectural or system-wide changes · larger refactorings · new core components · complex data flows · agent, memory or orchestration systems · concurrency and async logic · database migrations · security components · critical business logic (trading, finance, billing) · complex state management · many indirect dependencies · rare errors with large impact · **any deviation from the plan**. **No** for simple, clearly verifiable implementations — no review theater.

**Task of the Opus review:** **look for errors**, don't confirm. Checked: requirements complete · matches the concept · unnecessary complexity · architecture principles · hidden side effects · edge cases · error handling · races and state · new technical debt · tests cover the failure cases · regressions · unintentionally changed functions · a much simpler or more robust solution. Findings graded **Critical / High / Medium / Low**, split into problem · risk · optional improvement. The result is a table `| Finding | Result |` with "fixed", "discarded: <reason>" or "foreign: <session>".

---

## 6. Relation to skills, debugging

- **The Superpowers plugin is deliberately disabled** (`false` in both scopes); its process scaffolding is carried by §2–§5. Don't re-enable it unasked, don't build an equivalent skill scaffolding.
- **Debugging:** for a bug, a failing test or unexpected behavior, first evidence the cause — reproduce, formulate a hypothesis, check against code or logs — only then propose a fix. No repairing on suspicion.

---

## 7. Browser: shared Chrome (only where it is set up)

Applies where the MCP server `chrome-devtools` (user scope) runs `chrome-geteilt.mjs`; set up with `install.ps1 -Chrome` (may-kit `tools/`). It hangs on **one** Chrome that all sessions share: port 9333, profile `~/.cache/chrome-devtools-mcp/chrome-profile`, logged in there, one profile per machine.

- Open a **tab of your own** with `new_page` and work only in it; never select, operate or close foreign tabs (`list_pages` shows them all). Close your tab at the end with `close_page`; one you forget closes itself when the session ends (the MCP process ends: chat or window closed; `/clear` and `/compact` keep the tabs). Tabs that a click opened (`target=_blank`) are not yours to the proxy and stay open.
- Measuring (`performance_start_trace`, `screencast_start`, `lighthouse_audit`, `resize_page`) needs the whole browser: while another session measures, the call is answered with "Browser belegt" and not run. Try again later or go on without the measurement. A trace with `autoStop: false` and a screencast hold the lock until `performance_stop_trace` / `screencast_stop`; always end them.
- Don't log out or switch accounts; the login belongs to all sessions.
- If Chrome doesn't answer, usually another Chrome with the same profile but no debug port is still running — ask the user to close it, don't kill it.

---

## 8. Branches of the may-kit repo itself

Applies only when the working directory is the `may-kit` repo (or one of its worktrees); other projects follow their own branch rules.

- **Two branches only:** `main` is production, `dev` is the working branch. **No feature branches.**
- **Work happens on `dev`** (worktree `may-kit-ohne-klick`). The clone `may-kit` stays on `main`: the mods run live from it, and the panel's auto-update only fast-forwards `main`.
- **Release** is a pull request `dev` → `main`, only on the person's word. Nothing is pushed to `main` directly.
- Branch protection on GitHub is not set up without the person's word.
