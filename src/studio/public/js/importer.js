import {
  api,
  copyToClipboard,
  downloadJsonBlob,
  escapeHtml,
  estimateTokens,
  formatNum,
  triggerDirectDownload,
} from './api.js';
import { renderMarkdown } from './markdown.js';

/**
 * 1-Click "Import from Notion" Live Compiler Modal & "Export Vault" Modal.
 * Wired to:
 *   - GET  /api/import/samples
 *   - POST /api/import/compile
 *   - GET  /api/vault/:id/export (?download=1)
 */

const FILE_PRIORITY = [
  'pages/core-ram.md',
  'pages/semantic-facts.md',
  'guardrails.json',
  'pages/tension-radar.md',
  'pages/about.md',
  'pages/open-loops.md',
  'pages/concept-index.md',
  'pages/episodic-ledger.md',
  'cortex.config.json',
];

function stripFrontmatterForPreview(md) {
  const raw = String(md || '').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n[\s\S]*?\n---\n?([\s\S]*)$/);
  return m ? m[1].trim() : raw;
}

function shortFileLabel(relPath) {
  return String(relPath || '').replace(/^pages\//, '');
}

export function createImportModal({ onToast }) {
  const backdrop = document.getElementById('import-modal-backdrop');
  const host = document.getElementById('import-modal-body');

  const mState = {
    open: false,
    loadingSamples: false,
    samplesError: null,
    samples: [],
    selectedSampleId: null,
    inputMode: 'samples', // 'samples' | 'custom'
    customTitle: 'My Notion Workspace',
    customRole: 'Founder / Engineering Lead',
    customMarkdown: '',
    droppedFileName: '',
    compiling: false,
    compileError: null,
    compiled: null,
    activeFile: 'pages/core-ram.md',
    previewMode: 'rendered', // 'rendered' | 'raw'
    showConflicts: false,
  };

  async function ensureSamplesLoaded() {
    if (mState.samples.length || mState.loadingSamples) return;
    mState.loadingSamples = true;
    mState.samplesError = null;
    render();
    try {
      const res = await api.getImportSamples();
      mState.samples = Array.isArray(res.samples) ? res.samples : [];
    } catch (err) {
      mState.samplesError = err.message || 'Could not fetch sample Notion exports';
    } finally {
      mState.loadingSamples = false;
      render();
    }
  }

  async function runCompile(payload, sourceSampleId = null) {
    if (mState.compiling) return;
    mState.compiling = true;
    mState.compileError = null;
    if (sourceSampleId !== undefined) mState.selectedSampleId = sourceSampleId;
    render();

    try {
      const result = await api.compileNotionImport(payload);
      mState.compiled = result;
      const keys = Object.keys(result.files || {});
      const firstPreferred = FILE_PRIORITY.find((k) => keys.includes(k));
      mState.activeFile = firstPreferred || keys[0] || 'pages/core-ram.md';
      mState.previewMode = mState.activeFile.endsWith('.json') ? 'raw' : 'rendered';
      onToast(
        `Compiled ${formatNum(result.rawTokens)} → ${formatNum(result.compiledL0Tokens)} L0 tok (−${result.reductionPct}%) in ${result.compileMs} ms`,
        'success'
      );
    } catch (err) {
      mState.compileError = err.message || 'Compilation failed';
      onToast(`Import compile failed: ${mState.compileError}`, 'error');
    } finally {
      mState.compiling = false;
      render();
    }
  }

  function orderedFiles(filesMap) {
    const keys = Object.keys(filesMap || {});
    return keys.sort((a, b) => {
      const ia = FILE_PRIORITY.indexOf(a);
      const ib = FILE_PRIORITY.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });
  }

  function renderCompiledPanel() {
    const c = mState.compiled;
    if (mState.compiling) {
      return `
        <div class="import-result-card">
          <div class="loading-center" style="padding: 36px 20px;">
            <div class="loading-spinner"></div>
            <span>Compiling Notion dump into deterministic L0 Core RAM + Bi-Temporal Facts…</span>
          </div>
        </div>`;
    }

    if (mState.compileError) {
      return `
        <div class="firewall-alert" role="alert">
          <div class="firewall-alert-head">
            <span class="badge badge-crimson">COMPILE ERROR</span>
            <strong>Could not compile Notion Markdown</strong>
          </div>
          <p class="firewall-alert-msg">${escapeHtml(mState.compileError)}</p>
        </div>`;
    }

    if (!c) {
      return `
        <div class="import-empty-hint">
          <strong>Click any Notion dump above or drop your own <code>.md</code> export</strong>
          <span>Zero LLM calls. Compresses 12,000+ tokens into &le;850-token L0 Core RAM, auto-supersedes conflicting facts, and scrubs secrets in under 20 ms.</span>
        </div>`;
    }

    const fileKeys = orderedFiles(c.files);
    if (!fileKeys.includes(mState.activeFile)) {
      mState.activeFile = fileKeys[0] || 'pages/core-ram.md';
    }
    const activeContent = (c.files && c.files[mState.activeFile]) || '';
    const isJson = mState.activeFile.endsWith('.json');
    const l0Pct = Math.max(4, Math.min(100, Math.round((c.compiledL0Tokens / Math.max(1, c.rawTokens)) * 100)));
    const conflicts = Array.isArray(c.conflicts) ? c.conflicts : [];
    const piiFindings = Array.isArray(c.piiFindings) ? c.piiFindings : [];

    const conflictsHtml = conflicts.length
      ? `
        <details class="import-conflicts-box" ${mState.showConflicts ? 'open' : ''}>
          <summary class="import-conflicts-summary">
            <span>⚡ <strong>${conflicts.length} Contradictions Auto-Superseded</strong> into Bi-Temporal History</span>
            <span class="badge badge-amber tabular">${c.activeFactsCount} active · ${c.supersededFactsCount} superseded</span>
          </summary>
          <div class="import-conflicts-list">
            ${conflicts
              .map(
                (cf) => `
              <div class="import-conflict-row">
                <div class="import-conflict-entity">
                  <span class="badge badge-cobalt">${escapeHtml(cf.entity)}</span>
                  <span class="mono tabular" style="font-size:11px; color:var(--ink-tertiary)">${escapeHtml(cf.supersededFactId)} → ${escapeHtml(cf.activeFactId)} · invalid_at ${escapeHtml(cf.invalidAt || 'now')}</span>
                </div>
                <div class="import-conflict-old"><span class="conflict-tag-old">SUPERSEDED</span> ${escapeHtml(cf.supersededValue)}</div>
                <div class="import-conflict-new"><span class="conflict-tag-new">ACTIVE</span> ${escapeHtml(cf.activeValue)}</div>
              </div>`
              )
              .join('')}
          </div>
        </details>`
      : '';

    const piiAlertHtml = piiFindings.length
      ? `
        <div class="import-pii-strip">
          <span class="badge badge-amber">🛡️ ${piiFindings.length} Secret / PII Item${piiFindings.length === 1 ? '' : 's'} Auto-Redacted</span>
          <span style="font-size:12px; color:var(--ink-secondary)">Replaced with <code>[REDACTED_BY_AIRGAP]</code>: ${piiFindings.map((f) => escapeHtml(f.label || f.type || 'Secret')).join(', ')}</span>
        </div>`
      : '';

    return `
      <section class="import-result-card" aria-label="Compiled vault results">
        <div class="import-result-top">
          <div>
            <div class="view-eyebrow">Compiled Deterministic Vault · ${escapeHtml(c.vaultId)}</div>
            <h3 class="import-result-title">${escapeHtml(c.title)} <span class="badge badge-emerald tabular">−${escapeHtml(String(c.reductionPct))}% tokens</span></h3>
          </div>
          <div class="import-result-actions">
            <button type="button" class="btn btn-sm" id="imp-copy-cli-btn">Copy CLI Command</button>
            <button type="button" class="btn btn-primary btn-sm" id="imp-download-json-btn">
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                <path d="M8 2.5v8M4.8 7.5L8 10.8l3.2-3.3M2.5 13h11" />
              </svg>
              <span>Download Compiled Vault JSON</span>
            </button>
          </div>
        </div>

        <!-- Telemetry Strip -->
        <div class="grid-4 import-kpi-grid">
          <div class="stat-tile">
            <div class="stat-tile-label">Token Compression</div>
            <div class="stat-tile-val tabular" style="font-size:17px; color:var(--verified-emerald)">
              ${formatNum(c.rawTokens)} → ${formatNum(c.compiledL0Tokens)}
            </div>
            <div class="stat-tile-sub">L0 Core RAM cap: 850 tok</div>
          </div>
          <div class="stat-tile">
            <div class="stat-tile-label">Compile Latency</div>
            <div class="stat-tile-val tabular" style="font-size:17px;">${escapeHtml(String(c.compileMs))} ms</div>
            <div class="stat-tile-sub">Zero LLM calls · Deterministic</div>
          </div>
          <div class="stat-tile">
            <div class="stat-tile-label">Conflicts Resolved</div>
            <div class="stat-tile-val tabular" style="font-size:17px; color:var(--cortex-cobalt)">${formatNum(c.conflictsDetected)}</div>
            <div class="stat-tile-sub">${formatNum(c.activeFactsCount)} active · ${formatNum(c.openLoopsCount)} open loops</div>
          </div>
          <div class="stat-tile">
            <div class="stat-tile-label">PII &amp; Guardrails</div>
            <div class="stat-tile-val tabular" style="font-size:17px; color:${c.piiFindingsCount > 0 ? 'var(--tension-amber)' : 'var(--verified-emerald)'}">
              ${c.piiFindingsCount > 0 ? `${c.piiFindingsCount} redacted` : '0 leaks'}
            </div>
            <div class="stat-tile-sub">${formatNum(c.guardrailsCount)} firewall rules generated</div>
          </div>
        </div>

        <!-- Visual Compression Meter -->
        <div class="import-compression-bar">
          <div class="import-bar-row">
            <span class="import-bar-label">Raw Notion Dump</span>
            <div class="import-bar-track"><div class="import-bar-fill raw" style="width:100%"></div></div>
            <span class="mono tabular import-bar-val">${formatNum(c.rawTokens)} tok</span>
          </div>
          <div class="import-bar-row">
            <span class="import-bar-label">Compiled L0 Core RAM</span>
            <div class="import-bar-track"><div class="import-bar-fill compiled" style="width:${l0Pct}%"></div></div>
            <span class="mono tabular import-bar-val" style="color:var(--verified-emerald); font-weight:700">${formatNum(c.compiledL0Tokens)} tok</span>
          </div>
        </div>

        ${piiAlertHtml}
        ${conflictsHtml}

        <!-- Compiled Vault File Inspector -->
        <div class="import-inspector">
          <div class="import-inspector-bar">
            <div class="import-file-tabs" role="tablist" aria-label="Compiled vault files">
              ${fileKeys
                .map(
                  (fk) => `
                <button type="button"
                  class="import-file-tab${fk === mState.activeFile ? ' active' : ''}"
                  data-imp-file="${escapeHtml(fk)}"
                  role="tab"
                  aria-selected="${fk === mState.activeFile}">
                  ${escapeHtml(shortFileLabel(fk))}
                </button>`
                )
                .join('')}
            </div>
            <div class="import-inspector-controls">
              ${
                !isJson
                  ? `<div class="db-view-switcher">
                      <button type="button" class="db-view-btn${mState.previewMode === 'rendered' ? ' active' : ''}" data-imp-view="rendered">Notion View</button>
                      <button type="button" class="db-view-btn${mState.previewMode === 'raw' ? ' active' : ''}" data-imp-view="raw">Raw MD</button>
                    </div>`
                  : ''
              }
              <button type="button" class="btn btn-ghost btn-sm" id="imp-copy-file-btn">Copy File</button>
            </div>
          </div>
          <div class="import-file-viewer">
            ${
              isJson || mState.previewMode === 'raw'
                ? `<pre class="code-well" style="max-height:300px; border:0; border-radius:0;">${escapeHtml(activeContent)}</pre>`
                : `<div class="notion-prose import-md-preview">${renderMarkdown(stripFrontmatterForPreview(activeContent))}</div>`
            }
          </div>
        </div>
      </section>
    `;
  }

  function render() {
    if (!mState.open) return;

    const samplesHtml = mState.loadingSamples
      ? `<div class="skeleton-stack"><div class="skeleton-line"></div><div class="skeleton-line short"></div></div>`
      : mState.samplesError
        ? `<div class="error-state" style="padding:20px;"><span>${escapeHtml(mState.samplesError)}</span><button type="button" class="btn btn-sm" id="imp-retry-samples">Retry</button></div>`
        : `<div class="import-samples-grid">
            ${mState.samples
              .map((s) => {
                const isSelected = mState.selectedSampleId === s.id;
                return `
                  <button type="button" class="import-sample-card${isSelected ? ' active' : ''}" data-imp-sample="${escapeHtml(s.id)}">
                    <div class="import-sample-top">
                      <span class="import-sample-title">${escapeHtml(s.title)}</span>
                      <span class="badge badge-crimson tabular">${formatNum(s.rawTokens)} tok</span>
                    </div>
                    <div class="import-sample-role">${escapeHtml(s.role)}</div>
                    <div class="import-sample-desc">${escapeHtml(s.description)}</div>
                    <div class="import-sample-cta">
                      <span>${isSelected && mState.compiled ? '✓ Compiled · Click to Re-run' : 'Compile in <20 ms →'}</span>
                    </div>
                  </button>`;
              })
              .join('')}
          </div>`;

    const draftTok = estimateTokens(mState.customMarkdown);

    host.innerHTML = `
      <div class="modal-tabs-row">
        <div class="db-view-switcher" role="tablist" aria-label="Import source">
          <button type="button" class="db-view-btn${mState.inputMode === 'samples' ? ' active' : ''}" data-imp-mode="samples">3 Live Notion Dumps</button>
          <button type="button" class="db-view-btn${mState.inputMode === 'custom' ? ' active' : ''}" data-imp-mode="custom">Paste Markdown or Drop .md File</button>
        </div>
        <span class="badge badge-emerald">0 LLM Calls · Local Deterministic Compiler</span>
      </div>

      ${
        mState.inputMode === 'samples'
          ? samplesHtml
          : `
            <div class="import-custom-panel">
              <div class="import-dropzone" id="imp-dropzone">
                <input type="file" id="imp-file-input" accept=".md,.markdown,.txt" class="sr-only" />
                <div class="import-dropzone-text">
                  <strong>Drop a Notion <code>.md</code> export here</strong>
                  <span>${mState.droppedFileName ? `Loaded: ${escapeHtml(mState.droppedFileName)}` : 'or click to browse local Markdown files'}</span>
                </div>
                <button type="button" class="btn btn-sm" id="imp-browse-btn">Choose .md File</button>
              </div>
              <div class="grid-2" style="margin-top:10px; gap:10px;">
                <div>
                  <label class="field-label" for="imp-title-input">Vault Title</label>
                  <input id="imp-title-input" class="field-input" type="text" value="${escapeHtml(mState.customTitle)}" placeholder="e.g. Acme Engineering Brain" />
                </div>
                <div>
                  <label class="field-label" for="imp-role-input">Operator Role</label>
                  <input id="imp-role-input" class="field-input" type="text" value="${escapeHtml(mState.customRole)}" placeholder="e.g. Staff Systems Engineer" />
                </div>
              </div>
              <div style="margin-top:10px;">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:5px;">
                  <label class="field-label" style="margin:0" for="imp-md-input">Paste Raw Notion Markdown</label>
                  <span id="imp-draft-tok" class="mono tabular" style="font-size:11px; color:var(--ink-tertiary)">${formatNum(draftTok)} input tok</span>
                </div>
                <textarea id="imp-md-input" class="field-textarea" rows="6" placeholder="# Company Wiki&#10;- **ARR** (2026-06-01): $900k ARR (legacy)&#10;- **ARR** (2026-12-01): $2.1M ARR [VERIFIED Stripe]&#10;- [ ] Ship SOC2 Type II report before Dec 30">${escapeHtml(mState.customMarkdown)}</textarea>
              </div>
              <div style="display:flex; justify-content:flex-end; gap:8px; margin-top:10px;">
                <button type="button" class="btn btn-ghost btn-sm" id="imp-load-sample-into-editor">Load Sample Into Editor</button>
                <button type="button" class="btn btn-primary btn-sm" id="imp-compile-custom-btn" ${mState.compiling ? 'disabled' : ''}>
                  ${mState.compiling ? 'Compiling…' : 'Compile to HyperCortex Vault'}
                </button>
              </div>
            </div>`
      }

      ${renderCompiledPanel()}
    `;

    bindEvents();
  }

  function bindEvents() {
    host.querySelectorAll('[data-imp-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mState.inputMode = btn.dataset.impMode;
        render();
      });
    });

    host.querySelector('#imp-retry-samples')?.addEventListener('click', () => {
      mState.samples = [];
      ensureSamplesLoaded();
    });

    host.querySelectorAll('[data-imp-sample]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.impSample;
        runCompile({ sampleId: sid }, sid);
      });
    });

    const titleIn = host.querySelector('#imp-title-input');
    const roleIn = host.querySelector('#imp-role-input');
    const mdIn = host.querySelector('#imp-md-input');
    const tokBadge = host.querySelector('#imp-draft-tok');

    titleIn?.addEventListener('input', () => {
      mState.customTitle = titleIn.value;
    });
    roleIn?.addEventListener('input', () => {
      mState.customRole = roleIn.value;
    });
    mdIn?.addEventListener('input', () => {
      mState.customMarkdown = mdIn.value;
      if (tokBadge) tokBadge.textContent = `${formatNum(estimateTokens(mdIn.value))} input tok`;
    });

    const handleFileObj = (file) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result || '');
        mState.customMarkdown = text;
        mState.droppedFileName = file.name;
        const baseName = file.name.replace(/\.(md|markdown|txt)$/i, '').replace(/[-_]+/g, ' ').trim();
        if (baseName) mState.customTitle = baseName;
        render();
        runCompile(
          { title: mState.customTitle, role: mState.customRole, rawMarkdown: text },
          null
        );
      };
      reader.readAsText(file);
    };

    const fileInput = host.querySelector('#imp-file-input');
    const dropzone = host.querySelector('#imp-dropzone');
    host.querySelector('#imp-browse-btn')?.addEventListener('click', () => fileInput?.click());
    dropzone?.addEventListener('click', (e) => {
      if (e.target.closest('#imp-browse-btn')) return;
      fileInput?.click();
    });
    fileInput?.addEventListener('change', (e) => {
      handleFileObj(e.target.files && e.target.files[0]);
    });
    dropzone?.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('dragover');
    });
    dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone?.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      handleFileObj(e.dataTransfer?.files && e.dataTransfer.files[0]);
    });

    host.querySelector('#imp-load-sample-into-editor')?.addEventListener('click', () => {
      const sample = mState.samples[0];
      if (!sample) return;
      mState.customTitle = sample.title;
      mState.customRole = sample.role;
      mState.customMarkdown = sample.rawMarkdown || '';
      mState.droppedFileName = '';
      render();
    });

    host.querySelector('#imp-compile-custom-btn')?.addEventListener('click', () => {
      if (!mState.customMarkdown.trim()) {
        onToast('Paste Notion Markdown or drop a .md file first.', 'error');
        return;
      }
      runCompile(
        {
          title: mState.customTitle.trim() || 'Imported Notion Workspace',
          role: mState.customRole.trim() || 'AI-Native Operator',
          rawMarkdown: mState.customMarkdown,
        },
        null
      );
    });

    host.querySelectorAll('[data-imp-file]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mState.activeFile = btn.dataset.impFile;
        if (mState.activeFile.endsWith('.json')) mState.previewMode = 'raw';
        render();
      });
    });

    host.querySelectorAll('[data-imp-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mState.previewMode = btn.dataset.impView;
        render();
      });
    });

    host.querySelector('#imp-copy-file-btn')?.addEventListener('click', async () => {
      const content = mState.compiled?.files?.[mState.activeFile] || '';
      const ok = await copyToClipboard(content);
      onToast(ok ? `Copied ${mState.activeFile}` : 'Clipboard copy failed', ok ? 'success' : 'error');
    });

    host.querySelector('#imp-copy-cli-btn')?.addEventListener('click', async () => {
      const slug = mState.compiled?.vaultId || 'my-cortex';
      const cmd = `npx -y hypercortex-os import ./notion-export.md --out ./${slug}`;
      const ok = await copyToClipboard(cmd);
      onToast(ok ? 'Copied CLI import command' : 'Clipboard copy failed', ok ? 'success' : 'error');
    });

    host.querySelector('#imp-download-json-btn')?.addEventListener('click', () => {
      if (!mState.compiled) return;
      const fname = `hypercortex-${mState.compiled.vaultId || 'imported'}-vault.json`;
      downloadJsonBlob(fname, mState.compiled);
      onToast(`Downloaded ${fname}`, 'success');
    });
  }

  function open(autoSampleId = null) {
    mState.open = true;
    backdrop.classList.remove('hidden');
    backdrop.setAttribute('aria-hidden', 'false');
    render();
    ensureSamplesLoaded().then(() => {
      if (autoSampleId) {
        runCompile({ sampleId: autoSampleId }, autoSampleId);
      }
    });
  }

  function close() {
    if (!mState.open) return;
    mState.open = false;
    backdrop.classList.add('hidden');
    backdrop.setAttribute('aria-hidden', 'true');
  }

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  document.getElementById('import-modal-close')?.addEventListener('click', close);

  return { open, close, isOpen: () => mState.open };
}

