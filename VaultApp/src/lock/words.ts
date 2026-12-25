import { Platform } from 'react-native';

/** What the phone itself calls its lock. */
export const phoneLock =
  Platform.OS === 'ios'
    ? {
        ways: 'Face ID, Touch ID or your passcode',
        pin: 'passcode',
        setIt:
          'only on a phone with a passcode. Set one in Settings, under Face ID & Passcode',
      }
    : {
        ways: 'your fingerprint or your PIN',
        pin: 'PIN',
        setIt:
          'only on a phone with a PIN, pattern or password. Set one in the phone settings',
      };
