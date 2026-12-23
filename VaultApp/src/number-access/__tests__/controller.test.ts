import { ANSWER_LIMIT_MS, createNumberAccess } from '../core/controller';
import type { Target } from '../core/types';

function setup(readbackMs = 1900) {
  const run = { a: jest.fn(), b: jest.fn() };
  const onBack = jest.fn();
  const onEmergency = jest.fn();
  const access = createNumberAccess({
    onBack,
    onEmergency,
    getReadbackMs: () => readbackMs,
  });
  const targets: Target[] = [
    { id: 'a', label: 'Alpha', kicker: 'OPENING', run: run.a },
    { id: 'b', label: 'Bravo', kicker: 'OPENING', run: run.b },
  ];
  access.setTargets(targets);
  access.toggleListening();
  const state = () => access.store.getState();
  return { access, targets, run, onBack, onEmergency, state };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('confirms first, then runs and keeps listening', () => {
  const { access, run, state } = setup();
  access.toggleKeypad();
  access.submit(2);

  expect(state().pending).toMatchObject({
    num: '2',
    label: 'Bravo',
    kicker: 'OPENING',
  });
  expect(state().heard).toBe('“two”');
  expect(state().keypad).toBe(false);

  jest.advanceTimersByTime(1899);
  expect(run.b).not.toHaveBeenCalled();
  jest.advanceTimersByTime(1);
  expect(run.b).toHaveBeenCalledTimes(1);
  expect(state()).toMatchObject({
    pending: null,
    heard: null,
    keypad: false,
    listening: true,
  });
});

describe.each(['CALLING', 'SENDING'] as const)('%s', kicker => {
  const ask = () => {
    const all = setup();
    const run = jest.fn();
    all.access.setTargets([{ id: 'c', label: 'Police 100', kicker, run }]);
    all.access.submit(1);
    jest.advanceTimersByTime(1900);
    return { ...all, run };
  };

  it('never goes ahead without an answer', () => {
    const { run, state } = ask();
    expect(state()).toMatchObject({
      awaitingYes: true,
      listening: true,
      heard: 'Say yes or no',
    });
    jest.advanceTimersByTime(ANSWER_LIMIT_MS);
    expect(run).not.toHaveBeenCalled();
    expect(state()).toMatchObject({
      pending: null,
      awaitingYes: false,
      listening: true,
      heard: 'No answer — nothing was done',
    });
  });

  it.each(['yes', 'Yes, call.', 'yeah', 'haan'])('goes ahead on %p', said => {
    const { access, run, state } = ask();
    access.submitSpoken(said);
    expect(run).toHaveBeenCalledTimes(1);
    expect(state()).toMatchObject({ pending: null, listening: true });
    jest.runAllTimers();
    expect(run).toHaveBeenCalledTimes(1);
  });

  it.each(['no', 'Cancel', "don't call"])('is dropped on %p', said => {
    const { access, run, state } = ask();
    access.submitSpoken(said);
    jest.runAllTimers();
    expect(run).not.toHaveBeenCalled();
    expect(state().pending).toBeNull();
  });

  it.each(['yes I told them', 'police', 'okay', 'what', '1'])(
    'does not take %p for a yes',
    said => {
      const { access, run } = ask();
      access.submitSpoken(said);
      jest.runAllTimers();
      expect(run).not.toHaveBeenCalled();
    },
  );

  it('takes only the best guess for an answer', () => {
    const { access, run, state } = ask();
    access.submitSpoken('yesterday', ['yes', 'no', 'police']);
    expect(state()).toMatchObject({
      awaitingYes: true,
      heard: '“yesterday” — say yes or no',
    });
    jest.runAllTimers();
    expect(run).not.toHaveBeenCalled();
  });

  it('goes ahead when YES is tapped, even during the read-back', () => {
    const { access, run } = ask();
    access.submit(1);
    access.sayYes();
    expect(run).toHaveBeenCalledTimes(1);
  });
});

it('a stray "yes" does nothing when no question was asked', () => {
  const { access, run, state } = setup();
  access.submit(1);
  access.submitSpoken('yes');
  jest.runAllTimers();
  expect(run.a).not.toHaveBeenCalled();
  expect(state().pending).toBeNull();
});

it('cancel aborts but keeps listening', () => {
  const { access, run, state } = setup();
  access.submit('one');
  access.cancel();
  jest.runAllTimers();
  expect(run.a).not.toHaveBeenCalled();
  expect(state()).toMatchObject({ pending: null, listening: true });
});

it('a second command replaces the first and restarts the window', () => {
  const { access, run } = setup();
  access.submit(1);
  jest.advanceTimersByTime(1500);
  access.submit(2);
  jest.advanceTimersByTime(1500);
  expect(run.b).not.toHaveBeenCalled();
  jest.advanceTimersByTime(400);
  expect(run.a).not.toHaveBeenCalled();
  expect(run.b).toHaveBeenCalledTimes(1);
});

it('a miss takes no action and drops an earlier command', () => {
  const { access, run, state } = setup();
  access.submit(1);
  access.submit('nothing here');
  expect(state()).toMatchObject({
    pending: null,
    heard: '“nothing here” — not on this screen',
  });
  jest.runAllTimers();
  expect(run.a).not.toHaveBeenCalled();
});

it('confirms back and emergency too', () => {
  const { access, onBack, onEmergency, state } = setup();
  access.submit(0);
  expect(state().pending).toMatchObject({ num: '0', kicker: 'GOING BACK' });
  expect(onBack).not.toHaveBeenCalled();
  jest.runAllTimers();
  expect(onBack).toHaveBeenCalledTimes(1);

  access.submit('sos');
  jest.runAllTimers();
  expect(onEmergency).toHaveBeenCalledTimes(1);
});

it('changing the items cancels a pending command and renumbers', () => {
  const { access, targets, run, state } = setup();
  access.submit(1);
  access.setTargets([targets[1]]);
  expect(state().pending).toBeNull();
  expect(state().targets.map(t => [t.id, t.n])).toEqual([['b', 1]]);
  jest.runAllTimers();
  expect(run.a).not.toHaveBeenCalled();
});

it('re-registering the same items keeps the pending command', () => {
  const { access, targets, state } = setup();
  access.submit(1);
  access.setTargets(targets.map(t => ({ ...t })));
  expect(state().pending).not.toBeNull();
});

it('closing the panel aborts', () => {
  const { access, run } = setup();
  access.submit(1);
  access.close();
  jest.runAllTimers();
  expect(run.a).not.toHaveBeenCalled();
});

it.each([
  [100, 600],
  [9000, 4000],
])('clamps a %d ms window to %d', (configured, actual) => {
  const { access, run } = setup(configured);
  access.submit(1);
  jest.advanceTimersByTime(actual - 1);
  expect(run.a).not.toHaveBeenCalled();
  jest.advanceTimersByTime(1);
  expect(run.a).toHaveBeenCalledTimes(1);
});
