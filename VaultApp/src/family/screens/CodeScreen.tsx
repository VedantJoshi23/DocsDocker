import React, { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Txt } from '../../components/Txt';
import type { Target } from '../../number-access';
import { body, colors, space } from '../../theme';
import { goBack, open } from '../../vault/navigate';
import { usePeople } from '../../vault/people';
import { useFormTargets } from '../../vault/useFormTargets';
import { myCode } from '../family';
import { QrCode } from '../QrCode';

const LARGEST = 420;

/** Shown to a relative who wants to share their vault with this person. */
export function CodeScreen() {
  const { width } = useWindowDimensions();
  const owner = usePeople(s => s.people?.find(p => p.owner));
  const [code, setCode] = useState<string | null>(null);

  useEffect(() => {
    let stale = false;
    myCode().then(
      text => stale || setCode(text),
      () => {},
    );
    return () => {
      stale = true;
    };
  }, [owner]);

  const targets: Target[] = owner
    ? [{ id: 'done', label: 'Done', kicker: 'CHOOSING', run: goBack }]
    : [
        {
          id: 'person',
          label: 'Fill in my name',
          kicker: 'OPENING',
          run: () => open({ name: 'Person', params: {} }),
        },
      ];
  const numberOf = useFormTargets(targets);

  return (
    <Screen>
      <ScreenHeader
        title="My code"
        meta="FOR A RELATIVE TO SCAN"
        onBack={goBack}
      />
      <View style={styles.block}>
        <Txt style={body(17)}>
          {owner
            ? 'On their phone, your relative opens My family and presses “Let someone see my vault”. Then they scan this code.'
            : 'Please fill in your name first, so that your relative sees whose code it is.'}
        </Txt>
        {owner && code && (
          <View style={styles.code}>
            <QrCode
              text={code}
              size={Math.min(width - 2 * space.screenX, LARGEST)}
              label={`The code of ${owner.name}`}
            />
            <Txt style={body(19, { strong: true })}>{owner.name}</Txt>
          </View>
        )}
        {targets.map(({ id, label, run }) => (
          <PrimaryAction
            key={id}
            label={label.toUpperCase()}
            n={numberOf(id)}
            size={18}
            onPress={run}
          />
        ))}
        {owner && (
          <Txt style={body(16, { color: colors.ink60 })}>
            The code opens nothing of yours. If your relative lives far away,
            you can send them a photo of it, and they scan it from another
            screen.
          </Txt>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { paddingVertical: 18, paddingHorizontal: space.screenX, gap: 16 },
  code: { alignItems: 'center', gap: 10 },
});
