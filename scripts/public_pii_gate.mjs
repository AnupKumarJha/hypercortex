#!/usr/bin/env node
/**
 * HyperCortex — Public Repository Zero-PII & Secret Firewall Gate
 *
 * Zero-dependency Node.js (v20+) ESM scanner that audits every file in the
 * repository for:
 *   1. Universal Secrets & Regulated PII (PAN, Aadhaar, SSN, Credit Cards,
 *      API tokens, PEM private keys, hardcoded passwords, local user paths)
 *   2. Author Private-Workspace Leak Prevention via salted SHA-256 token
 *      digests (zero plaintext private identifiers stored in public source!)
 *      plus optional local `.pii-denylist.local.json` file.
 *
 * Exit code:
 *   0 -> Clean (0 findings across entire repo)
 *   1 -> Blocked (1+ PII, secret, or private-term leak detected)
 *
 * Usage:
 *   node scripts/public_pii_gate.mjs
 *   node scripts/public_pii_gate.mjs --self-test
 *   node scripts/public_pii_gate.mjs --json
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

const SKIP_DIRS = new Set([
  ".git",
  "node_modules",
  ".studio-workspaces",
  ".hypercortex",
  ".remotion",
  ".vercel",
  "coverage",
  "__pycache__",
]);

const SKIP_EXTS = new Set([
  ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".svg",
  ".mp4", ".mov", ".webm", ".mkv", ".wav", ".mp3", ".aac", ".m4a",
  ".woff", ".woff2", ".ttf", ".eot", ".otf",
  ".pdf", ".zip", ".gz",
]);

// Salted SHA-256 (24-hex prefix) digests guarding against accidental leakage
// of private workspace identifiers without embedding plaintext private strings.
const HASH_SALT = "hypercortex-public-pii-gate-v1:";
const PRIVATE_TERM_DIGESTS = new Set([
  "025f499e5d2d2fd5c0db2ea9",
  "041a46a17b8dafb086f43f88",
  "0d37fb6dfe3e2baf41342c18",
  "1322d9160ecd62d556088a22",
  "14836ac73c4c2607ce21584a",
  "1a1c19737fb5ed04f65e2633",
  "21c669ba4e2cf99593f61caf",
  "25e5b1ac65aa29075f009f5a",
  "26d5275eb1e2b8cd01e6228f",
  "2c394e2eefb1565e88248eaf",
  "3072c8f24a5272d29b69bdc1",
  "3b45ffa59bd631068f5e4221",
  "4456161ca4f3b26679b9828a",
  "4745277aefdededfcfb819e0",
  "54aefec022b40988ff14998a",
  "56473b02fc2466e05a9211b4",
  "626c8ba06be2ba61a4c3ec69",
  "626e6c1fa72cf3d8a730fd93",
  "6354065ac3954ee140013776",
  "64ab636c7e3c30305578d77e",
  "653d131766069d9bb5b76108",
  "7d10434f857a268ae0f1df91",
  "7feb8f467fe5fe2057e185fb",
  "80895467effb09d9e60df7f8",
  "870e4135956cfd708d4fcc2b",
  "8a7d9ef621c7ba35b76ce815",
  "906206cc91fc67cb4e187fec",
  "94b72d10e8794ce0b103096b",
  "a1c739e09cae4819f32a6b2d",
  "a6f657e0b3daec5060e25ad7",
  "b66fcb81cb9492296520c122",
  "b98445566b6e922bf479a5ae",
  "bbff5babfaee64b4eea5e25a",
  "c05646d1582c980d451eaeb6",
  "c4c93f7b99ee69c63059d483",
  "c5a22926f9a1c7bff072d9ba",
  "c826a030a9116822a499ca76",
  "c96fe5c165a0a14a8e99e40a",
  "cbc2c78da937350a418386fe",
  "ccaea7b84a0533d19e10f927",
  "ce691e1bb74b8649eb4092cf",
  "cfd36e8b16072af31dfddff2",
  "d07f1022930ed8168cbb280e",
  "d46c87de09d95fc56becb327",
  "d5307990edc0713980821732",
  "d6a535dc847e43027421c525",
  "dee10aa4c6563d0f53869498",
  "e4512a8464ad0ea675291222",
  "e536d99f3355a264790a6608",
  "e79ecf83f9c20c629b27768b",
  "ee2e78ceab9f555bc3eb2360",
]);

function digestTerm(term) {
  return crypto
    .createHash("sha256")
    .update(HASH_SALT + term.toLowerCase())
    .digest("hex")
    .slice(0, 24);
}

function luhnCheck(digits) {
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

const SECRET_AND_PII_RULES = [
  {
    id: "indian_pan",
    severity: "critical",
    regex: /(?<![A-Za-z0-9])[A-Z]{5}[0-9]{4}[A-Z](?![A-Za-z0-9])/g,
  },
  {
    id: "indian_aadhaar",
    severity: "critical",
    regex: /(?<![0-9a-fA-F-])(?:[2-9][0-9]{3}[\s-][0-9]{4}[\s-][0-9]{4}|[2-9][0-9]{11})(?![0-9a-fA-F-])/g,
  },
  {
    id: "us_ssn",
    severity: "critical",
    regex: /(?<!\d)(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}(?!\d)/g,
  },
  {
    id: "api_key_or_token",
    severity: "critical",
    regex: /(?:ntn_[A-Za-z0-9]{20,}|secret_[A-Za-z0-9]{20,}|sk-(?:proj-|ant-)?[A-Za-z0-9_-]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,}|AKIA[0-9A-Z]{16}|xox[baprs]-[0-9A-Za-z-]{12,})/g,
  },
  {
    id: "private_key_pem",
    severity: "critical",
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/g,
  },
  {
    id: "hardcoded_password",
    severity: "critical",
    regex: /\b(?:password|passwd|db_password|api_secret|client_secret)\s*[:=]\s*["'](?!<|\$\{|your[_-]|example|placeholder|changeme)[^"'\s]{6,}["']/gi,
  },
  {
    id: "local_home_path",
    severity: "high",
    regex: /(?:\/Users\/(?!<|your|user\b|username\b|example\b)[a-zA-Z0-9._-]+\/|\/home\/(?!<|your|user\b|username\b|runner\b|example\b)[a-zA-Z0-9._-]+\/)/g,
  },
  {
    id: "non_example_email",
    severity: "high",
    regex: /\b[A-Za-z0-9._%+-]+@(?!example\.com\b|example\.org\b|example\.net\b|[A-Za-z0-9.-]+\.example\.com\b|[A-Za-z0-9.-]+\.invalid\b|[A-Za-z0-9.-]+\.local\b|localhost\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
];

const CREDIT_CARD_CANDIDATE_RE = /(?<!\d)(?:\d[ -]?){13,19}(?!\d)/g;

function loadExtraLocalDenylist(rootDir) {
  const localPath = path.join(rootDir, ".pii-denylist.local.json");
  if (!fs.existsSync(localPath)) return [];
  try {
    const data = JSON.parse(fs.readFileSync(localPath, "utf8"));
    return Array.isArray(data.terms) ? data.terms.filter((t) => typeof t === "string" && t.trim()) : [];
  } catch {
    return [];
  }
}

export function scanContent(text, extraDigests = new Set(), filePath = "") {
  const findings = [];
  const lines = text.split(/\r?\n/);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lineNo = i + 1;

    // 1. Regex rules
    for (const rule of SECRET_AND_PII_RULES) {
      rule.regex.lastIndex = 0;
      let match;
      while ((match = rule.regex.exec(line)) !== null) {
        const val = match[0];
        const preview = val.length > 6 ? `${val.slice(0, 3)}***${val.slice(-2)}` : "***";
        findings.push({ file: filePath, line: lineNo, rule: rule.id, severity: rule.severity, preview });
      }
    }

    // 2. Credit card Luhn check (skip obvious dates/UUIDs/timestamps)
    CREDIT_CARD_CANDIDATE_RE.lastIndex = 0;
    let ccMatch;
    while ((ccMatch = CREDIT_CARD_CANDIDATE_RE.exec(line)) !== null) {
      const raw = ccMatch[0].trim();
      const digits = raw.replace(/[^0-9]/g, "");
      if ((raw.includes("-") || raw.includes(" ") || digits.length === 16) && luhnCheck(digits)) {
        // Ignore pure repeated digits like 0000... or sequential synthetic IDs
        if (!/^(\d)\1+$/.test(digits)) {
          findings.push({
            file: filePath,
            line: lineNo,
            rule: "credit_card_luhn",
            severity: "critical",
            preview: `${digits.slice(0, 4)}***${digits.slice(-4)}`,
          });
        }
      }
    }

    // 3. Salted SHA-256 private denylist check (single tokens, comma-stripped numbers, currency tokens, bigrams)
    const rawTokens = line.match(/₹[\d,]+|[A-Za-z0-9_@.-]+/g) || [];
    const normalized = rawTokens.map((tok) => tok.replace(/,/g, "").toLowerCase());
    for (let idx = 0; idx < normalized.length; idx++) {
      const tok = normalized[idx];
      // Check whole token and sub-segments split on non-alphanumeric separators (e.g. paths/emails)
      const candidates = [tok];
      const subParts = tok.split(/[^a-z0-9₹]+/).filter(Boolean);
      for (const sp of subParts) {
        if (sp !== tok) candidates.push(sp);
      }
      if (idx + 1 < normalized.length) {
        const cleanA = tok.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "");
        const cleanB = normalized[idx + 1].replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "");
        if (cleanA && cleanB) candidates.push(`${cleanA} ${cleanB}`);
      }
      for (const cand of candidates) {
        const d = digestTerm(cand);
        if (PRIVATE_TERM_DIGESTS.has(d) || extraDigests.has(d)) {
          findings.push({
            file: filePath,
            line: lineNo,
            rule: "private_workspace_denylist",
            severity: "critical",
            preview: `digest:${d.slice(0, 8)}`,
          });
          break;
        }
      }
    }
  }

  return findings;
}

function collectFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, out);
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (!SKIP_EXTS.has(ext) && entry.name !== ".pii-denylist.local.json") {
        out.push(full);
      }
    }
  }
  return out;
}

function runSelfTest() {
  const cases = [
    ["indian_pan", "ID=" + "ABC" + "DE" + "1234" + "F"],
    ["indian_aadhaar", "UID=" + "2345" + " " + "6789" + " " + "0123"],
    ["us_ssn", "SSN=" + "123" + "-" + "45" + "-" + "6789"],
    ["credit_card_luhn", "Card: " + "4532" + " " + "0151" + " " + "1283" + " " + "0366"],
    ["api_key_or_token", "KEY=" + "sk" + "-" + "1234567890abcdefghij1234"],
    ["private_key_pem", "-----BEGIN " + "RSA PRIVATE KEY-----"],
    ["local_home_path", "path=" + "/Users/" + "alice" + "/secret"],
    ["non_example_email", "mail=" + "founder@" + "realcompany.io"],
  ];

  let failed = 0;
  for (const [expected, sample] of cases) {
    const hits = scanContent(sample, new Set(), "self-test");
    if (!hits.some((h) => h.rule === expected)) {
      console.error(`[FAIL] Self-test missed ${expected}`);
      failed++;
    } else {
      console.log(`[PASS] Self-test caught ${expected}`);
    }
  }

  const benign = "Maya Lin <maya@example.com> at /path/to/my-vault — air-gap PAN/Aadhaar/SSN.";
  const benignHits = scanContent(benign, new Set(), "self-test");
  if (benignHits.length > 0) {
    console.error(`[FAIL] Benign text false-triggered:`, benignHits);
    failed++;
  } else {
    console.log(`[PASS] Benign example email & air-gap policy cleanly ignored`);
  }

  return failed === 0 ? 0 : 1;
}

function main() {
  const args = new Set(process.argv.slice(2));
  if (args.has("--self-test")) {
    process.exit(runSelfTest());
  }

  const extraTerms = loadExtraLocalDenylist(REPO_ROOT);
  const extraDigests = new Set(extraTerms.map(digestTerm));

  const files = collectFiles(REPO_ROOT).sort();
  const allFindings = [];
  for (const absPath of files) {
    const rel = path.relative(REPO_ROOT, absPath);
    const content = fs.readFileSync(absPath, "utf8");
    const hits = scanContent(content, extraDigests, rel);
    allFindings.push(...hits);
  }

  const report = {
    repoRoot: REPO_ROOT,
    filesScanned: files.length,
    totalFindings: allFindings.length,
    passed: allFindings.length === 0,
    findings: allFindings,
  };

  if (args.has("--json")) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log("======================================================================");
    console.log("HYPERCORTEX — PUBLIC ZERO-PII & SECRET FIREWALL GATE");
    console.log("======================================================================");
    console.log(`Files Scanned  : ${report.filesScanned}`);
    console.log(`Total Findings : ${report.totalFindings}  ${report.passed ? "[PASS — 0 LEAKS]" : "[FAIL — BLOCKED]"}`);
    if (!report.passed) {
      for (const f of allFindings.slice(0, 50)) {
        console.log(`  ✗ ${f.file}:${f.line} [${f.severity}] ${f.rule} (${f.preview})`);
      }
      if (allFindings.length > 50) {
        console.log(`  ... and ${allFindings.length - 50} more findings`);
      }
    }
    console.log("======================================================================");
  }

  process.exit(report.passed ? 0 : 1);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
