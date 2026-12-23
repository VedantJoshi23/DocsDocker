import { showToast } from '../store/appStore';
import { phone } from './phone';

export async function callWithToast(number: string, spokenAs = number) {
  try {
    await phone.call(number);
    showToast(`Calling ${spokenAs}`);
  } catch {
    showToast(`Could not call ${spokenAs}`);
  }
}
