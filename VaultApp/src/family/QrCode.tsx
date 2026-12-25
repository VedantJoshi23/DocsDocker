import qrcode from 'qrcode-generator';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

/** Cameras need a light edge of four squares around the code. */
const EDGE = 4;

/** A line of text for every row, with a 1 for every dark square. */
export function squaresOf(text: string): string[] {
  const code = qrcode(0, 'M');
  code.addData(text, 'Byte');
  code.make();
  const all = Array.from({ length: code.getModuleCount() }, (_, i) => i);
  return all.map(y => all.map(x => (code.isDark(y, x) ? '1' : '0')).join(''));
}

interface Props {
  text: string;
  /** Of the whole picture, edge included. */
  size: number;
  label: string;
}

/** Drawn from plain views: one for every run of dark squares. */
export function QrCode({ text, size, label }: Props) {
  const { runs, count } = useMemo(() => {
    const rows = squaresOf(text);
    return {
      runs: rows.flatMap((squares, row) =>
        [...squares.matchAll(/1+/g)].map(run => ({
          row,
          from: run.index,
          length: run[0].length,
        })),
      ),
      count: rows.length + 2 * EDGE,
    };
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
