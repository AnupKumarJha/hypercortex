<p align="center">
  <img src="media/hypercortex-cover-16x9.png" alt="HyperCortex — Deterministic Context OS & Memory Firewall for AI Agents" width="100%" />
</p>

<h1 align="center">HyperCortex</h1>

<p align="center">
  <strong>Agent memory should version like code.</strong><br/>
  The local-first, Git-versioned Deterministic Context OS, Bi-Temporal Fact Graph &amp; Memory Firewall for AI Agents.
</p>

<p align="center">
  <a href="https://hypercortex-peach.vercel.app"><img src="https://img.shields.io/badge/Live%20Demo-hypercortex--peach.vercel.app-111827.svg" alt="Live Demo" /></a>
  <a href="https://hypercortex-peach.vercel.app/studio"><img src="https://img.shields.io/badge/Live%20Studio-6--Mode%20App-2563EB.svg" alt="Live 6-Mode Studio" /></a>
  <a href="https://hypercortex-peach.vercel.app/api/mcp"><img src="https://img.shields.io/badge/Public%20MCP-Free%20HTTP%20JSON--RPC-7C3AED.svg" alt="Free Public HTTP MCP" /></a>
  <a href="https://hypercortex-peach.vercel.app/llms.txt"><img src="https://img.shields.io/badge/Agents-llms.txt-0F766E.svg" alt="Agent Discovery llms.txt" /></a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="MIT License" /></a>
  <a href="package.json"><img src="https://img.shields.io/badge/npm%20deps-0%20(195%20kB)-brightgreen.svg" alt="0 npm dependencies, 195 kB tarball" /></a>
  <a href="tests/adversarial_ci.test.mjs"><img src="https://img.shields.io/badge/Tests-72%2F72%20Passing-10B981.svg" alt="72/72 Tests Passing" /></a>
  <a href="templates/saas-founder"><img src="https://img.shields.io/badge/L0%20Core%20RAM-627%20tokens-2563EB.svg" alt="627-token L0 Core RAM" /></a>
  <a href="tests/adversarial_ci.test.mjs"><img src="https://img.shields.io/badge/1%2C000--Fact%20p50-0.47%20ms-0F766E.svg" alt="0.47ms p50 latency" /></a>
  <a href="src/mcp/server.mjs"><img src="https://img.shields.io/badge/MCP-8%20Tools%20(HTTP%20%2B%20Stdio)-7C3AED.svg" alt="8 MCP Tools" /></a>
</p>

<p align="center">
  <a href="https://hypercortex-peach.vercel.app"><strong>Live Site</strong></a> ·
  <a href="https://hypercortex-peach.vercel.app/#importer"><strong>1-Click Notion Importer</strong></a> ·
  <a href="https://hypercortex-peach.vercel.app/studio"><strong>Interactive 6-Mode Studio</strong></a> ·
  <a href="https://hypercortex-peach.vercel.app/#waitlist"><strong>Free Cloud &amp; Enterprise Waitlist</strong></a> ·
  <a href="https://hypercortex-peach.vercel.app/api/mcp"><strong>Free Remote HTTP MCP</strong></a> ·
  <a href="https://hypercortex-peach.vercel.app/llms.txt"><strong><code>/llms.txt</code></strong></a>
</p>

---

Cloud wikis like Notion were built for humans. When coding and executive agents read raw wiki dumps over MCP, they burn **8,400–12,300+ tokens before Turn 1**, mix superseded legacy facts with current reality, miss multi-hop guardrails, and expose zero Git diff or rollback trail.

**HyperCortex** is a zero-dependency (`195 kB` tarball), local-first Cognitive OS that boots any model (**Claude Code, Cursor, Antigravity, Codex, Windsurf, ChatGPT**) in **627 tokens**, compiles bloated Notion exports in **13 ms** (`12,323 -> 584` tok, `-95.3%`, conflicts auto-superseded), runs **1,000-fact hybrid retrieval in `0.47 ms` p50**, ships a real **8-tool stdio + HTTP MCP server**, and includes a 6-mode **local Notion-style Studio UI** with inline Git commits.

<p align="center">
  <img src="media/hypercortex-preview.gif" alt="HyperCortex Launch Demo Preview" width="800" />
</p>

<p align="center">
  <strong><a href="media/hypercortex-launch-web.mp4">Watch 60s 1080p Cinema Launch Film (MP4)</a></strong> ·
  <strong><a href="media/hypercortex-teaser-x.mp4">Watch 22s Rapid X Cut (MP4)</a></strong> ·
  <strong><a href="https://hypercortex-peach.vercel.app/#waitlist">Join Free Cloud &amp; Enterprise VPC Waitlist</a></strong>
