import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';
import { Choice } from '../../components/Choice';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { TextField } from '../../components/TextField';
import { Txt } from '../../components/Txt';
import { phoneNumber } from '../../emergency/words';
import { inArea } from '../../map/area';
import { CityMap } from '../../map/CityMap';
import type { Point } from '../../map/geo';
import { kinds, type Kind } from '../../map/places';
import type { Target } from '../../number-access';
import { body, colors, space } from '../../theme';
import { say } from '../message';
import { goBack, openFromHome } from '../navigate';
import { removePlace, savePlace, usePlaces } from '../places';
import type { VaultRoutes } from '../routes';
import { useFormTargets } from '../useFormTargets';
import { useWhereIAm } from '../usePosition';
import { RemovePart, removeTargets } from './RemovePart';

type Props = NativeStackScreenProps<VaultRoutes, 'Place'>;

/** A place the family knows and the map does not. */
export function PlaceScreen({ route }: Props) {
  const old = usePlaces(s => s.places.find(p => p.id === route.params.id));
  const { fix } = useWhereIAm();
  const [name, setName] = useState(old?.name ?? '');
  const [kind, setKind] = useState<Kind | null>(old?.kind ?? null);
  const [phone, setPhone] = useState(old?.phone ?? '');
  /** Chosen by moving the map; until then, where the phone is. */
  const [moved, setMoved] = useState<Point | null>(old ?? null);
  const [here, setHere] = useState(false);
  // The map starts at the phone, if that is known before anybody moves it.
  const [startAt, setStartAt] = useState<Point | null>(old ?? null);
  useEffect(() => {
    if (!startAt && !moved && fix && inArea(fix)) {
      setStartAt(fix);
    }
  }, [startAt, moved, fix]);
  const [problem, setProblem] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const saving = useRef(false);
  const nameInput = useRef<TextInputInstance>(null);
  const phoneInput = useRef<TextInputInstance>(null);

  const change = async (work: () => Promise<void>, done: string) => {
    if (saving.current) {
      return;
    }
    saving.current = true;
    try {
      await work();
      say(done);
      openFromHome({ name: 'Nearby' });
    } catch {
      setProblem('That did not work. Nothing was changed. Try again.');
    } finally {
      saving.current = false;
    }
  };
  const save = () => {
    const point = here ? fix : moved;
    if (name.trim() === '') {
      return setProblem('Please fill in the name.');
    }
    if (kind === null) {
      return setProblem('Please choose what it is.');
    }
    if (phone.trim() !== '' && phoneNumber(phone) === null) {
      return setProblem('Please type the full phone number, or leave it out.');
    }
    if (!point) {
      return setProblem(
        'Please move the map until the cross is on the place, or press “I am there now”.',
      );
    }
    const { latitude, longitude } = point;
    change(
      () => savePlace(old?.id, { name, kind, phone, latitude, longitude }),
      'Saved',
    );
  };
  const useHere = () => {
    if (fix) {
      setHere(true);
      setProblem(null);
    } else {
      setProblem('Oritra does not know where you are yet.');
    }
  };

  const remove = old
    ? removeTargets(removing, setRemoving, () =>
        change(() => removePlace(old.id), 'Removed'),
      )
    : [];
  const numberOf = useFormTargets([
    {
      id: 'name',
      label: 'Name',
      kicker: 'OPENING',
      run: () => nameInput.current?.focus(),
    },
    ...kinds.map(
      ({ id, name: label }): Target => ({
        id,
        label,
        kicker: 'CHOOSING',
        run: () => setKind(id),
      }),
    ),
    {
      id: 'phone',
      label: 'Phone number',
      kicker: 'OPENING',
      run: () => phoneInput.current?.focus(),
    },
    { id: 'here', label: 'I am there now', kicker: 'CHOOSING', run: useHere },
    { id: 'save', label: 'Save', kicker: 'SAVING', run: save },
    ...remove,
  ]);

  return (
    <Screen>
      <ScreenHeader
        title={old ? old.name : 'Add a place'}
        meta="ONLY IN YOUR VAULT"
        onBack={goBack}
      />
      <View style={styles.block}>
        <TextField
          inputRef={nameInput}
          label="Name"
          n={numberOf('name')}
          placeholder="For example, Dr. Shah"
          value={name}
          onChangeText={setName}
          maxLength={80}
        />
        <View>
          <SectionEyebrow>What it is</SectionEyebrow>
          <View style={styles.choices}>
            {kinds.map(({ id, name: label }) => (
              <View key={id} style={styles.half}>
                <Choice
                  label={label}
                  n={numberOf(id)}
                  selected={kind === id}
                  onPress={() => setKind(id)}
                />
              </View>
            ))}
          </View>
        </View>
        <TextField
          inputRef={phoneInput}
          label="Phone number, if you have it"
          n={numberOf('phone')}
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
          maxLength={24}
        />
        <View style={styles.where}>
          <SectionEyebrow>Where it is</SectionEyebrow>
          <Choice
            label="I am there now"
            n={numberOf('here')}
            selected={here}
            onPress={useHere}
          />
          <Txt style={body(16, { color: colors.ink60 })}>
            Or move the map until the cross is on the place.
          </Txt>
          <CityMap
            height={300}
            key={startAt ? 'near' : 'city'}
            startAt={startAt}
            onMove={point => {
              setMoved(point);
              setHere(false);
            }}
          />
        </View>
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
        {old && (
          <RemovePart
            targets={remove}
            numberOf={numberOf}
            question={`Remove ${old.name} from your map?`}
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { paddingVertical: 18, paddingHorizontal: space.screenX, gap: 18 },
  choices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.tileGap,
    marginTop: 8,
  },
  half: { flexBasis: '47%', flexGrow: 1 },
  where: { gap: 10 },
  problem: body(17, { strong: true, color: colors.accent800 }),
});
