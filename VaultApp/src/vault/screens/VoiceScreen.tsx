import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import { Button } from '../../components/Button';
import { Choice } from '../../components/Choice';
import { ListRowTile } from '../../components/ListRowTile';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { Txt } from '../../components/Txt';
import type { Voices } from '../../native/NativeVaultSpeech';
import {
  chooseVoice,
  downloadVoices,
  readVoices,
  speechEngine,
} from '../../native/speechEngine';
import { useScreenTargets, type Target } from '../../number-access';
import { body, colors, space } from '../../theme';
import { useMessage } from '../message';
import { goBack, open } from '../navigate';
import { sayAloud } from '../voice';

const speeds = [
  { rate: 0.85, label: 'Slower' },
  { rate: 1, label: 'Normal' },
  { rate: 1.15, label: 'Faster' },
];

/** With names from here, because those are what a voice gets wrong. */
const SAMPLE =
  'In 200 metres, at Koba Circle, take the 2nd exit onto Ashram Road. ' +
  'Then drive on to Gandhinagar. Opening Driving licence.';

/** Which voice speaks, and how fast. A press lets the person hear it. */
export function VoiceScreen() {
  const message = useMessage(s => s.message);
  const [found, setFound] = useState<Voices | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const look = useCallback(() => {
    readVoices().then(setFound, () =>
      setFound({ names: [], chosen: '', rate: 1 }),
    );
  }, []);

  useEffect(() => {
    look();
    // Coming back from the download page there may be more of them.
    const coming = AppState.addEventListener('change', state => {
      if (state === 'active') {
        look();
      }
    });
    return () => {
      coming.remove();
      speechEngine.stopSpeaking();
    };
  }, [look]);

  const targets = useMemo((): Target[] => {
    if (!found) {
      return [];
    }
    const { names, chosen, rate } = found;
    const take = (voice: string, speed: number, text: string) => {
      chooseVoice(voice, speed);
      setFound({ names, chosen: voice, rate: speed });
      sayAloud(text, true);
    };
    return [
      ...names.map(
        (name, i): Target => ({
          id: name,
          label: `Voice ${i + 1}`,
          kicker: 'CHOOSING',
          run: () => take(name, rate, `This is voice ${i + 1}. ${SAMPLE}`),
        }),
      ),
      ...speeds.map(
        ({ rate: speed, label }): Target => ({
          id: label,
          label,
          kicker: 'CHOOSING',
          run: () => take(chosen, speed, SAMPLE),
        }),
      ),
      {
        id: 'listen',
        label: 'Listen',
        kicker: 'PLAYING',
        run: () => {
          sayAloud(SAMPLE, true);
        },
      },
      ...(Platform.OS === 'android'
        ? [
            {
              id: 'more',
              label: 'Download voices',
              kicker: 'OPENING',
              run: () => {
                downloadVoices().then(
                  () => setNote(null),
                  () =>
                    setNote(
                      'That page did not open. Look for “text-to-speech” in the phone settings.',
                    ),
                );
              },
            } satisfies Target,
          ]
        : []),
      {
        id: 'noisy',
        label: 'Noisy places',
        kicker: 'OPENING',
        run: () => open({ name: 'Hearing' }),
      },
    ];
  }, [found]);
  const numberOf = useScreenTargets(targets);
  const press = (id: string) => targets.find(t => t.id === id)?.run();

  return (
    <Screen>
      <ScreenHeader
        title="Voice"
        meta={message ?? 'WHEN ORITRA SPEAKS'}
        onBack={goBack}
      />
      {found && (
        <View style={styles.block}>
          <Txt style={body(17)}>
            Oritra reads out what it is about to do, and the way while you
            drive. These voices work without the internet.
          </Txt>
          <View>
            <SectionEyebrow>Voice</SectionEyebrow>
            {found.names.length === 0 ? (
              <Txt style={styles.none}>
                {Platform.OS === 'android'
                  ? 'This phone has no Indian English voice of its own yet. Press “Download voices” and choose English (India), once, over Wi-Fi.'
                  : 'This phone has no Indian English voice yet. It can be added in the phone settings, under Accessibility.'}
              </Txt>
            ) : (
              <View style={styles.choices}>
                {found.names.map((name, i) => (
                  <Choice
                    key={name}
                    label={`Voice ${i + 1}`}
                    n={numberOf(name)}
                    selected={name === found.chosen}
                    onPress={() => press(name)}
                  />
                ))}
              </View>
            )}
          </View>
          <View>
            <SectionEyebrow>Speed</SectionEyebrow>
            <View style={styles.choices}>
              {speeds.map(({ rate, label }) => (
                <Choice
                  key={label}
                  label={label}
                  n={numberOf(label)}
                  selected={Math.abs(rate - found.rate) < 0.01}
                  onPress={() => press(label)}
                />
              ))}
            </View>
          </View>
          <PrimaryAction
            label="LISTEN"
            n={numberOf('listen')}
            size={18}
            onPress={() => press('listen')}
          />
          {Platform.OS === 'android' && (
            <Button
              label="DOWNLOAD VOICES"
              n={numberOf('more')}
              variant="secondary"
              size={17}
              onPress={() => press('more')}
            />
          )}
          {note && (
            <Txt accessibilityLiveRegion="polite" style={styles.note}>
              {note}
            </Txt>
          )}
          <ListRowTile
            n={numberOf('noisy')}
            title="Noisy places"
            titleSize={17}
            meta="Say “Oritra” first, and your own words for yes and no"
            centered
            onPress={() => press('noisy')}
          />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: {
    paddingVertical: 18,
    paddingHorizontal: space.screenX,
    gap: 18,
  },
  choices: { gap: space.gridGap, marginTop: 8 },
  none: { ...body(16, { color: colors.ink60 }), marginTop: 8 },
  note: body(16, { strong: true, color: colors.accent800 }),
});
