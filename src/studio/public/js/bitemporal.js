import { api, classifyPillTone, escapeHtml, formatNum } from './api.js';
import { renderInline } from './markdown.js';

/**
 * Mode 2 — Bi-Temporal Fact Lab (Signature Killer Feature)
 * Live filterable Semantic Fact Graph (All / Active Only / Superseded History),
 * Live "Add / Supersede Fact" Composer backed by real Git commits,
 * and 1-Click Letta-Style "Run Sleep-Time Consolidation".
 */

const labState = {
  filterStatus: 'all', // 'all' | 'active' | 'superseded'
  search: '',
  submitting: false,
  sleeping: false,
  lastNewFactId: null,
  lastSupersededIds: new Set(),
  lastSleepReport: null,
  lastSleepCommit: null,
};

function findFactsPage(vault) {
  const pages = (vault && vault.pages) || [];
  return (
    pages.find((p) => /semantic-facts|fact-graph|facts/i.test(p.id || '')) ||
    pages.find((p) => Array.isArray(p.columns) && p.columns.some((c) => /superseded_by/i.test(c))) ||
    null
  );
}

function normalizeFactRow(row) {
  const get = (...keys) => {
    for (const k of keys) {
      if (row[k] !== undefined && row[k] !== null) return String(row[k]);
    }
    return '';
  };
  const id = get('Fact_ID', 'Fact ID', 'factId', 'ID', 'id');
  const entity = get('Entity', 'entity');
  const fact = get('Fact', 'fact', 'Statement', 'statement');
  const statusRaw = get('Status', 'status') || 'ACTIVE';
  const validFrom = get('Valid_From', 'Valid From', 'validFrom', 'valid_from');
  const invalidAt = get('Invalid_At', 'Invalid At', 'invalidAt', 'invalid_at');
  const supersededBy = get('Superseded_By', 'Superseded By', 'supersededBy', 'superseded_by');
  const confidence = get('Confidence', 'confidence') || '[VERIFIED]';
  const proof = get('Proof', 'proof', 'Source', 'source');

  const isSuperseded =
    /superseded|expired|invalid|archived/i.test(statusRaw) ||
    (invalidAt && !/^(null|none|—|-|\s*)$/i.test(invalidAt));

  return {
    id,
    entity,
    fact,
    status: isSuperseded ? 'SUPERSEDED' : statusRaw.toUpperCase(),
    isSuperseded,
    validFrom,
    invalidAt: /^(null|none|\s*)$/i.test(invalidAt) ? '—' : invalidAt || '—',
    supersededBy: /^(null|none|\s*)$/i.test(supersededBy) ? '—' : supersededBy || '—',
    confidence,
    proof,
  };
}

