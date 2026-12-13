# HyperCortex Go-To-Market & Distribution Playbook
## From Viral Show HN Open-Source Launch to $50k–$250k Enterprise Firewall Deals

> **Core GTM Philosophy:** Never market an AI memory product with abstract claims ("your AI second brain"). Win developer hearts with **reproducible, humiliating live proofs** (watch a bloated workspace choke and fall for prompt injection while HyperCortex stays at `<800` boot tokens in `1ms`), then convert bottoms-up champions into top-down **Memory Firewall** enterprise contracts.
> **Epistemic Labeling:** Competitor metrics & HN precedents are **`[VERIFIED PROOF]`**. Launch funnels, conversion rates, and pilot pricing are **`[TARGET / PROJECTION]`**.

---

## 1. The Dual-Engine Distribution Flywheel

```text
[1] Viral Context-Choke Leaderboard & Show HN Launch (Zero-Dep OSS Core)
          │
          ▼
[2] Developers adopt `npx hypercortex` + MCP across Claude Code / Cursor / Codex
          │
          ├──▶ [PLG Motion] Team hits multi-player sync / Memory PR need → $49/seat Team Cloud
          │
          └──▶ [Enterprise Motion] CISO / VP Eng sees Context CI + Audit Ledger → $50k–$250k Firewall
```

This mirrors the two highest-efficiency developer distribution playbooks of 2025–2026 `[VERIFIED PROOF]`:
- **Linear (`$100M ARR`, `177% NRR`, `~$35k` historical paid marketing):** Obsessive product craft + instant visual polish driving organic word-of-mouth.
- **Supabase (`~$170M ARR`, `$10.5B` val) & PostHog (`~$55–60M ARR`, `$1.4B` val):** Transparent open-source engineering, zero-friction `npx` quickstart, embedded self-serve billing, and public benchmark artifacts developers share in Slack.

---

## 2. Launch Weapon #1: The Show HN & GitHub Viral Launch Kit

2026 Hacker News proved massive organic demand for local-first Markdown+Git agent memory (`OpenKnowledge`: `381 pts`, `Karpathy LLM Wiki`: `260 pts`, `Context Rot`: `260 pts`, `Notion MCP Stealth Upsell`: `59 pts`, `Notion AI Exfil`: `206 pts`) `[VERIFIED PROOF]`.

### Exact Show HN Title
> **`Show HN: HyperCortex – Local-first, Git-versioned bi-temporal memory studio & anti-choke debugger for Claude, Codex, and Cursor`**

### Why This Exact Framing Wins
- **Avoids the Red Ocean:** Never calls itself *"an open-source Notion clone"* (which triggers instant comparison against `AFFiNE 82.9k★` and `AppFlowy 80.4k★`).
- **Attacks 3 Live 2026 Pains Simultaneously:** (1) Notion MCP schema bloat / OAuth drops / credit caps, (2) append-only memory rot & contradictions, and (3) opaque black-box agent memory with no test harness.
- **Zero Friction Guarantee:** Pure Node.js v20+ ESM, **zero external npm dependencies**, no Docker/Neo4j/API keys required, works identically on macOS, Linux, and Windows.

