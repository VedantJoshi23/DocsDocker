import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button } from '../../components/Button';
import { Txt } from '../../components/Txt';
import { body, colors, cond, mono, space } from '../../theme';
import type { VoiceProblem } from '../core/speech';
import { keypadPages } from '../core/keypad';
import { suggestPhrases } from '../core/phrases';
import { needsYes } from '../core/types';
import { useNumberAccess, useNumberAccessState } from './context';
import { Keypad } from './Keypad';
import { LevelBars } from './LevelBars';

const PROBLEMS: Record<VoiceProblem, string> = {
  denied: 'Microphone is off. Type a number.',
  unavailable: 'Voice is not available. Type a number.',
};

interface Props {
  hint: string;
  /** Replaces the heard phrase while an action message is showing. */
  toast: string | null;
}

export function ListeningPanel({ hint, toast }: Props) {
  const access = useNumberAccess();
  const heard = useNumberAccessState(s => s.heard);
  const problem = useNumberAccessState(s => s.voiceProblem);
  // Other suggestions would only distract from a question.
  const asking = useNumberAccessState(
    s => s.pending !== null && needsYes(s.pending),
  );
  const keypad = useNumberAccessState(s => s.keypad);
  const targets = useNumberAccessState(s => s.targets);
  const commands = useNumberAccessState(s => s.commands);

  return (
    <View style={styles.panel}>
      <View style={styles.top}>
        {problem === null && <LevelBars count={4} color={colors.accent800} />}
        <Txt accessibilityLiveRegion="polite" style={styles.heard}>
          {toast ?? heard ?? (problem ? PROBLEMS[problem] : 'Listening…')}
        </Txt>
        <Button
          label={keypad ? 'PHRASES' : 'KEYPAD'}
          variant="ghost"
          size={12}
          style={styles.ghost}
          onPress={access.toggleKeypad}
        />
        <Button
          label="CLOSE"
          variant="ghost"
          size={12}
          style={styles.ghost}
          onPress={access.close}
        />
      </View>
      {problem === null && !asking && <Txt style={styles.hint}>{hint}</Txt>}

      {keypad && (
        <Keypad
          pages={keypadPages(targets, access.globalCommands, commands)}
          onPress={access.submit}
        />
      )}
      {!keypad && !asking && (
        <>
          <View style={styles.chips}>
            {suggestPhrases(targets, commands).map(phrase => (
              <Pressable
                key={phrase}
                accessibilityRole="button"
                onPress={() => access.submit(phrase)}
                style={({ pressed }) => [
                  styles.chip,
                  pressed && styles.pressed,
                ]}
              >
                <Txt style={styles.chipLabel}>{`“${phrase}”`}</Txt>
              </Pressable>
            ))}
          </View>
          <Txt style={styles.caption}>OR TAP A PHRASE</Txt>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    paddingTop: 8,
    paddingHorizontal: space.screenX,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    backgroundColor: colors.accent100,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  heard: { ...cond(17), flex: 1 },
  ghost: { paddingHorizontal: 8 },
  hint: mono(10, { color: colors.accent800 }),
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  chip: {
    minHeight: space.minTarget,
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.accent400,
  },
  pressed: { backgroundColor: colors.accent200 },
  chipLabel: body(13, { color: colors.accent800, height: 1.2 }),
  caption: { ...mono(9.5, { color: colors.ink45 }), marginTop: 7 },
});
