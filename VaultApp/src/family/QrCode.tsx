import qrcode from 'qrcode-generator';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

/** Cameras need a light edge of four squares around the code. */
const EDGE = 4;

interface Props {
  text: string;
  /** Of the whole picture, edge included. */
  size: number;
  label: string;
}

/** Drawn from plain views: one for every run of dark squares. */
export function QrCode({ text, size, label }: Props) {
  const { runs, count } = useMemo(() => {
    const code = qrcode(0, 'M');
    code.addData(text, 'Byte');
    code.make();
    const squares = code.getModuleCount();
    const found: { row: number; from: number; length: number }[] = [];
    for (let row = 0; row < squares; row++) {
      for (let from = 0; from < squares; from++) {
        let length = 0;
        while (from + length < squares && code.isDark(row, from + length)) {
          length++;
        }
        if (length > 0) {
          found.push({ row, from, length });
          from += length;
        }
      }
    }
    return { runs: found, count: squares + 2 * EDGE };
  }, [text]);
  const square = size / count;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[styles.paper, { width: size, height: size }]}
    >
      {runs.map(({ row, from, length }) => (
        <View
          key={`${row}:${from}`}
          style={[
            styles.ink,
            {
              top: (row + EDGE) * square,
              left: (from + EDGE) * square,
              width: length * square,
              // A little more, so that no light line shows between rows.
              height: square + 0.5,
            },
          ]}
        />
      ))}
    </View>
  );
}

// Black on white whatever the theme: this one is for cameras.
const styles = StyleSheet.create({
  paper: { backgroundColor: '#ffffff' },
  ink: { position: 'absolute', backgroundColor: '#000000' },
});
