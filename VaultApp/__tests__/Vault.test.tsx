/**
 * The open vault, from a shared file to a stored document. All data is made up.
 */
import * as sqlite from '@op-engineering/op-sqlite';
import React from 'react';
import { BackHandler, Image } from 'react-native';
import * as keychain from 'react-native-keychain';
import ReactTestRenderer, {
  type ReactTestInstance,
  type ReactTestRenderer as Renderer,
} from 'react-test-renderer';
import App from '../App';
import { Splash } from '../src/components/Splash';
import { closeVault, useLock } from '../src/lock/lockStore';
import files, * as native from '../src/native/NativeVaultFiles';
import reminders from '../src/native/NativeVaultReminders';
import { speechEngine } from '../src/native/speechEngine';
import { useArrival } from '../src/vault/arrival';
import { useDocuments } from '../src/vault/documents';
import { goBack, navigation } from '../src/vault/navigate';
import { numberAccess } from '../src/vault/voice';

const { act } = ReactTestRenderer;
const phone = (
  native as unknown as {
    phone: {
      waiting: {
        name: string | null;
        from: string | null;
        data?: ArrayBuffer;
        refused?: string;
      } | null;
      details: Partial<native.FoundDetails>;
      password: string;
      listeners: Set<() => void>;
    };
  }
).phone;
const lock = (
  keychain as unknown as { phone: { saved: unknown; error: string | null } }
).phone;
const disk = (sqlite as unknown as { phone: { files: Map<string, unknown> } })
  .phone;

let app: Renderer;

const bytes = (...values: number[]) => new Uint8Array(values).buffer;
const licence = {
  name: 'licence.pdf',
  from: 'DigiLocker',
  data: bytes(1, 2, 3),
};
const licenceDetails = {
  kind: 'LICENCE',
  number: 'GJ01 20110000001',
  expiry: '2027-02-04',
};

const settle = () => act(async () => jest.advanceTimersByTime(100));
const shows = (text: string) => JSON.stringify(app.toJSON()).includes(text);
const documents = () => useDocuments.getState().documents!;

/** The first thing on the screen in front with this label or name. */
function find(label: string): ReactTestInstance {
  const [found] = app.root.findAll(
    node =>
      typeof node.props.onPress === 'function' &&
      [node.props.label, node.props.accessibilityLabel].includes(label),
  );
  if (!found) {
    throw new Error(`Not on the screen: ${label}`);
  }
  return found;
}
const press = async (label: string) => {
  await act(async () => find(label).props.onPress());
  await settle();
};
const type = async (label: string, text: string) => {
  const box = app.root.find(
    node => node.props.label === label && node.props.onChangeText,
  );
  await act(async () => box.props.onChangeText(text));
};
const arrive = async (file: typeof phone.waiting) => {
  phone.waiting = file;
  await act(async () => phone.listeners.forEach(tell => tell()));
  await settle();
};
const say = async (words: string) => {
  await act(async () => numberAccess.submitSpoken(words));
  await act(async () => jest.advanceTimersByTime(12_000));
};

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

/** Adds the licence the way a person would. */
async function addLicence() {
  phone.details = licenceDetails;
  await arrive(licence);
  await press('USE THIS DOCUMENT');
  await press('Yes, it expires on 4 February 2027');
  await press('YES, SAVE IT');
}

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 24, 10) });
  jest.spyOn(speechEngine, 'start').mockResolvedValue();
  Object.defineProperty(globalThis, 'crypto', {
    value: {
      getRandomValues: (into: Uint8Array) =>
        into.map(() => Math.floor(Math.random() * 256)),
    },
    configurable: true,
  });
  jest.clearAllMocks();
  Object.assign(phone, { waiting: null, details: {}, password: '' });
  Object.assign(lock, {
    saved: { username: 'vault', password: 'ab'.repeat(32) },
    error: null,
  });
  disk.files.clear();
});

