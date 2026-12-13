---
id: sleep-consolidation
title: Sleep-Time Compute Consolidation Loop
icon: 🌙
is_skill: true
description: "Letta-style offline compaction: sweeps contradictions, extracts episodic rule patches, defrags L0 <=800 tok, commits Git checkpoint."
---
# 🌙 Sleep-Time Compute Consolidation Loop

> Letta-style offline compaction: sweeps contradictions, extracts episodic rule patches, defrags L0 <=800 tok, commits Git checkpoint.

## 5-Stage Offline Consolidation Loop
1. **Contradiction Sweep:** Scan `semantic-facts.md` for duplicate `ACTIVE` entities and supersede stale rows cleanly (`0` active conflicts).
2. **Episodic Distillation:** Log outcomes and misses into `episodic-ledger.md` as permanent 1-line `Rule_Patch` upgrades.
3. **L0 RAM Defragmentation:** Evict resolved bullets to L2 vaults so combined L0 RAM stays `<= 800` tokens.
4. **Loop Deadline Audit:** Escalate any `Open Loops` row within 72 hours of deadline onto `TENSION.radar`.
5. **Atomic Git Checkpoint:** Commit `sleep(cortex): YYYY-MM-DD consolidation` so rollback is always 1 command away.
