/**
 * @format
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import React from 'react';
import { Image } from 'react-native';
import ReactTestRenderer, {
  type ReactTestInstance,
  type ReactTestRenderer as Renderer,
} from 'react-test-renderer';
import App from '../DemoApp';
import { BottomChrome } from '../src/components/BottomChrome';
import { NumberBadge } from '../src/components/NumberBadge';
import { Splash } from '../src/components/Splash';
import { categories } from '../src/data/vault';
import { goBack, navigationRef, open } from '../src/navigation/navigate';
import { Keypad } from '../src/number-access/ui/Keypad';
import { speechEngine } from '../src/native/speechEngine';
import { categoryIcons } from '../src/screens/home/categoryIcons';
import { aadhaar } from '../src/services/aadhaar';
import { sms } from '../src/services/sms';
import { documentSources } from '../src/services/sources';
import { setNearFilter, setSearch, useAppStore } from '../src/store/appStore';
import { rememberSetupFinished } from '../src/store/setup';
import { numberAccess } from '../src/navigation/numberAccess';

const { act } = ReactTestRenderer;
let app: Renderer;

const loadSplashPictures = () =>
  act(async () =>
    app.root.findAllByType(Image).forEach(i => i.props.onLoadEnd()),
  );

async function launch() {
  await act(async () => {
    app = ReactTestRenderer.create(<App />);
  });
  await loadSplashPictures();
}

beforeEach(async () => {
  jest.useFakeTimers();
  jest.spyOn(speechEngine, 'start').mockResolvedValue();
  await launch();
  await act(async () => open({ name: 'Home' }));
});

afterEach(async () => {
  await act(async () => numberAccess.close());
  await act(async () => app.unmount());
  useAppStore.setState(useAppStore.getInitialState());
  await AsyncStorage.clear();
  jest.useRealTimers();
});

const badges = () =>
  app.root.findAllByType(NumberBadge).map((b: ReactTestInstance) => b.props.n);

it('hides every badge until listening, then numbers Home 1–9', async () => {
  expect(badges().filter(n => n !== null)).toEqual([]);
  await act(async () => numberAccess.toggleListening());
  expect(badges()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
});

it('has an icon for every category', () => {
  expect(Object.keys(categoryIcons)).toEqual(categories.map(c => c.id));
});

it('opens a category by number after the read-back, and 0 returns', async () => {
  await act(async () => numberAccess.toggleListening());
  await act(async () => numberAccess.submit(4));
  expect(navigationRef.getCurrentRoute()?.name).toBe('Home');

  await act(async () => jest.advanceTimersByTime(1900));
  expect(navigationRef.getCurrentRoute()).toMatchObject({
    name: 'Category',
    params: { catId: 'vehicle' },
  });
  expect(numberAccess.store.getState().listening).toBe(true);
  expect(badges()).toContain(4);

  await act(async () => numberAccess.submit(0));
  await act(async () => jest.advanceTimersByTime(1900));
  expect(navigationRef.getCurrentRoute()?.name).toBe('Home');
});

it('renumbers search results, and 0 clears the search', async () => {
  await act(async () => numberAccess.toggleListening());
  await act(async () => setSearch('parivahan'));
  expect(badges()).toEqual([1, 2, 3, 4]);
  expect(numberAccess.store.getState().targets.map(t => t.label)).toEqual([
    'Driving Licence',
    'Vehicle RC — GJ 01 KX 7742',
    'PUC certificate',
    'Emergency profile',
  ]);

  await act(async () => numberAccess.submit(0));
  await act(async () => jest.advanceTimersByTime(1900));
  expect(numberAccess.store.getState().targets).toHaveLength(9);
});

it('returns from a found document to the same results', async () => {
  await act(async () => setSearch('parivahan'));
  await act(async () => numberAccess.submit(2));
  await act(async () => jest.advanceTimersByTime(1900));
  expect(navigationRef.getCurrentRoute()).toMatchObject({
    name: 'Document',
    params: { docId: 'rc' },
  });
  await act(async () => goBack());
  expect(navigationRef.getCurrentRoute()?.name).toBe('Home');
  expect(numberAccess.store.getState().targets).toHaveLength(4);
});

it('opens a category document by number and returns to the category', async () => {
  await act(async () =>
    open({ name: 'Category', params: { catId: 'vehicle' } }),
  );
  expect(numberAccess.store.getState().targets.map(t => t.id)).toEqual([
    'dl',
    'rc',
    'motorins',
    'puc',
  ]);
  await act(async () => numberAccess.submit('insurance'));
  await act(async () => jest.advanceTimersByTime(1900));
  expect(navigationRef.getCurrentRoute()).toMatchObject({
    name: 'Document',
    params: { docId: 'motorins', fromCat: 'vehicle' },
  });
  await act(async () => goBack());
  expect(navigationRef.getCurrentRoute()).toMatchObject({
    name: 'Category',
    params: { catId: 'vehicle' },
  });
});

it.each([
  [1, 'OPENING', 'Opening viewer'],
  ['share', 'CONFIRM SHARE', 'Share sheet — consent required'],
  ['three', 'SAVING', 'Demo: no file was saved'],
])(
  'runs document action %p after its read-back',
  async (said, kicker, toast) => {
    await act(async () => open({ name: 'Document', params: { docId: 'dl' } }));
    const shown = () => app.root.findAll(node => node.props.children === toast);

    await act(async () => numberAccess.submit(said));
    expect(numberAccess.store.getState().pending?.kicker).toBe(kicker);
    expect(useAppStore.getState().toast).toBeNull();

    await act(async () => jest.advanceTimersByTime(1900));
    expect(shown()).not.toHaveLength(0);
    await act(async () => jest.advanceTimersByTime(2200));
    expect(shown()).toHaveLength(0);
  },
);

const shows = (text: string) =>
  app.root.findAll(node => node.props.children === text).length > 0;

it('updates the offline row of the saved document only', async () => {
  jest.setSystemTime(new Date(2026, 8, 5));
  await act(async () => open({ name: 'Document', params: { docId: 'voter' } }));
  expect(shows('Not saved')).toBe(true);
  await act(async () => numberAccess.submit(3));
  await act(async () => jest.advanceTimersByTime(1900));
  expect(shows('Saved 05 Sep (demo)')).toBe(true);

  await act(async () => open({ name: 'Document', params: { docId: 'puc' } }));
  expect(shows('Not saved')).toBe(true);
});

describe('emergency', () => {
  beforeEach(async () => {
    await act(async () => open({ name: 'Emergency' }));
  });
  afterEach(() => jest.restoreAllMocks());

  it('numbers contacts, services, then send', () => {
    const { targets } = numberAccess.store.getState();
    expect(targets.map(t => t.label)).toEqual([
      'Meera Sharma',
      'Suresh Sharma',
      'Dr. Anjali Rao',
      'Ambulance 108',
      'Police 100',
      'Fire 101',
      'Send location + details',
    ]);
  });

  it('sends the location and all five lines to every contact', async () => {
    const send = jest.spyOn(sms, 'send');
    await act(async () => numberAccess.submit(7));
    await act(async () => jest.advanceTimersByTime(1900));
    expect(send).not.toHaveBeenCalled();
    expect(shows('SENDING — ARE YOU SURE?')).toBe(true);
    await act(async () => numberAccess.submitSpoken('yes'));

    expect(send).toHaveBeenCalledTimes(1);
    const [recipients, message] = send.mock.calls[0];
    expect(recipients).toHaveLength(3);
    expect(message).toContain('23.0480° N, 72.5450° E');
    expect(message.split('\n')).toHaveLength(8);
    expect(shows('Demo: nothing was sent')).toBe(true);
  });

  it('never claims success when sending fails', async () => {
    jest.spyOn(sms, 'send').mockRejectedValue(new Error('no signal'));
    await act(async () => numberAccess.submit(7));
    await act(async () => numberAccess.sayYes());
    expect(shows('Demo: nothing was sent')).toBe(false);
    expect(shows('Not sent — call a contact instead')).toBe(true);
  });

  it('cancelling sends nothing', async () => {
    const send = jest.spyOn(sms, 'send');
    await act(async () => numberAccess.submit('send'));
    await act(async () => numberAccess.cancel());
    await act(async () => jest.advanceTimersByTime(5000));
    expect(send).not.toHaveBeenCalled();
  });
});

it('masks My information, then reveals and hides one group by voice', async () => {
  await act(async () => open({ name: 'Info' }));
  const { targets } = numberAccess.store.getState();
  expect(targets.map(t => t.label)).toEqual([
    'Important dates',
    'Identification',
    'Insurance',
    'Vehicle',
    'Financial references',
    'Link DigiLocker',
    'Link Google Drive',
    'Link Parivahan',
  ]);
  expect(shows('GJ 01 KX 7742')).toBe(false);
  expect(shows('14 FEB')).toBe(false);

  await act(async () => numberAccess.submit('vehicle'));
  expect(numberAccess.store.getState().pending?.kicker).toBe('REVEALING');
  await act(async () => jest.advanceTimersByTime(1900));
  expect(shows('GJ 01 KX 7742')).toBe(true);
  expect(shows('14 FEB')).toBe(false);

  await act(async () => numberAccess.submit(4));
  expect(numberAccess.store.getState().pending?.kicker).toBe('HIDING');
  await act(async () => jest.advanceTimersByTime(1900));
  expect(shows('GJ 01 KX 7742')).toBe(false);
});

it('counts the real records and hides them again on leaving', async () => {
  await act(async () => open({ name: 'Info' }));
  expect(shows('15 records · tap a number to reveal')).toBe(true);
  await act(async () => numberAccess.submit(1));
  await act(async () => jest.advanceTimersByTime(1900));
  expect(shows('14 FEB')).toBe(true);

  await act(async () => open({ name: 'Emergency' }));
  await act(async () => open({ name: 'Info' }));
  expect(shows('14 FEB')).toBe(false);
});

describe('connected sources on My information', () => {
  const linked = () => useAppStore.getState().linked;
  const pass = () => act(async () => jest.advanceTimersByTime(1900));

  beforeEach(async () => {
    await act(async () => open({ name: 'Info' }));
  });
  afterEach(() => jest.restoreAllMocks());

  it('links by number and unlinks by name', async () => {
    expect(shows('No source linked yet')).toBe(true);
    await act(async () => numberAccess.submit(7));
    expect(numberAccess.store.getState().pending).toMatchObject({
      kicker: 'LINKING',
      label: 'Link Google Drive',
    });
    expect(linked().drive).toBe(false);
    await pass();
    expect(linked().drive).toBe(true);
    expect(shows('1 source(s) linked · Demo: no account is connected')).toBe(
      true,
    );

    await act(async () => numberAccess.submitSpoken('google drive'));
    expect(numberAccess.store.getState().pending?.kicker).toBe('UNLINKING');
    await pass();
    expect(linked().drive).toBe(false);
  });

  it('never unlinks when asked to link', async () => {
    await act(async () => numberAccess.submitSpoken('link digi locker'));
    // Tapped while the spoken command is still waiting.
    await act(async () =>
      app.root
        .findAll(
          node =>
            node.props.accessibilityLabel === 'Link DigiLocker' &&
            typeof node.props.onPress === 'function',
        )[0]
        .props.onPress(),
    );
    expect(linked().digilocker).toBe(true);
    await pass();
    expect(linked().digilocker).toBe(true);

    await act(async () => numberAccess.submitSpoken('link digilocker'));
    expect(numberAccess.store.getState().pending).toBeNull();
  });

  it('says so when linking fails', async () => {
    jest
      .spyOn(documentSources.parivahan, 'link')
      .mockRejectedValue(new Error());
    await act(async () => numberAccess.submit(8));
    await pass();
    expect(linked().parivahan).toBe(false);
    expect(shows('Could not link Parivahan')).toBe(true);
  });

  it('remembers what was linked after the app is closed', async () => {
    await act(async () => numberAccess.submit(6));
    await pass();
    await act(async () => app.unmount());
    useAppStore.setState(useAppStore.getInitialState());
    await launch();
    expect(linked()).toEqual({
      digilocker: true,
      drive: false,
      parivahan: false,
    });
  });
});

describe('nearby', () => {
  const labels = () =>
    numberAccess.store.getState().targets.map(t => `${t.n} ${t.label}`);

  beforeEach(async () => {
    await act(async () => open({ name: 'Nearby' }));
  });

  it('renumbers places when the filter changes', async () => {
    expect(labels()).toHaveLength(6);
    expect(labels()[3]).toBe('4 Red Cross Blood Bank');
    await act(async () => setNearFilter('BLOOD BANK'));
    expect(labels()).toEqual(['1 Red Cross Blood Bank']);
  });

  it('drops a pending route when the filter changes', async () => {
    await act(async () => numberAccess.submit(4));
    await act(async () => setNearFilter('POLICE'));
    await act(async () => jest.advanceTimersByTime(5000));
    expect(navigationRef.getCurrentRoute()?.name).toBe('Nearby');
  });

  it('opens a route by number and comes back to the same filter', async () => {
    await act(async () => setNearFilter('PHARMACY'));
    await act(async () => numberAccess.submit(1));
    expect(numberAccess.store.getState().pending?.kicker).toBe('ROUTE TO');
    await act(async () => jest.advanceTimersByTime(1900));
    expect(navigationRef.getCurrentRoute()).toMatchObject({
      name: 'Route',
      params: { placeId: 'apollo' },
    });
    await act(async () => goBack());
    expect(labels()).toEqual(['1 Apollo Pharmacy']);
  });

  it('filters by voice after a read-back, without numbering filters', async () => {
    await act(async () => numberAccess.submit('Pharmacy'));
    expect(numberAccess.store.getState().pending).toMatchObject({
      num: '·',
      kicker: 'SHOWING',
      label: 'Pharmacy only',
    });
    expect(labels()).toHaveLength(6);
    await act(async () => jest.advanceTimersByTime(1900));
    expect(labels()).toEqual(['1 Apollo Pharmacy']);

    await act(async () => numberAccess.submit('all'));
    await act(async () => jest.advanceTimersByTime(1900));
    expect(labels()).toHaveLength(6);

    // Filter names mean nothing on other screens.
    await act(async () => open({ name: 'Home' }));
    await act(async () => numberAccess.submit('pharmacy'));
    expect(numberAccess.store.getState().pending).toBeNull();
  });
});

describe('by keypad alone', () => {
  /** Only what is on the keypad itself, not the tab bar below it. */
  const key = async (label: string) => {
    await act(async () =>
      app.root
        .findByType(Keypad)
        .findAll(
          node =>
            node.props.accessibilityLabel === label &&
            typeof node.props.onPress === 'function',
        )[0]
        .props.onPress(),
    );
  };
  const run = () => act(async () => jest.advanceTimersByTime(1900));
  const openKeypad = () => act(async () => numberAccess.toggleKeypad());

  beforeEach(async () => {
    await act(async () => numberAccess.toggleListening());
    await openKeypad();
  });

  it.each([
    ['Home', 'Home'],
    ['Vault', 'Category'],
    ['Info', 'Info'],
    ['SOS', 'Emergency'],
    ['Nearby', 'Nearby'],
  ])('reaches the %s tab', async (label, screen) => {
    await key('More');
    await key(label);
    await run();
    expect(navigationRef.getCurrentRoute()?.name).toBe(screen);
  });

  it('chooses a nearby filter', async () => {
    await act(async () => open({ name: 'Nearby' }));
    await openKeypad();
    await key('More');
    await key('Pharmacy only');
    await run();
    expect(numberAccess.store.getState().targets.map(t => t.id)).toEqual([
      'apollo',
    ]);
    // The next time, it starts from the digits again.
    await openKeypad();
    await key('1');
    await run();
    expect(navigationRef.getCurrentRoute()?.params).toEqual({
      placeId: 'apollo',
    });
  });

  it('opens a search result after the ninth', async () => {
    await act(async () => setSearch('a'));
    const { targets } = numberAccess.store.getState();
    expect(targets.length).toBeGreaterThan(10);
    await key(`Numbers 10 to ${targets.length}`);
    await key('10');
    expect(numberAccess.store.getState().pending).toMatchObject({
      num: '10',
      label: targets[9].label,
    });
    await run();
    expect(navigationRef.getCurrentRoute()?.name).toBe('Document');
  });

  it('goes back to the digits when a search shortens the list', async () => {
    await act(async () => setSearch('a'));
    await key(`Numbers 10 to ${numberAccess.store.getState().targets.length}`);
    await act(async () => setSearch('parivahan'));
    await key('2');
    expect(numberAccess.store.getState().pending?.num).toBe('2');
  });
});

