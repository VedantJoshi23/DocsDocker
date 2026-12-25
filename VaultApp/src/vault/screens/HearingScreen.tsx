import React, { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';
import { Button } from '../../components/Button';
import { Choice } from '../../components/Choice';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { TextField } from '../../components/TextField';
import { Txt } from '../../components/Txt';
import { wordsProblem, type Target } from '../../number-access';
import { body, colors, space } from '../../theme';
import { keepHearing, useHearing, type Hearing } from '../hearing';
import { useMessage } from '../message';
import { goBack } from '../navigate';
import { useFormTargets } from '../useFormTargets';
import { numberAccess } from '../voice';

/** What Oritra listens for, for places where other people are talking. */
export function HearingScreen() {
  const message = useMessage(s => s.message);
  const { nameFirst, own } = useHearing();
  const [yes, setYes] = useState(own?.yes ?? '');
  const [no, setNo] = useState(own?.no ?? '');
  const [note, setNote] = useState<string | null>(null);
  const yesInput = useRef<TextInputInstance>(null);
  const noInput = useRef<TextInputInstance>(null);

  const keep = (change: Partial<Hearing>, done: string | null) =>
    keepHearing(change).then(
      () => setNote(done),
      () => setNote('That did not work. Nothing was changed. Try again.'),
    );
  const save = () => {
    const words = { yes: yes.trim(), no: no.trim() };
    const problem = wordsProblem(words.yes, words.no);
    if (problem) {
      setNote(problem);
      return;
    }
    keep(
      { own: { ...words, usualToo: own?.usualToo ?? false } },
      'Saved. Now try them, to be sure that this phone understands them.',
    );
  };

  const targets: Target[] = [
    {
      id: 'all',
      label: 'Everything it hears',
      kicker: 'CHOOSING',
      run: () => keep({ nameFirst: false }, null),
    },
    {
      id: 'name',
      label: 'Only after “Oritra”',
      kicker: 'CHOOSING',
      run: () => keep({ nameFirst: true }, null),
    },
    {
      id: 'yes',
      label: 'Instead of “yes”',
      kicker: 'OPENING',
      run: () => yesInput.current?.focus(),
    },
    {
      id: 'no',
      label: 'Instead of “no” and “cancel”',
      kicker: 'OPENING',
      run: () => noInput.current?.focus(),
    },
    { id: 'save', label: 'Save my words', kicker: 'SAVING', run: save },
    ...(own
      ? ([
          {
            id: 'try',
            label: 'Try my words',
            kicker: 'TRYING',
            run: () => setNote('Oritra understood you. Your words work.'),
          },
          {
            id: 'only',
            label: 'Only my words count',
            kicker: 'CHOOSING',
            run: () => keep({ own: { ...own, usualToo: false } }, null),
          },
          {
            id: 'both',
            label: 'Yes and no count too',
            kicker: 'CHOOSING',
            run: () => keep({ own: { ...own, usualToo: true } }, null),
          },
          {
            id: 'usual',
            label: 'Go back to yes and no',
            kicker: 'CHOOSING',
            run: () => {
              setYes('');
              setNo('');
              keep({ own: null }, 'Oritra listens for yes and no again.');
            },
          },
        ] satisfies Target[])
      : []),
  ];
  const numberOf = useFormTargets(targets);
  const press = (id: string) => targets.find(t => t.id === id)?.run();
  const tryWords = targets.find(t => t.id === 'try');
  const choice = (id: string, selected: boolean) => (
    <Choice
      label={targets.find(t => t.id === id)!.label}
      n={numberOf(id)}
      selected={selected}
      onPress={() => press(id)}
    />
  );

  return (
    <Screen>
      <ScreenHeader
        title="Noisy places"
        meta={message ?? 'WHAT ORITRA LISTENS FOR'}
        onBack={goBack}
      />
      <View style={styles.block}>
        <View>
          <SectionEyebrow>What counts as a command</SectionEyebrow>
          <View style={styles.choices}>
            {choice('all', !nameFirst)}
            {choice('name', nameFirst)}
          </View>
          <Txt style={styles.help}>
            Where others are talking, choose “Only after Oritra”. Then say
            “Oritra, open Aadhaar card”, and Oritra takes no notice of anything
            else. “Emergency” and “SOS” always work, and on the SOS page you
            need not say Oritra first.
          </Txt>
        </View>
        <View style={styles.part}>
          <SectionEyebrow>Your own yes and no</SectionEyebrow>
          <Txt style={body(16)}>
            Choose words that nobody says by chance. Oritra shows them when it
            asks, so you need not remember them. The YES and CANCEL buttons
            always work.
          </Txt>
          <TextField
            inputRef={yesInput}
            label="Instead of “yes”"
            n={numberOf('yes')}
            placeholder="For example, mango tree"
            value={yes}
            onChangeText={setYes}
            maxLength={40}
          />
          <TextField
            inputRef={noInput}
            label="Instead of “no” and “cancel”"
            n={numberOf('no')}
            placeholder="For example, blue river"
            value={no}
            onChangeText={setNo}
            maxLength={40}
          />
          {note && (
            <Txt accessibilityLiveRegion="polite" style={styles.note}>
              {note}
            </Txt>
          )}
          <PrimaryAction
            label="SAVE MY WORDS"
            n={numberOf('save')}
            size={18}
            onPress={save}
          />
        </View>
        {own && tryWords && (
          <View style={styles.part}>
            <Button
              label="TRY MY WORDS"
              n={numberOf('try')}
              variant="secondary"
              size={17}
              onPress={() => {
                setNote(null);
                numberAccess.ask(tryWords);
              }}
            />
            <View style={styles.choices}>
              {choice('only', !own.usualToo)}
              {choice('both', own.usualToo)}
            </View>
            <Button
              label="GO BACK TO YES AND NO"
              n={numberOf('usual')}
              variant="secondary"
              size={17}
              onPress={() => press('usual')}
            />
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { paddingVertical: 18, paddingHorizontal: space.screenX, gap: 24 },
  part: { gap: 16 },
  choices: { gap: space.gridGap, marginTop: 8 },
  help: { ...body(16, { color: colors.ink60 }), marginTop: 10 },
  note: body(17, { strong: true, color: colors.accent800 }),
});
