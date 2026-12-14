/**
 * Pure citation formatting utilities for CiteLite.
 * Supports APA 7th, IEEE, Chicago (Author-Date), and BibTeX.
 */

/**
 * Turn given name(s) into initials, e.g. "John Paul" -> "J. P."
 * @param {string} given
 * @returns {string}
 */
export function toInitials(given = '') {
  return given
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean)
    .map((part) => `${part[0].toUpperCase()}.`)
    .join(' ');
}

/**
 * Parse a user-entered author string into [{ given, family }].
 * Supports semicolon-separated authors:
 *   "John Doe; Jane Smith" or "Doe, John; Smith, Jane"
 * @param {string} input
 * @returns {Array<{given: string, family: string}>}
 */
export function parseAuthorsInput(input = '') {
  return input
    .split(/[;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entry) => {
      if (entry.includes(',')) {
        const [family, ...rest] = entry.split(',');
        return {
          family: family.trim(),
          given: rest.join(',').trim(),
        };
      }
      const parts = entry.split(/\s+/);
      if (parts.length === 1) {
        return { given: '', family: parts[0] };
      }
      const family = parts.pop();
      return { given: parts.join(' '), family };
    });
}

/**
 * Format authors list for APA 7th edition.
 */
function formatAuthorsAPA(authors = []) {
  if (!authors.length) return '';
  const formatted = authors.map((a) => {
    const initials = toInitials(a.given);
    if (a.family && initials) return `${a.family}, ${initials}`;
    return a.family || a.given;
  });

  if (formatted.length === 1) return formatted[0];
  if (formatted.length === 2) return `${formatted[0]}, & ${formatted[1]}`;
  if (formatted.length <= 20) {
    return `${formatted.slice(0, -1).join(', ')}, & ${formatted[formatted.length - 1]}`;
  }
  return `${formatted.slice(0, 19).join(', ')}, ... ${formatted[formatted.length - 1]}`;
}

/**
 * Format authors list for IEEE.
 */
function formatAuthorsIEEE(authors = []) {
  if (!authors.length) return '';
  const formatted = authors.map((a) => {
    const initials = toInitials(a.given);
    if (initials && a.family) return `${initials} ${a.family}`;
    return a.family || a.given;
  });

  if (formatted.length === 1) return formatted[0];
  if (formatted.length === 2) return `${formatted[0]} and ${formatted[1]}`;
  if (formatted.length <= 6) {
    return `${formatted.slice(0, -1).join(', ')}, and ${formatted[formatted.length - 1]}`;
  }
  return `${formatted[0]} et al.`;
}

/**
 * Format authors list for Chicago Author-Date.
 */
function formatAuthorsChicago(authors = []) {
  if (!authors.length) return '';
  const first = authors[0];
  const firstStr = first.family && first.given ? `${first.family}, ${first.given}` : first.family || first.given;
  if (authors.length === 1) return firstStr;

  const rest = authors.slice(1).map((a) => (a.given && a.family ? `${a.given} ${a.family}` : a.family || a.given));
  if (authors.length === 2) return `${firstStr}, and ${rest[0]}`;
  if (authors.length <= 10) {
    return `${firstStr}, ${rest.slice(0, -1).join(', ')}, and ${rest[rest.length - 1]}`;
  }
  return `${firstStr}, ${rest.slice(0, 6).join(', ')}, et al.`;
}

/**
 * APA 7th Edition citation.
 * @param {object} ref
 * @returns {string}
 */
