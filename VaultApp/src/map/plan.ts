import type { Fix } from '../native/NativeVaultHelp';
import routes from '../native/NativeVaultRoutes';
import { inArea } from './area';
import type { Point } from './geo';
import { readRoute, type Route } from './route';

export type Plan =
  | { route: Route; problem?: undefined }
  | { route: null; problem: 'outside' | 'no_route' | 'no_map' };

/** Works out the way on the phone itself. Never fails: it says what is wrong. */
export async function planRoute(
  from: Fix,
  to: Point,
  heading = -1,
): Promise<Plan> {
  if (!inArea(from) || !inArea(to)) {
    return { route: null, problem: 'outside' };
  }
  try {
    const answer = await routes!.route(
      from.latitude,
      from.longitude,
      heading,
      to.latitude,
      to.longitude,
    );
    return { route: readRoute(answer) };
  } catch (error) {
    const { code } = error as { code?: string };
    return { route: null, problem: code === 'no_route' ? code : 'no_map' };
  }
}
