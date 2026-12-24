import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BlueprintBox } from '../components/BlueprintBox';
import { Button, ButtonFace } from '../components/Button';
import { ListRowTile } from '../components/ListRowTile';
import { NumberedLine } from '../components/NumberedLine';
import { PrimaryAction } from '../components/PrimaryAction';
import { Screen } from '../components/Screen';
import { SectionEyebrow } from '../components/SectionEyebrow';
import { ServiceTile } from '../components/ServiceTile';
import { SpecRow } from '../components/SpecRow';
import { Txt } from '../components/Txt';
import { useScrollReveal } from '../components/useScrollReveal';
import { showEmergency, useLock } from '../lock/lockStore';
import { useScreenTargets, type Command, type Target } from '../number-access';
import { inArea } from '../map/area';
import { nearestHospital } from '../map/places';
import { body, colors, cond, mono, space } from '../theme';
import { useMessage } from '../vault/message';
import { goBack, open } from '../vault/navigate';
import { useCards } from './card';
import { EmergencyHeader } from './EmergencyHeader';
import { allowPosition, usePosition, watchPosition } from './position';
import {
  contactTargetId,
  emergencyTargets,
  SEND_TARGET_ID,
  serviceTargetId,
  services,
} from './targets';
import {
  coordinates,
  distance,
  linesToRead,
  OLD_FIX_MS,
  timeAgo,
} from './words';

const TICK_MS = 5000;

