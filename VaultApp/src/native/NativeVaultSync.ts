import { TurboModuleRegistry, type TurboModule } from 'react-native';

/**
 * Sends and fetches the documents themselves. They are scrambled and unscrambled
 * here, so that only scrambled bytes ever reach the network. It also signs, and
 * reads the codes with which relatives join.
 */
export interface Spec extends TurboModule {
  /** Where the family's server is, from server.properties. Both empty if there is none. */
  server(): { url: string; key: string };
  /** The answer is the server's status, such as 200. Rejected with "offline" without one. */
  send(
    file: ArrayBuffer,
    /** Written in hex. */
    fileKey: string,
    path: string,
    session: string,
  ): Promise<number>;
  /** The file is then in received(). Rejected with "damaged" if the key does not fit. */
  receive(path: string, fileKey: string, session: string): Promise<number>;
  received(): ArrayBuffer;
  /** Signatures and shared keys. Everything is written in hex. */
  signKey(secret: string): string;
  sign(secret: string, text: string): string;
  isSigned(key: string, text: string, signature: string): boolean;
  boxKey(secret: string): string;
  /** The same for both sides: my secret with your key, or yours with mine. */
  agree(secret: string, key: string): string;
  /** What a QR code says, or null if the person backed out. Rejected with "no_scanner". */
  scan(): Promise<string | null>;
}

/** null where the native side is missing, for example in tests. */
export default TurboModuleRegistry.get<Spec>('VaultSync');
