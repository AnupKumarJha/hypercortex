/**
 * src/core/bitemporal.mjs — Bi-Temporal Fact Graph Mutations & Sleep-Time Consolidation
 *
 * Implements:
 *   1. writeFact() — Writes a new ACTIVE fact, automatically marks matching prior ACTIVE
 *      facts for the same entity (or explicit supersedesFactId) as SUPERSEDED with today's
 *      Invalid_At + Superseded_By, validates against PII firewall, and commits atomically to Git.
 *   2. logEpisode() — Appends an episodic calibration entry + permanent rule patch + Git commit.
 *   3. closeLoop() — Rejects weak/empty closure proofs (<8 chars); marks loop closed + Git commit.
 *   4. runSleepConsolidation() — Letta-style offline sleep cycle: sweeps duplicate ACTIVE entity
 *      conflicts, verifies L0 Core RAM token cap, audits PII/air-gap hygiene, logs a consolidation
 *      checkpoint in episodic-ledger.md, and creates a real Git checkpoint commit.
 *
 * 100% local, zero external dependencies, zero personal PII.
 */

import { commitFiles, isGitRepo } from "./git_store.mjs";
import { auditVaultDirectory, scanTextForSecrets } from "./pii_firewall.mjs";
import {
  isSupersededFactRow,
  loadVault,
  saveDatabaseRows,
} from "./vault_loader.mjs";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function findColumn(columns, candidates) {
  for (const cand of candidates) {
    const exact = columns.find((c) => c.toLowerCase() === cand.toLowerCase());
    if (exact) return exact;
  }
  for (const cand of candidates) {
    const partial = columns.find((c) => c.toLowerCase().includes(cand.toLowerCase()));
    if (partial) return partial;
  }
  return null;
}

function nextFactId(rows, idCol) {
  let maxNum = 0;
  let padLen = 2;
  for (const r of rows) {
    const val = String(r[idCol] || "");
    const m = val.match(/^F-(\d+)/i);
    if (m) {
      const n = Number.parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
      if (m[1].length > padLen) padLen = m[1].length;
    }
  }
  return `F-${String(maxNum + 1).padStart(padLen, "0")}`;
}

function assertCleanPayload(fields, label) {
  const combined = Object.values(fields)
    .filter((v) => typeof v === "string")
    .join("\n");
  const scan = scanTextForSecrets(combined, { source: label });
  if (!scan.clean) {
    const err = new Error(
      `Blocked by HyperCortex PII/Secret Firewall (${label}): detected ${scan.findings
        .map((f) => f.label)
        .join(", ")}. Secrets & government IDs cannot be written to agent memory.`
    );
    err.statusCode = 400;
    err.findings = scan.findings;
    throw err;
  }
}

function findSemanticFactsPage(vault) {
  return (vault.pages || []).find(
    (p) => p.kind === "database" && /semantic[-_ ]?facts|fact[-_ ]?graph/i.test(`${p.id} ${p.title}`)
  );
}

function findEpisodicLedgerPage(vault) {
  return (vault.pages || []).find(
    (p) => p.kind === "database" && /episodic|calibration/i.test(`${p.id} ${p.title}`)
  );
}

function findOpenLoopsPage(vault) {
  return (vault.pages || []).find(
    (p) => p.kind === "database" && /open[-_ ]?loops/i.test(`${p.id} ${p.title}`)
  );
}

/**
 * Writes a new bi-temporal fact to semantic-facts.md, auto-superseding any active conflict.
 */
