# Günstige Worker-Modelle für das may-kit — Recherche vom 21.12.2026

Grundlage für eine spätere Planung (noch kein Plan, nichts umgesetzt). Die Zahlen stammen fast nur aus
Vergleichsblogs und Drittseiten; sie widersprechen sich oft und wurden nicht gegen die Preisseiten der
Anbieter geprüft. Vor einem Kauf die offizielle Preisseite lesen.

## Vorgaben von Marius (21.12.2026)

- Claude bleibt Hirn und Controller: Opus plant, Claude prüft (Review).
- Die Umsetzung eines Plans übernimmt ein externer Agent auf einem anderen, günstigeren Modell. Er meldet
  sich, wenn er fertig ist, danach werden seine Änderungen reviewt.
- **Abo statt API** (fester Monatspreis, keine Abrechnung nach Tokens).
- **Chinesische Anbieter sind erlaubt.**

## Kurzfazit

1. **Kostenlos trägt nicht für echte Agentenarbeit.** Die großzügigen Gratisangebote wurden 2026 eingestellt
   (Gemini CLI am 18.06., Qwen Code OAuth am 15.04.) oder sind sehr knapp (OpenRouter 50 Anfragen am Tag;
   eine Aufgabe braucht 20–40). Für einen ersten Rauchtest mit ein, zwei Aufgaben reicht kostenlos aber.
2. **Brauchbar ab etwa 10–20 $ im Monat.** Am besten passen die Abos, die direkt in Claude Code laufen:
   **GLM Coding Plan Lite (Z.ai, ca. 18 $)** und **Kimi Plus (Moonshot, ca. 19 $)**. Kimi beschreibt die
   Einbindung in Claude Code in der eigenen Doku.
3. **Der externe Agent muss kein fremdes Programm sein.** Claude Code selbst kann im Hintergrund (`claude -p`)
   mit einem GLM- oder Kimi-Abo dahinter laufen. Dann gelten dieselbe CLAUDE.md, dieselben Hooks (Sperren)
   und dieselben Marker; nur das Modell wechselt. Anthropic unterstützt Fremdmodelle in Claude Code nicht
   offiziell, es funktioniert laut mehreren Anleitungen trotzdem. Nicht selbst geprüft.
4. **Breiteste Auswahl für wenig Geld: OpenCode Go (ca. 10 $).** Ein Abo, rund 30 Modelle (u. a. DeepSeek,
   GLM, Kimi), Hosting EU/US. Aber eigene CLI: CLAUDE.md, Hooks und Sperren des may-kit greifen dort nicht
   ohne Weiteres.

## Berichtigungen zur Idee

| Annahme | Stand der Recherche |
|---|---|
| „Es gibt bestimmt was Kostenloses“ | Für einen Test ja, für den Alltag nein (siehe oben). |
| „Das ist billiger“ | Mit Abos nicht billiger pro Aufgabe, sondern **zusätzliches Kontingent** neben dem Claude-Abo. Es lohnt sich, wenn das Claude-Kontingent der Engpass ist, z. B. statt eines weiteren Claude-Accounts oder einer höheren Stufe. |
| „Ein externer Agent, also ein anderes Programm“ | Nicht nötig: Claude Code mit anderem Modell dahinter behält Regeln, Hooks und Marker. Ein fremdes Programm (OpenCode, Codex, Vibe) müsste die may-kit-Regeln erst über eine eigene Datei bekommen. |
| „Danach wird reviewt, fertig“ | Schwächere Modelle liefern vermutlich mehr Befunde. Nacharbeit läuft dann wieder auf Claude und kann die Ersparnis auffressen. Genau das muss der Pilot messen. |

## Abos im Überblick

