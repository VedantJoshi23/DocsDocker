import type { Fix } from '../native/NativeVaultHelp';
import { today, type Day } from '../vault/dates';
import type { Card } from './card';

/** Older than this, the person may well be somewhere else by now. */
export const OLD_FIX_MS = 10 * 60_000;

export function ageInYears(born: Day, now: Day = today()): number {
  const [y, m, d] = born.split('-').map(Number);
  const [ny, nm, nd] = now.split('-').map(Number);
  return ny - y - (nm < m || (nm === m && nd < d) ? 1 : 0);
}

/** "Asha Patel, 61" */
export const nameAndAge = ({ name, born }: Card) =>
  born ? `${name}, ${ageInYears(born)}` : name;

export function timeAgo(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) {
    return 'just now';
  }
  const [n, unit] =
    minutes < 60
      ? [minutes, 'minute']
      : minutes < 48 * 60
      ? [Math.floor(minutes / 60), 'hour']
      : [Math.floor(minutes / 60 / 24), 'day'];
  return `${n} ${unit}${n === 1 ? '' : 's'} ago`;
}

/** Five decimals are about one metre. */
export const coordinates = ({ latitude, longitude }: Fix) =>
  `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

export function distance(metres: number): string {
  return metres < 1000
    ? `${Math.max(1, Math.round(metres))} m`
    : `${(metres / 1000).toFixed(1)} km`;
}

const sentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);

function health(card: Card): string[] {
  return [
    card.blood && `Blood group ${card.blood}.`,
    card.allergies && `Allergies: ${sentence(card.allergies)}`,
    card.illnesses && `Illnesses: ${sentence(card.illnesses)}`,
    card.medicines && `Medicines: ${sentence(card.medicines)}`,
  ].filter((line): line is string => Boolean(line));
}

const home = ({ home: address, wayThere }: Card) =>
  address &&
  [address, wayThere]
    .filter(Boolean)
    .map(t => sentence(t!))
    .join(' ');

/** What the person on the emergency line asks for, ready to read out. */
export function linesToRead(card: Card | null, fix: Fix | null, now: number) {
  const lines: string[] = [];
  if (card) {
    const [first, ...rest] = health(card);
    lines.push([sentence(nameAndAge(card)), first].filter(Boolean).join(' '));
    if (rest.length > 0) {
      lines.push(rest.join(' '));
    }
  }
  if (fix && now - fix.time < OLD_FIX_MS) {
    lines.push(
      `The phone is at latitude ${fix.latitude.toFixed(5)}, ` +
        `longitude ${fix.longitude.toFixed(5)}, ` +
        `within ${distance(fix.accuracy)}.`,
    );
  }
  if (card) {
    const address = home(card);
    if (address) {
      lines.push(`Home: ${address}`);
    }
    const [contact] = card.contacts;
    if (contact) {
      const who = [contact.name, contact.relation].filter(Boolean).join(', ');
      lines.push(`Another number to call: ${contact.phone} (${who}).`);
    }
  }
  return lines;
}

/** The message to the contacts. Always says how old the position is. */
export function helpMessage(card: Card | null, fix: Fix | null, now: number) {
  const lines = [
    card ? `SOS. ${card.name} needs help.` : 'SOS. I need help.',
    fix
      ? `The phone was here ${timeAgo(now - fix.time)}, within ${distance(
          fix.accuracy,
        )}: https://maps.google.com/?q=${coordinates(fix).replace(' ', '')}`
      : 'The position is not known.',
  ];
  if (card) {
    lines.push(...health(card));
    const address = home(card);
    if (address) {
      lines.push(`Home: ${address}`);
    }
  }
  return lines.join('\n');
}

/** Digits as the dialler wants them; null if it cannot be a full number. */
export function phoneNumber(typed: string): string | null {
  const number = typed.replace(/[\s().-]/g, '');
  return /^\+?\d{10,15}$/.test(number) ? number : null;
}