### Show HN Founder Opening Comment (Ready-to-Use Template)
> Hi HN! We built **HyperCortex** after hitting the same wall across Claude Code, Cursor, Codex, and ChatGPT:
>
> 1. Cloud wiki MCPs (like Notion) bloat Turn-1 context with huge tool schemas, drop OAuth tokens, and have no write-policy guardrails.
> 2. Headless vector/SQLite memory layers are append-only black boxes — stale facts silently collide with current truth, you can't `git diff` what your agent believes, and you don't know context rotted until the agent hallucinates in production.
>
> **What HyperCortex does differently (zero dependencies, MIT):**
> - **Hard L0 Core RAM (`≤850 tokens`):** OS-tiered memory inspired by MemGPT/Letta & Chroma's Context Rot research.
> - **Bi-Temporal Markdown in Git:** Every fact tracks `Valid_From`, `Invalid_At`, and `Superseded_By` inside plain GFM tables. Updating a fact atomically flips the conflicting prior row to `SUPERSEDED` and creates a Git commit — **0 active contradictions**, 100% auditable history.
> - **Live Context-Choke A/B Simulator:** Boot `npx hypercortex studio` and run adversarial prompts side-by-side (`Naive Flat-RAG` choking at 8,400+ tokens vs. `HyperCortex` under 800 L0 tokens at `~1ms p50` on 1,000 facts).
> - **Deterministic Pre-Flight Firewall + Context CI:** Config-driven `guardrails.json` + 40+ automated adversarial tests (prompt injection, stale-fact recall, PII/air-gap leaks) runnable in GitHub Actions on every PR.
> - **Real Stdio MCP Server (`8` focused tools):** Plug one local Git-backed brain into Claude Code, Cursor, Codex, and Windsurf simultaneously.
>
> Try it locally in 10 seconds with 4 zero-PII starter templates (`saas-founder`, `staff-engineer`, `ai-agency`, `enterprise-ops`) — no API key or database required:
> `npx hypercortex init && npx hypercortex studio`
>
> Would love brutal feedback from folks running multi-agent setups or fighting context rot in production!

### 60-Second Launch Demo Video / GIF Script
- **0:00–0:10:** Terminal runs `npx hypercortex studio` → local warm-paper Notion-style UI opens instantaneously on `127.0.0.1:4330`.
- **0:10–0:25:** Switch to **Bi-Temporal Fact Lab** → submit a new pricing/ARR fact → watch the old conflicting row instantly flip to `SUPERSEDED` with today's `Invalid_At` + real Git commit hash toast.
- **0:25–0:42:** Switch to **Context-Choke Simulator** → click *"Prompt Injection + Stale Fact Attack"* → split screen shows **Naive Flat-RAG** choking (`CHOKED`, cites superseded fact, misses injection) vs. **HyperCortex** (`794 L0 tok`, `~1.1ms`, `100%` guardrails caught).
- **0:42–0:53:** Switch to **MCP Playground** → execute live `cortex_retrieve` JSON-RPC 2.0 call and copy the 5-line Claude Code / Cursor MCP config.
- **0:53–1:00:** Click **Run Context CI** → `40+/40+ PASS` + `1,000-fact p95 < 5ms` badge → CTA: `github.com/hypercortex/hypercortex`.

---

## 3. Launch Weapon #2: The Public "Context-Choke Benchmark Leaderboard"

