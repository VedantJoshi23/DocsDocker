import { create } from 'zustand';

const SHOWN_MS = 4000;

/** A short report such as "Saved", shown in the current screen's header. */
export const useMessage = create<{ message: string | null }>(() => ({
  message: null,
}));

let timer: ReturnType<typeof setTimeout> | undefined;

export function say(message: string) {
  clearTimeout(timer);
  useMessage.setState({ message });
  timer = setTimeout(() => useMessage.setState({ message: null }), SHOWN_MS);
}

export function clearMessage() {
  clearTimeout(timer);
  useMessage.setState({ message: null });
}
