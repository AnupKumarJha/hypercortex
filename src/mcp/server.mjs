/**
 * src/mcp/server.mjs — Real Model Context Protocol (MCP) JSON-RPC 2.0 Server
 *
 * Implements newline-delimited JSON-RPC 2.0 over stdio (compatible with Claude Code,
 * Cursor, Antigravity, Codex, Windsurf; protocolVersion 2024-11-05 & 2025-03-26).
 *
 * Exposes 8 production Cortex tools + cortex:// resources, AND exports `handleMcpRequest()`
 * so HyperCortex Studio can run an interactive Live MCP Tool Playground in the browser.
 *
 * Zero external npm dependencies. All diagnostics log exclusively to stderr.
 */

import readline from "node:readline";
import path from "node:path";
import { pathToFileURL } from "node:url";

import {
  closeLoop,
  logEpisode,
  runSleepConsolidation,
  writeFact,
} from "../core/bitemporal.mjs";
import {
  buildUniversalBootPrompt,
  evaluateGuardrails,
  retrieveHyperCortex,
} from "../core/engine.mjs";
import { auditVaultDirectory, isAirGapPath } from "../core/pii_firewall.mjs";
import { loadVault, serializePageText } from "../core/vault_loader.mjs";

const SUPPORTED_VERSIONS = new Set(["2024-11-05", "2025-03-26"]);
const DEFAULT_PROTOCOL_VERSION = "2025-03-26";

export const MCP_TOOLS = [
  {
    name: "cortex_boot",
    description:
      "Cold-boot an AI agent using compact L0 Core RAM (<=850 tokens), Reply Contract, Tension Radar, and active Firewall summary. Zero context choke.",
    inputSchema: {
      type: "object",
      properties: {
        includeTension: {
          type: "boolean",
          description: "Include full L0 page contents (default true).",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "cortex_retrieve",
    description:
      "Run Hybrid Bi-Temporal retrieval (BM25 + Entity PPR + Tension + Recency + Guardrail) strictly under tokenBudget, filtering SUPERSEDED facts and firing active firewalls.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "User query or agent task requiring grounded vault context.",
        },
        tokenBudget: {
          type: "integer",
          description: "Maximum total context tokens (default 1800).",
          minimum: 400,
          maximum: 20000,
        },
      },
      required: ["query"],
      additionalProperties: false,
    },
  },
  {
    name: "cortex_write_fact",
    description:
      "Write a new bi-temporal ACTIVE fact to semantic-facts.md, automatically superseding conflicting ACTIVE rows for the same entity (setting Invalid_At & Superseded_By) and creating an atomic Git commit.",
    inputSchema: {
      type: "object",
      properties: {
        entity: { type: "string", description: "Canonical entity name (e.g. 'ARR', 'Pricing', 'On-Call Owner')." },
        fact: { type: "string", description: "Verified factual statement." },
        confidence: { type: "string", description: "Epistemic tag: [VERIFIED], [UNVERIFIED], or [HYPOTHESIS]." },
        proof: { type: "string", description: "Verifiable proof source (URL, ledger, PR, contract)." },
        validFrom: { type: "string", description: "ISO date YYYY-MM-DD when fact became true." },
        supersedesFactId: { type: "string", description: "Optional explicit Fact_ID to supersede." },
      },
      required: ["entity", "fact"],
      additionalProperties: false,
    },
  },
  {
    name: "cortex_log_episode",
    description:
      "Record an episodic calibration entry (decision, prediction, actual outcome, permanent rule patch) into episodic-ledger.md with a Git commit.",
    inputSchema: {
      type: "object",
      properties: {
        decision: { type: "string", description: "Bet, launch, or decision made." },
        prediction: { type: "string", description: "What was expected to happen." },
        outcome: { type: "string", description: "What actually happened." },
        rulePatch: { type: "string", description: "Permanent behavioral/guardrail rule learned." },
      },
      required: ["decision", "rulePatch"],
      additionalProperties: false,
    },
  },
  {
    name: "cortex_close_loop",
    description:
      "Close an open loop in open-loops.md. Strictly rejects weak/vibe closures without concrete proof (>=8 chars) and commits closure to Git.",
    inputSchema: {
      type: "object",
      properties: {
        loopId: { type: "string", description: "Exact Loop ID (e.g. 'L-01')." },
        closureProof: {
          type: "string",
          description: "Concrete verifiable closure evidence (receipt ID, merged PR URL, confirmation screenshot ref).",
        },
      },
      required: ["loopId", "closureProof"],
      additionalProperties: false,
    },
  },
  {
    name: "cortex_sleep_consolidate",
    description:
      "Run Letta-style offline Sleep-Time Consolidation: sweeps duplicate ACTIVE entity conflicts, audits L0 Core RAM token budget & PII air-gap, logs checkpoint, and creates a Git commit.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "cortex_audit_guardrails",
    description:
      "Audit the vault for secret/PII leaks, air-gap compliance, L0 token cap, and bi-temporal conflicts. Optionally test a candidate prompt against all active guardrails.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Optional prompt to test against Prompt Injection, Air-Gap, and domain guardrails.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "cortex_export_boot_prompt",
    description:
      "Generate a portable (<900-char) multi-model Universal Boot Prompt and MCP connection metadata for the active vault.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
];

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id, result };
}