export function writeFact(
  vaultDir,
  {
    entity,
    fact,
    confidence = "[VERIFIED]",
    proof = "Verified update via HyperCortex",
    validFrom,
    supersedesFactId,
    entityLinks = "Core Graph",
  } = {}
) {
  const cleanEntity = String(entity || "").trim();
  const cleanFact = String(fact || "").trim();
  if (!cleanEntity || !cleanFact) {
    const err = new Error('Both "entity" and "fact" are required non-empty strings.');
    err.statusCode = 400;
    throw err;
  }

  assertCleanPayload({ cleanEntity, cleanFact, proof }, "cortex_write_fact");

  const vault = loadVault(vaultDir);
  const factsPage = findSemanticFactsPage(vault);
  if (!factsPage) {
    const err = new Error("semantic-facts database page not found in vault.");
    err.statusCode = 404;
    throw err;
  }

  const columns =
    Array.isArray(factsPage.columns) && factsPage.columns.length
      ? [...factsPage.columns]
      : [
          "Fact_ID",
          "Entity",
          "Fact",
          "Status",
          "Valid_From",
          "Invalid_At",
          "Superseded_By",
          "Confidence",
          "Proof",
        ];

  const idCol = findColumn(columns, ["Fact_ID", "Fact ID", "ID"]) || columns[0];
  const entityCol = findColumn(columns, ["Entity"]) || "Entity";
  const factCol = findColumn(columns, ["Fact"]) || "Fact";
  const statusCol = findColumn(columns, ["Status"]);
  const validFromCol = findColumn(columns, ["Valid_From", "Valid From"]);
  const invalidAtCol = findColumn(columns, ["Invalid_At", "Invalid At"]);
  const supersededByCol = findColumn(columns, ["Superseded_By", "Superseded By"]);
  const confCol = findColumn(columns, ["Confidence"]);
  const proofCol = findColumn(columns, ["Proof"]);
  const linksCol = findColumn(columns, ["Entity_Links", "Entity Links"]);

  const today = todayIso();
  const rows = (factsPage.rows || []).map((r) => ({ ...r }));
  const newId = nextFactId(rows, idCol);
  const targetEntityLower = cleanEntity.toLowerCase();
  const explicitTargetId = supersedesFactId ? String(supersedesFactId).trim().toLowerCase() : null;

  const supersededFacts = [];
  for (const row of rows) {
    if (isSupersededFactRow(row)) continue;
    const rowIdLower = String(row[idCol] || "").trim().toLowerCase();
    const rowEntityLower = String(row[entityCol] || "").trim().toLowerCase();
    const isMatch =
      (explicitTargetId && rowIdLower === explicitTargetId) ||
      rowEntityLower === targetEntityLower;

    if (isMatch) {
      if (statusCol) row[statusCol] = "SUPERSEDED";
      if (invalidAtCol) row[invalidAtCol] = today;
      if (supersededByCol) row[supersededByCol] = newId;
      if (confCol) row[confCol] = "[SUPERSEDED]";
      supersededFacts.push({
        factId: row[idCol],
        entity: row[entityCol],
        fact: row[factCol],
        invalidAt: today,
        supersededBy: newId,
      });
    }
  }

  const newRow = {};
  for (const c of columns) newRow[c] = "—";
  newRow[idCol] = newId;
  newRow[entityCol] = cleanEntity;
  newRow[factCol] = cleanFact;
  if (statusCol) newRow[statusCol] = "ACTIVE";
  if (validFromCol) newRow[validFromCol] = String(validFrom || today).trim();
  if (invalidAtCol) newRow[invalidAtCol] = "NULL";
  if (supersededByCol) newRow[supersededByCol] = "—";
  if (confCol) newRow[confCol] = String(confidence || "[VERIFIED]").trim();
  if (proofCol) newRow[proofCol] = String(proof || "Verified update").trim();
  if (linksCol) newRow[linksCol] = String(entityLinks || "Core Graph").trim();

  rows.push(newRow);

  const saved = saveDatabaseRows(vaultDir, factsPage.id, columns, rows);
  const commitMsg = supersededFacts.length
    ? `fact(cortex): add ${newId} (${cleanEntity}), supersede ${supersededFacts.map((s) => s.factId).join(",")}`
    : `fact(cortex): add ${newId} (${cleanEntity})`;
  const commitRes = commitFiles(vaultDir, [saved.relPath], commitMsg);

  return {
    ok: true,
    newFact: newRow,
    supersededFacts,
    commitHash: commitRes.hash,
    shortHash: commitRes.shortHash,
    commitSubject: commitRes.subject,
    gitCommitted: commitRes.committed,
    factsPage: saved.page,
    stats: saved.vault.stats,
  };
}

/**
 * Appends an episodic calibration record + permanent rule patch to episodic-ledger.md + Git commit.
 */
