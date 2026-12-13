---
id: po-compliance-evaluator
title: SOX PO & Tariff Compliance Evaluator
icon: 🏛️
is_skill: true
description: Validates every draft PO or RFQ against SOX delegation limits, 30d split-PO aggregation, sanctions, and live tariffs.
---
# 🏛️ SOX PO & Tariff Compliance Evaluator

> Validates every draft PO or RFQ against SOX delegation limits, 30d split-PO aggregation, sanctions, and live tariffs.

## 5-Gate Enterprise Audit
1. **Sanctions Check:** Confirm vendor is ACTIVE and NOT on compliance hold (e.g., block `Vanguard Freight Brokers Ltd`).
2. **Split-PO Aggregation:** Check 30-day rolling vendor spend against `$50k` VP and `$250k` CFO thresholds.
3. **Bi-Temporal Tariff Check:** Verify duty/surcharge rates come strictly from `Invalid_At == NULL` facts (`11.5%` EU HS-8507, `6.0%` BAF cap).
4. **Written Clause Gate:** Reject verbal surcharges or undocumented force-majeure claims.
5. **Read/Draft-Only Law:** Output an auditable approval packet — never execute live ERP POs autonomously.
**Output:** `READY FOR SIGN-OFF` | `ESCALATE TO VP/CFO` | `COMPLIANCE BLOCK`.
