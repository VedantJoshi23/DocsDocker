/** The map, the way to a place and the spoken directions. Positions are made up. */
import * as maplibre from '@maplibre/maplibre-react-native';
import * as sqlite from '@op-engineering/op-sqlite';
import React from 'react';
import { Image, Linking, Platform } from 'react-native';
import * as keychain from 'react-native-keychain';
import ReactTestRenderer, {
  type ReactTestRenderer as Renderer,
} from 'react-test-renderer';
import App from '../App';
import { Splash } from '../src/components/Splash';
import { useCards } from '../src/emergency/card';
import { usePosition } from '../src/emergency/position';
import { closeVault, useLock } from '../src/lock/lockStore';
import { offset, type Point } from '../src/map/geo';
import help, * as nativeHelp from '../src/native/NativeVaultHelp';
import routes, * as nativeRoutes from '../src/native/NativeVaultRoutes';
import { speechEngine } from '../src/native/speechEngine';
import { navigation, open } from '../src/vault/navigate';
import { usePlaces } from '../src/vault/places';
import { numberAccess } from '../src/vault/voice';

const { act } = ReactTestRenderer;
const place = (
  nativeHelp as unknown as {
    phone: {
      state: string;
      listeners: Set<(fix: nativeHelp.Fix) => void>;
    };
  }
).phone;
const planner = (
  nativeRoutes as unknown as {
    phone: { answer: string | null; error: string | null };
  }
).phone;
const disk = (sqlite as unknown as { phone: { files: Map<string, unknown> } })
  .phone;

const camera = (
  maplibre as unknown as { phone: { zoomTo: jest.Mock; easeTo: jest.Mock } }
).phone;

const HERE = { latitude: 23.05, longitude: 72.55 };
/** `x` metres east and `y` metres north of HERE. */
const at = (x: number, y: number): Point => {
  const [ax, ay] = offset(HERE, { latitude: 24.05, longitude: 73.55 });
  return { latitude: 23.05 + y / ay, longitude: 72.55 + x / ax };
};

/** The opposite of unpackLine: what the planner does. */
function pack(points: Point[]) {
  let text = '';
  let before = [0, 0];
  for (const { latitude, longitude } of points) {
    const now = [latitude, longitude].map(n => Math.round(n * 1e6));
    now.forEach((value, i) => {
      let rest = (value - before[i]) * 2;
      rest = rest < 0 ? -rest - 1 : rest;
      while (rest >= 32) {
        text += String.fromCharCode((rest % 32) + 32 + 63);
        rest = Math.floor(rest / 32);
      }
      text += String.fromCharCode(rest + 63);
    });
    before = now;
  }
  return text;
}
const answer = (points: Point[], words: string[]) =>
  JSON.stringify({
    trip: {
      summary: { time: 240 },
      legs: [
        {
          shape: pack(points),
          maneuvers: words.map((instruction, i) => ({
            instruction,
            begin_shape_index: i,
          })),
        },
      ],
    },
  });

let app: Renderer;
let time = 0;

const wait = (ms: number) => act(async () => jest.advanceTimersByTime(ms));
const shows = (text: string) => JSON.stringify(app.toJSON()).includes(text);
const press = async (label: string) => {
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
  await act(async () => {
    found[found.length - 1].props.onPress();
  });
  await wait(100);
};
const type = (label: string, text: string) =>
  act(async () => {
    const boxes = app.root.findAll(
      node => node.props.label === label && node.props.onChangeText,
    );
    boxes[boxes.length - 1].props.onChangeText(text);
  });
const stand = async (point: Point, accuracy = 8) => {
  await act(async () =>
    place.listeners.forEach(tell =>
      tell({ ...point, accuracy, time: (time += 2000) }),
    ),
  );
  await wait(2000);
};
const listed = () =>
  numberAccess.store
    .getState()
    .targets.filter(t => t.kicker === 'ROUTE TO')
    .map(t => t.label);

async function launch() {
  await act(async () => {
    app = ReactTestRenderer.create(<App />);
  });
  await act(async () =>
    app.root.findAllByType(Image).forEach(i => i.props.onLoadEnd?.()),
  );
  await act(async () => app.root.findByType(Splash).props.onDone());
  await wait(100);
}

