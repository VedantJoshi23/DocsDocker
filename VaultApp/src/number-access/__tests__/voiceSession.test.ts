import {
  CANCEL_HOLD_LIMIT_MS,
  CANCEL_HOLD_MS,
  CANCEL_WINDOW_MS,
  createNumberAccess,
  SPOKEN_LIMIT_MS,
} from '../core/controller';
import type { SpeechEngine, SpeechListener } from '../core/speech';
import { connectVoice, PHRASE_PAUSE_MS, RESUME_MS } from '../core/voiceSession';

const flush = () => jest.advanceTimersByTimeAsync(0);

function setup(
  overrides: Partial<
    Pick<SpeechEngine, 'requestPermission' | 'start'> & { silent: boolean }
  > = {},
) {
  let listener: SpeechListener | null = null;
  let finishSpeaking = () => {};
  const engine: jest.Mocked<SpeechEngine> = {
    requestPermission: jest.fn(
      overrides.requestPermission ?? (async () => true),
    ),
    start: jest.fn(
      overrides.start ??
        (async (_phrases, next) => {
          listener = next;
        }),
    ),
    stop: jest.fn(),
    speak: jest.fn((_text: string) => {
      const finished = new Promise<void>(resolve => {
        finishSpeaking = resolve;
      });
      return overrides.silent ? null : finished;
    }),
    stopSpeaking: jest.fn(),
  };
  const run = jest.fn();
  const openInfo = jest.fn();
  const access = createNumberAccess({
    onBack: jest.fn(),
    onEmergency: jest.fn(),
    globalCommands: [
      { phrase: 'info', label: 'Info', kicker: 'OPENING', run: openInfo },
    ],
    getReadbackMs: () => 1900,
  });
  access.setTargets([{ id: 'a', label: 'Alpha', kicker: 'OPENING', run }]);
  connectVoice(access, engine);
  return {
    access,
    engine,
    run,
    openInfo,
    state: () => access.store.getState(),
    hear: (text: string, isFinal = false, others?: string[]) =>
      listener?.onHeard(text, isFinal, others),
    finishSpeaking: () => finishSpeaking(),
    end: (reason: 'silence' | 'error') => listener?.onEnded(reason),
  };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

it('never touches the microphone until SPEAK is pressed', async () => {
  const { access, engine } = setup();
  access.submit(1);
  await jest.advanceTimersByTimeAsync(5000);
  expect(engine.requestPermission).not.toHaveBeenCalled();
  expect(engine.start).not.toHaveBeenCalled();
});

it('acts on a phrase after a pause, with the mic off during read-back', async () => {
  const { access, engine, run, state, hear, finishSpeaking } = setup();
  access.toggleListening();
  await flush();
  expect(engine.start.mock.calls[0][0]).toContain('Alpha');

  hear('Al');
  expect(state().heard).toBe('“Al”');
  hear('Alpha');
  await jest.advanceTimersByTimeAsync(PHRASE_PAUSE_MS - 1);
  expect(state().pending).toBeNull();
  engine.stop.mockClear();
  await jest.advanceTimersByTimeAsync(1);

  expect(state().pending?.label).toBe('Alpha');
  expect(engine.stop).toHaveBeenCalled();
  expect(engine.speak).toHaveBeenCalledWith('Opening Alpha. Cancel if wrong.');

  await jest.advanceTimersByTimeAsync(3000);
  expect(run).not.toHaveBeenCalled();
  expect(engine.start).toHaveBeenCalledTimes(1);
  finishSpeaking();
  // Now there is time to say "cancel", and the microphone is on for it.
  await jest.advanceTimersByTimeAsync(CANCEL_WINDOW_MS - 1);
  expect(engine.start).toHaveBeenCalledTimes(2);
  expect(engine.start.mock.calls[1][0]).toEqual(['cancel', 'no', 'stop']);
  expect(run).not.toHaveBeenCalled();
  await jest.advanceTimersByTimeAsync(1);
  expect(run).toHaveBeenCalledTimes(1);

  // Voice mode stays on, ready for the next command.
  await jest.advanceTimersByTimeAsync(RESUME_MS);
  expect(engine.start).toHaveBeenCalledTimes(3);
  expect(engine.start.mock.calls[2][0]).toContain('Alpha');
  expect(state()).toMatchObject({ listening: true, voiceProblem: null });
});

it('asks before calling, then opens the microphone for the answer', async () => {
  const { access, engine, state, hear, finishSpeaking } = setup();
  const call = jest.fn();
  access.setTargets([
    { id: 'p', label: 'Police 100', kicker: 'CALLING', run: call },
  ]);
  access.toggleListening();
  await flush();
  hear('police', true);
  expect(engine.speak).toHaveBeenCalledWith(
    'Call Police 1 0 0? Say yes to call.',
  );
  // Nothing said before the question is finished can count as the answer.
  hear('yes', true);
  finishSpeaking();
  await jest.advanceTimersByTimeAsync(3500);
  expect(call).not.toHaveBeenCalled();
  expect(state().awaitingYes).toBe(true);
  expect(engine.start).toHaveBeenCalledTimes(2);
  expect(engine.start.mock.calls[1][0]).toContain('yes');

  hear('what was that', true);
  await flush();
  expect(state().pending).not.toBeNull();
  hear('yes', true);
  expect(call).toHaveBeenCalledTimes(1);
  await jest.advanceTimersByTimeAsync(RESUME_MS);
  expect(state()).toMatchObject({ listening: true, awaitingYes: false });
});

describe('after the read-back', () => {
  /** "Alpha" has been said and read back, and the microphone is on again. */
  const readBack = async () => {
    const all = setup();
    all.access.toggleListening();
    await flush();
    all.hear('alpha', true);
    await jest.advanceTimersByTimeAsync(5000);
    all.finishSpeaking();
    await jest.advanceTimersByTimeAsync(RESUME_MS);
    expect(all.state().awaitingCancel).toBe(true);
    expect(all.engine.start).toHaveBeenCalledTimes(2);
    return all;
  };

  it.each([
    ['cancel', []],
    ['no', []],
    ['council', ['cancel']],
  ])('%p stops the command at once', async (said, others) => {
    const { engine, run, state, hear } = await readBack();
    hear(said, false, others);
    expect(state()).toMatchObject({
      pending: null,
      awaitingCancel: false,
      listening: true,
      heard: 'Cancelled',
    });
    await jest.advanceTimersByTimeAsync(20000);
    expect(run).not.toHaveBeenCalled();
    // Listening for the next command, not for "cancel".
    expect(engine.start).toHaveBeenCalledTimes(3);
    expect(engine.start.mock.calls[2][0]).toContain('Alpha');
  });

  it('nothing heard during the read-back itself counts', async () => {
    const { access, run, state, hear, finishSpeaking } = setup();
    access.toggleListening();
    await flush();
    hear('alpha', true);
    hear('cancel', true);
    expect(state().pending).not.toBeNull();
    finishSpeaking();
    await jest.advanceTimersByTimeAsync(6000);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it.each(['if wrong', 'alpha', 'yes', 'info'])(
    '%p neither stops it nor starts another',
    async said => {
      const { run, openInfo, state, hear } = await readBack();
      const before = state().pending;
      hear(said, true);
      await flush();
      expect(state().pending).toBe(before);
      await jest.advanceTimersByTimeAsync(CANCEL_WINDOW_MS);
      expect(run).toHaveBeenCalledTimes(1);
      expect(openInfo).not.toHaveBeenCalled();
    },
  );

  it('waits for words begun just before the time is up', async () => {
    const { run, hear } = await readBack();
    await jest.advanceTimersByTimeAsync(CANCEL_WINDOW_MS - RESUME_MS - 1);
    hear('can');
    await jest.advanceTimersByTimeAsync(CANCEL_HOLD_MS - 1);
    expect(run).not.toHaveBeenCalled();
    hear('cancel');
    await jest.advanceTimersByTimeAsync(5000);
    expect(run).not.toHaveBeenCalled();
  });

  it('is not held up for ever by talk nearby', async () => {
    const { run, hear } = await readBack();
    const limit = CANCEL_WINDOW_MS - RESUME_MS + CANCEL_HOLD_LIMIT_MS;
    for (let t = 0; t < limit; t += 100) {
      expect(run).not.toHaveBeenCalled();
      hear('and then I said');
      await jest.advanceTimersByTimeAsync(100);
    }
    expect(run).toHaveBeenCalledTimes(1);
  });

  it.each(['cancel', 'close', 'screenChanged'] as const)(
    '%s() still drops it',
    async how => {
      const { access, run, state } = await readBack();
      access[how]();
      await jest.advanceTimersByTimeAsync(10000);
      expect(run).not.toHaveBeenCalled();
      expect(state()).toMatchObject({ pending: null, awaitingCancel: false });
    },
  );

  it('goes to the background without running', async () => {
    const { access, run } = await readBack();
    access.setPaused(true);
    await jest.advanceTimersByTimeAsync(10000);
    expect(run).not.toHaveBeenCalled();
  });

  it('a number typed instead replaces it', async () => {
    const { access, run, openInfo, finishSpeaking } = await readBack();
    access.submit('info');
    await jest.advanceTimersByTimeAsync(4000);
    finishSpeaking();
    await jest.advanceTimersByTimeAsync(6000);
    expect(run).not.toHaveBeenCalled();
    expect(openInfo).toHaveBeenCalledTimes(1);
  });

  it('goes ahead when the microphone fails', async () => {
    const { run, state, end } = await readBack();
    end('error');
    await jest.advanceTimersByTimeAsync(CANCEL_WINDOW_MS);
    expect(run).toHaveBeenCalledTimes(1);
    expect(state().listening).toBe(true);
  });
});

it('the bar covers the time to say cancel', async () => {
  const { access, state } = setup();
  access.toggleListening();
  await flush();
  access.submit(1);
  // "Opening Alpha. Cancel if wrong." is estimated at 2520 ms.
  expect(state().windowMs).toBe(2520 + CANCEL_WINDOW_MS);
});

it('accepts tab names on any screen, and biases the recogniser to them', async () => {
  const { access, engine, openInfo, hear, finishSpeaking } = setup();
  access.toggleListening();
  await flush();
  expect(engine.start.mock.calls[0][0]).toContain('info');
  hear('go to Info', true);
  expect(engine.speak).toHaveBeenCalledWith('Opening Info. Cancel if wrong.');
  finishSpeaking();
  await jest.advanceTimersByTimeAsync(6000);
  expect(openInfo).toHaveBeenCalledTimes(1);
});

it('keeps listening on a new screen, but forgets a half-heard phrase', async () => {
  const { access, engine, run, state, hear } = setup();
  access.toggleListening();
  await flush();
  hear('one');
  access.screenChanged();
  await jest.advanceTimersByTimeAsync(5000);
  expect(run).not.toHaveBeenCalled();
  expect(engine.start).toHaveBeenCalledTimes(2);
  expect(state()).toMatchObject({ listening: true, heard: null });
});

it('stops in the background and carries on afterwards', async () => {
  const { access, engine, run, state, hear } = setup();
  access.toggleListening();
  await flush();
  hear('one', true);
  access.setPaused(true);
  await jest.advanceTimersByTimeAsync(10000);
  expect(run).not.toHaveBeenCalled();
  expect(engine.start).toHaveBeenCalledTimes(1);

  access.setPaused(false);
  await jest.advanceTimersByTimeAsync(RESUME_MS);
  expect(engine.start).toHaveBeenCalledTimes(2);
  expect(state().listening).toBe(true);
});

it('survives a permission prompt that puts the app in the background', async () => {
  let answer = (_granted: boolean) => {};
  const { access, engine, state } = setup({
    requestPermission: () =>
      new Promise<boolean>(resolve => {
        answer = resolve;
      }),
  });
  access.toggleListening();
  await flush();
  access.setPaused(true);
  answer(false);
  await flush();
  access.setPaused(false);
  await jest.advanceTimersByTimeAsync(5000);
  expect(state().voiceProblem).toBe('denied');
  expect(engine.requestPermission).toHaveBeenCalledTimes(1);
});

it('recovers from a passing error', async () => {
  const { access, engine, state, end } = setup();
  access.toggleListening();
  await flush();
  end('error');
  await jest.advanceTimersByTimeAsync(300);
  expect(engine.start).toHaveBeenCalledTimes(2);
  expect(state().voiceProblem).toBeNull();
});

it('drains the bar for as long as the read-back should take', async () => {
  const { access, run, state, finishSpeaking } = setup();
  access.submit(1);
  // "Opening Alpha. Cancel?" is estimated at 1890 ms, so the default stands.
  expect(state().windowMs).toBe(1900);
  finishSpeaking();
  await jest.advanceTimersByTimeAsync(1899);
  expect(run).not.toHaveBeenCalled();
  await jest.advanceTimersByTimeAsync(1);
  expect(run).toHaveBeenCalledTimes(1);

  access.setTargets([
    { id: 'b', label: 'Vehicle insurance policy', kicker: 'OPENING', run },
  ]);
  access.submit(1);
  expect(state().windowMs).toBeGreaterThan(2500);
});

it('goes ahead if the voice never reports finishing', async () => {
  const { access, run } = setup();
  access.submit(1);
  await jest.advanceTimersByTimeAsync(SPOKEN_LIMIT_MS - 1);
  expect(run).not.toHaveBeenCalled();
  await jest.advanceTimersByTimeAsync(1);
  expect(run).toHaveBeenCalledTimes(1);
});

it('speech cut short by a cancel does not confirm the next command', async () => {
  const { access, run, finishSpeaking } = setup();
  access.submit(1);
  const finishFirst = finishSpeaking;
  access.cancel();
  finishFirst();
  await flush();
  access.submit(1);
  await jest.advanceTimersByTimeAsync(5000);
  expect(run).not.toHaveBeenCalled();
  finishSpeaking();
  await flush();
  expect(run).toHaveBeenCalledTimes(1);
});

it('cancel silences the read-back and listens again', async () => {
  const { access, engine, run, hear } = setup();
  access.toggleListening();
  await flush();
  hear('one', true);
  access.cancel();
  await jest.advanceTimersByTimeAsync(RESUME_MS);
  expect(engine.stopSpeaking).toHaveBeenCalledTimes(1);
  expect(engine.start).toHaveBeenCalledTimes(2);
  await jest.advanceTimersByTimeAsync(3000);
  expect(run).not.toHaveBeenCalled();
});

it('keeps listening after a miss and after silence', async () => {
  const { access, engine, state, hear, end } = setup();
  access.toggleListening();
  await flush();
  await jest.advanceTimersByTimeAsync(4000);
  hear('zebra', true);
  await flush();
  expect(state().heard).toBe('“zebra” — not on this screen');
  expect(engine.start).toHaveBeenCalledTimes(2);
  await jest.advanceTimersByTimeAsync(4000);
  end('silence');
  await flush();
  expect(engine.start).toHaveBeenCalledTimes(3);
  expect(state().voiceProblem).toBeNull();
});

it('acts on words heard just before an empty end, but not after an error', async () => {
  const { access, state, hear, end } = setup();
  access.toggleListening();
  await flush();
  hear('alpha');
  end('error');
  await jest.advanceTimersByTimeAsync(PHRASE_PAUSE_MS + 500);
  expect(state().pending).toBeNull();

  hear('alpha');
  end('silence');
  expect(state().pending?.label).toBe('Alpha');
});

it('uses another guess when the best one means nothing here', async () => {
  const { access, state, hear, end } = setup();
  access.toggleListening();
  await flush();
  hear('elfin', false, ['elf in', 'alpha']);
  await jest.advanceTimersByTimeAsync(PHRASE_PAUSE_MS);
  expect(state().pending?.label).toBe('Alpha');

  access.cancel();
  await jest.advanceTimersByTimeAsync(RESUME_MS);
  hear('elfin', false, ['alpha']);
  end('silence');
  expect(state().pending?.label).toBe('Alpha');
});

it('closing the panel stops the mic, even while asking permission', async () => {
  const { access, engine } = setup();
  access.toggleListening();
  access.close();
  await flush();
  expect(engine.stop).toHaveBeenCalled();
  expect(engine.start).not.toHaveBeenCalled();
});

it.each([
  ['denied', { requestPermission: async () => false }],
  [
    'unavailable',
    {
      start: async () => {
        throw new Error('no recogniser');
      },
    },
  ],
] as const)('falls back to the keypad when %s', async (problem, overrides) => {
  const { access, run, state } = setup({ ...overrides, silent: true });
  access.toggleListening();
  await jest.advanceTimersByTimeAsync(1000);
  expect(state()).toMatchObject({ voiceProblem: problem, keypad: true });

  access.submit(1);
  await jest.advanceTimersByTimeAsync(1900);
  expect(run).toHaveBeenCalledTimes(1);
  // There is no voice to keep on, so the panel closes.
  expect(state().listening).toBe(false);
});

it('gives up when the recogniser keeps ending at once', async () => {
  const { access, engine, state, end } = setup();
  access.toggleListening();
  await flush();
  for (let i = 0; i < 3; i++) {
    end('silence');
    await jest.advanceTimersByTimeAsync(700);
  }
  expect(state().voiceProblem).toBe('unavailable');
  expect(engine.start).toHaveBeenCalledTimes(3);
});

it('keeps listening through ordinary silent spells', async () => {
  const { access, state, end } = setup();
  access.toggleListening();
  await flush();
  for (let i = 0; i < 40; i++) {
    await jest.advanceTimersByTimeAsync(4000);
    end('silence');
    await flush();
  }
  expect(state().voiceProblem).toBeNull();
});

it('ignores results that arrive after stopping', async () => {
  const { access, state, hear, end } = setup();
  access.toggleListening();
  await flush();
  access.close();
  hear('one', true);
  end('error');
  expect(state()).toMatchObject({ pending: null, voiceProblem: null });
});
