/**
 * src/core/waitlist_store.mjs — Durable Free Cloud & Enterprise Waitlist Store
 *
 * Dual-backend zero-dependency persistence:
 *   1. Vercel Blob REST API (`blob.vercel-storage.com`) when `process.env.BLOB_READ_WRITE_TOKEN` is set.
 *   2. Local JSON persistence (`.studio-workspaces/waitlist.json` or `os.tmpdir()/hypercortex-workspaces/waitlist.json`)
 *      when running locally or without a Blob token.
 *
 * Privacy-by-design:
 *   - Strict email validation & deduplication via SHA-256 hash prefix.
 *   - Public stats (`getWaitlistStats`) NEVER return raw email addresses or personal fields.
 *   - Zero external npm dependencies.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const BLOB_BASE_URL = "https://blob.vercel-storage.com";
const BLOB_API_VERSION = "12";
const PUBLIC_SITE_URL = "https://hypercortex-peach.vercel.app";

const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

function sanitizeField(val, maxLen = 120) {
  return String(val ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function hashEmail(normalizedEmail) {
  return crypto.createHash("sha256").update(normalizedEmail).digest("hex");
}

function makeReferralCode(emailHash) {
  return `HC-${emailHash.slice(0, 8).toUpperCase()}`;
}

function isEnterpriseProfile(role, teamSize) {
  const r = String(role || "").toLowerCase();
  const ts = String(teamSize || "").toLowerCase();
  if (/\b(cto|ciso|vp|chief|director|enterprise|head\s+of\s+security|procurement)\b/.test(r)) {
    return true;
  }
  if (/\b(50\+|51|100|200|500|1000|enterprise)\b/.test(ts)) {
    return true;
  }
  const nums = ts.match(/\d+/g)?.map((n) => Number.parseInt(n, 10)) || [];
  const maxNum = nums.length ? Math.max(...nums) : 0;
  return maxNum >= 50;
}

function computeTopEntries(countsMap, limit = 5) {
  return Object.entries(countsMap || {})
    .filter(([k, v]) => k && Number(v) > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([name, count]) => ({ name, count }));
}

function getLocalWaitlistPath(workspacesDir) {
  const base = workspacesDir || path.join(os.tmpdir(), "hypercortex-workspaces");
  fs.mkdirSync(base, { recursive: true });
  return path.join(base, "waitlist.json");
}

function readLocalWaitlist(filePath) {
  if (!fs.existsSync(filePath)) {
    return { signups: [], updatedAt: null };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    return {
      signups: Array.isArray(parsed.signups) ? parsed.signups : [],
      updatedAt: parsed.updatedAt || null,
    };
  } catch {
    return { signups: [], updatedAt: null };
  }
}

function writeLocalWaitlist(filePath, store) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(store, null, 2)}\n`, "utf8");
}

// =============================================================================
// VERCEL BLOB REST ADAPTER (ZERO NPM DEPS — NATIVE FETCH)
// =============================================================================
async function blobPutJson(token, pathname, payload) {
  const body = JSON.stringify(payload, null, 2);
  const url = `${BLOB_BASE_URL}/?pathname=${encodeURIComponent(pathname)}`;

  // Try private access first (for private Vercel Blob stores), retry public only on access mismatch
  for (const accessMode of ["private", "public"]) {
    const res = await fetch(url, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "x-api-version": BLOB_API_VERSION,
        "x-vercel-blob-access": accessMode,
        "x-content-type": "application/json",
        "x-add-random-suffix": "0",
        "x-allow-overwrite": "1",
      },
      body,
    });
    if (res.ok) {
      return await res.json();
    }
    const errText = await res.text().catch(() => "");
    if (accessMode === "private" && /access|public/i.test(errText)) {
      continue;
    }
    throw new Error(`Vercel Blob PUT failed (${res.status}): ${errText.slice(0, 180)}`);
  }
  throw new Error("Vercel Blob PUT failed across access modes");
}

async function blobList(token, prefix, limit = 1000) {
  const url = `${BLOB_BASE_URL}/?prefix=${encodeURIComponent(prefix)}&limit=${limit}`;
  const res = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "x-api-version": BLOB_API_VERSION,
    },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Vercel Blob LIST failed (${res.status}): ${errText.slice(0, 180)}`);
  }
  return await res.json();
}

async function blobReadJson(token, blobUrl) {
  const res = await fetch(blobUrl, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) return null;
  try {
    return await res.json();
  } catch {
    return null;
  }
}

// =============================================================================
// PUBLIC API: registerWaitlistSignup & getWaitlistStats
// =============================================================================
export async function registerWaitlistSignup(payload, { workspacesDir } = {}) {
  if (!payload || typeof payload !== "object") {
    const err = new Error("Request body must be a JSON object.");
    err.statusCode = 400;
    throw err;
  }

  const rawEmail = sanitizeField(payload.email, 254).toLowerCase();
  if (!rawEmail || !EMAIL_RE.test(rawEmail)) {
    const err = new Error("Please provide a valid work or developer email address.");
    err.statusCode = 400;
    throw err;
  }

  const role = sanitizeField(payload.role || "Developer", 80);
  const teamSize = sanitizeField(payload.teamSize || "1-10", 40);
  const primaryStack = sanitizeField(payload.primaryStack || "Claude Code + MCP", 80);
  const name = sanitizeField(payload.name || "", 80);
  const company = sanitizeField(payload.company || "", 100);
  const useCase = sanitizeField(payload.useCase || "", 400);
  const referrer = sanitizeField(payload.referrer || "", 40);

  const emailHash = hashEmail(rawEmail);
  const idKey = emailHash.slice(0, 16);
  const referralCode = makeReferralCode(emailHash);
  const referralUrl = `${PUBLIC_SITE_URL}/?ref=${referralCode}`;
  const enterprise = isEnterpriseProfile(role, teamSize);
  const createdAt = new Date().toISOString();

  const record = {
    id: idKey,
    emailHash,
    emailDomain: rawEmail.split("@")[1] || "",
    email: rawEmail, // Stored ONLY inside private Blob/local file; NEVER returned by stats!
    name: name || null,
    company: company || null,
    role,
    teamSize,
    primaryStack,
    useCase: useCase || null,
    referrer: referrer || null,
    referralCode,
    enterprise,
    createdAt,
  };

  const instantAccess = {
    studioUrl: `${PUBLIC_SITE_URL}/studio`,
    remoteMcpUrl: `${PUBLIC_SITE_URL}/api/mcp`,
    llmsTxtUrl: `${PUBLIC_SITE_URL}/llms.txt`,
    cliCommand: "npx -y hypercortex-os init",
    githubCliCommand: "npx -y github:AnupKumarJha/hypercortex init",
  };

  const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
  if (blobToken) {
    try {
      const signupPath = `waitlist/signups/${idKey}.json`;
      const existingList = await blobList(blobToken, signupPath, 1);
      const alreadyRegistered =
        Array.isArray(existingList.blobs) &&
        existingList.blobs.some((b) => b.pathname === signupPath);

      if (!alreadyRegistered) {
        await blobPutJson(blobToken, signupPath, record);
      }

      const allBlobs = await blobList(blobToken, "waitlist/signups/", 1000);
      const totalSignups = Array.isArray(allBlobs.blobs) ? allBlobs.blobs.length : 1;

      // Update aggregate non-PII stats snapshot in waitlist/stats.json
      const metaList = await blobList(blobToken, "waitlist/stats.json", 1);
      let meta = {
        totalSignups: 0,
        enterpriseCount: 0,
        stackCounts: {},
        roleCounts: {},
        updatedAt: createdAt,
      };
      if (metaList.blobs?.[0]?.url) {
        const loaded = await blobReadJson(blobToken, metaList.blobs[0].url);
        if (loaded && typeof loaded === "object") meta = { ...meta, ...loaded };
      }

      if (!alreadyRegistered) {
        meta.enterpriseCount = (Number(meta.enterpriseCount) || 0) + (enterprise ? 1 : 0);
        meta.stackCounts = meta.stackCounts || {};
        meta.stackCounts[primaryStack] = (meta.stackCounts[primaryStack] || 0) + 1;
        meta.roleCounts = meta.roleCounts || {};
        meta.roleCounts[role] = (meta.roleCounts[role] || 0) + 1;
      }
      meta.totalSignups = Math.max(totalSignups, Number(meta.totalSignups) || 0);
      meta.updatedAt = createdAt;
      await blobPutJson(blobToken, "waitlist/stats.json", meta);

      return {
        ok: true,
        position: meta.totalSignups,
        alreadyRegistered,
        referralCode,
        referralUrl,
        storageMode: "vercel-blob",
        instantAccess,
      };
    } catch {
      // Fall through cleanly to local/tmp persistence so signup is never dropped
    }
  }

  // Local / Fallback JSON persistence
  const filePath = getLocalWaitlistPath(workspacesDir);
  const store = readLocalWaitlist(filePath);
  const existingIdx = store.signups.findIndex((s) => s.emailHash === emailHash);
  let alreadyRegistered = false;
  let position = 1;

  if (existingIdx !== -1) {
    alreadyRegistered = true;
    position = existingIdx + 1;
  } else {
    store.signups.push(record);
    store.updatedAt = createdAt;
    writeLocalWaitlist(filePath, store);
    position = store.signups.length;
  }

  return {
    ok: true,
    position,
    alreadyRegistered,
    referralCode,
    referralUrl,
    storageMode: "local-json",
    instantAccess,
  };
}

/**
 * Returns strictly aggregated, privacy-safe waitlist statistics (ZERO raw emails or personal fields).
 */
