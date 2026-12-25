import { TurboModuleRegistry, type TurboModule } from 'react-native';

export interface Spec extends TurboModule {
  /** All expiry dates to remind of, as YYYY-MM-DD. Replaces the earlier ones. */
  set(expiries: Array<string>): void;
  /** Whether this app may show notifications. */
  allowed(): boolean;
  /** iOS only; Android asks through PermissionsAndroid. */
  ask(): Promise<boolean>;
}

/** null where the native side is missing, for example in tests. */
export default TurboModuleRegistry.get<Spec>('VaultReminders');