export function createExportModal({ onToast }) {
  const backdrop = document.getElementById('export-modal-backdrop');
  const host = document.getElementById('export-modal-body');
  const titleEl = document.getElementById('export-modal-title');

  const eState = {
    open: false,
    loading: false,
    error: null,
    bundle: null,
    templateId: null,
  };

  function render() {
    if (!eState.open) return;

    if (eState.loading) {
      host.innerHTML = `
        <div class="loading-center" style="padding:36px 20px;">
          <div class="loading-spinner"></div>
          <span>Bundling local-first vault files (air-gapped secrets excluded)…</span>
        </div>`;
      return;
    }

    if (eState.error || !eState.bundle) {
      host.innerHTML = `
        <div class="error-state" style="padding:28px 16px;">
          <strong>Vault Export Failed</strong>
          <span>${escapeHtml(eState.error || 'Unknown export error')}</span>
        </div>`;
      return;
    }

    const b = eState.bundle;
    const downloadUrl = api.getExportDownloadUrl(eState.templateId);
    const fileKeys = Object.keys(b.files || {});
    const filename = `hypercortex-${b.vaultId}-vault.json`;

    if (titleEl) {
      titleEl.textContent = `Export Vault — ${b.name || b.vaultId}`;
    }

    host.innerHTML = `
      <div class="export-banner">
        <div class="export-banner-left">
          <span class="badge badge-emerald">✓ Bundle Ready</span>
          <div>
            <div style="font-weight:600; font-size:13.5px;">${escapeHtml(filename)}</div>
            <div style="font-size:12px; color:var(--ink-secondary)">
              ${formatNum(b.fileCount)} files · L0 ${formatNum(b.stats?.l0Tokens)} tok · 🔒 Air-gapped paths excluded
            </div>
          </div>
        </div>
        <a class="btn btn-primary btn-sm" href="${escapeHtml(downloadUrl)}" download="${escapeHtml(filename)}">
          <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M8 2.5v8M4.8 7.5L8 10.8l3.2-3.3M2.5 13h11" />
          </svg>
          <span>Download .json</span>
        </a>
      </div>

      <div style="margin-top:16px;">
        <div class="section-heading-row" style="margin-bottom:8px;">
          <div>
            <div class="block-label" style="margin-bottom:2px;">Take Your Vault Local in 3 Seconds</div>
            <div style="font-size:12.5px; color:var(--ink-secondary)">Zero npm dependencies · Runs offline with native Git &amp; 8-tool stdio MCP</div>
          </div>
          <button type="button" class="btn btn-sm" id="exp-copy-script-btn">Copy Install Script</button>
        </div>
        <pre class="code-well" style="max-height:180px;">${escapeHtml(b.installScript || '')}</pre>
      </div>

      <div style="margin-top:16px;">
        <div class="block-label" style="margin-bottom:8px;">Included Vault Files (${fileKeys.length})</div>
        <div class="export-files-pills">
          ${fileKeys
            .map((fk) => `<span class="badge mono" style="font-size:11px; font-weight:500;">${escapeHtml(fk)}</span>`)
            .join('')}
        </div>
      </div>
    `;

    host.querySelector('#exp-copy-script-btn')?.addEventListener('click', async () => {
      const ok = await copyToClipboard(b.installScript || '');
      onToast(ok ? 'Copied local install script' : 'Clipboard copy failed', ok ? 'success' : 'error');
    });
  }

  async function open(templateId, { triggerDownload = true } = {}) {
    if (!templateId) return;
    eState.open = true;
    eState.loading = true;
    eState.error = null;
    eState.bundle = null;
    eState.templateId = templateId;

    backdrop.classList.remove('hidden');
    backdrop.setAttribute('aria-hidden', 'false');
    render();

    if (triggerDownload) {
      triggerDirectDownload(
        api.getExportDownloadUrl(templateId),
        `hypercortex-${templateId}-vault.json`
      );
    }

    try {
      const bundle = await api.exportVault(templateId);
      eState.bundle = bundle;
      onToast(`Exported ${bundle.name || templateId} (${bundle.fileCount} files)`, 'success');
    } catch (err) {
      eState.error = err.message || 'Export request failed';
      onToast(`Vault export failed: ${eState.error}`, 'error');
    } finally {
      eState.loading = false;
      render();
    }
  }

  function close() {
    if (!eState.open) return;
    eState.open = false;
    backdrop.classList.add('hidden');
    backdrop.setAttribute('aria-hidden', 'true');
  }

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  document.getElementById('export-modal-close')?.addEventListener('click', close);

  return { open, close, isOpen: () => eState.open };
}
