/** Family sharing on the screen: two people, one phone after the other. */
import * as sqlite from '@op-engineering/op-sqlite';
import React from 'react';
import { Image } from 'react-native';
import * as keychain from 'react-native-keychain';
import ReactTestRenderer, {
  type ReactTestInstance,
  type ReactTestRenderer as Renderer,
} from 'react-test-renderer';
import App from '../App';
import { Splash } from '../src/components/Splash';
import { useCards } from '../src/emergency/card';
import { useFamily } from '../src/family/family';
import { useShown } from '../src/family/shown';
import { closeVault, useLock } from '../src/lock/lockStore';
import files, * as nativeFiles from '../src/native/NativeVaultFiles';
import help from '../src/native/NativeVaultHelp';
import reminders from '../src/native/NativeVaultReminders';
import sync from '../src/native/NativeVaultSync';
import { speechEngine } from '../src/native/speechEngine';
import { myCode } from '../src/family/family';
import { useSync } from '../src/sync/sync';
import { useArrival } from '../src/vault/arrival';
import { makeWords, wordsAreWritten } from '../src/vault/backup';
import { addDocument, useDocuments } from '../src/vault/documents';
import { goBack, navigation, open } from '../src/vault/navigate';
import {
  saveContact,
  saveNote,
  savePerson,
  usePeople,
} from '../src/vault/people';
import { numberAccess } from '../src/vault/voice';

jest.mock('../src/native/NativeVaultSync', () => {
  const server = require('../server/forTests').startServer();
  return { __esModule: true, default: server.native, server };
});
const { server } = jest.requireMock('../src/native/NativeVaultSync');
const lock = (keychain as unknown as { phone: { others: object } }).phone;
const disk = (sqlite as unknown as { phone: { files: Map<string, unknown> } })
  .phone;
const arriving = (
  nativeFiles as unknown as {
    phone: { waiting: unknown; details: object; listeners: Set<() => void> };
  }
).phone;

const { act } = ReactTestRenderer;
let app: Renderer;
/** The server is a real one, so this waits in real time. */
const settle = async () => {
  const quiet = () => !useSync.getState().busy;
  for (let i = 0; i < 200; i++) {
    await act(async () => new Promise(done => setTimeout(() => done(), 10)));
    if (i > 4 && quiet()) {
      return;
    }
  }
  throw new Error('It never came to rest');
};
const shows = (text: string) => JSON.stringify(app.toJSON()).includes(text);
const things = (label: string): ReactTestInstance[] =>
  app.root.findAll(
    n =>
      typeof n.props.onPress === 'function' &&
      [n.props.label, n.props.accessibilityLabel, n.props.title].includes(
        label,
      ),
  );
const press = async (label: string) => {
  const found = things(label);
  if (found.length === 0) {
    throw new Error(`Not on the screen: ${label}`);
  }
  await act(async () => {
    found[found.length - 1].props.onPress();
  });
  await settle();
};
const go = async (step: Parameters<typeof open>[0]) => {
  await act(async () => open(step));
  await settle();
};
const type = (label: string, text: string) =>
  act(async () =>
    app.root
      .find(n => n.props.label === label && n.props.onChangeText)
      .props.onChangeText(text),
  );

async function start(phone: string) {
  Object.assign(lock, {
    saved: { username: phone, password: 'ab'.repeat(32) },
    error: null,
    others: {},
  });
  await act(async () => {
    app = ReactTestRenderer.create(<App />);
  });
  await act(async () =>
    app.root.findAllByType(Image).forEach(i => i.props.onLoadEnd?.()),
  );
  await act(async () => app.root.findByType(Splash).props.onDone());
  await settle();
}
async function stop() {
  await settle();
  await act(async () => numberAccess.close());
  await act(async () => app.unmount());
  closeVault();
  useLock.setState(useLock.getInitialState(), true);
}
/** Compares with the account now, not in three minutes. */
const compare = async () => {
  await go({ name: 'Sync' });
  await press('COMPARE NOW');
  expect(useSync.getState().problem).toBeNull();
  await act(async () => goBack());
  await settle();
};

