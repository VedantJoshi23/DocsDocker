import React, { type Ref } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';
import { body, colors, eyebrow, space } from '../theme';
import { NumberBadge } from './NumberBadge';
import { Txt } from './Txt';

interface Props extends TextInputProps {
  label: string;
  n?: number | null;
  /** What is wrong with the text, or a short explanation. */
  note?: string | null;
  inputRef?: Ref<TextInputInstance>;
}

/** A labelled box to type in. */
export function TextField({
  label,
  n = null,
  note,
  inputRef,
  style,
  ...input
}: Props) {
  return (
    <View>
      <View style={styles.label}>
        <NumberBadge n={n} placement="inline" />
        <Txt style={eyebrow}>{label}</Txt>
      </View>
      <TextInput
        ref={inputRef}
        accessibilityLabel={label}
        autoCorrect={false}
        spellCheck={false}
        maxFontSizeMultiplier={1.3}
        placeholderTextColor={colors.ink50}
        style={[styles.input, style]}
        {...input}
      />
      {note ? (
        <Txt accessibilityLiveRegion="polite" style={styles.note}>
          {note}
        </Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  input: {
    ...body(17),
    // A fixed line height misaligns single-line input text on iOS.
    lineHeight: undefined,
    minHeight: space.minTarget + 4,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.ink45,
  },
  note: { ...body(14, { color: colors.ink60 }), marginTop: 6 },
});
