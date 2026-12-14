/**
 * LocalStorage persistence & JSON backup utilities for CiteLite.
 */

const REFS_KEY = 'citelite_references_v1';
const THEME_KEY = 'citelite_theme_v1';

export function loadReferences() {
  try {
    const raw = localStorage.getItem(REFS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveReferences(refs) {
  localStorage.setItem(REFS_KEY, JSON.stringify(refs));
}

export function loadTheme() {
  const saved = localStorage.getItem(THEME_KEY);
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function saveTheme(theme) {
  localStorage.setItem(THEME_KEY, theme);
}

/**
 * Parse and validate an imported JSON backup string.
 * @param {string} jsonText
 * @returns {object[]}
 */
export function parseImportedJSON(jsonText) {
  const data = JSON.parse(jsonText);
  if (!Array.isArray(data)) {
    throw new Error('File backup harus berupa array referensi JSON.');
  }
  return data
    .filter((item) => item && typeof item === 'object' && typeof item.title === 'string')
    .map((item) => ({
      id: item.id || `ref_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      doi: String(item.doi || ''),
      type: item.type || 'journal',
      title: String(item.title),
      authors: Array.isArray(item.authors) ? item.authors : [],
      year: String(item.year || ''),
      journal: String(item.journal || ''),
      volume: String(item.volume || ''),
      issue: String(item.issue || ''),
      pages: String(item.pages || ''),
      publisher: String(item.publisher || ''),
      url: String(item.url || ''),
      project: String(item.project || 'Umum'),
      createdAt: Number(item.createdAt) || Date.now(),
    }));
}
