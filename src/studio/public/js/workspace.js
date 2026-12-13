import {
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
 * Mode 1 — Authentic Local Notion Workspace View + Live Git History Strip
 */

const dbUIState = {
  viewMode: 'table', // 'table' | 'cards'
  filter: '',
};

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

export function renderWorkspaceView(container, ctx) {
  const { vault, activePageId, onSelectPage, onOpenEditor, onToast, onSwitchMode } = ctx;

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

  const isDatabase = page.kind === 'database';
  const isSkill = page.kind === 'skill';
  const rawBody = page.content || page.body || '';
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
  const wrapClass = isDatabase ? 'view-container notion-db-wrap' : 'view-container notion-page-wrap';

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
            ${
              !isSkill
                ? `<button type="button" class="btn btn-sm" id="ws-edit-page-btn" title="Edit Markdown in working vault and auto-commit to Git">
                    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M11.5 2.5l2 2L5 13H3v-2l8.5-8.5z" />
                    </svg>
                    <span>Edit Page (Auto Git Commit)</span>
                  </button>`
                : ''
            }
            <button type="button" class="btn btn-ghost btn-sm" id="ws-copy-md-btn">Copy MD</button>
          </div>
        </div>

        <h1 class="notion-page-title">${escapeHtml(page.title)}</h1>

        <div class="notion-props">
          <span class="badge ${tierInfo.cls}">${tierInfo.label}</span>
          ${page.status ? `<span class="badge ${statusTone}">${escapeHtml(page.status)}</span>` : ''}
          <span class="notion-prop">
            <span class="notion-prop-label">Tab</span>
            <span class="notion-prop-val">${escapeHtml(page.tab || 'General')}</span>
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
        isSkill && page.description
          ? `<div class="notion-callout tone-plum"><span class="notion-callout-icon">⚙️</span><div class="notion-callout-body"><strong>Procedural Skill Trigger:</strong> ${renderInline(page.description)}</div></div>`
          : ''
      }

      ${
        isDatabase
          ? `<div id="ws-database-host">${renderDatabaseSection(page)}</div>`
          : `<article class="notion-prose" id="ws-prose-host">${renderMarkdown(rawBody)}</article>`
      }

      <!-- Collapsible Vault Git History Ledger -->
      <details class="stone-card" style="margin-top: 32px; padding: 14px 18px;">
        <summary style="cursor:pointer; font-size:13px; font-weight:600; display:flex; align-items:center; justify-content:space-between; gap:10px;">
          <span>Git Commit History for ${escapeHtml(cfg.name || vault.id)} (Working Copy)</span>
          <span class="badge tabular">${commits.length} commits</span>
        </summary>
        ${
          commits.length
            ? `<div class="git-log-list">
                ${commits
                  .slice(0, 12)
                  .map(
                    (c) => `
                  <div class="git-commit-row">
                    <span class="git-hash">${escapeHtml(c.shortHash || (c.hash || '').slice(0, 7))}</span>
                    <span class="git-subject" title="${escapeHtml(c.subject || '')}">${escapeHtml(c.subject || '')}</span>
                    <span class="git-date">${escapeHtml((c.date || '').slice(0, 10))}</span>
                  </div>`
                  )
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
  container.querySelector('#ws-edit-page-btn')?.addEventListener('click', () => onOpenEditor(page));

  container.querySelector('#ws-copy-md-btn')?.addEventListener('click', async () => {
    const ok = await copyToClipboard(rawBody);
    onToast(ok ? `Copied "${page.title}" Markdown` : 'Clipboard copy failed', ok ? 'success' : 'error');
  });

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
