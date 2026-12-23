import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Txt } from '../../components/Txt';
import { ALL_PLACES, nearbyFilters } from '../../data/vault';
import { body, colors, space } from '../../theme';

interface Props {
  selected: string;
  onSelect: (filter: string) => void;
}

export function FilterChips({ selected, onSelect }: Props) {
  return (
    <View style={styles.chips}>
      {nearbyFilters.map(filter => {
        const active = filter === selected;
        return (
          <Pressable
            key={filter}
            accessibilityRole="button"
            accessibilityLabel={
              filter === ALL_PLACES
                ? 'Show all places'
                : `Show only ${filter.toLowerCase()}`
            }
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(filter)}
            style={styles.target}
          >
            {({ pressed }) => (
              <View
                style={[
                  styles.chip,
                  active && styles.active,
                  pressed && styles.pressed,
                ]}
              >
                <Txt style={[styles.label, active && styles.activeLabel]}>
                  {filter}
                </Txt>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 6 },
  /** Full-size touch area around a deliberately small chip. */
  target: {
    minWidth: space.minTarget,
    minHeight: space.minTarget,
    justifyContent: 'center',
  },
  chip: {
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderWidth: 1,
    borderColor: colors.accent400,
  },
  active: { backgroundColor: colors.accent100 },
  pressed: { backgroundColor: colors.accent200 },
  label: {
    ...body(11, { color: colors.accent, height: 1.2 }),
    letterSpacing: 0.22,
  },
  activeLabel: { color: colors.accent800 },
});
