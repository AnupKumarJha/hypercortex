# Contributing to HyperCortex

Thanks for helping build the open-source **Deterministic Context OS & Memory Firewall for AI Agents**.

## Philosophy

HyperCortex stays **zero-dependency, local-first, Git-native, and ruthlessly disciplined on context budgets**:
- **Pure Node.js 20+ ESM stdlib** for core engine, MCP server, CLI, and Studio backend — zero bloated dependency trees.
- **L0 Core RAM `<= 800` tokens** across all starter templates (hard cap `850` tokens).
- **Bi-temporal integrity:** Never overwrite conflicting facts silently; supersede via `Status: SUPERSEDED`, `Invalid_At`, and `Superseded_By`.
- **Zero PII / zero secrets:** Every commit and PR must pass `node scripts/public_pii_gate.mjs` with `0` hits.

## Local Development Workflow

```bash
# 1. Inspect vault health & run Context CI
node bin/hypercortex.mjs status --vault templates/saas-founder
node bin/hypercortex.mjs test
node bin/hypercortex.mjs audit

# 2. Run the full E2E test suites (MCP + Adversarial CI + CLI)
npm test

# 3. Verify Zero-PII & Secret Firewall Gate (mandatory before PR)
node scripts/public_pii_gate.mjs

# 4. Launch HyperCortex Studio locally (edits go to .studio-workspaces/, keeping templates/ clean)
node bin/hypercortex.mjs studio --port 4330
```

## Adding a New Starter Vault Template

1. Create `templates/<your-slug>/` with:
   - `cortex.config.json` (metadata, `bootPageIds`, `l0TokenCap: 850`, `airGapExcludedPaths`, `samplePrompts`)
   - `guardrails.json` (at least 6 config-driven detectors with `patterns` and `excludePatterns`)
   - `pages/{about,core-ram,tension-radar,concept-index}.md` (combined L0 `<= 800` tokens)
   - `pages/{semantic-facts,episodic-ledger,decision-packets,open-loops}.md` (L1 GFM databases, including both `ACTIVE` and `SUPERSEDED` facts)
   - `pages/vault-*.md` (2–3 L2 domain vaults + air-gap marker)
   - `skills/*.md` (4–6 portable Native Skills)
2. Use 100% fictional personas and RFC 2606 reserved domains (`*.example.com`, `*.invalid`).
3. Run `node scripts/public_pii_gate.mjs` and `npm test` to confirm 100% pass.

## Pull Request Checklist

- [ ] Zero external npm dependencies introduced in `package.json`
- [ ] All 3 test suites (`mcp_e2e`, `adversarial_ci`, `cli_e2e`) pass 100%
- [ ] `node scripts/public_pii_gate.mjs` passes with `0` PII/secret hits
- [ ] Any new template keeps L0 Core RAM `<= 800` tokens and `0` active contradictions
