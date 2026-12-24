/**
 * Emergency details, contacts and the call for help. All data is made up, and
 * the phone side only notes what it was asked to do.
 */
import * as sqlite from '@op-engineering/op-sqlite';
import React from 'react';
import { AppState, BackHandler, Image } from 'react-native';
import * as keychain from 'react-native-keychain';
import ReactTestRenderer, {
  type ReactTestInstance,
  type ReactTestRenderer as Renderer,
} from 'react-test-renderer';
import App from '../App';
import { Splash } from '../src/components/Splash';
import { useCards } from '../src/emergency/card';
import { usePosition } from '../src/emergency/position';
import { closeVault, openedStorage, useLock } from '../src/lock/lockStore';
import help, * as native from '../src/native/NativeVaultHelp';
import { speechEngine } from '../src/native/speechEngine';
import { loadDocuments } from '../src/vault/documents';
import { usePeople } from '../src/vault/people';
import { numberAccess } from '../src/vault/voice';

const { act } = ReactTestRenderer;
const place = (
  native as unknown as {
    phone: {
      state: string;
      listeners: Set<(fix: native.Fix) => void>;
      contact: native.PickedContact | null;
    };
  }
).phone;
const lock = (
  keychain as unknown as {
    phone: {
      saved: unknown;
      error: string | null;
      others: Record<string, { password: string }>;
    };
  }
).phone;
const disk = (sqlite as unknown as { phone: { files: Map<string, unknown> } })
  .phone;
const START = new Date(2026, 11, 24, 10).getTime();

let app: Renderer;
let appState: (state: string) => void;

const settle = () => act(async () => jest.advanceTimersByTime(100));
const shows = (text: string) => JSON.stringify(app.toJSON()).includes(text);
const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));

function find(label: string): ReactTestInstance {
  const found = app.root.findAll(
    node =>
      typeof node.props.onPress === 'function' &&
      [
        node.props.label,
        node.props.accessibilityLabel,
        node.props.title,
      ].includes(label),
  );
  if (found.length === 0) {
    throw new Error(`Not on the screen: ${label}`);
  }
  return found[found.length - 1];
}
const press = async (label: string) => {
  // Not waited for: some work goes on until the clock moves.
  await act(async () => {
    find(label).props.onPress();
  });
  await settle();
};
const type = (label: string, text: string) =>
  act(async () => {
    const boxes = app.root.findAll(
      node => node.props.label === label && node.props.onChangeText,
    );
    boxes[boxes.length - 1].props.onChangeText(text);
  });
const say = async (words: string) => {
  await act(async () => numberAccess.submitSpoken(words));
  await wait(3000);
};
const measure = (fix: Partial<native.Fix> = {}) =>
  act(async () =>
    place.listeners.forEach(tell =>
      tell({
        latitude: 23.048,
        longitude: 72.545,
        accuracy: 8,
        time: Date.now(),
        ...fix,
      }),
    ),
  );

async function launch() {
  await act(async () => {
    app = ReactTestRenderer.create(<App />);
  });
  await act(async () =>
    app.root.findAllByType(Image).forEach(i => i.props.onLoadEnd?.()),
  );
  await act(async () => app.root.findByType(Splash).props.onDone());
  await settle();
}

async function fillIn() {
  await press('Info');
  await press('FILL IN MY DETAILS');
  await type('Name', 'Asha Patel');
  await type('Date of birth', '25121965');
  await press('B+  B positive');
  await type('Allergies', 'Penicillin');
  await type('ABHA number, if there is one', '00000000001234');
  await press('SAVE');
}
async function addContact(name: string, phone: string) {
  await press('Info');
  await press('ADD A TRUSTED CONTACT');
  await type('Name', name);
  await type('Phone number', phone);
  await press('SAVE');
}

beforeEach(async () => {
  jest.useFakeTimers({ now: START });
  jest.spyOn(speechEngine, 'start').mockResolvedValue();
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((
    _: string,
    listener: (state: string) => void,
  ) => {
    const before = appState;
    appState = state => {
      before(state);
      listener(state);
    };
    return { remove: () => {} };
  }) as never);
  appState = () => {};
  Object.defineProperty(globalThis, 'crypto', {
    value: {
      getRandomValues: (into: Uint8Array) =>
        into.map(() => Math.floor(Math.random() * 256)),
    },
    configurable: true,
  });
  jest.clearAllMocks();
  Object.assign(place, { state: 'allowed', contact: null });
  place.listeners.clear();
  Object.assign(lock, {
    saved: { username: 'vault', password: 'ab'.repeat(32) },
    error: null,
    others: {},
  });
  disk.files.clear();
});

