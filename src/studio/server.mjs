/**
 * src/studio/server.mjs — HyperCortex Local Studio HTTP Server (127.0.0.1:4330)
 *
 * Serves src/studio/public/ + complete REST API for:
 *   - 4 starter persona vaults (cloned into .studio-workspaces/<id> with real Git repos so templates/ stay pristine)
 *   - Live Markdown page editing + atomic Git commits
 *   - Real Bi-Temporal Fact Write & Auto-Supersede
 *   - Letta-style Sleep-Time Consolidation
 *   - Live Naive Flat-RAG vs HyperCortex Context-Choke Simulator
 *   - Live JSON-RPC 2.0 MCP Tool Playground (8 tools)
 *   - Live 40+ Adversarial & 1,000-Fact Scale Context CI runner
 *   - Copyable MCP configs for Claude Code, Cursor, Antigravity, Codex, Windsurf
 *   - Executive Company Blueprint reader (/api/company)
 *
 * Zero external npm dependencies. 100% local, zero live Notion writes, zero GitHub pushes.
 */

import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  closeLoop,
  logEpisode,
  runSleepConsolidation,
  writeFact,
} from "../core/bitemporal.mjs";
import {
  buildUniversalBootPrompt,
  simulateComparison,
} from "../core/engine.mjs";
import {
  assertSafeId,
  commitFiles,
  getGitBranch,
  getGitDiff,
  getGitLog,
  hasGitBinary,
  initGitRepo,
} from "../core/git_store.mjs";
import { auditVaultDirectory, isAirGapPath, scanTextForSecrets } from "../core/pii_firewall.mjs";
import { compileNotionExport, listImportSamples } from "../core/notion_importer.mjs";
import { getWaitlistStats, registerWaitlistSignup } from "../core/waitlist_store.mjs";
import { loadVault, savePageMarkdown } from "../core/vault_loader.mjs";
import { MCP_TOOLS, handleMcpRequest } from "../mcp/server.mjs";
import { runAdversarialCiSuite } from "../../tests/adversarial_ci.test.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, "..", "..");
export const TEMPLATES_DIR = path.join(REPO_ROOT, "templates");
export const PUBLIC_DIR = path.join(__dirname, "public");
export const COMPANY_DIR = path.join(REPO_ROOT, "company");

export function getWorkspacesDir() {
  if (process.env.HYPERCORTEX_WORKSPACES_DIR) {
    return path.resolve(process.env.HYPERCORTEX_WORKSPACES_DIR);
  }
  if (process.env.VERCEL === "1") {
    return path.join(os.tmpdir(), "hypercortex-workspaces");
  }
  return path.join(REPO_ROOT, ".studio-workspaces");
}

export const WORKSPACES_DIR = getWorkspacesDir();

const HOST = "127.0.0.1";
const DEFAULT_PORT = Number.parseInt(process.env.PORT || "4330", 10) || 4330;
const MAX_BODY_BYTES = 2 * 1024 * 1024;
const MAX_MCP_BODY_BYTES = 1 * 1024 * 1024;
const PUBLIC_BASE_URL = "https://hypercortex-peach.vercel.app";

const OPEN_CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id",
};

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

let cachedCiReport = null;

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload, null, 2);
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-HyperCortex-Mode": "local-oss-zero-external-writes",
    ...OPEN_CORS_HEADERS,
    ...(statusCode === 413 ? { Connection: "close" } : {}),
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = MAX_BODY_BYTES) {
  // Vercel serverless runtime may pre-parse req.body before invoking the handler
  if (req.body !== undefined) {
    if (typeof req.body === "string") {
      if (Buffer.byteLength(req.body, "utf8") > maxBytes) {
        const err = new Error(`Request body exceeds ${Math.round(maxBytes / (1024 * 1024))}MB limit`);
        err.statusCode = 413;
        return Promise.reject(err);
      }
      const trimmed = req.body.trim();
      if (!trimmed) return Promise.resolve({});
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
          const err = new Error("Request body must be a JSON object");
          err.statusCode = 400;
          return Promise.reject(err);
        }
        return Promise.resolve(parsed);
      } catch {
        const err = new Error("Invalid JSON request body");
        err.statusCode = 400;
        return Promise.reject(err);
      }
    }
    if (req.body === null || typeof req.body !== "object" || Array.isArray(req.body)) {
      const err = new Error("Request body must be a JSON object");
      err.statusCode = 400;
      return Promise.reject(err);
    }
    const serializedLen = Buffer.byteLength(JSON.stringify(req.body), "utf8");
    if (serializedLen > maxBytes) {
      const err = new Error(`Request body exceeds ${Math.round(maxBytes / (1024 * 1024))}MB limit`);
      err.statusCode = 413;
      return Promise.reject(err);
    }
    return Promise.resolve(req.body);
  }

  return new Promise((resolve, reject) => {
    let totalBytes = 0;
    let aborted = false;
    const chunks = [];
    req.on("data", (chunk) => {
      if (aborted) return;
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        aborted = true;
        const err = new Error(`Request body exceeds ${Math.round(maxBytes / (1024 * 1024))}MB limit`);
        err.statusCode = 413;
        req.resume();
        reject(err);
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (aborted) return;
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
          const err = new Error("Request body must be a JSON object");
          err.statusCode = 400;
          reject(err);
          return;
        }
        resolve(parsed);
      } catch {
        const err = new Error("Invalid JSON request body");
        err.statusCode = 400;
        reject(err);
      }
    });
    req.on("error", (err) => {
      if (!aborted) reject(err);
    });
  });
}

