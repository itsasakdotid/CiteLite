import test from 'node:test';
import assert from 'node:assert/strict';

import {
  formatAPA,
  formatIEEE,
  formatChicago,
  formatBibTeX,
  formatBibliography,
  parseAuthorsInput,
  toInitials,
} from '../src/utils/formatters.js';
import { normalizeDOI, isDOI, parseCrossRefWork } from '../src/api/crossref.js';

const samplePaper = {
  id: '1',
  type: 'journal',
  title: 'Deep learning',
  authors: [
    { given: 'Yann', family: 'LeCun' },
    { given: 'Yoshua', family: 'Bengio' },
    { given: 'Geoffrey', family: 'Hinton' },
  ],
  year: '2015',
  journal: 'Nature',
  volume: '521',
  issue: '7553',
  pages: '436-444',
  publisher: 'Springer Nature',
  doi: '10.1038/nature14539',
  url: 'https://doi.org/10.1038/nature14539',
};

test('toInitials converts multi-word given names', () => {
  assert.equal(toInitials('John Paul'), 'J. P.');
  assert.equal(toInitials('Jean-Luc'), 'J. L.');
  assert.equal(toInitials(''), '');
});

test('parseAuthorsInput parses both "First Last" and "Last, First"', () => {
  const parsed = parseAuthorsInput('Budi Santoso; Rahma, Siti');
  assert.deepEqual(parsed, [
    { given: 'Budi', family: 'Santoso' },
    { given: 'Siti', family: 'Rahma' },
  ]);
});

test('formatAPA produces valid APA 7th citation', () => {
  const apa = formatAPA(samplePaper);
  assert.equal(
    apa,
    'LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521(7553), 436-444. https://doi.org/10.1038/nature14539'
  );
});

test('formatIEEE produces numbered IEEE citation', () => {
  const ieee = formatIEEE(samplePaper, 2);
  assert.equal(
    ieee,
    '[2] Y. LeCun, Y. Bengio, and G. Hinton, "Deep learning," Nature, vol. 521, no. 7553, pp. 436-444, 2015. doi: 10.1038/nature14539.'
  );
});

test('formatChicago produces Chicago Author-Date citation', () => {
  const chicago = formatChicago(samplePaper);
  assert.equal(
    chicago,
    'LeCun, Yann, Yoshua Bengio, and Geoffrey Hinton. 2015. "Deep learning." Nature 521 (7553): 436-444. https://doi.org/10.1038/nature14539.'
  );
});

test('formatBibTeX produces valid @article entry', () => {
  const bib = formatBibTeX(samplePaper);
  assert.match(bib, /^@article\{lecun2015deep,/);
  assert.match(bib, /author\s+=\s+\{LeCun, Yann and Bengio, Yoshua and Hinton, Geoffrey\}/);
  assert.match(bib, /doi\s+=\s+\{10\.1038\/nature14539\}/);
});

test('formatBibliography sorts alphabetically for APA and numbers IEEE', () => {
  const refA = { ...samplePaper, authors: [{ given: 'Alice', family: 'Adams' }] };
  const refZ = { ...samplePaper, authors: [{ given: 'Zack', family: 'Zeta' }] };

  const apaList = formatBibliography([refZ, refA], 'apa');
  assert.ok(apaList.indexOf('Adams') < apaList.indexOf('Zeta'));

  const ieeeList = formatBibliography([refZ, refA], 'ieee');
  assert.ok(ieeeList.startsWith('[1] Z. Zeta'));
  assert.ok(ieeeList.includes('\n[2] A. Adams'));
});

test('normalizeDOI and isDOI handle common DOI formats', () => {
  assert.equal(normalizeDOI('https://doi.org/10.1038/nature14539'), '10.1038/nature14539');
  assert.equal(normalizeDOI('doi:10.1038/nature14539'), '10.1038/nature14539');
  assert.equal(isDOI('https://doi.org/10.1038/nature14539'), true);
  assert.equal(isDOI('Attention Is All You Need'), false);
});

test('parseCrossRefWork normalizes raw CrossRef message', () => {
  const normalized = parseCrossRefWork({
    DOI: '10.1000/xyz123',
    type: 'journal-article',
    title: ['Sample <i>Title</i>'],
    author: [{ given: 'Ada', family: 'Lovelace' }],
    issued: { 'date-parts': [[1843]] },
    'container-title': ['Scientific Memoirs'],
    volume: '3',
    page: '666-731',
  });

  assert.equal(normalized.title, 'Sample Title');
  assert.equal(normalized.year, '1843');
  assert.equal(normalized.journal, 'Scientific Memoirs');
  assert.equal(normalized.type, 'journal');
  assert.deepEqual(normalized.authors, [{ given: 'Ada', family: 'Lovelace' }]);
});