export function formatAPA(ref) {
  const parts = [];
  const authors = formatAuthorsAPA(ref.authors);
  const year = ref.year ? `(${ref.year}).` : '(n.d.).';
  const title = ref.title ? `${ref.title.replace(/\.$/, '')}.` : '';

  if (authors) {
    parts.push(`${authors} ${year}`);
    if (title) parts.push(title);
  } else {
    if (title) parts.push(title);
    parts.push(year);
  }

  if (ref.journal) {
    let source = ref.journal;
    if (ref.volume) {
      source += `, ${ref.volume}`;
      if (ref.issue) source += `(${ref.issue})`;
    }
    if (ref.pages) source += `, ${ref.pages}`;
    parts.push(`${source}.`);
  } else if (ref.publisher) {
    parts.push(`${ref.publisher}.`);
  }

  if (ref.doi) {
    parts.push(`https://doi.org/${ref.doi}`);
  } else if (ref.url) {
    parts.push(ref.url);
  }

  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * IEEE citation.
 * @param {object} ref
 * @param {number} [index=1]
 * @returns {string}
 */
export function formatIEEE(ref, index = 1) {
  const parts = [];
  const authors = formatAuthorsIEEE(ref.authors);
  if (authors) parts.push(`${authors},`);

  if (ref.title) {
    parts.push(`"${ref.title.replace(/\.$/, '')},"`);
  }

  const venueParts = [];
  if (ref.journal) venueParts.push(ref.journal);
  else if (ref.publisher) venueParts.push(ref.publisher);
  if (ref.volume) venueParts.push(`vol. ${ref.volume}`);
  if (ref.issue) venueParts.push(`no. ${ref.issue}`);
  if (ref.pages) venueParts.push(`pp. ${ref.pages}`);
  if (ref.year) venueParts.push(ref.year);

  if (venueParts.length) {
    parts.push(`${venueParts.join(', ')}.`);
  }

  if (ref.doi) {
    parts.push(`doi: ${ref.doi}.`);
  } else if (ref.url) {
    parts.push(`[Online]. Available: ${ref.url}`);
  }

  return `[${index}] ${parts.join(' ').replace(/\s+/g, ' ').trim()}`;
}

/**
 * Chicago (Author-Date) citation.
 * @param {object} ref
 * @returns {string}
 */
export function formatChicago(ref) {
  const parts = [];
  const authors = formatAuthorsChicago(ref.authors);
  const year = ref.year || 'n.d.';

  if (authors) {
    parts.push(`${authors.replace(/\.$/, '')}.`);
  }
  parts.push(`${year}.`);

  if (ref.title) {
    parts.push(`"${ref.title.replace(/\.$/, '')}."`);
  }

  if (ref.journal) {
    let venue = ref.journal;
    if (ref.volume) {
      venue += ` ${ref.volume}`;
      if (ref.issue) venue += ` (${ref.issue})`;
    }
    if (ref.pages) venue += `: ${ref.pages}`;
    parts.push(`${venue}.`);
  } else if (ref.publisher) {
    parts.push(`${ref.publisher}.`);
  }

  if (ref.doi) {
    parts.push(`https://doi.org/${ref.doi}.`);
  } else if (ref.url) {
    parts.push(`${ref.url}.`);
  }

  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * Generate a clean BibTeX citation key, e.g. "vaswani2017attention".
 */
function buildBibTeXKey(ref) {
  const family = (ref.authors?.[0]?.family || 'ref')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  const year = (ref.year || 'nd').replace(/[^0-9a-z]/gi, '');
  const firstWord = (ref.title || 'work')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .find((w) => w.length > 3) || 'work';
  return `${family || 'ref'}${year}${firstWord}`;
}

/**
 * BibTeX entry.
 * @param {object} ref
 * @returns {string}
 */
export function formatBibTeX(ref) {
  const entryType =
    ref.type === 'book'
      ? 'book'
      : ref.type === 'conference'
        ? 'inproceedings'
        : ref.type === 'website'
          ? 'misc'
          : 'article';

  const key = buildBibTeXKey(ref);
  const authorStr = (ref.authors || [])
    .map((a) => (a.family && a.given ? `${a.family}, ${a.given}` : a.family || a.given))
    .join(' and ');

  const fields = [];
  if (authorStr) fields.push(`  author    = {${authorStr}}`);
  if (ref.title) fields.push(`  title     = {${ref.title}}`);
  if (ref.journal) {
    const fieldName = entryType === 'inproceedings' ? 'booktitle' : 'journal';
    fields.push(`  ${fieldName.padEnd(9)} = {${ref.journal}}`);
  }
  if (ref.publisher) fields.push(`  publisher = {${ref.publisher}}`);
  if (ref.year) fields.push(`  year      = {${ref.year}}`);
  if (ref.volume) fields.push(`  volume    = {${ref.volume}}`);
  if (ref.issue) fields.push(`  number    = {${ref.issue}}`);
  if (ref.pages) fields.push(`  pages     = {${ref.pages}}`);
  if (ref.doi) fields.push(`  doi       = {${ref.doi}}`);
  if (ref.url) fields.push(`  url       = {${ref.url}}`);

  return `@${entryType}{${key},\n${fields.join(',\n')}\n}`;
}

/**
 * Format a single reference in the requested style.
 * @param {object} ref
 * @param {'apa'|'ieee'|'chicago'|'bibtex'} style
 * @param {number} [index=1]
 * @returns {string}
 */
export function formatCitation(ref, style = 'apa', index = 1) {
  switch (style) {
    case 'ieee':
      return formatIEEE(ref, index);
    case 'chicago':
      return formatChicago(ref);
    case 'bibtex':
      return formatBibTeX(ref);
    case 'apa':
    default:
      return formatAPA(ref);
  }
}

/**
 * Format an entire bibliography list.
 * APA and Chicago are sorted alphabetically; IEEE preserves order with numbering.
 * @param {object[]} refs
 * @param {'apa'|'ieee'|'chicago'|'bibtex'} style
 * @returns {string}
 */
export function formatBibliography(refs = [], style = 'apa') {
  if (!refs.length) return '';

  const list =
    style === 'apa' || style === 'chicago'
      ? [...refs].sort((a, b) => formatCitation(a, style).localeCompare(formatCitation(b, style)))
      : refs;

  const separator = style === 'bibtex' ? '\n\n' : '\n';
  return list.map((ref, idx) => formatCitation(ref, style, idx + 1)).join(separator);
}