function copyDirClean(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    if (ent.name === ".git") continue;
    const s = path.join(src, ent.name);
    const d = path.join(dest, ent.name);
    if (ent.isDirectory()) copyDirClean(s, d);
    else fs.copyFileSync(s, d);
  }
}

export function listTemplateSlugs() {
  if (!fs.existsSync(TEMPLATES_DIR)) return [];
  const preferredOrder = ["saas-founder", "staff-engineer", "ai-agency", "enterprise-ops"];
  const dirs = fs
    .readdirSync(TEMPLATES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(TEMPLATES_DIR, d.name, "cortex.config.json")))
    .map((d) => d.name);

  dirs.sort((a, b) => {
    const ia = preferredOrder.indexOf(a);
    const ib = preferredOrder.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });
  return dirs;
}

/**
 * Ensures templates/<slug> is cloned into .studio-workspaces/<slug> with its own local Git repo
 * so browser edits, fact writes, and sleep cycles create REAL commits while templates/ stay pristine.
 */
export function ensureWorkingVault(templateId, customVault = null) {
  if (customVault && (templateId === "custom" || templateId === path.basename(customVault))) {
    initGitRepo(customVault, { initialMessage: "chore(cortex): initialize custom vault" });
    return customVault;
  }

  const safeSlug = assertSafeId(templateId, "templateId");
  const templateSrc = path.join(TEMPLATES_DIR, safeSlug);
  if (!fs.existsSync(templateSrc)) {
    const err = new Error(`Template "${safeSlug}" not found`);
    err.statusCode = 404;
    throw err;
  }

  const workDir = path.join(getWorkspacesDir(), safeSlug);
  if (!fs.existsSync(path.join(workDir, "cortex.config.json"))) {
    copyDirClean(templateSrc, workDir);
  }
  initGitRepo(workDir, {
    initialMessage: `chore(cortex): bootstrap ${safeSlug} workspace from template`,
  });
  return workDir;
}

export function bootstrapAllWorkspaces() {
  const slugs = listTemplateSlugs();
  for (const slug of slugs) {
    try {
      ensureWorkingVault(slug);
    } catch {
      // lazily retry on request
    }
  }
  return slugs;
}

function buildMcpClientConfigs(templateId, vaultDir) {
  const binPath = path.join(REPO_ROOT, "bin", "hypercortex.mjs");
  const vault = loadVault(vaultDir);
  const bootPrompt = buildUniversalBootPrompt(vault);

  const serverEntry = {
    command: "node",
    args: [binPath, "mcp", "--vault", vaultDir],
  };

  const mcpJsonObj = { mcpServers: { hypercortex: serverEntry } };
  const codexToml = `[mcp_servers.hypercortex]\ncommand = "node"\nargs = ["${binPath}", "mcp", "--vault", "${vaultDir}"]`;

  return {
    ok: true,
    templateId,
    vaultName: vault.config.name,
    vaultDir,
    toolsCount: MCP_TOOLS.length,
    tools: MCP_TOOLS,
    universalBootPrompt: bootPrompt,
    clients: {
      claudeCode: {
        name: "Claude Code",
        configPath: ".mcp.json",
        filename: ".mcp.json",
        cliCommand: `claude mcp add hypercortex -- node "${binPath}" mcp --vault "${vaultDir}"`,
        config: mcpJsonObj,
        configJson: JSON.stringify(mcpJsonObj, null, 2),
      },
      cursor: {
        name: "Cursor",
        configPath: ".cursor/mcp.json",
        filename: ".cursor/mcp.json",
        config: mcpJsonObj,
        configJson: JSON.stringify(mcpJsonObj, null, 2),
      },
      antigravity: {
        name: "Antigravity",
        configPath: "~/.gemini/antigravity/mcp_config.json",
        filename: "~/.gemini/antigravity/mcp_config.json",
        config: mcpJsonObj,
        configJson: JSON.stringify(mcpJsonObj, null, 2),
      },
      codex: {
        name: "OpenAI Codex CLI",
        configPath: "~/.codex/config.toml",
        filename: "~/.codex/config.toml",
        config: codexToml,
        configJson: codexToml,
      },
      windsurf: {
        name: "Windsurf",
        configPath: "~/.codeium/windsurf/mcp_config.json",
        filename: "~/.codeium/windsurf/mcp_config.json",
        config: mcpJsonObj,
        configJson: JSON.stringify(mcpJsonObj, null, 2),
      },
    },
  };
}

