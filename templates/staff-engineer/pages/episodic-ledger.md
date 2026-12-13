---
id: episodic-ledger
title: Episodic Calibration Ledger
icon: ⚖️
tab: Tri-Memory
section: L1 · Bi-Temporal Databases
tier: L1
kind: database
status: Postmortem Learning
last_edited: 2026-12-13
---
# ⚖️ Episodic Calibration Ledger

| Date | Decision | Prediction | Outcome | Rule_Patch |
| --- | --- | --- | --- | --- |
| 2026-11-27 | Self-merged Friday afternoon index migration (INC-409) | Zero-downtime online alter | Table lock burned 44% monthly error budget in 19 mins | Zero Friday migrations; enforce 2-Staff RFC gate + >50% burn freeze |
| 2026-11-18 | Benchmarked Go 1.23 vs Rust ingestion prototype | Rust cuts p99 by 50% | Go already 18ms p99; bottleneck was partition key skew | Never approve language rewrites without production flamegraph proof |
| 2026-12-04 | Lowered heartbeat timeout from 15s to 3s without ADR | Faster failover detection | Caused 14 false-positive pages/wk during GC pauses | All timeout/quorum changes require bi-temporal ADR entry + soak test |