const details = {
  born: null,
  blood: 'O+',
  allergies: 'Penicillin',
  illnesses: null,
  medicines: null,
  abha: '12-3456-7890-1234',
  home: null,
  wayThere: null,
};
async function setUp(phone: string, name: string) {
  await start(phone);
  await act(async () => {
    await savePerson({ owner: true }, { ...details, name });
    await makeWords();
    await wordsAreWritten();
  });
  await go({ name: 'Sync' });
  await type('Email', `${phone}@example.test`);
  await type('Password', 'right');
  await press('SIGN IN');
  await act(async () => goBack());
  expect(useSync.getState()).toMatchObject({ stage: 'on', family: true });
}
const document = (title: string, expiry: string | null = null) =>
  act(async () => {
    await addDocument(
      {
        title,
        category: 'vehicle',
        kind: null,
        number: 'GJ01 1',
        expiry,
        personId: null,
      },
      {
        name: null,
        from: null,
        type: 'pdf',
        password: '',
        data: new Uint8Array([1, 2]).buffer,
      },
    );
  });
const titles = () => useDocuments.getState().documents!.map(d => d.title);

beforeAll(async () => {
  Object.defineProperty(globalThis, 'crypto', {
    value: {
      getRandomValues: (into: Uint8Array) => {
        into.forEach((_, i) => (into[i] = Math.floor(Math.random() * 256)));
        return into;
      },
    },
    configurable: true,
  });
  jest.spyOn(speechEngine, 'start').mockResolvedValue();
  await server.runScript('2-family.sql');
  globalThis.fetch = server.fetch;
  server.people.asha = '11111111-1111-4111-8111-111111111111';
  server.people.ravi = '22222222-2222-4222-8222-222222222222';
}, 30_000);
afterAll(() => server.stop());
beforeEach(async () => {
  disk.files.clear();
  await server.startAgain();
});
afterEach(stop);

/** Ravi shows his code, and Asha lets him in. */
async function letRaviIn() {
  await setUp('ravi', 'Ravi Patel');
  await document('Passport of Ravi', '2027-02-04');
  const code = (await myCode())!;
  await go({ name: 'Code' });
  expect(shows('Ravi Patel')).toBe(true);
  await press('SEND MY CODE');
  const [rows, words, file] = jest.mocked(files!.shareCode).mock.lastCall!;
  expect(rows.every(row => row.length === rows.length)).toBe(true);
  expect(rows[0]).toMatch(/^1{7}0[01]+01{7}$/);
  expect(words).toMatch(/^Ravi Patel\n/);
  expect(file).toBe('Oritra code of Ravi Patel.png');
  await stop();

  await setUp('asha', 'Asha Patel');
  await document('Licence', '2027-03-04');
  const [{ id }] = usePeople.getState().people!;
  await act(async () => {
    await saveContact(
      { personId: id },
      { name: 'Meera', relation: 'Sister', phone: '0000000009' },
    );
    await saveNote(
      { personId: id, section: 'identity' },
      { label: 'PAN', value: 'ABCDE1234F' },
    );
  });
  await go({ name: 'Family' });
  expect(shows('Nobody yet, only you.')).toBe(true);
  const scan = jest.spyOn(sync!, 'scan');
  scan.mockResolvedValueOnce('https://example.test');
  await press('LET SOMEONE SEE MY VAULT');
  expect(shows('That is not a code from Oritra.')).toBe(true);
  scan.mockResolvedValueOnce(await myCode());
  await press('LET SOMEONE SEE MY VAULT');
  expect(shows('That is your own code.')).toBe(true);
  // He is far away and sent a picture of it.
  const choose = jest.mocked(files!.pickCode);
  const fromPhotos = 'CHOOSE THEIR CODE FROM MY PHOTOS';
  await press(fromPhotos);
  expect(things('YES, LET RAVI SEE IT')).toHaveLength(0);
  choose.mockResolvedValueOnce([]);
  await press(fromPhotos);
  expect(shows('There is no code from Oritra in that picture.')).toBe(true);
  choose.mockRejectedValueOnce(new Error('unreadable'));
  await press(fromPhotos);
  expect(shows('That picture could not be opened.')).toBe(true);
  choose.mockResolvedValueOnce(['https://example.test', code]);
  await press(fromPhotos);
  expect(shows('Let Ravi Patel see your vault?')).toBe(true);
  expect(shows('share only if Ravi Patel sent it to you')).toBe(true);
  await press('NO, DO NOT SHARE');
  scan.mockResolvedValue(code);
  await press('LET SOMEONE SEE MY VAULT');
  expect(shows('Let Ravi Patel see your vault?')).toBe(true);
  expect(shows('This code came as a picture.')).toBe(false);
  await press('NO, DO NOT SHARE');
  expect(useFamily.getState().relatives).toEqual([]);
  await press('LET SOMEONE SEE MY VAULT');
  await press('YES, LET RAVI SEE IT');
  expect(useFamily.getState().relatives).toMatchObject([
    { name: 'Ravi Patel', nominee: false },
  ]);
  await press('LET SOMEONE SEE MY VAULT');
  expect(shows('Ravi Patel can already see your vault.')).toBe(true);
}

