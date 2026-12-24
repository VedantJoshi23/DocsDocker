import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BlueprintBox } from '../../components/BlueprintBox';
import { Button } from '../../components/Button';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { TextField } from '../../components/TextField';
import { Txt } from '../../components/Txt';
import { useScreenTargets, type Target } from '../../number-access';
import { tidyWords } from '../../storage/words';
import { body, colors, mono, space } from '../../theme';
import { makeWords, saveBackup, useBackup, wordsAreWritten } from '../backup';
import { momentInWords } from '../dates';
import { useMessage } from '../message';
import { goBack } from '../navigate';

/** Which words are asked for, to see that they are on paper. Counted from 0. */
const ASKED = [3, 8];

type Step = 'start' | 'words' | 'ask';

export function BackupScreen() {
  const { words, written, at } = useBackup();
  const message = useMessage(s => s.message);
  const [step, setStep] = useState<Step>('start');
  const [typed, setTyped] = useState(['', '']);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const list = words?.split(' ') ?? [];

  const targets = useMemo((): Target[] => {
    const showWords: Target = {
      id: 'words',
      label: written ? 'Show my 12 words again' : 'Show my 12 words',
      kicker: 'SHOWING',
      run: () => {
        setNote(null);
        makeWords().then(
          () => setStep('words'),
          () => setNote('That did not work. Please try again.'),
        );
      },
    };
    const save: Target = {
      id: 'save',
      label: 'Save a backup file',
      kicker: 'SAVING',
      run: async () => {
        if (busy) {
          return;
        }
        setBusy(true);
        setNote('Making the backup…');
        try {
          setNote(
            (await saveBackup())
              ? 'The backup is saved and was checked. Keep a copy outside this phone, for example in your email or on a computer.'
              : 'No backup was saved.',
          );
        } catch {
          setNote('The backup could not be saved. Try another place.');
        } finally {
          setBusy(false);
        }
      },
    };
    switch (step) {
      case 'start':
        return written ? [save, showWords] : [showWords];
      case 'words':
        return [
          {
            id: 'next',
            label: written ? 'Done' : 'I have written them down',
            kicker: 'OPENING',
            run: () => setStep(written ? 'start' : 'ask'),
          },
        ];
      case 'ask':
        return [
          {
            id: 'check',
            label: 'Check these words',
            kicker: 'OPENING',
            run: () => {
              const right = ASKED.every(
                (place, i) => tidyWords(typed[i]) === words?.split(' ')[place],
              );
              if (!right) {
                setNote('That is not right. Please look at your paper.');
                return;
              }
              wordsAreWritten().then(
                () => {
                  setNote('Good. Now save the file.');
                  setStep('start');
                },
                () => setNote('That did not work. Please try again.'),
              );
            },
          },
          showWords,
        ];
    }
  }, [step, written, typed, busy, words]);
  const numberOf = useScreenTargets(targets);

  return (
    <Screen>
      <ScreenHeader
        title="Backup"
        meta={
          message ??
          (at ? `LAST SAVED ${momentInWords(at).toUpperCase()}` : 'NONE YET')
        }
        onBack={goBack}
      />
      <View style={styles.block}>
        {step === 'start' && (
          <>
            <Txt style={body(17)}>
              A backup is one encrypted file with everything in your vault. If
              this phone is lost, it opens on another phone with your 12 words.
            </Txt>
            <Txt style={body(17)}>
              Keep the words on paper, away from the file. Nobody can open the
              backup without them, and nobody can find them for you.
            </Txt>
          </>
        )}
        {step === 'words' && (
          <>
            <Txt style={body(17)}>
              Write these on paper, in this order. Do not photograph them.
            </Txt>
            <BlueprintBox style={styles.words}>
              {list.map((word, i) => (
                <View key={i} style={styles.word}>
                  <Txt style={styles.place}>{i + 1}</Txt>
                  <Txt style={body(19, { strong: true })}>{word}</Txt>
                </View>
              ))}
            </BlueprintBox>
          </>
        )}
        {step === 'ask' && (
          <>
            <Txt style={body(17)}>
              To be sure they are on paper, please type two of them.
            </Txt>
            {ASKED.map((place, i) => (
              <TextField
                key={place}
                label={`Word number ${place + 1}`}
                autoCapitalize="none"
                autoComplete="off"
                value={typed[i]}
                onChangeText={text =>
                  setTyped(all => all.map((t, j) => (j === i ? text : t)))
                }
              />
            ))}
          </>
        )}
        {note && (
          <Txt accessibilityLiveRegion="polite" style={styles.note}>
            {note}
          </Txt>
        )}
        {targets.map(({ id, label, run }, i) =>
          i === 0 ? (
            <PrimaryAction
              key={id}
              label={label.toUpperCase()}
              n={numberOf(id)}
              size={18}
              onPress={run}
            />
          ) : (
            <Button
              key={id}
              label={label.toUpperCase()}
              n={numberOf(id)}
              variant="secondary"
              size={17}
              onPress={run}
            />
          ),
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: {
    paddingVertical: 18,
    paddingHorizontal: space.screenX,
    gap: 16,
  },
  words: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
  word: {
    width: '50%',
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
  },
  place: {
    ...mono(13, { color: colors.ink60 }),
    width: 22,
    textAlign: 'right',
  },
  note: body(17, { strong: true, color: colors.accent800 }),
});
