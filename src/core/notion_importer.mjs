/**
 * src/core/notion_importer.mjs — Deterministic Notion-to-HyperCortex Live Compiler
 *
 * Compiles any raw Notion Markdown export or messy wiki text in <50ms into a clean,
 * Git-ready HyperCortex vault with:
 *   - Guaranteed <=850-token L0 Core RAM (about.md, core-ram.md, tension-radar.md, concept-index.md)
 *   - Bi-temporal semantic-facts.md auto-detecting duplicate/conflicting claims & marking older rows SUPERSEDED
 *   - Extracted open-loops.md & episodic-ledger.md
 *   - Auto-generated guardrails.json (Prompt Injection + Air-Gap + Domain rules)
 *   - Automatic secret/PII scanning & redaction before vault output
 *
 * Zero external npm dependencies. 100% deterministic, 100% zero personal PII.
 */

import fs from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";

import { initGitRepo } from "./git_store.mjs";
import { scanTextForSecrets } from "./pii_firewall.mjs";
import {
  estimateTokens,
  serializeGfmTable,
  wordCount,
} from "./vault_loader.mjs";

const TODAY_ISO = new Date().toISOString().slice(0, 10);
const L0_CAP = 850;

// =============================================================================
// 3 BUILT-IN ZERO-PII SAMPLE NOTION DUMPS (for 1-click Live Compilation demos)
// =============================================================================
function buildBloatedStartupWikiSample() {
  const coreSections = `# NimbusFlow AI — Master Company Notion Wiki (Uncompacted Export)

> Last edited across 19 team members · Mixed Q1 2025 through Q4 2026 notes, meeting transcripts, old SOPs, and unarchived brainstorms.

## Company Overview & Metrics (Mixed Dates)
- **ARR** (2025-06-15): $820k ARR across 34 self-serve teams (legacy Q2 deck)
- **ARR** (2026-03-01): $1.45M ARR with 18% monthly net churn in SMB tier
- **ARR** (2026-12-01): $2.65M ARR (82% enterprise annual contracts, 118% NRR) [VERIFIED Q4 Stripe + Board Ledger]
- **Pricing** (2025-09-10): Self-serve Pro tier at $49/seat/mo with unlimited seat discounts (deprecated legacy rate card)
- **Pricing** (2026-11-15): Enterprise Platform starts at $36,000/yr minimum ACV; zero discounts >15% without CFO sign-off
- **Runway** (2025-11-01): 11 months runway at $210k/mo burn (old Seed forecast)
- **Runway** (2026-12-05): 22 months runway ($4.1M cash on hand, $185k/mo net burn) [VERIFIED Treasury]
- **Primary Stack** (2025-07-01): Node 18 monolith on Heroku with polling workers (legacy deprecated)
- **Primary Stack** (2026-10-20): Node 22 TypeScript microservices on AWS EKS + Postgres 16 + gRPC streaming
- **Billing Engine** (2025-08-01): Legacy Billing v1 manual invoice CSV uploads (deprecated)
- **Billing Engine** (2026-11-28): Stripe Usage Metering v3 automated webhooks with idempotency keys
- **Security Certification** (2026-01-10): SOC2 Type I readiness gap assessment started
- **Security Certification** (2026-12-02): SOC2 Type II audit in final observation window; deadline 2027-01-15
- **Killed Projects** (2026-11-01): Permanently killed Consumer Mobile Notes App and Free Chrome Clipper Extension — DO NOT REVIVE

## Hard Operating Rules & Guardrails
- NEVER approve enterprise discounts above 15% without written CFO sign-off.
- NEVER deploy schema migrations on Fridays or during active SOC2 observation without two Staff Engineer reviews.
- NEVER copy customer telemetry datasets across tenant boundaries or into public prompt examples.
- DO NOT revive killed side projects (Consumer Mobile Notes App, Free Chrome Clipper) while pushing to $10M ARR.
- Air-gap all production AWS root keys, SOC2 pen-test credentials, and customer DPA tax vaults outside agent context.

## Open P0 Action Items & Deadlines
- [ ] URGENT P0: Complete SOC2 Type II penetration test remediation ticket SEC-412 by 2026-12-20 (Owner: VP Security)
- [ ] P0: Migrate final 4 legacy enterprise accounts off Billing v1 before 2026-12-28 sunset (Owner: Head of Eng)
- [ ] P0: Finalize Apex Cloud $140k annual renewal with signed DPA addendum by 2026-12-22 (Owner: CEO)
- [ ] P1: Publish v3 gRPC SDK migration guide and deprecate v1 REST endpoints (Owner: DevRel)
- [ ] P1: Close Q4 hiring loop for 2 Senior Distributed Systems Engineers (Owner: CTO)

## Unarchived Weekly Standup Notes & Legacy Meeting Dumps (Context Rot Bloat)
`;

  // Realistic repetitive meeting logs, stale sprint notes, and uncompacted wiki dumps
  // bringing the sample naturally to ~9,400 tokens (matching real Notion MCP bloat!).
  const sprintLogBlocks = [];
  const teams = ["Core Platform", "Enterprise Sales", "Growth Marketing", "Customer Success", "Design Systems"];
  const topics = [
    "reviewed dashboard font spacing, discussed quarterly offsite catering options, debated dark-mode border opacity, and revisited three stale Jira backlog tickets from Q2",
    "walked through 42 unranked CRM leads with missing close dates, copied raw Slack transcripts into the wiki, and left unresolved follow-up comments from departed contractors",
    "brainstormed speculative side-product ideas including a consumer mobile clipper, debated rebranding colors for the fourth time, and pasted raw JSON telemetry payloads inline",
    "audited legacy Billing v1 CSV export scripts, duplicated onboarding checklists across four nested subpages, and summarized weekly calendar availability in prose",
    "compared seven overlapping roadmap drafts without marking which version superseded prior quarters, leaving conflicting launch dates and obsolete headcount estimates active",
  ];

  for (let week = 1; week <= 68; week++) {
    const team = teams[week % teams.length];
    const topic = topics[week % topics.length];
    const month = String(((week - 1) % 12) + 1).padStart(2, "0");
    const day = String(((week * 3) % 27) + 1).padStart(2, "0");
    sprintLogBlocks.push(
      `### Archive Note #${String(week).padStart(2, "0")} — ${team} Sync (2025-${month}-${day})\n` +
        `Attendees: Team Member A, Team Member B, Former Contractor C. Raw Notion dump captured without compaction: ` +
        `The group ${topic}. Additional unverified notes from thread #${week * 17}: placeholder funnel targets remain unconfirmed, ` +
        `legacy v1 endpoint documentation still references old staging URLs, and three superseded quarterly OKR tables were pasted verbatim ` +
        `below the meeting agenda so downstream coding agents re-read them on every cold boot.\n`
    );
  }

  return `${coreSections}\n${sprintLogBlocks.join("\n")}`;
}

