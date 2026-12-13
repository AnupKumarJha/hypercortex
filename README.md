# HyperCortex

> **The Deterministic Context OS & Memory Firewall for AI Agents**
> Local-first · Git-versioned · Bi-Temporal Fact Graph · `<800`-token L0 Core RAM · Native MCP Server · Zero External Dependencies

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js 20+](https://img.shields.io/badge/Node.js-20%2B-green.svg)](package.json)
[![Dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)
[![Context CI](https://img.shields.io/badge/Context%20CI-Adversarial%20%2B%20Zero--PII-purple.svg)](.github/workflows/context-ci.yml)

**Flat RAG and raw cloud-wiki MCP dumps choke AI agents.** They dump 8,000+ noisy tokens on boot, mix stale superseded notes with current truth, miss multi-hop guardrails, and leak sensitive data into model prompts.

**HyperCortex** replaces brittle memory glue with a **Git-backed, bi-temporal Cognitive OS** that boots in **under 800 tokens**, resolves contradictions automatically via non-destructive superseding (`Status: SUPERSEDED` + `Invalid_At` + `Superseded_By`), runs **1,000-fact hybrid retrieval in `<5ms` p95**, and connects to **Claude Code, Cursor, Antigravity, Codex, Windsurf, and ChatGPT** via a real local **Model Context Protocol (MCP)** server — with an authentic **local Notion-style Studio UI** included.

---

## 60-Second Quickstart

Requires **Node.js 20+** and **Git**. **Zero npm installs required.**

```bash
# 1. Initialize a clean Git-backed Cortex vault from 4 production starter templates
npx hypercortex init ./my-cortex --template saas-founder
# Templates: saas-founder | staff-engineer | ai-agency | enterprise-ops

# 2. Launch the Local Notion-Style Studio + Live Bi-Temporal Lab & MCP Playground
npx hypercortex studio --vault ./my-cortex --port 4330
# -> Open http://127.0.0.1:4330

# 3. Connect all AI coding & chat agents over stdio MCP (JSON-RPC 2.0)
npx hypercortex mcp --vault ./my-cortex

# 4. Run Context CI (adversarial prompt injection, bi-temporal, 1,000-fact scale)
npx hypercortex test --vault ./my-cortex
npx hypercortex sleep --vault ./my-cortex   # Letta-style offline compaction + Git commit
```

---

## Why HyperCortex Beats Flat-RAG & Raw Notion MCP

| Capability | Raw Cloud Wiki / Notion MCP | Flat Vector RAG | **HyperCortex (v0.1)** |
| :--- | :---: | :---: | :---: |
| **Cold-Boot Context Size** | `6,000–12,000+` tokens (Context Rot) | Unbounded top-K chunks | **`~680–780` tokens** (`<=850` hard cap) |
| **Bi-Temporal Fact Truth** | None (stale notes collide with live) | Overwrites or duplicates | **`Valid_From` / `Invalid_At` / `Superseded_By`** (`0` active conflicts) |
| **Multi-Hop Guardrail Recall** | Blind to cross-page constraints | Lexical/cosine miss | **Hybrid `BM25 + EntityPPR + Tension + Guardrail` (`<5ms` p95 @ 1k facts)** |
| **Prompt Injection & Air-Gap Firewall** | None / undocumented | None | **Deterministic Pre-Flight Firewall + Zero-PII CI Gate** |
| **Sleep-Time Consolidation** | Manual human cleanup | None | **1-Command Letta-Style Compaction + Atomic Git Commit** |
| **Multi-Model Portability** | Vendor cloud lock-in | Vector DB lock-in | **Plain Markdown + Git + Stdio MCP (Claude, Cursor, Codex, AGY, Grok)** |

---

## Architecture: The 7-Layer HyperCortex Stack

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  ANY AI MODEL: Claude Code · Cursor · Antigravity · Codex · ChatGPT     │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ MCP JSON-RPC 2.0 (`hypercortex mcp`)
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│  L0 CORE RAM (MemGPT Pattern)                         HARD CAP <= 850t  │
│  about.md · core-ram.md · tension-radar.md · concept-index.md           │
└───────────────┬─────────────────────────────────────────┬───────────────┘
                │ 1-Hop Entity Routing                    │ Triggered Load
                ▼                                         ▼
┌───────────────────────────────────────┐ ┌───────────────────────────────┐
│  L1 BI-TEMPORAL & TRI-MEMORY (CoALA)  │ │  L3 PROCEDURAL SKILLS         │
│  • semantic-facts.md (Graphiti)       │ │  • Cold-Boot & Counter-Bias   │
│  • episodic-ledger.md (Rule Patches)  │ │  • Bi-Temporal Sync & Git     │
│  • decision-packets.md (Binary Queue) │ │  • Morning 60s Watchdog       │
│  • open-loops.md (Closure Proofs)     │ │  • Sleep-Time Consolidation   │
└───────────────────┬───────────────────┘ └───────────────────────────────┘
                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│  L2 ON-DEMAND DOMAIN VAULTS + HARD AIR-GAP + GIT CONTEXT STORE          │
│  Lazy-paged hubs · Strict secret/PII exclusion · Atomic Git commits     │
└─────────────────────────────────────────────────────────────────────────┘
```

### Hybrid Associative Retrieval Formula
Every retrieval call enforces `Status !== "SUPERSEDED" && (Invalid_At == NULL) && !airGapExcluded` before scoring:

```text
Score(q, d) = 0.30 * BM25(q, d)
            + 0.25 * EntityPPR_Hop(E_q, d)
            + 0.20 * TensionBoost(d)
            + 0.15 * RecencyConfidence(d)
            + 0.10 * GuardrailHook(G_q, d)
```

---

## Connect Your Agents via MCP (Copy-Paste)

HyperCortex ships a real **JSON-RPC 2.0 MCP Server** exposing **8 tools**:
`cortex_boot`, `cortex_retrieve`, `cortex_write_fact`, `cortex_log_episode`, `cortex_close_loop`, `cortex_sleep_consolidate`, `cortex_audit_guardrails`, `cortex_export_boot_prompt`.

### Claude Code / Cursor / Windsurf / Antigravity (`mcp.json`)

```json
{
  "mcpServers": {
    "hypercortex": {
      "command": "node",
      "args": ["/path/to/hypercortex/bin/hypercortex.mjs", "mcp", "--vault", "/path/to/my-cortex"]
    }
  }
}
```

### OpenAI Codex CLI (`~/.codex/config.toml`)

```toml
[mcp_servers.hypercortex]
command = "node"
args = ["/path/to/hypercortex/bin/hypercortex.mjs", "mcp", "--vault", "/path/to/my-cortex"]
```

---

## Included Starter Vault Templates (100% Zero-PII)

| Template Slug | Persona | Showcases |
| :--- | :--- | :--- |
| `saas-founder` | **Maya Lin** · CEO, VelaGrid (`$1.8M → $10M ARR`) | Burn-rate guardrails, SOC2 enterprise deals, bi-temporal pricing/ARR history, late-night feature-sprawl pushback |
| `staff-engineer` | **Devon Brooks** · Principal Systems Eng, Northstar Cloud | Bi-temporal ADRs & deprecated APIs, incident postmortems → rule patches, strict prod-deploy & secret firewalls |
| `ai-agency` | **Priya Nair** · Managing Partner, Meridian AI Studio | Multi-client IP air-gaps, SOW scope-creep & margin guardrails, bi-temporal rate-card history |
| `enterprise-ops` | **Apex Global Logistics** · Procurement & Supply Chain | SOX audit-proof closure gates, bi-temporal tariff/contract clauses, zero-unauthorized-PO & sanctions firewall |

---

## CLI Reference

| Command | What It Does |
| :--- | :--- |
| `hypercortex init [dir] --template <slug>` | Scaffolds a fresh Git-initialized Cortex vault from any starter template |
| `hypercortex studio [--vault <dir>] [--port 4330]` | Launches the 6-mode Local Studio UI (Workspace, Bi-Temporal Lab, Simulator, MCP Playground, Context CI, Company Blueprint) |
| `hypercortex mcp [--vault <dir>]` | Starts the stdio JSON-RPC 2.0 MCP server (8 tools + resources) |
| `hypercortex test [--vault <dir>]` | Runs the 40+ adversarial prompt-injection, bi-temporal & 1,000-fact scale CI suite |
| `hypercortex sleep [--vault <dir>]` | Runs Letta-style offline Sleep-Time Consolidation + atomic Git checkpoint commit |
| `hypercortex audit [--vault <dir>]` | Audits L0 token cap (`<=850`), active contradictions (`==0`), and PII/air-gap safety |
| `hypercortex bench [--vault <dir>]` | Benchmarks `Naive Flat-RAG` vs `HyperCortex` latency, compression & guardrail recall |
| `hypercortex status [--vault <dir>]` | Prints compact vault health, L0 token count, active/superseded facts, and Git HEAD |

---

## Repository Layout

```text
hypercortex/
├── bin/hypercortex.mjs              # Zero-dep CLI entrypoint
├── src/
│   ├── core/                        # Vault loader, hybrid engine, bi-temporal mutator, Git store, PII firewall
│   ├── mcp/server.mjs               # Real stdio JSON-RPC 2.0 MCP server (8 tools + resources)
│   └── studio/                      # Local HTTP server (port 4330) + 6-mode Notion-style Studio UI
├── templates/                       # 4 pristine zero-PII starter Cortex vaults
├── company/                         # Category manifesto, $100M->$1B+ master plan, GTM, investor memo, roadmap
├── tests/                           # MCP E2E, 40+ Adversarial CI & 1,000-fact scale, CLI E2E suites
├── scripts/public_pii_gate.mjs      # Zero-PII & secret firewall CI gate
└── .github/workflows/context-ci.yml # Automated GitHub Actions Context CI
```

---

## License

Released under the [MIT License](LICENSE). Built to make AI agent memory fast, deterministic, auditable, and permanently yours.
