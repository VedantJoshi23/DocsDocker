import { TurboModuleRegistry, type TurboModule } from 'react-native';

/**
 * Sends and fetches the documents themselves. They are scrambled and unscrambled
 * here, so that only scrambled bytes ever reach the network.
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
}

/** null where the native side is missing, for example in tests. */
export default TurboModuleRegistry.get<Spec>('VaultSync');