/** The section order is deliberate; do not rearrange it. */
export function EmergencyScreen() {
  const cards = useCards(s => s.cards) ?? [];
  const [chosen, setChosen] = useState<string | null>(null);
  // Someone else only after they were chosen: SOS is for the owner first.
  const card =
    cards.find(c => c.id === chosen) ?? cards.find(c => c.owner) ?? null;
  const vaultIsOpen = useLock(s => s.status === 'open');
  const { state, fix } = usePosition();
  const message = useMessage(s => s.message);
  const { scrollProps, onSectionLayout, reveal } = useScrollReveal();

  useEffect(watchPosition, []);

  // So that "3 minutes ago" stays true.
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, []);
  const clock = Math.max(now, fix?.time ?? 0);

  useEffect(() => {
    if (message !== null) {
      reveal(SEND_TARGET_ID);
    }
  }, [message, reveal]);

  const targets = useMemo((): Target[] => {
    const list = emergencyTargets(card);
    if (state !== 'allowed') {
      list.push({
        id: 'position',
        label:
          state === 'off' ? 'Switch location on' : 'Let Vault see where I am',
        kicker: 'OPENING',
        run: () => {
          allowPosition();
        },
      });
    }
    if (vaultIsOpen) {
      list.push({
        id: 'details',
        label: card ? 'Change these details' : 'Fill in my details',
        kicker: 'OPENING',
        run: () =>
          open(
            card
              ? { name: 'Info', params: card.owner ? {} : { person: card.id } }
              : { name: 'Person', params: {} },
          ),
      });
    }
    return list;
  }, [card, state, vaultIsOpen]);
  // Someone else's details are opened by saying their name.
  const commands = useMemo(
    () =>
      cards
        .filter(c => c !== card)
        .map(
          ({ id, name }): Command => ({
            phrase: name.toLowerCase(),
            label: name,
            kicker: 'SHOWING',
            run: () => setChosen(id),
          }),
        ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cards.length, card],
  );
  const numberOf = useScreenTargets(targets, commands);
  const run = (id: string) => targets.find(t => t.id === id)?.run();
  const labelOf = (id: string) =>
    targets.find(t => t.id === id)?.label.toUpperCase() ?? '';
  const lines = linesToRead(card, fix, clock);
  const hospital = useMemo(
    () => (fix && inArea(fix) ? nearestHospital(fix) : null),
    [fix],
  );
  const old = fix !== null && clock - fix.time > OLD_FIX_MS;

  return (
    <Screen statusBarColor={colors.accent900} {...scrollProps}>
      <EmergencyHeader
        card={card}
        others={cards.filter(c => c !== card)}
        onChoose={setChosen}
        onBack={vaultIsOpen ? goBack : () => showEmergency(false)}
      />

      <View style={styles.block}>
        <BlueprintBox>
          <SectionEyebrow>
            {old ? 'Where this phone was' : 'Where this phone is'}
          </SectionEyebrow>
          {fix ? (
            <>
              <Txt style={styles.position}>{coordinates(fix)}</Txt>
              <SpecRow label="Within" value={distance(fix.accuracy)} />
              <SpecRow
                label="Measured"
                value={timeAgo(clock - fix.time)}
                last={hospital === null}
              />
              {hospital && (
                <SpecRow
                  label="Nearest hospital"
                  value={`${hospital.name} · ${distance(hospital.away!)}`}
                  last
                />
              )}
            </>
          ) : (
            <Txt accessibilityLiveRegion="polite" style={styles.unknown}>
              {state === 'allowed'
                ? 'Finding where you are…'
                : state === 'off'
                ? "Not known: this phone's location is switched off."
                : 'Not known: Vault has not been allowed to see it.'}
            </Txt>
          )}
          {state !== 'allowed' && (
            <Button
              label={labelOf('position')}
              n={numberOf('position')}
              variant="secondary"
              onPress={() => run('position')}
            />
          )}
        </BlueprintBox>
      </View>

      <View style={styles.block}>
        <SectionEyebrow>What the operator will ask for</SectionEyebrow>
        {lines.map((line, i) => (
          <NumberedLine key={i} index={i + 1} text={line} />
        ))}
        {card === null && (
          <Txt style={styles.empty}>
            {vaultIsOpen
              ? 'Your name, blood group and allergies can be shown here.'
              : 'No details have been filled in yet.'}
          </Txt>
        )}
        {vaultIsOpen && (
          <Button
            label={labelOf('details')}
            n={numberOf('details')}
            variant="secondary"
            style={styles.change}
            onPress={() => run('details')}
          />
        )}
      </View>

      <View style={styles.block} onLayout={onSectionLayout(SEND_TARGET_ID)}>
        <PrimaryAction
          label="SEND LOCATION + DETAILS"
          n={numberOf(SEND_TARGET_ID)}
          size={18}
          onPress={() => run(SEND_TARGET_ID)}
        />
        <Txt accessibilityLiveRegion="assertive" style={styles.note}>
          {message ?? 'Opens your messaging app. You press send there.'}
        </Txt>
      </View>

      <View style={styles.block}>
        <SectionEyebrow>Trusted contacts</SectionEyebrow>
        {(card?.contacts ?? []).map(contact => {
          const id = contactTargetId(contact.id);
          const who = [contact.name, contact.relation].filter(Boolean);
          return (
            <ListRowTile
              key={id}
              centered
              accessibilityLabel={`Call ${who.join(', ')}`}
              n={numberOf(id)}
              title={contact.name}
              titleSize={17}
              meta={[contact.relation, contact.phone]
                .filter(Boolean)
                .join(' · ')}
              trailing={<ButtonFace label="CALL" variant="secondary" />}
              onPress={() => run(id)}
            />
          );
        })}
        {!card?.contacts.length && (
          <Txt style={styles.empty}>Nobody has been added yet.</Txt>
        )}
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
                onPress={() => run(id)}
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
  position: { ...cond(24, { height: 1.15 }), marginTop: 8, marginBottom: 6 },
  unknown: { ...body(17, { height: 1.4 }), marginVertical: 8 },
  empty: { ...body(16, { color: colors.ink60 }), paddingVertical: 10 },
  change: { marginTop: 12 },
  note: { ...mono(11, { color: colors.ink60, height: 1.4 }), marginTop: 8 },
  services: { paddingBottom: 16 },
  serviceRow: { flexDirection: 'row', gap: space.tileGap, marginTop: 8 },
});
