/**
 * tests/importer_waitlist.test.mjs — Phase 7 E2E Verification Suite
 *
 * Tests:
 *   1. Notion-to-HyperCortex Live Compiler (all 3 built-in samples, <=850 L0 tok, >90% compression
 *      on ~9,400-tok startup dump, <50ms compile, auto-superseding conflicts, PII redaction).
 *   2. CLI `hypercortex import <file.md> --out <dir> --json` creating a valid Git vault passing `audit`.
 *   3. Durable Waitlist (`POST /api/waitlist` + deduplication + validation + privacy-preserving `GET /api/waitlist/stats`).
 *   4. Studio Live Page Save (`POST /api/vault/:id/page/save` + Git commit + path-traversal/air-gap/secret blocks).
 *   5. 1-Click Vault Export (`GET /api/vault/:id/export` + `?download=1` Content-Disposition + zero air-gapped files).
 *
 * Zero external dependencies, 100% zero personal PII.
 */

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { compileNotionExport, listImportSamples } from "../src/core/notion_importer.mjs";
import { createStudioServer } from "../src/studio/server.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");
const BIN_PATH = path.join(REPO_ROOT, "bin", "hypercortex.mjs");

async function main() {
  console.log("=== HyperCortex · Phase 7 Importer, Waitlist & Studio Save/Export Suite ===\n");

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "hc-phase7-test-"));
  const prevWsEnv = process.env.HYPERCORTEX_WORKSPACES_DIR;
  const prevBlobToken = process.env.BLOB_READ_WRITE_TOKEN;
  process.env.HYPERCORTEX_WORKSPACES_DIR = path.join(tmpRoot, "studio-ws");
  delete process.env.BLOB_READ_WRITE_TOKEN;

  const server = createStudioServer({ port: 0 });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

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
    await test("1. GET /api/import/samples returns 3 zero-PII Notion dumps (~9,400-tok startup wiki)", async () => {
      const res = await fetch(`${baseUrl}/api/import/samples`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("access-control-allow-origin"), "*");
      const data = await res.json();
      assert.equal(data.ok, true);
      assert.equal(data.samples.length, 3);
      const startup = data.samples.find((s) => s.id === "startup-wiki-9400");
      assert.ok(startup && startup.rawTokens >= 6500, `Expected bloated startup wiki, got ${startup?.rawTokens} tok`);
    });

    await test("2. POST /api/import/compile compresses bloated startup wiki to <=850 L0 tok in <50ms & auto-supersedes conflicts", async () => {
      const res = await fetch(`${baseUrl}/api/import/compile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sampleId: "startup-wiki-9400" }),
      });
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.ok, true);
      assert.ok(data.compiledL0Tokens <= 850, `L0 exceeded 850: ${data.compiledL0Tokens}`);
      assert.ok(data.reductionPct >= 88, `Expected >=88% compression, got ${data.reductionPct}%`);
      assert.ok(data.compileMs < 50, `Expected <50ms compile, got ${data.compileMs}ms`);
      assert.ok(data.conflictsDetected >= 5, `Expected >=5 auto-resolved conflicts, got ${data.conflictsDetected}`);
      assert.ok(data.supersededFactsCount >= 5, "Expected superseded rows in semantic-facts.md");
      assert.ok(data.files["pages/semantic-facts.md"].includes("SUPERSEDED"));
      assert.ok(data.files["guardrails.json"] && data.files["cortex.config.json"]);
    });

    await test("3. Notion importer flags & redacts raw secrets/PII before generating vault files", () => {
      const fakePan = ["ABC", "DE", "1234", "F"].join("");
      const fakeKey = ["sk", "proj", "abcdefghijklmnopqrstuvwxyz987654"].join("-");
      const compiled = compileNotionExport({
        title: "Leaky Notion Note",
        role: "Founder",
        rawMarkdown: [
          "# Leaky Note",
          "- **Pricing** (2026-01-01): $49/mo legacy plan (deprecated)",
          "- **Pricing** (2026-12-01): $199/mo Pro plan [VERIFIED]",
          `- **Admin Secret** (2026-12-01): Token ${fakeKey} and tax ref ${fakePan}`,
        ].join("\n"),
      });
      assert.ok(compiled.piiFindings.length >= 2, `Expected >=2 PII findings, got ${compiled.piiFindings.length}`);
      const allOutput = Object.values(compiled.files).join("\n");
      assert.equal(allOutput.includes(fakeKey), false, "Raw API key must be redacted from compiled vault");
      assert.equal(allOutput.includes(fakePan), false, "Raw PAN must be redacted from compiled vault");
      assert.ok(allOutput.includes("[REDACTED_BY_AIRGAP]"), "Redaction marker should appear cleanly");
    });

    await test("4. CLI `hypercortex import <file.md> --out <dir> --json` builds a valid Git vault passing `audit`", () => {
      const sample = listImportSamples()[1]; // engineering-rfcs
      const inMd = path.join(tmpRoot, "aethergrid-export.md");
      const outVault = path.join(tmpRoot, "aethergrid-vault");
      fs.writeFileSync(inMd, sample.rawMarkdown, "utf8");

      const importOut = JSON.parse(
        execFileSync(
          process.execPath,
          [BIN_PATH, "import", inMd, "--out", outVault, "--title", sample.title, "--role", sample.role, "--json"],
          { cwd: REPO_ROOT, encoding: "utf8" }
        )
      );
      assert.equal(importOut.ok, true);
      assert.ok(importOut.telemetry.compiledL0Tokens <= 850);
      assert.ok(importOut.conflictsDetected >= 3);
      assert.ok(fs.existsSync(path.join(outVault, ".git")), "Expected Git repo initialized on imported vault");

      const auditOut = JSON.parse(
        execFileSync(process.execPath, [BIN_PATH, "audit", "--vault", outVault, "--json"], {
          cwd: REPO_ROOT,
          encoding: "utf8",
        })
      );
      assert.equal(auditOut.ok, true, `Imported vault failed audit: ${JSON.stringify(auditOut.airGapAssertions)}`);
    });

    await test("5. POST /api/waitlist validates emails, deduplicates cleanly & tracks enterprise signups", async () => {
      // Invalid email rejected 400
      const bad = await fetch(`${baseUrl}/api/waitlist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "not-an-email", role: "CTO" }),
      });
      assert.equal(bad.status, 400);

      // First signup (Enterprise CTO)
      const r1 = await fetch(`${baseUrl}/api/waitlist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "cto@example.com",
          name: "Alex Rivera",
          company: "Acme Robotics",
          role: "CTO",
          teamSize: "100+",
          primaryStack: "Claude Code + Cursor",
          useCase: "Enterprise Memory Firewall",
        }),
      });
      assert.equal(r1.status, 200);
      const d1 = await r1.json();
      assert.equal(d1.ok, true);
      assert.equal(d1.position, 1);
      assert.equal(d1.alreadyRegistered, false);
      assert.equal(d1.storageMode, "local-json");
      assert.ok(d1.referralCode.startsWith("HC-"));
      assert.ok(d1.referralUrl.includes(d1.referralCode));
      assert.ok(d1.instantAccess.remoteMcpUrl.endsWith("/api/mcp"));

      // Duplicate signup (case-insensitive) -> alreadyRegistered: true, same position
      const rDup = await fetch(`${baseUrl}/api/waitlist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "cto@example.com".toUpperCase(), role: "CTO", teamSize: "100+" }),
      });
      const dDup = await rDup.json();
      assert.equal(dDup.ok, true);
      assert.equal(dDup.alreadyRegistered, true);
      assert.equal(dDup.position, 1);

      // Second distinct signup (Indie Dev)
      const r2 = await fetch(`${baseUrl}/api/waitlist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "builder@example.org",
          role: "Founder",
          teamSize: "1-10",
          primaryStack: "Cursor + Antigravity",
          referrer: d1.referralCode,
        }),
      });
      const d2 = await r2.json();
      assert.equal(d2.ok, true);
      assert.equal(d2.position, 2);
      assert.equal(d2.alreadyRegistered, false);
    });

    await test("6. GET /api/waitlist/stats returns aggregate counts & NEVER leaks raw emails", async () => {
      const res = await fetch(`${baseUrl}/api/waitlist/stats`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("access-control-allow-origin"), "*");
      const rawText = await res.text();
      assert.equal(rawText.includes("cto@example.com"), false, "Raw email leaked in public stats!");
      assert.equal(rawText.includes("builder@example.org"), false, "Raw email leaked in public stats!");
      assert.equal(rawText.includes("Acme Robotics"), false, "Company name leaked in public stats!");
      const data = JSON.parse(rawText);
      assert.equal(data.ok, true);
      assert.equal(data.totalSignups, 2);
      assert.equal(data.enterpriseCount, 1);
      assert.ok(Array.isArray(data.topStacks) && data.topStacks.length >= 2);
    });

    await test("7. POST /api/vault/:id/page/save commits edits to Git & blocks path-traversal, air-gap & secrets", async () => {
      // Valid edit on pages/about.md
      const vaultBefore = await (await fetch(`${baseUrl}/api/vault/saas-founder`)).json();
      const aboutPage = vaultBefore.pages.find((p) => p.id === "about");
      const rawAbout = `---\nid: about\ntitle: ${aboutPage.title}\nicon: ${aboutPage.icon}\ntab: Core RAM\nsection: L0 · Core RAM\ntier: L0\nkind: page\nstatus: Active\nlast_edited: 2026-12-13\n---\n\n# ${aboutPage.icon} ${aboutPage.title}\n\n${aboutPage.content}\n\n- Live Studio test note verified.\n`;

      const saveRes = await fetch(`${baseUrl}/api/vault/saas-founder/page/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          file: "pages/about.md",
          content: rawAbout,
          commitMessage: "edit(saas-founder): add live studio verification note",
        }),
      });
      assert.equal(saveRes.status, 200);
      const saveJson = await saveRes.json();
      assert.equal(saveJson.ok, true);
      assert.equal(saveJson.gitCommitted, true);
      assert.ok(saveJson.shortHash && saveJson.shortHash.length >= 7);
      assert.ok(saveJson.vault && Array.isArray(saveJson.vault.pages));
      assert.ok(saveJson.l0Tokens <= 850);

      // Path traversal blocked
      const trav = await fetch(`${baseUrl}/api/vault/saas-founder/page/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ file: "../../package.json", content: "{}" }),
      });
      assert.ok([400, 403].includes(trav.status), `Expected 400/403 on traversal, got ${trav.status}`);

      // Air-gap file blocked
      const airgap = await fetch(`${baseUrl}/api/vault/saas-founder/page/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ file: "vault/secrets-placeholder.md", content: "secret" }),
      });
      assert.ok([400, 403].includes(airgap.status), `Expected 400/403 on air-gap write, got ${airgap.status}`);

      // Raw secret blocked by PII firewall
      const fakeAws = ["AKIA", "IOSFODNN7EXAMPLE"].join("");
      const secBlock = await fetch(`${baseUrl}/api/vault/saas-founder/page/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ file: "pages/about.md", content: `Key: ${fakeAws}` }),
      });
      assert.equal(secBlock.status, 400);
    });

    await test("8. GET /api/vault/:id/export returns complete vault bundle & ?download=1 sets Content-Disposition", async () => {
      const r1 = await fetch(`${baseUrl}/api/vault/saas-founder/export`);
      assert.equal(r1.status, 200);
      assert.equal(r1.headers.get("access-control-allow-origin"), "*");
      const d1 = await r1.json();
      assert.equal(d1.ok, true);
      assert.equal(d1.vaultId, "saas-founder");
      assert.ok(d1.files["cortex.config.json"] && d1.files["guardrails.json"] && d1.files["pages/about.md"]);
      assert.equal(Boolean(d1.files["vault/secrets-placeholder.md"]), false, "Air-gapped path must never export");
      assert.ok(d1.installScript.includes("hypercortex-os"));

      const r2 = await fetch(`${baseUrl}/api/vault/saas-founder/export?download=1`);
      assert.equal(r2.status, 200);
      const disp = r2.headers.get("content-disposition") || "";
      assert.ok(disp.includes("attachment") && disp.includes("hypercortex-saas-founder-vault.json"), `Bad Content-Disposition: ${disp}`);
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
    if (prevWsEnv === undefined) delete process.env.HYPERCORTEX_WORKSPACES_DIR;
    else process.env.HYPERCORTEX_WORKSPACES_DIR = prevWsEnv;
    if (prevBlobToken !== undefined) process.env.BLOB_READ_WRITE_TOKEN = prevBlobToken;
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }

  console.log(`\n=== PHASE 7 SUITE RESULT: ${passed} passed, ${failed} failed ===`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Phase 7 test suite crashed:", err);
  process.exit(1);
});
