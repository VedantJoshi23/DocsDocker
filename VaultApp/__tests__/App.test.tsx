/**
 * @format
 */

import React from 'react';
import { AppState, Image } from 'react-native';
import * as keychain from 'react-native-keychain';
import ReactTestRenderer, {
  type ReactTestRenderer as Renderer,
} from 'react-test-renderer';
import App from '../App';
import { PrimaryAction } from '../src/components/PrimaryAction';
import { Splash } from '../src/components/Splash';
import {
  AWAY_LIMIT_MS,
  closeVault,
  useLock,
  vaultKey,
} from '../src/lock/lockStore';

const { act } = ReactTestRenderer;
const { phone } = keychain as unknown as {
  phone: {
    hasLock: boolean;
    saved: { username: string; password: string } | null;
    error: string | null;
  };
};
let app: Renderer;
let changeState: (state: string) => void;

const KEY = 'ab'.repeat(32);

async function launch() {
  await act(async () => {
    app = ReactTestRenderer.create(<App />);
  });
  await act(async () =>
    app.root.findAllByType(Image).forEach(i => i.props.onLoadEnd()),
  );
  await act(async () => app.root.findByType(Splash).props.onDone());
}

const press = () =>
  act(async () => app.root.findByType(PrimaryAction).props.onPress());
const action = () => app.root.findByType(PrimaryAction).props.label;
const shows = (text: string) => JSON.stringify(app.toJSON()).includes(text);

beforeEach(() => {
  jest.useFakeTimers();
  Object.defineProperty(globalThis, 'crypto', {
    value: {
      getRandomValues: (into: Uint8Array) =>
        into.map(() => Math.floor(Math.random() * 256)),
    },
    configurable: true,
  });
  jest.clearAllMocks();
  Object.assign(phone, { hasLock: true, saved: null, error: null });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_, listener) => {
    changeState = listener as typeof changeState;
    return { remove: jest.fn() };
  });
});

afterEach(async () => {
  await act(async () => app.unmount());
  closeVault();
  useLock.setState(useLock.getInitialState(), true);
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('the first start sets up a random key behind the phone lock', async () => {
  await launch();
  expect(shows('Set up your vault')).toBe(true);
  expect(keychain.setGenericPassword).not.toHaveBeenCalled();
  await press();
  expect(shows('Your vault is open')).toBe(true);
  expect(phone.saved?.password).toMatch(/^[0-9a-f]{64}$/);
  expect(vaultKey()).toBe(phone.saved?.password);
  expect(keychain.setGenericPassword).toHaveBeenCalledWith(
    'vault',
    expect.any(String),
    expect.objectContaining({
      accessControl: keychain.ACCESS_CONTROL.BIOMETRY_ANY_OR_DEVICE_PASSCODE,
      storage: keychain.STORAGE_TYPE.AES_GCM,
    }),
  );
});

test('later starts ask by themselves, once', async () => {
  phone.saved = { username: 'vault', password: KEY };
  await launch();
  expect(shows('Your vault is open')).toBe(true);
  expect(vaultKey()).toBe(KEY);
  expect(keychain.getGenericPassword).toHaveBeenCalledTimes(1);
});

test('backing out keeps it closed until the button is pressed', async () => {
  phone.saved = { username: 'vault', password: KEY };
  phone.error = keychain.ERROR_CODE.AUTH_CANCELED;
  await launch();
  expect(shows('Your vault is closed')).toBe(true);
  expect(shows('Not opened.')).toBe(true);
  expect(vaultKey).toThrow();
  expect(keychain.getGenericPassword).toHaveBeenCalledTimes(1);
  phone.error = null;
  await press();
  expect(shows('Your vault is open')).toBe(true);
});

test('too many tries are explained', async () => {
  phone.saved = { username: 'vault', password: KEY };
  phone.error = keychain.ERROR_CODE.BIOMETRIC_LOCKOUT;
  await launch();
  expect(shows('Too many tries.')).toBe(true);
});

test('an unknown error never replaces the key', async () => {
  phone.saved = { username: 'vault', password: KEY };
  phone.error = keychain.ERROR_CODE.INTERNAL_ERROR;
  await launch();
  await press();
  expect(action()).toBe('OPEN MY VAULT');
  expect(phone.saved.password).toBe(KEY);
  expect(keychain.resetGenericPassword).not.toHaveBeenCalled();
});

test('a destroyed key is explained, and replaced only when asked', async () => {
  phone.saved = { username: 'vault', password: KEY };
  phone.error = keychain.ERROR_CODE.AUTH_INVALIDATED;
  await launch();
  expect(shows('cannot be opened any more')).toBe(true);
  expect(phone.saved.password).toBe(KEY);
  phone.error = null;
  await press();
  expect(shows('Your vault is open')).toBe(true);
  expect(phone.saved.password).not.toBe(KEY);
});

test('a phone without a lock is asked for one, and checked on return', async () => {
  phone.hasLock = false;
  await launch();
  expect(action()).toBe('OPEN PHONE SETTINGS');
  phone.hasLock = true;
  await act(async () => changeState('background'));
  await act(async () => changeState('active'));
  expect(action()).toBe('SET UP MY VAULT');
});

describe('leaving the app', () => {
  const away = async (ms: number) => {
    await act(async () => changeState('background'));
    expect(app.root.findAllByProps({ testID: 'cover' }).length).toBeTruthy();
    phone.error = keychain.ERROR_CODE.AUTH_CANCELED;
    jest.setSystemTime(Date.now() + ms);
    await act(async () => changeState('active'));
  };

  beforeEach(async () => {
    phone.saved = { username: 'vault', password: KEY };
    await launch();
  });

  test('a short trip keeps the vault open', async () => {
    await away(AWAY_LIMIT_MS - 1000);
    expect(shows('Your vault is open')).toBe(true);
    expect(app.root.findAllByProps({ testID: 'cover' })).toHaveLength(0);
  });

  test('a long one closes it and forgets the key', async () => {
    await away(AWAY_LIMIT_MS + 1000);
    expect(shows('Your vault is closed')).toBe(true);
    expect(vaultKey).toThrow();
    // Asked once at the start and once on coming back.
    expect(keychain.getGenericPassword).toHaveBeenCalledTimes(2);
  });

  test('so does a clock that was set back', async () => {
    await away(-5000);
    expect(shows('Your vault is closed')).toBe(true);
  });

  test('closing it by hand does not ask again until the button is pressed', async () => {
    await press();
    expect(shows('Your vault is closed')).toBe(true);
    expect(vaultKey).toThrow();
    expect(keychain.getGenericPassword).toHaveBeenCalledTimes(1);
  });
});
