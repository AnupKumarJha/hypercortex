---
id: rfc-deploy-evaluator
title: RFC & Production Deploy Gate
icon: 🛡️
is_skill: true
description: Evaluates proposed architecture changes and deploys against SLO error budget, ADR history, and flamegraph evidence.
---
# 🛡️ RFC & Production Deploy Gate

> Evaluates proposed architecture changes and deploys against SLO error budget, ADR history, and flamegraph evidence.

## 4-Gate Check
1. **Error Budget Gate:** If burn `>50%`, block all non-P0 deploys and Friday migrations.
2. **Evidence Gate:** Reject rewrites/optimizations lacking production profiler telemetry.
3. **Bi-Temporal ADR Gate:** Verify no dependency on deprecated `EventBus v1` (`F-01a`).
4. **Rollback Proof:** Require tested 1-command rollback before production execution.
**Output:** `APPROVE WINDOW` | `REQUIRES RFC + BENCHMARK` | `BLOCK DEPLOY`.
