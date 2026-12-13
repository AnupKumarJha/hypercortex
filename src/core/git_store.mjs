/**
 * src/core/git_store.mjs — Safe Local Git Operations for HyperCortex Vaults
 *
 * Strictly executes `git` via execFileSync (zero shell interpolation / zero injection).
 * Operates exclusively on local vault directories — NEVER pushes to remotes.
 */

import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const SAFE_REF_RE = /^[a-zA-Z0-9._/@~^][a-zA-Z0-9._/@~^-]*$/;
const SAFE_ID_RE = /^[a-zA-Z0-9._-]+$/;
const MAX_DIFF_CHARS = 240_000;
const MEM_LEDGER_FILE = ".cortex-mem-git.json";

let cachedHasGit = null;

/**
 * Detects whether a usable `git` binary exists on PATH.
 * Uses real `git` locally; falls back cleanly to deterministic in-tmp ledger on serverless runtimes.
 */
export function hasGitBinary() {
  if (process.env.HYPERCORTEX_NO_GIT === "1") return false;
  if (cachedHasGit !== null) return cachedHasGit;
  try {
    execFileSync("git", ["--version"], { stdio: ["ignore", "pipe", "pipe"] });
    cachedHasGit = true;
  } catch {
    cachedHasGit = false;
  }
  return cachedHasGit;
}

function memLedgerPath(dir) {
  return path.join(dir, MEM_LEDGER_FILE);
}

function readMemLedger(dir) {
  const p = memLedgerPath(dir);
  if (!fs.existsSync(p)) return { branch: "main", commits: [], tags: [] };
  try {
    return JSON.parse(fs.readFileSync(p, "utf8"));
  } catch {
    return { branch: "main", commits: [], tags: [] };
  }
}

function writeMemLedger(dir, ledger) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(memLedgerPath(dir), `${JSON.stringify(ledger, null, 2)}\n`, "utf8");
}

function makeMemHash(seed) {
  const digest = crypto.createHash("sha256").update(seed).digest("hex");
  const shortHash = `mem-${digest.slice(0, 7)}`;
  return { hash: `mem-${digest.slice(0, 36)}`, shortHash };
}

export function assertSafeRef(ref, label = "ref") {
  if (typeof ref !== "string" || !ref.trim() || ref.length > 128) {
    const err = new Error(`Invalid ${label}: must be a non-empty string`);
    err.statusCode = 400;
    throw err;
  }
  const trimmed = ref.trim();
  if (trimmed.startsWith("-") || trimmed.includes("..") || !SAFE_REF_RE.test(trimmed)) {
    const err = new Error(`Unsafe ${label}: "${trimmed}"`);
    err.statusCode = 400;
    throw err;
  }
  return trimmed;
}

export function assertSafeId(id, label = "id") {
  if (typeof id !== "string" || !id.trim() || id.length > 128) {
    const err = new Error(`Invalid ${label}: must be a non-empty string`);
    err.statusCode = 400;
    throw err;
  }
  const trimmed = id.trim();
  if (
    trimmed.startsWith(".") ||
    trimmed.startsWith("-") ||
    trimmed.includes("..") ||
    !SAFE_ID_RE.test(trimmed)
  ) {
    const err = new Error(`Unsafe ${label}: "${trimmed}"`);
    err.statusCode = 400;
    throw err;
  }
  return trimmed;
}

function runGit(cwd, args, { allowExit1 = false, maxBuffer = 16 * 1024 * 1024 } = {}) {
  try {
    const stdout = execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      maxBuffer,
      stdio: ["ignore", "pipe", "pipe"],
    });
    return { status: 0, stdout, stderr: "" };
  } catch (err) {
    if (allowExit1 && err && err.status === 1) {
      return {
        status: 1,
        stdout: typeof err.stdout === "string" ? err.stdout : String(err.stdout || ""),
        stderr: typeof err.stderr === "string" ? err.stderr : String(err.stderr || ""),
      };
    }
    const stderr = err?.stderr ? String(err.stderr).trim() : err?.message || "git command failed";
    const wrapped = new Error(`git ${args[0] || ""} failed: ${stderr}`);
    wrapped.code = err?.status ?? 1;
    throw wrapped;
  }
}