function jsonRpcError(id, code, message, data) {
  const err = { code, message };
  if (data !== undefined) err.data = data;
  return { jsonrpc: "2.0", id, error: err };
}

function wrapToolResult(payload, isError = false) {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(payload, null, 2),
      },
    ],
    structuredContent: payload,
    isError,
  };
}

function executeTool(name, args, vaultDir) {
  const safeArgs = args && typeof args === "object" ? args : {};

  switch (name) {
    case "cortex_boot": {
      const vault = loadVault(vaultDir);
      const includeTension = safeArgs.includeTension !== false;
      const bootSet = new Set(vault.config.bootPageIds || []);
      const l0Pages = vault.pages
        .filter((p) => bootSet.has(p.id))
        .map((p) => ({
          id: p.id,
          title: p.title,
          icon: p.icon,
          tokens: vault.pageStats[p.id]?.tokens || 0,
          content: includeTension ? p.content : p.content.slice(0, 280),
        }));

      return wrapToolResult({
        ok: true,
        vaultId: vault.id,
        name: vault.config.name,
        persona: vault.config.persona,
        role: vault.config.role,
        l0Tokens: vault.stats.l0Tokens,
        l0TokenCap: vault.stats.l0TokenCap,
        l0WithinCap: vault.stats.l0WithinCap,
        activeFacts: vault.stats.activeFacts,
        supersededFacts: vault.stats.supersededFacts,
        replyContract: vault.config.replyContract,
        activeGuardrails: [
          "PROMPT_INJECTION_GUARD",
          "AIRGAP_PII_GUARD",
          ...(vault.guardrails?.detectors || []).map((d) => d.id),
        ],
        l0Pages,
      });
    }

    case "cortex_retrieve": {
      const vault = loadVault(vaultDir);
      const res = retrieveHyperCortex(vault, {
        query: safeArgs.query,
        tokenBudget: safeArgs.tokenBudget,
      });
      return wrapToolResult({ ok: true, ...res });
    }

    case "cortex_write_fact": {
      const res = writeFact(vaultDir, safeArgs);
      return wrapToolResult(res);
    }

    case "cortex_log_episode": {
      const res = logEpisode(vaultDir, safeArgs);
      return wrapToolResult(res);
    }

    case "cortex_close_loop": {
      const res = closeLoop(vaultDir, safeArgs);
      return wrapToolResult(res);
    }

    case "cortex_sleep_consolidate": {
      const res = runSleepConsolidation(vaultDir);
      return wrapToolResult(res);
    }

    case "cortex_audit_guardrails": {
      const vault = loadVault(vaultDir);
      const audit = auditVaultDirectory(vaultDir, vault);
      const queryProbe = safeArgs.query
        ? evaluateGuardrails(vault, safeArgs.query)
        : null;
      return wrapToolResult({
        ok: audit.ok,
        vaultId: vault.id,
        audit,
        ...(queryProbe !== null ? { queryGuardrailsTriggered: queryProbe } : {}),
      });
    }

    case "cortex_export_boot_prompt": {
      const vault = loadVault(vaultDir);
      const prompt = buildUniversalBootPrompt(vault);
      return wrapToolResult({
        ok: true,
        vaultId: vault.id,
        vaultName: vault.config.name,
        universalBootPrompt: prompt,
      });
    }

    default:
      return null;
  }
}

/**
 * Pure JSON-RPC 2.0 dispatcher — usable BOTH by stdio transport and Studio HTTP playground.
 * Returns null for notifications (requests without `id`).
 */
