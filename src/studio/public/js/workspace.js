import {
  api,
  classifyPillTone,
  copyToClipboard,
  countWords,
  escapeHtml,
  estimateTokens,
  formatNum,
  tierBadgeInfo,
} from './api.js';
import { renderInline, renderMarkdown } from './markdown.js';

/**
 * Mode 1 — Authentic Local Notion Workspace View
 * Features:
 *   - Inline Notion-Style Live Markdown Editor + Live Real-Time L0 Token Budget Bar
 *   - Atomic Git Commit via POST /api/vault/:id/page/save (never stale ctx overwrite)
 *   - Graceful Air-Gap 403 / PII Firewall 400 Inline Block Alert
 *   - Interactive GFM Database Table / Cards Views & Live Git History Strip
 */

const dbUIState = {
  viewMode: 'table', // 'table' | 'cards'
  filter: '',
};

const wsEditState = {
  key: null, // `${templateId}:${pageId}`
  editing: false,
  splitPreview: false,
  draft: '',
  commitMessage: '',
  saving: false,
  firewallError: null, // { status, message, findings }
  expandGitLog: false,
  lastSavedSha: null,
};

let activeSaveHandler = null;
let activeCancelHandler = null;

export function isInlineEditorOpen() {
  return Boolean(wsEditState.editing);
}

export function triggerInlineEditorSave() {
  if (wsEditState.editing && typeof activeSaveHandler === 'function') {
    activeSaveHandler();
    return true;
  }
  return false;
}

export function cancelInlineEditor() {
  if (wsEditState.editing && typeof activeCancelHandler === 'function') {
    activeCancelHandler();
    return true;
  }
  return false;
}

export function requestInlineEditForPage(templateId, pageId) {
  wsEditState.key = `${templateId}:${pageId}`;
  wsEditState.editing = true;
  wsEditState.draft = null;
  wsEditState.commitMessage = '';
  wsEditState.firewallError = null;
}

function isPillColumn(colName) {
  return /^(status|type|tier|confidence|stage|priority|tension|owner|gate|severity|category|impact|rule|verdict|risk|decision|action)$/i.test(
    String(colName || '').trim()
  );
}

function isMonoColumn(colName) {
  return /^(fact_id|fact id|id|loop_id|loop id|valid_from|invalid_at|superseded_by|due|date|target|adr_id)$/i.test(
    String(colName || '').trim()
  );
}

function renderCellValue(col, val) {
  const str = String(val ?? '');
  if (!str || str === 'null' || str === 'None' || str === 'NULL') {
    return '<span style="color:var(--ink-muted)">—</span>';
  }
  if (isPillColumn(col)) {
    const tone = classifyPillTone(str);
    return `<span class="badge ${tone}">${escapeHtml(str)}</span>`;
  }
  if (isMonoColumn(col)) {
    return `<span class="mono tabular" style="font-size:12px; color:var(--ink-secondary)">${escapeHtml(str)}</span>`;
  }
  return renderInline(str);
}

