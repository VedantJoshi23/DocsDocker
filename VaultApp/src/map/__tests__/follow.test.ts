import { AREA, inArea } from '../area';
import { createFollower, snap } from '../follow';
import { bearing, metresBetween } from '../geo';
import { nearest, savedPlaces } from '../places';
import { readRoute, unpackLine, type Route } from '../route';

/** 1 km east, 500 m north, 300 m east, on made-up roads. */
const M = 1 / 111_195;
const start = { latitude: 23, longitude: 72.5 };
const at = (x: number, y: number) => ({
  latitude: start.latitude + y * M,
  longitude: start.longitude + (x * M) / Math.cos((23 * Math.PI) / 180),
});
const route: Route = {
  points: [at(0, 0), at(1000, 0), at(1000, 500), at(1300, 500)],
  along: [0, 1000, 1500, 1800],
  length: 1800,
  seconds: 180,
  steps: [
    { text: 'Drive east.', speech: 'Drive east.', at: 0, length: 1000 },
    { text: 'Turn left.', speech: 'Turn left.', at: 1000, length: 500 },
    { text: 'Turn right.', speech: 'Turn right.', at: 1500, length: 300 },
    { text: 'You are there.', speech: 'You are there.', at: 1800, length: 0 },
  ],
};

function drive(speak = true) {
  const said: string[] = [];
  let offs = 0;
  let time = 0;
  const say = jest.fn((text: string) => {
    if (speak) {
      said.push(text);
    }
    return speak;
  });
  const follower = createFollower(route, { say, onOff: () => offs++ });
  return {
    said,
    say,
    offs: () => offs,
    to: (x: number, y: number, accuracy = 8) =>
      follower.at({ ...at(x, y), accuracy, time: (time += 2000) }),
  };
}

test('every turn is said once, in time', () => {
  const car = drive();
  const saidAt: Record<string, number> = {};
  const path: [number, number][] = [];
  for (let x = 0; x <= 1000; x += 20) {
    path.push([x, 3]);
  }
  for (let y = 20; y <= 500; y += 20) {
    path.push([998, y]);
  }
  for (let x = 1020; x <= 1300; x += 20) {
    path.push([x, 497]);
  }
  let last;
  for (const [x, y] of path) {
    last = car.to(x, y);
    for (const text of car.said) {
      saidAt[text] ??= last.along;
    }
  }
  expect(car.said).toEqual([
    'Drive east.',
    'In 400 metres, turn left.',
    'Turn left.',
    'Turn right.',
    'You are there.',
  ]);
  // At 36 km/h, seven seconds are 70 metres.
  expect(1000 - saidAt['Turn left.']).toBeGreaterThanOrEqual(50);
  expect(1000 - saidAt['Turn left.']).toBeLessThanOrEqual(80);
  expect(last).toMatchObject({ arrived: true, next: 3 });
  expect(car.offs()).toBe(0);
});

test('what could not be said is said a moment later', () => {
  const car = drive(false);
  car.to(0, 0);
  car.to(20, 0);
  expect(car.say).toHaveBeenCalledTimes(2);
});

test('a wrong turn asks for a new route, once', () => {
  const car = drive();
  car.to(900, 0);
  car.to(1000, 0);
  car.to(1100, 0);
  expect(car.offs()).toBe(0);
  car.to(1150, 0);
  car.to(1200, 0);
  expect(car.offs()).toBe(1);
  car.to(1300, 0);
  expect(car.offs()).toBe(1);
});

test('so does driving back the way it came', () => {
  const car = drive();
  car.to(500, 0);
  car.to(700, 0);
  for (const x of [610, 590, 570]) {
    car.to(x, 0);
  }
  expect(car.offs()).toBe(1);
});

test('one jump of the position, or a rough one, is not a wrong turn', () => {
  const car = drive();
  car.to(500, 0);
  car.to(520, 300);
  car.to(540, 0);
  for (let i = 0; i < 5; i++) {
    car.to(560, 400, 500);
  }
  expect(car.offs()).toBe(0);
  expect(car.to(580, 0).along).toBeCloseTo(580, 0);
});

test('the nearest place on the route is measured in metres', () => {
  const { along, off } = snap(route, at(400, 30));
  expect(along).toBeCloseTo(400, 0);
  expect(off).toBeCloseTo(30, 0);
});

test('distances and directions', () => {
  // From the station to the airport in Ahmedabad, in a straight line.
  const d = metresBetween(
    { latitude: 23.0263, longitude: 72.6012 },
    { latitude: 23.0772, longitude: 72.6347 },
  );
  expect(d).toBeGreaterThan(6500);
  expect(d).toBeLessThan(6700);
  expect(bearing(at(0, 0), at(0, 10))).toBeCloseTo(0);
  expect(bearing(at(0, 0), at(10, 0))).toBeCloseTo(90);
  expect(bearing(at(0, 0), at(-10, 0))).toBeCloseTo(270);
});

test("the planner's packed line and steps are read", () => {
  // The example from the format's own description, with six decimals.
  expect(unpackLine('_p~iF~ps|U_ulLnnqC_mqNvxq`@')).toEqual([
    { latitude: 3.85, longitude: -12.02 },
    { latitude: 4.07, longitude: -12.095 },
    { latitude: 4.3252, longitude: -12.6453 },
  ]);
  const read = readRoute(
    JSON.stringify({
      trip: {
        summary: { time: 60 },
        legs: [
          {
            shape: '_p~iF~ps|U_ulLnnqC_mqNvxq`@',
            maneuvers: [
              { instruction: 'Drive.', begin_shape_index: 0 },
              {
                instruction: 'Turn.',
                verbal_pre_transition_instruction: 'Turn. Then stop.',
                begin_shape_index: 1,
              },
              { instruction: 'Stop.', begin_shape_index: 2 },
            ],
          },
        ],
      },
    }),
  );
  expect(read.steps.map(s => s.speech)).toEqual([
    'Drive.',
    'Turn. Then stop.',
    'Stop.',
  ]);
  expect(read.steps[1].at).toBeCloseTo(read.along[1]);
  expect(read.steps[2]).toMatchObject({ at: read.length, length: 0 });
  expect(() => readRoute('{}')).toThrow();
});

test('the saved places are inside the map, and nothing is there twice', () => {
  expect(savedPlaces.length).toBeGreaterThan(1000);
  expect(savedPlaces.every(inArea)).toBe(true);
  expect(new Set(savedPlaces.map(p => p.id)).size).toBe(savedPlaces.length);
  for (const { phone } of savedPlaces) {
    expect(phone ?? '+910000000000').toMatch(/^\+91\d{10}$/);
  }
  expect(inArea({ latitude: AREA.north + 0.01, longitude: 72.5 })).toBe(false);
});

test('the nearest places come first, and one kind can be chosen', () => {
  const from = { latitude: 23.05, longitude: 72.55 };
  const list = nearest(savedPlaces, from, 'POLICE');
  expect(list.every(p => p.kind === 'POLICE')).toBe(true);
  const away = list.map(p => p.away!);
  expect(away).toEqual([...away].sort((a, b) => a - b));
  expect(nearest(savedPlaces, null, null)[0].away).toBeNull();
});
