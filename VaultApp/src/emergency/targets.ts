import help from '../native/NativeVaultHelp';
import type { Target } from '../number-access';
import { say } from '../vault/message';
import type { Card } from './card';
import { positionSoon } from './position';
import { helpMessage, phoneNumber } from './words';

/** India's emergency numbers. 112 reaches all of them. */
export const services = [
  { number: '108', label: 'AMBULANCE' },
  { number: '100', label: 'POLICE' },
  { number: '101', label: 'FIRE' },
  { number: '112', label: 'ANY HELP' },
];

const FIRST_FIX_LIMIT_MS = 5000;

export const contactTargetId = (id: string) => `contact:${id}`;
export const serviceTargetId = (number: string) => `service:${number}`;
export const SEND_TARGET_ID = 'send';

/** Android lets the person place the call, so Oritra never says it called. */
export async function call(number: string, name: string) {
  try {
    await help!.dial(number);
    say(`Press the call button to call ${name}`);
  } catch {
    say(`No phone app opened. Dial ${number} yourself.`);
  }
}

let writing = false;

/** Opens the message, ready to go. Oritra cannot see whether it is sent. */
async function writeMessage(card: Card | null) {
  if (writing) {
    return;
  }
  writing = true;
  try {
    say('Finding where you are…');
    const fix = await positionSoon(FIRST_FIX_LIMIT_MS);
    const numbers = (card?.contacts ?? [])
      .map(c => phoneNumber(c.phone))
      .filter((n): n is string => n !== null);
    await help!.message(
      [...new Set(numbers)],
      helpMessage(card, fix, Date.now()),
    );
    say(
      numbers.length > 0
        ? 'Not sent yet: press send in your messaging app'
        : 'Not sent yet: choose who gets it, then press send',
    );
  } catch {
    say('No messaging app opened. Call someone instead.');
  } finally {
    writing = false;
  }
}

const sentenceCase = (text: string) =>
  text.charAt(0) + text.slice(1).toLowerCase();

/** Spoken order: contacts, services, then send (even though it sits higher). */
export const emergencyTargets = (card: Card | null): Target[] => [
  ...(card?.contacts ?? []).map(
    (contact): Target => ({
      id: contactTargetId(contact.id),
      label: contact.name,
      kicker: 'CALLING',
      run: () =>
        call(phoneNumber(contact.phone) ?? contact.phone, contact.name),
    }),
  ),
  ...services.map(
    ({ number, label }): Target => ({
      id: serviceTargetId(number),
      label: `${sentenceCase(label)} ${number}`,
      kicker: 'CALLING',
      run: () => call(number, number),
    }),
  ),
  {
    id: SEND_TARGET_ID,
    label:
      card && !card.owner
        ? `Send location + details of ${card.name}`
        : 'Send location + details',
    kicker: 'SENDING',
    run: () => writeMessage(card),
  },
];
