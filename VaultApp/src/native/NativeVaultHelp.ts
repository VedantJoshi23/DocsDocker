import {
  TurboModuleRegistry,
  type CodegenTypes,
  type TurboModule,
} from 'react-native';

export type Fix = {
  latitude: number;
  longitude: number;
  /** In metres: the phone is probably within this distance. */
  accuracy: number;
  /** When it was measured, in milliseconds since 1970. */
  time: number;
};

export type PickedContact = { name: string; phone: string };

/** Promises are rejected with "no_app" if the phone has nothing for the job. */
export interface Spec extends TurboModule {
  /** Opens the dialler with the number filled in. The person places the call. */
  dial(number: string): Promise<void>;
  /** Opens the messaging app with the text and everyone filled in. Nothing is sent yet. */
  message(numbers: Array<string>, text: string): Promise<void>;
  /** Oritra sees only the one contact that is chosen. */
  pickContact(): Promise<PickedContact | null>;

  /** "allowed", "notAllowed", or "off" if the phone's location is switched off. */
  positionState(): string;
  /** iOS only; Android asks through PermissionsAndroid. False if it was turned down. */
  askPosition(): Promise<boolean>;
  startPosition(): void;
  stopPosition(): void;
  readonly onPosition: CodegenTypes.EventEmitter<Fix>;
}

/** null where the native side is missing, for example in tests. */
export default TurboModuleRegistry.get<Spec>('VaultHelp');