export function renderBiTemporalView(container, ctx) {
  const { vault, activeTemplateId, onVaultMutated, onToast } = ctx;

  if (!vault) {
    container.innerHTML = `<div class="loading-center"><div class="loading-spinner"></div><span>Loading Bi-Temporal Fact Graph…</span></div>`;
    return;
  }

  const factsPage = findFactsPage(vault);
  const rawRows = (factsPage && Array.isArray(factsPage.rows) && factsPage.rows) || [];
  const allFacts = rawRows.map(normalizeFactRow);
  const activeFacts = allFacts.filter((f) => !f.isSuperseded);
  const supersededFacts = allFacts.filter((f) => f.isSuperseded);

  // Detect any active duplicate entity conflicts
  const entityCounts = new Map();
  for (const f of activeFacts) {
    const key = f.entity.trim().toLowerCase();
    if (key) entityCounts.set(key, (entityCounts.get(key) || 0) + 1);
  }
  const activeEntities = Array.from(new Set(activeFacts.map((f) => f.entity).filter(Boolean)));
  const conflictCount = Array.from(entityCounts.values()).filter((c) => c > 1).length;

  const q = labState.search.trim().toLowerCase();
  const filtered = allFacts.filter((f) => {
    if (labState.filterStatus === 'active' && f.isSuperseded) return false;
    if (labState.filterStatus === 'superseded' && !f.isSuperseded) return false;
    if (!q) return true;
    return `${f.id} ${f.entity} ${f.fact} ${f.status} ${f.confidence} ${f.proof}`.toLowerCase().includes(q);
  });

  const commits = Array.isArray(vault.gitLog) ? vault.gitLog : [];
  const cfg = vault.config || {};
  const l0Cap = cfg.l0TokenCap || 850;
  const l0Tokens = vault.stats?.l0Tokens ?? 0;

  // Suggest a great default placeholder entity from this vault's real active facts
  const sampleEntity = activeEntities[0] || 'ARR';

  const sleepHtml = labState.lastSleepReport
    ? (() => {
        const rep = labState.lastSleepReport;
        const summaryItems = [];
        const swept = rep.contradictionsSwept ?? rep.conflictsSwept;
        if (swept != null) summaryItems.push(`Conflicts Swept: <strong>${swept}</strong>`);
        if (rep.activeFacts != null) summaryItems.push(`Active Facts: <strong>${rep.activeFacts}</strong>`);
        if (rep.supersededFacts != null) summaryItems.push(`Superseded History: <strong>${rep.supersededFacts}</strong>`);
        if (rep.l0Tokens != null) summaryItems.push(`L0 Core RAM: <strong>${formatNum(rep.l0Tokens)} / ${formatNum(rep.l0TokenCap || rep.l0Cap || l0Cap)} tok</strong>`);
        const loops = rep.openLoopsCount ?? rep.openLoopsChecked;
        if (loops != null) summaryItems.push(`Open Loops: <strong>${loops}</strong>`);
        if (rep.piiFindingsCount != null) summaryItems.push(`PII Findings: <strong>${rep.piiFindingsCount}</strong>`);

        const notes = Array.isArray(rep.recommendations)
          ? rep.recommendations
          : Array.isArray(rep.actions)
            ? rep.actions
            : Array.isArray(rep.notes)
              ? rep.notes
              : Array.isArray(rep.findings)
                ? rep.findings
                : [];

        return `
          <div class="sleep-report-panel">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
              <strong style="color:var(--verified-emerald)">✓ Sleep-Time Consolidation Complete</strong>
              ${
                labState.lastSleepCommit
                  ? `<span class="badge badge-cobalt mono">Git ${escapeHtml(String(labState.lastSleepCommit).slice(0, 7))}</span>`
                  : ''
              }
            </div>
            ${
              summaryItems.length
                ? `<div style="display:flex; gap:12px; flex-wrap:wrap; margin-bottom:8px; font-size:12px; color:var(--ink-secondary);">${summaryItems.join(' · ')}</div>`
                : ''
            }
            ${
              rep.summary
                ? `<p style="margin:0 0 6px; color:var(--ink-primary);">${escapeHtml(rep.summary)}</p>`
                : ''
            }
            ${
              notes.length
                ? `<ul style="margin:4px 0 0; padding-left:18px; color:var(--ink-secondary);">
                    ${notes.map((n) => `<li>${escapeHtml(typeof n === 'string' ? n : JSON.stringify(n))}</li>`).join('')}
                  </ul>`
                : ''
            }
          </div>
        `;
      })()
    : '';

  container.innerHTML = `
    <div class="view-container">
      <header class="view-header">
        <div>
          <div class="view-eyebrow">Zep / Graphiti Bi-Temporal Truth + Letta Sleep-Time Compute</div>
          <h1 class="view-title">Bi-Temporal Fact Lab</h1>
          <p class="view-subtitle">Mutate facts without destroying audit history or causing agent split-brain. Updating an existing entity atomically flips the old fact to <code>SUPERSEDED</code> with today's <code>Invalid_At</code> and creates a real Git commit.</p>
        </div>
        <button type="button" class="btn btn-emerald" id="lab-run-sleep-btn" ${labState.sleeping ? 'disabled' : ''}>
          ${labState.sleeping ? 'Running Sleep Cycle…' : '🌙 Run Sleep-Time Consolidation'}
        </button>
      </header>

      <!-- Telemetry KPI Tiles -->
      <section class="grid-4" style="margin-bottom:18px;">
        <div class="stat-tile">
          <div class="stat-tile-label">Active Facts</div>
          <div class="stat-tile-val" style="color:var(--verified-emerald)">${activeFacts.length}</div>
          <div class="stat-tile-sub">Eligible for live retrieval</div>
        </div>
        <div class="stat-tile">
          <div class="stat-tile-label">Superseded History</div>
          <div class="stat-tile-val" style="color:var(--tension-amber)">${supersededFacts.length}</div>
          <div class="stat-tile-sub">Filtered out of context automatically</div>
        </div>
        <div class="stat-tile">
          <div class="stat-tile-label">Active Contradictions</div>
          <div class="stat-tile-val" style="color:${conflictCount === 0 ? 'var(--verified-emerald)' : 'var(--cliff-crimson)'}">${conflictCount}</div>
          <div class="stat-tile-sub">Zero split-brain invariant</div>
        </div>
        <div class="stat-tile">
          <div class="stat-tile-label">L0 Core RAM Budget</div>
          <div class="stat-tile-val">${formatNum(l0Tokens)} <span style="font-size:13px; color:var(--ink-tertiary); font-weight:500">/ ${formatNum(l0Cap)}</span></div>
          <div class="stat-tile-sub">Constant O(1) boot footprint</div>
        </div>
      </section>

      <!-- Live Add / Supersede Fact Composer -->
      <section class="surface-card" style="margin-bottom:18px;">
        <div class="section-heading-row" style="margin-bottom:10px;">
          <div>
            <h2 class="section-heading">Add or Supersede Bi-Temporal Fact</h2>
            <div style="font-size:12px; color:var(--ink-tertiary)">Enter an existing entity (e.g. <code>${escapeHtml(sampleEntity)}</code>) to watch the old fact flip to <code>SUPERSEDED</code> live + commit to Git!</div>
          </div>
          <span class="badge badge-cobalt">Auto-Supersedes Matching Entity</span>
        </div>

        <form id="lab-fact-form">
          <div class="fact-composer-grid">
            <div>
              <label class="field-label" for="fact-entity">Entity *</label>
              <input id="fact-entity" class="field-input" list="active-entities-list" required placeholder="e.g. ${escapeHtml(sampleEntity)}" />
              <datalist id="active-entities-list">
                ${activeEntities.map((e) => `<option value="${escapeHtml(e)}"></option>`).join('')}
              </datalist>
            </div>
            <div>
              <label class="field-label" for="fact-statement">New Fact Statement *</label>
              <input id="fact-statement" class="field-input" required placeholder="e.g. Updated Q1 metric or policy state..." />
            </div>
            <div>
              <label class="field-label" for="fact-confidence">Epistemic Tag</label>
              <select id="fact-confidence" class="field-select">
                <option value="[VERIFIED]">[VERIFIED]</option>
                <option value="[UNVERIFIED]">[UNVERIFIED]</option>
                <option value="[HYPOTHESIS]">[HYPOTHESIS]</option>
              </select>
            </div>
          </div>

          <div class="fact-composer-row2">
            <div>
              <label class="field-label" for="fact-proof">Proof / Source Pointer *</label>
              <input id="fact-proof" class="field-input" required placeholder="e.g. Stripe dashboard export / Board deck / ADR-014" />
            </div>
            <div>
              <label class="field-label" for="fact-supersedes">Explicit Supersedes ID (optional)</label>
              <input id="fact-supersedes" class="field-input mono" placeholder="Auto-detected if blank" />
            </div>
            <button type="submit" class="btn btn-primary" style="height:34px;" ${labState.submitting ? 'disabled' : ''}>
              ${labState.submitting ? 'Committing…' : 'Commit Bi-Temporal Fact'}
            </button>
          </div>
        </form>

        ${sleepHtml}
      </section>

      <!-- Visual Filterable Bi-Temporal Fact Graph Table -->
      <section class="surface-card" style="margin-bottom:18px;">
        <div class="db-toolbar">
          <div class="db-view-switcher" role="tablist" aria-label="Filter facts by temporal status">
            <button type="button" class="db-view-btn${labState.filterStatus === 'all' ? ' active' : ''}" data-fact-filter="all">All (${allFacts.length})</button>
            <button type="button" class="db-view-btn${labState.filterStatus === 'active' ? ' active' : ''}" data-fact-filter="active">Active Only (${activeFacts.length})</button>
            <button type="button" class="db-view-btn${labState.filterStatus === 'superseded' ? ' active' : ''}" data-fact-filter="superseded">Superseded History (${supersededFacts.length})</button>
          </div>
          <div class="db-search-box">
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6">
              <circle cx="7" cy="7" r="4.5" /><line x1="10.5" y1="10.5" x2="14" y2="14" />
            </svg>
            <input id="lab-fact-search" type="text" placeholder="Search entity, fact, or proof…" value="${escapeHtml(labState.search)}" aria-label="Search facts" />
          </div>
        </div>

        ${
          filtered.length
            ? `<div class="md-table-wrap" style="margin:0;">
                <table class="md-table">
                  <thead>
                    <tr>
                      <th>Fact ID</th>
                      <th>Entity</th>
                      <th>Fact Statement</th>
                      <th>Status</th>
                      <th>Valid_From</th>
                      <th>Invalid_At</th>
                      <th>Superseded_By</th>
                      <th>Confidence</th>
                      <th>Proof</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${filtered
                      .map((f) => {
                        const isFresh = labState.lastNewFactId && f.id === labState.lastNewFactId;
                        const isJustSup = labState.lastSupersededIds.has(f.id);
                        const rowCls = isFresh
                          ? 'fact-row-fresh'
                          : isJustSup
                            ? 'fact-row-just-superseded'
                            : f.isSuperseded
                              ? 'fact-row-superseded'
                              : '';
                        return `
                          <tr class="${rowCls}">
                            <td class="mono" style="font-size:12px; font-weight:600; white-space:nowrap;">${escapeHtml(f.id || '—')}</td>
                            <td>
                              <button type="button" class="boot-jump-chip" data-fill-entity="${escapeHtml(f.entity)}" title="Click to supersede this entity in composer">
                                ${escapeHtml(f.entity)}
                              </button>
                            </td>
                            <td class="fact-text-cell">${renderInline(f.fact)}</td>
                            <td><span class="badge ${f.isSuperseded ? 'badge-amber' : 'badge-emerald'}">${escapeHtml(f.status)}</span></td>
                            <td class="mono" style="font-size:12px; white-space:nowrap;">${escapeHtml(f.validFrom || '—')}</td>
                            <td class="mono" style="font-size:12px; white-space:nowrap; color:${f.invalidAt !== '—' ? 'var(--tension-amber)' : 'var(--ink-muted)'}">${escapeHtml(f.invalidAt)}</td>
                            <td class="mono" style="font-size:12px; white-space:nowrap;">${escapeHtml(f.supersededBy)}</td>
                            <td><span class="badge ${classifyPillTone(f.confidence)}">${escapeHtml(f.confidence)}</span></td>
                            <td style="font-size:12px; color:var(--ink-secondary);">${renderInline(f.proof || '—')}</td>
                          </tr>
                        `;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
            : `<div class="empty-state"><strong>No facts match this filter</strong><span>Try switching back to All or clearing the search box.</span></div>`
        }
      </section>

      <!-- Live Git Commit Audit Trail -->
      <section class="stone-card">
        <div class="section-heading-row" style="margin-bottom:4px;">
          <div>
            <h2 class="section-heading">Vault Git Commit Ledger</h2>
            <div style="font-size:12px; color:var(--ink-tertiary)">Every bi-temporal mutation and sleep consolidation is atomically versioned in Git.</div>
          </div>
          <span class="badge tabular">${commits.length} commits</span>
        </div>
        ${
          commits.length
            ? `<div class="git-log-list">
                ${commits
                  .slice(0, 15)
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
            : `<div style="padding:12px 0; font-size:12.5px; color:var(--ink-tertiary)">No commits yet.</div>`
        }
      </section>
    </div>
  `;

  // Click entity chip to prefill composer
  container.querySelectorAll('[data-fill-entity]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const entInput = container.querySelector('#fact-entity');
      const stmtInput = container.querySelector('#fact-statement');
      if (entInput) entInput.value = btn.dataset.fillEntity;
      if (stmtInput) stmtInput.focus();
    });
  });

  // Filter status tabs
  container.querySelectorAll('[data-fact-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      labState.filterStatus = btn.dataset.factFilter;
      renderBiTemporalView(container, ctx);
    });
  });

  // Search box
  const searchInput = container.querySelector('#lab-fact-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const pos = e.target.selectionStart;
      labState.search = e.target.value;
      renderBiTemporalView(container, ctx);
      const next = container.querySelector('#lab-fact-search');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    });
  }

  // Submit new / superseding bi-temporal fact
  container.querySelector('#lab-fact-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (labState.submitting) return;
    const entity = container.querySelector('#fact-entity')?.value.trim();
    const fact = container.querySelector('#fact-statement')?.value.trim();
    const confidence = container.querySelector('#fact-confidence')?.value || '[VERIFIED]';
    const proof = container.querySelector('#fact-proof')?.value.trim();
    const supersedesFactId = container.querySelector('#fact-supersedes')?.value.trim() || undefined;
    if (!entity || !fact) return;

    labState.submitting = true;
    renderBiTemporalView(container, ctx);

    try {
      const res = await api.writeFact(activeTemplateId, {
        entity,
        fact,
        confidence,
        proof: proof || 'Studio Fact Lab mutation',
        ...(supersedesFactId ? { supersedesFactId } : {}),
      });
      labState.lastNewFactId = res.newFact?.id || res.newFact?.Fact_ID || res.factId || null;
      const supArr = Array.isArray(res.supersededFacts) ? res.supersededFacts : [];
      labState.lastSupersededIds = new Set(
        supArr.map((s) => (typeof s === 'string' ? s : s.id || s.Fact_ID)).filter(Boolean)
      );
      const hash = res.shortHash || (res.commitHash && String(res.commitHash).slice(0, 7)) || '';
      const supMsg = supArr.length ? ` · ${supArr.length} old fact(s) SUPERSEDED` : '';
      onToast(
        `Committed ${labState.lastNewFactId || entity}${supMsg}${hash ? ` (Git ${hash})` : ''}`,
        'success'
      );
      labState.submitting = false;
      await onVaultMutated();
    } catch (err) {
      labState.submitting = false;
      onToast(`Fact commit failed: ${err.message}`, 'error');
      renderBiTemporalView(container, ctx);
    }
  });

  // 1-Click Sleep-Time Consolidation
  container.querySelector('#lab-run-sleep-btn')?.addEventListener('click', async () => {
    if (labState.sleeping) return;
    labState.sleeping = true;
    renderBiTemporalView(container, ctx);

    try {
      const res = await api.runSleep(activeTemplateId);
      labState.lastSleepReport = res.report || res;
      labState.lastSleepCommit = res.shortHash || res.commitHash || res.report?.commitHash || null;
      onToast(
        `Sleep-Time Consolidation complete${labState.lastSleepCommit ? ` (Git ${String(labState.lastSleepCommit).slice(0, 7)})` : ''}`,
        'success'
      );
      labState.sleeping = false;
      await onVaultMutated();
    } catch (err) {
      labState.sleeping = false;
      onToast(`Sleep consolidation failed: ${err.message}`, 'error');
      renderBiTemporalView(container, ctx);
    }
  });
}