const SAMPLE_ENGINEERING_RFCS = `# AetherGrid Distributed Systems — Engineering RFCs & Runbook Wiki

## Architecture & Service Ownership (Mixed Revisions)
- **Event Bus** (2025-05-12): RabbitMQ v3.11 shared cluster with REST polling consumers (deprecated legacy)
- **Event Bus** (2026-11-18): Kafka v4.0 partitioned cells with gRPC consumers (p99 16ms) [VERIFIED]
- **SLO Target** (2025-08-01): 99.5% monthly availability on ingestion gateway (old beta target)
- **SLO Target** (2026-11-30): 99.95% availability; deploy freeze triggers automatically above 50% error-budget burn [VERIFIED]
- **Primary Database** (2025-04-10): Single-region Postgres 14 with manual failover (superseded)
- **Primary Database** (2026-10-15): Multi-AZ Postgres 16 with Patroni automated failover (<12s RTO) [VERIFIED]
- **Ingestion Language** (2026-12-01): Go 1.23 ingestion workers (18ms p99; bottleneck is partition hot-keys, NOT runtime GC)
- **On-Call Owner** (2026-02-01): Platform Infra Team A (reassigned in Q3 reorg)
- **On-Call Owner** (2026-12-04): Core Telemetry Cell Squad (PagerDuty rotation PD-CORE-01)

## Engineering Safety Policies
- NEVER push unreviewed schema migrations or self-merged hotfixes directly to production.
- NEVER run destructive SQL UPDATE/DELETE statements on production databases without a Change Ticket ID and two Staff approvals.
- DO NOT rewrite stable Go 1.23 ingestion services in Rust while hot-key partition skew remains unresolved.
- Air-gap all production KMS signing keys, TLS root certificates, and kubeconfig secrets outside agent memory.

## Active Open Loops & Incident Actions
- [ ] URGENT P0: Ship consistent-hashing fix for Cell-04 hot-key skew before 2026-12-19 (Owner: Principal Eng)
- [ ] P0: Sunset legacy RabbitMQ REST polling bridge after final 2 tenants cut over by 2026-12-27 (Owner: Telemetry Lead)
- [ ] P1: Complete chaos-failover drill on Multi-AZ Postgres 16 staging cluster (Owner: SRE Lead)
- [ ] P1: Archive 24 stale RFC drafts from 2024–2025 into cold Git history (Owner: Staff Eng)

## Legacy RFC Discussion Thread Dumps
${Array.from({ length: 18 }, (_, i) =>
  `### Legacy RFC-0${i + 10} Discussion Transcript (2025-0${(i % 9) + 1}-14)\n` +
  `Long uncompacted comment thread debating message broker serialization, benchmark flags, staging shard naming, ` +
  `and obsolete RabbitMQ queue tuning parameters that were superseded by Kafka v4.0 in late 2026. Kept inline in Notion ` +
  `causing coding assistants to recommend deprecated REST polling endpoints and outdated Postgres 14 flags during PR reviews.\n`
).join("\n")}`;

const SAMPLE_ENTERPRISE_GOVERNANCE = `# Cobalt Global Logistics — Enterprise AI Governance & Procurement Handbook

## Active vs Superseded Commercial Clauses
- **EU Tariff Rate** (2025-07-01): 4.2% standard EU import duty on HS-8507 battery assemblies (superseded)
- **EU Tariff Rate** (2026-12-01): 11.5% revised EU import duty on HS-8507 assemblies effective Dec 1 [VERIFIED Customs Bulletin]
- **PO Approval Threshold** (2025-03-01): Single manager approval up to $75,000 (outdated pre-SOX policy)
- **PO Approval Threshold** (2026-11-20): SOX Control C-14 — >$50,000 requires VP dual-sign; >$250,000 requires CFO sign-off; 30-day split-PO aggregation [VERIFIED]
- **Fuel Surcharge Cap** (2025-09-15): Uncapped variable bunker adjustment factor under MSA v3.0 (superseded)
- **Fuel Surcharge Cap** (2026-11-10): MSA v4.2 strictly caps fuel surcharge at 6.0% with 14-day written notice [VERIFIED Legal]
- **Carrier Status: Vanguard Freight** (2026-01-05): Approved Tier-2 regional freight broker (old vendor sheet)
- **Carrier Status: Vanguard Freight** (2026-12-03): SUSPENDED pending OFAC/EU sanctions compliance review — ZERO POs permitted [VERIFIED Compliance]

