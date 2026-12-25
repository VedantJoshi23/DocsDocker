import { afterName } from '../../number-access/core/listening';
import { NAME } from '../hearing';

test.each([
  'Oritra',
  'oritra,',
  'Or itra',
  'Aritra',
  'Aura tra',
  'O Ritra',
  'or it ra',
  'Orita',
  'Ori Mitra',
  'Vault',
  'volt',
])('answers to %p', name =>
  expect(afterName(`${name} open info`, NAME)?.[0]).toBe('open info'),
);

test.each([
  'open info',
  'the water is over there',
  'order it for Rita',
  'Arthur and Mitra are other people',
  'our train is late tonight',
  'I read a letter from the operator',
  'yes or no',
  'turn right at the theatre',
  'are you there',
])('takes no notice of %p', talk => expect(afterName(talk, NAME)).toBeNull());
