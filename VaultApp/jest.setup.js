/* eslint-env jest */
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

/** A phone with a lock set, whose owner is let in. Tests change `phone` to differ. */
jest.mock('react-native-keychain', () => {
  const enums = jest.requireActual('react-native-keychain/src/enums');
  const phone = { hasLock: true, saved: null, error: null, others: {} };
  const isKey = options => options?.service === 'vault-key';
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
    setGenericPassword: jest.fn(async (username, password, options) => {
      if (!isKey(options)) {
        phone.others[options.service] = { username, password };
        return {};
      }
      ask();
      phone.saved = { username, password };
      return {};
    }),
    getGenericPassword: jest.fn(async options => {
      if (!isKey(options)) {
        return phone.others[options.service] ?? false;
      }
      ask();
      return phone.saved ?? false;
    }),
    resetGenericPassword: jest.fn(async options => {
      if (!isKey(options)) {
        delete phone.others[options.service];
        return true;
      }
      phone.saved = null;
      return true;
    }),
  };
});

/** Real SQLite in memory, one per file name, that opens only with its first key. */
jest.mock('@op-engineering/op-sqlite', () => {
  const { DatabaseSync } = process.getBuiltinModule('node:sqlite');
  const files = new Map();
  const phone = { encrypts: true, files };
  return {
    phone,
    isSQLCipher: () => phone.encrypts,
    open: jest.fn(({ name, encryptionKey }) => {
      if (!files.has(name)) {
        files.set(name, {
          key: encryptionKey,
          db: new DatabaseSync(':memory:'),
        });
      }
      const file = files.get(name);
      let closed = false;
      const execute = async (sql, params = []) => {
        if (closed) {
          throw new Error('database is closed');
        }
        if (file.key !== encryptionKey) {
          throw new Error('file is not a database');
        }
        return { rows: file.db.prepare(sql).all(...params) };
      };
      return {
        execute,
        // All or nothing, and nobody gets in between, as on the phone.
        executeBatch: async commands => {
          if (closed) {
            throw new Error('database is closed');
          }
          file.db.exec('BEGIN');
          try {
            for (const [sql, params = []] of commands) {
              if (params[0] !== null && typeof params[0] === 'object') {
                throw new Error('Object is an object, expected an array');
              }
              file.db.prepare(sql).all(...params);
            }
            file.db.exec('COMMIT');
          } catch (error) {
            file.db.exec('ROLLBACK');
            throw error;
          }
          return {};
        },
        getDbPath: () => `/databases/${name}`,
        transaction: async work => {
          await execute('BEGIN');
          try {
            await work({ execute });
            await execute('COMMIT');
          } catch (error) {
            await execute('ROLLBACK');
            throw error;
          }
        },
        close: () => {
          closed = true;
        },
        delete: () => {
          closed = true;
          files.delete(name);
        },
      };
    }),
  };
});

/** The Android side of documents. Tests put a file in `phone.waiting`. */
jest.mock('./src/native/NativeVaultFiles', () => {
  const phone = {
    waiting: null,
    details: {},
    password: '',
    hasVault: null,
    listeners: new Set(),
  };
  const refuse = code =>
    Promise.reject(Object.assign(new Error(code), { code }));
  let fetched = null;
  return {
    __esModule: true,
    phone,
    default: {
      pick: jest.fn(async () => {}),
      fetch: jest.fn(async () => {
        if (!phone.waiting) {
          return null;
        }
        if (phone.waiting.refused) {
          return refuse(phone.waiting.refused);
        }
        fetched = phone.waiting.data;
        return { name: phone.waiting.name, from: phone.waiting.from };
      }),
      fetched: () => fetched,
      forget: jest.fn(() => {
        phone.waiting = null;
      }),
      page: jest.fn(async (data, password) =>
        password === phone.password
          ? {
              type: 'pdf',
              count: 2,
              width: 100,
              height: 140,
              uri: `data:${new Uint8Array(data).join()}`,
            }
          : refuse('locked'),
      ),
      details: jest.fn(async () => ({
        kind: null,
        number: null,
        expiry: null,
        neverExpires: false,
        ...phone.details,
      })),
      share: jest.fn(async () => {}),
      shareCode: jest.fn(async () => {}),
      pickCode: jest.fn(async () => null),
      saveBackup: jest.fn(async () => true),
      chooseBackup: jest.fn(async () => true),
      dropBackups: jest.fn(),
      // Where there is a key there is a vault, unless a test says otherwise.
      hasVault: () =>
        phone.hasVault ?? require('react-native-keychain').phone.saved !== null,
      onArrived: listener => {
        phone.listeners.add(listener);
        return { remove: () => phone.listeners.delete(listener) };
      },
    },
  };
});

jest.mock('./src/native/NativeVaultReminders', () => ({
  __esModule: true,
  default: {
    set: jest.fn(),
    allowed: jest.fn(() => true),
    ask: jest.fn(async () => true),
  },
}));

/** The Android side of calls and position. Tests change `phone` to differ. */
jest.mock('./src/native/NativeVaultHelp', () => {
  const phone = { state: 'allowed', listeners: new Set(), contact: null };
  return {
    __esModule: true,
    phone,
    default: {
      dial: jest.fn(async () => {}),
      message: jest.fn(async () => {}),
      pickContact: jest.fn(async () => phone.contact),
      positionState: () => phone.state,
      askPosition: jest.fn(async () => phone.state === 'allowed'),
      startPosition: jest.fn(),
      stopPosition: jest.fn(),
      onPosition: listener => {
        phone.listeners.add(listener);
        return { remove: () => phone.listeners.delete(listener) };
      },
    },
  };
});

/** The planner on the phone. Tests put its answer in `phone.answer`. */
jest.mock('./src/native/NativeVaultRoutes', () => {
  const phone = { answer: null, error: null };
  return {
    __esModule: true,
    phone,
    default: {
      route: jest.fn(async () => {
        if (phone.error) {
          throw Object.assign(new Error(phone.error), { code: phone.error });
        }
        return phone.answer;
      }),
      keepAwake: jest.fn(),
    },
  };
});

/** Nothing is drawn in tests, but what goes on the map can be looked at. */
jest.mock('@maplibre/maplibre-react-native', () => {
  const { createElement, useImperativeHandle } = require('react');
  const { View } = require('react-native');
  const phone = {
    zoomTo: jest.fn(),
    easeTo: jest.fn(),
    // A thousand points for each degree, and north is up.
    map: {
      getZoom: async () => 12,
      project: async ([lng, lat]) => [lng * 1000, -lat * 1000],
    },
  };
  const handles = { Map: phone.map, Camera: phone };
  const part = name => {
    const Part = ({ children, ref, ...props }) => {
      useImperativeHandle(ref, () => handles[name]);
      return createElement(View, { ...props, testID: name }, children);
    };
    return Part;
  };
  return {
    phone,
    ...Object.fromEntries(
      ['Map', 'Camera', 'Marker', 'GeoJSONSource', 'Layer'].map(name => [
        name,
        part(name),
      ]),
    ),
  };
});
