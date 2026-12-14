import { fetchByDOI, isDOI, searchByTitle, generateId } from './api/crossref.js';
import {
  formatCitation,
  formatBibliography,
  parseAuthorsInput,
} from './utils/formatters.js';
import {
  loadReferences,
  saveReferences,
  loadTheme,
  saveTheme,
  parseImportedJSON,
} from './utils/storage.js';

// Application state
const state = {
  references: loadReferences(),
  style: 'apa',
  filterProject: '__ALL__',
  filterQuery: '',
  searchResults: [],
  theme: loadTheme(),
};

// DOM elements
const els = {
  themeToggle: document.getElementById('theme-toggle'),
  tabs: document.querySelectorAll('.tab'),
  panelSearch: document.getElementById('panel-search'),
  panelManual: document.getElementById('panel-manual'),
  searchForm: document.getElementById('search-form'),
  searchInput: document.getElementById('search-input'),
  searchProject: document.getElementById('search-project'),
  searchBtn: document.getElementById('search-btn'),
  searchStatus: document.getElementById('search-status'),
  searchResults: document.getElementById('search-results'),
  exampleChips: document.querySelectorAll('.chip[data-example]'),
  manualForm: document.getElementById('manual-form'),
  projectSuggestions: document.getElementById('project-suggestions'),
  refCount: document.getElementById('ref-count'),
  styleButtons: document.querySelectorAll('.pill[data-style]'),
  filterProject: document.getElementById('filter-project'),
  filterQuery: document.getElementById('filter-query'),
  copyAllBtn: document.getElementById('copy-all-btn'),
  exportTxtBtn: document.getElementById('export-txt-btn'),
  exportBibBtn: document.getElementById('export-bib-btn'),
  exportJsonBtn: document.getElementById('export-json-btn'),
  importJsonInput: document.getElementById('import-json-input'),
  refList: document.getElementById('ref-list'),
  toast: document.getElementById('toast'),
};

let toastTimer = null;

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add('hidden'), 2400);
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  els.themeToggle.textContent = theme === 'dark' ? '☀️ Mode Terang' : '🌙 Mode Gelap';
  saveTheme(theme);
}

function setSearchStatus(message, isError = false) {
  if (!message) {
    els.searchStatus.classList.add('hidden');
    els.searchStatus.textContent = '';
    els.searchStatus.classList.remove('error');
    return;
  }
  els.searchStatus.textContent = message;
  els.searchStatus.classList.toggle('error', isError);
  els.searchStatus.classList.remove('hidden');
}

function getFilteredReferences() {
  const q = state.filterQuery.trim().toLowerCase();
  const filtered = state.references.filter((ref) => {
    const matchProject =
      state.filterProject === '__ALL__' || (ref.project || 'Umum') === state.filterProject;
    if (!matchProject) return false;
    if (!q) return true;
    const authorText = (ref.authors || []).map((a) => `${a.given} ${a.family}`).join(' ');
    const haystack = `${ref.title} ${authorText} ${ref.journal} ${ref.year} ${ref.doi}`.toLowerCase();
    return haystack.includes(q);
  });

  if (state.style === 'apa' || state.style === 'chicago') {
    return [...filtered].sort((a, b) =>
      formatCitation(a, state.style).localeCompare(formatCitation(b, state.style))
    );
  }
  return filtered;
}

