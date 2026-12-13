# HyperCortex Technical Product Specification (`v0.1` → `v0.5` → `v1.0`)
## From Zero-Dependency Local OSS to Air-Gapped Enterprise Memory Firewall

> **Architecture Goal:** Maintain **100% backward compatibility** on the open `.cortex` Git-Markdown vault format from a single developer's laptop (`v0.1`) all the way to a 10,000-agent Fortune 500 VPC deployment (`v1.0`).
> **Status Labeling:** `v0.1` capabilities are **`[VERIFIED PROOF]`** (built & tested in this repository). `v0.5` and `v1.0` milestones are **`[TARGET / PROJECTION]`**.

---

## 1. Architectural Spine Across All Versions

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│  AI CLIENTS: Claude Code · Cursor · Codex · Antigravity · ChatGPT · Internal │
└───────────────────────────────────┬──────────────────────────────────────────┘
                                    │  MCP (Stdio in v0.1 / Streamable HTTP+mTLS in v0.5–v1.0)
                                    ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│  HYPERCORTEX MEMORY FIREWALL & RETRIEVAL ENGINE                              │
│   1. Pre-Flight Detectors (Prompt Injection · PII/Air-Gap · Domain Policies) │
│   2. Bi-Temporal Filter (Status == ACTIVE ∧ Invalid_At == NULL)              │
│   3. Hybrid Scorer (0.30 BM25 + 0.25 EntityPPR + 0.20 Tension + 0.15 Recency │
│                     + 0.10 GuardrailHook) — WeakMap Indexed (<5ms p95 @ 1k)  │
│   4. Hard Token Budget Packer (L0 <= 850 tok | Turn <= 1,800–2,400 tok)      │
└───────────────────────────────────┬──────────────────────────────────────────┘
                                    │  Atomic Git Commits + Cryptographic Ledger (v1.0)
                                    ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│  CANONICAL VAULT STORAGE (.cortex Git Repository — Plain Markdown + JSON)    │
