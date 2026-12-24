import React from 'react';
import { StyleSheet, View } from 'react-native';
import { BlueprintBox } from '../../components/BlueprintBox';
import { ButtonFace } from '../../components/Button';
import { ListRowTile } from '../../components/ListRowTile';
import { NumberedLine } from '../../components/NumberedLine';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { SpecRow } from '../../components/SpecRow';
import { Txt } from '../../components/Txt';
import {
  useRevealedToast,
  useScrollReveal,
} from '../../components/useScrollReveal';
import {
  contacts,
  copy,
  location,
  services,
  sosScript,
} from '../../data/vault';
import { useScreenTargets } from '../../number-access';
import { body, colors, cond, mono, space } from '../../theme';
import { EmergencyHeader } from './EmergencyHeader';
import { ServiceTile } from '../../components/ServiceTile';
import {
  contactTargetId,
  emergencyTargets,
  SEND_TARGET_ID,
  serviceTargetId,
} from './targets';

const runTarget = (id: string) =>
  emergencyTargets.find(t => t.id === id)?.run();

/**
 * The section order is deliberate; do not rearrange it. Until the app reads the
 * phone's position and really sends, the screen says that both are samples: in
 * an emergency nobody may trust them.
 */
export function EmergencyScreen() {
  const numberOf = useScreenTargets(emergencyTargets);
  const { scrollProps, onSectionLayout, reveal } = useScrollReveal();
  const toast = useRevealedToast(reveal, SEND_TARGET_ID);

  return (
    <Screen statusBarColor={colors.accent900} {...scrollProps}>
      <EmergencyHeader />

      <View style={styles.block}>
        <BlueprintBox>
          <SectionEyebrow>Sample address — not where you are</SectionEyebrow>
          <Txt style={styles.address}>{location.address}</Txt>
          <Txt style={styles.landmark}>{location.landmark}</Txt>
          <SpecRow label="Coordinates" value={location.coords} />
          <SpecRow label="Accuracy (sample)" value={location.accuracy} />
          <SpecRow label="Nearest hospital" value={location.hospital} last />
        </BlueprintBox>
      </View>

      <View style={styles.block}>
        <SectionEyebrow>
          Details the operator will ask for (sample)
        </SectionEyebrow>
        {sosScript.map((line, i) => (
          <NumberedLine key={line} index={i + 1} text={line} />
        ))}
      </View>

      <View style={styles.block} onLayout={onSectionLayout(SEND_TARGET_ID)}>
        <PrimaryAction
          label={copy.sosButton}
          n={numberOf(SEND_TARGET_ID)}
          onPress={() => runTarget(SEND_TARGET_ID)}
        />
        <Txt accessibilityLiveRegion="assertive" style={styles.note}>
          {toast ?? 'Demo: this button does not send anything yet.'}
        </Txt>
      </View>

      <View style={styles.block}>
        <SectionEyebrow>Trusted contacts</SectionEyebrow>
        {contacts.map(contact => {
          const id = contactTargetId(contact.name);
          return (
            <ListRowTile
              key={id}
              centered
              accessibilityLabel={`Call ${contact.name}, ${contact.rel}`}
              n={numberOf(id)}
              title={contact.name}
              meta={`${contact.rel} · ${contact.phone}`}
              trailing={<ButtonFace label="CALL" variant="secondary" />}
              onPress={() => runTarget(id)}
            />
          );
        })}
      </View>

      <View style={[styles.block, styles.services]}>
        <SectionEyebrow>Services</SectionEyebrow>
        <View style={styles.serviceRow}>
          {services.map(service => {
            const id = serviceTargetId(service.number);
            return (
              <ServiceTile
                key={id}
                number={service.number}
                label={service.label}
                n={numberOf(id)}
                onPress={() => runTarget(id)}
              />
            );
          })}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { paddingTop: 16, paddingHorizontal: space.screenX },
  address: { ...cond(21, { height: 1.15 }), marginTop: 8 },
  landmark: { ...body(14, { height: 1.5 }), marginTop: 6, marginBottom: 10 },
  note: { ...mono(10, { color: colors.ink50 }), marginTop: 6 },
  services: { paddingBottom: 16 },
  serviceRow: { flexDirection: 'row', gap: space.tileGap, marginTop: 8 },
});