function renderProjectsDropdown() {
  const projects = Array.from(
    new Set(['Umum', ...state.references.map((r) => r.project || 'Umum')])
  ).sort();

  const prev = state.filterProject;
  els.filterProject.innerHTML =
    '<option value="__ALL__">Semua Proyek</option>' +
    projects
      .map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`)
      .join('');

  if (prev === '__ALL__' || projects.includes(prev)) {
    els.filterProject.value = prev;
  } else {
    state.filterProject = '__ALL__';
    els.filterProject.value = '__ALL__';
  }

  els.projectSuggestions.innerHTML = projects
    .map((p) => `<option value="${escapeHtml(p)}"></option>`)
    .join('');
}

function renderReferences() {
  renderProjectsDropdown();
  const list = getFilteredReferences();
  els.refCount.textContent = String(list.length);

  if (!list.length) {
    els.refList.innerHTML = `
      <div class="empty-state">
        <p><strong>Belum ada referensi yang ditampilkan.</strong></p>
        <p>Cari jurnal lewat DOI/judul di atas atau tambahkan secara manual.</p>
      </div>
    `;
    return;
  }

  els.refList.innerHTML = list
    .map((ref, idx) => {
      const citation = formatCitation(ref, state.style, idx + 1);
      const citationBlock =
        state.style === 'bibtex'
          ? `<pre class="citation-pre">${escapeHtml(citation)}</pre>`
          : `<p class="citation-text">${escapeHtml(citation)}</p>`;

      const linkBtn = ref.url
        ? `<a class="btn btn-ghost btn-sm" href="${escapeHtml(ref.url)}" target="_blank" rel="noopener noreferrer">🔗 Sumber</a>`
        : '';

      return `
        <article class="ref-card" data-id="${escapeHtml(ref.id)}">
          <div class="ref-card-top">
            <div class="ref-tags">
              <span class="tag tag-project">${escapeHtml(ref.project || 'Umum')}</span>
              ${ref.year ? `<span class="tag">${escapeHtml(ref.year)}</span>` : ''}
              <span class="tag">${escapeHtml(ref.type || 'journal')}</span>
            </div>
            <div class="ref-actions">
              ${linkBtn}
              <button type="button" class="btn btn-secondary btn-sm" data-action="copy" data-id="${escapeHtml(ref.id)}" data-index="${idx + 1}">📋 Salin</button>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${escapeHtml(ref.id)}">🗑 Hapus</button>
            </div>
          </div>
          ${citationBlock}
        </article>
      `;
    })
    .join('');
}

function renderSearchResults() {
  if (!state.searchResults.length) {
    els.searchResults.innerHTML = '';
    return;
  }

  els.searchResults.innerHTML = state.searchResults
    .map((item, idx) => {
      const authors = (item.authors || [])
        .slice(0, 3)
        .map((a) => `${a.given} ${a.family}`.trim())
        .join(', ');
      const more = (item.authors || []).length > 3 ? ' et al.' : '';
      const meta = [authors + more, item.year, item.journal || item.publisher]
        .filter(Boolean)
        .join(' • ');

      return `
        <div class="result-item">
          <div>
            <div class="result-title">${escapeHtml(item.title)}</div>
            <div class="result-meta">${escapeHtml(meta)}${item.doi ? ` • DOI: ${escapeHtml(item.doi)}` : ''}</div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-save-result="${idx}">+ Simpan</button>
        </div>
      `;
    })
    .join('');
}

function addReferenceToStore(ref) {
  const duplicate =
    ref.doi && state.references.some((r) => r.doi && r.doi.toLowerCase() === ref.doi.toLowerCase());
  if (duplicate) {
    showToast('Referensi dengan DOI ini sudah tersimpan.');
    return;
  }
  state.references.unshift(ref);
  saveReferences(state.references);
  renderReferences();
  showToast('Referensi berhasil disimpan!');
}

async function copyText(text, successMsg = 'Tersalin ke clipboard!') {
  if (!text) {
    showToast('Tidak ada sitasi untuk disalin.');
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg);
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
    showToast(successMsg);
  }
}

function downloadFile(filename, content, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Event Listeners
els.themeToggle.addEventListener('click', () => {
  applyTheme(state.theme === 'dark' ? 'light' : 'dark');
});

els.tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;
    els.tabs.forEach((t) => {
      const active = t.dataset.tab === target;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', String(active));
    });
    els.panelSearch.classList.toggle('active', target === 'search');
    els.panelManual.classList.toggle('active', target === 'manual');
  });
});

els.exampleChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    els.searchInput.value = chip.dataset.example;
    els.searchForm.requestSubmit();
  });
});

els.searchForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const query = els.searchInput.value.trim();
  if (!query) return;

  els.searchBtn.disabled = true;
  state.searchResults = [];
  renderSearchResults();
  setSearchStatus('Mencari metadata di CrossRef...');

  try {
    if (isDOI(query)) {
      const work = await fetchByDOI(query);
      state.searchResults = [work];
      setSearchStatus('1 referensi ditemukan dari DOI.');
    } else {
      const works = await searchByTitle(query, 6);
      state.searchResults = works;
      setSearchStatus(
        works.length
          ? `${works.length} hasil ditemukan. Klik "+ Simpan" untuk menambahkan ke daftar pustaka.`
          : 'Tidak ada hasil yang cocok. Coba kata kunci lain atau gunakan Input Manual.'
      );
    }
    renderSearchResults();
  } catch (err) {
    setSearchStatus(err.message || 'Terjadi kesalahan saat mencari.', true);
  } finally {
    els.searchBtn.disabled = false;
  }
});

els.searchResults.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-save-result]');
  if (!btn) return;
  const idx = Number(btn.dataset.saveResult);
  const item = state.searchResults[idx];
  if (!item) return;

  const project = els.searchProject.value.trim() || 'Umum';
  addReferenceToStore({ ...item, id: generateId(), project, createdAt: Date.now() });
  btn.textContent = '✓ Tersimpan';
  btn.disabled = true;
});

els.manualForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const title = document.getElementById('m-title').value.trim();
  if (!title) return;

  const doi = document.getElementById('m-doi').value.trim();
  const url = document.getElementById('m-url').value.trim();

  const ref = {
    id: generateId(),
    title,
    authors: parseAuthorsInput(document.getElementById('m-authors').value),
    type: document.getElementById('m-type').value,
    year: document.getElementById('m-year').value.trim(),
    journal: document.getElementById('m-journal').value.trim(),
    publisher: document.getElementById('m-publisher').value.trim(),
    volume: document.getElementById('m-volume').value.trim(),
    issue: document.getElementById('m-issue').value.trim(),
    pages: document.getElementById('m-pages').value.trim(),
    doi,
    url: url || (doi ? `https://doi.org/${doi}` : ''),
    project: document.getElementById('m-project').value.trim() || 'Umum',
    createdAt: Date.now(),
  };

  addReferenceToStore(ref);
  els.manualForm.reset();
  document.getElementById('m-project').value = ref.project;
});

