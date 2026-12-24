import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';
import { Button } from '../../components/Button';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { TextField } from '../../components/TextField';
import { Txt } from '../../components/Txt';
import { phoneNumber } from '../../emergency/words';
import help from '../../native/NativeVaultHelp';
import { body, colors, space } from '../../theme';
import { say } from '../message';
import { goBack } from '../navigate';
import { removeContact, saveContact, usePeople } from '../people';
import type { VaultRoutes } from '../routes';
import { useFormTargets } from '../useFormTargets';
import { RemovePart, removeTargets } from './RemovePart';

type Props = NativeStackScreenProps<VaultRoutes, 'Contact'>;

/** Someone to call, and who gets the message for help. */
export function ContactScreen({ route }: Props) {
  const { params } = route;
  const old = usePeople(s =>
    'id' in params ? s.contacts.find(c => c.id === params.id) : undefined,
  );
  const [name, setName] = useState(old?.name ?? '');
  const [relation, setRelation] = useState(old?.relation ?? '');
  const [phone, setPhone] = useState(old?.phone ?? '');
  const [problem, setProblem] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const saving = useRef(false);
  const nameInput = useRef<TextInputInstance>(null);
  const relationInput = useRef<TextInputInstance>(null);
  const phoneInput = useRef<TextInputInstance>(null);

  const change = async (work: () => Promise<void>, done: string) => {
    if (saving.current) {
      return;
    }
    saving.current = true;
    try {
      await work();
      say(done);
      goBack();
    } catch {
      setProblem('That did not work. Nothing was changed. Try again.');
    } finally {
      saving.current = false;
    }
  };
  const save = () => {
    if (name.trim() === '') {
      return setProblem('Please fill in the name.');
    }
    if (phoneNumber(phone) === null) {
      return setProblem(
        'Please type the full phone number, 10 digits or more.',
      );
    }
    change(() => saveContact(params, { name, relation, phone }), 'Saved');
  };
  const pick = async () => {
    try {
      const picked = await help!.pickContact();
      if (picked) {
        setName(picked.name);
        setPhone(picked.phone);
        setProblem(null);
      }
    } catch {
      setProblem('Your contacts did not open. Please type the number.');
    }
  };

  const remove = old
    ? removeTargets(removing, setRemoving, () =>
        change(() => removeContact(old.id), 'Removed'),
      )
    : [];
  const numberOf = useFormTargets([
    {
      id: 'pick',
      label: 'Choose from my phone',
      kicker: 'OPENING',
      run: pick,
    },
    {
      id: 'name',
      label: 'Name',
      kicker: 'OPENING',
      run: () => nameInput.current?.focus(),
    },
    {
      id: 'relation',
      label: 'Who they are',
      kicker: 'OPENING',
      run: () => relationInput.current?.focus(),
    },
    {
      id: 'phone',
      label: 'Phone number',
      kicker: 'OPENING',
      run: () => phoneInput.current?.focus(),
    },
    { id: 'save', label: 'Save', kicker: 'SAVING', run: save },
    ...remove,
  ]);

  return (
    <Screen>
      <ScreenHeader
        title={old ? old.name : 'Add a trusted contact'}
        meta="GETS YOUR MESSAGE FOR HELP"
        onBack={goBack}
      />
      <View style={styles.block}>
        <Button
          label="CHOOSE FROM MY PHONE"
          n={numberOf('pick')}
          variant="secondary"
          size={17}
          onPress={pick}
        />
        <TextField
          inputRef={nameInput}
          label="Name"
          n={numberOf('name')}
          autoCapitalize="words"
          value={name}
          onChangeText={setName}
          maxLength={80}
        />
        <TextField
          inputRef={relationInput}
          label="Who they are"
          n={numberOf('relation')}
          placeholder="Daughter, neighbour, family doctor"
          value={relation}
          onChangeText={setRelation}
          maxLength={60}
        />
        <TextField
          inputRef={phoneInput}
          label="Phone number"
          n={numberOf('phone')}
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
          maxLength={24}
        />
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
            question={`Remove ${old.name}? They will no longer get your message for help.`}
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { paddingVertical: 18, paddingHorizontal: space.screenX, gap: 18 },
  problem: body(17, { strong: true, color: colors.accent800 }),
});