export function logEpisode(
  vaultDir,
  { decision, prediction, outcome, rulePatch, date } = {}
) {
  const cleanDecision = String(decision || "").trim();
  const cleanRule = String(rulePatch || "").trim();
  if (!cleanDecision || !cleanRule) {
    const err = new Error('Both "decision" and "rulePatch" are required non-empty strings.');
    err.statusCode = 400;
    throw err;
  }

  assertCleanPayload({ cleanDecision, prediction, outcome, cleanRule }, "cortex_log_episode");

  const vault = loadVault(vaultDir);
  const ledgerPage = findEpisodicLedgerPage(vault);
  if (!ledgerPage) {
    const err = new Error("episodic-ledger database page not found in vault.");
    err.statusCode = 404;
    throw err;
  }

  const columns =
    Array.isArray(ledgerPage.columns) && ledgerPage.columns.length
      ? [...ledgerPage.columns]
      : ["Date", "Bet / Episode", "Prediction", "Actual", "Permanent Rule Patch"];

  const dateCol = findColumn(columns, ["Date"]) || columns[0];
  const decisionCol = findColumn(columns, ["Bet", "Episode", "Decision", "Event"]) || columns[1];
  const predCol = findColumn(columns, ["Prediction", "Hypothesis", "Expected"]) || columns[2];
  const actualCol = findColumn(columns, ["Actual", "Outcome", "Result"]) || columns[3];
  const ruleCol = findColumn(columns, ["Rule", "Patch", "Lesson"]) || columns[4];

  const today = String(date || todayIso()).trim();
  const newRow = {};
  for (const c of columns) newRow[c] = "—";
  if (dateCol) newRow[dateCol] = today;
  if (decisionCol) newRow[decisionCol] = cleanDecision;
  if (predCol) newRow[predCol] = String(prediction || "Pending verification").trim();
  if (actualCol) newRow[actualCol] = String(outcome || "Recorded").trim();
  if (ruleCol) newRow[ruleCol] = cleanRule;

  const rows = [...(ledgerPage.rows || []), newRow];
  const saved = saveDatabaseRows(vaultDir, ledgerPage.id, columns, rows);
  const commitRes = commitFiles(
    vaultDir,
    [saved.relPath],
    `episode(cortex): log ${cleanDecision.slice(0, 60)}`
  );

  return {
    ok: true,
    episode: newRow,
    commitHash: commitRes.hash,
    shortHash: commitRes.shortHash,
    commitSubject: commitRes.subject,
    gitCommitted: commitRes.committed,
    ledgerPage: saved.page,
    stats: saved.vault.stats,
  };
}

/**
 * Closes an open loop strictly if concrete closureProof (>=8 chars) is provided.
 */
export function closeLoop(vaultDir, { loopId, closureProof } = {}) {
  const cleanLoopId = String(loopId || "").trim();
  const cleanProof = String(closureProof || "").trim();

  if (!cleanLoopId) {
    const err = new Error('"loopId" is required.');
    err.statusCode = 400;
    throw err;
  }
  if (cleanProof.length < 8 || /^(done|ok|yes|fixed|closed|vibes|finished)\.?$/i.test(cleanProof)) {
    const err = new Error(
      'Closure rejected: HyperCortex never closes loops on vibes. Provide concrete, verifiable closureProof (>= 8 characters, e.g. receipt ID, PR link, or confirmation timestamp).'
    );
    err.statusCode = 400;
    throw err;
  }

  assertCleanPayload({ cleanLoopId, cleanProof }, "cortex_close_loop");

  const vault = loadVault(vaultDir);
  const loopsPage = findOpenLoopsPage(vault);
  if (!loopsPage) {
    const err = new Error("open-loops database page not found in vault.");
    err.statusCode = 404;
    throw err;
  }

  const columns = [...(loopsPage.columns || [])];
  const idCol = findColumn(columns, ["Loop_ID", "Loop ID", "ID"]) || columns[0];
  const stateCol = findColumn(columns, ["State", "Status"]) || columns[4];
  const proofCol = findColumn(columns, ["Closure_Proof", "Closure Proof", "Proof"]) || columns[5];

  const rows = (loopsPage.rows || []).map((r) => ({ ...r }));
  const targetIdx = rows.findIndex(
    (r) => String(r[idCol] || "").trim().toLowerCase() === cleanLoopId.toLowerCase()
  );
  if (targetIdx === -1) {
    const err = new Error(`Open loop "${cleanLoopId}" not found.`);
    err.statusCode = 404;
    throw err;
  }

  const today = todayIso();
  if (stateCol) rows[targetIdx][stateCol] = `✅ Closed (${today})`;
  if (proofCol) rows[targetIdx][proofCol] = `[VERIFIED ${today}] ${cleanProof}`;

  const saved = saveDatabaseRows(vaultDir, loopsPage.id, columns, rows);
  const commitRes = commitFiles(
    vaultDir,
    [saved.relPath],
    `loop(cortex): close ${rows[targetIdx][idCol]} with proof`
  );

  return {
    ok: true,
    loopId: rows[targetIdx][idCol],
    closedRow: rows[targetIdx],
    commitHash: commitRes.hash,
    shortHash: commitRes.shortHash,
    commitSubject: commitRes.subject,
    gitCommitted: commitRes.committed,
    loopsPage: saved.page,
    stats: saved.vault.stats,
  };
}

