import {
  ANSWER_LIMIT_MS,
  ATTENTION_MS,
  createNumberAccess,
} from '../core/controller';
import { afterName, wordsProblem, type OwnWords } from '../core/listening';
import { answerTo, readbackText, saysCancel } from '../core/spoken';
import type { Kicker } from '../core/types';

const own: OwnWords = { yes: 'mango tree', no: 'blue river', usualToo: false };

const name = { say: 'Oritra', written: /^(?:oritra|vault|volt)$/ };

function setup(options: { own?: OwnWords; named?: boolean } = {}) {
  const run = { info: jest.fn(), police: jest.fn(), mine: jest.fn() };
  const onEmergency = jest.fn();
  const access = createNumberAccess({
    onBack: jest.fn(),
    onEmergency,
    globalCommands: [
      {
        phrase: 'back to my vault',
        label: 'My vault',
        kicker: 'OPENING',
        run: run.mine,
      },
    ],
    getReadbackMs: () => 1900,
    getOwnWords: () => options.own ?? null,
    getName: () => (options.named ? name : null),
  });
  access.setTargets([
    { id: 'a', label: 'Aadhaar card', kicker: 'OPENING', run: run.info },
    { id: 'b', label: 'Police 100', kicker: 'CALLING', run: run.police },
  ]);
  access.toggleListening();
  const state = () => access.store.getState();
  /** "Call Police 100?" has been read out. */
  const ask = () => {
    access.submit(2);
    jest.advanceTimersByTime(1900);
    expect(state().awaitingYes).toBe(true);
  };
  /** "Opening Aadhaar card." has been read out. */
  const start = async () => {
    access.submit(1);
    access.readingAloud(Promise.resolve(), 500);
    await jest.advanceTimersByTimeAsync(0);
    expect(state().awaitingCancel).toBe(true);
  };
  return { access, run, onEmergency, state, ask, start };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('the panel itself', () => {
  it.each(['close', 'Close.', 'stop listening', 'clothes'])(
    '%p stops listening at once',
    said => {
      const { access, state } = setup();
      access.submitSpoken(said);
      expect(state()).toMatchObject({ listening: false, pending: null });
    },
  );

  it('opens and closes the keypad, and keeps listening', () => {
    const { access, state } = setup();
    access.submitSpoken('open the keypad');
    expect(state()).toMatchObject({ keypad: true, listening: true });
    access.submitSpoken('close keypad');
    expect(state()).toMatchObject({ keypad: false, listening: true });
  });

  it('shows the keypad under a question without answering it', () => {
    const { access, run, state, ask } = setup();
    ask();
    access.submitSpoken('keypad');
    expect(state()).toMatchObject({ keypad: true, awaitingYes: true });
    expect(run.police).not.toHaveBeenCalled();
  });

  it('"close" drops an open question', () => {
    const { access, run, state, ask } = setup();
    ask();
    access.submitSpoken('close');
    jest.advanceTimersByTime(ANSWER_LIMIT_MS);
    expect(state()).toMatchObject({ listening: false, pending: null });
    expect(run.police).not.toHaveBeenCalled();
  });

  it('leaves other talk about closing alone', () => {
    const { access, state } = setup();
    access.submitSpoken('close the door');
    expect(state().listening).toBe(true);
  });
});

describe('own words', () => {
  it('are the only answer to a call', () => {
    const { access, run, state, ask } = setup({ own });
    ask();
    expect(state().heard).toBe('Say “mango tree” or “blue river”');
    for (const talk of ['yes', 'yes call', 'no', 'cancel', 'haan', 'mango']) {
      access.hearing(talk);
      access.submitSpoken(talk);
      expect(state()).toMatchObject({
        awaitingYes: true,
        heard: 'Say “mango tree” or “blue river”',
      });
    }
    expect(run.police).not.toHaveBeenCalled();
    access.submitSpoken('and then Mango tree. he said');
    expect(run.police).toHaveBeenCalledTimes(1);
  });

  it('a plain "yes" does not press a button with that name either', () => {
    const { access, state, ask } = setup({ own });
    ask();
    const { targets } = state();
    access.store.setState({
      targets: [...targets, { ...targets[0], n: 3, label: 'Yes and no' }],
    });
    access.submitSpoken('yes');
    expect(state().pending?.label).toBe('Police 100');
  });

  it('count in any of the guesses, and stopping wins', () => {
    const first = setup({ own });
    first.ask();
    first.access.submitSpoken('man go three', ['mangotree']);
    expect(first.run.police).toHaveBeenCalled();

    const second = setup({ own });
    second.ask();
    second.access.submitSpoken('mango tree no blue river');
    expect(second.run.police).not.toHaveBeenCalled();
    expect(second.state().heard).toBe('Cancelled');
  });

  it('do not switch off the YES button', () => {
    const { access, run, ask } = setup({ own });
    ask();
    access.sayYes();
    expect(run.police).toHaveBeenCalledTimes(1);
  });

  it('silence is still not a yes', () => {
    const { run, state, ask } = setup({ own });
    ask();
    jest.advanceTimersByTime(ANSWER_LIMIT_MS);
    expect(state().pending).toBeNull();
    expect(run.police).not.toHaveBeenCalled();
  });

  it('can count beside yes and no', () => {
    for (const said of ['yes', 'mango tree']) {
      const { access, run, ask } = setup({ own: { ...own, usualToo: true } });
      ask();
      access.submitSpoken(said);
      expect(run.police).toHaveBeenCalledTimes(1);
    }
  });

  it('stop a command, while a stray "cancel" neither stops nor delays it', async () => {
    const stray = setup({ own });
    await stray.start();
    expect(stray.state().heard).toBe('Say “blue river” to stop');
    jest.advanceTimersByTime(2900);
    stray.access.hearing('no cancel that');
    jest.advanceTimersByTime(100);
    expect(stray.run.info).toHaveBeenCalledTimes(1);

    const meant = setup({ own });
    await meant.start();
    jest.advanceTimersByTime(2900);
    meant.access.hearing('blue'); // Held back: the rest may follow.
    jest.advanceTimersByTime(500);
    meant.access.hearing('blue river');
    jest.advanceTimersByTime(10_000);
    expect(meant.run.info).not.toHaveBeenCalled();
  });

  it('are never read out, because the microphone opens right after', () => {
    const text = (kicker: Kicker, label: string) =>
      readbackText({ kicker, label }, true, own);
    expect(text('CALLING', 'Police 100')).toBe(
      'Call Police 1 0 0? Say your words to call.',
    );
    expect(text('OPENING', 'Aadhaar card')).toBe('Opening Aadhaar card.');
  });

  it.each([
    ['mango tree', 'blue river', true],
    ['mango', 'blue river', false],
    ['a b', 'blue river', false],
    ['mango tree', 'Mango-Tree', false],
    ['mango tree', 'no mango tree', false],
    ['', '', false],
  ])('%p and %p will do: %p', (yes, no, fine) =>
    expect(wordsProblem(yes, no) === null).toBe(fine),
  );

  it('change nothing for those who have none', () => {
    expect(answerTo('yes')).toBe('yes');
    expect(answerTo('mango tree')).toBeNull();
    expect(saysCancel('no', own)).toBe(false);
    expect(saysCancel('the news cancel', own)).toBe(false);
  });
});

describe('with the name first', () => {
  it('takes no notice of anything else, and does not show it', () => {
    const { access, state } = setup({ named: true });
    for (const talk of ['Aadhaar card', 'two', 'close', 'go back']) {
      access.hearing(talk);
      access.submitSpoken(talk);
      expect(state()).toMatchObject({
        pending: null,
        heard: null,
        listening: true,
      });
    }
  });

  it.each([
    'Oritra open Aadhaar card',
    'or itra open Aadhaar card',
    'Vault open Aadhaar card',
    'volt, one',
    'so I told him Vault, Aadhaar card',
  ])('obeys %p', said => {
    const { access, state } = setup({ named: true });
    access.hearing(said);
    access.submitSpoken(said);
    expect(state().pending?.label).toBe('Aadhaar card');
  });

  it('understands a command that has the name in it', () => {
    const { access, state } = setup({ named: true });
    access.submitSpoken('Vault, back to my vault');
    expect(state().pending?.label).toBe('My vault');
  });

  it('waits a moment for the rest after the name alone', () => {
    const { access, state } = setup({ named: true });
    access.submitSpoken('Vault');
    expect(state().heard).toBe('Yes? Say a number or a name');
    access.submitSpoken('Aadhaar card');
    expect(state().pending?.label).toBe('Aadhaar card');

    access.cancel();
    access.submitSpoken('one'); // Used up.
    expect(state().pending).toBeNull();

    access.submitSpoken('Vault');
    jest.advanceTimersByTime(ATTENTION_MS);
    access.submitSpoken('one'); // Too late.
    expect(state().pending).toBeNull();
  });

  it.each(['emergency', 'SOS', 'S.O.S.'])('%p needs no name', said => {
    const { access, state } = setup({ named: true });
    access.submitSpoken(said);
    expect(state().pending?.label).toBe('Emergency profile');
  });

  it('an answer needs no name, and other talk does not drop the question', () => {
    const { access, run, state, ask } = setup({ named: true });
    ask();
    access.submitSpoken('Aadhaar card');
    expect(state().awaitingYes).toBe(true);
    access.submitSpoken('yes');
    expect(run.police).toHaveBeenCalledTimes(1);
  });

  it('finds what follows the name, the latest first', () => {
    expect(afterName('no name', name)).toBeNull();
    expect(afterName('Oritra.', name)).toEqual([]);
    expect(afterName('oritra one or itra two', name)).toEqual([
      'two',
      'one or itra two',
    ]);
  });
});
