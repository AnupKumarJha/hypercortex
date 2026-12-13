---
id: vault-architecture-adrs
title: Architecture ADRs & Sharding Vault
icon: 🏛️
tab: Vaults
section: L2 · On-Demand Vaults
tier: L2
kind: page
status: Canonical ADRs
last_edited: 2026-12-13
---
# 🏛️ Architecture ADRs & Sharding Vault

<callout icon="🏛️" tone="blue"><b>Northstar Cloud Canonical ADRs.</b> Every architecture shift supersedes its predecessor in <code>semantic-facts.md</code>.</callout>

- **ADR-038 (ACTIVE):** `EventBus v3` gRPC bidirectional streaming replaces `v1` REST polling (`2027-01-01` hard cutoff).
- **ADR-041 (ACTIVE):** Go `1.23` zero-alloc pipeline retained; Cell-04 p99 fix uses consistent hash-salted partition keys (`8` virtual shards per hot tenant).
- **ADR-042 (IN REVIEW):** Active-passive cross-region failover (`us-west-2` -> `us-east-1`), RPO `<5s`, RTO `<60s`, automated chaos drill quarterly.