afterEach(async () => {
  await act(async () => app.unmount());
  closeVault();
  useLock.setState(useLock.getInitialState(), true);
  useCards.setState(useCards.getInitialState(), true);
  usePosition.setState(usePosition.getInitialState(), true);
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('details and contacts are kept, and the emergency page shows them', async () => {
  await launch();
  await fillIn();
  await addContact('Ravi', '+91 00000 00001');
  expect(usePeople.getState().people).toEqual([
    expect.objectContaining({
      owner: true,
      name: 'Asha Patel',
      born: '1965-12-25',
      blood: 'B+',
      abha: '00-0000-0000-1234',
      home: null,
    }),
  ]);
  await press('SOS');
  expect(shows('Asha Patel, 60')).toBe(true);
  expect(shows('Allergies: Penicillin.')).toBe(true);
  expect(shows('•• 1234')).toBe(true);
  expect(shows('Finding where you are…')).toBe(true);
  await measure();
  expect(shows('23.04800, 72.54500')).toBe(true);
  await wait(125_000);
  expect(shows('2 minutes ago')).toBe(true);
  await wait(10 * 60_000);
  expect(shows('Where this phone was')).toBe(true);
});

test('wrong details are refused in plain words', async () => {
  await launch();
  await press('Info');
  await press('FILL IN MY DETAILS');
  await press('SAVE');
  expect(shows('Please fill in the name.')).toBe(true);
  await type('Name', 'Asha');
  await type('Date of birth', '25122065');
  await press('SAVE');
  expect(shows('Please type the full date')).toBe(true);
  await type('Date of birth', '');
  await type('ABHA number, if there is one', '123');
  await press('SAVE');
  expect(shows('An ABHA number has 14 digits.')).toBe(true);
  expect(usePeople.getState().people).toEqual([]);
});

test('the message is written, and never called sent', async () => {
  await launch();
  await fillIn();
  await addContact('Ravi', '+91 00000 00001');
  await addContact('Meena', '00000 00002');
  await press('SOS');
  await measure();
  await press('SEND LOCATION + DETAILS');
  expect(help!.message).toHaveBeenCalledWith(
    ['+910000000001', '0000000002'],
    expect.stringMatching(/^SOS\. Asha Patel needs help\.\n.*q=23\.04800,/),
  );
  expect(shows('Not sent yet: press send in your messaging app')).toBe(true);
});

test('without a position the message waits a moment, then goes ahead', async () => {
  await launch();
  await press('SOS');
  await press('SEND LOCATION + DETAILS');
  expect(help!.message).not.toHaveBeenCalled();
  await wait(5000);
  expect(help!.message).toHaveBeenCalledWith(
    [],
    'SOS. I need help.\nThe position is not known.',
  );
  expect(shows('Not sent yet: choose who gets it')).toBe(true);
});

test('by voice, a call and the message need a yes', async () => {
  await launch();
  await fillIn();
  await addContact('Ravi', '+91 00000 00001');
  await act(async () => numberAccess.toggleListening());
  await say('emergency');
  await wait(6000);
  expect(shows('EMERGENCY PROFILE')).toBe(true);
  await say('Ravi');
  await wait(20_000);
  expect(help!.dial).not.toHaveBeenCalled();
  await say('Ravi');
  await say('yes');
  expect(help!.dial).toHaveBeenCalledWith('+910000000001');
  await say('send');
  await say('no');
  await wait(20_000);
  expect(help!.message).not.toHaveBeenCalled();
});

test('the emergency page works while the vault is closed', async () => {
  await launch();
  await fillIn();
  await addContact('Ravi', '+91 00000 00001');
  const { password: card } = lock.others['emergency-card'];
  expect(card).not.toContain('0000-1234');
  await act(async () => app.unmount());
  closeVault();
  useLock.setState(useLock.getInitialState(), true);
  useCards.setState(useCards.getInitialState(), true);

  lock.error = keychain.ERROR_CODE.AUTH_CANCELED;
  await launch();
  expect(shows('Your vault is closed')).toBe(true);
  await press('EMERGENCY');
  expect(shows('Asha Patel, 60')).toBe(true);
  expect(shows('CHANGE THESE DETAILS')).toBe(false);
  await press('Call Ravi');
  expect(help!.dial).toHaveBeenCalledWith('+910000000001');
  expect(shows('Press the call button to call Ravi')).toBe(true);
  // The other tabs ask for the phone's lock first.
  await press('Vault');
  expect(useLock.getState().status).toBe('closed');
  expect(shows('EMERGENCY PROFILE')).toBe(true);
  await press('Back');
  expect(shows('Your vault is closed')).toBe(true);
});

test('coming back from a long call shows the emergency page, without a prompt', async () => {
  await launch();
  await fillIn();
  await press('SOS');
  const asked = (keychain.getGenericPassword as jest.Mock).mock.calls.length;
  await act(async () => appState('background'));
  await wait(5 * 60_000);
  await act(async () => appState('active'));
  await settle();
  expect(useLock.getState().status).toBe('closed');
  expect(shows('Asha Patel, 60')).toBe(true);
  expect((keychain.getGenericPassword as jest.Mock).mock.calls).toHaveLength(
    asked,
  );
});

test('a switched-off location is explained', async () => {
  place.state = 'off';
  await launch();
  await press('SOS');
  expect(shows("this phone's location is switched off")).toBe(true);
  expect(shows('SWITCH LOCATION ON')).toBe(true);
});

test('a contact can be picked from the phone, changed and removed', async () => {
  place.contact = { name: 'Meena', phone: '00000 00002' };
  await launch();
  await fillIn();
  await press('ADD A TRUSTED CONTACT');
  await press('SAVE');
  expect(shows('Please fill in the name.')).toBe(true);
  await press('CHOOSE FROM MY PHONE');
  await press('SAVE');
  expect(usePeople.getState().contacts[0]).toMatchObject(place.contact);
  await press('Change Meena');
  await type('Phone number', '123');
  await press('SAVE');
  expect(shows('Please type the full phone number')).toBe(true);
  await press('REMOVE');
  expect(usePeople.getState().contacts).toHaveLength(1);
  await press('YES, REMOVE IT');
  expect(usePeople.getState().contacts).toHaveLength(0);
  expect(useCards.getState().cards![0].contacts).toEqual([]);
});

test('my information stays hidden until shown, and hides again on leaving', async () => {
  await launch();
  await fillIn();
  expect(shows('00-0000-0000-1234')).toBe(false);
  await press('Identification');
  expect(shows('00-0000-0000-1234')).toBe(true);
  await press('Add to Identification');
  await type('What it is', 'Ration card');
  await type('Number, date or note', 'TEST 42');
  await press('SAVE');
  expect(shows('TEST 42')).toBe(true);
  await press('Home');
  await press('Info');
  expect(shows('Ration card')).toBe(true);
  expect(shows('TEST 42')).toBe(false);
});

test('someone without a phone has details, contacts and documents of their own', async () => {
  await launch();
  await fillIn();
  await addContact('Ravi', '+91 00000 00001');
  await press('Add someone without a phone');
  await type('Name', 'Kamla Devi');
  await press('O+  O positive');
  await press('SAVE');
  const [, kamla] = usePeople.getState().people!;
  expect(kamla).toMatchObject({ owner: false, name: 'Kamla Devi' });
  await openedStorage().execute(
    `INSERT INTO document
       (id, title, category, number, person_id, added_at, changed_at)
     VALUES ('d', 'Voter card', 'identity', 'TEST 7', ?, 'x', 'x')`,
    [kamla.id],
  );
  await openedStorage().execute(
    "INSERT INTO file VALUES ('f', 'd', 'x', NULL, NULL, 'pdf', '', 1, x'00')",
  );
  await act(async () => loadDocuments());
  await press('Identification');
  // Home, underneath, lists it too: so look for the row of this page.
  const rows = () => app.root.findAllByProps({ value: 'TEST 7' }).length;
  expect(rows()).toBe(0);
  await press('Kamla Devi');
  await press('Identification');
  expect(rows()).toBeGreaterThan(0);

  // SOS is for the owner, unless the other person is chosen first.
  await press('SOS');
  expect(shows('Asha Patel, 60')).toBe(true);
  await press('Show Kamla Devi');
  await measure();
  await press('SEND LOCATION + DETAILS');
  expect(help!.message).toHaveBeenLastCalledWith(
    ['+910000000001'],
    expect.stringContaining('SOS. Kamla Devi needs help.'),
  );
  await press('Vault');
  expect(shows('Kamla Devi · Identity · TEST 7')).toBe(true);
});

test('without own details, nobody else is taken for the owner', async () => {
  await launch();
  await press('Info');
  await press('Add someone without a phone');
  await type('Name', 'Kamla Devi');
  await press('SAVE');
  await press('SOS');
  await measure();
  await press('SEND LOCATION + DETAILS');
  expect(help!.message).toHaveBeenLastCalledWith(
    [],
    expect.stringContaining('SOS. I need help.'),
  );
});

test('back leaves the closed emergency page', async () => {
  let pressBack: Function = () => false;
  jest
    .spyOn(BackHandler, 'addEventListener')
    .mockImplementation((_, handler) => {
      pressBack = handler;
      return { remove: () => {} };
    });
  lock.error = keychain.ERROR_CODE.AUTH_CANCELED;
  await launch();
  await press('EMERGENCY');
  expect(shows('No details have been filled in yet.')).toBe(true);
  await act(async () => {
    expect(pressBack()).toBe(true);
  });
  expect(shows('Your vault is closed')).toBe(true);
});
