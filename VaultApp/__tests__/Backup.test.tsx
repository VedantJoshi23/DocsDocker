/** Making a backup and bringing it back. The files themselves are checked on a phone. */
import * as sqlite from '@op-engineering/op-sqlite';
import React from 'react';
import { Image } from 'react-native';
import * as keychain from 'react-native-keychain';
import ReactTestRenderer, {
  type ReactTestRenderer as Renderer,
} from 'react-test-renderer';
import App from '../App';
import { Splash } from '../src/components/Splash';
import { closeVault, useLock } from '../src/lock/lockStore';
import files from '../src/native/NativeVaultFiles';
import reminders from '../src/native/NativeVaultReminders';
import * as backup from '../src/storage/backup';
import { useBackup } from '../src/vault/backup';

jest.mock('../src/storage/backup', () => ({
  WrongWords: class extends Error {},
  writeBackup: jest.fn(async () => {}),
  openBackup: jest.fn(),
  restoreInto: jest.fn(async () => {}),
}));

const { act } = ReactTestRenderer;
const lock = (
  keychain as unknown as {
    phone: {
      saved: { username: string; password: string } | null;
      error: string | null;
    };
  }
).phone;
const disk = (sqlite as unknown as { phone: { files: Map<string, unknown> } })
  .phone;
const words = `${'abandon '.repeat(11)}about`;

let app: Renderer;

const settle = () => act(async () => jest.advanceTimersByTime(100));
const shows = (text: string) => JSON.stringify(app.toJSON()).includes(text);
const press = async (label: string) => {
  const [found] = app.root.findAll(
    n => n.props.label === label && typeof n.props.onPress === 'function',
  );
  if (!found) {
    throw new Error(`Not on the screen: ${label}`);
  }
  await act(async () => found.props.onPress());
  await settle();
};
const type = (label: string, text: string) =>
  act(async () =>
    app.root
      .find(n => n.props.label === label && n.props.onChangeText)
      .props.onChangeText(text),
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

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 24, 10) });
  Object.defineProperty(globalThis, 'crypto', {
    value: {
      getRandomValues: (into: Uint8Array) => {
        into.forEach((_, i) => {
          into[i] = Math.floor(Math.random() * 256);
        });
        return into;
      },
    },
    configurable: true,
  });
  jest.clearAllMocks();
  Object.assign(lock, { saved: null, error: null });
  disk.files.clear();
});

afterEach(async () => {
  await act(async () => app.unmount());
  closeVault();
  useLock.setState(useLock.getInitialState(), true);
  jest.useRealTimers();
});

const openBackupScreen = async () => {
  await launch();
  await press('SET UP MY VAULT');
  expect(shows('a lost phone means lost documents')).toBe(true);
  await act(async () =>
    app.root.findByProps({ title: 'Backup' }).props.onPress(),
  );
  await settle();
};

test('the file can be saved only once the words are on paper', async () => {
  await openBackupScreen();
  expect(shows('SAVE A BACKUP FILE')).toBe(false);
  await press('SHOW MY 12 WORDS');
  const made = useBackup.getState().words!.split(' ');
  expect(made).toHaveLength(12);
  expect(made.every(word => shows(word))).toBe(true);

  await press('I HAVE WRITTEN THEM DOWN');
  await type('Word number 4', made[3]);
  await type('Word number 9', 'wrong');
  await press('CHECK THESE WORDS');
  expect(shows('That is not right.')).toBe(true);
  await type('Word number 9', ` ${made[8].toUpperCase()} `);
  await press('CHECK THESE WORDS');

  await press('SAVE A BACKUP FILE');
  expect(backup.writeBackup).toHaveBeenCalledWith(
    expect.anything(),
    made.join(' '),
  );
  expect(files!.saveBackup).toHaveBeenCalledWith(
    'Oritra backup 2026-12-24.vault',
  );
  expect(files!.dropBackups).toHaveBeenCalled();
  expect(shows('LAST SAVED 24 DECEMBER 2026')).toBe(true);

  // The same words again after closing: one paper is enough.
  await act(async () => closeVault());
  expect(useBackup.getState().words).toBeNull();
  await press('OPEN MY VAULT');
  expect(useBackup.getState()).toMatchObject({
    words: made.join(' '),
    written: true,
  });
});

test('backing out or failing never counts as a backup', async () => {
  await openBackupScreen();
  await press('SHOW MY 12 WORDS');
  const made = useBackup.getState().words!.split(' ');
  await press('I HAVE WRITTEN THEM DOWN');
  await type('Word number 4', made[3]);
  await type('Word number 9', made[8]);
  await press('CHECK THESE WORDS');
  (files!.saveBackup as jest.Mock).mockResolvedValueOnce(false);
  await press('SAVE A BACKUP FILE');
  expect(shows('No backup was saved.')).toBe(true);
  (backup.writeBackup as jest.Mock).mockRejectedValueOnce(new Error());
  await press('SAVE A BACKUP FILE');
  expect(shows('The backup could not be saved.')).toBe(true);
  expect(useBackup.getState().at).toBeNull();
});

describe('restoring on a new phone', () => {
  const close = jest.fn();
  beforeEach(async () => {
    (backup.openBackup as jest.Mock).mockResolvedValue({ close });
    await launch();
    await press('I HAVE A BACKUP');
  });

  test('needs all twelve words, then opens the vault', async () => {
    await type('Your 12 words, in order', 'abandon');
    await press('OPEN THE BACKUP');
    expect(shows('You have typed 1.')).toBe(true);
    expect(backup.openBackup).not.toHaveBeenCalled();
    expect(reminders!.ask).not.toHaveBeenCalled();
    await type('Your 12 words, in order', words);
    await press('OPEN THE BACKUP');
    expect(backup.openBackup).toHaveBeenCalledWith(words);
    expect(backup.restoreInto).toHaveBeenCalledWith(
      { close },
      { name: lock.saved!.username, key: lock.saved!.password },
    );
    expect(close).toHaveBeenCalled();
    expect(shows('Your vault"')).toBe(true);
    // This phone was never asked whether Oritra may remind.
    expect(reminders!.ask).toHaveBeenCalledTimes(1);
  });

  test('wrong words change nothing', async () => {
    (backup.openBackup as jest.Mock).mockRejectedValue(new backup.WrongWords());
    await type('Your 12 words, in order', words);
    await press('OPEN THE BACKUP');
    expect(shows('These words do not open this file.')).toBe(true);
    expect(lock.saved).toBeNull();
  });

  test('a failure half-way does not leave an empty vault behind', async () => {
    (backup.restoreInto as jest.Mock).mockRejectedValueOnce(new Error());
    await type('Your 12 words, in order', words);
    await press('OPEN THE BACKUP');
    expect(shows('The backup could not be restored.')).toBe(true);
    expect(lock.saved).toBeNull();
    expect(shows('SET UP MY VAULT')).toBe(true);
  });
});
