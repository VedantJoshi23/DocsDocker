/** The voice that Oritra speaks with, and what it listens for. */
import * as sqlite from '@op-engineering/op-sqlite';
import React from 'react';
import { AppState, Image, Platform } from 'react-native';
import * as keychain from 'react-native-keychain';
import ReactTestRenderer, {
  type ReactTestRenderer as Renderer,
} from 'react-test-renderer';
import App from '../App';
import { Choice } from '../src/components/Choice';
import { Splash } from '../src/components/Splash';
import { closeVault, useLock } from '../src/lock/lockStore';
import native from '../src/native/NativeVaultSpeech';
import {
  keepHearing,
  loadHearing,
  ownWords,
  useHearing,
} from '../src/vault/hearing';
import { goBack, navigation, open } from '../src/vault/navigate';
import { numberAccess, sayAloud } from '../src/vault/voice';

const mockPhone = {
  names: [] as string[],
  chosen: '',
  rate: 1,
  /** Ends what is being said, one entry for each. */
  saying: [] as (() => void)[],
};

jest.mock('../src/native/NativeVaultSpeech', () => ({
  __esModule: true,
  default: {
    requestPermission: async () => true,
    onHeard: () => ({ remove() {} }),
    onEnded: () => ({ remove() {} }),
    startListening: jest.fn(async () => {}),
    stopListening: jest.fn(),
    speak: jest.fn(
      () => new Promise<void>(resolve => mockPhone.saying.push(resolve)),
    ),
    stopSpeaking: jest.fn(() => mockPhone.saying.forEach(end => end())),
    voices: jest.fn(async () => ({
      names: mockPhone.names,
      chosen: mockPhone.chosen,
      rate: mockPhone.rate,
    })),
    chooseVoice: jest.fn(),
    downloadVoices: jest.fn(async () => {}),
  },
}));

const { act } = ReactTestRenderer;
const speech = jest.mocked(native!);
const spoken = () => speech.speak.mock.calls.map(([text]) => text);
const paused = () => numberAccess.store.getState().paused;

const usual = Platform.OS;
let app: Renderer;
let appState: ((state: 'active' | 'background') => void)[];
const pass = (ms: number) => act(async () => jest.advanceTimersByTime(ms));
const shows = (text: string) => JSON.stringify(app.toJSON()).includes(text);
const press = (label: string) =>
  act(async () =>
    app.root
      .findAll(
        n => n.props.label === label && typeof n.props.onPress === 'function',
      )
      .at(-1)!
      .props.onPress(),
  );
const selected = () =>
  app.root
    .findAllByType(Choice)
    .filter(choice => choice.props.selected)
    .map(choice => choice.props.label);
const show = async () => {
  await act(async () => open({ name: 'Voice' }));
  await pass(100);
};

beforeEach(async () => {
  jest.useFakeTimers();
  Platform.OS = 'android';
  Object.assign(mockPhone, {
    names: ['en-in-x-ena-local', 'en-in-x-enc-local'],
    chosen: 'en-in-x-ena-local',
    rate: 1,
    saying: [],
  });
  Object.values(speech).forEach(f => jest.isMockFunction(f) && f.mockClear());
  Object.assign((keychain as unknown as { phone: object }).phone, {
    saved: { username: 'vault', password: 'ab'.repeat(32) },
    error: null,
    others: {},
  });
  (
    sqlite as unknown as { phone: { files: Map<string, unknown> } }
  ).phone.files.clear();
  appState = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((
    _: string,
    tell: (state: 'active' | 'background') => void,
  ) => {
    appState.push(tell);
    return { remove: () => appState.splice(appState.indexOf(tell), 1) };
  }) as never);
  await act(async () => {
    app = ReactTestRenderer.create(<App />);
  });
  await act(async () =>
    app.root.findAllByType(Image).forEach(i => i.props.onLoadEnd?.()),
  );
  await act(async () => app.root.findByType(Splash).props.onDone());
  await pass(100);
});

