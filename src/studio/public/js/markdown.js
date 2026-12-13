import { escapeHtml } from './api.js';

/**
 * XSS-safe Notion-flavored Markdown renderer.
 * Supports:
 *  - Attribute-free Notion inline tags (<b>, <strong>, <i>, <em>, <code>, <br>) + HTML entity decoding
 *  - <callout icon="..." tone="...">...</callout> & GitHub Alerts (> [!NOTE] / WARNING / CAUTION / TIP / IMPORTANT)
 *  - GFM Tables, fenced code blocks with copy button, interactive checkboxes, headings, lists, blockquotes, HRs
 *  - Epistemic chips: [VERIFIED], [UNVERIFIED], [HYPOTHESIS], [VERIFIED PROOF], [TARGET / PROJECTION], 🚨
 */

const SAFE_ENTITY_MAP = {
  '&lt;': '<',
  '&gt;': '>',
  '&amp;': '&',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
};

function decodeBasicEntities(str) {
  return String(str ?? '').replace(
    /&(?:lt|gt|amp|quot|#39|apos|nbsp);/g,
    (m) => SAFE_ENTITY_MAP[m] ?? m
  );
}

export function renderInline(raw) {
  const tagTokens = [];
  const putTag = (safeHtml) => {
    const idx = tagTokens.length;
    tagTokens.push(safeHtml);
    return `\u0001TAG${idx}\u0001`;
  };

  let src = String(raw ?? '');

  // Protect <code>...</code> spans first
  const htmlCodeSpans = [];
  src = src.replace(/<code>([\s\S]*?)<\/code>/gi, (_, inner) => {
    const idx = htmlCodeSpans.length;
    htmlCodeSpans.push(`<code>${escapeHtml(decodeBasicEntities(inner))}</code>`);
    return `\u0000HCODE${idx}\u0000`;
  });

  // Extract strictly attribute-free safe inline tags
  src = src
    .replace(/<(?:b|strong)>/gi, () => putTag('<strong>'))
    .replace(/<\/(?:b|strong)>/gi, () => putTag('</strong>'))
    .replace(/<(?:i|em)>/gi, () => putTag('<em>'))
    .replace(/<\/(?:i|em)>/gi, () => putTag('</em>'))
    .replace(/<br\s*\/?>/gi, () => putTag('<br />'));

  // Decode basic entities then escape ALL HTML safely
  let s = escapeHtml(decodeBasicEntities(src));

  // Protect backtick code spans
  const codeSpans = [];
  s = s.replace(/`([^`]+)`/g, (_, code) => {
    const idx = codeSpans.length;
    codeSpans.push(`<code>${code}</code>`);
    return `\u0000CODE${idx}\u0000`;
  });

  // Safe links [label](https://...)
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, url) => {
    return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });

  // Bold & Italic
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>');

  // Epistemic Grounding Chips
  s = s.replace(/\[VERIFIED PROOF\]/g, '<span class="epistemic-pill epistemic-verified">VERIFIED PROOF</span>');
  s = s.replace(/\[VERIFIED\]/g, '<span class="epistemic-pill epistemic-verified">VERIFIED</span>');
  s = s.replace(/\[UNVERIFIED\]/g, '<span class="epistemic-pill epistemic-unverified">UNVERIFIED</span>');
  s = s.replace(/\[TARGET\s*\/\s*PROJECTION\]/g, '<span class="epistemic-pill epistemic-hypothesis">TARGET / PROJECTION</span>');
  s = s.replace(/\[HYPOTHESIS\]/g, '<span class="epistemic-pill epistemic-hypothesis">HYPOTHESIS</span>');
  s = s.replace(/🚨/g, '<span class="epistemic-siren" title="High-priority alert">🚨</span>');

  // Restore code & safe inline tags
  s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, i) => codeSpans[Number(i)]);
  s = s.replace(/\u0000HCODE(\d+)\u0000/g, (_, i) => htmlCodeSpans[Number(i)]);
  s = s.replace(/\u0001TAG(\d+)\u0001/g, (_, i) => tagTokens[Number(i)]);
  return s;
}

function splitTableRow(line) {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells = [];
  let cur = '';
  for (let i = 0; i < trimmed.length; i++) {
    if (trimmed[i] === '\\' && trimmed[i + 1] === '|') {
      cur += '|';
      i++;
    } else if (trimmed[i] === '|') {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += trimmed[i];
    }
  }
  cells.push(cur.trim());
  return cells;
}

function isTableSeparator(line) {
  return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(line);
}

const ALERT_META = {
  WARNING: { icon: '⚠️', tone: 'warning' },
  CAUTION: { icon: '🚨', tone: 'caution' },
  IMPORTANT: { icon: '◆', tone: 'important' },
  TIP: { icon: '💡', tone: 'tip' },
  NOTE: { icon: 'ℹ️', tone: 'note' },
};

export function renderMarkdown(markdown) {
  if (!markdown || !String(markdown).trim()) {
    return '<p style="color: var(--ink-tertiary)">No content on this page yet.</p>';
  }

  const lines = String(markdown).replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;

  // Strip YAML frontmatter if accidentally included in raw markdown
  if (lines[0] && lines[0].trim() === '---') {
    let endFm = -1;
    for (let k = 1; k < Math.min(lines.length, 30); k++) {
      if (lines[k].trim() === '---') {
        endFm = k;
        break;
      }
    }
    if (endFm > 0) i = endFm + 1;
  }

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    // Fenced code block
    const fenceMatch = line.match(/^```([\w-]*)\s*$/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || 'text';
      const codeLines = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      const rawCode = codeLines.join('\n');
      out.push(
        `<div class="md-code-block">` +
          `<div class="md-code-header"><span>${escapeHtml(lang)}</span>` +
          `<button type="button" class="btn btn-ghost btn-sm md-copy-code" data-code="${escapeHtml(rawCode)}">Copy</button>` +
          `</div>` +
          `<pre><code>${escapeHtml(rawCode)}</code></pre>` +
        `</div>`
      );
      continue;
    }

    // Notion <callout icon="..." tone="...">...</callout>
    const calloutStart = line.match(/^\s*<callout([^>]*)>(.*)$/i);
    if (calloutStart) {
      const attrs = calloutStart[1] || '';
      const iconMatch = attrs.match(/icon=["']([^"']+)["']/i);
      const toneMatch = attrs.match(/tone=["']([^"']+)["']/i);
      const icon = iconMatch ? iconMatch[1] : '📌';
      const tone = toneMatch ? toneMatch[1].toLowerCase() : 'default';

      let rest = calloutStart[2] || '';
      const bodyLines = [];
      if (/<\/callout>\s*$/i.test(rest)) {
        bodyLines.push(rest.replace(/<\/callout>\s*$/i, ''));
        i++;
      } else {
        if (rest.trim()) bodyLines.push(rest);
        i++;
        while (i < lines.length && !/<\/callout>/i.test(lines[i])) {
          bodyLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) {
          bodyLines.push(lines[i].replace(/<\/callout>.*/i, ''));
          i++;
        }
      }

      const bodyHtml = bodyLines
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => renderInline(l))
        .join('<br />');

      out.push(
        `<div class="notion-callout tone-${escapeHtml(tone)}">` +
          `<span class="notion-callout-icon" aria-hidden="true">${escapeHtml(icon)}</span>` +
          `<div class="notion-callout-body">${bodyHtml}</div>` +
        `</div>`
      );
      continue;
    }

    // Horizontal rule
    if (/^\s*(?:---+|___+|\*\*\*+)\s*$/.test(line)) {
      out.push('<hr />');
      i++;
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      out.push(`<h${level}>${renderInline(headingMatch[2].trim())}</h${level}>`);
      i++;
      continue;
    }

    // Blockquotes & GitHub Alerts
    if (/^\s*>/.test(line)) {
      const quoteLines = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      const alertMatch = quoteLines[0] && quoteLines[0].match(/^\[!(WARNING|CAUTION|IMPORTANT|TIP|NOTE)\]\s*(.*)$/i);
      if (alertMatch) {
        const meta = ALERT_META[alertMatch[1].toUpperCase()] || ALERT_META.NOTE;
        const heading = alertMatch[2] ? `<strong>${renderInline(alertMatch[2])}</strong>` : '';
        const body = quoteLines
          .slice(1)
          .filter((l) => l.trim())
          .map((l) => renderInline(l))
          .join('<br />');
        out.push(
          `<div class="notion-callout tone-${meta.tone}">` +
            `<span class="notion-callout-icon" aria-hidden="true">${meta.icon}</span>` +
            `<div class="notion-callout-body">${heading}${heading && body ? '<br />' : ''}${body}</div>` +
          `</div>`
        );
      } else {
        out.push(`<blockquote class="notion-quote">${quoteLines.map((l) => renderInline(l)).join('<br />')}</blockquote>`);
      }
      continue;
    }

    // Markdown Table
    if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        rows.push(splitTableRow(lines[i]));
        i++;
      }
      const thHtml = headers.map((h) => `<th>${renderInline(h)}</th>`).join('');
      const tbHtml = rows
        .map((r) => `<tr>${headers.map((_, idx) => `<td>${renderInline(r[idx] ?? '')}</td>`).join('')}</tr>`)
        .join('');
      out.push(
        `<div class="md-table-wrap"><table class="md-table">` +
          `<thead><tr>${thHtml}</tr></thead>` +
          `<tbody>${tbHtml}</tbody>` +
        `</table></div>`
      );
      continue;
    }

    // Interactive Task Checkboxes
    if (/^\s*[-*]\s+\[[ xX]\]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+\[[ xX]\]\s+/.test(lines[i])) {
        const m = lines[i].match(/^\s*[-*]\s+\[([ xX])\]\s+(.*)$/);
        const checked = m[1].toLowerCase() === 'x';
        items.push(
          `<li class="md-task-item${checked ? ' checked' : ''}">` +
            `<input type="checkbox" ${checked ? 'checked' : ''} />` +
            `<span>${renderInline(m[2])}</span>` +
          `</li>`
        );
        i++;
      }
      out.push(`<ul class="md-task-list">${items.join('')}</ul>`);
      continue;
    }

    // Unordered list
    if (/^\s*[-*•]\s+/.test(line)) {
      const items = [];
      while (
        i < lines.length &&
        /^\s*[-*•]\s+/.test(lines[i]) &&
        !/^\s*[-*]\s+\[[ xX]\]\s+/.test(lines[i])
      ) {
        items.push(`<li>${renderInline(lines[i].replace(/^\s*[-*•]\s+/, ''))}</li>`);
        i++;
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    // Ordered list
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(`<li>${renderInline(lines[i].replace(/^\s*\d+[.)]\s+/, ''))}</li>`);
        i++;
      }
      out.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    // Paragraph
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s|```|\s*>|\s*<callout|\s*[-*•]\s|\s*\d+[.)]\s|\s*(?:---+|___+|\*\*\*+)\s*$)/.test(lines[i])
    ) {
      if (lines[i].includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) break;
      paraLines.push(lines[i].trim());
      i++;
    }
    if (paraLines.length) {
      out.push(`<p>${renderInline(paraLines.join(' '))}</p>`);
    } else {
      i++;
    }
  }

  return out.join('\n');
}
