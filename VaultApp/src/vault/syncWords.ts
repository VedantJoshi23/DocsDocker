import type { Problem, useSync } from '../sync/sync';
import { momentInWords } from './dates';

type Sync = ReturnType<typeof useSync.getState>;

const problems: Record<Problem, string> = {
  offline:
    'The server could not be reached. Oritra works without it and tries again later.',
  wrongPassword: 'The email or the password is not right.',
  signedOut: 'Please sign in again. Nothing on this phone is lost.',
  loggedOut: 'This phone was logged out from another phone of yours.',
  notPrepared:
    'The server is not ready yet. The script in server/1-sync.sql has to be run there once.',
  unsigned:
    'Another phone of yours has a newer version of Oritra. Please update this one.',
  busy: 'The server is busy. Oritra tries again later.',
  other: 'Something did not work. Oritra tries again later.',
  unsent:
    'Something on this phone has not reached your account yet, and logging out would lose it. Please sign in and compare first, with the internet on.',
  newerApp:
    'Another phone has a newer version of Oritra. Please update this one.',
  otherAccount:
    'This phone belongs to another account. Please use the email shown here.',
};

export const problemInWords = (problem: Problem) => problems[problem];

/** One line for Home. */
export function syncLine(sync: Sync): string {
  const { stage, signedIn, problem, at, busy, toSend, toFetch } = sync;
  if (stage !== 'on') {
    return stage === 'off'
      ? 'Keep the same documents on your new or second phone'
      : 'Not finished yet';
  }
  if (!signedIn) {
    return 'Please sign in again';
  }
  if (problem) {
    return problemInWords(problem);
  }
  if (busy) {
    return 'Comparing with your account…';
  }
  const left = toSend + toFetch;
  return `${at ? `Up to date on ${momentInWords(at)}` : 'Not compared yet'}${
    left > 0 ? ` · ${left} still to come` : ''
  }`;
}