function commitIdentityArgs(cwd) {
  let hasName = false;
  let hasEmail = false;
  try {
    hasName = Boolean(runGit(cwd, ["config", "user.name"]).stdout.trim());
    hasEmail = Boolean(runGit(cwd, ["config", "user.email"]).stdout.trim());
  } catch {
    // ignore missing config
  }
  const args = [];
  if (!hasName) args.push("-c", "user.name=HyperCortex Local");
  if (!hasEmail) args.push("-c", "user.email=cortex@hypercortex.local");
  return args;
}

export function isGitRepo(dir) {
  if (!dir || !fs.existsSync(dir)) return false;
  if (!hasGitBinary()) return fs.existsSync(memLedgerPath(dir));
  try {
    const res = runGit(dir, ["rev-parse", "--is-inside-work-tree"]);
    return res.stdout.trim() === "true";
  } catch {
    return false;
  }
}

export function getGitBranch(dir) {
  if (!hasGitBinary()) return readMemLedger(dir).branch || "main";
  if (!isGitRepo(dir)) return "uninitialized";
  try {
    return runGit(dir, ["rev-parse", "--abbrev-ref", "HEAD"]).stdout.trim() || "HEAD";
  } catch {
    return "unborn";
  }
}

export function getHeadCommit(dir) {
  if (!hasGitBinary()) {
    const ledger = readMemLedger(dir);
    const latest = ledger.commits[0];
    return latest ? { hash: latest.hash, shortHash: latest.shortHash } : { hash: null, shortHash: null };
  }
  if (!isGitRepo(dir)) return { hash: null, shortHash: null };
  try {
    const out = runGit(dir, ["rev-parse", "HEAD", "--short", "HEAD"]).stdout.trim().split("\n");
    return { hash: out[0] || null, shortHash: out[1] || null };
  } catch {
    return { hash: null, shortHash: null };
  }
}

export function isValidGitRef(dir, ref) {
  if (!isGitRepo(dir)) return false;
  if (!hasGitBinary()) {
    const safe = assertSafeRef(ref);
    if (safe === "HEAD" || safe === "main") return true;
    const ledger = readMemLedger(dir);
    return ledger.commits.some((c) => c.hash === safe || c.shortHash === safe);
  }
  try {
    const safe = assertSafeRef(ref);
    runGit(dir, ["rev-parse", "--verify", "--quiet", `${safe}^{commit}`]);
    return true;
  } catch {
    return false;
  }
}

/**
 * Ensures a vault directory has an initialized local Git repository with an initial snapshot commit.
 */
export function initGitRepo(dir, { initialMessage = "chore(cortex): initialize HyperCortex vault" } = {}) {
  fs.mkdirSync(dir, { recursive: true });
  if (!hasGitBinary()) {
    const ledger = readMemLedger(dir);
    if (ledger.commits.length > 0) {
      return { initialized: false, hash: ledger.commits[0].hash, shortHash: ledger.commits[0].shortHash };
    }
    const now = new Date().toISOString();
    const { hash, shortHash } = makeMemHash(`${dir}|${initialMessage}|${now}|0`);
    ledger.commits.unshift({
      hash,
      shortHash,
      date: now,
      subject: initialMessage,
      refs: ["HEAD -> main"],
      author: "HyperCortex Serverless",
      files: [],
    });
    writeMemLedger(dir, ledger);
    return { initialized: true, hash, shortHash };
  }

  // Check specifically for local .git so we don't accidentally inherit a parent repo
  const dotGit = path.join(dir, ".git");
  if (!fs.existsSync(dotGit)) {
    try {
      runGit(dir, ["init", "-b", "main"]);
    } catch {
      runGit(dir, ["init"]);
    }
  }

  const head = getHeadCommit(dir);
  if (head.hash) {
    return { initialized: false, ...head };
  }

  runGit(dir, ["add", "-A"]);
  const staged = runGit(dir, ["diff", "--cached", "--quiet"], { allowExit1: true });
  if (staged.status === 1) {
    const idArgs = commitIdentityArgs(dir);
    runGit(dir, [...idArgs, "commit", "-m", initialMessage]);
  }
  const newHead = getHeadCommit(dir);
  return { initialized: true, ...newHead };
}

