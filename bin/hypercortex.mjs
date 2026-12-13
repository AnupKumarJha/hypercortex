#!/usr/bin/env node
/**
 * bin/hypercortex.mjs — HyperCortex Command-Line Interface
 *
 * Commands:
 *   init [dir] [--template saas-founder|staff-engineer|ai-agency|enterprise-ops]
 *   studio [--vault <dir>] [--port 4330]
 *   mcp [--vault <dir>]
 *   test [--vault <dir>] [--json]
 *   sleep [--vault <dir>] [--json]
 *   audit [--vault <dir>] [--json]
 *   bench [--vault <dir>] [--json]
 *   status [--vault <dir>] [--json]
 *
 * Zero external npm dependencies. 100% local & deterministic.
 */

import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";

import { runSleepConsolidation } from "../src/core/bitemporal.mjs";
import { retrieveHyperCortex, simulateNaiveFlatRag } from "../src/core/engine.mjs";
import { getGitBranch, getGitLog, initGitRepo } from "../src/core/git_store.mjs";
import {
  compileNotionExport,
  readNotionInputPath,
  writeCompiledVault,
} from "../src/core/notion_importer.mjs";
import { auditVaultDirectory } from "../src/core/pii_firewall.mjs";
import { loadVault } from "../src/core/vault_loader.mjs";
import { startStdioMcpServer } from "../src/mcp/server.mjs";
import { startStudioServer } from "../src/studio/server.mjs";
import { runAdversarialCiSuite } from "../tests/adversarial_ci.test.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const TEMPLATES_DIR = path.join(REPO_ROOT, "templates");

function parseArgs(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i];
    if (tok === "-h" || tok === "--help") {
      flags.help = true;
    } else if (tok === "-v" || tok === "--version") {
      flags.version = true;
    } else if (tok === "--json") {
      flags.json = true;
    } else if (tok.startsWith("--")) {
      const key = tok.slice(2);
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        flags[key] = next;
        i += 1;
      } else {
        flags[key] = true;
      }
    } else {
      positional.push(tok);
    }
  }
  return { command: positional[0] || "help", positional: positional.slice(1), flags };
}

function listAvailableTemplates() {
  if (!fs.existsSync(TEMPLATES_DIR)) return [];
  return fs
    .readdirSync(TEMPLATES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(TEMPLATES_DIR, d.name, "cortex.config.json")))
    .map((d) => d.name)
    .sort();
}

function resolveVaultDir(flags) {
  if (flags.vault) return path.resolve(flags.vault);
  if (process.env.HYPERCORTEX_VAULT) return path.resolve(process.env.HYPERCORTEX_VAULT);
  // If CWD itself is a HyperCortex vault, use it
  if (fs.existsSync(path.join(process.cwd(), "cortex.config.json"))) {
    return process.cwd();
  }
  // Fallback to default starter template
  const defaultTpl = path.join(TEMPLATES_DIR, "saas-founder");
  if (fs.existsSync(defaultTpl)) return defaultTpl;
  const templates = listAvailableTemplates();
  if (templates.length) return path.join(TEMPLATES_DIR, templates[0]);
  throw new Error("No HyperCortex vault found. Pass --vault <dir> or run `hypercortex init <dir>`.");
}

function printHelp() {
  const templates = listAvailableTemplates().join(" | ") || "saas-founder | staff-engineer | ai-agency | enterprise-ops";
  console.log(`HyperCortex v0.1.0 — Deterministic Context OS & Bi-Temporal Memory Firewall

USAGE:
  hypercortex <command> [options]

COMMANDS:
  init [dir] [--template <slug>]   Initialize a Git-backed Cortex vault from a starter template
                                   Templates: ${templates}
  import <file.md|dir> --out <dir> Compile any Notion Markdown export into a <=850-tok Git Cortex vault
  studio [--vault <dir>] [--port 4330]
                                   Launch local Notion-style HyperCortex Studio on 127.0.0.1
  mcp [--vault <dir>]              Start real JSON-RPC 2.0 MCP server over stdio (8 tools)
  status [--vault <dir>] [--json]  Show L0 Core RAM tokens, bi-temporal facts & Git status
  audit [--vault <dir>] [--json]   Run PII/Secret Firewall, Air-Gap, L0 cap & conflict audit
  sleep [--vault <dir>] [--json]   Run Letta-style offline Sleep-Time Consolidation + Git commit
  bench [--vault <dir>] [--json]   Benchmark 200 / 500 / 1,000 bi-temporal facts (p50/p95 ms)
  test [--vault <dir>] [--json]    Run 40+ Adversarial, Bi-Temporal & Scale Context CI suite

OPTIONS:
  --vault <dir>   Target HyperCortex vault directory (or env HYPERCORTEX_VAULT)
  --port <num>    Studio HTTP port (default: 4330)
  --json          Emit machine-readable JSON output
  -h, --help      Show this help message
  -v, --version   Show version`);
}

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    if (ent.name === ".git") continue;
    const s = path.join(src, ent.name);
    const d = path.join(dest, ent.name);
    if (ent.isDirectory()) copyDirRecursive(s, d);
    else fs.copyFileSync(s, d);
  }
}