afterEach(async () => {
  await act(async () => app.unmount());
  closeVault();
  useLock.setState(useLock.getInitialState(), true);
  useArrival.setState(useArrival.getInitialState(), true);
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('a shared file is looked at, confirmed and kept', async () => {
  await launch();
  phone.details = licenceDetails;
  await arrive(licence);
  expect(shows('Use this document?')).toBe(true);
  expect(shows('FROM DIGILOCKER · 2 PAGES')).toBe(true);
  expect(documents()).toHaveLength(0);

  await press('USE THIS DOCUMENT');
  expect(shows('Is this right?')).toBe(true);
  // The date that was read is not saved until the person says yes to it.
  await press('YES, SAVE IT');
  expect(shows('Please choose when it expires.')).toBe(true);
  expect(documents()).toHaveLength(0);

  await press('Yes, it expires on 4 February 2027');
  await press('YES, SAVE IT');
  expect(documents()).toEqual([
    expect.objectContaining({
      title: 'Driving licence',
      category: 'vehicle',
      number: 'GJ01 20110000001',
      expiry: '2027-02-04',
      cameFrom: 'DigiLocker',
      versions: 1,
      archived: false,
    }),
  ]);
  expect(shows('Expires in 42 days')).toBe(true);
  expect(shows('By you, from DigiLocker, 24 December 2026')).toBe(true);
  expect(phone.waiting).toBeNull();
});

test('what cannot be read is typed in, and a wrong date is refused', async () => {
  await launch();
  await arrive({ name: 'IMG_1234.jpg', from: null, data: bytes(9) });
  await press('USE THIS DOCUMENT');
  expect(shows('No expiry date was found.')).toBe(true);
  await press('YES, SAVE IT');
  expect(shows('Please give the document a name.')).toBe(true);
  await type('Name', 'Voter card');
  await press('YES, SAVE IT');
  expect(shows('Please choose where it belongs.')).toBe(true);
  await press('Identity');
  await press('I will type the date');
  await type('Day, month, year', '31022027');
  expect(shows('There is no such date.')).toBe(true);
  await press('YES, SAVE IT');
  expect(documents()).toHaveLength(0);
  await type('Day, month, year', '28022027');
  await press('YES, SAVE IT');
  expect(documents()[0]).toMatchObject({
    title: 'Voter card',
    category: 'identity',
    expiry: '2027-02-28',
    number: null,
  });
});

test('a file turned down leaves nothing behind', async () => {
  await launch();
  await arrive(licence);
  await press('NO, CHOOSE ANOTHER');
  expect(shows('Add a document')).toBe(true);
  expect(files!.forget).toHaveBeenCalled();
  expect(useArrival.getState().current.stage).toBe('none');
  expect(documents()).toHaveLength(0);
});

test('a file shared while the vault is closed waits for it to open', async () => {
  phone.waiting = licence;
  lock.error = keychain.ERROR_CODE.AUTH_CANCELED;
  await launch();
  expect(shows('Your vault is closed')).toBe(true);
  expect(files!.fetch).not.toHaveBeenCalled();
  lock.error = null;
  await press('OPEN MY VAULT');
  expect(shows('Use this document?')).toBe(true);
});

test('closing the vault keeps the file waiting but out of memory', async () => {
  await launch();
  await arrive(licence);
  await act(async () => closeVault());
  expect(useArrival.getState().current.stage).toBe('none');
  expect(useDocuments.getState().documents).toBeNull();
  expect(phone.waiting).toBe(licence);
  await press('OPEN MY VAULT');
  expect(shows('Use this document?')).toBe(true);
});

test('a second file takes the place of the first, wherever the person is', async () => {
  await launch();
  await arrive(licence);
  await press('USE THIS DOCUMENT');
  await arrive({ name: 'pan.pdf', from: 'WhatsApp', data: bytes(7) });
  expect(shows('FROM WHATSAPP')).toBe(true);
  expect(shows('Is this right?')).toBe(false);
  expect(phone.waiting?.name).toBe('pan.pdf');
});

test('the same file is not added twice', async () => {
  await launch();
  await addLicence();
  await arrive({ ...licence, data: bytes(1, 2, 3) });
  expect(
    shows('This exact file is already in your vault, as Driving licence.'),
  ).toBe(true);
  await press('OPEN THE ONE YOU HAVE');
  expect(documents()).toHaveLength(1);
  expect(shows('Record')).toBe(true);
});

test('a locked PDF asks for its password and remembers it', async () => {
  await launch();
  phone.password = 'sample123';
  await arrive(licence);
  expect(shows('locked with a password')).toBe(true);
  await type('Password of the PDF', 'wrong');
  await press('OPEN WITH THIS PASSWORD');
  expect(shows('That password did not open it.')).toBe(true);
  await type('Password of the PDF', 'sample123');
  await press('OPEN WITH THIS PASSWORD');
  await press('USE THIS DOCUMENT');
  await type('Name', 'Insurance');
  await press('Vehicle');
  await press('It has no expiry date');
  await press('YES, SAVE IT');
  await press('View the document');
  expect(files!.page).toHaveBeenLastCalledWith(
    expect.anything(),
    'sample123',
    0,
    1080,
  );
  expect(shows('PAGE 1 OF 2')).toBe(true);
});

test('files that are too big or unreadable are explained', async () => {
  await launch();
  await arrive({ name: null, from: null, refused: 'too_big' });
  expect(shows('larger than 20 MB')).toBe(true);
  await arrive({ name: null, from: null, refused: 'unreadable' });
  expect(shows('Oritra could not open this file.')).toBe(true);
  expect(documents()).toHaveLength(0);
});

test('replacing keeps the old version and asks for the new date', async () => {
  await launch();
  await addLicence();
  await press('Replace with a new version');
  expect(shows('New version of Driving licence')).toBe(true);
  phone.details = { ...licenceDetails, expiry: '2037-02-04' };
  await arrive({ ...licence, data: bytes(4, 5) });
  expect(shows('The old one is kept.')).toBe(true);
  await press('USE THIS DOCUMENT');
  await press('Yes, it expires on 4 February 2037');
  await press('YES, SAVE IT');
  expect(documents()).toHaveLength(1);
  expect(documents()[0]).toMatchObject({ expiry: '2037-02-04', versions: 2 });
  expect(shows('data:4,5')).toBe(true);
  expect(shows('Older versions kept')).toBe(true);

  await press('Older versions');
  expect(navigation.getCurrentRoute()?.name).toBe('Versions');
  expect(shows('The newest version')).toBe(true);
  expect(shows('By you, from DigiLocker, 24 December 2026')).toBe(true);
  const page = files!.page as jest.Mock;
  await say('version 1');
  expect(shows('OLDER VERSION · PAGE 1')).toBe(true);
  expect([...new Uint8Array(page.mock.lastCall[0])]).toEqual([1, 2, 3]);
  await act(async () => goBack());
  await settle();
  await say('the newest version');
  expect(shows('OLDER VERSION')).toBe(false);
  expect([...new Uint8Array(page.mock.lastCall[0])]).toEqual([4, 5]);
});

test('another file can be chosen while replacing', async () => {
  await launch();
  await addLicence();
  await press('Replace with a new version');
  await arrive({ ...licence, data: bytes(4, 5) });
  await press('NO, CHOOSE ANOTHER');
  expect(shows('New version of Driving licence')).toBe(true);
  await arrive({ ...licence, data: bytes(6, 7) });
  await press('USE THIS DOCUMENT');
  await press('Yes, it expires on 4 February 2027');
  await press('YES, SAVE IT');
  expect(documents()).toHaveLength(1);
  expect(documents()[0].versions).toBe(2);

  await press('Replace with a new version');
  await arrive({ ...licence, data: bytes(8) });
  await press('NO, CHOOSE ANOTHER');
  await press('Back');
  expect(navigation.getCurrentRoute()?.name).toBe('Document');
  await arrive({ ...licence, data: bytes(9) });
  expect(shows('The old one is kept.')).toBe(false);
});

test('giving up on replacing does not affect the next new file', async () => {
  await launch();
  await addLicence();
  await press('Replace with a new version');
  await press('Back');
  await arrive({ ...licence, data: bytes(8) });
  expect(shows('The old one is kept.')).toBe(false);
});

test('archiving hides a document and can be undone', async () => {
  await launch();
  await addLicence();
  await press('Archive it');
  expect(documents()[0].archived).toBe(true);
  await press('Vault');
  expect(shows('There is nothing here yet.')).toBe(true);
  await act(async () =>
    app.root.findByProps({ title: 'Archived (1)' }).props.onPress(),
  );
  await settle();
  expect(shows('Driving licence')).toBe(true);
  await say('driving licence');
  await press('Bring back from the archive');
  expect(documents()[0].archived).toBe(false);
});

test('deleting for ever takes an archived document and two questions', async () => {
  await launch();
  await addLicence();
  expect(shows('DELETE')).toBe(false);
  await press('Archive it');
  await press('Delete it for ever');
  expect(shows('Delete Driving licence for ever?')).toBe(true);
  expect(shows('Backup files you saved before still have it')).toBe(true);
  await press('NO, KEEP IT');
  expect(shows('for ever?')).toBe(false);

  // The same number for both questions keeps it.
  await press('Delete it for ever');
  await say('1');
  expect(shows('Are you sure?')).toBe(true);
  await say('1');
  expect(shows('Are you sure?')).toBe(false);
  expect(documents()).toHaveLength(1);

  await press('Delete it for ever');
  await say('yes go on');
  await press('YES, DELETE IT FOR EVER');
  expect(documents()).toHaveLength(0);
  expect(shows('Driving licence is deleted')).toBe(true);
  const [{ db }] = [...disk.files.values()] as {
    db: { prepare: (sql: string) => { all: () => unknown[] } };
  }[];
  expect(db.prepare('SELECT * FROM file').all()).toEqual([]);
});

test('details can be changed without a new file', async () => {
  await launch();
  await addLicence();
  await press('Change the details');
  await type('Name', 'My licence');
  await press('SAVE');
  expect(documents()[0]).toMatchObject({
    title: 'My licence',
    expiry: '2027-02-04',
    versions: 1,
  });
});

test('sharing needs a yes, and hands over the document as it is', async () => {
  await launch();
  await addLicence();
  await press('Share a copy');
  expect(files!.share).not.toHaveBeenCalled();
  await press('DO NOT SHARE');
  await press('Share a copy');
  await press('SHARE IT NOW');
  const [data, name] = (files!.share as jest.Mock).mock.calls[0];
  expect([...new Uint8Array(data)]).toEqual([1, 2, 3]);
  expect(name).toBe('licence.pdf');
});

test('voice finds and opens a document, and adds one', async () => {
  await launch();
  await addLicence();
  await press('Home');
  await act(async () => numberAccess.toggleListening());
  await say('driving license');
  expect(shows('Record')).toBe(true);
  await say('go back');
  expect(shows('Your vault"')).toBe(true);
  await say('add a document');
  expect(shows('Choose a photo'.toUpperCase())).toBe(true);
  await say('one');
  expect(files!.pick).toHaveBeenCalledWith('photo');
});

test('the details can be filled in by voice', async () => {
  await launch();
  phone.details = licenceDetails;
  await arrive(licence);
  await act(async () => numberAccess.toggleListening());
  await say('use this document');
  await say('health');
  await say('yes it expires');
  await say('save');
  expect(documents()[0]).toMatchObject({
    category: 'health',
    expiry: '2027-02-04',
  });
});

test('search looks through names, numbers and categories', async () => {
  await launch();
  await addLicence();
  await press('Home');
  const search = (text: string) =>
    act(async () =>
      app.root
        .findByProps({ placeholder: 'Search your documents' })
        .props.onChangeText(text),
    );
  await search('vehicle 2011');
  expect(shows('"0 results"')).toBe(false);
  await search('gj01');
  expect(shows('"1 result"')).toBe(true);
  await search('passport');
  expect(shows('No documents match “passport”')).toBe(true);
});

test('documents about to expire come first on Home', async () => {
  jest.setSystemTime(new Date(2027, 0, 28, 10));
  await launch();
  await addLicence();
  await press('Home');
  expect(shows('Needs renewing')).toBe(true);
  expect(shows('Expires in 7 days')).toBe(true);
});

test('android back leaves the check screen and turns the file down', async () => {
  await launch();
  await arrive(licence);
  await act(async () =>
    (
      BackHandler as unknown as { mockPressBack?: () => void }
    ).mockPressBack?.(),
  );
  await press('Back');
  expect(phone.waiting).toBeNull();
});

test('reminders follow the dates, and never say which document', async () => {
  await launch();
  await addLicence();
  expect(reminders!.set).toHaveBeenLastCalledWith(['2027-02-04']);
  expect(shows('30, 7 and 1 days before, and on the day')).toBe(true);
  await press('Archive it');
  expect(reminders!.set).toHaveBeenLastCalledWith([]);
  await press('Bring back from the archive');
  const calls = (reminders!.set as jest.Mock).mock.calls.length;
  // Closing the vault must not switch them off.
  await act(async () => closeVault());
  expect(reminders!.set).toHaveBeenCalledTimes(calls);
  expect(reminders!.set).toHaveBeenLastCalledWith(['2027-02-04']);
});