function buildVaultExportBundle(templateId, workDir) {
  const vault = loadVault(workDir);
  const excludedPaths = Array.isArray(vault.config?.airGapExcludedPaths)
    ? vault.config.airGapExcludedPaths
    : [];
  const files = {};

  const walk = (dir) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.name === ".git" || ent.name === "node_modules" || ent.name === ".cortex-mem-git.json") {
        continue;
      }
      const full = path.join(dir, ent.name);
      const rel = path.relative(workDir, full).replaceAll("\\", "/");
      if (isAirGapPath(rel, excludedPaths)) continue;
      if (ent.isDirectory()) {
        walk(full);
      } else if (ent.isFile() && /\.(md|json|txt)$/i.test(ent.name)) {
        files[rel] = fs.readFileSync(full, "utf8");
      }
    }
  };
  walk(workDir);

  const installScript = [
    `# Run this vault locally with zero dependencies (MIT Open Source)`,
    `npx -y hypercortex-os init ./${templateId}-cortex --template ${templateId}`,
    `npx -y hypercortex-os studio --vault ./${templateId}-cortex --port 4330`,
    `# Or connect Claude Code / Cursor / Antigravity via stdio MCP:`,
    `npx -y hypercortex-os mcp --vault ./${templateId}-cortex`,
  ].join("\n");

  return {
    ok: true,
    vaultId: templateId,
    name: vault.config.name,
    persona: vault.config.persona,
    role: vault.config.role,
    exportedAt: new Date().toISOString(),
    fileCount: Object.keys(files).length,
    stats: vault.stats,
    files,
    installScript,
  };
}

