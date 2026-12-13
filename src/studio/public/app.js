import { api, copyToClipboard, escapeHtml, estimateTokens, formatNum } from './js/api.js';
import {
  cancelInlineEditor,
  isInlineEditorOpen,
  renderWorkspaceView,
  requestInlineEditForPage,
  triggerInlineEditorSave,
} from './js/workspace.js';
import { renderBiTemporalView } from './js/bitemporal.js';
import { renderSimulatorView } from './js/simulator.js';
import { renderMcpConnectView } from './js/mcp_connect.js';
import { renderContextCiView } from './js/context_ci.js';
import { renderCompanyView } from './js/company.js';
import { createCommandPalette } from './js/palette.js';
import { createExportModal, createImportModal } from './js/importer.js';

/**
 * HyperCortex Studio — Main Shell & State Controller
 */

const state = {
  templates: [],
  vaultCache: {},
  activeMode: 'workspace', // 'workspace' | 'bitemporal' | 'simulator' | 'mcp' | 'ci' | 'company'
  activeTemplateId: null,
  activeTab: 'All',
  activePageId: null,
  sidebarCollapsed: false,
  theme: document.documentElement.getAttribute('data-theme') || 'light',
};

// DOM References
const shellEl = document.getElementById('app');
const mainCanvas = document.getElementById('main-canvas');
const vaultSwitcherEl = document.getElementById('vault-switcher');
const breadcrumbsEl = document.getElementById('breadcrumbs');
const budgetPillEl = document.getElementById('budget-pill');
const budgetFillEl = document.getElementById('budget-meter-fill');
const budgetTextEl = document.getElementById('budget-pill-text');
const budgetDeltaEl = document.getElementById('budget-pill-delta');
const sidebarTabsEl = document.getElementById('sidebar-tabs');
const sidebarTreeEl = document.getElementById('sidebar-tree');
const sidebarVaultLabel = document.getElementById('sidebar-vault-label');
const sidebarPageCount = document.getElementById('sidebar-page-count');
const sidebarFactsTag = document.getElementById('sidebar-facts-tag');
const sidebarCollapseBtn = document.getElementById('sidebar-collapse-btn');
const sidebarExpandBtn = document.getElementById('sidebar-expand-btn');
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const themeIconSun = document.getElementById('theme-icon-sun');
const themeIconMoon = document.getElementById('theme-icon-moon');
const toastRegion = document.getElementById('toast-region');

/* ==========================================================================
   Toast, Theme & Sidebar Helpers
   ========================================================================== */

