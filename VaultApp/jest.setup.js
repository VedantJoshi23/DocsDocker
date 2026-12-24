/* eslint-env jest */
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest'),
);

/** A phone with a lock set, whose owner is let in. Tests change `phone` to differ. */
jest.mock('react-native-keychain', () => {
  const enums = jest.requireActual('react-native-keychain/src/enums');
  const phone = { hasLock: true, saved: null, error: null };
  const ask = () => {
    if (phone.error) {
      throw Object.assign(new Error('refused'), { code: phone.error });
    }
  };
  return {
    ...enums,
    phone,
    isPasscodeAuthAvailable: jest.fn(async () => phone.hasLock),
    hasGenericPassword: jest.fn(async () => phone.saved !== null),
    setGenericPassword: jest.fn(async (username, password) => {
      ask();
      phone.saved = { username, password };
      return {};
    }),
    getGenericPassword: jest.fn(async () => {
      ask();
      return phone.saved ?? false;
    }),
    resetGenericPassword: jest.fn(async () => {
      phone.saved = null;
      return true;
    }),
  };
});