</p>

---

## 60-Second Quickstart

Requires **Node.js 20+** and **Git**. **Zero external runtime dependencies.** Works via **npm** (`hypercortex-os`) or directly from **GitHub** (`github:AnupKumarJha/hypercortex`) with zero wait:

```bash
# 1. Scaffold a Git-initialized Cortex vault from 4 zero-PII starter templates
npx -y hypercortex-os init ./my-cortex --template saas-founder
# Direct from GitHub (works immediately without npm):
# npx -y github:AnupKumarJha/hypercortex init ./my-cortex --template saas-founder
# Templates: saas-founder | staff-engineer | ai-agency | enterprise-ops

# 2. Launch the 6-mode Local Notion-Style Studio (Bi-Temporal Lab, Choke Simulator, MCP Playground)
npx -y hypercortex-os studio --vault ./my-cortex --port 4330
# -> Open http://127.0.0.1:4330

# 3. Connect Claude Code, Cursor, Antigravity, Codex, or Windsurf over stdio MCP
npx -y hypercortex-os mcp --vault ./my-cortex

# 4. Import any existing Notion Markdown export into a compiled 627-token Git vault in ~13 ms
npx -y hypercortex-os import ./notion-export.md --out ./my-compiled-vault
# Or test live in your browser with zero install: https://hypercortex-peach.vercel.app/#importer

# 5. Run the 72-test Suite (44 Adversarial Context CI + 13 MCP + 7 CLI + 8 Importer/Waitlist) + Sleep Consolidation
npx -y hypercortex-os test --vault ./my-cortex
npx -y hypercortex-os sleep --vault ./my-cortex
```

### 1-Click Notion-to-HyperCortex Compiler & Free Cloud Waitlist

