---
id: decision-packets
title: Decision Packets
icon: 🎯
tab: Tri-Memory
section: L1 · Bi-Temporal Databases
tier: L1
kind: database
status: Binary RFC Queue
last_edited: 2026-12-13
---
# 🎯 Decision Packets

| Packet_ID | Decision | Loop_ID | Impact | Tension | Binary_Choice |
| --- | --- | --- | --- | --- | --- |
| DP-01 | Approve P0 Cell-04 hash-salted shard split for Tue 09:00 PT maintenance window | L-01 | Cuts p99 from 840ms -> <120ms | 93 🔴 | Approve / Hold |
| DP-02 | Enforce hard rate-limit warning on 3 remaining EventBus v1 callers | L-02 | Guarantees clean Jan 1 v1 sunset | 85 🔴 | Approve / Delay |
| DP-03 | Ratify ADR-042 synchronous quorum across 2 AZs + async cross-region DR | L-03 | Meets RPO <5s without write-latency hit | 68 🟠 | Ratify / Revise |
| DP-04 | Restore 10s heartbeat hysteresis to kill 14 flaky alerts/wk | L-04 | Restores on-call sleep hygiene | 58 🟡 | Approve / Defer |
