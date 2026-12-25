/** Connecting phones to an account, on the screen. The exchange has tests of its own. */
import * as sqlite from '@op-engineering/op-sqlite';
import React from 'react';
import { Image } from 'react-native';
import * as keychain from 'react-native-keychain';
import ReactTestRenderer, {
  type ReactTestRenderer as Renderer,
} from 'react-test-renderer';
import App from '../App';
import { Splash } from '../src/components/Splash';
import { useCards } from '../src/emergency/card';
import { closeVault, useLock } from '../src/lock/lockStore';
import reminders from '../src/native/NativeVaultReminders';
import type { SentChange } from '../src/sync/server';
import { useSync } from '../src/sync/sync';
import { makeWords, useBackup, wordsAreWritten } from '../src/vault/backup';
import { open } from '../src/vault/navigate';
import { savePerson, usePeople } from '../src/vault/people';

jest.mock('../src/native/NativeVaultSync', () => ({
  __esModule: true,
  default: { server: () => ({ url: 'https://example.test', key: 'k' }) },
}));

const { act } = ReactTestRenderer;
const ACCOUNT = '11111111-1111-4111-8111-111111111111';
const server = {
  lock: null as string | null,
  changes: [] as (SentChange & { seq: number })[],
  account: ACCOUNT,
  prepared: true,
  ended: false,
  offline: false,
  loggedOut: [] as string[],
};
const lock = (keychain as unknown as { phone: object }).phone;
const disk = (sqlite as unknown as { phone: { files: Map<string, unknown> } })
  .phone;

let app: Renderer;
const settle = async () => {
  for (let i = 0; i < 8; i++) {
    await act(async () => jest.advanceTimersByTime(50));
  }
};
const shows = (text: string) => JSON.stringify(app.toJSON()).includes(text);
const press = async (label: string) => {
  const found = app.root.findAll(
    n => n.props.label === label && typeof n.props.onPress === 'function',
  );
  if (found.length === 0) {
    throw new Error(`Not on the screen: ${label}`);
  }
  await act(async () => {
    found[found.length - 1].props.onPress();
  });
  await settle();
};
const type = (label: string, text: string) =>
  act(async () =>
    app.root
      .find(n => n.props.label === label && n.props.onChangeText)
      .props.onChangeText(text),
  );

/** A phone that has just been set up, or the one from before. */
async function start(vault: string) {
  Object.assign(lock, {
    saved: { username: vault, password: 'ab'.repeat(32) },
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
  await act(async () => app.unmount());
  closeVault();
  useLock.setState(useLock.getInitialState(), true);
}
const signIn = async (password = 'right') => {
  await act(async () => open({ name: 'Sync' }));
  await settle();
  if (shows('With an account')) {
    await type('Email', 'asha@example.test');
  }
  await type('Password', password);
  await press('SIGN IN');
};
const writeWords = () =>
  act(async () => {
    await makeWords();
    await wordsAreWritten();
  });
const details = {
  name: 'Asha Patel',
  born: null,
  blood: 'O+',
  allergies: null,
  illnesses: null,
  medicines: null,
  abha: null,
  home: null,
  wayThere: null,
};

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 24, 10) });
  Object.assign(server, {
    lock: null,
    changes: [],
    account: ACCOUNT,
    prepared: true,
    ended: false,
    offline: false,
    loggedOut: [],
  });
  disk.files.clear();
  Object.defineProperty(globalThis, 'crypto', {
    value: {
      getRandomValues: (into: Uint8Array) => {
        into.forEach((_, i) => (into[i] = Math.floor(Math.random() * 256)));
        return into;
      },
    },
    configurable: true,
  });
  const reply = (status: number, answer: unknown = null) => ({
    ok: status < 300,
    status,
    text: async () => (answer === null ? '' : JSON.stringify(answer)),
  });
  globalThis.fetch = jest.fn(async (url: string, init: any) => {
    const path = url.replace('https://example.test/', '');
    const sent = init.body ? JSON.parse(init.body) : null;
    if (server.offline) {
      throw new Error('no network');
    }
    if (path.startsWith('auth/v1/logout')) {
      server.loggedOut.push(path.split('scope=')[1]);
      return reply(204);
    }
    if (path.startsWith('auth/')) {
      return server.ended || (sent.password && sent.password !== 'right')
        ? reply(400, {})
        : reply(200, {
            access_token: 'a',
            refresh_token: 'r',
            expires_in: 3600,
            user: { id: server.account },
          });
    }
    if (!server.prepared) {
      return reply(404, { code: 'PGRST205' });
    }
    if (server.ended) {
      return reply(401, {});
    }
    if (path.startsWith('rest/v1/account')) {
      if (init.method === 'GET') {
        return reply(200, server.lock ? [{ lock: server.lock }] : []);
      }
      server.lock = sent.lock;
      return reply(201);
    }
    // Without 2-family.sql, everything else goes on as before.
    if (path.startsWith('rest/v1/share')) {
      return reply(404, { code: 'PGRST205' });
    }
    if (init.method === 'POST') {
      for (const change of sent) {
        server.changes.push({ ...change, seq: server.changes.length + 1 });
      }
      return reply(201);
    }
    const after = Number(/seq=gt\.(\d+)/.exec(path)![1]);
    return reply(
      200,
      server.changes.filter(c => c.seq > after),
    );
  }) as unknown as typeof fetch;
});

