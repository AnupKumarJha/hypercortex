import { escapeHtml, estimateTokens, formatNum, tierBadgeInfo } from './api.js';

/**
 * Instant Global Command Palette (⌘K / Ctrl+K) — Notion & Linear Signature UX.
 * Instant zero-animation overlay with fuzzy subsequence + token relevance scoring
 * across: Quick Actions, Active Vault Pages/Databases/Skills, all 6 Studio Modes,
 * and Starter Vaults.
 */

function fuzzySubsequenceScore(needle, haystack) {
  if (!needle) return 1;
  let nIdx = 0;
  let score = 0;
  let consecutive = 0;
  let prevMatch = -2;

  for (let hIdx = 0; hIdx < haystack.length && nIdx < needle.length; hIdx++) {
    if (haystack[hIdx] === needle[nIdx]) {
      const isBoundary =
        hIdx === 0 || /[\s\-_/.:(\[]/.test(haystack[hIdx - 1]);
      if (hIdx === prevMatch + 1) {
        consecutive += 1;
        score += 12 + consecutive * 4;
      } else {
        consecutive = 0;
        score += isBoundary ? 16 : 6;
      }
      if (hIdx === 0) score += 14;
      prevMatch = hIdx;
      nIdx += 1;
    }
  }
  if (nIdx !== needle.length) return 0;
  // Prefer tighter/shorter targets slightly
  return Math.max(1, score - Math.min(25, Math.floor(haystack.length / 18)));
}

function scoreCatalogItem(query, item) {
  const q = query.trim().toLowerCase();
  if (!q) return 1;

  const title = String(item.title || '').toLowerCase();
  const hay = String(item.searchText || title).toLowerCase();

  const actionBoost = item.group === 'Quick Actions' ? 35 : 0;

  if (title === q) return 1200 + actionBoost;
  if (title.startsWith(q)) return 950 + actionBoost;

  const titleIdx = title.indexOf(q);
  if (titleIdx !== -1) {
    const boundary = titleIdx === 0 || /[\s\-_/.]/.test(title[titleIdx - 1]);
    return (boundary ? 820 : 720) + actionBoost;
  }

  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length > 1 && tokens.every((t) => hay.includes(t))) {
    const titleHits = tokens.filter((t) => title.includes(t)).length;
    return 560 + titleHits * 60 + actionBoost;
  }

  if (hay.includes(q)) return 520 + actionBoost;

  // Fuzzy subsequence match on title first, then full searchText
  const compact = q.replace(/\s+/g, '');
  const titleFuzzy = fuzzySubsequenceScore(compact, title);
  if (titleFuzzy > 0) return 320 + titleFuzzy + actionBoost;

  const fullFuzzy = fuzzySubsequenceScore(compact, hay);
  if (fullFuzzy > 0) return 120 + fullFuzzy + actionBoost;

  return 0;
}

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

    // 1. Quick Actions (Notion / Linear daily commands)
    items.push(
      {
        group: 'Quick Actions',
        icon: '⚡',
        title: 'Import from Notion',
        sub: 'Compile Notion Markdown or 3 live dumps into <=850 tok L0 Core RAM (<20 ms)',
        badge: 'IMPORT',
        badgeCls: 'badge-emerald',
        searchText: 'import from notion markdown compile converter compress dump quick action',
        action: () => handlers.openImportModal(),
      },
      {
        group: 'Quick Actions',
        icon: '✎',
        title: 'Edit Current Page (Git Commit)',
        sub: 'Open inline Notion Markdown editor with live L0 token budget bar',
        badge: 'EDIT',
        badgeCls: 'badge-cobalt',
        searchText: 'edit page markdown inline git commit save current document',
        action: () => handlers.editCurrentPage(),
      },
      {
        group: 'Quick Actions',
        icon: '🌙',
        title: 'Run Sleep Consolidation',
        sub: 'Sweep contradictions, verify L0 budget cap & commit audit snapshot',
        badge: 'SLEEP',
        badgeCls: 'badge-plum',
        searchText: 'run sleep consolidation sweep contradictions letta background audit',
        action: () => handlers.runSleepConsolidation(),
      },
      {
        group: 'Quick Actions',
        icon: '↓',
        title: 'Export Vault Bundle',
        sub: 'Download active vault .json bundle + 3-second local install script',
        badge: 'EXPORT',
        badgeCls: 'badge-emerald',
        searchText: 'export vault bundle download json install script local cli',
        action: () => handlers.openExportModal(),
      },
      {
        group: 'Quick Actions',
        icon: '🔌',
        title: 'Copy MCP JSON',
        sub: 'Copy ready-to-paste Claude Code / Cursor / Antigravity .mcp.json config',
        badge: 'MCP',
        badgeCls: 'badge-cobalt',
        searchText: 'copy mcp json config claude code cursor antigravity windsurf stdio',
        action: () => handlers.copyMcpJson(),
      },
      {
        group: 'Quick Actions',
        icon: '↗',
        title: 'Back to Launch Site',
        sub: 'Return to HyperCortex homepage & live benchmark (/)',
        badge: 'HOME',
        badgeCls: '',
        searchText: 'back to launch site home landing page marketing website',
        action: () => {
          window.location.href = '/';
        },
      },
      {
        group: 'Quick Actions',
        icon: '★',
        title: 'Join Cloud & Enterprise Waitlist',
        sub: 'Reserve Free Cloud sync or 90-day Enterprise Design Partner access (/#waitlist)',
        badge: 'WAITLIST',
        badgeCls: 'badge-brass',
        searchText: 'join cloud waitlist enterprise signup early access pricing /#waitlist',
        action: () => {
          window.location.href = '/#waitlist';
        },
      },
      {
        group: 'Quick Actions',
        icon: '◐',
        title: 'Toggle Warm Paper / Obsidian Dark Theme',
        sub: 'Switch light and dark color scheme',
        badge: 'THEME',
        badgeCls: '',
        searchText: 'toggle theme dark light obsidian paper appearance mode',
        action: () => handlers.toggleTheme(),
      }
    );

    // 2. Active Vault Pages, Databases & Native Skills
    if (activeVault) {
      const vaultName = activeVault.config?.name || activeVault.id;
      for (const p of activeVault.pages || []) {
        const tier = tierBadgeInfo(p.tier, p.kind);
        const tok =
          (activeVault.pageStats && activeVault.pageStats[p.id]?.tokens) ??
          p.tokens ??
          estimateTokens(p.content || '');
        items.push({
          group: `${vaultName} Pages & Databases`,
          icon: p.icon || (p.kind === 'database' ? '🗃️' : '📄'),
          title: p.title,
          sub: `${p.tab || 'Vault'} · ${p.kind === 'database' ? 'Database' : 'Page'} · ${formatNum(tok)} tok`,
          badge: tier.label,
          badgeCls: tier.cls,
          searchText: `${p.id} ${p.title} ${p.tab} ${p.section} ${p.tier} ${p.status} ${p.kind} ${vaultName}`.toLowerCase(),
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
          searchText: `${s.id} ${s.title} ${s.description} skill procedural ${vaultName}`.toLowerCase(),
          action: () => handlers.openPage(activeVault.id, s.id),
        });
      }
    }

    // 3. All 6 Studio Modes
    const modes = [
      { id: 'workspace', icon: '📄', title: 'Workspace Mode', sub: 'Notion-style pages, databases & inline Git Markdown editor' },
      { id: 'bitemporal', icon: '🧬', title: 'Bi-Temporal Fact Lab', sub: 'Mutate/supersede facts live & run Sleep-Time Consolidation' },
      { id: 'simulator', icon: '▶', title: 'Context-Choke Simulator', sub: 'Compare Naive Flat-RAG vs HyperCortex + guardrails' },
      { id: 'mcp', icon: '🔌', title: 'MCP & Agent Connect', sub: 'Client configs & live 8-tool JSON-RPC 2.0 playground' },
      { id: 'ci', icon: '🛡️', title: 'Context CI & Scale', sub: 'Run 44+ adversarial tests & inspect 1,000-fact p95 latency' },
      { id: 'company', icon: '📈', title: 'Company Blueprint ($1B)', sub: 'Manifesto, Master Plan, GTM, Launch War Room & Enterprise Brief' },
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

    // 4. Switch Starter Vault
    for (const t of templates || []) {
      items.push({
        group: 'Switch Starter Vault',
        icon: t.icon || '◈',
        title: `${t.name} (${t.persona})`,
        sub: `${t.role || t.tagline || ''} · L0 ${formatNum(t.l0Tokens)} tok`,
        badge: t.id,
        badgeCls: 'badge-cobalt',
        searchText: `vault switch ${t.id} ${t.name} ${t.persona} ${t.role} ${t.tagline}`.toLowerCase(),
        action: () => handlers.selectVault(t.id, false),
      });
    }

    return items;
  }

  function renderResults(query) {
    const q = String(query || '').trim();
    const catalog = buildCatalog();

    if (q) {
      flatItems = catalog
        .map((item) => ({ item, score: scoreCatalogItem(q, item) }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 28)
        .map((x) => x.item);
    } else {
      // Balanced default view: Quick Actions + Top Vault Pages + Modes + Vaults
      flatItems = catalog.slice(0, 32);
    }

    if (selectedIdx >= flatItems.length) selectedIdx = 0;

    if (!flatItems.length) {
      resultsEl.innerHTML = `<div class="empty-state" style="padding:28px;"><span>No matches for “${escapeHtml(query)}”</span></div>`;
      return;
    }

    let currentGroup = null;
    const html = [];
    flatItems.forEach((item, idx) => {
      if (!q && item.group !== currentGroup) {
        currentGroup = item.group;
        html.push(`<div class="palette-group-label">${escapeHtml(currentGroup)}</div>`);
      } else if (q && idx === 0) {
        html.push(`<div class="palette-group-label">Top Matches (${flatItems.length})</div>`);
      }
      html.push(`
        <button type="button" class="palette-item${idx === selectedIdx ? ' selected' : ''}" data-pal-idx="${idx}" role="option" aria-selected="${idx === selectedIdx}">
          <div class="palette-item-left">
            <span class="palette-item-icon" aria-hidden="true">${escapeHtml(item.icon)}</span>
            <div style="min-width:0;">
              <div class="palette-item-title">${escapeHtml(item.title)}</div>
              <div class="palette-item-sub">${escapeHtml(item.sub)}</div>
            </div>
          </div>
          ${item.badge ? `<span class="badge ${item.badgeCls}" style="font-size:10px; padding:2px 6px; flex-shrink:0;">${escapeHtml(item.badge)}</span>` : ''}
        </button>
      `);
    });

    resultsEl.innerHTML = html.join('');
    resultsEl.querySelectorAll('[data-pal-idx]').forEach((btn) => {
      btn.addEventListener('click', () => executeItem(Number(btn.dataset.palIdx)));
      btn.addEventListener('mouseenter', () => {
        const nextIdx = Number(btn.dataset.palIdx);
        if (nextIdx !== selectedIdx) {
          selectedIdx = nextIdx;
          resultsEl.querySelectorAll('.palette-item').forEach((el, i) => {
            const sel = i === selectedIdx;
            el.classList.toggle('selected', sel);
            el.setAttribute('aria-selected', String(sel));
          });
        }
      });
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