function resolveSafeEditableVaultFile(workDir, rawRelFile, excludedPaths = []) {
  if (typeof rawRelFile !== "string" || !rawRelFile.trim() || rawRelFile.length > 200) {
    const err = new Error('Field "file" must be a non-empty relative path inside the vault.');
    err.statusCode = 400;
    throw err;
  }
  const normalized = rawRelFile.replaceAll("\\", "/").replace(/^\.\//, "").trim();
  if (
    normalized.startsWith("/") ||
    normalized.includes("..") ||
    normalized.startsWith(".git") ||
    normalized.includes("/.git") ||
    normalized.includes("\0")
  ) {
    const err = new Error(`Unsafe vault file path rejected: "${rawRelFile}"`);
    err.statusCode = 400;
    throw err;
  }
  if (isAirGapPath(normalized, excludedPaths)) {
    const err = new Error(`Blocked by Air-Gap Firewall: "${normalized}" cannot be written.`);
    err.statusCode = 403;
    throw err;
  }
  const allowedTarget =
    /^pages\/[a-zA-Z0-9._-]+\.md$/.test(normalized) ||
    /^skills\/[a-zA-Z0-9._-]+\.md$/.test(normalized) ||
    normalized === "cortex.config.json" ||
    normalized === "guardrails.json";
  if (!allowedTarget) {
    const err = new Error(
      `Editable vault path must target pages/*.md, skills/*.md, cortex.config.json, or guardrails.json (got "${normalized}").`
    );
    err.statusCode = 400;
    throw err;
  }

  const absWork = path.resolve(workDir);
  const absTarget = path.resolve(absWork, normalized);
  if (!absTarget.startsWith(absWork + path.sep)) {
    const err = new Error("Path traversal blocked.");
    err.statusCode = 403;
    throw err;
  }
  return { relPath: normalized, fullPath: absTarget };
}

function loadCompanyPackage() {
  const dataPath = path.join(COMPANY_DIR, "company_data.json");
  if (!fs.existsSync(dataPath)) {
    return {
      ok: true,
      companyName: "HyperCortex",
      tagline: "The Deterministic Context OS & Memory Firewall for AI Agents",
      docs: [],
    };
  }
  const meta = JSON.parse(fs.readFileSync(dataPath, "utf8"));
  const docs = (meta.docs || []).map((doc) => {
    let markdown = "";
    if (doc.filename) {
      const mdPath = path.join(COMPANY_DIR, path.basename(doc.filename));
      if (fs.existsSync(mdPath)) {
        markdown = fs.readFileSync(mdPath, "utf8");
      }
    }
    return { ...doc, markdown };
  });
  return {
    ok: true,
    ...meta,
    docs,
  };
}

async function handleApi(req, res, urlObj, { customVault = null, port = DEFAULT_PORT } = {}) {
  const { pathname, searchParams } = urlObj;

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      ...OPEN_CORS_HEADERS,
      "Access-Control-Max-Age": "86400",
    });
    res.end();
    return;
  }

  // 0. Public Stateless Remote HTTP MCP Endpoint (GET /api/mcp & POST /api/mcp)
  if (pathname === "/api/mcp" || pathname === "/api/mcp/") {
    const availableVaults = listTemplateSlugs();
    const defaultVault = availableVaults[0] || "saas-founder";

    if (req.method === "GET") {
      const activeOrigin = `${urlObj.protocol}//${urlObj.host}`;
      sendJson(res, 200, {
        ok: true,
        name: "hypercortex-mcp",
        packageName: "hypercortex-os",
        version: "0.1.0",
        license: "MIT",
        protocol: "MCP JSON-RPC 2.0 over HTTP",
        protocolVersions: ["2025-03-26", "2024-11-05"],
        endpoint: `${PUBLIC_BASE_URL}/api/mcp`,
        activeEndpoint: `${activeOrigin}/api/mcp`,
        auth: "none (free public demo & sandbox)",
        maxBodyBytes: MAX_MCP_BODY_BYTES,
        supportedMethods: [
          "initialize",
          "notifications/initialized",
          "ping",
          "tools/list",
          "tools/call",
          "resources/list",
          "resources/read",
        ],
        defaultVault,
        availableVaults,
        vaultSelection: "Pass ?vault=<slug> query param (default: saas-founder)",
        localStdioAlternatives: [
          "npx -y hypercortex-os mcp",
          "npx -y github:AnupKumarJha/hypercortex mcp",
        ],
        toolsCount: MCP_TOOLS.length,
        tools: MCP_TOOLS.map((t) => ({
          name: t.name,
          description: t.description,
          inputSchema: t.inputSchema,
        })),
        discovery: {
          llmsTxt: `${PUBLIC_BASE_URL}/llms.txt`,
          llmsFullTxt: `${PUBLIC_BASE_URL}/llms-full.txt`,
          wellKnownMcp: `${PUBLIC_BASE_URL}/.well-known/mcp.json`,
          studio: `${PUBLIC_BASE_URL}/studio`,
          github: "https://github.com/AnupKumarJha/hypercortex",
        },
      });
      return;
    }

    if (req.method === "POST") {
      const vaultSlug = searchParams.get("vault") || defaultVault;
      let workDir;
      try {
        workDir = ensureWorkingVault(vaultSlug, customVault);
      } catch (vaultErr) {
        sendJson(res, vaultErr?.statusCode || 404, {
          jsonrpc: "2.0",
          id: null,
          error: {
            code: -32602,
            message: vaultErr?.message || `Unknown vault "${vaultSlug}"`,
            data: { availableVaults },
          },
        });
        return;
      }

      let rpcPayload;
      try {
        rpcPayload = await readJsonBody(req, MAX_MCP_BODY_BYTES);
      } catch (bodyErr) {
        const status = bodyErr?.statusCode || 400;
        sendJson(res, status, {
          jsonrpc: "2.0",
          id: null,
          error: {
            code: status === 413 ? -32000 : -32700,
            message: bodyErr?.message || "Invalid JSON-RPC payload",
          },
        });
        return;
      }

      const rpcRes = handleMcpRequest(rpcPayload, workDir);
      if (rpcRes === null) {
        // JSON-RPC 2.0 notification (e.g. notifications/initialized) -> 202 Accepted
        res.writeHead(202, {
          ...OPEN_CORS_HEADERS,
          "Cache-Control": "no-store",
        });
        res.end();
        return;
      }
      sendJson(res, 200, rpcRes);
      return;
    }

    sendJson(res, 405, {
      ok: false,
      error: "Method not allowed on /api/mcp. Use GET (manifest), POST (JSON-RPC 2.0), or OPTIONS.",
    });
    return;
  }

  // 1. GET /api/health
  if (req.method === "GET" && pathname === "/api/health") {
    const slugs = listTemplateSlugs();
    sendJson(res, 200, {
      ok: true,
      service: "hypercortex-studio",
      packageName: "hypercortex-os",
      version: "0.1.0",
      host: HOST,
      port,
      runtime: process.env.VERCEL === "1" ? "vercel-serverless" : "local-node",
      gitMode: hasGitBinary() ? "native-git" : "serverless-mem-ledger",
      mode: "local-oss",
      liveNotionWrites: false,
      templatesLoaded: slugs.length,
      templates: slugs,
      mcpToolsCount: MCP_TOOLS.length,
      companyDocsReady: fs.existsSync(path.join(COMPANY_DIR, "company_data.json")),
      timestamp: new Date().toISOString(),
    });
    return;
  }

  // 1b. Notion-to-HyperCortex Live Importer (GET /api/import/samples & POST /api/import/compile)
  if (req.method === "GET" && pathname === "/api/import/samples") {
    const samples = listImportSamples();
    sendJson(res, 200, {
      ok: true,
      count: samples.length,
      samples,
    });
    return;
  }

  if (req.method === "POST" && pathname === "/api/import/compile") {
    const body = await readJsonBody(req, 1 * 1024 * 1024);
    let rawMarkdown = typeof body.rawMarkdown === "string" ? body.rawMarkdown : "";
    let title = typeof body.title === "string" ? body.title : "";
    let role = typeof body.role === "string" ? body.role : "";

    if (!rawMarkdown.trim() && typeof body.sampleId === "string" && body.sampleId.trim()) {
      const sample = listImportSamples().find((s) => s.id === body.sampleId.trim());
      if (!sample) {
        sendJson(res, 404, { ok: false, error: `Unknown import sample "${body.sampleId}"` });
        return;
      }
      rawMarkdown = sample.rawMarkdown;
      if (!title) title = sample.title;
      if (!role) role = sample.role;
    }

    const compiled = compileNotionExport({
      title: title || "Imported Notion Workspace",
      rawMarkdown,
      role: role || "AI-Native Operator",
    });
    sendJson(res, 200, compiled);
    return;
  }

  // 1c. Durable Free Cloud & Enterprise Waitlist (POST /api/waitlist & GET /api/waitlist/stats)
  if (req.method === "POST" && pathname === "/api/waitlist") {
    const body = await readJsonBody(req, 32 * 1024);
    const result = await registerWaitlistSignup(body, { workspacesDir: getWorkspacesDir() });
    sendJson(res, 200, result);
    return;
  }

  if (req.method === "GET" && pathname === "/api/waitlist/stats") {
    const stats = await getWaitlistStats({ workspacesDir: getWorkspacesDir() });
    sendJson(res, 200, stats);
    return;
  }

  // 2. GET /api/templates
  if (req.method === "GET" && pathname === "/api/templates") {
    const slugs = listTemplateSlugs();
    const templates = slugs.map((slug) => {
      const workDir = ensureWorkingVault(slug, customVault);
      const v = loadVault(workDir);
      return {
        id: slug,
        name: v.config.name,
        persona: v.config.persona,
        role: v.config.role,
        tagline: v.config.tagline,
        icon: v.config.icon,
        accentColor: v.config.accentColor,
        l0Tokens: v.stats.l0Tokens,
        l0TokenCap: v.stats.l0TokenCap,
        l0WithinCap: v.stats.l0WithinCap,
        totalPages: v.stats.totalPages,
        skillCount: v.stats.skillCount,
        guardrailCount: v.stats.guardrailCount,
        activeFacts: v.stats.activeFacts,
        supersededFacts: v.stats.supersededFacts,
        compressionPct: v.stats.compressionPct,
        samplePrompts: v.config.samplePrompts || [],
      };
    });
    sendJson(res, 200, {
      ok: true,
      templates,
      defaultTemplateId: templates[0]?.id || "saas-founder",
    });
    return;
  }

  // 3. GET /api/vault/:templateId
  const vaultMatch = pathname.match(/^\/api\/vault\/([^/]+)$/);
  if (req.method === "GET" && vaultMatch) {
    const templateId = decodeURIComponent(vaultMatch[1]);
    const workDir = ensureWorkingVault(templateId, customVault);
    const v = loadVault(workDir);
    const audit = auditVaultDirectory(workDir, v);
    sendJson(res, 200, {
      ok: true,
      id: templateId,
      config: v.config,
      guardrails: v.guardrails,
      pages: v.pages,
      skills: v.skills,
      pageStats: v.pageStats,
      stats: v.stats,
      audit,
      gitBranch: getGitBranch(workDir),
      gitLog: getGitLog(workDir, 30),
    });
    return;
  }

  // 4a. POST /api/vault/:templateId/page/save (Notion-like live file edit + Git commit + fresh vault payload)
  const pageSaveMatch = pathname.match(/^\/api\/vault\/([^/]+)\/page\/save$/);
  if (req.method === "POST" && pageSaveMatch) {
    const templateId = decodeURIComponent(pageSaveMatch[1]);
    const workDir = ensureWorkingVault(templateId, customVault);
    const body = await readJsonBody(req, 1 * 1024 * 1024);

    if (typeof body.content !== "string") {
      sendJson(res, 400, { ok: false, error: 'Body must include string field "content"' });
      return;
    }

    const currentVault = loadVault(workDir);
    const requestedFile =
      typeof body.file === "string" && body.file.trim()
        ? body.file.trim()
        : typeof body.pageId === "string" && body.pageId.trim()
          ? `pages/${body.pageId.trim().replace(/\.md$/, "")}.md`
          : "";

    const { relPath, fullPath } = resolveSafeEditableVaultFile(
      workDir,
      requestedFile,
      currentVault.config?.airGapExcludedPaths || []
    );

    const secScan = scanTextForSecrets(body.content, { source: relPath });
    if (!secScan.clean) {
      sendJson(res, 400, {
        ok: false,
        error: `Blocked by PII/Secret Firewall: detected ${secScan.findings.map((f) => f.label).join(", ")}`,
        findings: secScan.findings,
      });
      return;
    }

    // Validate JSON syntax if editing cortex.config.json or guardrails.json
    if (relPath.endsWith(".json")) {
      try {
        JSON.parse(body.content);
      } catch {
        sendJson(res, 400, { ok: false, error: `Invalid JSON syntax in ${relPath}` });
        return;
      }
    }

    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    const prevContent = fs.existsSync(fullPath) ? fs.readFileSync(fullPath, "utf8") : "";
    const normalizedContent = body.content.endsWith("\n") ? body.content : `${body.content}\n`;
    const changed = prevContent !== normalizedContent;

    if (changed) {
      fs.writeFileSync(fullPath, normalizedContent, "utf8");
    }

    const commitMsg =
      typeof body.commitMessage === "string" && body.commitMessage.trim()
        ? body.commitMessage.trim().slice(0, 120)
        : `edit(${templateId}): update ${relPath}`;
    const commitRes = commitFiles(workDir, [relPath], commitMsg);

    const freshVault = loadVault(workDir);
    const freshAudit = auditVaultDirectory(workDir, freshVault);
    const gitLog = getGitLog(workDir, 30);

    sendJson(res, 200, {
      ok: true,
      templateId,
      file: relPath,
      changed,
      commitHash: commitRes.hash,
      shortHash: commitRes.shortHash,
      commitSubject: commitRes.subject,
      gitCommitted: commitRes.committed,
      gitNote: commitRes.note,
      l0Tokens: freshVault.stats.l0Tokens,
      l0WithinCap: freshVault.stats.l0WithinCap,
      vault: {
        id: templateId,
        config: freshVault.config,
        guardrails: freshVault.guardrails,
        pages: freshVault.pages,
        skills: freshVault.skills,
        pageStats: freshVault.pageStats,
        stats: freshVault.stats,
        audit: freshAudit,
        gitBranch: getGitBranch(workDir),
        gitLog,
      },
      stats: freshVault.stats,
      audit: freshAudit,
      gitLog,
    });
    return;
  }

  // 4b. GET /api/vault/:templateId/export (1-Click Downloadable Vault JSON Bundle)
  const vaultExportMatch = pathname.match(/^\/api\/vault\/([^/]+)\/export$/);
  if (req.method === "GET" && vaultExportMatch) {
    const templateId = decodeURIComponent(vaultExportMatch[1]);
    const workDir = ensureWorkingVault(templateId, customVault);
    const bundle = buildVaultExportBundle(templateId, workDir);
    const download = searchParams.get("download") === "1" || searchParams.get("download") === "true";
    const body = JSON.stringify(bundle, null, 2);
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...OPEN_CORS_HEADERS,
      ...(download
        ? { "Content-Disposition": `attachment; filename="hypercortex-${templateId}-vault.json"` }
        : {}),
    });
    res.end(body);
    return;
  }

  // 4. POST /api/vault/:templateId/page/:pageId
  const pageEditMatch = pathname.match(/^\/api\/vault\/([^/]+)\/page\/([^/]+)$/);
  if (req.method === "POST" && pageEditMatch) {
    const templateId = decodeURIComponent(pageEditMatch[1]);
    const pageId = decodeURIComponent(pageEditMatch[2]);
    const workDir = ensureWorkingVault(templateId, customVault);
    const body = await readJsonBody(req);
    if (typeof body.content !== "string") {
      sendJson(res, 400, { ok: false, error: 'Body must include string field "content"' });
      return;
    }

    // Block raw secrets from being committed into vault pages
    const secScan = scanTextForSecrets(body.content, { source: `page:${pageId}` });
    if (!secScan.clean) {
      sendJson(res, 400, {
        ok: false,
        error: `Blocked by PII/Secret Firewall: detected ${secScan.findings.map((f) => f.label).join(", ")}`,
        findings: secScan.findings,
      });
      return;
    }

    const beforeVault = loadVault(workDir);
    const oldTokens = beforeVault.pageStats[pageId]?.tokens || 0;
    const saved = savePageMarkdown(workDir, pageId, body.content);
    const commitRes = commitFiles(
      workDir,
      [saved.relPath],
      `edit(${templateId}): update ${saved.page?.title || pageId}`
    );

    sendJson(res, 200, {
      ok: true,
      templateId,
      pageId,
      page: saved.page,
      words: saved.words,
      tokens: saved.tokens,
      tokenDelta: saved.tokens - oldTokens,
      commitHash: commitRes.hash,
      shortHash: commitRes.shortHash,
      commitSubject: commitRes.subject,
      gitCommitted: commitRes.committed,
      gitNote: commitRes.note,
      stats: saved.vault.stats,
      gitLog: getGitLog(workDir, 25),
    });
    return;
  }

  // 5. POST /api/vault/:templateId/facts (Bi-Temporal Write & Auto-Supersede)
  const factsMatch = pathname.match(/^\/api\/vault\/([^/]+)\/facts$/);
  if (req.method === "POST" && factsMatch) {
    const templateId = decodeURIComponent(factsMatch[1]);
    const workDir = ensureWorkingVault(templateId, customVault);
    const body = await readJsonBody(req);
    const result = writeFact(workDir, body);
    sendJson(res, 200, {
      ...result,
      gitLog: getGitLog(workDir, 25),
    });
    return;
  }

  // 5b. POST /api/vault/:templateId/episodes
  const episodesMatch = pathname.match(/^\/api\/vault\/([^/]+)\/episodes$/);
  if (req.method === "POST" && episodesMatch) {
    const templateId = decodeURIComponent(episodesMatch[1]);
    const workDir = ensureWorkingVault(templateId, customVault);
    const body = await readJsonBody(req);
    const result = logEpisode(workDir, body);
    sendJson(res, 200, { ...result, gitLog: getGitLog(workDir, 25) });
    return;
  }

  // 5c. POST /api/vault/:templateId/loops/close
  const loopCloseMatch = pathname.match(/^\/api\/vault\/([^/]+)\/loops\/close$/);
  if (req.method === "POST" && loopCloseMatch) {
    const templateId = decodeURIComponent(loopCloseMatch[1]);
    const workDir = ensureWorkingVault(templateId, customVault);
    const body = await readJsonBody(req);
    const result = closeLoop(workDir, body);
    sendJson(res, 200, { ...result, gitLog: getGitLog(workDir, 25) });
    return;
  }

  // 6. POST /api/vault/:templateId/sleep (Letta-Style Sleep-Time Consolidation)
  const sleepMatch = pathname.match(/^\/api\/vault\/([^/]+)\/sleep$/);
  if (req.method === "POST" && sleepMatch) {
    const templateId = decodeURIComponent(sleepMatch[1]);
    const workDir = ensureWorkingVault(templateId, customVault);
    const result = runSleepConsolidation(workDir);
    sendJson(res, 200, {
      ...result,
      gitLog: getGitLog(workDir, 25),
    });
    return;
  }

  // 7. POST /api/vault/:templateId/simulate (Naive Flat-RAG vs HyperCortex)
  const simMatch = pathname.match(/^\/api\/vault\/([^/]+)\/simulate$/);
  if (req.method === "POST" && simMatch) {
    const templateId = decodeURIComponent(simMatch[1]);
    const workDir = ensureWorkingVault(templateId, customVault);
    const body = await readJsonBody(req);
    const query = typeof body.query === "string" ? body.query.trim() : "";
    if (!query) {
      sendJson(res, 400, { ok: false, error: 'Missing required non-empty "query"' });
      return;
    }
    const vault = loadVault(workDir);
    const comparison = simulateComparison(vault, {
      query,
      tokenBudget: Number(body.tokenBudget) || vault.config.defaultTokenBudget || 1800,
    });
    sendJson(res, 200, { ok: true, ...comparison });
    return;
  }

  // 8. POST /api/vault/:templateId/mcp (Live JSON-RPC 2.0 MCP Playground)
  const mcpMatch = pathname.match(/^\/api\/vault\/([^/]+)\/mcp$/);
  if (req.method === "POST" && mcpMatch) {
    const templateId = decodeURIComponent(mcpMatch[1]);
    const workDir = ensureWorkingVault(templateId, customVault);
    const body = await readJsonBody(req);
    const method = typeof body.method === "string" ? body.method : "tools/list";
    const rpcReq = {
      jsonrpc: "2.0",
      id: body.id ?? Date.now(),
      method,
      params: body.params && typeof body.params === "object" ? body.params : {},
    };
    const rpcRes = handleMcpRequest(rpcReq, workDir);
    sendJson(res, 200, {
      ok: true,
      ...(rpcRes && typeof rpcRes === "object" ? rpcRes : {}),
      request: rpcReq,
      response: rpcRes,
    });
    return;
  }

  // 9. GET /api/vault/:templateId/git/log & /diff
  const gitLogMatch = pathname.match(/^\/api\/vault\/([^/]+)\/git\/log$/);
  if (req.method === "GET" && gitLogMatch) {
    const templateId = decodeURIComponent(gitLogMatch[1]);
    const workDir = ensureWorkingVault(templateId, customVault);
    const limit = searchParams.get("limit") || "40";
    sendJson(res, 200, {
      ok: true,
      templateId,
      branch: getGitBranch(workDir),
      commits: getGitLog(workDir, limit),
    });
    return;
  }

  const gitDiffMatch = pathname.match(/^\/api\/vault\/([^/]+)\/git\/diff$/);
  if (req.method === "GET" && gitDiffMatch) {
    const templateId = decodeURIComponent(gitDiffMatch[1]);
    const workDir = ensureWorkingVault(templateId, customVault);
    const from = searchParams.get("from");
    const to = searchParams.get("to") || "HEAD";
    if (!from) {
      sendJson(res, 400, { ok: false, error: 'Query param "from" is required' });
      return;
    }
    const diff = getGitDiff(workDir, from, to);
    sendJson(res, 200, { ok: true, templateId, ...diff });
    return;
  }

  // 10. POST /api/ci/run & GET /api/ci/report
  if (req.method === "POST" && pathname === "/api/ci/run") {
    const report = await runAdversarialCiSuite({ silent: true });
    cachedCiReport = report;
    const wsDir = getWorkspacesDir();
    fs.mkdirSync(wsDir, { recursive: true });
    fs.writeFileSync(
      path.join(wsDir, "ci_report.json"),
      `${JSON.stringify(report, null, 2)}\n`,
      "utf8"
    );
    sendJson(res, 200, { ok: true, ...report });
    return;
  }

  if (req.method === "GET" && pathname === "/api/ci/report") {
    const wsDir = getWorkspacesDir();
    if (!cachedCiReport) {
      const diskPath = path.join(wsDir, "ci_report.json");
      if (fs.existsSync(diskPath)) {
        try {
          cachedCiReport = JSON.parse(fs.readFileSync(diskPath, "utf8"));
        } catch {
          cachedCiReport = null;
        }
      }
    }
    if (!cachedCiReport) {
      cachedCiReport = await runAdversarialCiSuite({ silent: true });
      fs.mkdirSync(wsDir, { recursive: true });
      fs.writeFileSync(
        path.join(wsDir, "ci_report.json"),
        `${JSON.stringify(cachedCiReport, null, 2)}\n`,
        "utf8"
      );
    }
    sendJson(res, 200, { ok: true, ...cachedCiReport });
    return;
  }

  // 11. GET /api/mcp-configs/:templateId
  const mcpCfgMatch = pathname.match(/^\/api\/mcp-configs\/([^/]+)$/);
  if (req.method === "GET" && mcpCfgMatch) {
    const templateId = decodeURIComponent(mcpCfgMatch[1]);
    const workDir = ensureWorkingVault(templateId, customVault);
    sendJson(res, 200, buildMcpClientConfigs(templateId, workDir));
    return;
  }

  // 12. GET /api/company
  if (req.method === "GET" && pathname === "/api/company") {
    sendJson(res, 200, loadCompanyPackage());
    return;
  }

  sendJson(res, 404, { ok: false, error: `Unknown API route: ${req.method} ${pathname}` });
}

