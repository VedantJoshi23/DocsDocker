import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';
import { Choice } from '../../components/Choice';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { TextField } from '../../components/TextField';
import { Txt } from '../../components/Txt';
import { useScrollReveal } from '../../components/useScrollReveal';
import { askForPosition } from '../../emergency/position';
import type { Target } from '../../number-access';
import { body, colors, space } from '../../theme';
import { asTyped, dayInWords, parseTyped, today, typedDate } from '../dates';
import { say } from '../message';
import { goBack } from '../navigate';
import { savePerson, usePeople } from '../people';
import type { VaultRoutes } from '../routes';
import { useFormTargets } from '../useFormTargets';

const bloodGroups = [
  { id: 'A+', label: 'A positive' },
  { id: 'A-', label: 'A negative' },
  { id: 'B+', label: 'B positive' },
  { id: 'B-', label: 'B negative' },
  { id: 'AB+', label: 'AB positive' },
  { id: 'AB-', label: 'AB negative' },
  { id: 'O+', label: 'O positive' },
  { id: 'O-', label: 'O negative' },
  { id: null, label: 'I do not know' },
];

const fields = [
  { key: 'allergies', label: 'Allergies', placeholder: 'Penicillin, peanuts' },
  { key: 'illnesses', label: 'Illnesses', placeholder: 'Diabetes, asthma' },
  { key: 'medicines', label: 'Daily medicines', placeholder: '' },
  { key: 'home', label: 'Home address', placeholder: '' },
  {
    key: 'wayThere',
    label: 'How to find it',
    placeholder: 'Second floor, blue gate, next to the temple',
  },
] as const;

type Key = (typeof fields)[number]['key'];
type InputKey = Key | 'name' | 'born' | 'abha';

/** 12-3456-7890-1234, put in while the digits are typed. */
function typedAbha(text: string) {
  const digits = text.replace(/\D/g, '').slice(0, 14);
  return [
    digits.slice(0, 2),
    digits.slice(2, 6),
    digits.slice(6, 10),
    digits.slice(10),
  ]
    .filter(Boolean)
    .join('-');
}

type Props = NativeStackScreenProps<VaultRoutes, 'Person'>;