function serializeYamlValue(val) {
  const str = String(val);
  const needsQuotes = /[:#]/.test(str) && !str.startsWith('"');
  return needsQuotes ? JSON.stringify(str) : str;
}

/**
 * Wraps clean Notion-style body Markdown in valid YAML frontmatter + H1 heading
 * so POST /api/vault/:id/page/save preserves page tier, kind, tab, icon & metadata.
 */
function composeFullVaultMarkdown(page, editedBody) {
  const raw = String(editedBody ?? '').replace(/\r\n/g, '\n');
  if (/^---\n[\s\S]*?\n---(?:\n|$)/.test(raw.trim())) {
    return raw.endsWith('\n') ? raw : `${raw}\n`;
  }

  const today = new Date().toISOString().slice(0, 10);
  const isSkill = page.kind === 'skill';
  const icon = page.icon || (isSkill ? '🧩' : page.kind === 'database' ? '🗃️' : '📄');
  const title = page.title || page.id;

  const meta = isSkill
    ? {
        id: page.id,
        title,
        icon,
        description: page.description || '',
      }
    : {
        id: page.id,
        title,
        icon,
        tab: page.tab || 'Core RAM',
        section: page.section || page.tier || 'General',
        tier: page.tier || 'L1',
        kind: page.kind || 'page',
        status: page.status || 'Active',
        last_edited: today,
      };

  const lines = ['---'];
  for (const [k, v] of Object.entries(meta)) {
    if (v === undefined || v === null) continue;
    lines.push(`${k}: ${serializeYamlValue(v)}`);
  }
  lines.push('---');

  const cleanBody = raw.trim();
  return `${lines.join('\n')}\n\n# ${icon} ${title}\n\n${cleanBody}\n`;
}

function computeLiveBudget(vault, page, draftText) {
  const cfg = vault?.config || {};
  const bootIds = Array.isArray(cfg.bootPageIds) ? cfg.bootPageIds : [];
  const isL0 = bootIds.includes(page.id) || String(page.tier || '').toUpperCase() === 'L0';
  const l0Cap = Number(cfg.l0TokenCap) || 850;
  const baselineL0 = Number(vault?.stats?.l0Tokens ?? 0);
  const origBody = page.content || page.body || '';
  const origPageTok =
    vault?.pageStats?.[page.id]?.tokens ??
    page.tokens ??
    estimateTokens(`${page.title || ''}\n${origBody}`);
  const draftPageTok = estimateTokens(`${page.title || ''}\n${draftText}`);
  const pageDelta = draftPageTok - origPageTok;
  const projectedL0 = isL0 ? Math.max(0, baselineL0 + pageDelta) : baselineL0;
  const pct = Math.max(4, Math.min(100, Math.round((projectedL0 / Math.max(1, l0Cap)) * 100)));

  let state = 'razor';
  if (projectedL0 > Math.round(l0Cap * 1.15)) state = 'choked';
  else if (projectedL0 > l0Cap) state = 'warn';

  return {
    isL0,
    l0Cap,
    baselineL0,
    projectedL0,
    draftPageTok,
    origPageTok,
    pageDelta,
    pct,
    state,
  };
}

function renderDatabaseSection(page) {
  const cols = Array.isArray(page.columns) ? page.columns : [];
  const allRows = Array.isArray(page.rows) ? page.rows : [];
  const q = dbUIState.filter.trim().toLowerCase();
  const rows = q
    ? allRows.filter((r) => cols.some((c) => String(r[c] ?? '').toLowerCase().includes(q)))
    : allRows;

  const toolbar = `
    <div class="db-toolbar">
      <div class="db-view-switcher" role="tablist" aria-label="Database layout">
        <button type="button" class="db-view-btn${dbUIState.viewMode === 'table' ? ' active' : ''}" data-db-view="table">Table View</button>
        <button type="button" class="db-view-btn${dbUIState.viewMode === 'cards' ? ' active' : ''}" data-db-view="cards">Cards / Board</button>
      </div>
      <div class="db-search-box">
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6">
          <circle cx="7" cy="7" r="4.5" /><line x1="10.5" y1="10.5" x2="14" y2="14" />
        </svg>
        <input id="db-filter-input" type="text" placeholder="Filter ${allRows.length} rows…" value="${escapeHtml(dbUIState.filter)}" aria-label="Filter database rows" />
      </div>
      <span class="badge tabular">${rows.length} / ${allRows.length} rows</span>
    </div>
  `;

  if (!cols.length && page.content) {
    return `<article class="notion-prose">${renderMarkdown(page.content)}</article>`;
  }

  if (!rows.length) {
    return `${toolbar}<div class="empty-state"><strong>No matching rows</strong><span>Try clearing your filter query.</span></div>`;
  }

  if (dbUIState.viewMode === 'cards') {
    const titleCol = cols[0];
    const restCols = cols.slice(1);
    const cards = rows
      .map((r) => {
        const isSuperseded = String(r.Status || r.status || '').toUpperCase() === 'SUPERSEDED';
        const fieldsHtml = restCols
          .map(
            (c) => `
            <div class="db-card-row">
              <span class="db-card-key">${escapeHtml(c)}</span>
              <span class="db-card-val">${renderCellValue(c, r[c])}</span>
            </div>`
          )
          .join('');
        return `
          <article class="db-card" style="${isSuperseded ? 'opacity:0.65;' : ''}">
            <div class="db-card-title">${renderInline(String(r[titleCol] ?? 'Untitled'))}</div>
            <div class="db-card-fields">${fieldsHtml}</div>
          </article>`;
      })
      .join('');
    return `${toolbar}<div class="db-cards-grid">${cards}</div>`;
  }

  const ths = cols.map((c) => `<th>${escapeHtml(c)}</th>`).join('');
  const trs = rows
    .map((r) => {
      const isSuperseded = String(r.Status || r.status || '').toUpperCase() === 'SUPERSEDED';
      const tds = cols.map((c) => `<td>${renderCellValue(c, r[c])}</td>`).join('');
      return `<tr class="${isSuperseded ? 'fact-row-superseded' : ''}">${tds}</tr>`;
    })
    .join('');

  return `
    ${toolbar}
    <div class="md-table-wrap">
      <table class="md-table">
        <thead><tr>${ths}</tr></thead>
        <tbody>${trs}</tbody>
      </table>
    </div>
  `;
}

function renderFirewallAlert(err) {
  if (!err) return '';
  const isAirGap = err.status === 403;
  const codeBadge = isAirGap
    ? 'HTTP 403 · AIR-GAP FIREWALL'
    : err.status === 400
      ? 'HTTP 400 · PII / SECRET FIREWALL'
      : `HTTP ${err.status || 'ERR'} · SAVE BLOCKED`;
  const findings = Array.isArray(err.findings) ? err.findings : [];

  return `
    <div class="firewall-alert" role="alert" aria-live="assertive" id="ws-firewall-alert">
      <div class="firewall-alert-head">
        <span class="badge badge-crimson">${escapeHtml(codeBadge)}</span>
        <strong>${isAirGap ? 'Air-Gap Boundary Blocked Write' : 'Commit Blocked by Deterministic Memory Firewall'}</strong>
        <button type="button" class="icon-btn" id="ws-dismiss-firewall-alert" title="Dismiss alert" aria-label="Dismiss firewall alert" style="margin-left:auto;">✕</button>
      </div>
      <p class="firewall-alert-msg">${escapeHtml(err.message)}</p>
      ${
        findings.length
          ? `<div class="firewall-findings-row">
              ${findings
                .map(
                  (f) => `<span class="badge badge-crimson mono" style="font-size:10.5px;">🛡️ ${escapeHtml(f.label || f.type || 'Sensitive Pattern')}</span>`
                )
                .join('')}
            </div>`
          : ''
      }
      <div class="firewall-alert-hint">Your draft is preserved below. Remove the flagged secret or PII pattern, then click <strong>Save &amp; Commit to Git</strong> again.</div>
    </div>
  `;
}

function renderInlineEditor(vault, page, relPath) {
  const budget = computeLiveBudget(vault, page, wsEditState.draft);
  const deltaSign = budget.pageDelta > 0 ? `+${budget.pageDelta}` : `${budget.pageDelta}`;
  const l0StatusLabel =
    budget.state === 'choked'
      ? 'OVER CAP'
      : budget.state === 'warn'
        ? 'NEAR CAP'
        : 'WITHIN CAP';

  return `
    <section class="inline-editor-shell" aria-label="Inline Notion Markdown Editor">
      <!-- Live Real-Time L0 Token Budget Bar -->
      <div class="inline-editor-budget state-${budget.state}" id="ws-live-l0-bar">
        <div class="inline-budget-left">
          <span class="inline-budget-title">L0 Core RAM Budget</span>
          <div class="inline-budget-track" aria-hidden="true">
            <span class="inline-budget-fill" id="ws-live-l0-fill" style="width:${budget.pct}%"></span>
          </div>
          <span class="inline-budget-nums mono tabular" id="ws-live-l0-nums">
            ${formatNum(budget.projectedL0)} / ${formatNum(budget.l0Cap)} tok
          </span>
          <span class="badge ${budget.state === 'razor' ? 'badge-emerald' : budget.state === 'warn' ? 'badge-amber' : 'badge-crimson'}" id="ws-live-l0-status">
            ${l0StatusLabel}
          </span>
        </div>
        <div class="inline-budget-right mono tabular" id="ws-live-page-meta">
          ${
            budget.isL0
              ? `L0 Resident · Page ${formatNum(budget.draftPageTok)} tok (${deltaSign})`
              : `Page ${formatNum(budget.draftPageTok)} tok (${deltaSign}) · 0 L0 boot impact`
          }
        </div>
      </div>

      ${renderFirewallAlert(wsEditState.firewallError)}

      <!-- Editor Header Strip -->
      <div class="inline-editor-toolbar">
        <div class="inline-editor-file-pill mono">
          <span>${escapeHtml(relPath)}</span>
          <span class="inline-editor-fm-tag" title="YAML frontmatter (tier, kind, tab, icon) is preserved automatically on commit">Frontmatter auto-preserved</span>
        </div>
        <div class="inline-editor-toolbar-right">
          <button type="button" class="btn btn-ghost btn-sm" id="ws-inline-split-btn">
            ${wsEditState.splitPreview ? 'Focus Editor' : 'Split Preview'}
          </button>
          <button type="button" class="btn btn-ghost btn-sm" id="ws-inline-cancel-btn">Cancel</button>
        </div>
      </div>

      <!-- Distraction-Free Markdown Editor (+ Optional Split Notion Preview) -->
      <div class="inline-editor-panes${wsEditState.splitPreview ? ' split' : ''}" id="ws-inline-panes">
        <div class="inline-editor-source">
          <label for="ws-inline-textarea" class="sr-only">Edit Markdown content for ${escapeHtml(page.title)}</label>
          <textarea
            id="ws-inline-textarea"
            class="inline-editor-textarea"
            spellcheck="false"
            placeholder="Write clean Markdown…"
          >${escapeHtml(wsEditState.draft)}</textarea>
        </div>
        <div class="inline-editor-preview${wsEditState.splitPreview ? '' : ' hidden'}" id="ws-inline-preview">
          <div class="editor-preview-label">Live Notion Preview</div>
          <div class="notion-prose" id="ws-inline-preview-content">${wsEditState.splitPreview ? renderMarkdown(wsEditState.draft) : ''}</div>
        </div>
      </div>

      <!-- Atomic Git Commit Footer -->
      <div class="inline-editor-commit-bar">
        <div class="inline-commit-input-wrap">
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="color:var(--ink-tertiary); flex-shrink:0;">
            <circle cx="8" cy="8" r="2.6" />
            <line x1="1.5" y1="8" x2="5.4" y2="8" />
            <line x1="10.6" y1="8" x2="14.5" y2="8" />
          </svg>
          <input
            id="ws-commit-msg-input"
            class="inline-commit-input"
            type="text"
            maxlength="120"
            value="${escapeHtml(wsEditState.commitMessage)}"
            placeholder="Optional Git commit message (e.g. update enterprise pricing floor)…"
            aria-label="Optional Git commit message"
          />
        </div>
        <div class="inline-commit-actions">
          <button type="button" class="btn btn-primary btn-sm" id="ws-inline-save-btn" ${wsEditState.saving ? 'disabled' : ''}>
            <span>${wsEditState.saving ? 'Committing to Git…' : 'Save & Commit to Git'}</span>
            <kbd class="kbd-chip kbd-on-primary">⌘S</kbd>
          </button>
        </div>
      </div>
    </section>
  `;
}

export function renderWorkspaceView(container, ctx) {
  const {
    vault,
    activeTemplateId,
    activePageId,
    onSelectPage,
    onVaultUpdated,
    onVaultMutated,
    onOpenImport,
    onOpenExport,
    onToast,
    onSwitchMode,
  } = ctx;

  activeSaveHandler = null;
  activeCancelHandler = null;

  if (!vault) {
    container.innerHTML = `<div class="loading-center"><div class="loading-spinner"></div><span>Loading vault…</span></div>`;
    return;
  }

  const cfg = vault.config || {};
  const pages = vault.pages || [];
  const skills = (vault.skills || []).map((s) => ({
    ...s,
    kind: 'skill',
    tier: 'L3',
    tab: 'Skills',
    section: 'Native Skills',
    status: s.status || 'Enabled Native Skill',
    lastEdited: s.lastEdited || s.last_edited || '2026-12-13',
  }));
  const allItems = [...pages, ...skills];
  const page = allItems.find((p) => p.id === activePageId) || allItems[0];

  if (!page) {
    container.innerHTML = `<div class="empty-state"><strong>Empty vault</strong><span>No pages found in this starter vault.</span></div>`;
    return;
  }

  const pageKey = `${activeTemplateId}:${page.id}`;
  const isDatabase = page.kind === 'database';
  const isSkill = page.kind === 'skill';
  const rawBody = page.content || page.body || '';
  const relPath = page.relPath || (isSkill ? `skills/${page.id}.md` : `pages/${page.id}.md`);

  // Reset inline edit state cleanly whenever user navigates to a different page or vault
  if (wsEditState.key !== pageKey) {
    wsEditState.key = pageKey;
    wsEditState.editing = false;
    wsEditState.splitPreview = false;
    wsEditState.draft = rawBody;
    wsEditState.commitMessage = '';
    wsEditState.saving = false;
    wsEditState.firewallError = null;
  } else if (wsEditState.draft === null) {
    wsEditState.draft = rawBody;
  }

  const pStat = vault.pageStats && vault.pageStats[page.id];
  const tokens = pStat?.tokens ?? page.tokens ?? estimateTokens(rawBody);
  const words = pStat?.words ?? page.words ?? countWords(rawBody);
  const tierInfo = tierBadgeInfo(page.tier, page.kind);
  const statusTone = classifyPillTone(page.status);

  const bootIds = cfg.bootPageIds || [];
  const bootChips = bootIds
    .map((bid) => {
      const bp = pages.find((p) => p.id === bid);
      if (!bp) return '';
      return `<button type="button" class="boot-jump-chip${bp.id === page.id ? ' active' : ''}" data-jump-page="${escapeHtml(bp.id)}">${escapeHtml(bp.icon || '📄')} ${escapeHtml(bp.title)}</button>`;
    })
    .join('');

  const commits = Array.isArray(vault.gitLog) ? vault.gitLog : [];
  const wrapClass =
    wsEditState.editing && wsEditState.splitPreview
      ? 'view-container notion-db-wrap'
      : isDatabase
        ? 'view-container notion-db-wrap'
        : 'view-container notion-page-wrap';

  container.innerHTML = `
    <div class="${wrapClass}">
      <div class="version-manifesto-bar">
        <div class="manifesto-left">
          <span class="manifesto-code">${escapeHtml(cfg.icon || '◈')} ${escapeHtml(cfg.name || vault.id)}</span>
          <span class="manifesto-tagline" title="${escapeHtml(cfg.tagline || '')}">
            <strong>${escapeHtml(cfg.persona || '')}</strong>${cfg.role ? ` · ${escapeHtml(cfg.role)}` : ''}${cfg.tagline ? ` — ${escapeHtml(cfg.tagline)}` : ''}
          </span>
        </div>
        <div class="manifesto-right">
          ${bootChips}
          <button type="button" class="boot-jump-chip" id="ws-open-bitemporal-btn" title="Mutate & supersede facts live">
            🧬 Fact Lab
          </button>
          <button type="button" class="boot-jump-chip" id="ws-run-sim-btn" title="Simulate Naive Flat-RAG vs HyperCortex">
            ▶ Simulate
          </button>
        </div>
      </div>

      <header class="notion-page-header">
        <div class="notion-page-icon-row">
          <div class="notion-page-icon" aria-hidden="true">${escapeHtml(page.icon || (isDatabase ? '🗃️' : '📄'))}</div>
          <div class="notion-page-actions">
            <button
              type="button"
              class="btn btn-sm${wsEditState.editing ? ' btn-primary' : ''}"
              id="ws-edit-page-btn"
              aria-pressed="${wsEditState.editing}"
              title="${wsEditState.editing ? 'Exit inline Markdown editor' : 'Edit this page inline and commit atomically to Git'}">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                <path d="M11.5 2.5l2 2L5 13H3v-2l8.5-8.5z" />
              </svg>
              <span>${wsEditState.editing ? 'Editing Page' : 'Edit Page'}</span>
            </button>
            <button type="button" class="btn btn-ghost btn-sm" id="ws-import-notion-btn" title="Compile a Notion export into a HyperCortex vault">
              Import Notion
            </button>
            <button type="button" class="btn btn-ghost btn-sm" id="ws-export-vault-btn" title="Download this vault as JSON + local install script">
              Export Vault
            </button>
            <button type="button" class="btn btn-ghost btn-sm" id="ws-copy-md-btn">Copy MD</button>
          </div>
        </div>

        <h1 class="notion-page-title">${escapeHtml(page.title)}</h1>

        <div class="notion-props">
          <span class="badge ${tierInfo.cls}">${tierInfo.label}</span>
          ${page.status ? `<span class="badge ${statusTone}">${escapeHtml(page.status)}</span>` : ''}
          <span class="notion-prop">
            <span class="notion-prop-label">File</span>
            <span class="notion-prop-val mono" style="font-size:11.5px;">${escapeHtml(relPath)}</span>
          </span>
          <span class="notion-prop">
            <span class="notion-prop-label">Edited</span>
            <span class="notion-prop-val tabular">${escapeHtml(page.lastEdited || page.last_edited || '2026-12-13')}</span>
          </span>
          <span class="notion-prop">
            <span class="notion-prop-label">Size</span>
            <span class="notion-prop-val mono tabular">${formatNum(tokens)} tok · ${formatNum(words)} words</span>
          </span>
        </div>
      </header>

      ${
        isSkill && page.description && !wsEditState.editing
          ? `<div class="notion-callout tone-plum"><span class="notion-callout-icon">⚙️</span><div class="notion-callout-body"><strong>Procedural Skill Trigger:</strong> ${renderInline(page.description)}</div></div>`
          : ''
      }

      ${
        wsEditState.editing
          ? renderInlineEditor(vault, page, relPath)
          : isDatabase
            ? `<div id="ws-database-host">${renderDatabaseSection(page)}</div>`
            : `<article class="notion-prose" id="ws-prose-host">${renderMarkdown(rawBody)}</article>`
      }

      <!-- Collapsible Vault Git History Ledger -->
      <details class="stone-card" id="ws-git-history-details" style="margin-top: 32px; padding: 14px 18px;" ${wsEditState.expandGitLog ? 'open' : ''}>
        <summary style="cursor:pointer; font-size:13px; font-weight:600; display:flex; align-items:center; justify-content:space-between; gap:10px;">
          <span>Git Commit History for ${escapeHtml(cfg.name || vault.id)} (Working Copy)</span>
          <span class="badge tabular">${commits.length} commits</span>
        </summary>
        ${
          commits.length
            ? `<div class="git-log-list">
                ${commits
                  .slice(0, 12)
                  .map((c) => {
                    const sha = c.shortHash || (c.hash || '').slice(0, 7);
                    const isFresh = wsEditState.lastSavedSha && sha === wsEditState.lastSavedSha;
                    return `
                  <div class="git-commit-row${isFresh ? ' git-commit-fresh' : ''}">
                    <span class="git-hash">${escapeHtml(sha)}</span>
                    <span class="git-subject" title="${escapeHtml(c.subject || '')}">${escapeHtml(c.subject || '')}</span>
                    <span class="git-date">${escapeHtml((c.date || '').slice(0, 10))}</span>
                  </div>`;
                  })
                  .join('')}
              </div>`
            : `<div style="padding-top:10px; font-size:12px; color:var(--ink-tertiary)">Edit any page or commit a bi-temporal fact to generate live Git commits.</div>`
        }
      </details>
    </div>
  `;

  container.querySelectorAll('[data-jump-page]').forEach((btn) => {
    btn.addEventListener('click', () => onSelectPage(btn.dataset.jumpPage));
  });
  container.querySelector('#ws-open-bitemporal-btn')?.addEventListener('click', () => onSwitchMode('bitemporal'));
  container.querySelector('#ws-run-sim-btn')?.addEventListener('click', () => onSwitchMode('simulator'));
  container.querySelector('#ws-import-notion-btn')?.addEventListener('click', () => onOpenImport?.());
  container.querySelector('#ws-export-vault-btn')?.addEventListener('click', () => onOpenExport?.());

  const enterEdit = () => {
    wsEditState.key = pageKey;
    wsEditState.editing = true;
    wsEditState.draft = rawBody;
    wsEditState.commitMessage = '';
    wsEditState.firewallError = null;
    renderWorkspaceView(container, ctx);
    const ta = container.querySelector('#ws-inline-textarea');
    if (ta) {
      ta.focus();
      ta.setSelectionRange(ta.value.length, ta.value.length);
    }
  };

  const exitEdit = () => {
    wsEditState.editing = false;
    wsEditState.firewallError = null;
    wsEditState.saving = false;
    renderWorkspaceView(container, ctx);
  };

  container.querySelector('#ws-edit-page-btn')?.addEventListener('click', () => {
    if (wsEditState.editing) exitEdit();
    else enterEdit();
  });

  container.querySelector('#ws-copy-md-btn')?.addEventListener('click', async () => {
    const textToCopy = wsEditState.editing ? wsEditState.draft : rawBody;
    const ok = await copyToClipboard(textToCopy);
    onToast(ok ? `Copied "${page.title}" Markdown` : 'Clipboard copy failed', ok ? 'success' : 'error');
  });

  if (wsEditState.editing) {
    const textarea = container.querySelector('#ws-inline-textarea');
    const commitInput = container.querySelector('#ws-commit-msg-input');
    const saveBtn = container.querySelector('#ws-inline-save-btn');
    const cancelBtn = container.querySelector('#ws-inline-cancel-btn');
    const splitBtn = container.querySelector('#ws-inline-split-btn');
    const previewContent = container.querySelector('#ws-inline-preview-content');
    const l0Bar = container.querySelector('#ws-live-l0-bar');
    const l0Fill = container.querySelector('#ws-live-l0-fill');
    const l0Nums = container.querySelector('#ws-live-l0-nums');
    const l0Status = container.querySelector('#ws-live-l0-status');
    const pageMeta = container.querySelector('#ws-live-page-meta');

    const updateLiveMeters = () => {
      wsEditState.draft = textarea.value;
      const b = computeLiveBudget(vault, page, textarea.value);
      if (l0Bar) {
        l0Bar.classList.remove('state-razor', 'state-warn', 'state-choked');
        l0Bar.classList.add(`state-${b.state}`);
      }
      if (l0Fill) l0Fill.style.width = `${b.pct}%`;
      if (l0Nums) l0Nums.textContent = `${formatNum(b.projectedL0)} / ${formatNum(b.l0Cap)} tok`;
      if (l0Status) {
        l0Status.className = `badge ${b.state === 'razor' ? 'badge-emerald' : b.state === 'warn' ? 'badge-amber' : 'badge-crimson'}`;
        l0Status.textContent =
          b.state === 'choked' ? 'OVER CAP' : b.state === 'warn' ? 'NEAR CAP' : 'WITHIN CAP';
      }
      if (pageMeta) {
        const sign = b.pageDelta > 0 ? `+${b.pageDelta}` : `${b.pageDelta}`;
        pageMeta.textContent = b.isL0
          ? `L0 Resident · Page ${formatNum(b.draftPageTok)} tok (${sign})`
          : `Page ${formatNum(b.draftPageTok)} tok (${sign}) · 0 L0 boot impact`;
      }
      if (wsEditState.splitPreview && previewContent) {
        previewContent.innerHTML = renderMarkdown(textarea.value);
      }
    };

    const handleCommitSave = async () => {
      if (wsEditState.saving) return;
      wsEditState.saving = true;
      wsEditState.firewallError = null;
      if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.querySelector('span').textContent = 'Committing to Git…';
      }

      const fullFileMarkdown = composeFullVaultMarkdown(page, wsEditState.draft);
      const customMsg = (wsEditState.commitMessage || '').trim();

      try {
        const res = await api.saveVaultPage(activeTemplateId, {
          file: relPath,
          pageId: page.id,
          content: fullFileMarkdown,
          ...(customMsg ? { commitMessage: customMsg } : {}),
        });

        const sha = res.shortHash || (res.commitHash && String(res.commitHash).slice(0, 7)) || null;
        const nextL0 = res.l0Tokens ?? res.stats?.l0Tokens ?? vault.stats?.l0Tokens ?? 0;
        const l0Cap = res.vault?.config?.l0TokenCap ?? cfg.l0TokenCap ?? 850;

        wsEditState.editing = false;
        wsEditState.saving = false;
        wsEditState.commitMessage = '';
        wsEditState.firewallError = null;
        wsEditState.expandGitLog = true;
        wsEditState.lastSavedSha = sha;

        // Clean atomic state update in app.js — NEVER stale ctx overwrite!
        if (res.vault && typeof onVaultUpdated === 'function') {
          onVaultUpdated(activeTemplateId, res.vault);
        } else if (typeof onVaultMutated === 'function') {
          await onVaultMutated();
        }

        const msg = res.changed === false
          ? `No changes to commit · L0: ${formatNum(nextL0)}/${formatNum(l0Cap)} tok`
          : sha
            ? `Committed ${sha} · L0: ${formatNum(nextL0)}/${formatNum(l0Cap)} tok`
            : `Saved ${relPath} · L0: ${formatNum(nextL0)}/${formatNum(l0Cap)} tok`;
        onToast(msg, 'success');
      } catch (err) {
        wsEditState.saving = false;
        wsEditState.firewallError = {
          status: err.status || 400,
          message: err.message || 'Save blocked',
          findings: err.data?.findings || [],
        };
        onToast(
          err.status === 403
            ? `Air-Gap Firewall (403): ${err.message}`
            : err.status === 400
              ? `PII Firewall (400): ${err.message}`
              : `Save failed: ${err.message}`,
          'error'
        );
        renderWorkspaceView(container, ctx);
        container.querySelector('#ws-inline-textarea')?.focus();
      }
    };

    activeSaveHandler = handleCommitSave;
    activeCancelHandler = exitEdit;

    textarea?.addEventListener('input', updateLiveMeters);
    commitInput?.addEventListener('input', () => {
      wsEditState.commitMessage = commitInput.value;
    });
    commitInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleCommitSave();
      }
    });
    saveBtn?.addEventListener('click', handleCommitSave);
    cancelBtn?.addEventListener('click', exitEdit);
    splitBtn?.addEventListener('click', () => {
      wsEditState.splitPreview = !wsEditState.splitPreview;
      renderWorkspaceView(container, ctx);
      container.querySelector('#ws-inline-textarea')?.focus();
    });
    container.querySelector('#ws-dismiss-firewall-alert')?.addEventListener('click', () => {
      wsEditState.firewallError = null;
      renderWorkspaceView(container, ctx);
      container.querySelector('#ws-inline-textarea')?.focus();
    });
  } else {
    container.querySelectorAll('.md-task-item input[type="checkbox"]').forEach((cb) => {
      cb.addEventListener('change', () => {
        cb.closest('.md-task-item')?.classList.toggle('checked', cb.checked);
      });
    });

    container.querySelectorAll('.md-copy-code').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const ok = await copyToClipboard(btn.dataset.code || '');
        if (ok) {
          btn.textContent = 'Copied';
          setTimeout(() => (btn.textContent = 'Copy'), 1200);
        }
      });
    });

    const bindDatabaseControls = () => {
      const dbHost = container.querySelector('#ws-database-host');
      if (!dbHost) return;
      dbHost.querySelectorAll('[data-db-view]').forEach((btn) => {
        btn.addEventListener('click', () => {
          dbUIState.viewMode = btn.dataset.dbView;
          dbHost.innerHTML = renderDatabaseSection(page);
          bindDatabaseControls();
        });
      });
      const filterInput = dbHost.querySelector('#db-filter-input');
      if (filterInput) {
        filterInput.addEventListener('input', (e) => {
          const pos = e.target.selectionStart;
          dbUIState.filter = e.target.value;
          dbHost.innerHTML = renderDatabaseSection(page);
          bindDatabaseControls();
          const nextInput = dbHost.querySelector('#db-filter-input');
          if (nextInput) {
            nextInput.focus();
            nextInput.setSelectionRange(pos, pos);
          }
        });
      }
    };
    bindDatabaseControls();
  }
}
