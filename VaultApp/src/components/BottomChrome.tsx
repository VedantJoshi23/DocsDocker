import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  View,
  type ImageSourcePropType,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ConfirmationStrip,
  LevelBars,
  ListeningPanel,
  useNumberAccess,
  useNumberAccessState,
} from '../number-access';
import { colors, mono } from '../theme';
import { Txt } from './Txt';

export interface ChromeTab {
  label: string;
  /** Lucide icon, drawn in one colour and tinted here. */
  icon: ImageSourcePropType;
  active: boolean;
  onPress: () => void;
}

interface Props {
  tabs: ChromeTab[];
  /** Replaces the heard phrase while an action message is showing. */
  toast?: string | null;
}

const HINT = 'SAY A NUMBER OR A NAME · 0 GOES BACK · “CLOSE” STOPS';
const NAME_HINT = 'SAY “VAULT” FIRST · FOR EXAMPLE, “VAULT, CLOSE”';

/** Confirmation strip, listening panel, then nav + SPEAK. */
export function BottomChrome({ tabs, toast = null }: Props) {
  const { bottom } = useSafeAreaInsets();
  const access = useNumberAccess();
  const listening = useNumberAccessState(s => s.listening);
  const voiceProblem = useNumberAccessState(s => s.voiceProblem);

  return (
    <View style={[styles.chrome, { paddingBottom: bottom }]}>
      <ConfirmationStrip />
      {listening && (
        <ListeningPanel
          hint={access.names() ? NAME_HINT : HINT}
          toast={toast}
        />
      )}
      <View style={styles.nav}>
        {tabs.map(({ label, icon, active, onPress }) => {
          return (
            <Pressable
              key={label}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: active }}
              onPress={() => {
                access.cancel();
                onPress();
              }}
              style={({ pressed }) => [
                styles.tab,
                active && styles.tabActive,
                pressed && styles.tabPressed,
              ]}
            >
              <Image
                source={icon}
                style={[styles.icon, active && styles.iconActive]}
              />
              <Txt style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {label}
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
    gap: 3,
    paddingTop: 6,
    paddingBottom: 6,
    borderTopWidth: 2,
    borderTopColor: 'transparent',
  },
  tabActive: { borderTopColor: colors.accent800 },
  tabPressed: { backgroundColor: colors.accent200 },
  icon: { width: 24, height: 24, tintColor: colors.ink60 },
  iconActive: { tintColor: colors.accent800 },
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
