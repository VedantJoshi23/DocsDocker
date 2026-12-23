import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BlueprintBox } from '../../components/BlueprintBox';
import { NumberBadge } from '../../components/NumberBadge';
import { PrimaryAction } from '../../components/PrimaryAction';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { Txt } from '../../components/Txt';
import { body, colors, mono } from '../../theme';

export function NumberAccessStep({ onNext }: { onNext: () => void }) {
  return (
    <>
      <BlueprintBox style={styles.card}>
        <SectionEyebrow>Number access</SectionEyebrow>
        <Txt style={styles.explainer}>
          Press the blue <Txt style={styles.strong}>SPEAK</Txt> button any time.
          Every card gets a number. Say the number — or the name — and the vault
          opens it. You can also type the number.
        </Txt>
        <View accessible style={styles.example}>
          <NumberBadge n={4} placement="inline" />
          <Txt style={styles.meaning}>= “four”, or “vehicle”</Txt>
        </View>
      </BlueprintBox>
      <PrimaryAction label="OPEN MY VAULT" size={16} onPress={onNext} />
    </>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, marginBottom: 16 },
  explainer: { ...body(14, { height: 1.55 }), marginTop: 12 },
  strong: body(14, { height: 1.55, strong: true }),
  example: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
  },
  meaning: mono(12, { color: colors.ink55 }),
});