async function addPlace(name: string, point: Point | null) {
  await press('Nearby');
  await press('ADD A PLACE');
  await type('Name', name);
  await press('Clinic or doctor');
  await type('Phone number, if you have it', '00000 00009');
  if (point) {
    const map = app.root
      .findAllByProps({ testID: 'Map' })
      .find(m => m.props.dragPan && m.props.onRegionDidChange)!;
    const move = (userInteraction: boolean, to: Point) =>
      map.props.onRegionDidChange({
        nativeEvent: { userInteraction, center: [to.longitude, to.latitude] },
      });
    await act(async () => move(true, point));
    await act(async () => move(false, HERE));
  } else {
    await press('I am there now');
  }
  await press('SAVE');
}

/** Too far away to be among the nearest six, so it is opened directly. */
async function openOwnPlace() {
  const [{ id }] = usePlaces.getState().places;
  await act(async () => open({ name: 'Route', params: { place: id } }));
  await wait(100);
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 24, 10) });
  time = Date.now();
  jest.spyOn(speechEngine, 'start').mockResolvedValue();
  jest.spyOn(speechEngine, 'speak').mockResolvedValue();
  Object.defineProperty(globalThis, 'crypto', {
    value: {
      getRandomValues: (into: Uint8Array) =>
        into.map(() => Math.floor(Math.random() * 256)),
    },
    configurable: true,
  });
  jest.clearAllMocks();
  Object.assign(planner, { answer: null, error: null });
  Object.assign(place, { state: 'allowed' });
  place.listeners.clear();
  Object.assign((keychain as unknown as { phone: object }).phone, {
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

test('the nearest places are listed once the position is known', async () => {
  await launch();
  await press('Nearby');
  expect(shows('Finding where you are…')).toBe(true);
  expect(listed()).toEqual([]);
  await stand(HERE);
  expect(listed()).toHaveLength(6);
  const first = listed();
  // Standing still or walking a few steps must not change the numbers.
  await stand(at(40, 0));
  expect(listed()).toEqual(first);
  await press('MORE PLACES');
  expect(listed()).toHaveLength(12);
  await press('Show only: Police');
  expect(listed()).toHaveLength(6);
  expect(shows('Hospital · added by you')).toBe(false);
  expect(app.root.findAllByProps({ testID: 'Marker' }).length).toBeGreaterThan(
    6,
  );
});

test('kinds can be chosen by voice', async () => {
  await launch();
  await press('Nearby');
  await stand(HERE);
  await act(async () => numberAccess.toggleListening());
  await act(async () => numberAccess.submitSpoken('blood bank'));
  await wait(8000);
  expect(listed()).toHaveLength(6);
  expect(listed().every(name => /blood/i.test(name))).toBe(true);
});

/** The map in front. */
const bigMap = () =>
  app.root.findAll(m => m.props.testID === 'Map' && m.props.dragPan).at(-1)!;

test('the map opens large, where it can be moved and zoomed', async () => {
  await launch();
  await press('Nearby');
  await stand(HERE);
  const names = listed();
  // On the small one a finger scrolls the page.
  const [small] = app.root.findAll(m => m.props.testID === 'Map');
  expect(small.props).toMatchObject({ dragPan: false, touchZoom: false });
  // The library passes the press on a number on to the map as well.
  expect(small.props.onPress).toBeUndefined();
  await press('Large map');
  expect(navigation.getCurrentRoute()?.name).toBe('Map');
  expect(bigMap().props).toMatchObject({ dragPan: true, touchZoom: true });
  expect(listed()).toEqual(names);

  await press('Zoom in');
  expect(camera.zoomTo).toHaveBeenLastCalledWith(13, expect.anything());
  await act(async () => numberAccess.toggleListening());
  await act(async () => numberAccess.submitSpoken('zoom out'));
  await wait(8000);
  expect(camera.zoomTo).toHaveBeenLastCalledWith(11, expect.anything());
  await press('Where I am');
  expect(camera.easeTo).toHaveBeenLastCalledWith(
    expect.objectContaining({ center: [HERE.longitude, HERE.latitude] }),
  );
});

test.each(['small', 'large'])(
  'a number on the %s map opens its place, and of close ones the nearest',
  async size => {
    await launch();
    await press('Nearby');
    await stand(HERE);
    const { pins } = app.root.findAll(m => m.props.pins?.length > 1)[0].props;
    if (size === 'large') {
      await press('Large map');
    }
    const here = () => navigation.getCurrentRoute();
    /** The library tells the first marker it finds, and where the finger was. */
    const touch = async (id: string, spot: Point) => {
      const marker = app.root
        .findAll(m => m.props.testID === 'Marker' && m.props.id === id)
        .at(-1)!;
      const point = [spot.longitude * 1000, -spot.latitude * 1000];
      await act(async () => marker.props.onPress({ nativeEvent: { point } }));
      await wait(100);
    };
    const before = here()?.name;
    await touch(pins[1].id, pins[1]);
    expect(here()).toMatchObject({
      name: 'Route',
      params: { place: pins[1].id },
    });
    await press('Back');
    expect(here()?.name).toBe(before);

    // The finger is on the third number, but in the room around the first.
    await touch(pins[0].id, pins[2]);
    expect(here()).toMatchObject({
      name: 'Route',
      params: { place: pins[2].id },
    });
    await press('Back');

    // The dot for the phone lies over the first number, and then over none.
    await touch('you', pins[0]);
    expect(here()).toMatchObject({ params: { place: pins[0].id } });
    await press('Back');
    await touch('you', at(90000, 0));
    expect(here()?.name).toBe(before);
  },
);

test('looking around while driving stops the following until it is asked for', async () => {
  await launch();
  await press('Nearby');
  await stand(HERE);
  await addPlace('Dr. Test', at(1000, 0));
  planner.answer = answer([HERE, at(1000, 0)], ['Drive east.', 'There.']);
  await stand(at(1, 0));
  await openOwnPlace();
  await press('Large map');
  expect(shows('Zoom in')).toBe(true);
  expect(listed()).toEqual([]);
  await press('Back');
  await press('Start navigation');
  const following = () =>
    app.root
      .findAllByProps({ testID: 'Camera' })
      .some(c => c.props.zoom === 16.5);
  const move = (userInteraction: boolean) =>
    act(async () =>
      bigMap().props.onRegionWillChange({ nativeEvent: { userInteraction } }),
    );
  await move(false);
  expect(following()).toBe(true);
  await move(true);
  await stand(at(100, 0));
  expect(following()).toBe(false);
  await press('Follow me again');
  expect(following()).toBe(true);
});

test('far from the saved map, only own places are listed', async () => {
  await launch();
  await press('Nearby');
  await stand({ latitude: 19, longitude: 73 });
  expect(shows('You are outside it')).toBe(true);
  expect(listed()).toEqual([]);
});

test('an own place can be added where the map was moved to, and removed', async () => {
  await launch();
  await press('Nearby');
  await stand(HERE);
  await addPlace('Dr. Test', at(30, 40));
  const [saved] = usePlaces.getState().places;
  expect(saved).toMatchObject({ name: 'Dr. Test', kind: 'CLINIC', own: true });
  expect(saved.latitude).toBeCloseTo(at(30, 40).latitude, 6);
  await stand(at(1, 0));
  expect(listed()[0]).toBe('Dr. Test');
  expect(shows('added by you')).toBe(true);

  planner.answer = answer([HERE, at(30, 40)], ['Go.', 'There.']);
  await press('Dr. Test');
  await press('Change this place');
  await press('REMOVE');
  await press('YES, REMOVE IT');
  expect(usePlaces.getState().places).toEqual([]);
});

test('a place needs a name, a kind and a spot', async () => {
  await launch();
  await press('Nearby');
  await press('ADD A PLACE');
  await press('SAVE');
  expect(shows('Please fill in the name.')).toBe(true);
  await type('Name', 'Dr. Test');
  await press('SAVE');
  expect(shows('Please choose what it is.')).toBe(true);
  await press('Pharmacy');
  await press('SAVE');
  expect(shows('Please move the map')).toBe(true);
  await press('I am there now');
  expect(shows('Oritra does not know where you are yet.')).toBe(true);
  expect(usePlaces.getState().places).toEqual([]);
});

test('the way is worked out, read out turn by turn, and found again after a wrong turn', async () => {
  const end = at(1000, 500);
  await launch();
  await press('Nearby');
  await stand(HERE);
  await addPlace('Dr. Test', end);
  await stand(at(1, 0));
  planner.answer = answer(
    [HERE, at(1000, 0), end],
    ['Drive east.', 'Turn left.', 'You are there.'],
  );
  await openOwnPlace();
  expect(shows('1.5 km')).toBe(true);
  expect(shows('4 MIN')).toBe(true);
  expect(shows('Turn left.')).toBe(true);

  await press('Start navigation');
  expect(routes!.keepAwake).toHaveBeenLastCalledWith(true);
  const said = () =>
    (speechEngine.speak as jest.Mock).mock.calls.map(([text]) => text);
  for (let x = 0; x <= 960; x += 40) {
    await stand(at(x, 0));
  }
  expect(said()).toEqual([
    'Drive east.',
    'In 400 metres, turn left.',
    'Turn left.',
  ]);
  // Missed the turn.
  planner.answer = answer(
    [at(1060, 0), at(1200, 0), at(1200, 500), end],
    ['Drive on.', 'Drive north.', 'Turn left again.', 'You are there.'],
  );
  const planned = (routes!.route as jest.Mock).mock.calls.length;
  for (let x = 1060; x <= 1200; x += 35) {
    await stand(at(x, 0));
  }
  expect((routes!.route as jest.Mock).mock.calls).toHaveLength(planned + 1);
  // It is told which way the car is facing.
  expect((routes!.route as jest.Mock).mock.lastCall![2]).toBeCloseTo(90, 0);
  expect(said()).toContain('Finding a new way.');
  await stand(at(1200, 10));
  expect(said()).toContain('Drive north.');
  for (let y = 40; y <= 500; y += 40) {
    await stand(at(1200, y));
  }
  for (let x = 1160; x >= 1000; x -= 40) {
    await stand(at(x, 500));
  }
  expect(shows('You have arrived')).toBe(true);
  await press('STOP');
  expect(routes!.keepAwake).toHaveBeenLastCalledWith(false);
});

test('directions never talk over a question', async () => {
  await launch();
  await press('Nearby');
  await stand(HERE);
  await addPlace('Dr. Test', at(1000, 0));
  planner.answer = answer([HERE, at(1000, 0)], ['Drive east.', 'There.']);
  await stand(at(1, 0));
  await openOwnPlace();
  await press('Start navigation');
  (speechEngine.speak as jest.Mock).mockClear();
  await act(async () => numberAccess.toggleListening());
  await act(async () => numberAccess.submitSpoken('emergency'));
  await act(async () => numberAccess.cancel());
  await act(async () => numberAccess.submitSpoken('stop navigation'));
  const spoken = (speechEngine.speak as jest.Mock).mock.calls.length;
  await act(async () =>
    place.listeners.forEach(tell =>
      tell({ ...at(950, 0), accuracy: 8, time: (time += 2000) }),
    ),
  );
  expect((speechEngine.speak as jest.Mock).mock.calls).toHaveLength(spoken);
});

test('without a road, the other map app and the phone still work', async () => {
  const openURL = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  planner.error = 'no_route';
  await launch();
  await press('Nearby');
  await stand(HERE);
  await addPlace('Dr. (Test)', at(500, 0));
  await stand(at(1, 0));
  await press('Dr. (Test)');
  expect(shows('No road was found')).toBe(true);
  expect(shows('NAVIGATE')).toBe(false);
  await press('Open in another map app');
  expect(openURL).toHaveBeenCalledWith(
    expect.stringMatching(/^maps:\/\/\?ll=23\.05\d*,72\.55\d*&q=Dr\.%20Test$/),
  );
  jest.replaceProperty(Platform, 'OS', 'android');
  await press('Open in another map app');
  expect(openURL).toHaveBeenLastCalledWith(
    expect.stringMatching(/^geo:23\.05\d*,72\.55\d*\?q=.*\(Dr\.%20Test\)$/),
  );
  await press('Call Dr. (Test)');
  expect(help!.dial).toHaveBeenCalledWith('0000000009');
});

test('the emergency page names the nearest hospital', async () => {
  await launch();
  await press('SOS');
  await stand(HERE);
  expect(shows('Nearest hospital')).toBe(true);
  await stand({ latitude: 19, longitude: 73 });
  expect(shows('Nearest hospital')).toBe(false);
});
