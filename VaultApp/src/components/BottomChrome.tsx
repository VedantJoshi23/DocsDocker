import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { copy } from '../data/vault';
import type { Destination, RootStackParamList } from '../navigation/routes';
import { TABS } from '../navigation/tabs';
import {
  ConfirmationStrip,
  LevelBars,
  ListeningPanel,
  useNumberAccess,
  useNumberAccessState,
} from '../number-access';
import { useAppStore } from '../store/appStore';
import { colors, mono } from '../theme';
import { Txt } from './Txt';

type ScreenName = keyof RootStackParamList;

interface Props {
  screen: ScreenName;
  onNavigate: (destination: Destination) => void;
}

/** Confirmation strip, listening panel, then nav + SPEAK. */
export function BottomChrome({ screen, onNavigate }: Props) {
  const { bottom } = useSafeAreaInsets();
  const access = useNumberAccess();
  const listening = useNumberAccessState(s => s.listening);
  const voiceProblem = useNumberAccessState(s => s.voiceProblem);
  const toast = useAppStore(s => s.toast);

  return (
    <View style={[styles.chrome, { paddingBottom: bottom }]}>
      <ConfirmationStrip />
      {listening && <ListeningPanel hint={copy.listenHint} toast={toast} />}
      <View style={styles.nav}>
        {TABS.map(tab => {
          const active = tab.screens.includes(screen);
          return (
            <Pressable
              key={tab.label}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                access.cancel();
                onNavigate(tab.to);
              }}
              style={({ pressed }) => [
                styles.tab,
                active && styles.tabActive,
                pressed && styles.tabPressed,
              ]}
            >
              {/* The key redraws it: Android smears a see-through border whose
                  colours change in place. */}
              <View
                key={String(active)}
                style={[styles.glyph, active && styles.glyphActive]}
              />
              <Txt style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {tab.label}
              </Txt>
            </Pressable>
          );
        })}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={listening ? 'Close number access' : 'Speak'}
          onPress={access.toggleListening}
          style={[styles.speak, listening && styles.speakLive]}
        >
          <LevelBars count={3} color={colors.bg} />
          <Txt numberOfLines={1} adjustsFontSizeToFit style={styles.speakLabel}>
            {listening ? (voiceProblem ? 'KEYPAD' : 'LISTENING') : 'SPEAK'}
          </Txt>
        </Pressable>
      </View>
    </View>
  );
}

const navText = mono(9.5, {
  color: colors.ink45,
  tracking: 0.08,
  medium: true,
  height: 1.2,
});

const styles = StyleSheet.create({
  chrome: {
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  nav: { flexDirection: 'row' },
  tab: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    gap: 4,
    paddingTop: 10,
    paddingBottom: 6,
    borderTopWidth: 2,
    borderTopColor: 'transparent',
  },
  tabActive: { borderTopColor: colors.accent800 },
  tabPressed: { backgroundColor: colors.accent200 },
  glyph: {
    width: 15,
    height: 15,
    borderWidth: 1.5,
    borderColor: colors.ink45,
  },
  glyphActive: {
    borderColor: colors.accent800,
    backgroundColor: colors.accent800,
  },
  tabLabel: { ...navText, textTransform: 'uppercase' },
  tabLabelActive: { color: colors.accent800 },
  speak: {
    width: 64,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    backgroundColor: colors.accent,
  },
  speakLive: { backgroundColor: colors.accent900 },
  speakLabel: { ...navText, color: colors.bg },
});