function showToast(message, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast${type === 'success' ? ' toast-success' : type === 'error' ? ' toast-error' : ''}`;
  el.textContent = message;
  toastRegion.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(4px)';
    el.style.transition = 'opacity 150ms ease, transform 150ms ease';
    setTimeout(() => el.remove(), 170);
  }, 3800);
}

function applyTheme(nextTheme) {
  state.theme = nextTheme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', state.theme);
  try {
    localStorage.setItem('hypercortex-studio-theme', state.theme);
  } catch (_) {}
  if (state.theme === 'dark') {
    themeIconSun.classList.add('hidden');
    themeIconMoon.classList.remove('hidden');
  } else {
    themeIconSun.classList.remove('hidden');
    themeIconMoon.classList.add('hidden');
  }
}

function toggleTheme() {
  applyTheme(state.theme === 'dark' ? 'light' : 'dark');
}

function toggleSidebar(force) {
  state.sidebarCollapsed = typeof force === 'boolean' ? force : !state.sidebarCollapsed;
  shellEl.classList.toggle('sidebar-collapsed', state.sidebarCollapsed);
  sidebarExpandBtn.classList.toggle('hidden', !state.sidebarCollapsed);
}

/* ==========================================================================
   Vault Loading, Atomic Sync & Selection
   ========================================================================== */

async function ensureVaultLoaded(templateId, forceRefresh = false) {
  if (!templateId) return null;
  if (!forceRefresh && state.vaultCache[templateId]) return state.vaultCache[templateId];
  const vault = await api.getVault(templateId);
  state.vaultCache[templateId] = vault;
  return vault;
}

/**
 * Atomically updates vaultCache & template telemetry from a fresh server payload
 * (e.g. POST /api/vault/:id/page/save) and re-renders cleanly with a fresh ctx.
 */
function applyFreshVault(templateId, freshVault) {
  if (!templateId || !freshVault) return;
  const normalized = { ...freshVault, id: freshVault.id || templateId };
  state.vaultCache[templateId] = normalized;

  const tpl = state.templates.find((t) => t.id === templateId);
  if (tpl && normalized.stats) {
    tpl.l0Tokens = normalized.stats.l0Tokens;
    tpl.l0WithinCap = normalized.stats.l0WithinCap;
    tpl.activeFacts = normalized.stats.activeFacts;
    tpl.supersededFacts = normalized.stats.supersededFacts;
  }

  if (templateId === state.activeTemplateId) {
    renderSidebarTree();
    updateBudgetPill();
    renderBreadcrumbs();
    renderActiveMode();
  }
}

async function refreshActiveVault() {
  if (!state.activeTemplateId) return;
  const fresh = await ensureVaultLoaded(state.activeTemplateId, true);
  applyFreshVault(state.activeTemplateId, fresh);
}

async function selectVault(templateId, switchToWorkspace = false) {
  if (!templateId) return;
  state.activeTemplateId = templateId;
  state.activeTab = 'All';
  renderVaultSwitcher();

  if (switchToWorkspace && state.activeMode !== 'workspace') {
    state.activeMode = 'workspace';
    updateModeNav();
  }

  try {
    const vault = await ensureVaultLoaded(templateId);
    const allIds = [
      ...(vault.pages || []).map((p) => p.id),
      ...(vault.skills || []).map((s) => s.id),
    ];
    if (!allIds.includes(state.activePageId)) {
      const bootIds = vault.config?.bootPageIds || [];
      const firstBoot = bootIds.find((bid) => allIds.includes(bid));
      state.activePageId = firstBoot || allIds[0] || null;
    }
    renderSidebarTree();
    renderBreadcrumbs();
    updateBudgetPill();
    renderActiveMode();
  } catch (err) {
    showToast(`Failed to load vault ${templateId}: ${err.message}`, 'error');
  }
}

async function openPageInVault(templateId, pageId) {
  state.activeMode = 'workspace';
  updateModeNav();
  if (templateId && templateId !== state.activeTemplateId) {
    state.activeTemplateId = templateId;
    state.activeTab = 'All';
    renderVaultSwitcher();
  }
  try {
    await ensureVaultLoaded(state.activeTemplateId);
    if (pageId) state.activePageId = pageId;
    renderSidebarTree();
    renderBreadcrumbs();
    updateBudgetPill();
    renderActiveMode();
    mainCanvas.scrollTop = 0;
  } catch (err) {
    showToast(`Could not open page: ${err.message}`, 'error');
  }
}

function selectPage(pageId) {
  state.activePageId = pageId;
  if (state.activeMode !== 'workspace') {
    state.activeMode = 'workspace';
    updateModeNav();
  }
  renderSidebarTree();
  renderBreadcrumbs();
  renderActiveMode();
  mainCanvas.scrollTop = 0;
}

function switchMode(mode) {
  state.activeMode = mode;
  updateModeNav();
  renderBreadcrumbs();
  renderActiveMode();
  mainCanvas.scrollTop = 0;
}

/* ==========================================================================
   Modals & Daily Quick Actions
   ========================================================================== */

const importModal = createImportModal({ onToast: showToast });
const exportModal = createExportModal({ onToast: showToast });

function openImportModal() {
  exportModal.close();
  importModal.open();
}

function openExportModal() {
  if (!state.activeTemplateId) return;
  importModal.close();
  exportModal.open(state.activeTemplateId, { triggerDownload: true });
}

function editCurrentPageAction() {
  const vault = state.vaultCache[state.activeTemplateId];
  if (!vault) return;
  if (state.activeMode !== 'workspace') {
    state.activeMode = 'workspace';
    updateModeNav();
    renderBreadcrumbs();
  }
  const allItems = [...(vault.pages || []), ...(vault.skills || [])];
  const target = allItems.find((p) => p.id === state.activePageId) || allItems[0];
  if (!target) return;
  state.activePageId = target.id;
  requestInlineEditForPage(state.activeTemplateId, target.id);
  renderSidebarTree();
  renderActiveMode();
  const ta = document.getElementById('ws-inline-textarea');
  if (ta) ta.focus();
}

async function runQuickSleepConsolidation() {
  if (!state.activeTemplateId) return;
  showToast('Running Sleep-Time Consolidation…', 'info');
  try {
    const res = await api.runSleep(state.activeTemplateId);
    await refreshActiveVault();
    const sha = res.shortHash || (res.commitHash && String(res.commitHash).slice(0, 7));
    const swept = res.contradictionsSwept ?? res.conflictsSwept ?? 0;
    const l0 = res.l0Tokens ?? state.vaultCache[state.activeTemplateId]?.stats?.l0Tokens ?? 0;
    showToast(
      sha
        ? `Sleep consolidation committed (${sha}) · ${swept} conflicts swept · L0 ${formatNum(l0)} tok`
        : `Sleep consolidation complete · ${swept} conflicts swept · L0 ${formatNum(l0)} tok`,
      'success'
    );
  } catch (err) {
    showToast(`Sleep consolidation failed: ${err.message}`, 'error');
  }
}

async function copyQuickMcpJson() {
  if (!state.activeTemplateId) return;
  try {
    const cfg = await api.getMcpConfigs(state.activeTemplateId);
    const jsonText =
      cfg?.clients?.claudeCode?.configJson ||
      JSON.stringify(cfg?.clients?.claudeCode?.config || cfg, null, 2);
    const ok = await copyToClipboard(jsonText);
    showToast(
      ok
        ? `Copied MCP JSON for ${cfg.vaultName || state.activeTemplateId} (Claude Code / Cursor / Antigravity)`
        : 'Clipboard copy failed',
      ok ? 'success' : 'error'
    );
  } catch (err) {
    showToast(`Could not load MCP JSON: ${err.message}`, 'error');
  }
}

/* ==========================================================================
   Topbar & Sidebar Renderers
   ========================================================================== */

function updateModeNav() {
  document.querySelectorAll('.mode-nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === state.activeMode);
  });
}

function shortVaultLabel(t) {
  const map = {
    'saas-founder': 'VelaGrid',
    'staff-engineer': 'Northstar',
    'ai-agency': 'Meridian',
    'enterprise-ops': 'Apex Ops',
  };
  return map[t.id] || (t.name || t.id).split(/\s+/)[0];
}

function renderVaultSwitcher() {
  vaultSwitcherEl.innerHTML = state.templates
    .map((t) => {
      const isActive = t.id === state.activeTemplateId;
      return `
        <button type="button"
          class="ver-pill${isActive ? ' active' : ''}"
          data-vault-id="${escapeHtml(t.id)}"
          role="tab"
          aria-selected="${isActive}"
          title="${escapeHtml(`${t.name} — ${t.persona} (${t.role || t.tagline || ''})`)}">
          <span aria-hidden="true">${escapeHtml(t.icon || '◈')}</span>
          <span>${escapeHtml(shortVaultLabel(t))}</span>
        </button>`;
    })
    .join('');

  vaultSwitcherEl.querySelectorAll('[data-vault-id]').forEach((btn) => {
    btn.addEventListener('click', () => selectVault(btn.dataset.vaultId, false));
  });
}

function updateBudgetPill() {
  const vault = state.vaultCache[state.activeTemplateId];
  const tpl = state.templates.find((t) => t.id === state.activeTemplateId);
  const l0Tokens = vault?.stats?.l0Tokens ?? tpl?.l0Tokens ?? 0;
  const l0Cap = vault?.config?.l0TokenCap ?? 850;
  const conflicts = vault?.stats?.activeConflicts ?? vault?.stats?.contradictions ?? 0;
  const activeFacts = vault?.stats?.activeFacts ?? tpl?.activeFacts;

  if (sidebarFactsTag && activeFacts != null) {
    sidebarFactsTag.textContent = `${activeFacts}`;
  }

  budgetPillEl.classList.remove('state-razor', 'state-warn', 'state-choked');
  const pct = Math.max(8, Math.min(100, Math.round((l0Tokens / l0Cap) * 100)));
  budgetFillEl.style.width = `${pct}%`;

  if (l0Tokens > l0Cap * 1.15 || conflicts > 0) {
    budgetPillEl.classList.add('state-choked');
    budgetTextEl.textContent = `L0 ${formatNum(l0Tokens)} tok`;
    budgetDeltaEl.textContent = conflicts > 0 ? `${conflicts} conflicts` : 'OVER CAP';
  } else if (l0Tokens > l0Cap) {
    budgetPillEl.classList.add('state-warn');
    budgetTextEl.textContent = `L0 ${formatNum(l0Tokens)} tok`;
    budgetDeltaEl.textContent = `cap ${l0Cap}`;
  } else {
    budgetPillEl.classList.add('state-razor');
    budgetTextEl.textContent = `L0 ${formatNum(l0Tokens)} tok`;
    budgetDeltaEl.textContent = `0 conflicts`;
  }
}

function renderBreadcrumbs() {
  const vault = state.vaultCache[state.activeTemplateId];
  const vaultName = vault?.config?.name || state.activeTemplateId || 'Vault';

  const modeLabels = {
    workspace: null,
    bitemporal: 'Bi-Temporal Fact Lab',
    simulator: 'Context-Choke Simulator',
    mcp: 'MCP & Agent Connect',
    ci: 'Context CI & Scale',
    company: 'Company Blueprint',
  };

  const parts = [];

  if (state.activeMode === 'workspace' && vault) {
    parts.push(`<button type="button" class="crumb-btn" id="crumb-vault">${escapeHtml(shortVaultLabel({ id: vault.id, name: vaultName }))}</button>`);
    const allItems = [...(vault.pages || []), ...(vault.skills || [])];
    const activePage = allItems.find((p) => p.id === state.activePageId);
    if (activePage) {
      parts.push(`<span class="crumb-sep">/</span>`);
      parts.push(`<span class="crumb-current" title="${escapeHtml(activePage.title)}">${escapeHtml(activePage.icon || '')} ${escapeHtml(activePage.title)}</span>`);
    }
  } else if (modeLabels[state.activeMode]) {
    parts.push(`<span class="crumb-current">${escapeHtml(modeLabels[state.activeMode])}</span>`);
  } else {
    parts.push(`<span class="crumb-current">HyperCortex</span>`);
  }

  breadcrumbsEl.innerHTML = parts.join('');
  breadcrumbsEl.querySelector('#crumb-vault')?.addEventListener('click', () => switchMode('workspace'));
}

function renderSidebarTree() {
  const vault = state.vaultCache[state.activeTemplateId];
  if (!vault) return;

  const pages = vault.pages || [];
  const skills = (vault.skills || []).map((s) => ({
    ...s,
    kind: 'skill',
    tier: 'L3',
    tab: 'Skills',
    section: 'Native Skills',
  }));
  const allItems = [...pages, ...skills];

  sidebarVaultLabel.textContent = shortVaultLabel({ id: vault.id, name: vault.config?.name });
  sidebarPageCount.textContent = `${pages.length}p · ${skills.length}s`;

  const tabSet = new Set(['All']);
  for (const t of vault.config?.tabs || []) tabSet.add(String(t));
  for (const p of pages) if (p.tab) tabSet.add(p.tab);
  if (skills.length) tabSet.add('Skills');

  const tabs = Array.from(tabSet);
  if (!tabs.includes(state.activeTab)) state.activeTab = 'All';

  sidebarTabsEl.innerHTML = tabs
    .map(
      (t) =>
        `<button type="button" class="sidebar-tab-chip${t === state.activeTab ? ' active' : ''}" data-sb-tab="${escapeHtml(t)}" role="tab" aria-selected="${t === state.activeTab}">${escapeHtml(t)}</button>`
    )
    .join('');

  sidebarTabsEl.querySelectorAll('[data-sb-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeTab = btn.dataset.sbTab;
      renderSidebarTree();
    });
  });

  const visible =
    state.activeTab === 'All'
      ? allItems
      : allItems.filter((item) => String(item.tab || '').toLowerCase() === state.activeTab.toLowerCase());

  const groups = [
    { key: 'L0', title: 'L0 Core RAM', dot: 'l0', items: [] },
    { key: 'L1', title: 'L1 Tri-Memory', dot: 'l1', items: [] },
    { key: 'L2', title: 'L2 Domain Vaults', dot: 'l2', items: [] },
    { key: 'L3', title: 'Native Skills', dot: 'skill', items: [] },
  ];

  for (const item of visible) {
    if (item.kind === 'skill' || String(item.tier).toUpperCase() === 'L3') groups[3].items.push(item);
    else if (String(item.tier).toUpperCase() === 'L0') groups[0].items.push(item);
    else if (String(item.tier).toUpperCase() === 'L1') groups[1].items.push(item);
    else groups[2].items.push(item);
  }

  const treeHtml = groups
    .filter((g) => g.items.length > 0)
    .map((g) => {
      const itemsHtml = g.items
        .map((item) => {
          const active = state.activeMode === 'workspace' && item.id === state.activePageId;
          const tok = (vault.pageStats && vault.pageStats[item.id]?.tokens) ?? item.tokens ?? estimateTokens(item.content || item.body || '');
          return `
            <button type="button" class="tree-item${active ? ' active' : ''}" data-tree-page="${escapeHtml(item.id)}" role="treeitem" aria-selected="${active}" title="${escapeHtml(item.title)}">
              <span class="tree-item-icon" aria-hidden="true">${escapeHtml(item.icon || (item.kind === 'database' ? '🗃️' : '📄'))}</span>
              <span class="tree-item-title">${escapeHtml(item.title)}</span>
              ${item.kind === 'database' ? '<span class="tree-item-kind">DB</span>' : ''}
              <span class="tree-item-tok">${formatNum(tok)}</span>
            </button>`;
        })
        .join('');
      return `
        <div class="tree-group">
          <div class="tree-group-header">
            <span><span class="tree-tier-dot ${g.dot}"></span>${escapeHtml(g.title)}</span>
            <span class="tabular" style="font-weight:500; color:var(--ink-muted)">${g.items.length}</span>
          </div>
          ${itemsHtml}
        </div>`;
    })
    .join('');

  sidebarTreeEl.innerHTML =
    treeHtml || `<div style="padding:14px 8px; font-size:12px; color:var(--ink-tertiary)">No pages in “${escapeHtml(state.activeTab)}”.</div>`;

  sidebarTreeEl.querySelectorAll('[data-tree-page]').forEach((btn) => {
    btn.addEventListener('click', () => selectPage(btn.dataset.treePage));
  });
}

/* ==========================================================================
   Active Mode Dispatcher
   ========================================================================== */

function getViewContext() {
  return {
    templates: state.templates,
    vault: state.vaultCache[state.activeTemplateId] || null,
    activeTemplateId: state.activeTemplateId,
    activePageId: state.activePageId,
    onSelectPage: selectPage,
    onSwitchMode: switchMode,
    onVaultUpdated: applyFreshVault,
    onVaultMutated: refreshActiveVault,
    onOpenImport: openImportModal,
    onOpenExport: openExportModal,
    onToast: showToast,
  };
}

function renderActiveMode() {
  const ctx = getViewContext();
  switch (state.activeMode) {
    case 'workspace':
      renderWorkspaceView(mainCanvas, ctx);
      break;
    case 'bitemporal':
      renderBiTemporalView(mainCanvas, ctx);
      break;
    case 'simulator':
      renderSimulatorView(mainCanvas, ctx);
      break;
    case 'mcp':
      renderMcpConnectView(mainCanvas, ctx);
      break;
    case 'ci':
      renderContextCiView(mainCanvas, ctx);
      break;
    case 'company':
      renderCompanyView(mainCanvas, ctx);
      break;
    default:
      renderWorkspaceView(mainCanvas, ctx);
  }
}

/* ==========================================================================
   Command Palette & Global Keyboard Shortcuts
   ========================================================================== */

const palette = createCommandPalette({
  getState: () => ({
    templates: state.templates,
    activeVault: state.vaultCache[state.activeTemplateId],
  }),
  openPage: openPageInVault,
  selectVault,
  switchMode,
  toggleTheme,
  openImportModal,
  openExportModal,
  editCurrentPage: editCurrentPageAction,
  runSleepConsolidation: runQuickSleepConsolidation,
  copyMcpJson: copyQuickMcpJson,
});

document.addEventListener('keydown', (e) => {
  const mod = e.metaKey || e.ctrlKey;

  if (mod && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (palette.isOpen()) {
      palette.close();
    } else {
      importModal.close();
      exportModal.close();
      palette.open();
    }
    return;
  }

  if (mod && e.key === '\\') {
    e.preventDefault();
    toggleSidebar();
    return;
  }

  if (mod && e.key.toLowerCase() === 's' && isInlineEditorOpen()) {
    e.preventDefault();
    triggerInlineEditorSave();
    return;
  }

  if (e.key === 'Escape') {
    if (palette.isOpen()) {
      e.preventDefault();
      palette.close();
      return;
    }
    if (importModal.isOpen()) {
      e.preventDefault();
      importModal.close();
      return;
    }
    if (exportModal.isOpen()) {
      e.preventDefault();
      exportModal.close();
      return;
    }
    if (isInlineEditorOpen()) {
      e.preventDefault();
      cancelInlineEditor();
    }
  }
});

document.querySelectorAll('.mode-nav-item').forEach((btn) => {
  btn.addEventListener('click', () => switchMode(btn.dataset.mode));
});
sidebarCollapseBtn.addEventListener('click', () => toggleSidebar(true));
sidebarExpandBtn.addEventListener('click', () => toggleSidebar(false));
themeToggleBtn.addEventListener('click', toggleTheme);
document.getElementById('topbar-search-btn')?.addEventListener('click', () => palette.open());
document.getElementById('sidebar-search-btn')?.addEventListener('click', () => palette.open());
document.getElementById('sidebar-import-btn')?.addEventListener('click', openImportModal);
document.getElementById('sidebar-export-btn')?.addEventListener('click', openExportModal);
budgetPillEl.addEventListener('click', () => switchMode('bitemporal'));

/* ==========================================================================
   Bootstrap Studio
   ========================================================================== */

async function bootstrap() {
  applyTheme(state.theme);

  try {
    const res = await api.getTemplates();
    state.templates = Array.isArray(res.templates) ? res.templates : [];
    const defaultId =
      res.defaultTemplateId ||
      (state.templates[0] && state.templates[0].id) ||
      null;

    renderVaultSwitcher();

    if (defaultId) {
      await selectVault(defaultId, false);
    } else {
      mainCanvas.innerHTML = `<div class="empty-state"><strong>No starter vaults found</strong><span>Add templates under templates/ and reload.</span></div>`;
    }
  } catch (err) {
    mainCanvas.innerHTML = `
      <div class="error-state">
        <strong>Unable to connect to HyperCortex Studio Server</strong>
        <span>${escapeHtml(err.message)}</span>
        <button type="button" class="btn btn-primary btn-sm" id="retry-boot-btn">Retry Connection</button>
      </div>`;
    document.getElementById('retry-boot-btn')?.addEventListener('click', bootstrap);
  }
}

bootstrap();
