/**
 * For Jest: the app's requests go to the real scripts, in pretend.mjs. It runs in
 * a worker, because Postgres does not load inside Jest itself.
 */
/* global Buffer */
const { ed25519, x25519 } = require('@noble/curves/ed25519.js');
const { Worker } = process.getBuiltinModule('node:worker_threads');
const { join } = process.getBuiltinModule('node:path');

const bytes = hex => Uint8Array.from(Buffer.from(hex, 'hex'));
const hex = data => Buffer.from(data).toString('hex');
const text = words => Uint8Array.from(Buffer.from(words, 'utf8'));

function startServer() {
  const worker = new Worker(join(__dirname, 'pretend.mjs'));
  const waiting = new Map();
  let count = 0;
  worker.on('message', ({ n, ...answer }) => {
    waiting.get(n)(answer);
    waiting.delete(n);
  });
  const send = (method, path, who, body) =>
    new Promise(resolve => {
      waiting.set(++count, resolve);
      worker.postMessage({ n: count, method, path, who, body });
    });
  const behind = async (path, body) => {
    const { status, answer } = await send('DO', path, null, body);
    if (status !== 200) {
      throw new Error(answer.message);
    }
    return answer;
  };
  /** The scrambled files. The database only knows their names. */
  const files = new Map();
  let got = null;

  /** Whoever signs in is told by the email: "asha" has the account in `people`. */
  const people = {};
  const reply = (status, answer) => ({
    ok: status < 300,
    status,
    text: async () => (answer === undefined ? '' : JSON.stringify(answer)),
  });

  return {
    files,
    people,
    runScript: name => behind('script', name),
    sql: (sql, params = []) => behind('sql', { sql, params }),
    /** Everybody is known, and nobody has anything yet. */
    startAgain: async () => {
      files.clear();
      await behind('sql', { sql: 'delete from storage.objects' });
      await behind('sql', { sql: 'delete from auth.users' });
      for (const id of Object.values(people)) {
        await behind('sql', {
          sql: 'insert into auth.users values ($1)',
          params: [id],
        });
      }
    },
    stop: () => worker.terminate(),
    /** The session is simply the account. */
    fetch: async (url, { method, headers, body }) => {
      const path = url.replace(/^https:\/\/[^/]*\//, '');
      const sent = body ? JSON.parse(body) : undefined;
      if (path.startsWith('auth/v1/user')) {
        return reply(200, {});
      }
      if (path.startsWith('auth/v1/logout')) {
        return reply(204);
      }
      if (path.startsWith('auth/')) {
        const id = people[sent.email?.split('@')[0]] ?? sent.refresh_token;
        return id && sent.password !== 'wrong'
          ? reply(200, {
              access_token: id,
              refresh_token: id,
              expires_in: 3600,
              user: { id },
            })
          : reply(400, {});
      }
      const { status, answer } = await send(
        method,
        path.replace('rest/v1/', ''),
        headers.Authorization.replace('Bearer ', ''),
        sent,
      );
      if (method === 'DELETE' && status === 200) {
        answer.forEach(({ name }) => files.delete(name));
      }
      return reply(
        status === 200 && method === 'POST' && !path.includes('rpc')
          ? 201
          : status,
        answer,
      );
    },
    /** The Android side of it. */
    native: {
      server: () => ({ url: 'https://example.test', key: 'k' }),
      send: async (data, key, path, who) => {
        const { status } = await send('POST', 'file', who, path);
        if (status === 200) {
          files.set(path, { key, data: new Uint8Array(data).slice() });
        }
        return status;
      },
      receive: async (path, key, who) => {
        const { status } = await send('GET', 'file', who, path);
        const file = files.get(path);
        if (status === 200 && file.key !== key) {
          throw Object.assign(new Error('damaged'), { code: 'damaged' });
        }
        got = status === 200 ? file.data.slice().buffer : null;
        return status;
      },
      received: () => got,
      signKey: secret => hex(ed25519.getPublicKey(bytes(secret))),
      sign: (secret, words) => hex(ed25519.sign(text(words), bytes(secret))),
      isSigned: (key, words, signature) => {
        try {
          return ed25519.verify(bytes(signature), text(words), bytes(key));
        } catch {
          return false;
        }
      },
      boxKey: secret => hex(x25519.getPublicKey(bytes(secret))),
      agree: (secret, key) =>
        hex(x25519.getSharedSecret(bytes(secret), bytes(key))),
      scan: async () => null,
    },
  };
}

module.exports = { startServer };