export function PersonScreen({ route }: Props) {
  const { id, family = false } = route.params;
  const old = usePeople(s => s.people?.find(p => p.id === id));
  const [name, setName] = useState(old?.name ?? '');
  const [born, setBorn] = useState(old?.born ? asTyped(old.born) : '');
  const [blood, setBlood] = useState(old?.blood ?? null);
  const [abha, setAbha] = useState(old?.abha ?? '');
  const [texts, setTexts] = useState<Record<Key, string>>({
    allergies: old?.allergies ?? '',
    illnesses: old?.illnesses ?? '',
    medicines: old?.medicines ?? '',
    home: old?.home ?? '',
    wayThere: old?.wayThere ?? '',
  });
  const [problem, setProblem] = useState<string | null>(null);
  const inputs = useRef<Partial<Record<InputKey, TextInputInstance | null>>>(
    {},
  );
  const saving = useRef(false);
  const { scrollProps, onSectionLayout, reveal } = useScrollReveal();

  const day = parseTyped(born);
  const bornOk = born === '' || (day !== null && day <= today());

  const save = async () => {
    const complain = (section: InputKey, what: string) => {
      setProblem(what);
      reveal(section);
    };
    if (name.trim() === '') {
      return complain('name', 'Please fill in the name.');
    }
    if (!bornOk) {
      return complain('born', 'Please type the full date, like 14/02/1965.');
    }
    if (abha !== '' && abha.length !== 17) {
      return complain('abha', 'An ABHA number has 14 digits.');
    }
    if (saving.current) {
      return;
    }
    saving.current = true;
    try {
      await savePerson(old ? { id: old.id } : { owner: !family }, {
        name,
        born: day,
        blood,
        abha,
        ...texts,
      });
      say('Saved');
      goBack();
      // Asked when it makes sense: these details go out with the position.
      askForPosition().catch(() => {});
    } catch {
      setProblem('It could not be saved. Nothing was changed. Try again.');
    } finally {
      saving.current = false;
    }
  };

  const fieldTarget = (key: InputKey, label: string): Target => ({
    id: key,
    label,
    kicker: 'OPENING',
    run: () => inputs.current[key]?.focus(),
  });
  const numberOf = useFormTargets([
    fieldTarget('name', 'Name'),
    fieldTarget('born', 'Date of birth'),
    ...bloodGroups.map(
      ({ id: group, label }): Target => ({
        id: `blood:${group}`,
        label,
        kicker: 'CHOOSING',
        run: () => setBlood(group),
      }),
    ),
    ...fields.map(({ key, label }) => fieldTarget(key, label)),
    fieldTarget('abha', 'ABHA number'),
    { id: 'save', label: 'Save', kicker: 'SAVING', run: save },
  ]);
  const input = (key: InputKey) => ({
    n: numberOf(key),
    inputRef: (instance: TextInputInstance | null) => {
      inputs.current[key] = instance;
    },
  });

  return (
    <Screen {...scrollProps}>
      <ScreenHeader
        title={
          old
            ? `About ${old.name}`
            : family
            ? 'Someone without a phone'
            : 'About you'
        }
        meta="FOR AN EMERGENCY"
        onBack={goBack}
      />
      <View style={styles.block}>
        <Txt style={body(17)}>
          Whoever helps in an emergency can see these on the emergency page,
          without opening your vault. Leave out what they should not see.
        </Txt>
      </View>
      <View style={styles.block} onLayout={onSectionLayout('name')}>
        <TextField
          {...input('name')}
          label="Name"
          autoCapitalize="words"
          value={name}
          onChangeText={setName}
          maxLength={80}
        />
      </View>
      <View style={styles.block} onLayout={onSectionLayout('born')}>
        <TextField
          {...input('born')}
          label="Date of birth"
          keyboardType="number-pad"
          placeholder="DD/MM/YYYY"
          value={born}
          onChangeText={text => setBorn(typedDate(text))}
          note={
            born.length === 10
              ? bornOk
                ? dayInWords(day!)
                : 'That date cannot be right.'
              : null
          }
        />
      </View>
      <View style={styles.block}>
        <SectionEyebrow>Blood group</SectionEyebrow>
        <View style={styles.choices}>
          {bloodGroups.map(({ id: group, label }) => (
            <View key={label} style={styles.half}>
              <Choice
                label={group ? `${group}  ${label}` : label}
                n={numberOf(`blood:${group}`)}
                selected={blood === group}
                onPress={() => setBlood(group)}
              />
            </View>
          ))}
        </View>
      </View>
      {fields.map(({ key, label, placeholder }) => (
        <View key={key} style={styles.block}>
          <TextField
            {...input(key)}
            label={label}
            placeholder={placeholder}
            multiline
            value={texts[key]}
            onChangeText={text => setTexts(all => ({ ...all, [key]: text }))}
            maxLength={300}
          />
        </View>
      ))}
      <View style={styles.block} onLayout={onSectionLayout('abha')}>
        <TextField
          {...input('abha')}
          label="ABHA number, if there is one"
          keyboardType="number-pad"
          value={abha}
          onChangeText={text => setAbha(typedAbha(text))}
          note="Only its last four digits show on the emergency page."
        />
      </View>
      <View style={[styles.block, styles.last]}>
        {problem && (
          <Txt accessibilityLiveRegion="assertive" style={styles.problem}>
            {problem}
          </Txt>
        )}
        <PrimaryAction
          label="SAVE"
          n={numberOf('save')}
          size={18}
          onPress={save}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { paddingTop: 18, paddingHorizontal: space.screenX, gap: 10 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: space.tileGap },
  half: { flexBasis: '47%', flexGrow: 1 },
  problem: body(17, { strong: true, color: colors.accent800 }),
  last: { paddingBottom: 24 },
});
