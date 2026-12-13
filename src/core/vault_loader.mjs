/**
 * src/core/vault_loader.mjs — HyperCortex Markdown + YAML + GFM Database Vault Loader
 *
 * Parses any HyperCortex vault directory:
 *   - cortex.config.json
 *   - guardrails.json
 *   - pages/*.md (YAML frontmatter + Markdown prose OR GFM database tables)
 *   - skills/*.md (Portable Native Agent Skills)
 *
 * Computes accurate BPE-approximate token counts, bi-temporal stats, and
 * supports round-trip Markdown & GFM table writes back to disk.
 * Zero external dependencies.
 */

import fs from "node:fs";
import path from "node:path";
import { assertSafeId } from "./git_store.mjs";
import { isAirGapPath } from "./pii_firewall.mjs";

/**
 * Accurate BPE-approximate token estimator (~1.32 tok/word or chars/3.85).
 */
export function estimateTokens(text) {
  if (!text || !String(text).trim()) return 0;
  const str = String(text);
  const words = (str.trim().match(/\S+/g) || []).length;
  return Math.round(Math.max(words * 1.32, str.length / 3.85));
}

export function wordCount(text) {
  if (!text || !String(text).trim()) return 0;
  return (String(text).trim().match(/\S+/g) || []).length;
}

/**
 * Lightweight zero-dependency YAML frontmatter parser.
 */