it('says that the nearby map is only a sample', async () => {
  await act(async () => open({ name: 'Nearby' }));
  expect(shows('AHMEDABAD WEST · Demo: no map is downloaded')).toBe(true);
  expect(shows('SAMPLE MAP')).toBe(true);
});

it('shows a route and runs both of its actions by number', async () => {
  const note = 'Demo: these are sample directions.';
  await act(async () =>
    open({ name: 'Route', params: { placeId: 'vastrapur' } }),
  );
  expect(shows('West on Judges Bungalow Road')).toBe(true);
  expect(shows(note)).toBe(true);
  expect(shows('SAMPLE')).toBe(true);

  await act(async () => numberAccess.submit(1));
  await act(async () => jest.advanceTimersByTime(1900));
  expect(shows('Demo: navigation did not start')).toBe(true);
  expect(shows(note)).toBe(false);

  await act(async () => numberAccess.submit('call'));
  await act(async () => jest.advanceTimersByTime(1900));
  expect(shows('Demo: 100 was not called')).toBe(false);
  await act(async () => numberAccess.submitSpoken('yes'));
  expect(shows('Demo: 100 was not called')).toBe(true);
  await act(async () => jest.advanceTimersByTime(2200));
  expect(shows(note)).toBe(true);
});

describe('onboarding', () => {
  const press = (label: string) =>
    act(async () =>
      app.root
        .findAll(
          node =>
            node.props.accessibilityLabel === label &&
            typeof node.props.onPress === 'function',
        )[0]
        .props.onPress(),
    );
  const hasChrome = () => app.root.findAllByType(BottomChrome).length > 0;

  beforeEach(async () => {
    await act(async () => open({ name: 'Onboarding' }));
  });
  afterEach(() => jest.restoreAllMocks());

  it('runs three steps without the chrome, then opens Home for good', async () => {
    expect(shows('SETUP 1 OF 3')).toBe(true);
    expect(hasChrome()).toBe(false);
    await press('SEND OTP');

    expect(shows('9 ISSUED DOCUMENTS · AADHAAR OTP')).toBe(true);
    expect(shows('6 SCANS IN /DOCUMENTS')).toBe(true);
    await press('CONTINUE');
    await press('OPEN MY VAULT');

    expect(navigationRef.getCurrentRoute()?.name).toBe('Home');
    expect(navigationRef.canGoBack()).toBe(false);
    expect(hasChrome()).toBe(true);
  });

  it('links and unlinks sources', async () => {
    await press('Use mobile number instead');
    expect(shows('No source linked yet — you can add them later')).toBe(true);
    await press('Link DigiLocker');
    await press('Link Google Drive');
    expect(shows('2 source(s) linked · Demo: no account is connected')).toBe(
      true,
    );
    await press('DigiLocker linked. Unlink');
    expect(shows('1 source(s) linked · Demo: no account is connected')).toBe(
      true,
    );
  });

  it('stays put and says so when a service fails', async () => {
    jest.spyOn(aadhaar, 'requestOtp').mockRejectedValue(new Error());
    await press('SEND OTP');
    expect(shows('SETUP 1 OF 3')).toBe(true);
    expect(shows('Could not send the OTP — try again')).toBe(true);

    await press('Use mobile number instead');
    jest.spyOn(documentSources.drive, 'link').mockRejectedValue(new Error());
    await press('Link Google Drive');
    expect(useAppStore.getState().linked.drive).toBe(false);
    expect(shows('Could not link Google Drive')).toBe(true);
  });
});