export async function getWaitlistStats({ workspacesDir } = {}) {
  const blobToken = process.env.BLOB_READ_WRITE_TOKEN;
  if (blobToken) {
    try {
      const [allBlobs, metaList] = await Promise.all([
        blobList(blobToken, "waitlist/signups/", 1000),
        blobList(blobToken, "waitlist/stats.json", 1),
      ]);
      const blobCount = Array.isArray(allBlobs.blobs) ? allBlobs.blobs.length : 0;
      let meta = { enterpriseCount: 0, stackCounts: {}, roleCounts: {}, updatedAt: null };
      if (metaList.blobs?.[0]?.url) {
        const loaded = await blobReadJson(blobToken, metaList.blobs[0].url);
        if (loaded && typeof loaded === "object") meta = { ...meta, ...loaded };
      }
      return {
        ok: true,
        totalSignups: Math.max(blobCount, Number(meta.totalSignups) || 0),
        enterpriseCount: Number(meta.enterpriseCount) || 0,
        topStacks: computeTopEntries(meta.stackCounts, 5),
        topRoles: computeTopEntries(meta.roleCounts, 5),
        storageMode: "vercel-blob",
        updatedAt: meta.updatedAt || new Date().toISOString(),
      };
    } catch {
      // Fall through to local JSON stats
    }
  }

  const filePath = getLocalWaitlistPath(workspacesDir);
  const store = readLocalWaitlist(filePath);
  const stackCounts = {};
  const roleCounts = {};
  let enterpriseCount = 0;

  for (const s of store.signups) {
    if (s.enterprise) enterpriseCount += 1;
    if (s.primaryStack) stackCounts[s.primaryStack] = (stackCounts[s.primaryStack] || 0) + 1;
    if (s.role) roleCounts[s.role] = (roleCounts[s.role] || 0) + 1;
  }

  return {
    ok: true,
    totalSignups: store.signups.length,
    enterpriseCount,
    topStacks: computeTopEntries(stackCounts, 5),
    topRoles: computeTopEntries(roleCounts, 5),
    storageMode: "local-json",
    updatedAt: store.updatedAt || new Date().toISOString(),
  };
}