- **Live Browser Compiler (`POST /api/import/compile`):** Paste any messy Notion page (or click one of 3 built-in samples) at [`https://hypercortex-peach.vercel.app/#importer`](https://hypercortex-peach.vercel.app/#importer) to watch a `12,323`-token startup wiki compile to **`584` L0 tokens (`-95.3%`)** in **`13.28 ms`** with `7` contradictions auto-superseded and `0` vendor lock-in.
- **Free Cloud Sandbox & Enterprise VPC Waitlist:** Reserve priority access for branch-based Team Memory PRs, 2-way Notion/Linear/Slack sync, or air-gapped Enterprise Memory Firewalls at [`https://hypercortex-peach.vercel.app/#waitlist`](https://hypercortex-peach.vercel.app/#waitlist).

### Free Public Remote HTTP MCP (Zero Install, Zero API Key)

Test all 8 MCP tools immediately over open CORS JSON-RPC 2.0 HTTP against any starter vault (`?vault=saas-founder|staff-engineer|ai-agency|enterprise-ops`):

```bash
# Inspect live MCP manifest
curl -sS https://hypercortex-peach.vercel.app/api/mcp

# Cold-boot 627-token L0 Core RAM over HTTP JSON-RPC 2.0
curl -sS -X POST "https://hypercortex-peach.vercel.app/api/mcp?vault=saas-founder" \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"cortex_boot","arguments":{}}}'
```

---

## HyperCortex vs. Notion MCP vs. Obsidian MCP vs. Mem0 / Graphiti

Measured directly against HyperCortex `v0.1.0` (`72/72` E2E & CI tests, `1,000`-fact synthetic corpus, `195 kB` zero-dep package) and documented public issues in `makenotion/notion-mcp-server` (`#145`, `#225`, `#267`, `#344`, `HN #50658093`).

| Capability | **HyperCortex v0.1** | Notion + Notion MCP | Obsidian + MCP | Mem0 / Graphiti |
| :--- | :---: | :---: | :---: | :---: |
| **Cold-Boot Token Footprint** | **`627` tok** (`<=850` hard cap) | `8,400–12,300+` tok (`#145`, `#344`) | Manual / unbounded | Unpinned top-K chunks |
| **1-Click Notion Compilation** | **`12,323 -> 584` tok in `13 ms` (`-95.3%`)** | N/A (raw dump) | Manual markdown copy | Chunked vector ingest |
| **Bi-Temporal Superseding** | **Native GFM (`Valid_From`/`Invalid_At`/`Superseded_By`)** | None (stale notes collide) | None | Graphiti DB / none in Mem0 |
| **1,000-Fact Retrieval Latency** | **`0.47 ms` p50 / `<1.2 ms` p95** | Cloud API + OAuth (`#225`) | Local scan | External DB / vector calls |
| **Git Versioning, Diff & Blame** | **Native atomic Git commits per edit** | Proprietary cloud history | Plugin-dependent | Opaque DB rows |
| **Prompt Injection & Air-Gap Firewall** | **Deterministic pre-flight + `44/44` Context CI** | Missing write policy (`#267`) | None | None built-in |
| **Sleep-Time Compaction** | **1-command Letta-style consolidation** | Manual cleanup | Manual | Background LLM calls |
| **Interactive Visual Studio UI** | **6-mode Notion-style Studio + Live Git Editor** | Full collaborative wiki | Markdown graph app | Cloud dashboards |
| **Runtime Dependencies & Storage** | **`0` npm deps (`195 kB`) · Plain Markdown + Git** | SaaS cloud lock-in | Electron + plugins | Python + Neo4j / Qdrant |
| **License & Cost** | **MIT · `$0` local-first forever** | Paid tiers + AI credit caps | Commercial sync | Cloud usage pricing |

> **Where Notion still wins:** Collaborative human wikis, rich non-technical company handbooks, multi-user WYSIWYG embeds, and cross-functional project docs for large non-engineering teams. Keep Notion for human collaboration; run **HyperCortex** as the deterministic, Git-versioned memory OS and firewall underneath your AI agents.

---

## Architecture: The 7-Layer HyperCortex Stack

```text
┌─────────────────────────────────────────────────────────────────────────┐
│  ANY AI AGENT: Claude Code · Cursor · Antigravity · Codex · Windsurf    │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │ Stdio JSON-RPC 2.0 (`hypercortex-os mcp`)
                                     ▼
┌─────────────────────────────────────────────────────────────────────────┐
│  L0 CORE RAM (MemGPT Pattern)                         HARD CAP <= 850t  │
│  about.md · core-ram.md · tension-radar.md · concept-index.md (627 tok) │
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
│  L2 ON-DEMAND VAULTS + DETERMINISTIC FIREWALL + GIT CONTEXT STORE       │
│  Hybrid: 0.30*BM25 + 0.25*EntityPPR + 0.20*Tension + 0.15*Rec + 0.10*G  │
│  Filter: Status != SUPERSEDED && Invalid_At == NULL && !airGapExcluded  │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Connect Your Agents via MCP (Copy-Paste)

HyperCortex exposes the exact same **8 MCP tools** (`cortex_boot`, `cortex_retrieve`, `cortex_write_fact`, `cortex_log_episode`, `cortex_close_loop`, `cortex_sleep_consolidate`, `cortex_audit_guardrails`, `cortex_export_boot_prompt`) over **Local Private Stdio MCP** and **Free Public Remote HTTP MCP**.

### Option A · Local Private Stdio MCP (`mcp.json` for Claude Code / Cursor / Windsurf / Antigravity)

```json
{
  "mcpServers": {
    "hypercortex": {
      "command": "npx",
      "args": ["-y", "hypercortex-os", "mcp", "--vault", "/path/to/my-cortex"]
    }
  }
}
```

Direct-from-GitHub equivalent (`args: ["-y", "github:AnupKumarJha/hypercortex", "mcp", "--vault", "/path/to/my-cortex"]`).

### Option B · Free Public Remote HTTP MCP (`mcp.json` — Zero Install)

```json
{
  "mcpServers": {
    "hypercortex-public": {
      "url": "https://hypercortex-peach.vercel.app/api/mcp?vault=saas-founder"
    }
  }
}
```

### OpenAI Codex CLI (`~/.codex/config.toml`)

```toml
[mcp_servers.hypercortex]
command = "npx"
args = ["-y", "hypercortex-os", "mcp", "--vault", "/path/to/my-cortex"]
```

For autonomous AI agents discovering HyperCortex programmatically, point them at [`https://hypercortex-peach.vercel.app/llms.txt`](https://hypercortex-peach.vercel.app/llms.txt), [`/llms-full.txt`](https://hypercortex-peach.vercel.app/llms-full.txt), or [`/.well-known/mcp.json`](https://hypercortex-peach.vercel.app/.well-known/mcp.json).

---

## 1-Click Deploy to Vercel (Landing Site + Live Serverless Studio)

HyperCortex ships ready for **Vercel Serverless Deployment** via [`vercel.json`](vercel.json) and [`api/index.mjs`](api/index.mjs):
- **`/`** serves the Flagship Launch Website ([`web/`](web/)) with embedded 40s launch film and live interactive Context-Choke Simulator.
- **`/studio`** serves the full 6-mode **HyperCortex Studio** ([`src/studio/public/`](src/studio/public/)) backed by live `/tmp` demo workspaces.
- **`/api/*`** exposes all 14 REST endpoints (`/api/health`, `/api/templates`, `/api/vault/:id`, `/facts`, `/sleep`, `/simulate`, `/mcp`, `/ci/run`, `/api/company`, `/api/mcp-configs/:id`).

<p>
  <a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAnupKumarJha%2Fhypercortex">
    <img src="https://vercel.com/button" alt="Deploy with Vercel" />
  </a>
</p>

```bash
# Test the exact Vercel production routing locally before deploying (http://127.0.0.1:4331)
node scripts/preview_vercel.mjs
```

---

## 4 Included Starter Vault Templates (100% Zero-PII)

| Template Slug | Persona | L0 Tokens | Showcases |
| :--- | :--- | :---: | :--- |
| `saas-founder` | **Maya Lin** · CEO, VelaGrid (`$1.82M -> $10M ARR`) | `634` | Burn-rate guardrails, SOC2 enterprise gates, bi-temporal pricing/ARR history, 2 AM sprawl pushback |
| `staff-engineer` | **Devon Brooks** · Principal Systems Eng, Northstar Cloud | `618` | Bi-temporal ADRs & deprecated v1 APIs, incident postmortems -> rule patches, SLO deploy freeze wall |
| `ai-agency` | **Priya Nair** · Managing Partner, Meridian AI Studio | `622` | Multi-client Clean-Room/HIPAA IP isolation, SOW scope-creep guardrails, bi-temporal rate cards |
| `enterprise-ops` | **Marcus Vance** · VP Supply Chain, Apex Global Logistics | `609` | SOX Control C-14 closure proofs, bi-temporal EU tariffs, split-PO & sanctioned-vendor firewall |

---

## Generational Company & Architecture Package (`company/`)

Read the full open-core strategy, category thesis, product roadmap, and X/Show HN launch pack directly inside [`company/`](company/) (or inside Studio Mode 6):

1. [`company/01_CATEGORY_MANIFESTO.md`](company/01_CATEGORY_MANIFESTO.md) — Why Flat RAG died and the Deterministic Context OS is the next $10B infrastructure layer
2. [`company/02_COMPANY_MASTER_PLAN.md`](company/02_COMPANY_MASTER_PLAN.md) — `$0 -> $1M -> $20M -> $100M ARR -> $1B+` open-core blueprint & TAM math
3. [`company/03_GO_TO_MARKET_PLAYBOOK.md`](company/03_GO_TO_MARKET_PLAYBOOK.md) — Show HN launch engine, Context-Choke Leaderboard & Enterprise Design Partner playbook
4. [`company/04_INVESTOR_MEMO_AND_DECK.md`](company/04_INVESTOR_MEMO_AND_DECK.md) — Seed / Series A investment memo grounded in shipped `v0.1` proof
5. [`company/05_PRODUCT_SPEC_V1_TO_V3.md`](company/05_PRODUCT_SPEC_V1_TO_V3.md) — Technical spec & SLO matrix across `v0.1` (Local OSS) -> `v0.5` (Team Cloud) -> `v1.0` (Enterprise Firewall)
6. [`company/06_X_LAUNCH_AND_NOTION_COMPARISON.md`](company/06_X_LAUNCH_AND_NOTION_COMPARISON.md) — X launch plan, 14-point Notion head-to-head comparison & demo script
7. [`company/07_5M_VIRAL_LAUNCH_AND_FUNDRAISE_WARROOM.md`](company/07_5M_VIRAL_LAUNCH_AND_FUNDRAISE_WARROOM.md) — Hour-by-hour 14-day 5M-impression blitz calendar, Show HN/X/Reddit copy pack & Seed sprint
8. [`company/08_ENTERPRISE_SECURITY_AND_ROI_BRIEF.md`](company/08_ENTERPRISE_SECURITY_AND_ROI_BRIEF.md) — 15-second CISO Zero-Data-Retention spec, compliance matrix, CFO ROI model & 90-day Pilot SOW

---

## Verification & Zero-PII CI Gate

```bash
# Run all 72 automated tests (13 MCP E2E + 44 Adversarial/Scale CI + 7 CLI E2E + 8 Importer/Waitlist)
npm test

# Run the Zero-PII & Secret Firewall Gate (enforced on every PR in .github/workflows/ci.yml)
node scripts/public_pii_gate.mjs
```

## License

Released under the [MIT License](LICENSE). See [CONTRIBUTING.md](CONTRIBUTING.md) to add new starter vault templates or MCP adapters.