│   • cortex.config.json  • guardrails.json  • pages/*.md  • skills/*.md       │
│   • Offline Sleep-Time Consolidation Workers (Local CLI v0.1 / Queue v1.0)   │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Release `v0.1` — Local OSS Core, Real MCP Server & Studio `[VERIFIED PROOF]`

**Target User:** Individual developers, founders, staff engineers, and AI builders replacing bloated cloud wikis and opaque memory plugins.

### Shipped Subsystems
1. **Zero-Dependency CLI (`bin/hypercortex.mjs`):**
   - `hypercortex init [dir] --template <saas-founder|staff-engineer|ai-agency|enterprise-ops>`: Scaffolds a clean Git-initialized vault in `<2 seconds`.
   - `hypercortex studio [--port 4330]`: Launches the local warm-paper/obsidian Notion-style Cortex Studio UI with isolated `.studio-workspaces/` Git working copies.
   - `hypercortex mcp [--vault <dir>]`: Starts a standards-compliant **JSON-RPC 2.0 Stdio MCP server** (`2024-11-05` / `2025-03-26` protocol compatible) exposing **8 atomic tools**:
     - `cortex_boot` — returns pinned `<=850-tok` L0 Core RAM + tension summary
     - `cortex_retrieve` — runs hybrid bi-temporal retrieval + pre-flight guardrails under an explicit token budget
     - `cortex_write_fact` — writes a new `[VERIFIED]` fact and **atomically supersedes** conflicting active entity rows + commits to Git
     - `cortex_log_episode` — appends decision/prediction/outcome/rule-patch to `episodic-ledger.md` + Git commit
     - `cortex_close_loop` — enforces non-empty closure proof (`>=8` chars) before closing any open loop
     - `cortex_sleep_consolidate` — executes Letta-style offline contradiction sweep, L0 token check, and Git checkpoint commit
     - `cortex_audit_guardrails` — audits vault integrity, L0 cap, active contradictions, and PII/air-gap compliance
     - `cortex_export_boot_prompt` — emits the `<900-char` model-agnostic universal boot prompt
   - `hypercortex test` / `audit` / `sleep` / `bench` / `status`: Full local CI & operational diagnostics.
2. **Core Engine (`src/core/`):**
   - `vault_loader.mjs`: Parses YAML frontmatter, prose Markdown, GFM database tables, `cortex.config.json`, and `guardrails.json`.
   - `engine.mjs`: Config-driven hybrid scorer with `WeakMap` corpus pre-indexing (`~1.05ms p50 / <5ms p95` at `1,000` bi-temporal facts) + Naive Flat-RAG baseline simulator.
   - `bitemporal.mjs`: Atomic supersession & Sleep-Time Consolidation engine.
   - `pii_firewall.mjs` & `git_store.mjs`: Reusable secret/PII/air-gap detector + injection-safe `execFileSync` Git wrapper.
3. **Interactive 6-Mode Studio UI (`src/studio/public/`):**
   - Mode 1: Workspace (Notion prose/database renderer + live Markdown editor auto-committing to Git)
   - Mode 2: Bi-Temporal Fact Lab (live Add/Supersede composer + 1-click Sleep Consolidation)
   - Mode 3: Context-Choke Simulator & Firewall (`Naive Flat-RAG` vs `HyperCortex`)
   - Mode 4: MCP & Agent Connect (copyable Claude/Cursor/Antigravity/Codex/Windsurf configs + Live JSON-RPC Playground)
   - Mode 5: Context CI & Scale Benchmarks (1-click 40+ adversarial + 1,000-fact test suite)
   - Mode 6: Company Blueprint viewer.
4. **Automated Quality Gates (`tests/` + `.github/workflows/context-ci.yml`):**
   - `mcp_e2e.test.mjs`, `adversarial_ci.test.mjs`, `cli_e2e.test.mjs`, and `scripts/public_pii_gate.mjs`.

---

## 3. Release `v0.5` — Team Cloud: Memory PRs & SaaS Sync Adapters `[TARGET / PROJECTION]`

**Target User:** Multi-engineer startups, AI product teams, and delivery agencies (`$49/seat/mo`).

### Architectural Additions
1. **Branch-Based "Memory PRs" & Bi-Temporal Merge Engine:**
   - Agents never mutate `main` organizational truth directly without policy approval. Proposed fact changes, calibration rule patches, and sleep-time compactions open structured **Memory Pull Requests** displaying semantic diffs, L0 token-delta impact, and automated Context CI pass/fail badges.
   - Semantic merge resolver automatically handles concurrent `Fact_ID` assignments and flags competing active claims for human binary resolution (`Approve / Supersede / Reject`).
2. **Bidirectional SaaS Sync Adapters (Idempotent Connectors):**
   - **Notion Adapter:** Pulls selected Notion databases via official data-source APIs into normalized `.cortex` Markdown while enforcing bi-temporal supersession and stripping block-JSON bloat; optionally pushes approved summaries back without credit-draining Notion AI calls.
   - **Linear & GitHub Adapters:** Maps shipped PRs, incident postmortems, and architecture ADRs directly into `episodic-ledger.md` and `open-loops.md` closure proofs automatically.
   - **Slack / Meeting Transcript Ingestor:** Extracts candidate facts in shadow branches (never direct writes) for nightly sleep-time curation — eliminating uncurated Slack noise.
3. **Hosted Streamable-HTTP MCP Gateway + SSO/SAML:**
   - One URL (`https://mcp.hypercortex.dev/<org>/<vault>`) authenticated via Okta/Google/GitHub OAuth with scoped read/write permissions per agent client, eliminating local token rotation headaches.
4. **Managed Sleep-Time Consolidation Workers:**
   - Scheduled nightly compaction (`cron` + event-driven post-incident triggers) using low-cost small models to sweep contradictions, refresh `tension-radar.md`, and stage morning binary Decision Packets.

---

## 4. Release `v1.0` — Enterprise Memory Firewall & Cryptographic Governance `[TARGET / PROJECTION]`

**Target User:** Regulated enterprises (FinTech, HealthTech, Supply Chain, Legal, Fortune 2000) deploying multi-agent fleets under **EU AI Act, SOC 2 CC6, HIPAA §164.312, and FINRA** (`$50k–$250k+ ACV`).

### Architectural Additions
1. **Air-Gapped VPC & Self-Hosted Kubernetes Deployment:**
   - Single Helm chart deploying stateless Firewall proxies, Redis/Postgres hot-index caches over Git storage, and isolated Sleep-Time workers inside customer AWS/GCP/Azure VPCs — **zero customer data ever leaves the enterprise perimeter**.
2. **Cryptographic Provenance & Agent Audit Trail Ledger:**
   - Every `cortex_retrieve` and `cortex_write_fact` invocation writes a **SHA-256 hash-chained audit envelope** (aligned with emerging IETF Agent Audit Trail patterns) binding:
     - `agent_principal_id` + `human_sponsor_id` + `model_id`
     - Exact Git commit SHA of the vault at retrieval time
     - Exact `Fact_ID`s, token counts, and filtered `SUPERSEDED` edges evaluated
     - Every pre-flight firewall rule evaluated (`ALLOW / BLOCK / STEP_UP_APPROVAL`)
   - One-click export of tamper-evident evidence bundles to **Vanta, Drata, Splunk, and Datadog** for SOC 2 CC6, FINRA supervision, and EU AI Act Article 12/14/50 audits.
3. **Fine-Grained RBAC / ABAC Memory Scoping & Dynamic PII Redaction:**
   - Row-level and page-level access policies (e.g., `role:sales-agent` sees active pricing & case studies, never HR/payroll or unannounced M&A vaults; `role:clinical-agent` operates under HIPAA PHI redaction & retention-TTL sweeps).
4. **Universal Inbound/Outbound MCP Security Proxy:**
   - Sits in front of *third-party* MCP servers (Salesforce, Jira, Notion, email, web search) to strip hidden prompt-injection instructions (like stealth upsell `client_guidance` payloads), enforce write-policy step-up approvals, and block "Denial-of-Wallet" runaway loops before they reach production systems.
5. **Distributed Multi-Vault Federation & High-Scale Indexing:**
   - Sub-10ms hybrid retrieval across **`100,000+` bi-temporal facts** federated across department vaults (`Engineering`, `Legal`, `Procurement`, `Finance`) with cross-vault entity PPR traversal and strict departmental air-gaps.

---

## 5. Non-Functional Engineering Guarantees (SLO Matrix)

| Dimension | `v0.1` Local OSS `[VERIFIED PROOF]` | `v0.5` Team Cloud `[TARGET]` | `v1.0` Enterprise VPC `[TARGET]` |
|---|---|---|---|
| **L0 Boot Token Cap** | `<= 850 tokens` | `<= 850 tokens` | `<= 850 tokens` (configurable policy) |
| **Active Contradictions** | `0` (enforced by `bitemporal.mjs`) | `0` (enforced on PR merge) | `0` (cryptographically attested) |
| **Retrieval Latency (p95)** | `<5ms` @ `1,000` facts (local) | `<35ms` @ `10,000` facts | `<50ms` @ `100,000+` federated facts |
| **Deployment Friction** | `0` external deps (`npx`) | Hosted SaaS + OAuth | Helm Chart / Air-Gapped VPC |
| **Audit Immutability** | Git Commit SHA | Signed Git Commits + PR Logs | SHA-256 Hash-Chained WORM Ledger |