it('switches tabs by voice from any screen and stays in voice mode', async () => {
  await act(async () => numberAccess.toggleListening());
  for (const [said, name] of [
    ['info', 'Info'],
    ['nearby', 'Nearby'],
    ['SOS', 'Emergency'],
    ['vault', 'Category'],
    ['home', 'Home'],
  ]) {
    await act(async () => numberAccess.submitSpoken(said));
    await act(async () => jest.advanceTimersByTime(1900));
    expect(navigationRef.getCurrentRoute()?.name).toBe(name);
    expect(numberAccess.store.getState().listening).toBe(true);
  }
  const tab = app.root.find(
    n =>
      n.props.accessibilityRole === 'tab' &&
      typeof n.props.onPress === 'function' &&
      n.findAllByProps({ children: 'Info' }).length > 0,
  );
  await act(async () => tab.props.onPress());
  expect(navigationRef.getCurrentRoute()?.name).toBe('Info');
  expect(numberAccess.store.getState().listening).toBe(true);
});

it('shows setup only until it has been finished once', async () => {
  const relaunch = async () => {
    await act(async () => app.unmount());
    await launch();
  };
  await relaunch();
  expect(shows('SETUP 1 OF 3')).toBe(true);
  await act(async () => rememberSetupFinished());
  await relaunch();
  expect(shows('SETUP 1 OF 3')).toBe(false);
  expect(navigationRef.getCurrentRoute()?.name).toBe('Home');
});

