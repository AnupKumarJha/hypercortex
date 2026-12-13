---
id: semantic-facts
title: Semantic Fact Graph
icon: 🔮
tab: Tri-Memory
section: L1 · Bi-Temporal Databases
tier: L1
kind: database
status: Bi-Temporal · 0 Conflicts
last_edited: 2026-12-13
---
# 🔮 Semantic Fact Graph

| Fact_ID | Entity | Fact | Status | Valid_From | Invalid_At | Superseded_By | Confidence | Proof |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-01 | Rate Card | Paid Discovery $18k fixed (2 wks); Delivery Retainer floor $32k/mo (>=52% gross margin) | ACTIVE | 2026-11-01 | NULL | — | [VERIFIED] | Partner Rate Card v4 |
| F-01a | Rate Card | Legacy $18k/mo retainer + free 1-week PoC | SUPERSEDED | 2025-06-01 | 2026-11-01 | F-01 | [VERIFIED] | 2025 pricing sheet |
| F-02 | Helios FinTech IP | Strict Clean-Room MSA: zero prompts, eval sets, or code shared with any other client | ACTIVE | 2026-10-15 | NULL | — | [VERIFIED] | Helios MSA §8.3 |
| F-02a | Helios FinTech IP | Agency boilerplate prompt library reusable across FinTech clients | SUPERSEDED | 2025-08-01 | 2026-10-15 | F-02 | [VERIFIED] | Old template MSA |
| F-03 | Vektor Logistics SOW | SOW v2.1 ($36k/mo) covers invoice extraction ONLY; ERP write-back requires signed $14k Change Order | ACTIVE | 2026-11-22 | NULL | — | [VERIFIED] | Signed SOW v2.1 |
| F-03a | Vektor Logistics SOW | SOW v1.0 bundled ERP sync at no additional fee | SUPERSEDED | 2026-07-01 | 2026-11-22 | F-03 | [VERIFIED] | Expired SOW v1.0 |
| F-04 | Pilot Capacity Cap | Hard cap of 6 concurrent pilots until 2 senior AI engineers onboard (currently 6/6, 94% utilization) | ACTIVE | 2026-12-01 | NULL | — | [VERIFIED] | Harvest utilization report |
| F-04a | Pilot Capacity Cap | Run up to 10 parallel PoCs across contractor bench | SUPERSEDED | 2026-03-01 | 2026-12-01 | F-04 | [VERIFIED] | Q1 staffing plan |
| F-05 | Agency Run-Rate | $240k/mo active retainers across 6 enterprise clients; current blended gross margin 49% (target 52%) | ACTIVE | 2026-12-05 | NULL | — | [VERIFIED] | QuickBooks Nov P&L |
| F-06 | Orion Health BAA | HIPAA Business Associate Agreement active; all PHI synthetic in dev & isolated VPC in prod | ACTIVE | 2026-11-05 | NULL | — | [VERIFIED] | Signed Orion BAA |
| F-07 | Cobalt Retail Renewal | Q1 renewal ($38k/mo) verbally positive; awaiting procurement PO confirmation | ACTIVE | 2026-12-10 | NULL | — | [UNVERIFIED] | Account call notes |
