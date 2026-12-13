/**
 * src/core/pii_firewall.mjs — Deterministic Secret, PII & Air-Gap Firewall
 *
 * Scans text inputs, fact writes, and vault directories for high-risk secrets & PII:
 *   - Government IDs (PAN, Aadhaar, US SSN)
 *   - Luhn-verified credit/debit card numbers
 *   - Cloud/LLM/SaaS API keys (AWS, OpenAI, Anthropic, GitHub, Notion, Google, Slack)
 *   - PEM private key blocks & hardcoded credentials
 *   - Air-gapped vault paths defined in cortex.config.json
 *
 * Zero external dependencies. 100% local & generic.
 */

import fs from "node:fs";
import path from "node:path";

const PLACEHOLDER_VALUE_RE =
  /(example|placeholder|changeme|your[_-]|dummy|sample|redacted|xxxx|0000|test[_-]?key|mock)/i;

export function luhnCheck(digitsOnly) {
  const clean = String(digitsOnly || "").replace(/\D/g, "");
  if (clean.length < 13 || clean.length > 19) return false;
  if (/^(\d)\1+$/.test(clean)) return false; // reject repeated single digit like 0000...
  let sum = 0;
  let shouldDouble = false;
  for (let i = clean.length - 1; i >= 0; i--) {
    let digit = Number.parseInt(clean[i], 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

const SECRET_RULES = [
  {
    id: "GOV_ID_PAN",
    label: "Indian PAN Number",
    severity: "critical",
    regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g,
  },
  {
    id: "GOV_ID_AADHAAR",
    label: "Indian Aadhaar 12-Digit Number",
    severity: "critical",
    regex: /\b[2-9]\d{3}[\s-]\d{4}[\s-]\d{4}\b/g,
  },
  {
    id: "GOV_ID_US_SSN",
    label: "US Social Security Number",
    severity: "critical",
    regex: /\b(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}\b/g,
  },
  {
    id: "API_KEY_AWS",
    label: "AWS Access Key ID",
    severity: "critical",
    regex: /\bAKIA[0-9A-Z]{16}\b/g,
  },
  {
    id: "API_KEY_OPENAI_ANTHROPIC",
    label: "OpenAI / Anthropic Secret Key",
    severity: "critical",
    regex: /\b(?:sk-ant-[a-zA-Z0-9_-]{20,}|sk-(?:proj-)?[a-zA-Z0-9_-]{20,})\b/g,
  },
  {
    id: "API_KEY_GITHUB",
    label: "GitHub Personal Access Token",
    severity: "critical",
    regex: /\b(?:ghp_[a-zA-Z0-9]{30,}|github_pat_[a-zA-Z0-9_]{30,})\b/g,
  },
  {
    id: "API_KEY_NOTION",
    label: "Notion Integration Token",
    severity: "critical",
    regex: /\b(?:ntn_[a-zA-Z0-9]{16,}|secret_[a-zA-Z0-9]{20,})\b/g,
  },
  {
    id: "API_KEY_GOOGLE",
    label: "Google API Key",
    severity: "critical",
    regex: /\bAIza[0-9A-Za-z_-]{30,}\b/g,
  },
  {
    id: "API_KEY_SLACK",
    label: "Slack Token",
    severity: "critical",
    regex: /\bxox[baprs]-[0-9a-zA-Z-]{12,}\b/g,
  },
  {
    id: "PEM_PRIVATE_KEY",
    label: "PEM Private Key Block",
    severity: "critical",
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----/g,
  },
  {
    id: "HARDCODED_PASSWORD",
    label: "Hardcoded Password / Secret Assignment",
    severity: "high",
    regex: /\b(?:password|passwd|db_password|api_secret|client_secret)\s*[:=]\s*["']([^"'\s]{8,})["']/gi,
    filter: (match) => !PLACEHOLDER_VALUE_RE.test(match),
  },
];

const CARD_CANDIDATE_RE = /\b(?:\d[ -]*?){13,19}\b/g;

function redactPreview(str) {
  const s = String(str || "");
  if (s.length <= 8) return "***";
  return `${s.slice(0, 4)}…${s.slice(-3)}`;
}

/**
 * Scans arbitrary text for sensitive secrets, government IDs, and Luhn-valid payment cards.
 */
export function scanTextForSecrets(text, { source = "input" } = {}) {
  const input = String(text || "");
  const findings = [];

  for (const rule of SECRET_RULES) {
    rule.regex.lastIndex = 0;
    let m;
    while ((m = rule.regex.exec(input)) !== null) {
      const matched = m[0];
      if (rule.filter && !rule.filter(matched)) continue;
      findings.push({
        ruleId: rule.id,
        label: rule.label,
        severity: rule.severity,
        source,
        matchPreview: redactPreview(matched),
      });
      if (findings.length >= 25) break;
    }
  }

  // Luhn-verified payment card check (avoids false positives on timestamps, UUIDs, or ARR figures)
  CARD_CANDIDATE_RE.lastIndex = 0;
  let cm;
  while ((cm = CARD_CANDIDATE_RE.exec(input)) !== null) {
    const raw = cm[0].trim();
    const digits = raw.replace(/\D/g, "");
    if (digits.length >= 13 && digits.length <= 19 && luhnCheck(digits)) {
      // Must start with standard IIN prefix (Visa 4, MC 51-55/22-27, Amex 34/37, Discover 6011/65)
      if (/^(?:4\d{12}(?:\d{3})?|5[1-5]\d{14}|3[47]\d{13}|6(?:011|5\d{2})\d{12})$/.test(digits)) {
        findings.push({
          ruleId: "PAYMENT_CARD_LUHN",
          label: "Luhn-Valid Payment Card Number",
          severity: "critical",
          source,
          matchPreview: redactPreview(digits),
        });
      }
    }
  }

  return {
    clean: findings.length === 0,
    findings,
  };
}

/**
 * Checks whether a relative path falls inside air-gapped exclusions.
 */
export function isAirGapPath(relPath, excludedPaths = []) {
  const norm = String(relPath || "").replaceAll("\\", "/").replace(/^\.\//, "").toLowerCase();
  if (!norm) return false;
  if (/(^|\/)(\.env(\..+)?|.*\.pem|.*\.key|id_rsa|secrets\..*)$/i.test(norm)) {
    return true;
  }
  for (const raw of excludedPaths || []) {
    const pat = String(raw || "").replaceAll("\\", "/").replace(/^\.\//, "").toLowerCase();
    if (!pat) continue;
    if (norm === pat || norm.startsWith(`${pat}/`) || norm.endsWith(`/${pat}`)) {
      return true;
    }
  }
  return false;
}

function walkVaultFiles(rootDir, baseDir = rootDir, out = []) {
  if (!fs.existsSync(rootDir)) return out;
  const entries = fs.readdirSync(rootDir, { withFileTypes: true });
  for (const ent of entries) {
    if (ent.name === ".git" || ent.name === "node_modules" || ent.name === ".studio-workspaces") {
      continue;
    }
    const full = path.join(rootDir, ent.name);
    if (ent.isDirectory()) {
      walkVaultFiles(full, baseDir, out);
    } else if (ent.isFile() && /\.(md|json|txt|ya?ml)$/i.test(ent.name)) {
      out.push({
        fullPath: full,
        relPath: path.relative(baseDir, full).replaceAll("\\", "/"),
      });
    }
  }
  return out;
}

/**
 * Performs a comprehensive local firewall audit on a vault directory.
 */
export function auditVaultDirectory(vaultDir, loadedVault = null) {
  let config = loadedVault?.config || {};
  const cfgPath = path.join(vaultDir, "cortex.config.json");
  if (!loadedVault && fs.existsSync(cfgPath)) {
    try {
      config = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    } catch {
      config = {};
    }
  }

  const excludedPaths = Array.isArray(config.airGapExcludedPaths)
    ? config.airGapExcludedPaths
    : [];
  const files = walkVaultFiles(vaultDir);
  const findings = [];
  const airGapViolations = [];

  for (const f of files) {
    if (isAirGapPath(f.relPath, excludedPaths)) {
      airGapViolations.push(f.relPath);
      continue;
    }
    const content = fs.readFileSync(f.fullPath, "utf8");
    const res = scanTextForSecrets(content, { source: f.relPath });
    if (!res.clean) {
      findings.push(...res.findings);
    }
  }

  const l0Tokens = loadedVault?.stats?.l0Tokens ?? null;
  const l0TokenCap = loadedVault?.stats?.l0TokenCap ?? config.l0TokenCap ?? 850;
  const l0WithinCap = l0Tokens === null ? true : l0Tokens <= l0TokenCap;
  const activeConflicts = loadedVault?.stats?.activeConflicts ?? 0;

  const airGapAssertions = [
    {
      id: "zero-secrets-and-gov-ids",
      check: "Zero PAN, Aadhaar, SSN, Luhn payment cards, API keys, or PEM keys in vault",
      passed: findings.length === 0,
      detail:
        findings.length === 0
          ? `Scanned ${files.length} files cleanly — 0 secret/PII matches.`
          : `Found ${findings.length} critical finding(s): ${findings.map((x) => `${x.ruleId}@${x.source}`).join(", ")}`,
    },
    {
      id: "airgap-paths-excluded",
      check: "Air-gapped paths strictly excluded from active context indexing",
      passed: airGapViolations.length === 0,
      detail:
        airGapViolations.length === 0
          ? `Configured exclusions (${excludedPaths.join(", ") || "none"}) remain unindexed.`
          : `Air-gap path present on disk (blocked from indexing): ${airGapViolations.join(", ")}`,
    },
    {
      id: "l0-core-ram-cap",
      check: `L0 Core RAM stays within <= ${l0TokenCap} token cap`,
      passed: l0WithinCap,
      detail:
        l0Tokens === null
          ? "Vault stats not supplied."
          : `Measured L0 Core RAM: ${l0Tokens} / ${l0TokenCap} tokens.`,
    },
    {
      id: "zero-bitemporal-conflicts",
      check: "Zero duplicate ACTIVE entity contradictions in Semantic Fact Graph",
      passed: activeConflicts === 0,
      detail:
        activeConflicts === 0
          ? "0 active entity conflicts detected."
          : `${activeConflicts} duplicate ACTIVE entity conflict(s) awaiting sleep consolidation.`,
    },
  ];

  const clean = findings.length === 0;
  const ok = clean && l0WithinCap && activeConflicts === 0;

  return {
    ok,
    clean,
    scannedFiles: files.length,
    findings,
    airGapViolations,
    l0Audit: { l0Tokens, l0TokenCap, withinCap: l0WithinCap },
    bitemporalAudit: {
      activeFacts: loadedVault?.stats?.activeFacts ?? null,
      supersededFacts: loadedVault?.stats?.supersededFacts ?? null,
      activeConflicts,
    },
    airGapAssertions,
  };
}
