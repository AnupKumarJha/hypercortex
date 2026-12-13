import { api, copyToClipboard, escapeHtml } from './api.js';
import { renderMarkdown } from './markdown.js';

/**
 * Mode 6 — Company Blueprint ($100M → $1B+ Generational Master Package)
 * Executive reader tabbed across all 5 verified strategy & architecture docs
 * from GET /api/company with north-star KPI cards and epistemic proof tags.
 */

const companyState = {
  loading: false,
  error: null,
  data: null,
  activeDocIdx: 0,
};

async function loadCompany(container, ctx) {
  if (companyState.loading || companyState.data) return;
  companyState.loading = true;
  companyState.error = null;
  renderCompanyView(container, ctx, { skipFetch: true });

  try {
    companyState.data = await api.getCompany();
  } catch (err) {
    companyState.error = err.message || 'Unable to load Company Blueprint';
  } finally {
    companyState.loading = false;
    renderCompanyView(container, ctx, { skipFetch: true });
  }
}

export function renderCompanyView(container, ctx, opts = {}) {
  const { onToast } = ctx;

  if (companyState.loading) {
    container.innerHTML = `<div class="loading-center"><div class="loading-spinner"></div><span>Loading HyperCortex Generational Company Package…</span></div>`;
    return;
  }

  if (companyState.error) {
    container.innerHTML = `
      <div class="view-container">
        <div class="error-state">
          <strong>Company Package Unavailable</strong>
          <span>${escapeHtml(companyState.error)}</span>
          <button type="button" class="btn btn-sm" id="comp-retry-btn">Retry</button>
        </div>
      </div>`;
    container.querySelector('#comp-retry-btn')?.addEventListener('click', () => {
      companyState.data = null;
      companyState.error = null;
      loadCompany(container, ctx);
    });
    return;
  }

  const data = companyState.data;
  if (!data) {
    if (!opts.skipFetch) loadCompany(container, ctx);
    return;
  }

  const docs = Array.isArray(data.docs) ? data.docs : [];
  if (companyState.activeDocIdx >= docs.length) companyState.activeDocIdx = 0;
  const activeDoc = docs[companyState.activeDocIdx] || null;
  const northStar = Array.isArray(data.northStarMetrics) ? data.northStarMetrics : [];

  const docKpis = (activeDoc && Array.isArray(activeDoc.keyMetrics) && activeDoc.keyMetrics) || [];

  container.innerHTML = `
    <div class="view-container">
      <header class="view-header">
        <div>
          <div class="view-eyebrow">${escapeHtml(data.category || 'Deterministic Context OS · Open-Core Company Package')}</div>
          <h1 class="view-title">${escapeHtml(data.companyName || 'HyperCortex')} — Company Blueprint</h1>
          <p class="view-subtitle">${escapeHtml(data.tagline || 'Generational $100M → $1B+ Open-Core Infrastructure Blueprint. Every claim strictly separates [VERIFIED PROOF] from [TARGET / PROJECTION].')}</p>
        </div>
        ${
          activeDoc
            ? `<button type="button" class="btn btn-sm" id="comp-copy-md-btn">Copy Doc Markdown</button>`
            : ''
        }
      </header>

      <!-- North Star Metrics & Epistemic Notice -->
      ${
        northStar.length || data.epistemicNotice
          ? `<section class="blueprint-hero">
              <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
                <span class="badge badge-brass">★ GENERATIONAL INFRASTRUCTURE THESIS</span>
                ${data.epistemicNotice ? `<span style="font-size:12px; color:var(--ink-secondary);">${escapeHtml(data.epistemicNotice)}</span>` : ''}
              </div>
              ${
                northStar.length
                  ? `<div class="kpi-strip">
                      ${northStar
                        .map(
                          (m) => `
                          <div class="kpi-card">
                            <div class="kpi-card-label">${escapeHtml(m.label || '')}</div>
                            <div class="kpi-card-value">${escapeHtml(m.value || '')}</div>
                            ${m.note ? `<div style="font-size:11px; color:var(--ink-tertiary); margin-top:2px;">${escapeHtml(m.note)}</div>` : ''}
                          </div>`
                        )
                        .join('')}
                    </div>`
                  : ''
              }
            </section>`
          : ''
      }

      <!-- 5-Document Executive Tabs -->
      <div class="tab-strip" role="tablist" aria-label="Company blueprint documents">
        ${docs
          .map(
            (d, idx) => `
            <button type="button" class="tab-pill${idx === companyState.activeDocIdx ? ' active' : ''}" data-comp-idx="${idx}" role="tab" aria-selected="${idx === companyState.activeDocIdx}">
              ${escapeHtml(d.tag ? `${d.tag} · ` : '')}${escapeHtml(d.title || `Doc ${idx + 1}`)}
            </button>`
          )
          .join('')}
      </div>

      ${
        activeDoc
          ? `<article class="surface-card" style="padding:26px 32px;">
              <header style="padding-bottom:18px; margin-bottom:22px; border-bottom:1px solid var(--hairline);">
                <div style="display:flex; align-items:center; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
                  ${activeDoc.tag ? `<span class="badge badge-cobalt">${escapeHtml(activeDoc.tag)}</span>` : ''}
                  ${activeDoc.filename ? `<span class="badge mono">${escapeHtml(activeDoc.filename)}</span>` : ''}
                </div>
                <h2 style="font-size:24px; font-weight:700; letter-spacing:-0.02em; margin-bottom:6px;">${escapeHtml(activeDoc.title || '')}</h2>
                ${activeDoc.subtitle ? `<p style="margin:0; font-size:14.5px; color:var(--ink-secondary);">${escapeHtml(activeDoc.subtitle)}</p>` : ''}
                ${activeDoc.summary ? `<p style="margin:10px 0 0; font-size:13.5px; color:var(--ink-tertiary);">${escapeHtml(activeDoc.summary)}</p>` : ''}
                ${
                  docKpis.length
                    ? `<div class="kpi-strip">
                        ${docKpis
                          .map((km) => {
                            if (typeof km === 'string') {
                              return `<div class="kpi-card"><div class="kpi-card-value" style="font-size:13px;">${escapeHtml(km)}</div></div>`;
                            }
                            return `
                              <div class="kpi-card">
                                <div class="kpi-card-label">${escapeHtml(km.label || '')}</div>
                                <div class="kpi-card-value">${escapeHtml(km.value || '')}</div>
                                ${km.note ? `<div style="font-size:11px; color:var(--ink-tertiary); margin-top:2px;">${escapeHtml(km.note)}</div>` : ''}
                              </div>`;
                          })
                          .join('')}
                      </div>`
                    : ''
                }
              </header>
              <div class="notion-prose" style="max-width:820px;">
                ${renderMarkdown(activeDoc.markdown || activeDoc.content || '')}
              </div>
            </article>`
          : `<div class="empty-state"><strong>No company documents found</strong></div>`
      }
    </div>
  `;

  container.querySelectorAll('[data-comp-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      companyState.activeDocIdx = Number(btn.dataset.compIdx);
      renderCompanyView(container, ctx, { skipFetch: true });
    });
  });

  container.querySelector('#comp-copy-md-btn')?.addEventListener('click', async () => {
    if (!activeDoc) return;
    const ok = await copyToClipboard(activeDoc.markdown || activeDoc.content || '');
    onToast(ok ? `Copied "${activeDoc.title}" Markdown` : 'Copy failed', ok ? 'success' : 'error');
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
}