describe('splash', () => {
  const showing = () => app.root.findAllByType(Splash).length > 0;
  const pass = (ms: number) =>
    act(async () => {
      jest.advanceTimersByTime(ms);
    });

  it('draws, opens by itself and leaves the app behind it', async () => {
    expect(showing()).toBe(true);
    await pass(900);
    expect(showing()).toBe(true);
    await pass(200);
    await pass(600);
    expect(showing()).toBe(false);
    expect(navigationRef.getCurrentRoute()?.name).toBe('Home');
  });

  it('opens straight away when tapped', async () => {
    await act(async () =>
      app.root
        .findAll(
          n =>
            n.props.accessibilityLabel === 'Vault is opening. Skip' &&
            typeof n.props.onPress === 'function',
        )[0]
        .props.onPress(),
    );
    await pass(500);
    expect(showing()).toBe(false);
  });

  it('opens the app even if its picture never loads', async () => {
    await act(async () => app.unmount());
    await act(async () => {
      app = ReactTestRenderer.create(<App />);
    });
    await pass(400);
    expect(shows('SETUP 1 OF 3')).toBe(false);
    await pass(200);
    expect(shows('SETUP 1 OF 3')).toBe(true);
    await pass(1100);
    await pass(500);
    expect(showing()).toBe(false);
  });
});
