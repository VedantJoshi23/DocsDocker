export interface SmsService {
  /** Rejects if the message could not be handed over for every recipient. */
  send(recipients: string[], body: string): Promise<void>;
}

/** STUB: sends nothing. Replace with a native SMS module. */
export const sms: SmsService = {
  async send() {},
};
