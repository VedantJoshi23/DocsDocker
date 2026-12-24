import { metresBetween, type Point } from './geo';

export interface Step {
  /** "Turn left onto Ashram Road." */
  text: string;
  /** What is said right before it, with the next one if that follows at once. */
  speech: string;
  /** Where it is done, in metres from the start. */
  at: number;
  /** How far it goes on from there. */
  length: number;
}

export interface Route {
  points: Point[];
  /** For each point, how far it is from the start in metres. */
  along: number[];
  length: number;
  seconds: number;
  steps: Step[];
}

/** The planner packs its line into text, with six decimals. */
export function unpackLine(text: string): Point[] {
  const points: Point[] = [];
  let i = 0;
  const next = () => {
    let value = 0;
    let shift = 0;
    let byte: number;
    do {
      byte = text.charCodeAt(i++) - 63;
      value += (byte % 32) * 2 ** shift;
      shift += 5;
    } while (byte >= 32);
    return value % 2 === 1 ? -(value + 1) / 2 : value / 2;
  };
  let lat = 0;
  let lon = 0;
  while (i < text.length) {
    lat += next();
    lon += next();
    points.push({ latitude: lat / 1e6, longitude: lon / 1e6 });
  }
  return points;
}

interface Answer {
  trip: {
    summary: { time: number };
    legs: {
      shape: string;
      maneuvers: {
        instruction: string;
        verbal_pre_transition_instruction?: string;
        begin_shape_index: number;
      }[];
    }[];
  };
}

export function readRoute(json: string): Route {
  const { trip } = JSON.parse(json) as Answer;
  const [leg] = trip.legs;
  const points = unpackLine(leg.shape);
  if (points.length < 2) {
    throw new Error('An empty route');
  }
  const along = [0];
  for (let i = 1; i < points.length; i++) {
    along.push(along[i - 1] + metresBetween(points[i - 1], points[i]));
  }
  const length = along[along.length - 1];
  return {
    points,
    along,
    length,
    seconds: trip.summary.time,
    steps: leg.maneuvers.map((step, i, all) => {
      const at = along[step.begin_shape_index];
      const next = all[i + 1];
      return {
        text: step.instruction,
        speech: step.verbal_pre_transition_instruction ?? step.instruction,
        at,
        length: (next ? along[next.begin_shape_index] : length) - at,
      };
    }),
  };
}
