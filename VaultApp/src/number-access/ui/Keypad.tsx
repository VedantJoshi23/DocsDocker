import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Txt } from '../../components/Txt';
import { colors, mono, space } from '../../theme';
import type { KeypadKey, KeypadPage } from '../core/keypad';

const COLUMNS = 3;

const inRows = (keys: KeypadKey[]) =>
  Array.from({ length: Math.ceil(keys.length / COLUMNS) }, (_, i) =>
    keys.slice(i * COLUMNS, (i + 1) * COLUMNS),
  );

interface Props {
  pages: KeypadPage[];
  onPress: (input: string | number) => void;
}

/** One page of keys, with 0 and the way to the next page always at the bottom. */
export function Keypad({ pages, onPress }: Props) {
  const [name, setName] = useState(pages[0].name);
  // A search or filter can take the page away: start again from the digits.
  const current = Math.max(
    0,
    pages.findIndex(p => p.name === name),
  );
  const next = (current + 1) % pages.length;

  return (
    <View style={styles.grid}>
      {pages[current].groups.flatMap(inRows).map(row => (
        <View key={row[0].text} style={styles.row}>
          {row.map(key => (
            <Key
              key={key.text}
              label={key.spoken}
              text={key.text}
              small={typeof key.submit === 'string'}
              onPress={() => onPress(key.submit)}
            />
          ))}
          {Array.from({ length: COLUMNS - row.length }, (_, i) => (
            <View key={i} style={styles.gap} />
          ))}
        </View>
      ))}
      <View style={styles.row}>
        <Key label="0, back" text="0 ←" onPress={() => onPress(0)} />
        {next === current ? (
          <View style={[styles.gap, styles.wide]} />
        ) : (
          <Key
            label={pages[next].spokenName}
            text={`${pages[next].name} →`}
            small
            wide
            onPress={() => setName(pages[next].name)}
          />
        )}
      </View>
    </View>
  );
}

function Key({
  label,
  text,
  small = false,
  wide = false,
  onPress,
}: {
  label: string;
  text: string;
  small?: boolean;
  wide?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.key,
        wide && styles.wide,
        pressed && styles.pressed,
      ]}
    >
      <Txt style={small ? styles.word : styles.digit}>{text}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { gap: 6, marginTop: 10 },
  row: { flexDirection: 'row', gap: 6 },
  key: {
    flex: 1,
    minHeight: space.minTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.divider,
  },
  // Two columns and the gap between them.
  wide: { flex: 2, flexBasis: 6 },
  gap: { flex: 1, borderWidth: 1, borderColor: 'transparent' },
  pressed: { backgroundColor: colors.accent200 },
  digit: mono(19, { medium: true, tracking: 0, height: 1.2 }),
  word: mono(13, { medium: true, tracking: 0, height: 1.2 }),
});