| Abo | Preis/Monat (lt. Quellen) | Modelle | Direkt in Claude Code | Daten / Training |
|---|---|---|---|---|
| **GLM Coding Plan Lite** (Z.ai, China) | ca. 18 $ (Pro 80 $, Max 168 $) | GLM-5.3, GLM-5.3-Flash | ja, Endpunkt `https://api.z.ai/api/anthropic` | Bedingungen für Einzel-Abos unklar, kein Opt-out gefunden |
| **Kimi Plus** (Moonshot, China) | ca. 19 $ (Pro 39 $) | k3.1-pro, kimi-for-coding | ja, laut Kimi-Doku `https://api.kimi.ai/coding/` | Training standardmäßig an, Opt-out per Mail (laut Nutzern umständlich) |
| **MiniMax M Plan Go** (China) | ca. 22 $ | MiniMax-Modelle | laut Vergleichsseiten ja | nicht geprüft |
| **Alibaba Token Plan Lite** (China) | ca. 6 $ (Qwen Coding Plan Pro 50 $) | Qwen | Qwen-Plan laut Vergleichsseite ja | nicht geprüft |
| **OpenCode Go** | ca. 10 $ (Go Plus 40 $) | ca. 30, u. a. DeepSeek V4.1 Flash, GLM-5.3, Kimi K3.1 | nein, eigene CLI (`opencode run`) | Hosting EU/US, Anbieter mit Training gesperrt (Eigenangabe) |
| **ChatGPT Plus** (OpenAI, USA) | ca. 20 $ | GPT-Modelle über Codex CLI | nein, eigene CLI | nicht geprüft |
| **GitHub Copilot Pro** (USA) | 10 $ mit 15 $ Guthaben | Auswahl, mehr erst bei Pro+ (39 $) | nein, Copilot CLI | nicht geprüft |
| **Mistral Vibe Pro** (EU) | ca. 15 $ | Mistral Medium 3.5, Devstral 2 | nein, Vibe CLI | Training auf Free/Pro standardmäßig an |
| **Google AI Pro** (USA) | ca. 20 $ | Gemini über Antigravity CLI | nein | Skripte teilen das Kontingent und unterliegen Missbrauchsschutz; ob ohne Oberfläche nutzbar, widersprüchlich |

Limits sind überall in Fenstern gezählt (meist 5 Stunden und eine Woche), die genauen Mengen ändern sich häufig
und sind je Quelle verschieden.

## Kostenlos — zum Testen

| Angebot | Was geht | Haken |
|---|---|---|
| OpenCode Zen, Gratismodelle (z. B. „DeepSeek V4 Flash Free“, „Big Pickle“) | Rauchtest mit `opencode run` | nur befristet, nur über die OpenCode-CLI |
| OpenRouter `:free` | einzelne Aufgaben | 50 Anfragen/Tag, 1.000 nach 10 $ Guthaben; Modellliste wechselt |
| Z.ai GLM Flash (gratis) | einzelne Aufgaben | API-Schlüssel nötig, kleines Modell |
| GitHub Copilot Free | Copilot CLI | Guthaben nicht veröffentlicht, Modell nicht wählbar |
| ChatGPT Free | Codex CLI | sehr knapp |
| Gemini CLI kostenlos, Qwen Code OAuth | — | 2026 eingestellt |

## Datenschutz (Entscheidung: chinesische Anbieter erlaubt)

- Bei Kimi und Mistral (Free/Pro) wird laut Quellen standardmäßig mit den Daten trainiert; bei Z.ai ist es
  für Einzel-Abos nicht klar geregelt. Was der Agent liest, kann also ins Training gehen; das lässt sich
  nicht zurückholen.
- Der Agent liest den Arbeitsbaum. Dateien mit Geheimnissen (`.env`, Schlüssel, Kundendaten) dürfen dort
  nicht liegen oder müssen für ihn gesperrt sein.

## Wie testen (Vorschlag für die Planung)

1. **Stufe 0, kostenlos:** In einer Wegwerf-Kopie eines Repos eine mechanische Aufgabe mit OpenCode und einem
   Zen-Gratismodell. Frage: hält es sich an Anweisungen, laufen die Prüfbefehle?
2. **Stufe 1, ein Monat Abo** (GLM Lite oder Kimi Plus, ca. 18–19 $): Claude Code im Hintergrund mit dem
   Abo dahinter, 3–5 echte Planstufen, die sonst Sonnet umsetzen würde.
3. **Messen je Aufgabe:** Prüfbefehle grün ohne Nacharbeit? Anzahl und Schwere der Review-Befunde? Dauer?
   Wie viel Claude-Kontingent verbrauchen Planung, Review und Nacharbeit im Vergleich zu einer Umsetzung
   durch Sonnet? Hält der Agent Marker, `git commit --only` und Sperren ein?
4. **Entscheidung danach:** behalten, Anbieter wechseln oder lassen.