function serveStatic(req, res, urlObj) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    sendJson(res, 405, { ok: false, error: "Method not allowed" });
    return;
  }

  let relPath = decodeURIComponent(urlObj.pathname);
  if (relPath === "/") relPath = "/index.html";

  const candidate = path.resolve(PUBLIC_DIR, `.${relPath}`);
  if (!candidate.startsWith(PUBLIC_DIR + path.sep) && candidate !== PUBLIC_DIR) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  let fileToServe = candidate;
  if (!fs.existsSync(fileToServe) || fs.statSync(fileToServe).isDirectory()) {
    const indexPath = path.join(PUBLIC_DIR, "index.html");
    if (!path.extname(relPath) && fs.existsSync(indexPath)) {
      fileToServe = indexPath;
    } else {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not Found");
      return;
    }
  }

  const ext = path.extname(fileToServe).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const content = fs.readFileSync(fileToServe);

  res.writeHead(200, {
    "Content-Type": contentType,
    "Content-Length": content.length,
    "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=60",
  });
  if (req.method === "HEAD") res.end();
  else res.end(content);
}

/**
 * Exported API dispatcher shared by local Studio server AND Vercel serverless api/index.mjs.
 */
export async function handleStudioApiRequest(req, res, urlObj, opts = {}) {
  try {
    await handleApi(req, res, urlObj, opts);
  } catch (err) {
    const status =
      err?.statusCode ||
      (/Unsafe|Invalid|Missing|rejected/i.test(err?.message || "") ? 400 : 500);
    sendJson(res, status, {
      ok: false,
      error: err?.message || "Internal Studio server error",
    });
  }
}

