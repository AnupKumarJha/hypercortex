---
id: bitemporal-sync
title: Bi-Temporal Fact Sync & Git Commit
icon: 🔄
is_skill: true
description: Non-destructive Graphiti fact superseding (Invalid_At + Superseded_By) + exact closure-proof gating + atomic Git commit.
---
# 🔄 Bi-Temporal Fact Sync & Git Commit

> Non-destructive Graphiti fact superseding (Invalid_At + Superseded_By) + exact closure-proof gating + atomic Git commit.

## Execution Order
1. Verify air-gap exclusion (`vault/secrets-placeholder.md` never read or committed).
2. **Bi-Temporal Superseding Law:** When an active fact changes, NEVER overwrite silently — append a new `ACTIVE` row (`Valid_From = today`, `Invalid_At = NULL`, `Proof`) and mark the superseded row `Status = SUPERSEDED`, `Invalid_At = today`, `Superseded_By = <new_id>`.
3. **Closure-Proof Law:** Close an `Open Loops` row ONLY when a concrete, verifiable artifact (`Closure_Proof`) is provided.
4. Recompute `TENSION.radar` scores, verify L0 Core RAM stays `<= 800` tokens, and commit atomically to Git.
