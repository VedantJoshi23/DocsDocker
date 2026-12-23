export interface PhoneService {
  call(number: string): Promise<void>;
}

/** STUB: dials nothing. Replace with Linking.openURL(`tel:…`). */
export const phone: PhoneService = {
  async call() {},
};