/**
 * Serves src/studio/public/index.html rewritten cleanly for mounted subpaths (e.g. /studio on Vercel)
 * so Studio's /styles.css and /app.js never collide with the landing site's root assets.
 */
export function serveStudioHtmlForSubpath(res, basePath = "/studio") {
  const indexPath = path.join(PUBLIC_DIR, "index.html");
  if (!fs.existsSync(indexPath)) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("HyperCortex Studio index.html not found");
    return;
  }
  const cleanBase = String(basePath || "/studio").replace(/\/+$/, "");
  const html = fs
    .readFileSync(indexPath, "utf8")
    .replace('href="/styles.css"', `href="${cleanBase}/styles.css"`)
    .replace('src="/app.js"', `src="${cleanBase}/app.js"`);
  const buf = Buffer.from(html, "utf8");
  res.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    "Content-Length": buf.length,
    "Cache-Control": "no-cache",
  });
  res.end(buf);
}

export function createStudioServer({ port = DEFAULT_PORT, customVault = null } = {}) {
  return http.createServer(async (req, res) => {
    try {
      const urlObj = new URL(req.url || "/", `http://${HOST}:${port}`);
      if (urlObj.pathname.startsWith("/api/")) {
        await handleApi(req, res, urlObj, { customVault, port });
      } else {
        serveStatic(req, res, urlObj);
      }
    } catch (err) {
      const status =
        err?.statusCode ||
        (/Unsafe|Invalid|Missing|rejected/i.test(err?.message || "") ? 400 : 500);
      sendJson(res, status, {
        ok: false,
        error: err?.message || "Internal Studio server error",
      });
    }
  });
}

export function startStudioServer({ port = DEFAULT_PORT, customVault = null } = {}) {
  bootstrapAllWorkspaces();
  const server = createStudioServer({ port, customVault });
  return new Promise((resolve) => {
    server.listen(port, HOST, () => {
      console.log(
        `[hypercortex-studio] Listening on http://${HOST}:${port} (local-first OSS · zero external writes)`
      );
      resolve(server);
    });
    const shutdown = () => server.close(() => process.exit(0));
    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  });
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  startStudioServer({ port: DEFAULT_PORT });
}
