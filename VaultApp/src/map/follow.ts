import type { Fix } from '../native/NativeVaultHelp';
import { offset, type Point } from './geo';
import type { Route } from './route';
import { forTheEar } from './wording';

export interface Progress {
  /** Metres from the start of the route. */
  along: number;
  /** The step to do next, as an index into route.steps. */
  next: number;
  toNext: number;
  left: number;
  secondsLeft: number;
  arrived: boolean;
}

interface Listeners {
  /** Returns false if it could not be said now: it is then tried again. */
  say: (text: string) => boolean;
  /** The car is on another road. Called once; a new route is then needed. */
  onOff: () => void;
}

/** Positions rougher than this say nothing about which road it is. */
const ROUGH_M = 60;
const OFF_M = 45;
const BACK_M = 80;
/** One bad position is not a wrong turn. */
const OFF_TIMES = 3;
const EARLY_M = 400;
/** Only said early if there is this much road before the turn. */
const LONG_STEP_M = 700;
const ARRIVED_M = 30;
/** Time to hear it and act, in seconds of driving. */
const NOTICE_S = 7;

export interface Snap {
  along: number;
  /** Metres between the position and the route. */
  off: number;
}

/** The nearest place on the route between two distances from its start. */
export function snap(
  route: Route,
  position: Point,
  from = 0,
  to = Infinity,
): Snap {
  let best: Snap = { along: from, off: Infinity };
  for (let i = 1; i < route.points.length; i++) {
    const start = route.along[i - 1];
    const end = route.along[i];
    if (end < from || start > to) {
      continue;
    }
    const [ax, ay] = offset(position, route.points[i - 1]);
    const [bx, by] = offset(position, route.points[i]);
    const [dx, dy] = [bx - ax, by - ay];
    const square = dx * dx + dy * dy;
    const part =
      square === 0
        ? 0
        : Math.min(1, Math.max(0, -(ax * dx + ay * dy) / square));
    const off = Math.hypot(ax + part * dx, ay + part * dy);
    if (off < best.off) {
      best = { along: start + part * (end - start), off };
    }
  }
  return best;
}

const lowerFirst = (text: string) =>
  text.charAt(0).toLowerCase() + text.slice(1);

/** Follows the car along a route, and says each turn in time. */
export function createFollower(route: Route, { say, onOff }: Listeners) {
  let along = 0;
  let furthest = 0;
  let lastTime: number | null = null;
  let speed = 8;
  let offTimes = 0;
  let lost = false;
  const said = new Set<string>();

  const sayOnce = (key: string, text: string) => {
    if (!said.has(key) && say(text)) {
      said.add(key);
    }
  };

  function progress(): Progress {
    const { steps, length, seconds } = route;
    const found = steps.findIndex((step, i) => i > 0 && step.at > along + 5);
    const next = found === -1 ? steps.length - 1 : found;
    const left = Math.max(0, length - along);
    return {
      along,
      next,
      toNext: Math.max(0, steps[next].at - along),
      left,
      secondsLeft: length > 0 ? (seconds * left) / length : 0,
      arrived: left <= ARRIVED_M,
    };
  }

  return {
    progress,

    at(fix: Fix): Progress {
      if (fix.accuracy > ROUGH_M || lost) {
        return progress();
      }
      // Near where it was first: a route may cross itself.
      let found = snap(route, fix, along - 100, along + 800);
      const limit = OFF_M + fix.accuracy;
      if (found.off > limit) {
        found = snap(route, fix, along);
      }
      const back = furthest - found.along > BACK_M;
      if (found.off > limit || back) {
        offTimes++;
        if (offTimes >= OFF_TIMES) {
          lost = true;
          onOff();
        }
        return progress();
      }
      offTimes = 0;
      if (lastTime !== null && fix.time > lastTime) {
        const now = Math.max(0, found.along - along);
        const measured = (now * 1000) / (fix.time - lastTime);
        speed = Math.min(35, speed * 0.6 + measured * 0.4);
      }
      lastTime = fix.time;
      along = found.along;
      furthest = Math.max(furthest, along);

      const state = progress();
      const { steps } = route;
      const step = steps[state.next];
      const notice = Math.min(200, Math.max(35, speed * NOTICE_S));
      if (state.toNext <= notice) {
        sayOnce(`near:${state.next}`, forTheEar(step.speech));
      } else {
        // The start, or the first words after a new route.
        if (along < steps[1]?.at) {
          sayOnce('start', forTheEar(steps[0].speech));
        }
        if (
          state.toNext <= EARLY_M &&
          steps[state.next - 1].length >= LONG_STEP_M
        ) {
          const metres = Math.round(state.toNext / 50) * 50;
          sayOnce(
            `early:${state.next}`,
            `In ${metres} metres, ${lowerFirst(forTheEar(step.text))}`,
          );
        }
      }
      return state;
    },
  };
}

export type Follower = ReturnType<typeof createFollower>;