function percentile(values, p) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(2));
}

function runScaleBenchmark(vaultDir) {
  const baseVault = loadVault(vaultDir);
  const query = "What is our current active priority, budget risk, and verified policy status?";
  const naive = simulateNaiveFlatRag(baseVault, { query, tokenBudget: 1800 });
  const scales = [200, 500, 1000];
  const tiers = {};

  for (const totalFacts of scales) {
    const clone = structuredClone(baseVault);
    const factsPage = clone.pages.find(
      (p) => p.kind === "database" && /semantic[-_ ]?facts|fact[-_ ]?graph/i.test(`${p.id} ${p.title}`)
    );
    if (factsPage) {
      const cols = factsPage.columns || ["Fact_ID", "Entity", "Fact", "Status", "Valid_From", "Invalid_At", "Superseded_By", "Confidence", "Proof"];
      const extra = Math.max(0, totalFacts - factsPage.rows.length);
      for (let i = 0; i < extra; i++) {
        const sup = i % 10 < 3;
        const row = {};
        for (const c of cols) row[c] = "—";
        row[cols[0]] = `FB-${String(i + 1).padStart(4, "0")}`;
        row.Entity = `Benchmark Entity #${i + 1}`;
        row.Fact = sup
          ? `Superseded benchmark fact #${i + 1} replaced by verified update.`
          : `Active operational benchmark fact #${i + 1} verified under stage discipline.`;
        row.Status = sup ? "SUPERSEDED" : "ACTIVE";
        row.Valid_From = sup ? "2026-10-01" : "2026-12-10";
        row.Invalid_At = sup ? "2026-12-10" : "NULL";
        row.Superseded_By = sup ? `FB-${String(i + 2).padStart(4, "0")}` : "—";
        row.Confidence = sup ? "[SUPERSEDED]" : "[VERIFIED]";
        row.Proof = `Benchmark log #${i + 1}`;
        factsPage.rows.push(row);
      }
    }

    // Warm corpus index once, then measure 25 queries
    retrieveHyperCortex(clone, { query, tokenBudget: 1800 });
    const times = [];
    let last = null;
    for (let r = 0; r < 25; r++) {
      const t0 = performance.now();
      last = retrieveHyperCortex(clone, { query, tokenBudget: 1800 });
      times.push(performance.now() - t0);
    }

    tiers[`facts${totalFacts}`] = {
      totalFacts,
      l0Tokens: last.l0Tokens,
      totalTokens: last.totalTokens,
      supersededFiltered: last.supersededRowsFiltered,
      p50Ms: percentile(times, 50),
      p95Ms: percentile(times, 95),
    };
  }

  return {
    ok: true,
    vaultId: baseVault.id,
    vaultName: baseVault.config.name,
    naiveFlatRagTokens: naive.totalTokens,
    l0Tokens: baseVault.stats.l0Tokens,
    compressionPct: baseVault.stats.compressionPct,
    tiers,
  };
}

