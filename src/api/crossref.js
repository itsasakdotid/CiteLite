/**
 * CrossRef REST API client for CiteLite.
 * Public API, no API key required: https://api.crossref.org/
 */

const CROSSREF_BASE = 'https://api.crossref.org/works';

/**
 * Strip URL prefixes and whitespace from a DOI string.
 * @param {string} raw
 * @returns {string}
 */
export function normalizeDOI(raw) {
  if (!raw) return '';
  return raw
    .trim()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')
    .replace(/^doi:\s*/i, '')
    .trim();
}

/**
 * Heuristic check to see if input looks like a DOI.
 * @param {string} input
 * @returns {boolean}
 */
export function isDOI(input) {
  const cleaned = normalizeDOI(input);
  return /^10\.\d{4,9}\/[-._;()/:A-Z0-9]+$/i.test(cleaned);
}

/**
 * Map CrossRef work type to simplified CiteLite type.
 * @param {string} crType
 * @returns {'journal'|'book'|'conference'|'website'|'other'}
 */
function mapWorkType(crType = '') {
  if (crType.includes('journal') || crType === 'article') return 'journal';
  if (crType.includes('book') || crType === 'monograph') return 'book';
  if (crType.includes('proceedings') || crType.includes('conference')) return 'conference';
  return 'other';
}

/**
 * Extract publication year from CrossRef date-parts fields.
 * @param {object} item
 * @returns {string}
 */
function extractYear(item) {
  const candidates = [
    item['published-print'],
    item['published-online'],
    item.issued,
    item.created,
  ];
  for (const field of candidates) {
    const year = field?.['date-parts']?.[0]?.[0];
    if (year) return String(year);
  }
  return '';
}

/**
 * Convert a CrossRef API work item into a normalized CiteLite reference object.
 * @param {object} item
 * @returns {object}
 */
export function parseCrossRefWork(item) {
  const authors = Array.isArray(item.author)
    ? item.author
        .map((a) => ({
          given: (a.given || '').trim(),
          family: (a.family || a.name || '').trim(),
        }))
        .filter((a) => a.family || a.given)
    : [];

  const title = Array.isArray(item.title) ? item.title[0] : item.title || 'Tanpa Judul';
  const container = Array.isArray(item['container-title'])
    ? item['container-title'][0]
    : item['container-title'] || '';

  return {
    id: generateId(),
    doi: item.DOI || '',
    type: mapWorkType(item.type),
    title: cleanText(title),
    authors,
    year: extractYear(item),
    journal: cleanText(container),
    volume: item.volume ? String(item.volume) : '',
    issue: item.issue ? String(item.issue) : '',
    pages: item.page ? String(item.page) : '',
    publisher: cleanText(item.publisher || ''),
    url: item.URL || (item.DOI ? `https://doi.org/${item.DOI}` : ''),
    project: 'Umum',
    createdAt: Date.now(),
  };
}

function cleanText(text) {
  return String(text || '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ref_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Fetch a single work from CrossRef by DOI.
 * @param {string} rawDoi
 * @returns {Promise<object>}
 */
export async function fetchByDOI(rawDoi) {
  const doi = normalizeDOI(rawDoi);
  if (!doi) {
    throw new Error('DOI tidak boleh kosong.');
  }

  const res = await fetch(`${CROSSREF_BASE}/${encodeURIComponent(doi)}`, {
    headers: { Accept: 'application/json' },
  });

  if (res.status === 404) {
    throw new Error(`DOI "${doi}" tidak ditemukan di CrossRef.`);
  }
  if (!res.ok) {
    throw new Error(`Gagal menghubungi CrossRef (HTTP ${res.status}).`);
  }

  const data = await res.json();
  if (!data?.message) {
    throw new Error('Format respons CrossRef tidak valid.');
  }
  return parseCrossRefWork(data.message);
}

/**
 * Search works by title or keywords on CrossRef.
 * @param {string} query
 * @param {number} rows
 * @returns {Promise<object[]>}
 */
export async function searchByTitle(query, rows = 6) {
  const trimmed = (query || '').trim();
  if (!trimmed) {
    throw new Error('Kata kunci pencarian tidak boleh kosong.');
  }

  const params = new URLSearchParams({
    'query.title': trimmed,
    rows: String(rows),
  });

  const res = await fetch(`${CROSSREF_BASE}?${params.toString()}`, {
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) {
    throw new Error(`Gagal mencari di CrossRef (HTTP ${res.status}).`);
  }

  const data = await res.json();
  const items = data?.message?.items || [];
  return items.map(parseCrossRefWork);
}
