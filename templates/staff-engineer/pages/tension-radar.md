---
id: tension-radar
title: TENSION.radar
icon: ⚡
tab: Core RAM
section: L0 · Core RAM (<=800 tok)
tier: L0
kind: page
status: Live SLO Radar
last_edited: 2026-12-13
---
# ⚡ TENSION.radar

**2026-12-13 · DEPLOY FREEZE ACTIVE** (`62%` error budget burned). Lead unprompted `>=85`:

- **93 🔴 Cell-04 Skew:** `p99 = 840ms` vs `250ms` SLO (`F-05`); shard split staged (`L-01`).
- **85 🔴 EventBus v1 Sunset:** 19d to `2027-01-01` (`F-01`); 3 callers left (`L-02`).
- **76 🟠 Error Budget:** `62%` burned in 11d (`F-04`); non-P0 releases frozen.
- **68 🟠 ADR-042 Failover:** Quorum review due Thu (`L-03`); RPO `<5s`.
- **58 🟡 Pager Noise:** 14 flaky alerts/wk (`L-04`).
