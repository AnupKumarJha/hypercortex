/**
 * HyperCortex Studio API client & shared pure utilities.
 * Talks exclusively to same-origin HyperCortex Studio API (/api/*).
 */

export async function fetchJSON(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    const msg = (data && (data.error || data.message)) || `HTTP ${res.status} on ${url}`;
    const err = new Error(msg);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  getHealth: () => fetchJSON('/api/health'),
  getTemplates: () => fetchJSON('/api/templates'),
  getVault: (templateId) => fetchJSON(`/api/vault/${encodeURIComponent(templateId)}`),
  savePage: (templateId, pageId, content) =>
    fetchJSON(`/api/vault/${encodeURIComponent(templateId)}/page/${encodeURIComponent(pageId)}`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),
  saveVaultPage: (templateId, payload) =>
    fetchJSON(`/api/vault/${encodeURIComponent(templateId)}/page/save`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  exportVault: (templateId) =>
    fetchJSON(`/api/vault/${encodeURIComponent(templateId)}/export`),
  getExportDownloadUrl: (templateId) =>
    `/api/vault/${encodeURIComponent(templateId)}/export?download=1`,
  getImportSamples: () => fetchJSON('/api/import/samples'),
  compileNotionImport: (payload) =>
    fetchJSON('/api/import/compile', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  writeFact: (templateId, payload) =>
    fetchJSON(`/api/vault/${encodeURIComponent(templateId)}/facts`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  runSleep: (templateId) =>
    fetchJSON(`/api/vault/${encodeURIComponent(templateId)}/sleep`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  simulate: (templateId, payload) =>
    fetchJSON(`/api/vault/${encodeURIComponent(templateId)}/simulate`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  callMcp: (templateId, payload) =>
    fetchJSON(`/api/vault/${encodeURIComponent(templateId)}/mcp`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  runCi: (templateId) =>
    fetchJSON('/api/ci/run', {
      method: 'POST',
      body: JSON.stringify(templateId ? { templateId } : {}),
    }),
  getCiReport: () => fetchJSON('/api/ci/report'),
  getGitLog: (templateId) =>
    fetchJSON(`/api/vault/${encodeURIComponent(templateId)}/git/log`),
  getGitDiff: (templateId, from, to) => {
    const qs = new URLSearchParams();
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return fetchJSON(`/api/vault/${encodeURIComponent(templateId)}/git/diff${suffix}`);
  },
  getMcpConfigs: (templateId) =>
    fetchJSON(`/api/mcp-configs/${encodeURIComponent(templateId)}`),
  getCompany: () => fetchJSON('/api/company'),
};

export function downloadJsonBlob(filename, payload) {
  const json = typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function triggerDirectDownload(url, filename) {
  const a = document.createElement('a');
  a.href = url;
  if (filename) a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function estimateTokens(text) {
  const s = String(text || '').trim();
  if (!s) return 0;
  const words = s.split(/\s+/).filter(Boolean).length;
  return Math.round(Math.max(words * 1.32, s.length / 3.85));
}

export function countWords(text) {
  const s = String(text || '').trim();
  return s ? s.split(/\s+/).filter(Boolean).length : 0;
}

export function formatNum(n) {
  const num = Number(n);
  if (!Number.isFinite(num)) return '—';
  return num.toLocaleString('en-US');
}

export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  document.body.removeChild(ta);
  return ok;
}

export function classifyPillTone(raw) {
  const val = String(raw || '').toLowerCase();
  if (!val) return '';
  if (/superseded|deprecated|archived|replaced|stale/.test(val)) {
    return 'badge-amber';
  }
  if (/choked|red|alert|blocked|critical|missed|overdue|kill|hard stop|danger|breach|fail|9[0-9]\/100|8[5-9]\/100|🚨/.test(val)) {
    return 'badge-crimson';
  }
  if (/verified|active|done|live|closed|caught|clean|pass|razor|emerald|approved|l0/.test(val)) {
    return 'badge-emerald';
  }
  if (/unverified|pending|warning|amber|mixed|draft|wait|pause|hold|partial|l2/.test(val)) {
    return 'badge-amber';
  }
  if (/hypothesis|skill|procedural|sleep|sota|moonshot|l3/.test(val)) {
    return 'badge-plum';
  }
  if (/engine|l1|graph|episodic|semantic|in progress|cobalt/.test(val)) {
    return 'badge-cobalt';
  }
  if (/winner|brass|★|\$1b/.test(val)) {
    return 'badge-brass';
  }
  return '';
}

export function tierBadgeInfo(tier, kind) {
  if (kind === 'skill' || String(tier).toUpperCase() === 'L3') {
    return { label: 'NATIVE SKILL', cls: 'badge-skill' };
  }
  const t = String(tier || '').toUpperCase();
  if (t === 'L0') return { label: 'L0 CORE RAM', cls: 'badge-l0' };
  if (t === 'L1') return { label: 'L1 ENGINE', cls: 'badge-l1' };
  if (t === 'L2') return { label: 'L2 VAULT', cls: 'badge-l2' };
  return { label: t || 'PAGE', cls: '' };
}