test('a relative looks at a vault, and can change nothing in it', async () => {
  await letRaviIn();
  await stop();
  await start('ravi');
  await compare();
  const cards = useCards.getState().cards;
  jest.mocked(reminders!.set).mockClear();
  await press('Asha Patel’s vault');
  expect(titles()).toEqual(['Licence']);
  expect(shows('you can look, not change')).toBe(true);
  for (const label of ['ADD A DOCUMENT', 'Backup', 'CLOSE MY VAULT']) {
    expect(things(label)).toHaveLength(0);
  }
  await press('Licence');
  expect(shows('By Asha')).toBe(true);
  expect(things('View the document').length).toBeGreaterThan(0);
  for (const label of [
    'Share a copy',
    'Change the details',
    'Replace with a new version',
    'Archive it',
  ]) {
    expect(things(label)).toHaveLength(0);
  }
  await press('Info');
  expect(shows('Penicillin')).toBe(true);
  expect(shows('ends in 1234')).toBe(true);
  for (const secret of ['3456', 'ABCDE1234F', '0000000009', 'Identification']) {
    expect(shows(secret)).toBe(false);
  }
  expect(things('CHANGE MY DETAILS')).toHaveLength(0);
  await press('Call Meera');
  expect(help!.dial).toHaveBeenCalledWith('0000000009');

  // For help, and for reminders, it is still Ravi's phone.
  await press('SOS');
  expect(useCards.getState().cards).toEqual(cards);
  expect(shows('Back to my vault')).toBe(false);
  expect(reminders!.set).not.toHaveBeenCalled();

  // A document that arrives now goes into the own vault.
  arriving.waiting = {
    name: 'x.pdf',
    from: 'WhatsApp',
    data: new Uint8Array([9]).buffer,
  };
  await act(async () => arriving.listeners.forEach(tell => tell()));
  await settle();
  expect(useShown.getState().vault).toBeNull();
  expect(navigation.getCurrentRoute()?.name).toBe('Check');
  expect(titles()).toEqual(['Passport of Ravi']);
  arriving.waiting = null;
});