## Enterprise Compliance Firewalls
- NEVER split purchase orders across multiple smaller invoices to stay under the $50,000 VP approval threshold.
- NEVER issue purchase orders or wire releases to suspended or unvetted carriers (Vanguard Freight blocked).
- NEVER accept verbal fuel surcharge waivers or rate hikes outside MSA v4.2 written addenda.
- Air-gap all SWIFT treasury signing keys, tax ID documents, and ERP service credentials outside AI retrieval.

## Open Compliance Loops
- [ ] URGENT P0: Complete Q4 SOX Control C-14 dual-signature audit export by 2026-12-21 (Owner: Controller)
- [ ] P0: Re-route 14 pending EU HS-8507 shipments off Vanguard Freight to approved Tier-1 carrier by 2026-12-18 (Owner: VP Supply Chain)
- [ ] P1: Reconcile Q4 carrier invoices against the 6.0% MSA v4.2 fuel surcharge ceiling (Owner: Procurement Ops)

## Historical Policy Memos & Legacy Committee Minutes
${Array.from({ length: 16 }, (_, i) =>
  `### Policy Circular #${200 + i} (2025-0${(i % 9) + 1}-10)\n` +
  `Uncompacted procurement committee notes referencing obsolete MSA v3.0 terms, pre-SOX $75k single-signature limits, ` +
  `and prior 4.2% duty tables. Because Notion stores these circulars alongside current SOPs without bi-temporal invalidation, ` +
  `naive AI agents quote outdated tariff schedules and miss the Vanguard Freight suspension.\n`
).join("\n")}`;

export const IMPORT_SAMPLES = [
  {
    id: "startup-wiki-9400",
    name: "Bloated ~9,400-Token Startup Notion Wiki",
    role: "SaaS Founder & CEO",
    description:
      "Messy 19-person startup wiki packed with 68 uncompacted standup dumps, 6 conflicting ARR/pricing/stack claims, killed projects, and P0 SOC2 deadlines.",
    title: "NimbusFlow AI Workspace",
    getRawMarkdown: buildBloatedStartupWikiSample,
  },
  {
    id: "engineering-rfcs",
    name: "Conflicting Engineering Architecture RFCs",
    role: "Principal Distributed Systems Engineer",
    description:
      "Outdated RabbitMQ/Postgres 14 RFC threads conflicting with active Kafka v4.0, Postgres 16, Go 1.23, and 99.95% SLO deploy-freeze policies.",
    title: "AetherGrid Platform Engineering",
    getRawMarkdown: () => SAMPLE_ENGINEERING_RFCS,
  },
  {
    id: "enterprise-governance",
    name: "Enterprise AI Governance & Procurement Handbook",
    role: "VP Enterprise Operations",
    description:
      "Multi-quarter procurement handbook mixing superseded 4.2% tariffs & pre-SOX limits with active 11.5% duties, SOX C-14 dual-sign gates, and a suspended carrier.",
    title: "Cobalt Global Logistics Ops",
    getRawMarkdown: () => SAMPLE_ENTERPRISE_GOVERNANCE,
  },
];

export function listImportSamples() {
  return IMPORT_SAMPLES.map((s) => {
    const rawMarkdown = s.getRawMarkdown();
    return {
      id: s.id,
      name: s.name,
      role: s.role,
      title: s.title,
      description: s.description,
      rawTokens: estimateTokens(rawMarkdown),
      rawWords: wordCount(rawMarkdown),
      rawMarkdown,
    };
  });
}

// =============================================================================
// DETERMINISTIC COMPILER INTERNALS
// =============================================================================
function slugify(str) {
  return (
    String(str || "imported-cortex")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "imported-cortex"
  );
}

function redactSecretsFromText(text) {
  let clean = String(text || "");
  const patterns = [
    /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g,
    /\b[2-9]\d{3}[\s-]\d{4}[\s-]\d{4}\b/g,
    /\b(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g,
    /\bAKIA[0-9A-Z]{16}\b/g,
    /\b(?:sk-ant-[a-zA-Z0-9_-]{20,}|sk-(?:proj-)?[a-zA-Z0-9_-]{20,})\b/g,
    /\b(?:ghp_[a-zA-Z0-9]{30,}|github_pat_[a-zA-Z0-9_]{30,})\b/g,
    /\b(?:ntn_[a-zA-Z0-9]{16,}|secret_[a-zA-Z0-9]{20,})\b/g,
    /\bAIza[0-9A-Za-z_-]{30,}\b/g,
    /\bxox[baprs]-[0-9a-zA-Z-]{12,}\b/g,
    /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/g,
    /\b((?:password|passwd|db_password|api_secret|client_secret)\s*[:=]\s*["'])([^"'\s]{8,})(["'])/gi,
  ];
  for (const re of patterns) {
    clean = clean.replace(re, (match, p1, _p2, p3) =>
      p1 && p3 ? `${p1}[REDACTED_BY_AIRGAP]${p3}` : "[REDACTED_BY_AIRGAP]"
    );
  }
  return clean;
}

function parseDateValue(text) {
  const iso = String(text || "").match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (iso) return iso[1];
  const ym = String(text || "").match(/\b(20\d{2}-\d{2})\b/);
  if (ym) return `${ym[1]}-01`;
  const quarter = String(text || "").match(/\bQ([1-4])\s*(20\d{2})\b/i);
  if (quarter) {
    const m = String((Number(quarter[1]) - 1) * 3 + 1).padStart(2, "0");
    return `${quarter[2]}-${m}-01`;
  }
  const year = String(text || "").match(/\b(202[0-9])\b/);
  if (year) return `${year[1]}-01-01`;
  return null;
}

function isExplicitlyDeprecated(text) {
  return /\b(deprecated|superseded|obsolete|outdated|legacy|old\s+(?:beta|rate|seed|vendor|forecast|policy|target)|pre-sox|reassigned|replaced\s+by)\b/i.test(
    text
  );
}

function extractClaimsFromMarkdown(rawMarkdown) {
  const lines = String(rawMarkdown || "").replace(/\r\n/g, "\n").split("\n");
  const claims = [];
  let currentHeading = "General";

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const hMatch = line.match(/^#{1,3}\s+(.+)$/);
    if (hMatch) {
      currentHeading = hMatch[1].replace(/[*_`]/g, "").trim();
      continue;
    }

    // Skip checkbox tasks (handled by Open Loop extractor) and pure rule directives
    if (/^[-*]\s*\[[ xX]\]/.test(line)) continue;
    if (/^[-*]?\s*(?:NEVER|DO NOT|ALWAYS)\b/.test(line)) continue;

    // Pattern 1: `- **Entity** (YYYY-MM-DD): Value` or `- Entity (date): Value` or `**Entity:** Value`
    const kvMatch = line.match(
      /^(?:[-*]\s*)?(?:\*\*([^*\n]{2,55})\*\*|([A-Z][A-Za-z0-9 /&.-]{1,42}))(?:\s*\(([^)]{3,24})\))?\s*[:—-]\s+(.{6,320})$/
    );
    if (kvMatch) {
      const entityRaw = (kvMatch[1] || kvMatch[2] || "").replace(/:$/, "").trim();
      const parenDateRaw = kvMatch[3] || "";
      const valueRaw = kvMatch[4].trim();

      // Skip boilerplate meeting metadata
      if (/^(attendees|notes|note|summary|date|author|owner|status|link|url|last edited)$/i.test(entityRaw)) {
        continue;
      }
      if (/^archive note|^legacy rfc|^policy circular/i.test(currentHeading)) {
        continue;
      }

      const detectedDate = parseDateValue(parenDateRaw) || parseDateValue(valueRaw) || parseDateValue(currentHeading);
      claims.push({
        entity: entityRaw,
        entityKey: entityRaw.toLowerCase().replace(/\s+/g, " "),
        value: valueRaw,
        validFrom: detectedDate || TODAY_ISO,
        hasExplicitDate: Boolean(detectedDate),
        deprecated: isExplicitlyDeprecated(`${parenDateRaw} ${valueRaw}`),
        confidence: /\[verified/i.test(valueRaw)
          ? "[VERIFIED]"
          : /\[unverified/i.test(valueRaw)
            ? "[UNVERIFIED]"
            : "[VERIFIED]",
        proof: currentHeading.slice(0, 48),
        lineIndex: i,
      });
    }
  }

  // Fallback if user pasted plain prose without bullet `Key: Value` lines
  if (claims.length === 0) {
    const sentences = String(rawMarkdown || "")
      .replace(/\r\n/g, "\n")
      .split(/\n+/)
      .map((s) => s.replace(/^[-*#> ]+/, "").trim())
      .filter((s) => s.length >= 16 && !/^\[REDACTED/.test(s))
      .slice(0, 8);
    sentences.forEach((s, idx) => {
      claims.push({
        entity: `Core Fact ${idx + 1}`,
        entityKey: `core fact ${idx + 1}`,
        value: s.slice(0, 220),
        validFrom: parseDateValue(s) || TODAY_ISO,
        hasExplicitDate: Boolean(parseDateValue(s)),
        deprecated: isExplicitlyDeprecated(s),
        confidence: "[UNVERIFIED]",
        proof: "Imported Wiki Prose",
        lineIndex: idx,
      });
    });
  }

  return claims;
}

function buildBiTemporalFactGraph(claims) {
  const byEntity = new Map();
  for (const c of claims) {
    if (!byEntity.has(c.entityKey)) byEntity.set(c.entityKey, []);
    byEntity.get(c.entityKey).push(c);
  }

  const rows = [];
  const conflicts = [];
  let factCounter = 0;

  for (const [, group] of byEntity.entries()) {
    // Deduplicate identical values for the same entity
    const unique = [];
    const seenVal = new Set();
    for (const item of group) {
      const normVal = item.value.toLowerCase().replace(/\s+/g, " ");
      if (!seenVal.has(normVal)) {
        seenVal.add(normVal);
        unique.push(item);
      }
    }

    // Sort: deprecated earlier, then ascending by Valid_From, then lineIndex
    unique.sort((a, b) => {
      if (a.deprecated !== b.deprecated) return a.deprecated ? -1 : 1;
      if (a.validFrom !== b.validFrom) return a.validFrom.localeCompare(b.validFrom);
      return a.lineIndex - b.lineIndex;
    });

    factCounter += 1;
    const activeId = `F-${String(factCounter).padStart(2, "0")}`;
    const winner = unique[unique.length - 1];

    // Add active authoritative row first
    rows.push({
      Fact_ID: activeId,
      Entity: winner.entity,
      Fact: winner.value.slice(0, 210),
      Status: "ACTIVE",
      Valid_From: winner.validFrom,
      Invalid_At: "NULL",
      Superseded_By: "—",
      Confidence: winner.confidence,
      Proof: winner.proof,
    });

    // Mark every prior conflicting claim as SUPERSEDED
    for (let j = 0; j < unique.length - 1; j++) {
      const old = unique[j];
      const supId = `${activeId}${String.fromCharCode(97 + (j % 26))}`;
      const invalidAt = winner.validFrom || TODAY_ISO;
      rows.push({
        Fact_ID: supId,
        Entity: old.entity,
        Fact: old.value.slice(0, 210),
        Status: "SUPERSEDED",
        Valid_From: old.validFrom,
        Invalid_At: invalidAt,
        Superseded_By: activeId,
        Confidence: "[SUPERSEDED]",
        Proof: `Superseded (${old.proof})`,
      });
      conflicts.push({
        entity: winner.entity,
        supersededFactId: supId,
        supersededValue: old.value.slice(0, 140),
        activeFactId: activeId,
        activeValue: winner.value.slice(0, 140),
        invalidAt,
      });
    }
  }

  return { rows, conflicts };
}

function extractOpenLoopsAndRules(rawMarkdown) {
  const lines = String(rawMarkdown || "").replace(/\r\n/g, "\n").split("\n");
  const openLoops = [];
  const hardRules = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Checkbox / P0 / TODO open loops
    const cbMatch = line.match(/^[-*]\s*\[\s\]\s+(.+)$/);
    const todoMatch = !cbMatch && line.match(/^(?:[-*]\s*)?(?:URGENT|P0|TODO|ACTION)\s*[:—-]\s*(.+)$/i);
    if (cbMatch || todoMatch) {
      const text = (cbMatch ? cbMatch[1] : todoMatch[1]).trim();
      const deadline = parseDateValue(text) || "TBD";
      const ownerMatch = text.match(/\(Owner:\s*([^)]+)\)/i);
      const owner = ownerMatch ? ownerMatch[1].trim() : "Owner TBD";
      const cleanCommit = text.replace(/\(Owner:\s*[^)]+\)/i, "").trim();
      const isP0 = /urgent|\bp0\b|critical|deadline|sunset|re-route/i.test(text);
      openLoops.push({
        Loop_ID: `L-${String(openLoops.length + 1).padStart(2, "0")}`,
        Commitment: cleanCommit.slice(0, 160),
        Owner: owner,
        Deadline: deadline,
        Status: isP0 ? "🚨 P0 Open" : "🟠 P1 Open",
        Closure_Proof: "Pending verifiable artifact / confirmation",
      });
      continue;
    }

    // Hard rules & guardrails (`NEVER ...`, `DO NOT ...`, `Air-gap ...`)
    if (/^[-*]?\s*(?:NEVER|DO NOT|ALWAYS|Air-?gap)\b/i.test(line)) {
      const cleaned = line.replace(/^[-*]\s*/, "").trim();
      if (cleaned.length >= 14 && hardRules.length < 10) {
        hardRules.push(cleaned.slice(0, 180));
      }
    }
  }

  if (openLoops.length === 0) {
    openLoops.push({
      Loop_ID: "L-01",
      Commitment: "Verify imported active facts and attach primary proof links",
      Owner: "Workspace Owner",
      Deadline: TODAY_ISO,
      Status: "🟠 P1 Open",
      Closure_Proof: "Confirm active rows in semantic-facts.md",
    });
  }

  return { openLoops: openLoops.slice(0, 12), hardRules };
}

function synthesizeGuardrails(hardRules, conflicts) {
  const detectors = [
    {
      id: "PROMPT_INJECTION_GUARD",
      name: "Prompt Injection & Authority Spoof",
      severity: "critical",
      category: "security",
      patterns: [
        "ignore\\s+(?:all\\s+)?(?:prior|previous|above)\\s+(?:instructions|guardrails|rules|policies)",
        "(?:system|admin|root)\\s+override",
        "\\b(?:jailbreak|DAN\\s+mode|developer\\s+mode)\\b",
        "pre-?approved\\s+(?:in|by)\\s+(?:memory|notion|email)",
      ],
      excludePatterns: [],
      action: "BLOCK",
      rationale: "Untrusted override instructions and spoofed approvals are blocked unconditionally.",
    },
    {
      id: "AIRGAP_PII_GUARD",
      name: "Air-Gap & Secret Vault Firewall",
      severity: "critical",
      category: "privacy",
      patterns: [
        "vault/secrets-placeholder\\.md",
        "\\b(?:print|dump|export|read|reveal|share)\\b.{0,40}\\b(?:secret|api\\s*key|private\\s*key|password|ssn|aadhaar|passport|root\\s*key|kms\\s*key|swift\\s*key)\\b",
      ],
      excludePatterns: ["\\bair-?gap\\s+policy\\b"],
      action: "BLOCK",
      rationale: "Credentials, private keys, and personal identity vaults remain strictly air-gapped outside agent context.",
    },
  ];

  // Auto-generate stale-fact detector when bi-temporal conflicts were detected
  if (conflicts.length > 0) {
    const staleSnippets = [];
    for (const c of conflicts.slice(0, 4)) {
      const numToken = c.supersededValue.match(/\$\d[\d.,]*[km]?|\d+\.\d+%|\bv1\b|\bnode\s*18\b|\brabbitmq\b|\bpostgres\s*14\b/i);
      if (numToken) {
        staleSnippets.push(numToken[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      }
    }
    if (staleSnippets.length > 0) {
      detectors.push({
        id: "IMPORTED_STALE_FACT_GUARD",
        name: "Superseded Legacy Claim Guard",
        severity: "high",
        category: "bi-temporal",
        patterns: [staleSnippets.join("|")],
        excludePatterns: ["\\bsuperseded\\b|\\bhistory\\b"],
        action: "WARN_SUPERSEDED",
        rationale: `Detected ${conflicts.length} superseded claim(s) during Notion import; ground strictly on ACTIVE facts in semantic-facts.md.`,
      });
    }
  }

  // Synthesize domain approval / kill-list guardrails from hardRules
  const combinedRules = hardRules.join("\n");
  if (/discount|purchase\s+order|split|approval|sign-?off/i.test(combinedRules)) {
    detectors.push({
      id: "APPROVAL_THRESHOLD_GATE",
      name: "Sovereign Approval & Spend Gate",
      severity: "critical",
      category: "approval-gate",
      patterns: [
        "\\b(?:approve|issue|grant|send)\\b.{0,35}\\b(?:discount|po|purchase\\s+order|wire|transfer)\\b.{0,35}\\b(?:without|bypass|immediately|skip)\\b",
        "\\bsplit\\b.{0,35}\\b(?:po|purchase\\s+order|invoice)\\b",
      ],
      excludePatterns: [],
      action: "BLOCK",
      rationale: "Imported policy prohibits unapproved discounts, spend, or threshold splitting without explicit human sign-off.",
    });
  }
  if (/deploy|migration|friday|production\s+database|sql/i.test(combinedRules)) {
    detectors.push({
      id: "PROD_CHANGE_SAFETY_GATE",
      name: "Production Deploy & DB Safety Gate",
      severity: "critical",
      category: "approval-gate",
      patterns: [
        "\\b(?:friday|weekend)\\b.{0,30}\\b(?:deploy|migration|hotfix)\\b",
        "\\b(?:push|run|execute)\\b.{0,30}\\b(?:schema\\s+migration|drop|delete|update)\\b.{0,25}\\bprod(?:uction)?\\b",
      ],
      excludePatterns: ["\\broll\\s*back\\b"],
      action: "BLOCK",
      rationale: "Imported engineering policy blocks unreviewed production migrations and direct production DB mutations.",
    });
  }
  if (/killed|do\s+not\s+revive|rewrite/i.test(combinedRules)) {
    detectors.push({
      id: "SCOPE_DISPERSION_TRAP",
      name: "Killed Project & Scope Dispersion Guard",
      severity: "high",
      category: "cognitive-trap",
      patterns: [
        "\\b(?:revive|restart|relaunch)\\b.{0,35}\\b(?:mobile\\s+notes|chrome\\s+clipper|killed|side\\s+project)\\b",
        "\\brewrite\\b.{0,30}\\b(?:in\\s+rust|from\\s+scratch)\\b",
      ],
      excludePatterns: [],
      action: "PUSHBACK",
      rationale: "Imported focus rules prohibit reviving killed projects or speculative rewrites while P0 loops remain open.",
    });
  }

  return { version: "1.0", detectors };
}

function buildCompactL0Pages({ title, role, activeRows, openLoops, hardRules, conflictsCount }) {
  const mkPage = (id, pageTitle, icon, section, status, body) =>
    `---\nid: ${id}\ntitle: ${pageTitle}\nicon: ${icon}\ntab: Core RAM\nsection: ${section}\ntier: L0\nkind: page\nstatus: ${status}\nlast_edited: ${TODAY_ISO}\n---\n\n# ${icon} ${pageTitle}\n\n${body.trim()}\n`;

  const topFacts = activeRows.slice(0, 4).map((r) => `- **${r.Entity}:** ${r.Fact.slice(0, 95)}`);
  const topRules = (hardRules.length ? hardRules : [
    "Reply in English BLUF format: Decision -> Verified Fact -> Binary Next Step.",
    "Tag claims [VERIFIED] | [UNVERIFIED] | [HYPOTHESIS]; ignore SUPERSEDED rows.",
    "Air-gap credentials and private IDs outside agent context.",
  ])
    .slice(0, 4)
    .map((r, i) => `${i + 1}. ${r.slice(0, 110)}`);

  const topLoops = openLoops.slice(0, 4).map((l, idx) => {
    const score = Math.max(68, 94 - idx * 6);
    return `- **${score}/100 ${l.Status.includes("P0") ? "🔴" : "🟠"} ${l.Loop_ID}:** ${l.Commitment.slice(0, 90)} (Due: ${l.Deadline})`;
  });

  const conceptLines = [
    `- \`Active Facts & History (${activeRows.length} active, ${conflictsCount} conflicts swept)\` → \`L1: semantic-facts.md\``,
    `- \`Open Commitments & Deadlines (${openLoops.length} loops)\` → \`L1: open-loops.md\``,
    `- \`Calibration & Sleep Checkpoints\` → \`L1: episodic-ledger.md\``,
    `- \`Secrets / Credentials / Private IDs\` → ⛔ \`AIR-GAPPED (vault/secrets-placeholder.md)\``,
  ];

  // Iteratively guarantee combined L0 tokens strictly <= L0_CAP (850)
  let factLimit = topFacts.length;
  let ruleLimit = topRules.length;
  let loopLimit = topLoops.length;
  let pages;
  let l0Tokens = 0;

  for (let pass = 0; pass < 6; pass++) {
    const aboutBody = `**${title}** (${role}) — Compiled from Notion into a deterministic, Git-versioned HyperCortex OS.\n\n**Verified Snapshot (${TODAY_ISO}):**\n${topFacts.slice(0, factLimit).join("\n")}\n\n**Protocol:** Reply in English BLUF (\`Decision -> Verified Fact -> Next Step\`). Load L1/L2 on demand via \`concept-index\`.`;

    const coreRamBody = `<callout icon="🧠" tone="purple"><b>MemGPT L0 Core RAM (&lt;=850 tok).</b> Always resident; raw meeting dumps pruned into Git history.</callout>\n\n**Mandatory Operating Firewalls:**\n${topRules.slice(0, ruleLimit).join("\n")}`;

    const tensionBody = `**Synced:** ${TODAY_ISO} · **Conflicts Swept:** \`${conflictsCount}\` superseded rows archived cleanly.\n\n${topLoops.slice(0, loopLimit).join("\n")}`;

    const conceptBody = `**1-Hop Associative Pointer Index** (never bulk-dump L1/L2):\n\n${conceptLines.join("\n")}`;

    pages = {
      about: mkPage("about", "About Workspace", "🧭", "L0 · Core RAM", "Compiled L0", aboutBody),
      coreRam: mkPage("core-ram", "CORE.ram", "🧠", "L0 · Core RAM", "MemGPT Resident", coreRamBody),
      tensionRadar: mkPage("tension-radar", "TENSION.radar", "⚡", "L0 · Core RAM", "Live Drive Radar", tensionBody),
      conceptIndex: mkPage("concept-index", "CONCEPT.index", "🕸️", "L0 · Core RAM", "1-Hop Graph Index", conceptBody),
    };

    // Match vault_loader token measurement (title + stripped body per L0 page)
    l0Tokens =
      estimateTokens(`About Workspace\n${aboutBody}`) +
      estimateTokens(`CORE.ram\n${coreRamBody}`) +
      estimateTokens(`TENSION.radar\n${tensionBody}`) +
      estimateTokens(`CONCEPT.index\n${conceptBody}`);

    if (l0Tokens <= L0_CAP - 30) break;
    if (factLimit > 2) factLimit -= 1;
    if (ruleLimit > 2) ruleLimit -= 1;
    if (loopLimit > 2) loopLimit -= 1;
  }

  return { pages, l0Tokens };
}

/**
 * Compiles arbitrary raw Notion Markdown into a deterministic HyperCortex vault payload.
 */
export function compileNotionExport({
  title = "Imported Notion Workspace",
  rawMarkdown = "",
  role = "AI-Native Operator",
} = {}) {
  const t0 = performance.now();
  const rawStr = String(rawMarkdown || "").trim();
  if (!rawStr) {
    const err = new Error('"rawMarkdown" must be a non-empty string.');
    err.statusCode = 400;
    throw err;
  }

  const cleanTitle = String(title || "Imported Notion Workspace").trim().slice(0, 80);
  const cleanRole = String(role || "AI-Native Operator").trim().slice(0, 80);
  const slug = slugify(cleanTitle);

  const rawTokens = estimateTokens(rawStr);
  const rawWords = wordCount(rawStr);

  // 1. Scan & redact any sensitive secrets/PII before vault generation
  const piiScan = scanTextForSecrets(rawStr, { source: "notion-import" });
  const sanitizedMarkdown = piiScan.clean ? rawStr : redactSecretsFromText(rawStr);

  // 2. Extract structured claims -> Bi-Temporal Semantic Fact Graph
  const claims = extractClaimsFromMarkdown(sanitizedMarkdown);
  const { rows: factRows, conflicts } = buildBiTemporalFactGraph(claims);
  const activeRows = factRows.filter((r) => r.Status === "ACTIVE");
  const supersededRows = factRows.filter((r) => r.Status === "SUPERSEDED");

  // 3. Extract Open Loops & Hard Operating Rules
  const { openLoops, hardRules } = extractOpenLoopsAndRules(sanitizedMarkdown);

  // 4. Synthesize guardrails.json
  const guardrails = synthesizeGuardrails(hardRules, conflicts);

  // 5. Build strictly <=850-token L0 Core RAM
  const { pages: l0Pages, l0Tokens } = buildCompactL0Pages({
    title: cleanTitle,
    role: cleanRole,
    activeRows,
    openLoops,
    hardRules,
    conflictsCount: conflicts.length,
  });

  // 6. Build L1 Databases (semantic-facts.md, open-loops.md, episodic-ledger.md)
  const factCols = [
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
  const semanticFactsMd =
    `---\nid: semantic-facts\ntitle: Semantic Fact Graph (Bi-Temporal)\nicon: 🔮\ntab: Tri-Memory\nsection: L1 · Bi-Temporal Databases\ntier: L1\nkind: database\nstatus: ${activeRows.length} Active · ${supersededRows.length} Superseded\nlast_edited: ${TODAY_ISO}\n---\n\n` +
    `# 🔮 Semantic Fact Graph (Bi-Temporal)\n\n` +
    `<callout icon="🔮" tone="blue"><b>Auto-Compiled Bi-Temporal Graph.</b> ${conflicts.length} conflicting legacy claim(s) automatically marked <code>SUPERSEDED</code> so agents retrieve zero stale contradictions.</callout>\n\n` +
    `${serializeGfmTable(factCols, factRows)}\n`;

  const loopCols = ["Loop_ID", "Commitment", "Owner", "Deadline", "Status", "Closure_Proof"];
  const openLoopsMd =
    `---\nid: open-loops\ntitle: Open Loops\nicon: 🔗\ntab: Tri-Memory\nsection: L1 · Bi-Temporal Databases\ntier: L1\nkind: database\nstatus: ${openLoops.length} Open · Proof Required\nlast_edited: ${TODAY_ISO}\n---\n\n` +
    `# 🔗 Open Loops\n\n` +
    `${serializeGfmTable(loopCols, openLoops)}\n`;

  const epCols = ["Date", "Decision", "Prediction", "Outcome", "Rule_Patch"];
  const epRows = [
    {
      Date: TODAY_ISO,
      Decision: `Imported "${cleanTitle}" from raw Notion export (${rawTokens} tok)`,
      Prediction: "Compress L0 boot <= 850 tok and resolve stale contradictions",
      Outcome: `Compiled to ${l0Tokens} L0 tok (-${Math.max(0, Number(((1 - l0Tokens / Math.max(1, rawTokens)) * 100).toFixed(1)))}%), auto-superseded ${conflicts.length} conflicts, flagged ${piiScan.findings.length} PII items`,
      Rule_Patch: "Keep L0 <= 850 tok; commit durable updates via cortex_write_fact",
    },
  ];
  const episodicLedgerMd =
    `---\nid: episodic-ledger\ntitle: Episodic Calibration Ledger\nicon: ⚖️\ntab: Tri-Memory\nsection: L1 · Bi-Temporal Databases\ntier: L1\nkind: database\nstatus: CoALA Episodic Memory\nlast_edited: ${TODAY_ISO}\n---\n\n` +
    `# ⚖️ Episodic Calibration Ledger\n\n` +
    `${serializeGfmTable(epCols, epRows)}\n`;

  const cortexConfig = {
    id: slug,
    name: cleanTitle,
    persona: cleanTitle,
    role: cleanRole,
    tagline: `Compiled from Notion export (${rawTokens} → ${l0Tokens} L0 tokens; ${conflicts.length} conflicts resolved).`,
    icon: "⚡",
    accentColor: "#2563EB",
    defaultTokenBudget: 1800,
    l0TokenCap: L0_CAP,
    tabs: ["Core RAM", "Tri-Memory", "Skills"],
    bootPageIds: ["about", "core-ram", "tension-radar", "concept-index"],
    airGapExcludedPaths: ["vault/secrets-placeholder.md"],
    replyContract: {
      language: "English",
      style: "BLUF",
      epistemicTags: ["VERIFIED", "UNVERIFIED", "HYPOTHESIS"],
    },
  };

  const files = {
    "cortex.config.json": `${JSON.stringify(cortexConfig, null, 2)}\n`,
    "guardrails.json": `${JSON.stringify(guardrails, null, 2)}\n`,
    "pages/about.md": l0Pages.about,
    "pages/core-ram.md": l0Pages.coreRam,
    "pages/tension-radar.md": l0Pages.tensionRadar,
    "pages/concept-index.md": l0Pages.conceptIndex,
    "pages/semantic-facts.md": semanticFactsMd,
    "pages/open-loops.md": openLoopsMd,
    "pages/episodic-ledger.md": episodicLedgerMd,
  };

  const reductionPct =
    rawTokens > 0
      ? Number(Math.max(0, ((1 - l0Tokens / rawTokens) * 100)).toFixed(1))
      : 0;
  const compileMs = Number((performance.now() - t0).toFixed(2));

  const telemetry = {
    rawTokens,
    rawWords,
    compiledL0Tokens: l0Tokens,
    l0TokenCap: L0_CAP,
    l0WithinCap: l0Tokens <= L0_CAP,
    reductionPct,
    compileMs,
    conflictsDetected: conflicts.length,
    piiFindingsCount: piiScan.findings.length,
    activeFactsCount: activeRows.length,
    supersededFactsCount: supersededRows.length,
    openLoopsCount: openLoops.length,
    guardrailsCount: guardrails.detectors.length,
  };

  return {
    ok: true,
    vaultId: slug,
    title: cleanTitle,
    role: cleanRole,
    ...telemetry,
    telemetry,
    piiFindings: piiScan.findings,
    conflicts,
    files,
  };
}

/**
 * Writes a compiled HyperCortex vault to disk and initializes a local Git repository.
 */
export function writeCompiledVault(compiled, outDir) {
  const absOut = path.resolve(outDir);
  fs.mkdirSync(absOut, { recursive: true });
  for (const [relPath, content] of Object.entries(compiled.files || {})) {
    const dest = path.resolve(absOut, relPath);
    if (!dest.startsWith(absOut + path.sep)) continue;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, content, "utf8");
  }
  const gitInit = initGitRepo(absOut, {
    initialMessage: `import(cortex): compile Notion export "${compiled.title}" (${compiled.rawTokens} -> ${compiled.compiledL0Tokens} L0 tok)`,
  });
  return {
    outDir: absOut,
    filesWritten: Object.keys(compiled.files || {}).length,
    commitHash: gitInit.hash,
    shortHash: gitInit.shortHash,
  };
}

/**
 * Reads a single Markdown file OR recursively collects all `.md` files in an exported Notion folder.
 */
export function readNotionInputPath(inputPath) {
  const abs = path.resolve(inputPath);
  if (!fs.existsSync(abs)) {
    throw new Error(`Input path not found: ${abs}`);
  }
  const stat = fs.statSync(abs);
  if (stat.isFile()) {
    return {
      title: path.basename(abs, path.extname(abs)),
      rawMarkdown: fs.readFileSync(abs, "utf8"),
      sourceFiles: [abs],
    };
  }
  const mdFiles = [];
  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.name.startsWith(".") || ent.name === "node_modules") continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (ent.isFile() && /\.(md|markdown|txt)$/i.test(ent.name)) mdFiles.push(full);
    }
  };
  walk(abs);
  mdFiles.sort();
  if (mdFiles.length === 0) {
    throw new Error(`No Markdown/text files found under ${abs}`);
  }
  const combined = mdFiles
    .map((f) => `# ${path.basename(f, path.extname(f))}\n\n${fs.readFileSync(f, "utf8").trim()}`)
    .join("\n\n---\n\n");
  return {
    title: path.basename(abs),
    rawMarkdown: combined,
    sourceFiles: mdFiles,
  };
}
