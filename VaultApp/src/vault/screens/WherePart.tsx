import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '../../components/Button';
import { Txt } from '../../components/Txt';
import { allowPosition } from '../../emergency/position';
import type { Target } from '../../number-access';
import { body } from '../../theme';

type State = 'allowed' | 'notAllowed' | 'off';

/** What to say, and the way out, while the position is not known. */
export const whereTargets = (state: State): Target[] =>
  state === 'allowed'
    ? []
    : [
        {
          id: 'position',
          label:
            state === 'off'
              ? 'Switch location on'
              : 'Let Oritra see where I am',
          kicker: 'OPENING',
          run: () => {
            allowPosition();
          },
        },
      ];

interface Props {
  state: State;
  numberOf: (id: string) => number | null;
}

export function WherePart({ state, numberOf }: Props) {
  const [target] = whereTargets(state);
  return (
    <View style={styles.part}>
      <Txt accessibilityLiveRegion="polite" style={body(17)}>
        {state === 'allowed'
          ? 'Finding where you are…'
          : state === 'off'
          ? "This phone's location is switched off, so Oritra cannot tell what is near you."
          : 'Oritra may not see where you are yet. It never leaves this phone, unless you send it for help.'}
      </Txt>
      {target && (
        <Button
          label={target.label.toUpperCase()}
          n={numberOf('position')}
          variant="secondary"
          size={16}
          onPress={target.run}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({ part: { gap: 12 } });
