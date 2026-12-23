import { searchDocuments } from '../search';

const ids = (query: string) => searchDocuments(query).map(d => d.id);

it.each([
  ['PAN', ['pan']],
  ['parivahan', ['dl', 'rc', 'puc']],
  ['tax 2025', ['itr', 'proptax']],
  ['gj01', ['rc']],
  ['education', ['x', 'degree']],
  ['nothing like this', []],
  ['   ', []],
])('finds %p', (query, expected) => expect(ids(query)).toEqual(expected));
