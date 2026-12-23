import { tabCommands } from '../../navigation/tabs';
import { numberTargets } from '../core/numbering';
import { readbackText, resolveSpoken, saysCancel } from '../core/spoken';
import type { Target } from '../core/types';

const numbered = (labels: string[]) =>
  numberTargets(
    labels.map(
      (label): Target => ({
        id: label,
        label,
        kicker: 'OPENING',
        run: () => {},
      }),
    ),
  );

const emergency = numbered([
  'Meera Sharma',
  'Suresh Sharma',
  'Dr. Anjali Rao',
  'Ambulance 108',
  'Police 100',
]);
const documents = numbered(['PAN card', 'EPFO passbook (UAN)', 'LIC Anand']);

const said = (text: string, targets = emergency) => {
  const result = resolveSpoken(text, targets, []);
  return result.type === 'target' ? result.target.n : result.type;
};

it.each([
  ['Four', 4],
  ['4', 4],
  ['For', 4],
  ['To.', 2],
  ['number three', 3],
  ['Call Meera', 1],
  ['please call the police', 5],
  ['1 0 8', 4],
  ['Anjali Rao', 3],
  ['Go back.', 'back'],
  ['zero', 'back'],
  ['open emergency', 'emergency'],
])('understands %p', (text, expected) => expect(said(text)).toBe(expected));

it.each([
  ['info', 'Info'],
  ['Go to the Info tab', 'Info'],
  ['switch to nearby', 'Nearby'],
  ['Go home', 'Home'],
  ['Open my vault', 'Vault'],
  ['volt', 'Vault'],
  ['S.O.S.', 'SOS'],
  ['S O S', 'SOS'],
])('goes to a tab on %p', (text, tab) =>
  expect(resolveSpoken(text, emergency, tabCommands)).toMatchObject({
    type: 'command',
    command: { label: tab },
  }),
);

it.each(['a', 'and', 'eera', 'har', 'the', 'do not call Meera', ''])(
  'does not start a call on %p',
  text => expect(said(text)).toBe('none'),
);

it.each([
  ['falis', ['fal', 'police'], 5],
  ['meera', ['police'], 1],
  ['falis', ['Go back', 'police'], 'back'],
  ['falis', ['falish', ''], 'none'],
  // Clearly a number, just not one on this screen.
  ['nine', ['police'], 'none'],
  ['42', ['police'], 'none'],
])('hears %p with other guesses %p', (text, others, expected) => {
  const result = resolveSpoken(text, emergency, [], others);
  expect(result.type === 'target' ? result.target.n : result.type).toBe(
    expected,
  );
});

it('shows the best guess when none of them match', () => {
  expect(resolveSpoken('falis', emergency, [], ['fal'])).toEqual({
    type: 'none',
    heard: 'falis',
  });
});

it('matches words inside brackets', () => {
  expect(said('uan', documents)).toBe(2);
  expect(said('pan', documents)).toBe(1);
});

it.each([
  ['Driving license', 1],
  ['open Aadhar card', 2],
  ['mark sheet', 3],
  ['P U C', 4],
  ['R C', 5],
  ['health center', 6],
])('copes with the spelling and spacing of %p', (text, expected) =>
  expect(
    said(
      text,
      numbered([
        'Driving Licence',
        'Aadhaar card',
        'Class X marksheet',
        'PUC certificate',
        'Vehicle RC — GJ 01 KX 7742',
        'Urban Health Centre (Govt)',
      ]),
    ),
  ).toBe(expected),
);

it.each([
  ['OPENING', 'Aadhaar card', 'Opening Aadhaar card. Cancel if wrong.'],
  ['OPENING', 'View full document', 'Opening full document. Cancel if wrong.'],
  ['CALLING', 'Ambulance 108', 'Call Ambulance 1 0 8? Say yes to call.'],
  ['CALLING', 'Call this place', 'Call this place? Say yes to call.'],
  [
    'SENDING',
    'Send location + details',
    'Send location and details? Say yes to send.',
  ],
  ['CONFIRM SHARE', 'Share a copy', 'Sharing a copy. Cancel if wrong.'],
  ['SAVING', 'Save offline', 'Saving offline. Cancel if wrong.'],
  ['STARTING', 'Start navigation', 'Starting navigation. Cancel if wrong.'],
  ['LINKING', 'Link DigiLocker', 'Linking DigiLocker. Cancel if wrong.'],
  ['UNLINKING', 'Unlink DigiLocker', 'Unlinking DigiLocker. Cancel if wrong.'],
  ['GOING BACK', 'Go back', 'Going back. Cancel if wrong.'],
] as const)('reads back %s %s', (kicker, label, expected) =>
  expect(readbackText({ kicker, label })).toBe(expected),
);

it('asks for the button when it cannot listen', () =>
  expect(
    readbackText({ kicker: 'OPENING', label: 'Aadhaar card' }, false),
  ).toBe('Opening Aadhaar card. Cancel?'));

it.each([
  ['cancel', true],
  ['Cancel it.', true],
  ['no', true],
  ['stop', true],
  ['did you see the news cancel', true],
  ['Cancel if wrong.', false],
  ['if wrong', false],
  ['wrong', false],
  ['yes', false],
  ['Driving Licence', false],
  ['no news today', false],
])('takes %p for a cancel: %p', (text, expected) =>
  expect(saysCancel(text)).toBe(expected),
);
