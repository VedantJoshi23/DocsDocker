import { useFocusEffect } from '@react-navigation/native';
import React, {
  createContext,
  useCallback,
  useContext,
  type ReactNode,
} from 'react';
import { useStore } from 'zustand';
import type { NumberAccess, NumberAccessState } from '../core/controller';
import type { Command, Target } from '../core/types';

interface ContextValue {
  access: NumberAccess;
  alwaysShowNumbers: boolean;
}

const Context = createContext<ContextValue | null>(null);

export function NumberAccessProvider({
  access,
  alwaysShowNumbers,
  children,
}: ContextValue & { children: ReactNode }) {
  const value = React.useMemo(
    () => ({ access, alwaysShowNumbers }),
    [access, alwaysShowNumbers],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

function useContextValue(): ContextValue {
  const value = useContext(Context);
  if (!value) {
    throw new Error('NumberAccessProvider is missing');
  }
  return value;
}

export function useNumberAccess(): NumberAccess {
  return useContextValue().access;
}

export function useNumberAccessState<T>(
  selector: (state: NumberAccessState) => T,
): T {
  return useStore(useNumberAccess().store, selector);
}

/** Badges show while listening, while a command is pending, or by preference. */
export function useNumbersVisible(): boolean {
  const { alwaysShowNumbers } = useContextValue();
  const active = useNumberAccessState(s => s.listening || s.pending !== null);
  return alwaysShowNumbers || active;
}

const noCommands: readonly Command[] = [];

/**
 * Registers the focused screen's targets, in reading order, and returns a
 * lookup from target id to its current number (null while hidden).
 * Pass memoised or constant arrays.
 */
export function useScreenTargets(
  targets: readonly Target[],
  commands: readonly Command[] = noCommands,
): (id: string) => number | null {
  const access = useNumberAccess();
  useFocusEffect(
    useCallback(
      () => access.setTargets(targets, commands),
      [access, targets, commands],
    ),
  );
  const visible = useNumbersVisible();
  return id => {
    const index = targets.findIndex(t => t.id === id);
    return visible && index >= 0 ? index + 1 : null;
  };
}