async function main() {
  const { command, positional, flags } = parseArgs(process.argv.slice(2));

  if (flags.version) {
    console.log("hypercortex 0.1.0");
    return;
  }
  if (flags.help || command === "help") {
    printHelp();
    return;
  }

  switch (command) {
    case "init": {
      const targetDir = path.resolve(positional[0] || "my-cortex");
      const templateSlug = String(flags.template || "saas-founder");
      const srcDir = path.join(TEMPLATES_DIR, templateSlug);
      if (!fs.existsSync(srcDir)) {
        const avail = listAvailableTemplates().join(", ");
        console.error(`Unknown template "${templateSlug}". Available: ${avail}`);
        process.exit(1);
      }
      copyDirRecursive(srcDir, targetDir);
      const gitInit = initGitRepo(targetDir, {
        initialMessage: `chore(cortex): init from template ${templateSlug}`,
      });
      const vault = loadVault(targetDir);
      const out = {
        ok: true,
        vaultDir: targetDir,
        template: templateSlug,
        name: vault.config.name,
        l0Tokens: vault.stats.l0Tokens,
        l0TokenCap: vault.stats.l0TokenCap,
        activeFacts: vault.stats.activeFacts,
        supersededFacts: vault.stats.supersededFacts,
        commitHash: gitInit.hash,
        shortHash: gitInit.shortHash,
      };
      if (flags.json) {
        console.log(JSON.stringify(out, null, 2));
      } else {
        console.log(`Initialized HyperCortex vault at ${targetDir}`);
        console.log(`  Template:  ${templateSlug} (${vault.config.name})`);
        console.log(`  L0 RAM:    ${vault.stats.l0Tokens} / ${vault.stats.l0TokenCap} tokens`);
        console.log(`  Facts:     ${vault.stats.activeFacts} active, ${vault.stats.supersededFacts} superseded`);
        console.log(`  Git Head:  ${gitInit.shortHash || "ready"}`);
        console.log(`\nNext steps:`);
        console.log(`  hypercortex studio --vault "${targetDir}" --port 4330`);
        console.log(`  hypercortex mcp --vault "${targetDir}"`);
      }
      return;
    }

    case "import": {
      const inputPath = positional[0];
      if (!inputPath) {
        console.error("Usage: hypercortex import <input.md|folder> --out <vault-dir> [--title <name>] [--role <role>] [--json]");
        process.exit(1);
      }
      const outDir = path.resolve(flags.out || positional[1] || "./imported-cortex");
      const loadedInput = readNotionInputPath(inputPath);
      const compiled = compileNotionExport({
        title: flags.title || loadedInput.title,
        rawMarkdown: loadedInput.rawMarkdown,
        role: flags.role || "AI-Native Operator",
      });
      const written = writeCompiledVault(compiled, outDir);
      const payload = {
        ok: true,
        inputPath: path.resolve(inputPath),
        sourceFilesCount: loadedInput.sourceFiles.length,
        outDir: written.outDir,
        filesWritten: written.filesWritten,
        commitHash: written.commitHash,
        shortHash: written.shortHash,
        telemetry: compiled.telemetry,
        piiFindingsCount: compiled.piiFindings.length,
        conflictsDetected: compiled.conflictsDetected,
      };
      if (flags.json) {
        console.log(JSON.stringify(payload, null, 2));
      } else {
        console.log(`Compiled Notion export into HyperCortex vault at ${written.outDir}`);
        console.log(
          `  Compression:  ${compiled.rawTokens} tok -> ${compiled.compiledL0Tokens} L0 tok (-${compiled.reductionPct}%) in ${compiled.compileMs}ms`
        );
        console.log(
          `  Bi-Temporal:  ${compiled.activeFactsCount} active facts, ${compiled.supersededFactsCount} superseded (${compiled.conflictsDetected} conflicts auto-resolved)`
        );
        console.log(
          `  Firewall:     ${compiled.guardrailsCount} guardrails synthesized · ${compiled.piiFindings.length} PII/secret item(s) flagged & redacted`
        );
        console.log(`  Git Commit:   ${written.shortHash || "ready"} (${written.filesWritten} files)`);
        console.log(`\nNext step: hypercortex studio --vault "${written.outDir}" --port 4330`);
      }
      return;
    }

    case "studio": {
      const port = Number.parseInt(String(flags.port || process.env.PORT || "4330"), 10) || 4330;
      const customVault = flags.vault ? path.resolve(flags.vault) : null;
      await startStudioServer({ port, customVault });
      return;
    }

    case "mcp": {
      const vaultDir = resolveVaultDir(flags);
      startStdioMcpServer(vaultDir);
      return;
    }

    case "status": {
      const vaultDir = resolveVaultDir(flags);
      const vault = loadVault(vaultDir);
      const log = getGitLog(vaultDir, 5);
      const payload = {
        ok: true,
        vaultDir,
        id: vault.id,
        name: vault.config.name,
        persona: vault.config.persona,
        role: vault.config.role,
        stats: vault.stats,
        gitBranch: getGitBranch(vaultDir),
        latestCommit: log[0] || null,
      };
      if (flags.json) {
        console.log(JSON.stringify(payload, null, 2));
      } else {
        console.log(`HyperCortex Status :: ${vault.config.name}`);
        console.log(`  Vault:       ${vaultDir}`);
        console.log(`  Persona:     ${vault.config.persona} (${vault.config.role})`);
        console.log(`  L0 Core RAM: ${vault.stats.l0Tokens} / ${vault.stats.l0TokenCap} tok (${vault.stats.l0WithinCap ? "PASS" : "OVER CAP"})`);
        console.log(`  Facts:       ${vault.stats.activeFacts} active · ${vault.stats.supersededFacts} superseded · ${vault.stats.activeConflicts} conflicts`);
        console.log(`  Pages/Skills:${vault.stats.totalPages} pages · ${vault.stats.skillCount} skills · ${vault.stats.guardrailCount} firewalls`);
        console.log(`  Git:         ${payload.gitBranch} (${payload.latestCommit ? payload.latestCommit.shortHash + " " + payload.latestCommit.subject : "uninitialized"})`);
      }
      return;
    }

    case "audit": {
      const vaultDir = resolveVaultDir(flags);
      const vault = loadVault(vaultDir);
      const audit = auditVaultDirectory(vaultDir, vault);
      if (flags.json) {
        console.log(JSON.stringify(audit, null, 2));
      } else {
        console.log(`HyperCortex Audit :: ${vault.config.name}`);
        for (const a of audit.airGapAssertions) {
          console.log(`  [${a.passed ? "PASS" : "FAIL"}] ${a.check}`);
          console.log(`         ${a.detail}`);
        }
        console.log(`\nResult: ${audit.ok ? "PASS (0 critical issues)" : "FAIL"}`);
      }
      if (!audit.ok) process.exit(1);
      return;
    }

    case "sleep": {
      const vaultDir = resolveVaultDir(flags);
      const res = runSleepConsolidation(vaultDir);
      if (flags.json) {
        console.log(JSON.stringify(res, null, 2));
      } else {
        const r = res.report;
        console.log(`Sleep-Time Consolidation Complete (${r.date})`);
        console.log(`  Contradictions Swept: ${r.contradictionsSwept}`);
        console.log(`  L0 Core RAM:          ${r.l0Tokens} / ${r.l0TokenCap} tok (${r.l0WithinCap ? "OK" : "OVER"})`);
        console.log(`  Active / Superseded:  ${r.activeFacts} active · ${r.supersededFacts} superseded`);
        console.log(`  Open Loops:           ${r.openLoopsCount} (${r.p0LoopsCount} P0)`);
        console.log(`  Air-Gap / PII Clean:  ${r.airGapClean ? "YES (0 findings)" : `NO (${r.piiFindingsCount} findings)`}`);
        console.log(`  Git Checkpoint:       ${res.shortHash || "not a git repo"}`);
      }
      return;
    }

    case "bench": {
      const vaultDir = resolveVaultDir(flags);
      const bench = runScaleBenchmark(vaultDir);
      if (flags.json) {
        console.log(JSON.stringify(bench, null, 2));
      } else {
        console.log(`HyperCortex Scale Benchmark :: ${bench.vaultName}`);
        console.log(`  Naive Flat-RAG: ${bench.naiveFlatRagTokens} tok | HyperCortex L0: ${bench.l0Tokens} tok (-${bench.compressionPct}%)`);
        for (const t of Object.values(bench.tiers)) {
          console.log(
            `  ${String(t.totalFacts).padStart(4)} facts -> L0=${t.l0Tokens} tok | total=${t.totalTokens} tok | filtered=${t.supersededFiltered} | p50=${t.p50Ms}ms | p95=${t.p95Ms}ms`
          );
        }
      }
      return;
    }

    case "test": {
      const vaultDir = flags.vault ? path.resolve(flags.vault) : null;
      const report = await runAdversarialCiSuite({ vaultDir, silent: Boolean(flags.json) });
      if (flags.json) {
        console.log(JSON.stringify(report, null, 2));
      }
      if (report.summary.failed > 0) process.exit(1);
      return;
    }

    default:
      console.error(`Unknown command: "${command}". Run \`hypercortex --help\`.`);
      process.exit(1);
  }
}

main().catch((err) => {
  console.error(`[hypercortex] Error: ${err?.message || err}`);
  process.exit(1);
});