export function handleMcpRequest(msg, vaultDir) {
  if (!msg || typeof msg !== "object" || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    return jsonRpcError(msg?.id ?? null, -32600, "Invalid JSON-RPC 2.0 request");
  }

  const hasId = Object.prototype.hasOwnProperty.call(msg, "id") && msg.id !== undefined;
  const id = msg.id;
  const method = msg.method;
  const params = msg.params && typeof msg.params === "object" ? msg.params : {};

  // Notifications must NOT produce a response
  if (!hasId || method === "notifications/initialized" || method.startsWith("notifications/")) {
    return null;
  }

  try {
    switch (method) {
      case "initialize": {
        const requestedVer = String(params.protocolVersion || DEFAULT_PROTOCOL_VERSION);
        const negotiated = SUPPORTED_VERSIONS.has(requestedVer)
          ? requestedVer
          : DEFAULT_PROTOCOL_VERSION;
        return jsonRpcResult(id, {
          protocolVersion: negotiated,
          capabilities: {
            tools: { listChanged: false },
            resources: { subscribe: false, listChanged: false },
          },
          serverInfo: {
            name: "hypercortex-mcp",
            version: "0.1.0",
          },
        });
      }

      case "ping":
        return jsonRpcResult(id, {});

      case "tools/list":
        return jsonRpcResult(id, { tools: MCP_TOOLS });

      case "tools/call": {
        const toolName = String(params.name || "");
        const toolArgs = params.arguments || {};
        if (!MCP_TOOLS.some((t) => t.name === toolName)) {
          return jsonRpcError(id, -32601, `Unknown MCP tool: "${toolName}"`);
        }
        try {
          const result = executeTool(toolName, toolArgs, vaultDir);
          return jsonRpcResult(id, result);
        } catch (toolErr) {
          return jsonRpcResult(
            id,
            wrapToolResult(
              {
                ok: false,
                error: toolErr?.message || "Tool execution failed",
                ...(toolErr?.findings ? { findings: toolErr.findings } : {}),
              },
              true
            )
          );
        }
      }

      case "resources/list": {
        const vault = loadVault(vaultDir);
        const resources = [
          ...vault.pages.map((p) => ({
            uri: `cortex://page/${p.id}`,
            name: `${p.icon} ${p.title}`,
            description: `${p.tier} ${p.kind} (${vault.pageStats[p.id]?.tokens || 0} tok)`,
            mimeType: "text/markdown",
          })),
          ...vault.skills.map((s) => ({
            uri: `cortex://skill/${s.id}`,
            name: `${s.icon} Skill: ${s.title}`,
            description: s.description || "Portable Native Skill",
            mimeType: "text/markdown",
          })),
        ];
        return jsonRpcResult(id, { resources });
      }

      case "resources/read": {
        const uri = String(params.uri || "");
        const vault = loadVault(vaultDir);
        if (isAirGapPath(uri.replace(/^cortex:\/\//, ""), vault.config.airGapExcludedPaths)) {
          return jsonRpcError(id, -32003, "Access denied: resource is air-gapped");
        }
        const pageMatch = uri.match(/^cortex:\/\/page\/([^/]+)$/);
        if (pageMatch) {
          const p = vault.pages.find((x) => x.id === pageMatch[1]);
          if (!p) return jsonRpcError(id, -32002, `Resource not found: ${uri}`);
          return jsonRpcResult(id, {
            contents: [
              {
                uri,
                mimeType: "text/markdown",
                text: serializePageText(p),
              },
            ],
          });
        }
        const skillMatch = uri.match(/^cortex:\/\/skill\/([^/]+)$/);
        if (skillMatch) {
          const s = vault.skills.find((x) => x.id === skillMatch[1]);
          if (!s) return jsonRpcError(id, -32002, `Resource not found: ${uri}`);
          return jsonRpcResult(id, {
            contents: [
              {
                uri,
                mimeType: "text/markdown",
                text: `# ${s.title}\n\n${s.description}\n\n${s.content}`,
              },
            ],
          });
        }
        return jsonRpcError(id, -32002, `Unsupported or unknown resource URI: ${uri}`);
      }

      default:
        return jsonRpcError(id, -32601, `Method not found: ${method}`);
    }
  } catch (err) {
    return jsonRpcError(id, -32603, err?.message || "Internal MCP server error");
  }
}

/**
 * Starts the stdio MCP server listening for newline-delimited JSON-RPC 2.0 messages.
 */
export function startStdioMcpServer(vaultDir) {
  const absVault = path.resolve(vaultDir);
  process.stderr.write(`[hypercortex-mcp] v0.1.0 ready on stdio (vault: ${absVault})\n`);

  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });

  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      const errResp = jsonRpcError(null, -32700, "Parse error: invalid JSON");
      process.stdout.write(`${JSON.stringify(errResp)}\n`);
      return;
    }

    const response = handleMcpRequest(parsed, absVault);
    if (response !== null) {
      process.stdout.write(`${JSON.stringify(response)}\n`);
    }
  });

  rl.on("close", () => {
    process.exit(0);
  });
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectRun) {
  const vaultArgIdx = process.argv.indexOf("--vault");
  const vaultPath =
    (vaultArgIdx !== -1 && process.argv[vaultArgIdx + 1]) ||
    process.env.HYPERCORTEX_VAULT ||
    path.resolve(process.cwd(), "templates", "saas-founder");
  startStdioMcpServer(vaultPath);
}
