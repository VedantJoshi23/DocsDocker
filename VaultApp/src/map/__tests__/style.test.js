import { writeFileSync } from 'fs';
import { mapStyle } from '../style';

test('the check on a phone draws this same style', () => {
  const file = `${__dirname}/../../../storage-check/assets/map-style.json`;
  if (process.env.UPDATE_STYLE) {
    writeFileSync(file, `${JSON.stringify(mapStyle)}\n`);
  }
  // To bring it up to date: UPDATE_STYLE=1 npx jest src/map/__tests__/style
  expect(jest.requireActual(file)).toEqual(mapStyle);
});
