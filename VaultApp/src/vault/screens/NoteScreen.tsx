import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { TextField } from '../../components/TextField';
import { Txt } from '../../components/Txt';
import { body, colors, space } from '../../theme';
import { say } from '../message';
import { goBack } from '../navigate';
import { removeNote, saveNote, usePeople } from '../people';
import type { VaultRoutes } from '../routes';
import { sections } from '../sections';
import { useFormTargets } from '../useFormTargets';
import { RemovePart, removeTargets } from './RemovePart';

type Props = NativeStackScreenProps<VaultRoutes, 'Note'>;

/** One line of "My information". */
export function NoteScreen({ route }: Props) {
  const { params } = route;
  const old = usePeople(s =>
    'id' in params ? s.notes.find(n => n.id === params.id) : undefined,
  );
  const section = sections.find(
    s => s.id === ('section' in params ? params.section : old?.section),
  );
  const [label, setLabel] = useState(old?.label ?? '');
  const [value, setValue] = useState(old?.value ?? '');
  const [problem, setProblem] = useState<string | null>(null);
  const [removing, setRemoving] = useState(false);
  const saving = useRef(false);
  const labelInput = useRef<TextInputInstance>(null);
  const valueInput = useRef<TextInputInstance>(null);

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
    if (label.trim() === '' || value.trim() === '') {
      return setProblem('Please fill in both lines.');
    }
    change(() => saveNote(params, { label, value }), 'Saved');
  };

  const remove = old
    ? removeTargets(removing, setRemoving, () =>
        change(() => removeNote(old.id), 'Removed'),
      )
    : [];
  const numberOf = useFormTargets([
    {
      id: 'label',
      label: 'What it is',
      kicker: 'OPENING',
      run: () => labelInput.current?.focus(),
    },
    {
      id: 'value',
      label: 'Number, date or note',
      kicker: 'OPENING',
      run: () => valueInput.current?.focus(),
    },
    { id: 'save', label: 'Save', kicker: 'SAVING', run: save },
    ...remove,
  ]);

  return (
    <Screen>
      <ScreenHeader
        title={old ? 'Change this line' : 'Add a line'}
        meta={section?.name.toUpperCase() ?? ''}
        onBack={goBack}
      />
      <View style={styles.block}>
        <TextField
          inputRef={labelInput}
          label="What it is"
          n={numberOf('label')}
          placeholder={section && `For example, ${section.example}`}
          value={label}
          onChangeText={setLabel}
          maxLength={60}
        />
        <TextField
          inputRef={valueInput}
          label="Number, date or note"
          n={numberOf('value')}
          value={value}
          onChangeText={setValue}
          maxLength={200}
        />
        <Txt style={body(16, { color: colors.ink60 })}>
          Never keep a PIN, a password or a card's CVV here.
        </Txt>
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
            question="Remove this line? It cannot be brought back."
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
