import { escapeHtml, tierBadgeInfo } from './api.js';

/**
 * Instant Command Palette (⌘K) — zero animation for instant perceived speed.
 * Searches across active vault pages, databases, skills, all 4 starter vaults,
 * all 6 Studio Modes, and quick actions.
 */

export function createCommandPalette(handlers) {
  const backdrop = document.getElementById('palette-backdrop');
  const input = document.getElementById('palette-input');
  const resultsEl = document.getElementById('palette-results');

  let isOpen = false;
  let flatItems = [];
  let selectedIdx = 0;

  function buildCatalog() {
    const { templates, activeVault } = handlers.getState();
    const items = [];

    if (activeVault) {
      const vaultName = activeVault.config?.name || activeVault.id;
      for (const p of activeVault.pages || []) {
        const tier = tierBadgeInfo(p.tier, p.kind);
        items.push({
          group: `${vaultName} Pages & Databases`,
          icon: p.icon || (p.kind === 'database' ? '🗃️' : '📄'),
          title: p.title,
          sub: `${p.tab || ''} · ${p.section || ''} · ${p.kind === 'database' ? 'Database' : 'Page'}`,
          badge: tier.label,
          badgeCls: tier.cls,
          searchText: `${p.title} ${p.tab} ${p.section} ${p.tier} ${p.status} ${p.kind} ${vaultName}`.toLowerCase(),
          action: () => handlers.openPage(activeVault.id, p.id),
        });
      }
      for (const s of activeVault.skills || []) {
        items.push({
          group: `${vaultName} Native Skills`,
          icon: s.icon || '⚙️',
          title: s.title,
          sub: s.description || 'Procedural Skill',
          badge: 'SKILL',
          badgeCls: 'badge-skill',
          searchText: `${s.title} ${s.description} skill ${vaultName}`.toLowerCase(),
          action: () => handlers.openPage(activeVault.id, s.id),
        });
      }
    }

    for (const t of templates || []) {
      items.push({
        group: 'Switch Starter Vault',
        icon: t.icon || '◈',
        title: `${t.name} (${t.persona})`,
        sub: `${t.role || t.tagline || ''} · L0 ${t.l0Tokens ?? '—'} tok`,
        badge: t.id,
        badgeCls: 'badge-cobalt',
        searchText: `vault switch ${t.id} ${t.name} ${t.persona} ${t.role} ${t.tagline}`.toLowerCase(),
        action: () => handlers.selectVault(t.id, false),
      });
    }

    const modes = [
      { id: 'workspace', icon: '📄', title: 'Workspace Browser', sub: 'Notion-style pages, databases & Git Markdown editor' },
      { id: 'bitemporal', icon: '🧬', title: 'Bi-Temporal Fact Lab', sub: 'Mutate/supersede facts live & run Sleep-Time Consolidation' },
      { id: 'simulator', icon: '▶', title: 'Context-Choke Simulator', sub: 'Compare Naive Flat-RAG vs HyperCortex + guardrails' },
      { id: 'mcp', icon: '🔌', title: 'MCP & Agent Connect', sub: 'Client configs & live 8-tool JSON-RPC 2.0 playground' },
      { id: 'ci', icon: '🛡️', title: 'Context CI & Scale', sub: 'Run 40+ adversarial tests & inspect 1,000-fact p95 latency' },
      { id: 'company', icon: '📈', title: 'Company Blueprint ($1B)', sub: 'Read Manifesto, Master Plan, GTM, Investor Memo & Roadmap' },
    ];
    for (const m of modes) {
      items.push({
        group: 'Studio Modes',
        icon: m.icon,
        title: m.title,
        sub: m.sub,
        badge: 'MODE',
        badgeCls: '',
        searchText: `mode ${m.title} ${m.sub} ${m.id}`.toLowerCase(),
        action: () => handlers.switchMode(m.id),
      });
    }

    items.push({
      group: 'Quick Actions',
      icon: '◐',
      title: 'Toggle Warm Paper / Obsidian Dark Theme',
      sub: 'Switch light and dark color scheme',
      badge: 'THEME',
      badgeCls: '',
      searchText: 'toggle theme dark light obsidian paper'.toLowerCase(),
      action: () => handlers.toggleTheme(),
    });

    return items;
  }

  function renderResults(query) {
    const q = String(query || '').trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    const catalog = buildCatalog();

    flatItems = tokens.length
      ? catalog.filter((item) => tokens.every((t) => item.searchText.includes(t)))
      : catalog.slice(0, 26);

    if (selectedIdx >= flatItems.length) selectedIdx = 0;

    if (!flatItems.length) {
      resultsEl.innerHTML = `<div class="empty-state" style="padding:28px;"><span>No matches for “${escapeHtml(query)}”</span></div>`;
      return;
    }

    let currentGroup = null;
    const html = [];
    flatItems.forEach((item, idx) => {
      if (item.group !== currentGroup) {
        currentGroup = item.group;
        html.push(`<div class="palette-group-label">${escapeHtml(currentGroup)}</div>`);
      }
      html.push(`
        <button type="button" class="palette-item${idx === selectedIdx ? ' selected' : ''}" data-pal-idx="${idx}" role="option" aria-selected="${idx === selectedIdx}">
          <div class="palette-item-left">
            <span aria-hidden="true">${escapeHtml(item.icon)}</span>
            <div style="min-width:0;">
              <div style="font-weight:500; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(item.title)}</div>
              <div class="palette-item-sub" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(item.sub)}</div>
            </div>
          </div>
          ${item.badge ? `<span class="badge ${item.badgeCls}" style="font-size:10px; padding:2px 6px">${escapeHtml(item.badge)}</span>` : ''}
        </button>
      `);
    });

    resultsEl.innerHTML = html.join('');
    resultsEl.querySelectorAll('[data-pal-idx]').forEach((btn) => {
      btn.addEventListener('click', () => executeItem(Number(btn.dataset.palIdx)));
    });
  }

  function executeItem(idx) {
    const item = flatItems[idx];
    if (!item) return;
    close();
    item.action();
  }

  function open() {
    isOpen = true;
    selectedIdx = 0;
    backdrop.classList.remove('hidden');
    backdrop.setAttribute('aria-hidden', 'false');
    input.value = '';
    renderResults('');
    input.focus();
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    backdrop.classList.add('hidden');
    backdrop.setAttribute('aria-hidden', 'true');
  }

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });

  input.addEventListener('input', () => {
    selectedIdx = 0;
    renderResults(input.value);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (flatItems.length) {
        selectedIdx = (selectedIdx + 1) % flatItems.length;
        renderResults(input.value);
        resultsEl.querySelector('.palette-item.selected')?.scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (flatItems.length) {
        selectedIdx = (selectedIdx - 1 + flatItems.length) % flatItems.length;
        renderResults(input.value);
        resultsEl.querySelector('.palette-item.selected')?.scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      executeItem(selectedIdx);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    }
  });

  return { open, close, isOpen: () => isOpen };
}
