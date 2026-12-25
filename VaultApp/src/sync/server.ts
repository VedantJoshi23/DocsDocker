import native from '../native/NativeVaultSync';

/** A small part of what Supabase offers: sign in, add, read. */

const LIMIT_MS = 30_000;

export interface Session {
  access: string;
  refresh: string;
  /** On this phone's clock. */
  until: number;
  account: string;
}

export type Trouble =
  | 'offline'
  /** Wrong email or password. */
  | 'wrongPassword'
  /** The sign-in has run out, or was ended from elsewhere. */
  | 'signedOut'
  /** The person logged this phone out, from another one. */
  | 'loggedOut'
  /** 1-sync.sql has not been run in this project. */
  | 'notPrepared'
  | 'busy'
  /** This account signs its changes by now, and this one was not signed. */
  | 'unsigned'
  | 'other';

/** Carries a kind, never an address or an answer from the server. */
export class ServerError extends Error {
  constructor(readonly trouble: Trouble, readonly status = 0) {
    super(trouble);
  }
}

const place = native?.server() ?? { url: '', key: '' };

/** False in a build without server.properties. */
export const hasServer = place.url !== '';

async function ask(
  path: string,
  method: 'GET' | 'POST' | 'DELETE',
  {
    session,
    body,
    prefer,
  }: Partial<Record<'session' | 'prefer', string>> & {
    body?: unknown;
  } = {},
): Promise<{ status: number; answer: unknown }> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), LIMIT_MS);
  try {
    const response = await fetch(`${place.url}/${path}`, {
      method,
      signal: stop.signal,
      headers: {
        apikey: place.key,
        ...(session ? { Authorization: `Bearer ${session}` } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(prefer ? { Prefer: prefer } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    let answer: unknown = null;
    try {
      answer = text ? JSON.parse(text) : null;
    } catch {
      // A page from a Wi-Fi sign-in, for example.
      if (response.ok) {
        throw new ServerError('offline');
      }
    }
    return { status: response.status, answer };
  } catch (error) {
    throw error instanceof ServerError ? error : new ServerError('offline');
  } finally {
    clearTimeout(timer);
  }
}

function troubleOf(status: number, answer: unknown): Trouble {
  const code = (answer as { code?: unknown } | null)?.code;
  if (['PGRST202', 'PGRST205', '42P01'].includes(String(code))) {
    return 'notPrepared';
  }
  if (code === 'VT001') {
    return 'unsigned';
  }
  if (status === 401 || status === 403) {
    return 'signedOut';
  }
  return status === 429 || status >= 500 ? 'busy' : 'other';
}

function sessionFrom(answer: unknown): Session {
  const { access_token, refresh_token, expires_in, user } = answer as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    user: { id: string };
  };
  // The id becomes part of file names and labels.
  if (!access_token || !refresh_token || !/^[0-9a-f-]{36}$/.test(user?.id)) {
    throw new ServerError('other');
  }
  return {
    access: access_token,
    refresh: refresh_token,
    until: Date.now() + expires_in * 1000,
    account: user.id,
  };
}

export async function signIn(
  email: string,
  password: string,
): Promise<Session> {
  const { status, answer } = await ask(
    'auth/v1/token?grant_type=password',
    'POST',
    { body: { email, password } },
  );
  if (status !== 200) {
    throw new ServerError(
      status === 400 ? 'wrongPassword' : troubleOf(status, answer),
      status,
    );
  }
  return sessionFrom(answer);
}

/** What Supabase says once a sign-in was ended, and not merely ran out. */
const wasEnded = (answer: unknown) =>
  ['session_not_found', 'refresh_token_not_found'].includes(
    String((answer as { error_code?: unknown } | null)?.error_code),
  );

/**
 * The rest of the server only looks at the pass, which stays good for up to an
 * hour after the sign-in was ended. This asks whether there still is one.
 */
export async function checkSession(session: string) {
  const { status, answer } = await ask('auth/v1/user', 'GET', { session });
  if (wasEnded(answer)) {
    throw new ServerError('loggedOut', status);
  }
  if (status !== 200) {
    throw new ServerError(troubleOf(status, answer), status);
  }
}

/** Each refresh token works once, so the answer has to be kept at once. */
export async function renew(session: Session): Promise<Session> {
  const { status, answer } = await ask(
    'auth/v1/token?grant_type=refresh_token',
    'POST',
    { body: { refresh_token: session.refresh } },
  );
  if (status !== 200) {
    throw new ServerError(
      wasEnded(answer)
        ? 'loggedOut'
        : status >= 400 && status < 500 && status !== 429
        ? 'signedOut'
        : 'busy',
      status,
    );
  }
  return sessionFrom(answer);
}

/** Ends the sign-in of this phone, or those of all the others. */
export async function endSessions(session: string, whose: 'local' | 'others') {
  const { status, answer } = await ask(
    `auth/v1/logout?scope=${whose}`,
    'POST',
    { session },
  );
  if (wasEnded(answer)) {
    throw new ServerError('loggedOut', status);
  }
  if (status !== 204 && status !== 200) {
    throw new ServerError(troubleOf(status, answer), status);
  }
}

export interface SentChange {
  id: string;
  body: string;
  secret: string | null;
  sig?: string | null;
}
export type StoredChange = SentChange & {
  seq: number;
  /** Who added it, if it was not the person themselves. */
  author?: string | null;
};

export async function readLock(session: string): Promise<string | null> {
  const { status, answer } = await ask('rest/v1/account?select=lock', 'GET', {
    session,
  });
  if (status !== 200) {
    throw new ServerError(troubleOf(status, answer), status);
  }
  return (answer as { lock: string }[])[0]?.lock ?? null;
}

/** False if another phone was quicker. */
export async function addLock(session: string, lock: string) {
  const { status, answer } = await ask('rest/v1/account', 'POST', {
    session,
    body: { lock },
    prefer: 'return=minimal',
  });
  if (status === 409) {
    return false;
  }
  if (status !== 201) {
    throw new ServerError(troubleOf(status, answer), status);
  }
  return true;
}

/** Sending the same change twice does no harm. */
export async function addChanges(session: string, changes: SentChange[]) {
  const { status, answer } = await ask(
    'rest/v1/change?on_conflict=account,id',
    'POST',
    {
      session,
      body: changes,
      prefer: 'resolution=ignore-duplicates,return=minimal',
    },
  );
  if (status !== 201 && status !== 200) {
    throw new ServerError(troubleOf(status, answer), status);
  }
}

export async function readChanges(
  session: string,
  after: number,
  limit: number,
): Promise<StoredChange[]> {
  const { status, answer } = await ask(
    // All columns: a server without 2-family.sql has fewer of them.
    `rest/v1/change?select=*&seq=gt.${after}&order=seq&limit=${limit}`,
    'GET',
    { session },
  );
  if (status !== 200) {
    throw new ServerError(troubleOf(status, answer), status);
  }
  return answer as StoredChange[];
}

/** Permission for one relative to see one person's vault. */
export interface Share {
  owner: string;
  id: string;
  relative: string;
  nominee: boolean;
  letter: string;
  ended_at: string | null;
}

/** Those the person gave and those they were given, the ended ones too. */
export async function readShares(session: string): Promise<Share[]> {
  const { status, answer } = await ask('rest/v1/share?select=*', 'GET', {
    session,
  });
  if (status !== 200) {
    throw new ServerError(troubleOf(status, answer), status);
  }
  return answer as Share[];
}

export async function addShare(
  session: string,
  share: Omit<Share, 'owner' | 'ended_at'>,
) {
  const { status, answer } = await ask('rest/v1/share', 'POST', {
    session,
    body: share,
    prefer: 'return=minimal',
  });
  // 409: another phone of this person was quicker.
  if (status !== 201 && status !== 409) {
    throw new ServerError(troubleOf(status, answer), status);
  }
}

async function run(session: string, what: string, body: object) {
  const { status, answer } = await ask(`rest/v1/rpc/${what}`, 'POST', {
    session,
    body,
  });
  if (status !== 200 && status !== 204) {
    // The sign-in was fine a moment ago. This one thing is not allowed.
    throw new ServerError(
      status === 403 ? 'other' : troubleOf(status, answer),
      status,
    );
  }
  return answer;
}

export const endShare = (session: string, id: string) =>
  run(session, 'end_share', { which: id });

/** From the vault of a relative. Nothing if it is not shared any more. */
export const readChangesOf = (
  session: string,
  owner: string,
  after: number,
  limit: number,
) =>
  run(session, 'changes_of', {
    whose: owner,
    above: after,
    up_to: limit,
  }) as Promise<StoredChange[]>;

export const addChangesFor = (
  session: string,
  owner: string,
  changes: SentChange[],
) => run(session, 'add_for', { whose: owner, changes });

/** Files the server cannot find, or may not remove, are left out silently. */
export async function removeFiles(session: string, paths: string[]) {
  const { status, answer } = await ask('storage/v1/object/vault', 'DELETE', {
    session,
    body: { prefixes: paths },
  });
  if (status !== 200) {
    throw new ServerError(troubleOf(status, answer), status);
  }
}

/** Removes entries of this person. Gives back which of the files are still there. */
export const erase = (session: string, ids: string[], files: string[]) =>
  run(session, 'erase', { ids, files }) as Promise<string[]>;

const fileTrouble = (error: unknown) =>
  new ServerError(
    (error as { code?: string }).code === 'offline' ? 'offline' : 'other',
  );

export async function sendFile(
  session: string,
  path: string,
  key: string,
  data: ArrayBuffer,
) {
  const status = await native!
    .send(data, key, path, session)
    .catch(error => Promise.reject(fileTrouble(error)));
  // 409: it arrived earlier, but the answer got lost.
  if (status !== 200 && status !== 409) {
    throw new ServerError(troubleOf(status, null), status);
  }
}

export async function fetchFile(
  session: string,
  path: string,
  key: string,
): Promise<ArrayBuffer> {
  const status = await native!
    .receive(path, key, session)
    .catch(error => Promise.reject(fileTrouble(error)));
  if (status !== 200) {
    throw new ServerError(troubleOf(status, null), status);
  }
  return native!.received();
}