/**
 * Letta-Style Offline Sleep-Time Consolidation Cycle:
 *   1. Sweeps semantic-facts.md for duplicate ACTIVE entity conflicts and auto-supersedes older rows
 *   2. Verifies L0 Core RAM token cap (<= l0TokenCap)
 *   3. Audits Open Loops for P0 / overdue items
 *   4. Runs full PII & Air-Gap Firewall audit
 *   5. Records consolidation checkpoint in episodic-ledger.md + atomic Git commit
 */
export function runSleepConsolidation(vaultDir) {
  const today = todayIso();
  const timestamp = new Date().toISOString();
  let vault = loadVault(vaultDir);
  const touchedRelPaths = [];

  // Stage 1: Sweep duplicate ACTIVE entity conflicts in semantic-facts.md
  const factsPage = findSemanticFactsPage(vault);
  const sweptDetails = [];

  if (factsPage && Array.isArray(factsPage.rows) && factsPage.rows.length > 0) {
    const cols = [...factsPage.columns];
    const idCol = findColumn(cols, ["Fact_ID", "Fact ID", "ID"]) || cols[0];
    const entityCol = findColumn(cols, ["Entity"]) || "Entity";
    const statusCol = findColumn(cols, ["Status"]);
    const validFromCol = findColumn(cols, ["Valid_From", "Valid From"]);
    const invalidAtCol = findColumn(cols, ["Invalid_At", "Invalid At"]);
    const supersededByCol = findColumn(cols, ["Superseded_By", "Superseded By"]);
    const confCol = findColumn(cols, ["Confidence"]);

    const rows = factsPage.rows.map((r) => ({ ...r }));
    const activeByEntity = new Map();

    rows.forEach((row, idx) => {
      if (isSupersededFactRow(row)) return;
      const key = String(row[entityCol] || "").trim().toLowerCase();
      if (!key) return;
      if (!activeByEntity.has(key)) activeByEntity.set(key, []);
      activeByEntity.get(key).push({ row, idx });
    });

    for (const [, group] of activeByEntity.entries()) {
      if (group.length <= 1) continue;
      // Keep the newest row (by Valid_From descending, tie-breaking by later table index)
      group.sort((a, b) => {
        const da = String(a.row[validFromCol] || "");
        const db = String(b.row[validFromCol] || "");
        if (da !== db) return da.localeCompare(db);
        return a.idx - b.idx;
      });
      const winner = group[group.length - 1];
      const winnerId = winner.row[idCol];
      for (let i = 0; i < group.length - 1; i++) {
        const loser = group[i].row;
        if (statusCol) loser[statusCol] = "SUPERSEDED";
        if (invalidAtCol) loser[invalidAtCol] = today;
        if (supersededByCol) loser[supersededByCol] = winnerId;
        if (confCol) loser[confCol] = "[SUPERSEDED]";
        sweptDetails.push({
          supersededId: loser[idCol],
          entity: loser[entityCol],
          keptId: winnerId,
        });
      }
    }

    if (sweptDetails.length > 0) {
      const savedFacts = saveDatabaseRows(vaultDir, factsPage.id, cols, rows);
      touchedRelPaths.push(savedFacts.relPath);
      vault = savedFacts.vault;
    }
  }

  // Stage 2 & 3: L0 Core RAM check + Open Loops Watchdog
  const loopsPage = findOpenLoopsPage(vault);
  let openLoopsCount = 0;
  let p0LoopsCount = 0;
  const openLoopsSummary = [];

  if (loopsPage && Array.isArray(loopsPage.rows)) {
    const idCol = findColumn(loopsPage.columns, ["Loop_ID", "Loop ID", "ID"]) || loopsPage.columns[0];
    const stateCol = findColumn(loopsPage.columns, ["State", "Status"]);
    const deadlineCol = findColumn(loopsPage.columns, ["Deadline", "Due"]);
    const commitCol = findColumn(loopsPage.columns, ["Commitment", "Action", "Loop"]) || loopsPage.columns[1];

    for (const r of loopsPage.rows) {
      const st = String(stateCol ? r[stateCol] : "").toLowerCase();
      if (st.includes("closed") || st.includes("done")) continue;
      openLoopsCount += 1;
      if (/p0|🚨|🔴|critical/i.test(st)) p0LoopsCount += 1;
      openLoopsSummary.push({
        loopId: r[idCol],
        commitment: r[commitCol],
        deadline: deadlineCol ? r[deadlineCol] : "—",
        state: stateCol ? r[stateCol] : "Open",
      });
    }
  }

  // Stage 4: Full Air-Gap & PII Firewall Audit
  const audit = auditVaultDirectory(vaultDir, vault);

  // Stage 5: Log consolidation checkpoint in episodic-ledger.md
  const ledgerPage = findEpisodicLedgerPage(vault);
  if (ledgerPage && Array.isArray(ledgerPage.columns)) {
    const cols = [...ledgerPage.columns];
    const dateCol = findColumn(cols, ["Date"]) || cols[0];
    const decisionCol = findColumn(cols, ["Bet", "Episode", "Decision", "Event"]) || cols[1];
    const predCol = findColumn(cols, ["Prediction", "Hypothesis", "Expected"]) || cols[2];
    const actualCol = findColumn(cols, ["Actual", "Outcome", "Result"]) || cols[3];
    const ruleCol = findColumn(cols, ["Rule", "Patch", "Lesson"]) || cols[4];

    const checkpointRow = {};
    for (const c of cols) checkpointRow[c] = "—";
    if (dateCol) checkpointRow[dateCol] = today;
    if (decisionCol) checkpointRow[decisionCol] = `Sleep-Time Consolidation (${timestamp.slice(11, 19)}Z)`;
    if (predCol) checkpointRow[predCol] = `Keep L0 <= ${vault.stats.l0TokenCap} tok & 0 conflicts`;
    if (actualCol) {
      checkpointRow[actualCol] = `L0=${vault.stats.l0Tokens} tok, swept=${sweptDetails.length} conflicts, openLoops=${openLoopsCount}, piiFindings=${audit.findings.length}`;
    }
    if (ruleCol) {
      checkpointRow[ruleCol] = audit.ok
        ? "Vault healthy — zero contradictions, zero secret leaks, L0 within cap"
        : "Review flagged L0/PII/conflict warnings before next boot";
    }

    const updatedRows = [...(ledgerPage.rows || []), checkpointRow];
    const savedLedger = saveDatabaseRows(vaultDir, ledgerPage.id, cols, updatedRows);
    touchedRelPaths.push(savedLedger.relPath);
    vault = savedLedger.vault;
  }

  const commitRes = isGitRepo(vaultDir)
    ? commitFiles(vaultDir, touchedRelPaths, `sleep(cortex): ${today} consolidation`)
    : { committed: false, hash: null, shortHash: null, subject: null, note: "Git repo not initialized" };

  const recommendations = [];
  if (!vault.stats.l0WithinCap) {
    recommendations.push(
      `Compact L0 Core RAM from ${vault.stats.l0Tokens} tokens down to <= ${vault.stats.l0TokenCap} tokens.`
    );
  }
  if (p0LoopsCount > 0) {
    recommendations.push(`Resolve ${p0LoopsCount} P0 open loop(s) with concrete closure proof.`);
  }
  if (!audit.clean) {
    recommendations.push(`Remediate ${audit.findings.length} PII/Secret Firewall finding(s) immediately.`);
  }
  if (recommendations.length === 0) {
    recommendations.push("Cortex optimal: L0 Core RAM within cap, 0 active contradictions, 0 PII leaks.");
  }

  return {
    ok: true,
    report: {
      timestamp,
      date: today,
      contradictionsSwept: sweptDetails.length,
      sweptDetails,
      activeFacts: vault.stats.activeFacts,
      supersededFacts: vault.stats.supersededFacts,
      l0Tokens: vault.stats.l0Tokens,
      l0TokenCap: vault.stats.l0TokenCap,
      l0WithinCap: vault.stats.l0WithinCap,
      openLoopsCount,
      p0LoopsCount,
      openLoops: openLoopsSummary.slice(0, 6),
      airGapClean: audit.clean,
      piiFindingsCount: audit.findings.length,
      recommendations,
    },
    commitHash: commitRes.hash,
    shortHash: commitRes.shortHash,
    commitSubject: commitRes.subject,
    gitCommitted: commitRes.committed,
    stats: vault.stats,
  };
}
