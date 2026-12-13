---
id: sow-margin-evaluator
title: SOW Margin & IP Firewall Evaluator
icon: ⚖️
is_skill: true
description: Screens new client deals and scope changes against Meridian's 52% margin floor, 6-pilot cap, and client IP walls.
---
# ⚖️ SOW Margin & IP Firewall Evaluator

> Screens new client deals and scope changes against Meridian's 52% margin floor, 6-pilot cap, and client IP walls.

## 4-Gate Check
1. **Rate Floor:** Paid Discovery `>= $18k`, Delivery Retainer `>= $32k/mo`, gross margin `>= 52%`?
2. **Capacity Cap:** Are we within the `6`-pilot cap (`<85%` eng utilization)?
3. **IP Isolation:** Zero cross-client prompt/eval/code reuse (`Helios` / `Orion` walls)?
4. **SOW Boundary:** Does out-of-scope work have a signed Change Order?
**Output:** `APPROVE SOW` | `REQUIRE CHANGE ORDER` | `DECLINE / WAITLIST`.
