import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, ButtonFace } from '../../components/Button';
import { ListRowTile } from '../../components/ListRowTile';
import { NumberBadge } from '../../components/NumberBadge';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { SpecRow } from '../../components/SpecRow';
import { Txt } from '../../components/Txt';
import { useScrollReveal } from '../../components/useScrollReveal';
import { call } from '../../emergency/targets';
import { phoneNumber } from '../../emergency/words';
import { firstName, mayChange, useShown } from '../../family/shown';
import { useScreenTargets, type Target } from '../../number-access';
import { body, colors, eyebrow, mono, space } from '../../theme';
import { dayInWords } from '../dates';
import { useDocuments } from '../documents';
import { useMessage } from '../message';
import { goBack, open } from '../navigate';
import { usePeople, type Person } from '../people';
import type { VaultRoutes } from '../routes';
import { linesOf, sections } from '../sections';

const MASK = '••••••';

type Props = NativeStackScreenProps<VaultRoutes, 'Info'>;

/** All that a relative may know for an emergency, as far as it is filled in. */
const forRelatives = (p: Person) =>
  (
    [
      ['Name', p.name],
      ['Born', p.born && dayInWords(p.born)],
      ['Blood group', p.blood],
      ['Allergies', p.allergies],
      ['Illnesses', p.illnesses],
      ['Daily medicines', p.medicines],
      ['ABHA number', p.abha && `ends in ${p.abha.slice(-4)}`],
      ['Home address', p.home],
      ['How to find it', p.wayThere],
    ] as [string, string | null][]
  ).filter((fact): fact is [string, string] => !!fact[1]);

