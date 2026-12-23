import { showToast } from '../store/appStore';
import { phone } from './phone';

/** Calls are a stub, so the message must not suggest that anyone was rung. */
export async function callWithToast(number: string, spokenAs = number) {
  try {
    await phone.call(number);
    showToast(`Demo: ${spokenAs} was not called`);
  } catch {
    showToast(`Could not call ${spokenAs}`);
  }
}