## Offene Punkte für die Planung

- **Programm:** Claude Code im Hintergrund mit Fremdmodell (Regeln und Hooks gelten) oder eigene CLI
  (OpenCode, Codex, Vibe).
- **Start und Meldung:** Die Opus-Sitzung startet den Agenten als Hintergrundbefehl; dessen Ende weckt sie
  (einfachster Weg). Alternativ ein Worker-Chat über das may-kit-Team.
- **Arbeitsort:** CLAUDE.md §8 verbietet Feature-Branches im may-kit-Repo; parallel laufende Sitzungen im
  selben Worktree. Wo arbeitet der Agent, wie greifen die Sperren?
- **Falle:** Die Umgebungsvariablen (`ANTHROPIC_BASE_URL`, Schlüssel) dürfen nur für den Agenten-Prozess
  gelten. In `~/.claude/settings.json` gesetzt, liefen alle Claude-Sitzungen über das Fremdmodell.
- **Nacharbeit:** Wer behebt Review-Befunde: der externe Agent in einer zweiten Runde oder Sonnet?
- **Bedingungen:** Nutzungsbedingungen der Abos zu Skripten und Automatisierung prüfen.

## Quellen

- Anbindung an Claude Code: [cc-compatible-models](https://github.com/Alorse/cc-compatible-models),
  [claudecodeguide.dev](https://claudecodeguide.dev/docs/foundations/alternative-models),
  [Kimi-Doku Claude Code](https://www.kimi.com/code/docs/en/third-party-tools/claude-code),
  [Custom endpoint (DEV)](https://dev.to/sujinai/point-claude-code-at-a-custom-anthropic-compatible-endpoint-and-fix-the-usual-401404-errors-11lg),
  [Provider pro Sitzung, Issue #38698](https://github.com/anthropics/claude-code/issues/38698)
- Abos: [GLM Coding Plan (costgoat)](https://costgoat.com/pricing/glm),
  [Coding-Plans im Vergleich (morphllm)](https://www.morphllm.com/coding-plan),
  [codingplans.info](https://www.codingplans.info/en/),
  [OpenCode Go (DEV, Dez. 2026)](https://dev.to/alexcloudstar/opencode-go-vs-opencode-zen-pricing-limits-and-models-checked-december-2026-25dm),
  [Codex-Limits (OpenAI-Hilfe)](https://help.openai.com/en/articles/20001625-understanding-chatgpt-and-codex-shared-usage-limits),
  [Copilot-Preise (benchlm)](https://benchlm.ai/github-copilot/pricing),
  [Mistral-Limits (onehuman)](https://onehuman.io/tools/mistral),
  [Antigravity CLI (Google-Forum)](https://discuss.ai.google.dev/t/google-ai-pro-is-standalone-antigravity-cli-scripting-with-external-task-coordination-permitted/190815)
- Kostenlos: [Gemini CLI → Antigravity (GitHub-Diskussion)](https://github.com/google-gemini/gemini-cli/discussions/27274),
  [Gemini-CLI-Free-Tier (shuriken)](https://shuriken.sh/guides/gemini-cli-free-tier-limits),
  [Qwen Code gratis? (sharkly)](https://sharkly.ai/blog/is-qwen-code-free/),
  [OpenRouter Free (betterclaw)](https://www.betterclaw.io/blog/openrouter-free-models),
  [OpenCode Zen gratis (developersdigest)](https://www.developersdigest.tech/blog/opencode-developer-guide-2026),
  [Gratis-Coding-Agenten (betterclaw)](https://www.betterclaw.io/blog/free-ai-coding-agents)
- Daten und Training: [Wo der Code verarbeitet wird (nodion)](https://www.nodion.com/en/blog/2610-ai-coding-plans-eu/),
  [Trainieren Coding-Agenten mit deinen Daten? (nyosegawa)](https://nyosegawa.com/en/posts/coding-agent-terms-investigation/),
  [Z.AI-Review (layer3labs)](https://www.layer3labs.io/guides/z-ai-review)
- Preise pro Token (nur zum Vergleich): [DeepSeek (morphllm)](https://www.morphllm.com/deepseek-api),
  [Devstral 2 (Mistral)](https://mistral.ai/news/devstral-2-vibe-cli/)