els.styleButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.style = btn.dataset.style;
    els.styleButtons.forEach((b) => b.classList.toggle('active', b === btn));
    renderReferences();
  });
});

els.filterProject.addEventListener('change', () => {
  state.filterProject = els.filterProject.value;
  renderReferences();
});

els.filterQuery.addEventListener('input', () => {
  state.filterQuery = els.filterQuery.value;
  renderReferences();
});

els.refList.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const { action, id, index } = btn.dataset;
  const ref = state.references.find((r) => r.id === id);
  if (!ref) return;

  if (action === 'copy') {
    copyText(formatCitation(ref, state.style, Number(index) || 1), 'Sitasi tersalin!');
  } else if (action === 'delete') {
    state.references = state.references.filter((r) => r.id !== id);
    saveReferences(state.references);
    renderReferences();
    showToast('Referensi dihapus.');
  }
});

els.copyAllBtn.addEventListener('click', () => {
  const list = getFilteredReferences();
  copyText(formatBibliography(list, state.style), `${list.length} sitasi tersalin!`);
});

els.exportTxtBtn.addEventListener('click', () => {
  const list = getFilteredReferences();
  if (!list.length) return showToast('Belum ada referensi untuk di-export.');
  downloadFile(
    `daftar-pustaka-${state.style}.txt`,
    formatBibliography(list, state.style)
  );
  showToast('File .txt diunduh!');
});

els.exportBibBtn.addEventListener('click', () => {
  const list = getFilteredReferences();
  if (!list.length) return showToast('Belum ada referensi untuk di-export.');
  downloadFile('references.bib', formatBibliography(list, 'bibtex'));
  showToast('File .bib diunduh!');
});

els.exportJsonBtn.addEventListener('click', () => {
  if (!state.references.length) return showToast('Belum ada data untuk di-backup.');
  downloadFile(
    'citelite-backup.json',
    JSON.stringify(state.references, null, 2),
    'application/json'
  );
  showToast('Backup JSON diunduh!');
});

els.importJsonInput.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const imported = parseImportedJSON(text);
    const existingIds = new Set(state.references.map((r) => r.id));
    const merged = [...imported.filter((r) => !existingIds.has(r.id)), ...state.references];
    state.references = merged;
    saveReferences(state.references);
    renderReferences();
    showToast(`${imported.length} referensi berhasil di-import!`);
  } catch (err) {
    showToast(err.message || 'Gagal membaca file JSON.');
  } finally {
    e.target.value = '';
  }
});

// Initialize
applyTheme(state.theme);
renderReferences();