export function parseFrontmatter(rawMarkdown) {
  const text = String(rawMarkdown || "").replace(/\r\n/g, "\n");
  const match = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return { meta: {}, body: text.trim() };
  }

  const meta = {};
  const lines = match[1].split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const colonIdx = trimmed.indexOf(":");
    if (colonIdx <= 0) continue;
    const key = trimmed.slice(0, colonIdx).trim();
    let val = trimmed.slice(colonIdx + 1).trim();

    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    } else if (val.startsWith("[") && val.endsWith("]")) {
      const inner = val.slice(1, -1).trim();
      val = inner
        ? inner.split(",").map((item) => item.trim().replace(/^["']|["']$/g, ""))
        : [];
    } else if (val === "true") {
      val = true;
    } else if (val === "false") {
      val = false;
    } else if (/^-?\d+(\.\d+)?$/.test(val)) {
      val = Number(val);
    }

    meta[key] = val;
  }

  return { meta, body: match[2].trim() };
}

export function serializeFrontmatter(meta) {
  const orderedKeys = [
    "id",
    "title",
    "icon",
    "tab",
    "section",
    "tier",
    "kind",
    "status",
    "last_edited",
    "is_skill",
    "description",
  ];
  const seen = new Set();
  const lines = ["---"];

  const emit = (k, v) => {
    if (v === undefined || v === null) return;
    if (Array.isArray(v)) {
      lines.push(`${k}: [${v.join(", ")}]`);
    } else {
      const str = String(v);
      const needsQuotes = /[:#]/.test(str) && !str.startsWith('"');
      lines.push(`${k}: ${needsQuotes ? JSON.stringify(str) : str}`);
    }
  };

  for (const k of orderedKeys) {
    if (Object.prototype.hasOwnProperty.call(meta, k)) {
      seen.add(k);
      emit(k, meta[k]);
    }
  }
  for (const [k, v] of Object.entries(meta)) {
    if (!seen.has(k)) emit(k, v);
  }
  lines.push("---");
  return lines.join("\n");
}

function splitMarkdownRow(line) {
  let inner = line.trim();
  if (inner.startsWith("|")) inner = inner.slice(1);
  if (inner.endsWith("|")) inner = inner.slice(0, -1);

  const cells = [];
  let cur = "";
  for (let i = 0; i < inner.length; i++) {
    if (inner[i] === "\\" && inner[i + 1] === "|") {
      cur += "|";
      i += 1;
    } else if (inner[i] === "|") {
      cells.push(cur.trim());
      cur = "";
    } else {
      cur += inner[i];
    }
  }
  cells.push(cur.trim());
  return cells;
}

/**
 * Extracts the first GFM table from a Markdown body.
 */
export function parseGfmTable(body) {
  const lines = String(body || "").replace(/\r\n/g, "\n").split("\n");
  let headerIdx = -1;

  for (let i = 0; i < lines.length - 1; i++) {
    const cur = lines[i].trim();
    const next = lines[i + 1].trim();
    if (cur.includes("|") && /^\|?[\s:-]+\|[\s|:-]*$/.test(next)) {
      headerIdx = i;
      break;
    }
  }

  if (headerIdx === -1) {
    return { columns: [], rows: [], beforeTable: body.trim(), afterTable: "" };
  }

  const columns = splitMarkdownRow(lines[headerIdx]);
  const rows = [];
  let endIdx = headerIdx + 2;

  while (endIdx < lines.length) {
    const line = lines[endIdx].trim();
    if (!line || !line.includes("|")) break;
    const vals = splitMarkdownRow(line);
    const rowObj = {};
    columns.forEach((col, cIdx) => {
      rowObj[col] = vals[cIdx] ?? "";
    });
    rows.push(rowObj);
    endIdx += 1;
  }

  return {
    columns,
    rows,
    beforeTable: lines.slice(0, headerIdx).join("\n").trim(),
    afterTable: lines.slice(endIdx).join("\n").trim(),
  };
}

export function serializeGfmTable(columns, rows) {
  const esc = (v) => String(v ?? "").replace(/[\r\n]+/g, " ").replaceAll("|", "\\|").trim();
  const header = `| ${columns.map(esc).join(" | ")} |`;
  const sep = `| ${columns.map(() => "---").join(" | ")} |`;
  const dataLines = rows.map((r) => `| ${columns.map((c) => esc(r[c])).join(" | ")} |`);
  return [header, sep, ...dataLines].join("\n");
}

function stripLeadingH1(body) {
  const lines = String(body || "").replace(/\r\n/g, "\n").split("\n");
  if (lines.length && /^#\s+/.test(lines[0].trim())) {
    return lines.slice(1).join("\n").trim();
  }
  return String(body || "").trim();
}

export function serializePageText(page) {
  if (!page) return "";
  if (page.kind === "database") {
    const cols = Array.isArray(page.columns) ? page.columns : [];
    const rows = Array.isArray(page.rows) ? page.rows : [];
    const parts = [page.title || ""];
    if (page.intro) parts.push(page.intro);
    if (cols.length) parts.push(cols.join(" | "));
    for (const r of rows) {
      parts.push(cols.map((c) => `${c}: ${r[c] ?? ""}`).join(" | "));
    }
    return parts.join("\n");
  }
  return `${page.title || ""}\n${page.content || ""}`;
}

export function isSupersededFactRow(row) {
  if (!row || typeof row !== "object") return false;
  const status = String(row.Status || row.status || "").toUpperCase();
  const conf = String(row.Confidence || row.confidence || "").toUpperCase();
  if (
    status.includes("SUPERSEDED") ||
    status.includes("EXPIRED") ||
    status.includes("ARCHIVED") ||
    conf.includes("SUPERSEDED") ||
    conf.includes("EXPIRED")
  ) {
    return true;
  }
  const inv = String(row.Invalid_At || row.invalid_at || "").trim();
  if (inv && !/^(null|—|-|none|n\/a)$/i.test(inv)) return true;
  const sup = String(row.Superseded_By || row.superseded_by || "").trim();
  if (sup && !/^(—|-|none|null|n\/a|\(active\)|—\s*\(active\))$/i.test(sup)) return true;
  return false;
}

function readJsonSafe(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

/**
 * Loads and normalizes a complete HyperCortex vault from disk.
 */
export function loadVault(vaultDir) {
  const absDir = path.resolve(vaultDir);
  if (!fs.existsSync(absDir)) {
    const err = new Error(`Vault directory not found: ${absDir}`);
    err.statusCode = 404;
    throw err;
  }

  const defaultConfig = {
    id: path.basename(absDir),
    name: path.basename(absDir),
    persona: "Default Operator",
    role: "AI-Native Workspace",
    tagline: "Deterministic local-first Cortex vault.",
    icon: "🧠",
    accentColor: "#2563EB",
    defaultTokenBudget: 1800,
    l0TokenCap: 850,
    tabs: ["Core RAM", "Tri-Memory", "Vaults", "Skills"],
    bootPageIds: ["about", "core-ram", "tension-radar", "concept-index"],
    airGapExcludedPaths: ["vault/secrets-placeholder.md"],
    replyContract: {
      language: "English",
      style: "BLUF",
      epistemicTags: ["VERIFIED", "UNVERIFIED", "HYPOTHESIS"],
    },
  };

  const rawConfig = readJsonSafe(path.join(absDir, "cortex.config.json"), {});
  const config = { ...defaultConfig, ...rawConfig };
  const guardrails = readJsonSafe(path.join(absDir, "guardrails.json"), {
    version: "1.0",
    detectors: [],
  });

  const excludedPaths = Array.isArray(config.airGapExcludedPaths)
    ? config.airGapExcludedPaths
    : [];

  // Load pages/*.md
  const pagesDir = path.join(absDir, "pages");
  const pages = [];
  const pageStats = {};

  if (fs.existsSync(pagesDir)) {
    const files = fs
      .readdirSync(pagesDir)
      .filter((f) => f.endsWith(".md"))
      .sort((a, b) => a.localeCompare(b));

    for (const fname of files) {
      const relPath = path.posix.join("pages", fname);
      if (isAirGapPath(relPath, excludedPaths)) continue;

      const raw = fs.readFileSync(path.join(pagesDir, fname), "utf8");
      const { meta, body } = parseFrontmatter(raw);
      const id = String(meta.id || fname.replace(/\.md$/, ""));
      const strippedBody = stripLeadingH1(body);
      const kind = String(meta.kind || "page").toLowerCase();

      const pageObj = {
        id,
        filename: fname,
        relPath,
        title: String(meta.title || id),
        icon: String(meta.icon || (kind === "database" ? "🗃️" : "📄")),
        tab: String(meta.tab || (config.tabs && config.tabs[0]) || "Core RAM"),
        section: String(meta.section || meta.tier || "General"),
        tier: String(meta.tier || "L1"),
        kind,
        status: String(meta.status || "Active"),
        lastEdited: String(meta.last_edited || meta.lastEdited || "2026-12-13"),
        content: strippedBody,
        _meta: meta,
      };

      if (kind === "database") {
        const parsedTable = parseGfmTable(strippedBody);
        pageObj.columns = parsedTable.columns;
        pageObj.rows = parsedTable.rows;
        pageObj.intro = parsedTable.beforeTable;
        pageObj.outro = parsedTable.afterTable;
      }

      const serialized = serializePageText(pageObj);
      pageStats[id] = {
        words: wordCount(serialized),
        tokens: estimateTokens(serialized),
      };
      pages.push(pageObj);
    }
  }

  // Sort pages cleanly: L0 in bootPageIds order, then L1, then L2
  const bootOrder = new Map((config.bootPageIds || []).map((id, i) => [id, i]));
  const tierRank = { L0: 0, L1: 1, L2: 2, L3: 3 };
  pages.sort((a, b) => {
    const ta = tierRank[a.tier] ?? 2;
    const tb = tierRank[b.tier] ?? 2;
    if (ta !== tb) return ta - tb;
    if (ta === 0) {
      const oa = bootOrder.has(a.id) ? bootOrder.get(a.id) : 99;
      const ob = bootOrder.has(b.id) ? bootOrder.get(b.id) : 99;
      if (oa !== ob) return oa - ob;
    }
    return a.title.localeCompare(b.title);
  });

  // Load skills/*.md
  const skillsDir = path.join(absDir, "skills");
  const skills = [];
  if (fs.existsSync(skillsDir)) {
    const sfiles = fs
      .readdirSync(skillsDir)
      .filter((f) => f.endsWith(".md"))
      .sort((a, b) => a.localeCompare(b));

    for (const fname of sfiles) {
      const relPath = path.posix.join("skills", fname);
      if (isAirGapPath(relPath, excludedPaths)) continue;
      const raw = fs.readFileSync(path.join(skillsDir, fname), "utf8");
      const { meta, body } = parseFrontmatter(raw);
      const id = String(meta.id || fname.replace(/\.md$/, ""));
      const content = stripLeadingH1(body);
      skills.push({
        id,
        filename: fname,
        relPath,
        title: String(meta.title || id),
        icon: String(meta.icon || "🧩"),
        description: String(meta.description || ""),
        content,
        tokens: estimateTokens(content),
      });
    }
  }

  // Compute aggregate metrics & bi-temporal fact statistics
  const bootIds = Array.isArray(config.bootPageIds) && config.bootPageIds.length
    ? config.bootPageIds
    : pages.filter((p) => p.tier === "L0").map((p) => p.id);
  const bootSet = new Set(bootIds);

  let l0Tokens = 0;
  let totalPageTokens = 0;
  for (const p of pages) {
    const t = pageStats[p.id]?.tokens || 0;
    totalPageTokens += t;
    if (bootSet.has(p.id)) l0Tokens += t;
  }
  const totalSkillTokens = skills.reduce((s, sk) => s + sk.tokens, 0);
  const totalTokens = totalPageTokens + totalSkillTokens;

  // Analyze semantic-facts database for active/superseded counts & entity conflicts
  const factsPage = pages.find(
    (p) => p.kind === "database" && /semantic[-_ ]?facts|fact[-_ ]?graph/i.test(`${p.id} ${p.title}`)
  );
  let activeFacts = 0;
  let supersededFacts = 0;
  const activeEntityCounts = new Map();

  if (factsPage && Array.isArray(factsPage.rows)) {
    for (const row of factsPage.rows) {
      if (isSupersededFactRow(row)) {
        supersededFacts += 1;
      } else {
        activeFacts += 1;
        const entityKey = String(row.Entity || row.entity || "").trim().toLowerCase();
        if (entityKey) {
          activeEntityCounts.set(entityKey, (activeEntityCounts.get(entityKey) || 0) + 1);
        }
      }
    }
  }

  let activeConflicts = 0;
  for (const count of activeEntityCounts.values()) {
    if (count > 1) activeConflicts += 1;
  }

  const l0TokenCap = Number(config.l0TokenCap) || 850;
  // Realistic Naive Flat-RAG baseline tokens (full uncompacted dump + unpruned logs/superseded history)
  const naiveFlatRagTokens = Math.max(
    5400,
    Math.round(totalTokens * 1.9 + supersededFacts * 220)
  );
  const compressionPct = Number(((1 - l0Tokens / naiveFlatRagTokens) * 100).toFixed(1));

  // Derive tabs cleanly from config + actual pages
  const tabSet = new Set(Array.isArray(config.tabs) ? config.tabs : []);
  for (const p of pages) {
    if (p.tab) tabSet.add(p.tab);
  }
  if (skills.length) tabSet.add("Skills");

  return {
    id: config.id,
    vaultDir: absDir,
    config: {
      ...config,
      tabs: [...tabSet],
      bootPageIds: bootIds,
    },
    guardrails,
    pages: pages.map(({ _meta, ...rest }) => rest),
    skills,
    pageStats,
    stats: {
      l0Tokens,
      l0TokenCap,
      l0WithinCap: l0Tokens <= l0TokenCap,
      totalTokens,
      totalPages: pages.length,
      skillCount: skills.length,
      guardrailCount: (guardrails.detectors || []).length + 2, // +2 built-in universal firewalls
      activeFacts,
      supersededFacts,
      activeConflicts,
      naiveFlatRagTokens,
      compressionPct,
    },
  };
}

/**
 * Finds the exact markdown file for a given pageId inside vaultDir/pages/.
 */
export function resolvePageFile(vaultDir, pageId) {
  assertSafeId(pageId, "pageId");
  const pagesDir = path.join(path.resolve(vaultDir), "pages");
  if (!fs.existsSync(pagesDir)) return null;

  const direct = path.join(pagesDir, `${pageId}.md`);
  if (fs.existsSync(direct)) {
    return { fullPath: direct, relPath: path.posix.join("pages", `${pageId}.md`) };
  }

  for (const fname of fs.readdirSync(pagesDir)) {
    if (!fname.endsWith(".md")) continue;
    const full = path.join(pagesDir, fname);
    const { meta } = parseFrontmatter(fs.readFileSync(full, "utf8"));
    if (String(meta.id || fname.replace(/\.md$/, "")) === pageId) {
      return { fullPath: full, relPath: path.posix.join("pages", fname) };
    }
  }
  return null;
}

/**
 * Saves updated Markdown prose/table content for a page back to disk, preserving YAML frontmatter.
 */
export function savePageMarkdown(vaultDir, pageId, newContent) {
  const located = resolvePageFile(vaultDir, pageId);
  if (!located) {
    const err = new Error(`Page "${pageId}" not found in vault`);
    err.statusCode = 404;
    throw err;
  }

  const raw = fs.readFileSync(located.fullPath, "utf8");
  const { meta, body } = parseFrontmatter(raw);
  const existingStripped = stripLeadingH1(body);
  const normalizedNew = String(newContent ?? "").replace(/\r\n/g, "\n").trim();
  const changed = existingStripped !== normalizedNew;

  if (changed) {
    meta.last_edited = new Date().toISOString().slice(0, 10);
    const title = String(meta.title || pageId);
    const icon = String(meta.icon || "📄");
    const rebuilt = `${serializeFrontmatter(meta)}\n\n# ${icon} ${title}\n\n${normalizedNew}\n`;
    fs.writeFileSync(located.fullPath, rebuilt, "utf8");
  }

  const updatedVault = loadVault(vaultDir);
  const page = updatedVault.pages.find((p) => p.id === pageId);
  const stats = updatedVault.pageStats[pageId] || { words: 0, tokens: 0 };

  return {
    changed,
    relPath: located.relPath,
    page,
    words: stats.words,
    tokens: stats.tokens,
    vault: updatedVault,
  };
}

/**
 * Saves updated rows into a database Markdown file preserving frontmatter, heading, intro & outro.
 */
export function saveDatabaseRows(vaultDir, pageId, columns, rows) {
  const located = resolvePageFile(vaultDir, pageId);
  if (!located) {
    const err = new Error(`Database page "${pageId}" not found in vault`);
    err.statusCode = 404;
    throw err;
  }

  const raw = fs.readFileSync(located.fullPath, "utf8");
  const { meta, body } = parseFrontmatter(raw);
  const stripped = stripLeadingH1(body);
  const { beforeTable, afterTable } = parseGfmTable(stripped);

  meta.last_edited = new Date().toISOString().slice(0, 10);
  const title = String(meta.title || pageId);
  const icon = String(meta.icon || "🗃️");
  const tableMd = serializeGfmTable(columns, rows);

  const sections = [`${serializeFrontmatter(meta)}\n\n# ${icon} ${title}`];
  if (beforeTable) sections.push(beforeTable);
  sections.push(tableMd);
  if (afterTable) sections.push(afterTable);

  fs.writeFileSync(located.fullPath, `${sections.join("\n\n")}\n`, "utf8");

  const updatedVault = loadVault(vaultDir);
  const page = updatedVault.pages.find((p) => p.id === pageId);
  return {
    relPath: located.relPath,
    page,
    vault: updatedVault,
  };
}
