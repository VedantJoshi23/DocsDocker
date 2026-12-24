import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '../../components/Button';
import { Txt } from '../../components/Txt';
import type { Target } from '../../number-access';
import { body } from '../../theme';

/** Removing asks once more. The two targets belong at the end of the list. */
export function removeTargets(
  asking: boolean,
  setAsking: (asking: boolean) => void,
  remove: () => void,
): Target[] {
  return asking
    ? [
        {
          id: 'remove-yes',
          label: 'Yes, remove it',
          kicker: 'SAVING',
          run: remove,
        },
        {
          id: 'remove-no',
          label: 'No, keep it',
          kicker: 'CHOOSING',
          run: () => setAsking(false),
        },
      ]
    : [
        {
          id: 'remove',
          label: 'Remove',
          kicker: 'CHOOSING',
          run: () => setAsking(true),
        },
      ];
}

interface Props {
  targets: Target[];
  numberOf: (id: string) => number | null;
  question: string;
}

export function RemovePart({ targets, numberOf, question }: Props) {
  return (
    <View style={styles.part}>
      {targets.length > 1 && (
        <Txt accessibilityLiveRegion="assertive" style={body(17)}>
          {question}
        </Txt>
      )}
      {targets.map(({ id, label, run }) => (
        <Button
          key={id}
          label={label.toUpperCase()}
          n={numberOf(id)}
          variant="secondary"
          size={17}
          onPress={run}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ part: { gap: 12, marginTop: 14 } });
