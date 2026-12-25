import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { Txt } from '../../components/Txt';
import { useScreenTargets, type Target } from '../../number-access';
import { body, colors, space } from '../../theme';
import { pick, setReplaces, useArrival } from '../arrival';
import { useDocuments } from '../documents';
import { goBack } from '../navigate';
import type { VaultRoutes } from '../routes';

const ways = [
  {
    title: 'From DigiLocker, WhatsApp or email',
    text: 'Open the document there, press Share and choose Oritra.',
  },
  {
    title: 'From paper',
    text: 'Take a photo with your camera, then press the photo button above.',
  },
];

type Props = NativeStackScreenProps<VaultRoutes, 'Add'>;

export function AddScreen({ navigation }: Props) {
  const replaces = useArrival(s => s.replaces);
  const old = useDocuments(s => s.documents?.find(d => d.id === replaces));
  const [problem, setProblem] = useState<string | null>(null);
  const targets = useMemo(
    (): Target[] => [
      {
        id: 'photo',
        label: 'Choose a photo',
        kicker: 'OPENING',
        run: () => pick('photo').then(setProblem),
      },
      {
        id: 'file',
        label: 'Choose a file or PDF',
        kicker: 'OPENING',
        run: () => pick('file').then(setProblem),
      },
    ],
    [],
  );
  const numberOf = useScreenTargets(targets);

  // Going back without a file ends the replacing.
  useEffect(
    () =>
      navigation.addListener('beforeRemove', () => {
        if (useArrival.getState().current.stage === 'none') {
          setReplaces(null);
        }
      }),
    [navigation],
  );

  return (
    <Screen>
      <ScreenHeader
        title={old ? `New version of ${old.title}` : 'Add a document'}
        meta={
          old ? 'THE OLD ONE IS KEPT TOO' : 'PDFS AND PICTURES, UP TO 20 MB'
        }
        onBack={goBack}
      />
      <View style={styles.block}>
        {targets.map(({ id, label, run }) => (
          <PrimaryAction
            key={id}
            label={label.toUpperCase()}
            n={numberOf(id)}
            size={18}
            onPress={run}
          />
        ))}
        {problem && (
          <Txt accessibilityLiveRegion="polite" style={styles.problem}>
            {problem}
          </Txt>
        )}
      </View>
      <View style={styles.ways}>
        <SectionEyebrow>Other ways</SectionEyebrow>
        {ways.map(({ title, text }) => (
          <View key={title} style={styles.way}>
            <Txt style={body(17, { strong: true, height: 1.3 })}>{title}</Txt>
            <Txt style={body(16, { color: colors.ink60 })}>{text}</Txt>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { paddingTop: 20, paddingHorizontal: space.screenX, gap: 14 },
  problem: body(16),
  ways: { paddingTop: 28, paddingHorizontal: space.screenX, paddingBottom: 20 },
  way: { paddingTop: 12, gap: 2 },
});
