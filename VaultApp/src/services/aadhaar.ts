export interface AadhaarService {
  /** Asks UIDAI to text a one-time code to the registered mobile. */
  requestOtp(): Promise<void>;
}

/** STUB: sends no code and verifies nothing. */
export const aadhaar: AadhaarService = {
  async requestOtp() {},
};
