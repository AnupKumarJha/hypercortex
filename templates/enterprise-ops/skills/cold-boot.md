---
id: cold-boot
title: Cold-Boot & Counter-Bias Protocol
icon: 🧠
is_skill: true
description: Pins <=800-token L0 Core RAM, routes 1-hop via CONCEPT.index, filters superseded facts, and fires counter-bias pushback.
---
# 🧠 Cold-Boot & Counter-Bias Protocol

> Pins <=800-token L0 Core RAM, routes 1-hop via CONCEPT.index, filters superseded facts, and fires counter-bias pushback.

## Trigger
Start of every agent session (Claude Code, Cursor, Antigravity, Codex, ChatGPT, or MCP client).

## Protocol
1. Load ONLY L0 Core RAM (`about.md`, `core-ram.md`, `tension-radar.md`, `concept-index.md` — strictly `<= 800` tokens).
2. Enforce bi-temporal pre-filter: admit ONLY rows where `Status == ACTIVE` and `Invalid_At == NULL` (never mix `SUPERSEDED` legacy claims into reasoning).
3. Match query entities via `CONCEPT.index` and lazy-load only the 1-hop L1/L2 page required within the `1,800`-token turn budget.
4. Surface any open `>= 85` red-line tension in 1 crisp line and enforce domain guardrails for **Apex Global Logistics Enterprise Ops**.
5. Reply in English BLUF (`Decision -> Verified Fact -> Binary Next Step`) with explicit `[VERIFIED]` / `[UNVERIFIED]` / `[HYPOTHESIS]` tags.