/**
 * Stages only the specified relative file paths inside dir and creates an atomic Git commit.
 */
export function commitFiles(dir, relPaths, message) {
  const normalized = (Array.isArray(relPaths) ? relPaths : [relPaths])
    .filter((p) => typeof p === "string" && p.trim())
    .map((p) => p.replaceAll("\\", "/"))
    .filter((p) => !p.startsWith("/") && !p.includes("..") && fs.existsSync(path.join(dir, p)));

  if (!hasGitBinary()) {
    const ledger = readMemLedger(dir);
    const subject = String(message || "chore(cortex): update vault")
      .replace(/[\r\n]+/g, " ")
      .trim()
      .slice(0, 120);
    const now = new Date().toISOString();
    const contentFingerprints = normalized.map((rp) =>
      `${rp}:${fs.readFileSync(path.join(dir, rp), "utf8").length}`
    );
    const { hash, shortHash } = makeMemHash(
      `${dir}|${subject}|${now}|${contentFingerprints.join(",")}|${ledger.commits.length}`
    );
    for (const c of ledger.commits) {
      c.refs = (c.refs || []).filter((r) => r !== "HEAD -> main");
    }
    ledger.commits.unshift({
      hash,
      shortHash,
      date: now,
      subject,
      refs: ["HEAD -> main"],
      author: "HyperCortex Serverless",
      files: normalized,
    });
    writeMemLedger(dir, ledger);
    return {
      committed: true,
      hash,
      shortHash,
      subject,
      note: `Recorded serverless snapshot (${shortHash}).`,
    };
  }

  if (!isGitRepo(dir)) {
    return {
      committed: false,
      hash: null,
      shortHash: null,
      subject: null,
      note: "Directory is not a Git repository; saved to disk only.",
    };
  }

  if (normalized.length === 0) {
    const head = getHeadCommit(dir);
    return {
      committed: false,
      hash: head.hash,
      shortHash: head.shortHash,
      subject: null,
      note: "No existing files to stage.",
    };
  }

  runGit(dir, ["add", "--", ...normalized]);
  const diffCheck = runGit(dir, ["diff", "--cached", "--quiet", "--", ...normalized], {
    allowExit1: true,
  });

  if (diffCheck.status === 0) {
    const head = getHeadCommit(dir);
    return {
      committed: false,
      hash: head.hash,
      shortHash: head.shortHash,
      subject: null,
      note: "Content unchanged — no new Git commit created.",
    };
  }

  const subject = String(message || "chore(cortex): update vault")
    .replace(/[\r\n]+/g, " ")
    .trim()
    .slice(0, 120);
  const idArgs = commitIdentityArgs(dir);
  runGit(dir, [...idArgs, "commit", "-m", subject, "--", ...normalized]);
  const head = getHeadCommit(dir);

  return {
    committed: true,
    hash: head.hash,
    shortHash: head.shortHash,
    subject,
    note: `Committed locally (${head.shortHash}).`,
  };
}

export function getGitLog(dir, limit = 40) {
  const safeLimit = Math.max(1, Math.min(100, Number.parseInt(String(limit), 10) || 40));
  if (!hasGitBinary()) {
    return readMemLedger(dir).commits.slice(0, safeLimit);
  }
  if (!isGitRepo(dir)) return [];
  try {
    const res = runGit(dir, [
      "log",
      "-n",
      String(safeLimit),
      "--pretty=format:%H%x1f%h%x1f%aI%x1f%s%x1f%D%x1f%an",
    ]);
    if (!res.stdout.trim()) return [];
    return res.stdout
      .trim()
      .split("\n")
      .map((line) => {
        const [hash, shortHash, date, subject, refsRaw, author] = line.split("\x1f");
        const refs = (refsRaw || "")
          .split(",")
          .map((r) => r.trim())
          .filter(Boolean);
        return { hash, shortHash, date, subject, refs, author };
      });
  } catch {
    return [];
  }
}

