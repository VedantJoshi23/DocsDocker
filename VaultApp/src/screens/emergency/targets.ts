import { contacts, location, services, sosScript } from '../../data/vault';
import type { Target } from '../../number-access';
import { callWithToast } from '../../services/callWithToast';
import { sms } from '../../services/sms';
import { showToast } from '../../store/appStore';

export const contactTargetId = (name: string) => `contact:${name}`;
export const serviceTargetId = (number: string) => `service:${number}`;
export const SEND_TARGET_ID = 'send';

/** Everything the screen promises to send: where, then the read-out lines. */
export const sosMessage = [
  location.address,
  location.landmark,
  location.coords,
  ...sosScript,
].join('\n');

async function sendToAll() {
  try {
    await sms.send(
      contacts.map(c => c.phone),
      sosMessage,
    );
    // The SMS service is a stub: never say that help is on its way.
    showToast('Demo: nothing was sent');
  } catch {
    showToast('Not sent — call a contact instead');
  }
}

const sentenceCase = (text: string) =>
  text.charAt(0) + text.slice(1).toLowerCase();

/** Spoken order: contacts, services, then send (even though it sits higher). */
export const emergencyTargets: Target[] = [
  ...contacts.map(
    (contact): Target => ({
      id: contactTargetId(contact.name),
      label: contact.name,
      kicker: 'CALLING',
      run: () => callWithToast(contact.phone, contact.name),
    }),
  ),
  ...services.map(
    (service): Target => ({
      id: serviceTargetId(service.number),
      label: `${sentenceCase(service.label)} ${service.number}`,
      kicker: 'CALLING',
      run: () => callWithToast(service.number),
    }),
  ),
  {
    id: SEND_TARGET_ID,
    label: 'Send location + details',
    kicker: 'SENDING',
    run: sendToAll,
  },
];