afterEach(async () => {
  await stop();
  jest.useRealTimers();
});

test('the first phone needs its words on paper, and a second one opens with them', async () => {
  await start('one');
  await act(async () => {
    await savePerson({ owner: true }, details);
  });
  await signIn('wrong');
  expect(shows('The email or the password is not right.')).toBe(true);
  await signIn();
  expect(shows('Your account is new.')).toBe(true);
  expect(server.lock).toBeNull();
  await writeWords();
  await press('FINISH SETTING UP');
  expect(shows('CONNECTED')).toBe(true);
  expect(server.changes).toHaveLength(1);
  const words = useBackup.getState().words!;
  expect(server.lock).not.toContain(words.split(' ')[0]);
  await stop();

  await start('two');
  expect(usePeople.getState().people).toEqual([]);
  await signIn();
  await type('Your 12 words, in order', `${'abandon '.repeat(11)}about`);
  await press('OPEN MY ACCOUNT');
  expect(shows('These words belong to something else.')).toBe(true);
  await type('Your 12 words, in order', words.toUpperCase());
  await press('OPEN MY ACCOUNT');
  expect(useSync.getState()).toMatchObject({ stage: 'on', problem: null });
  expect(usePeople.getState().people).toMatchObject([
    { name: 'Asha Patel', owner: true },
  ]);
  expect(useBackup.getState()).toMatchObject({ words, written: true });
  await stop();

  // The next time it goes by itself, also with something new.
  await start('two');
  await act(async () => {
    await savePerson(
      { id: usePeople.getState().people![0].id },
      { ...details, blood: 'AB-' },
    );
  });
  await act(async () => jest.advanceTimersByTime(31_000));
  await settle();
  expect(server.changes).toHaveLength(2);
});

test('an ended sign-in is explained, and signing in again carries on', async () => {
  await start('one');
  await writeWords();
  await signIn();
  expect(shows('CONNECTED')).toBe(true);
  server.ended = true;
  await press('COMPARE NOW');
  expect(shows('Please sign in again.')).toBe(true);
  server.ended = false;
  server.account = '22222222-2222-4222-8222-222222222222';
  await signIn();
  expect(shows('This phone belongs to another account.')).toBe(true);
  server.account = ACCOUNT;
  await signIn();
  expect(useSync.getState()).toMatchObject({ signedIn: true, problem: null });
});

test('logging out empties the phone, but only once everything is in the account', async () => {
  await start('one');
  await act(async () => {
    await savePerson({ owner: true }, details);
  });
  await writeWords();
  await signIn();
  const words = useBackup.getState().words!;
  await act(async () => {
    await savePerson(
      { id: usePeople.getState().people![0].id },
      { ...details, blood: 'AB-' },
    );
  });
  server.offline = true;
  await press('LOG OUT ON THIS PHONE');
  expect(shows('Without the words nobody can open your account')).toBe(true);
  await press('NO, STAY LOGGED IN');
  await press('LOG OUT ON THIS PHONE');
  await press('I HAVE MY 12 WORDS, LOG OUT');
  expect(shows('has not reached your account yet')).toBe(true);
  expect(useLock.getState().status).toBe('open');
  expect(disk.files.size).toBe(1);

  server.offline = false;
  await press('LOG OUT ON THIS PHONE');
  await press('I HAVE MY 12 WORDS, LOG OUT');
  expect(server.loggedOut).toEqual(['local']);
  expect(server.changes).toHaveLength(2);
  expect(shows('You are logged out, and this phone is empty.')).toBe(true);
  expect(shows('Set up your vault')).toBe(true);
  // Neither the vault nor its key nor the emergency card.
  expect(disk.files.size).toBe(0);
  expect(lock).toMatchObject({ saved: null, others: {} });
  expect(useCards.getState().cards).toEqual([]);
  expect(reminders!.set).toHaveBeenLastCalledWith([]);

  // The same phone, for somebody else, and then for Asha once more.
  await press('SET UP MY VAULT');
  expect(usePeople.getState().people).toEqual([]);
  expect(useBackup.getState().words).toBeNull();
  await signIn();
  await type('Your 12 words, in order', words);
  await press('OPEN MY ACCOUNT');
  expect(usePeople.getState().people).toMatchObject([
    { name: 'Asha Patel', blood: 'AB-' },
  ]);
});

test('the other phones can be logged out from here', async () => {
  await start('one');
  await writeWords();
  await signIn();
  await press('LOG OUT MY OTHER PHONES');
  await press('LOG OUT MY OTHER PHONES');
  expect(server.loggedOut).toEqual(['others']);
  expect(shows('Your other phones are logged out')).toBe(true);
  expect(useSync.getState()).toMatchObject({ signedIn: true, busy: false });
  server.offline = true;
  await press('LOG OUT MY OTHER PHONES');
  await press('LOG OUT MY OTHER PHONES');
  expect(server.loggedOut).toHaveLength(1);
  expect(shows('The server could not be reached.')).toBe(true);
});

test('a server that is not prepared is explained, and nothing changes', async () => {
  server.prepared = false;
  await start('one');
  await signIn();
  expect(shows('The server is not ready yet.')).toBe(true);
  expect(useSync.getState().stage).toBe('off');
});
