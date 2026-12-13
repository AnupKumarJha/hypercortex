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
| F-01 | EventBus API | EventBus v3 gRPC streaming is canonical; v1 REST polling hard-shuts off 2027-01-01 | ACTIVE | 2026-10-01 | NULL | — | [VERIFIED] | ADR-038 ratified |
| F-01a | EventBus API | EventBus v1 REST polling is default client integration API | SUPERSEDED | 2024-04-01 | 2026-10-01 | F-01 | [VERIFIED] | ADR-011 legacy |
| F-02 | Cell-04 Ownership | Ledger Core Squad (@tessa-m, @sam-r) owns Cell-04 sharding & pager rotation | ACTIVE | 2026-11-10 | NULL | — | [VERIFIED] | Service Catalog PR #884 |
| F-02a | Cell-04 Ownership | Ingestion Platform team owns Cell-04 sharding | SUPERSEDED | 2025-07-01 | 2026-11-10 | F-02 | [VERIFIED] | Q3 org chart |
| F-03 | Ingestion Runtime | Go 1.23 zero-alloc ingestion retained (p99=18ms); Rust rewrite KILLED after benchmark | ACTIVE | 2026-11-18 | NULL | — | [VERIFIED] | Bench Report #19 |
| F-03a | Ingestion Runtime | Plan Q1 Rust rewrite of ingestion workers for latency | SUPERSEDED | 2026-09-12 | 2026-11-18 | F-03 | [VERIFIED] | Draft RFC-039 |
| F-04 | Deploy Freeze Policy | Error budget >50% burned triggers auto non-P0 freeze; prod schema migrations need RFC + 2 Staff approvals | ACTIVE | 2026-11-28 | NULL | — | [VERIFIED] | Postmortem INC-409 patch |
| F-04a | Deploy Freeze Policy | Senior engineers may self-merge hotfixes on Fridays | SUPERSEDED | 2025-01-15 | 2026-11-28 | F-04 | [VERIFIED] | Legacy eng handbook |
| F-05 | Cell-04 Latency | Cell-04 p99 spiked to 840ms (SLO 250ms) due to single-tenant hot-key partition skew | ACTIVE | 2026-12-11 | NULL | — | [VERIFIED] | Grafana trace #9921 |
| F-06 | Multi-Region RPO | ADR-042 requires active-passive ledger replication with RPO <5s and RTO <60s | ACTIVE | 2026-12-06 | NULL | — | [VERIFIED] | ADR-042 draft v2 |
| F-07 | v1 Remaining Callers | 3 internal services (billing-sync, audit-tap, legacy-webhooks) still hit EventBus v1 | ACTIVE | 2026-12-12 | NULL | — | [VERIFIED] | Envoy gateway telemetry |
| F-08 | Canary Load Proof | Hash-salted partition split passed 2x synthetic peak in staging without rebalancing stalls | ACTIVE | 2026-12-12 | NULL | — | [UNVERIFIED] | Awaiting soak-test 24h metrics |
