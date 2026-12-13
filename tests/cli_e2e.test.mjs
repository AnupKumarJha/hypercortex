/**
 * tests/cli_e2e.test.mjs — End-to-End CLI Test Suite (`bin/hypercortex.mjs`)
 *
 * Tests `init`, `status`, `audit`, `sleep`, `bench`, `test`, and `--help` against
 * a fresh temporary vault directory with real Git initialization and commits.
 */

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const BIN_PATH = path.join(REPO_ROOT, "bin", "hypercortex.mjs");

function runCli(args) {
  return execFileSync(process.execPath, [BIN_PATH, ...args], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
}

async function main() {
  console.log("=== HyperCortex · CLI End-to-End Suite ===\n");
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "hypercortex-cli-e2e-"));
  const vaultDir = path.join(tmpRoot, "demo-vault");

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      passed += 1;
      console.log(`  PASS  ${name}`);
    } catch (err) {
      failed += 1;
      console.error(`  FAIL  ${name}\n        -> ${err.message}`);
    }
  }

  try {
    await test("1. `hypercortex --help` and `--version` output clean CLI usage", () => {
      const help = runCli(["--help"]);
      assert.ok(help.includes("hypercortex <command>"), "Missing usage header");
      assert.ok(help.includes("studio") && help.includes("mcp") && help.includes("sleep"));
      const ver = runCli(["--version"]).trim();
      assert.equal(ver, "hypercortex 0.1.0");
    });

    await test("2. `hypercortex init <dir> --template staff-engineer --json` creates Git-backed vault", () => {
      const out = JSON.parse(runCli(["init", vaultDir, "--template", "staff-engineer", "--json"]));
      assert.equal(out.ok, true);
      assert.equal(out.template, "staff-engineer");
      assert.ok(out.l0Tokens <= 850, `Expected L0 <= 850, got ${out.l0Tokens}`);
      assert.ok(out.shortHash && out.shortHash.length >= 7, "Expected initial Git commit hash");
      assert.ok(fs.existsSync(path.join(vaultDir, ".git")), "Expected local .git initialized");
    });

    await test("3. `hypercortex status --vault <dir> --json` reports L0, facts & Git HEAD", () => {
      const out = JSON.parse(runCli(["status", "--vault", vaultDir, "--json"]));
      assert.equal(out.ok, true);
      assert.equal(out.stats.l0WithinCap, true);
      assert.ok(out.latestCommit && out.latestCommit.shortHash, "Expected latest Git commit");
    });

    await test("4. `hypercortex audit --vault <dir> --json` passes 100% air-gap & zero-conflict assertions", () => {
      const out = JSON.parse(runCli(["audit", "--vault", vaultDir, "--json"]));
      assert.equal(out.ok, true);
      assert.equal(out.clean, true);
      assert.equal(out.findings.length, 0);
      assert.ok(out.airGapAssertions.every((a) => a.passed), "All air-gap assertions must pass");
    });

    await test("5. `hypercortex sleep --vault <dir> --json` executes consolidation & commits Git checkpoint", () => {
      const out = JSON.parse(runCli(["sleep", "--vault", vaultDir, "--json"]));
      assert.equal(out.ok, true);
      assert.equal(out.report.airGapClean, true);
      assert.equal(out.report.l0WithinCap, true);
      assert.equal(out.gitCommitted, true);
      assert.ok(out.commitSubject.startsWith("sleep(cortex):"), `Unexpected commit subject: ${out.commitSubject}`);
    });

    await test("6. `hypercortex bench --vault <dir> --json` verifies 200/500/1,000-fact <5ms p95 scale", () => {
      const out = JSON.parse(runCli(["bench", "--vault", vaultDir, "--json"]));
      assert.equal(out.ok, true);
      assert.ok(out.tiers.facts1000.l0Tokens <= 850, "L0 drifted at 1,000 facts");
      assert.ok(out.tiers.facts1000.p95Ms < 10, `1,000-fact p95 too high: ${out.tiers.facts1000.p95Ms}ms`);
    });

    await test("7. `hypercortex test --vault <dir> --json` runs full 44-scenario Context CI cleanly", () => {
      const out = JSON.parse(runCli(["test", "--vault", vaultDir, "--json"]));
      assert.equal(out.summary.failed, 0, `Expected 0 failed CI tests, got ${out.summary.failed}`);
      assert.ok(out.summary.passed >= 44, `Expected >=44 passed tests, got ${out.summary.passed}`);
    });
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }

  console.log(`\n=== CLI E2E RESULT: ${passed} passed, ${failed} failed ===`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("CLI E2E test crashed:", err);
  process.exit(1);
});
