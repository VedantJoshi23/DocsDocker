import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { LayoutChangeEvent, ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppStore } from '../store/appStore';

const MARGIN = 16;

/**
 * Lets a voice or keypad command show its result when that part of the screen
 * is scrolled away. Spread `scrollProps` on Screen, put `onSectionLayout(key)`
 * on direct children of Screen, then call `reveal(key)`. Does nothing if the
 * section is already fully visible.
 */
export function useScrollReveal() {
  const { top: topInset } = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const view = useRef({ offset: 0, height: 0 });
  const sections = useRef(new Map<string, { top: number; bottom: number }>());

  const reveal = useCallback(
    (key: string) => {
      const section = sections.current.get(key);
      if (!section) {
        return;
      }
      const { offset, height } = view.current;
      if (section.bottom + MARGIN > offset + height) {
        scrollRef.current?.scrollTo({ y: section.bottom + MARGIN - height });
      } else if (section.top < offset + topInset) {
        scrollRef.current?.scrollTo({ y: Math.max(0, section.top - topInset) });
      }
    },
    [topInset],
  );

  const scrollProps = useMemo(
    () => ({
      scrollRef,
      onScroll: (offset: number) => {
        view.current.offset = offset;
      },
      onViewportHeight: (height: number) => {
        view.current.height = height;
      },
    }),
    [],
  );

  const onSectionLayout = (key: string) => (e: LayoutChangeEvent) => {
    const { y, height } = e.nativeEvent.layout;
    sections.current.set(key, { top: y, bottom: y + height });
  };

  return { scrollProps, onSectionLayout, reveal };
}

/** Returns the toast, revealing the section that shows it when it changes. */
export function useRevealedToast(reveal: (key: string) => void, key: string) {
  const toast = useAppStore(s => s.toast);
  useEffect(() => {
    if (toast !== null) {
      reveal(key);
    }
  }, [toast, reveal, key]);
  return toast;
}