test('logging out takes the vaults of relatives along, and another account can move in', async () => {
  await letRaviIn();
  await stop();
  await start('ravi');
  await compare();
  expect(disk.files.has('ravi.db')).toBe(true);
  const [vault] = useFamily.getState().vaults;
  expect(disk.files.has(`${vault.file}.db`)).toBe(true);
  await go({ name: 'Sync' });
  await press('LOG OUT ON THIS PHONE');
  await press('I HAVE MY 12 WORDS, LOG OUT');
  expect(useLock.getState().status).toBe('new');
  expect(disk.files.has('ravi.db')).toBe(false);
  expect(disk.files.has(`${vault.file}.db`)).toBe(false);
  expect(useFamily.getState()).toEqual({ relatives: [], vaults: [] });
  await press('SET UP MY VAULT');
  expect(titles()).toEqual([]);
  expect(useSync.getState()).toMatchObject({ stage: 'off', account: null });
});

test('the vault closes in front of the relative when sharing ends', async () => {
  await letRaviIn();
  await stop();
  await start('ravi');
  await compare();
  await stop();
  await start('asha');
  await press('My family');
  await press('Ravi Patel');
  await press('STOP SHARING');
  expect(shows('Stop sharing with Ravi Patel?')).toBe(true);
  await press('YES, STOP SHARING');
  expect(useFamily.getState().relatives).toEqual([]);
  await stop();
  await start('ravi');
  // By itself, as soon as the vault is open and the server is reached.
  await settle();
  expect(useFamily.getState().vaults).toEqual([]);
  expect(shows('Asha Patel’s vault')).toBe(false);
  expect(titles()).toEqual(['Passport of Ravi']);
});

test('a nominee adds to the vault, and the owner sees it', async () => {
  await letRaviIn();
  await act(async () => goBack());
  await press('My family');
  await press('Ravi Patel');
  await press('MAKE MY NOMINEE');
  expect(shows('also ID, bank and insurance details')).toBe(true);
  await press('YES, MAKE RAVI MY NOMINEE');
  expect(useFamily.getState().relatives).toMatchObject([{ nominee: true }]);
  await stop();

  await start('ravi');
  await compare();
  await press('Asha Patel’s vault');
  expect(shows('you are the nominee')).toBe(true);
  await press('Info');
  await press('Identification');
  expect(shows('ABCDE1234F')).toBe(true);
  expect(things('ADD SOMEONE')).toHaveLength(0);
  await press('Home');
  await document('Added by Ravi');
  await press('Added by Ravi');
  expect(shows('By you')).toBe(true);
  expect(things('Share a copy')).toHaveLength(0);
  await press('Archive it');
  expect(things('Bring back from the archive').length).toBeGreaterThan(0);
  expect(things('Delete it for ever')).toHaveLength(0);
  await press('Bring back from the archive');
  await press('This is the vault of Asha Patel. Back to my vault');
  expect(titles()).toEqual(['Passport of Ravi']);
  await compare();
  await stop();

  await start('asha');
  await compare();
  expect(titles()).toEqual(['Added by Ravi', 'Licence']);
  await press('Added by Ravi');
  expect(shows('By Ravi')).toBe(true);
  await go({ name: 'Relative', params: { account: server.people.ravi } });
  expect(shows('What Ravi added or changed')).toBe(true);
  expect(shows('Added by Ravi: the document itself')).toBe(true);
  await press('TAKE BACK THE NOMINEE RIGHTS');
  await press('YES, TAKE IT BACK');
  expect(useFamily.getState().relatives).toMatchObject([{ nominee: false }]);
});

test('everything can be reached by its number', async () => {
  await letRaviIn();
  expect(files).toBeTruthy();
  expect(useArrival.getState().current.stage).toBe('none');
  const say = async (words: string) => {
    await act(async () => numberAccess.submitSpoken(words));
    await act(async () => new Promise(done => setTimeout(() => done(), 2200)));
    await settle();
  };
  await say('What Ravi Patel may see');
  expect(navigation.getCurrentRoute()).toMatchObject({ name: 'Relative' });
  await say('2');
  expect(shows('Stop sharing with Ravi Patel?')).toBe(true);
  await say('2');
  expect(shows('Stop sharing with Ravi Patel?')).toBe(false);
}, 20_000);