export function InfoScreen({ route }: Props) {
  const other = route.params?.person;
  const vault = useShown(s => s.vault);
  const change = mayChange(vault);
  const { people, contacts, notes } = usePeople();
  const documents = useDocuments(s => s.documents);
  const message = useMessage(s => s.message);
  const person = people?.find(p => (other ? p.id === other : p.owner));
  // Only on the owner's own page.
  const family = useMemo(
    () => (other ? [] : (people ?? []).filter(p => !p.owner)),
    [people, other],
  );
  // Kept here, not in the store: leaving the screen must hide everything.
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const { scrollProps, onSectionLayout, reveal } = useScrollReveal();
  const toggle = useCallback(
    (id: string) => {
      setShown(all => ({ ...all, [id]: !all[id] }));
      reveal(id);
    },
    [reveal],
  );

  const mine = useMemo(
    () => contacts.filter(c => c.personId === person?.id),
    [contacts, person],
  );
  const groups = useMemo(() => {
    if (!change) {
      return []; // ID, bank and insurance details are not for relatives.
    }
    const kept = (documents ?? []).filter(
      d => !d.archived && d.personId === (other ?? null),
    );
    return sections.map(section => ({
      ...section,
      lines: linesOf(section, kept, notes, person),
      shown: shown[section.id] === true,
    }));
  }, [documents, notes, person, shown, other, change]);

  const targets = useMemo((): Target[] => {
    const id = change ? person?.id : undefined;
    return [
      ...(change
        ? [
            {
              id: 'person',
              label:
                other || vault
                  ? 'Change these details'
                  : person
                  ? 'Change my details'
                  : 'Fill in my details',
              kicker: 'OPENING' as const,
              run: () => open({ name: 'Person', params: id ? { id } : {} }),
            },
          ]
        : []),
      ...mine.map(
        (contact): Target => ({
          id: contact.id,
          label: contact.name,
          kicker: change ? 'OPENING' : 'CALLING',
          run: () =>
            change
              ? open({ name: 'Contact', params: { id: contact.id } })
              : call(phoneNumber(contact.phone) ?? contact.phone, contact.name),
        }),
      ),
      ...(id
        ? [
            {
              id: 'add-contact',
              label: 'Add a trusted contact',
              kicker: 'OPENING' as const,
              run: () => open({ name: 'Contact', params: { personId: id } }),
            },
          ]
        : []),
      ...groups.flatMap((group): Target[] => [
        {
          id: group.id,
          label: group.name,
          kicker: group.shown ? 'HIDING' : 'REVEALING',
          run: () => toggle(group.id),
        },
        ...(group.shown
          ? [
              ...group.lines
                .filter(line => line.note)
                .map(
                  (line): Target => ({
                    id: line.id,
                    label: line.label,
                    kicker: 'OPENING',
                    run: () => open({ name: 'Note', params: { id: line.id } }),
                  }),
                ),
              ...(id
                ? [
                    {
                      id: `add:${group.id}`,
                      label: `Add to ${group.name}`,
                      kicker: 'OPENING' as const,
                      run: () =>
                        open({
                          name: 'Note',
                          params: { personId: id, section: group.id },
                        }),
                    },
                  ]
                : []),
            ]
          : []),
      ]),
      ...family.map(
        ({ id: member, name }): Target => ({
          id: member,
          label: name,
          kicker: 'OPENING',
          run: () => open({ name: 'Info', params: { person: member } }),
        }),
      ),
      ...(other || vault
        ? []
        : [
            {
              id: 'add-person',
              label: 'Add someone without a phone',
              kicker: 'OPENING' as const,
              run: () => open({ name: 'Person', params: { family: true } }),
            },
          ]),
    ];
  }, [person, mine, groups, toggle, family, other, change, vault]);
  const numberOf = useScreenTargets(targets);
  const run = (id: string) => targets.find(t => t.id === id)?.run();

  const facts: [string, string][] = !change
    ? person
      ? forRelatives(person)
      : []
    : person
    ? [
        ['Name', person.name],
        ['Born', person.born ? dayInWords(person.born) : 'Not filled in'],
        ['Blood group', person.blood ?? 'Not filled in'],
        ['Allergies', person.allergies ?? 'Not filled in'],
      ]
    : [];

  return (
    <Screen {...scrollProps}>
      <ScreenHeader
        title={
          other
            ? person?.name ?? ''
            : vault
            ? `About ${firstName(vault.name)}`
            : 'My information'
        }
        meta={
          message ??
          (change ? 'HIDDEN UNTIL YOU PRESS SHOW' : 'YOU CAN LOOK, NOT CHANGE')
        }
        onBack={goBack}
      />
      <View style={styles.block}>
        <SectionEyebrow>For an emergency</SectionEyebrow>
        {facts.map(([label, value], i) => (
          <SpecRow
            key={label}
            label={label}
            value={value}
            last={i === facts.length - 1}
          />
        ))}
        {!change ? null : person ? (
          <Button
            label={
              other || vault ? 'CHANGE THESE DETAILS' : 'CHANGE MY DETAILS'
            }
            n={numberOf('person')}
            variant="secondary"
            size={16}
            style={styles.button}
            onPress={() => run('person')}
          />
        ) : (
          <>
            <Txt style={styles.text}>
              Your name, blood group and allergies, for whoever helps you.
            </Txt>
            <PrimaryAction
              label="FILL IN MY DETAILS"
              n={numberOf('person')}
              size={18}
              onPress={() => run('person')}
            />
          </>
        )}
      </View>

      {person && (
        <View style={styles.block}>
          <SectionEyebrow>Trusted contacts</SectionEyebrow>
          {mine.length === 0 && (
            <Txt style={styles.text}>
              {vault
                ? 'Nobody yet'
                : other
                ? 'Nobody of their own yet, so your contacts are used.'
                : 'Who should be called, and get your message for help?'}
            </Txt>
          )}
          {mine.map(contact => (
            <ListRowTile
              key={contact.id}
              centered
              accessibilityLabel={`${change ? 'Change' : 'Call'} ${
                contact.name
              }`}
              n={numberOf(contact.id)}
              title={contact.name}
              titleSize={17}
              // Relatives see the number once they press the button.
              meta={
                [contact.relation, change ? contact.phone : null]
                  .filter(Boolean)
                  .join(' · ') || undefined
              }
              trailing={
                <ButtonFace
                  label={change ? 'CHANGE' : 'CALL'}
                  variant="ghost"
                />
              }
              onPress={() => run(contact.id)}
            />
          ))}
          {change && (
            <Button
              label="ADD A TRUSTED CONTACT"
              n={numberOf('add-contact')}
              variant="secondary"
              size={16}
              style={styles.button}
              onPress={() => run('add-contact')}
            />
          )}
        </View>
      )}

      {groups.map(group => (
        <View
          key={group.id}
          style={styles.group}
          onLayout={onSectionLayout(group.id)}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={group.name}
            accessibilityState={{ expanded: group.shown }}
            onPress={() => run(group.id)}
            style={({ pressed }) => [styles.header, pressed && styles.pressed]}
          >
            <NumberBadge n={numberOf(group.id)} placement="inline" />
            <Txt style={styles.name}>{group.name}</Txt>
            <Txt style={styles.state}>{group.shown ? 'HIDE' : 'SHOW'}</Txt>
          </Pressable>
          {group.lines.map(line =>
            group.shown && line.note ? (
              <ListRowTile
                key={line.id}
                centered
                accessibilityLabel={`${line.label}, ${line.value}. Change it`}
                n={numberOf(line.id)}
                title={line.label}
                meta={line.value}
                trailing={<ButtonFace label="CHANGE" variant="ghost" />}
                onPress={() => run(line.id)}
              />
            ) : (
              <SpecRow
                key={line.id}
                label={line.label}
                value={group.shown ? line.value : MASK}
                accessibilityLabel={
                  group.shown ? undefined : `${line.label}, hidden`
                }
              />
            ),
          )}
          {group.lines.length === 0 && (
            <Txt style={styles.text}>Nothing here yet</Txt>
          )}
          {group.shown && person && (
            <Button
              label="ADD A LINE"
              accessibilityLabel={`Add to ${group.name}`}
              n={numberOf(`add:${group.id}`)}
              variant="secondary"
              style={styles.button}
              onPress={() => run(`add:${group.id}`)}
            />
          )}
        </View>
      ))}
      {!other && (!vault || family.length > 0) && (
        <View style={[styles.block, styles.family]}>
          <SectionEyebrow>Family without a phone</SectionEyebrow>
          <Txt style={styles.text}>
            {vault
              ? `${firstName(vault.name)} keeps their documents and details.`
              : 'You keep their documents and emergency details in your vault.'}
          </Txt>
          {family.map(({ id, name }) => (
            <ListRowTile
              key={id}
              n={numberOf(id)}
              title={name}
              titleSize={17}
              onPress={() => run(id)}
            />
          ))}
          {!vault && (
            <Button
              label="ADD SOMEONE"
              accessibilityLabel="Add someone without a phone"
              n={numberOf('add-person')}
              variant="secondary"
              size={16}
              style={styles.button}
              onPress={() => run('add-person')}
            />
          )}
        </View>
      )}
      <View style={styles.tail} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { paddingTop: 16, paddingHorizontal: space.screenX },
  text: { ...body(16, { color: colors.ink60 }), paddingVertical: 10 },
  button: { marginTop: 12 },
  group: { paddingTop: 12, paddingHorizontal: space.screenX },
  header: {
    minHeight: space.minTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: 12,
    paddingBottom: 6,
    borderBottomWidth: 1,
    // Solid ink, not the usual hairline divider.
    borderBottomColor: colors.text,
  },
  pressed: { backgroundColor: colors.accent200 },
  name: { ...eyebrow, flex: 1 },
  state: mono(10, { color: colors.accent800 }),
  family: { paddingTop: 28 },
  tail: { height: 20 },
});
