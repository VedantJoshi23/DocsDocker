import { stackFor, type Destination } from '../routes';

const names = (destination: Destination) =>
  stackFor(destination).map(d => d.name);

it('returns a document to its category, or home from Recents', () => {
  expect(
    stackFor({ name: 'Document', params: { docId: 'dl', fromCat: 'vehicle' } }),
  ).toContainEqual({ name: 'Category', params: { catId: 'vehicle' } });
  expect(names({ name: 'Document', params: { docId: 'dl' } })).toEqual([
    'Home',
    'Document',
  ]);
});

it('returns a route to Nearby and everything else home', () => {
  expect(names({ name: 'Route', params: { placeId: 'apollo' } })).toEqual([
    'Home',
    'Nearby',
    'Route',
  ]);
  expect(names({ name: 'Emergency' })).toEqual(['Home', 'Emergency']);
  expect(names({ name: 'Info' })).toEqual(['Home', 'Info']);
  expect(names({ name: 'Home' })).toEqual(['Home']);
});