afterEach(async () => {
  await act(async () => {
    mockPhone.saying.forEach(end => end());
    numberAccess.close();
  });
  await act(async () => app.unmount());
  closeVault();
  useLock.setState(useLock.getInitialState(), true);
  Platform.OS = usual;
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('voices have numbers for names, and choosing one lets it be heard', async () => {
  await show();
  expect(selected()).toEqual(['Voice 1', 'Normal']);
  expect(shows('en-in')).toBe(false);

  await press('Voice 2');
  expect(speech.chooseVoice).toHaveBeenLastCalledWith('en-in-x-enc-local', 1);
  expect(selected()).toEqual(['Voice 2', 'Normal']);
  expect(spoken()).toEqual([expect.stringMatching(/^This is voice 2\. /)]);
});

test('the speed is kept together with the voice', async () => {
  await show();
  await press('Voice 2');
  await press('Slower');
  expect(speech.chooseVoice).toHaveBeenLastCalledWith(
    'en-in-x-enc-local',
    0.85,
  );
  expect(selected()).toEqual(['Voice 2', 'Slower']);
});

test('another voice takes over at once, and Oritra never hears itself', async () => {
  await show();
  await press('Voice 1');
  await press('Voice 2');
  expect(spoken()).toHaveLength(2);
  expect(paused()).toBe(true);

  await act(async () => mockPhone.saying[0]());
  expect(paused()).toBe(true); // The second one is still speaking.
  expect(sayAloud('Turn left.')).toBe(false);

  await act(async () => mockPhone.saying[1]());
  expect(paused()).toBe(false);
});

test('a voice can be chosen by speaking, after the usual read-back', async () => {
  await act(async () => numberAccess.toggleListening());
  await act(async () => numberAccess.submitSpoken('voice'));
  await act(async () => mockPhone.saying.forEach(end => end()));
  await pass(6000);
  expect(navigation.getCurrentRoute()?.name).toBe('Voice');

  await act(async () => numberAccess.submitSpoken('voice 2'));
  await act(async () => mockPhone.saying.forEach(end => end()));
  await pass(6000);
  expect(speech.chooseVoice).toHaveBeenLastCalledWith('en-in-x-enc-local', 1);
  expect(spoken().at(-1)).toMatch(/^This is voice 2\. /);
});

test('leaving the screen ends the sample', async () => {
  await show();
  await press('LISTEN');
  speech.stopSpeaking.mockClear();
  await act(async () => goBack());
  await pass(500);
  expect(speech.stopSpeaking).toHaveBeenCalled();
  expect(paused()).toBe(false);
});

test('a phone without voices is told how to get them, and they show up', async () => {
  Object.assign(mockPhone, { names: [], chosen: '' });
  await show();
  expect(shows('no Indian English voice')).toBe(true);
  await press('DOWNLOAD VOICES');
  expect(speech.downloadVoices).toHaveBeenCalled();

  Object.assign(mockPhone, {
    names: ['en-in-x-ena-local'],
    chosen: 'en-in-x-ena-local',
  });
  await act(async () => [...appState].forEach(tell => tell('active')));
  await pass(100);
  expect(selected()).toEqual(['Voice 1', 'Normal']);
});

test('it says so if the page for downloading does not open', async () => {
  speech.downloadVoices.mockRejectedValueOnce(new Error('no page'));
  await show();
  await press('DOWNLOAD VOICES');
  expect(shows('That page did not open')).toBe(true);
});

test('if the phone cannot be asked, the screen still opens', async () => {
  speech.voices.mockRejectedValueOnce(new Error('no answer'));
  await show();
  expect(shows('no Indian English voice')).toBe(true);
  expect(selected()).toEqual(['Normal']);
});

describe('in noisy places', () => {
  const type = (label: string, text: string) =>
    act(async () =>
      app.root
        .find(n => n.props.label === label && n.props.onChangeText)
        .props.onChangeText(text),
    );
  const state = () => numberAccess.store.getState();
  const finishSpeaking = async () => {
    await act(async () => mockPhone.saying.forEach(end => end()));
    await pass(3000);
  };
  const saveWords = async () => {
    await act(async () => open({ name: 'Hearing' }));
    await pass(100);
    await type('Instead of “yes”', 'mango tree');
    await type('Instead of “no” and “cancel”', 'blue river');
    await press('SAVE MY WORDS');
    await pass(100);
  };

  const forget = () =>
    act(async () => useHearing.setState({ nameFirst: false, own: null }, true));
  afterEach(forget);

  test('own words are saved, tried out, and can be given up', async () => {
    await saveWords();
    expect(ownWords()).toEqual({
      yes: 'mango tree',
      no: 'blue river',
      usualToo: false,
    });

    await press('TRY MY WORDS');
    expect(spoken().at(-1)).toBe('Try my words? Say your words to try.');
    await finishSpeaking();
    expect(state().awaitingYes).toBe(true);
    expect(shows('Say “mango tree” or “blue river”')).toBe(true);
    await act(async () => numberAccess.submitSpoken('yes'));
    expect(shows('Your words work')).toBe(false);
    await act(async () => numberAccess.submitSpoken('mango tree'));
    expect(shows('Your words work')).toBe(true);

    await press('GO BACK TO YES AND NO');
    expect(ownWords()).toBeNull();
  });

  test('words that anyone could say by chance are not taken', async () => {
    await act(async () => open({ name: 'Hearing' }));
    await pass(100);
    await type('Instead of “yes”', 'ok');
    await type('Instead of “no” and “cancel”', 'blue river');
    await press('SAVE MY WORDS');
    expect(shows('two or three words')).toBe(true);
    expect(ownWords()).toBeNull();
  });

  test('the choices are back after a restart, before the vault opens', async () => {
    await saveWords();
    await press('Only after “Oritra”');
    await pass(100);
    await forget();
    await act(async () => loadHearing());
    expect(useHearing.getState()).toMatchObject({
      nameFirst: true,
      own: { yes: 'mango tree' },
    });
  });

  test('nothing changes if they cannot be kept', async () => {
    jest
      .mocked(keychain.setGenericPassword)
      .mockRejectedValueOnce(new Error('full'));
    await saveWords();
    expect(ownWords()).toBeNull();
    expect(shows('Nothing was changed')).toBe(true);
  });

  test('the name comes first everywhere but on the emergency page', async () => {
    await act(async () => keepHearing({ nameFirst: true }));
    await act(async () => numberAccess.toggleListening());
    await act(async () => numberAccess.submitSpoken('info'));
    expect(state().pending).toBeNull();
    expect(shows('VAULT')).toBe(true);
    await act(async () => numberAccess.submitSpoken('vault info'));
    expect(state().pending?.label).toBe('Info');
    await act(async () => numberAccess.cancel());

    await act(async () => open({ name: 'Emergency' }));
    await pass(100);
    await act(async () => numberAccess.submitSpoken('info'));
    expect(state().pending?.label).toBe('Info');
  });

  test('“close” ends listening', async () => {
    await act(async () => numberAccess.toggleListening());
    await act(async () => numberAccess.submitSpoken('keypad'));
    expect(state()).toMatchObject({ keypad: true, listening: true });
    await act(async () => numberAccess.submitSpoken('close'));
    expect(state().listening).toBe(false);
  });
});
