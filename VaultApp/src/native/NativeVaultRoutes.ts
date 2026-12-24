import { TurboModuleRegistry, type TurboModule } from 'react-native';

export interface Spec extends TurboModule {
  /**
   * Works out a route by car on the phone itself. `heading` is the way the car
   * is facing in degrees, or -1. Resolves with the planner's own answer, as
   * JSON. Rejected with "no_route" or "no_map".
   */
  route(
    fromLatitude: number,
    fromLongitude: number,
    heading: number,
    toLatitude: number,
    toLongitude: number,
  ): Promise<string>;
  /** Keeps the screen on while directions are given. */
  keepAwake(on: boolean): void;
}

/** null where the native side is missing, for example in tests. */
export default TurboModuleRegistry.get<Spec>('VaultRoutes');