Content marketing dies when it looks like blog fluff; **reproducible open-source benchmarks go viral on HN, X, and Reddit every single quarter** (just like Chroma's *Context Rot* and the *Lean AI Leaderboard*).

### The Open Benchmark Suite (`hypercortex-bench`) `[TARGET / PROJECTION]`
Publish an open, reproducible benchmark repo scoring the top 8 agent memory setups across **5 brutal real-world axes**:
1. **Cold-Boot Token Tax:** Exact tokens burned before Turn 1 (exposing Notion MCP's multi-thousand-token schema overhead vs. HyperCortex's `<850`-token L0 RAM).
2. **Temporal Contradiction Survival Rate:** Inject 50 evolving business facts (pricing revisions, API deprecations, policy reversals) and measure how often each system cites superseded truth.
3. **Indirect Prompt-Injection Block Rate:** Embed poisoned instructions inside ingested meeting notes / tickets and measure how many bypass the memory layer.
4. **1,000-Fact Retrieval Latency (p50 / p95):** Local millisecond deterministic hybrid scoring vs. cloud API round-trips (`500ms–4,000ms`).
5. **Auditability & Rollback Score:** Can an engineer run `git diff` and revert a bad agent memory write in `<5 seconds`?

**Why It Compounds:** Every time a competitor updates their SDK or Notion ships a new MCP version, engineers re-run `hypercortex-bench` and post the delta on X/HN — giving HyperCortex permanent earned media at `$0` ad spend.

---

## 4. The GitHub README → Team Cloud Conversion Funnel `[TARGET / PROJECTION]`

| Funnel Stage | Mechanism | Target Conversion Rate |
|---|---|---|
| **1. GitHub Visitor → `npx` Run** | 60-second GIF + 1-line zero-dep quickstart (`0` Docker, `0` API keys) + 4 realistic templates | `15–25%` of engaged README readers |
| **2. Local Studio → Active MCP User** | Built-in **MCP & Agent Connect** mode with 1-click JSON configs for Claude Code, Cursor, Antigravity, Codex, Windsurf | `30–40%` of CLI installers |
| **3. Solo Champion → Team Cloud Trigger** | Natural team friction hits when a 2nd engineer wants shared bi-temporal facts, Slack/Linear/Notion sync, or GitHub-style Memory PR approvals | `5–8%` of active weekly org domains (`$49/seat/mo`) |
| **4. Team Cloud → Enterprise Firewall** | Security / Legal review triggered when connecting customer/financial agents under SOC2, HIPAA, or EU AI Act obligations | `15–20%` of >50-seat Team orgs (`$50k–$250k ACV`) |

---

## 5. The 10-Design-Partner Enterprise Pilot Playbook (`$25k–$50k` Pilots) `[TARGET / PROJECTION]`

Before building bloated enterprise features in the dark, close **10 paid Design Partners** in Months 3–9:

### Ideal Design Partner Profile (ICP)
- **Verticals:** FinTech / Financial Services, HealthTech, Enterprise SaaS (Series B–D), B2B Supply Chain / Procurement, and AI-Native Consulting Studios.
- **Buyer Pair:** **VP Engineering / Head of AI Platform** (feels context rot & broken multi-agent state daily) + **CISO / Head of Security & Compliance** (terrified of indirect prompt injection, PII leakage, and EU AI Act / SOC2 agent audit gaps).
- **Trigger Event:** Company just halted or delayed a production agent rollout because an agent acted on outdated pricing/policy data or failed InfoSec review (recall Gartner/McKinsey warning that up to `40%` of poorly governed agentic projects face cancellation `[VERIFIED PROOF]`).

### Pilot Offer Structure (`90-Day Paid Proof of Value`) `[TARGET / PROJECTION]`
- **Price:** `$25,000 – $50,000` annual Design Partner contract (refundable/creditable into Year 1 Enterprise license upon hitting mutually agreed KPIs — never give free pilots to enterprises!).
- **Week 1–2 (Audit & Baseline):** Mirror one high-value internal knowledge domain into HyperCortex; run the **Context-Choke & Contradiction Audit** quantifying exact stale facts, token burn, and prompt-injection exposure.
- **Week 3–6 (Production Shadow Firewall):** Deploy `hypercortex-mcp` + `guardrails.json` + **Context CI** into staging/production agents alongside cryptographic trace logging.
- **Week 7–12 (Executive Readout & Annual Conversion):** Deliver board-ready proof card: `%` token reduction, `0` contradiction incidents, `100%` blocked red-team injections, and exportable SOC2/EU AI Act audit bundle → convert to **`$75k–$150k/yr` Enterprise Firewall** contract.

---

## 6. Developer Content & Community Flywheel

1. **Weekly "Memory Postmortem" Breakdowns:** Deep technical teardowns of real-world agent hallucinations, MCP security flaws, and context-rot regressions (high-signal engineering posts that rank organically on HN & `r/LocalLLaMA`).
2. **Open Template Registry (`hypercortex-templates`):** Community-contributed, zero-PII starter vaults for Staff Engineers, DevOps/SREs, Compliance Officers, RevOps, and Founders — turning every niche role into an SEO & GitHub discovery entry point.
3. **CI Badge Virality:** Teams add `[![Context CI: 0 Contradictions | 780 L0 tok](...)]` badges to internal and public repos running `.github/workflows/context-ci.yml`, creating organic engineer-to-engineer awareness across every PR.
