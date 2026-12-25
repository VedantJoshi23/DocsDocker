import React, { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Button } from '../../components/Button';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Txt } from '../../components/Txt';
import files from '../../native/NativeVaultFiles';
import type { Target } from '../../number-access';
import { body, colors, space } from '../../theme';
import { say, useMessage } from '../../vault/message';
import { goBack, open } from '../../vault/navigate';
import { usePeople } from '../../vault/people';
import { useFormTargets } from '../../vault/useFormTargets';
import { myCode } from '../family';
import { QrCode, squaresOf } from '../QrCode';

const LARGEST = 420;

/** Hands the code to another app as a picture. Nothing is written to the phone. */
async function send(code: string, name: string) {
  try {
    await files!.shareCode(
      squaresOf(code),
      `${name}\nTo let me see your vault, open My family in Oritra and choose this picture.`,
      `Oritra code of ${name}.png`,
    );
  } catch {
    say('The code could not be sent.');
  }
}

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

  const message = useMessage(s => s.message);
  const targets: Target[] = owner
    ? [
        ...(code
          ? [
              {
                id: 'send',
                label: 'Send my code',
                kicker: 'OPENING' as const,
                run: () => {
                  send(code, owner.name);
                },
              },
            ]
          : []),
        { id: 'done', label: 'Done', kicker: 'CHOOSING', run: goBack },
      ]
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
        meta={message ?? 'FOR A RELATIVE'}
        onBack={goBack}
      />
      <View style={styles.block}>
        <Txt style={body(17)}>
          {owner
            ? 'On their phone, your relative opens My family and presses “Let someone see my vault”. Then they scan this code. If they are not with you, send it to them.'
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
        {targets.map(({ id, label, run }, i) =>
          i === 0 ? (
            <PrimaryAction
              key={id}
              label={label.toUpperCase()}
              n={numberOf(id)}
              size={18}
              onPress={run}
            />
          ) : (
            <Button
              key={id}
              label={label.toUpperCase()}
              n={numberOf(id)}
              variant="secondary"
              size={17}
              onPress={run}
            />
          ),
        )}
        {owner && (
          <Txt style={body(16, { color: colors.ink60 })}>
            The code opens nothing of yours. Your relative can keep the picture
            among their photos and choose it from there.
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