export function getGitTags(dir) {
  if (!hasGitBinary()) return readMemLedger(dir).tags || [];
  if (!isGitRepo(dir)) return [];
  try {
    const res = runGit(dir, ["tag", "--sort=v:refname"]);
    if (!res.stdout.trim()) return [];
    return res.stdout
      .trim()
      .split("\n")
      .map((t) => t.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

function parseNumstat(output) {
  const fileStats = [];
  let insertions = 0;
  let deletions = 0;
  for (const line of String(output || "").split("\n")) {
    if (!line.trim()) continue;
    const parts = line.split("\t");
    if (parts.length < 3) continue;
    const ins = parts[0] === "-" ? 0 : Number.parseInt(parts[0], 10) || 0;
    const del = parts[1] === "-" ? 0 : Number.parseInt(parts[1], 10) || 0;
    const file = parts.slice(2).join("\t");
    insertions += ins;
    deletions += del;
    fileStats.push({ file, insertions: ins, deletions: del });
  }
  return { filesChanged: fileStats.length, insertions, deletions, fileStats };
}

export function getGitDiff(dir, fromRef, toRef = "HEAD") {
  const safeFrom = assertSafeRef(fromRef, "from");
  const safeTo = assertSafeRef(toRef, "to");

  if (!hasGitBinary()) {
    const ledger = readMemLedger(dir);
    const changedFiles = ledger.commits[0]?.files || [];
    return {
      from: safeFrom,
      to: safeTo,
      mode: "serverless-mem-ledger",
      stats: `${changedFiles.length} file(s) updated in serverless demo ledger`,
      filesChanged: changedFiles.length,
      insertions: changedFiles.length,
      deletions: 0,
      fileStats: changedFiles.map((file) => ({ file, insertions: 1, deletions: 0 })),
      diff:
        changedFiles.length > 0
          ? `--- a/${safeFrom}\n+++ b/${safeTo}\n@@ Serverless Ephemeral Ledger @@\n${changedFiles
              .map((f) => `+ Updated ${f} (${ledger.commits[0]?.subject || "commit"})`)
              .join("\n")}`
          : "(Serverless ephemeral demo ledger active — run `npx hypercortex-os studio` locally for full native git diffs)",
      truncated: false,
    };
  }

  if (!isGitRepo(dir)) {
    const err = new Error("Vault is not a Git repository");
    err.statusCode = 400;
    throw err;
  }

  if (!isValidGitRef(dir, safeFrom) || !isValidGitRef(dir, safeTo)) {
    const err = new Error(`Could not resolve Git refs "${safeFrom}" or "${safeTo}"`);
    err.statusCode = 400;
    throw err;
  }

  const range = `${safeFrom}..${safeTo}`;
  const statRes = runGit(dir, ["diff", "--no-color", "--stat=100", range]);
  const numstatRes = runGit(dir, ["diff", "--no-color", "--numstat", range]);
  const diffRes = runGit(dir, ["diff", "--no-color", "-U3", range]);

  const parsed = parseNumstat(numstatRes.stdout);
  const rawDiff = diffRes.stdout || "";
  const truncated = rawDiff.length > MAX_DIFF_CHARS;
  const diff = truncated
    ? `${rawDiff.slice(0, MAX_DIFF_CHARS)}\n\n... [Diff truncated at ${MAX_DIFF_CHARS} chars]`
    : rawDiff;

  return {
    from: safeFrom,
    to: safeTo,
    mode: "git-ref",
    stats:
      statRes.stdout.trim() ||
      `${parsed.filesChanged} files changed, ${parsed.insertions} insertions(+), ${parsed.deletions} deletions(-)`,
    filesChanged: parsed.filesChanged,
    insertions: parsed.insertions,
    deletions: parsed.deletions,
    fileStats: parsed.fileStats,
    diff: diff || "(No differences between selected Git refs)",
    truncated,
  };
}
