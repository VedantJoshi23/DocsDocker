/** The splash, and getting around by voice and by keypad alone. */
import * as sqlite from '@op-engineering/op-sqlite';
import React from 'react';
import { Image } from 'react-native';
import * as keychain from 'react-native-keychain';
import ReactTestRenderer, {
  type ReactTestRenderer as Renderer,
} from 'react-test-renderer';
import App from '../App';
import { Splash } from '../src/components/Splash';
import { usePosition } from '../src/emergency/position';
import { closeVault, useLock } from '../src/lock/lockStore';
import * as nativeHelp from '../src/native/NativeVaultHelp';
import { speechEngine } from '../src/native/speechEngine';
import { Keypad } from '../src/number-access/ui/Keypad';
import { navigation } from '../src/vault/navigate';
import { numberAccess } from '../src/vault/voice';

const { act } = ReactTestRenderer;
const place = (
  nativeHelp as unknown as {
    phone: { listeners: Set<(fix: nativeHelp.Fix) => void> };
  }
).phone;

let app: Renderer;
const pass = (ms: number) => act(async () => jest.advanceTimersByTime(ms));
const screen = () => navigation.getCurrentRoute()?.name;
const splash = () => app.root.findAllByType(Splash).length > 0;
const start = () =>
  act(async () => {
    app = ReactTestRenderer.create(<App />);
  });
const loadPictures = () =>
  act(async () =>
    app.root.findAllByType(Image).forEach(i => i.props.onLoadEnd?.()),
  );

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(speechEngine, 'start').mockResolvedValue();
  Object.assign((keychain as unknown as { phone: object }).phone, {
    saved: { username: 'vault', password: 'ab'.repeat(32) },
    error: null,
    others: {},
  });
  (
    sqlite as unknown as { phone: { files: Map<string, unknown> } }
  ).phone.files.clear();
});

afterEach(async () => {
  await act(async () => numberAccess.close());
  await act(async () => app.unmount());
  closeVault();
  useLock.setState(useLock.getInitialState(), true);
  usePosition.setState(usePosition.getInitialState(), true);
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('the splash', () => {
  test('draws, then opens by itself', async () => {
    await start();
    await loadPictures();
    await pass(900);
    expect(splash()).toBe(true);
    await pass(200);
    await pass(600);
    expect(splash()).toBe(false);
  });

  test('opens straight away when tapped', async () => {
    await start();
    await loadPictures();
    const [skip] = app.root.findAll(
      node =>
        node.props.accessibilityLabel === 'Oritra is opening. Skip' &&
        typeof node.props.onPress === 'function',
    );
    await act(async () => skip.props.onPress());
    await pass(500);
    expect(splash()).toBe(false);
  });

  test('never waits for a picture that does not load', async () => {
    await start();
    await pass(600);
    await pass(1100);
    await pass(500);
    expect(splash()).toBe(false);
  });
});

describe('in the open vault', () => {
  /** Only what is on the keypad itself, not the tab bar below it. */
  const key = (label: string) =>
    act(async () =>
      app.root
        .findByType(Keypad)
        .findAll(
          node =>
            node.props.accessibilityLabel === label &&
            typeof node.props.onPress === 'function',
        )[0]
        .props.onPress(),
    );

  beforeEach(async () => {
    await start();
    await loadPictures();
    await act(async () => app.root.findByType(Splash).props.onDone());
    await pass(100);
    await act(async () => numberAccess.toggleListening());
  });

  test('tabs switch by voice from any screen, and it keeps listening', async () => {
    for (const [said, name] of [
      ['info', 'Info'],
      ['nearby', 'Nearby'],
      ['SOS', 'Emergency'],
      ['vault', 'Documents'],
      ['home', 'Home'],
    ]) {
      await act(async () => numberAccess.submitSpoken(said));
      await pass(1900);
      expect(screen()).toBe(name);
      expect(numberAccess.store.getState().listening).toBe(true);
    }
  });

  test.each([
    ['Info', 'Info'],
    ['Nearby', 'Nearby'],
    ['SOS', 'Emergency'],
    ['Vault', 'Documents'],
  ])('the keypad alone reaches %s', async (label, name) => {
    await act(async () => numberAccess.toggleKeypad());
    await key('Number 10'); // An empty Home has ten numbers, so this comes first.
    await key('More');
    await key(label);
    await pass(1900);
    expect(screen()).toBe(name);
  });

  test('the keypad reaches numbers after the ninth', async () => {
    await act(async () => numberAccess.submitSpoken('nearby'));
    await pass(1900);
    await act(async () =>
      place.listeners.forEach(tell =>
        tell({
          latitude: 23.05,
          longitude: 72.55,
          accuracy: 8,
          time: Date.now(),
        }),
      ),
    );
    await pass(100);
    await act(async () => numberAccess.submitSpoken('more places'));
    await pass(1900);
    const { targets } = numberAccess.store.getState();
    expect(targets.length).toBeGreaterThan(9);
    await act(async () => numberAccess.toggleKeypad());
    await key(`Numbers 10 to ${targets.length}`);
    await key('10');
    expect(numberAccess.store.getState().pending).toMatchObject({
      num: '10',
      label: targets[9].label,
    });
  });
});
