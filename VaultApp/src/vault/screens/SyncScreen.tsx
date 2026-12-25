import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BlueprintBox } from '../../components/BlueprintBox';
import { Button } from '../../components/Button';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SpecRow } from '../../components/SpecRow';
import { TextField } from '../../components/TextField';
import { Txt } from '../../components/Txt';
import type { Target } from '../../number-access';
import { problemWith, tidyWords } from '../../storage/words';
import {
  connect,
  finishSetup,
  giveUp,
  logOut,
  logOutOthers,
  openWith,
  syncNow,
  useSync,
} from '../../sync/sync';
import { body, colors, space } from '../../theme';
import { useBackup } from '../backup';
import { momentInWords } from '../dates';
import { useMessage } from '../message';
import { goBack, open } from '../navigate';
import { problemInWords } from '../syncWords';
import { useFormTargets } from '../useFormTargets';

const questions = {
  here: 'Log out on this phone? Your documents, your details, the vaults of relatives and the emergency card go from this phone. They stay in your account and on your other phones. To come back you need your email, your password and your 12 words. Without the words nobody can open your account, so please look at the paper first.',
  others:
    'Log out all your other phones? Each one closes the vault as soon as Oritra on it reaches the server, within a few minutes if it is open there now. It opens again only with your email and password. The documents stay on that phone, encrypted, until somebody takes the vault off it there. All phones need this version of Oritra.',
};

/** The same vault on several phones, through the person's own account. */
export function SyncScreen() {
  const sync = useSync();
  const { stage, signedIn, busy, problem } = sync;
  const written = useBackup(s => s.written);
  const message = useMessage(s => s.message);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [typed, setTyped] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [asking, setAsking] = useState<'here' | 'others' | null>(null);

  const signingIn = stage === 'off' || (stage === 'on' && !signedIn);
  const signIn: Target = {
    id: 'sign-in',
    label: 'Sign in',
    kicker: 'OPENING',
    run: async () => {
      const who = stage === 'on' ? sync.email! : email;
      if (!who.trim() || !password) {
        setNote('Please type your email and your password.');
        return;
      }
      setNote(null);
      await connect(who, password);
      setPassword('');
    },
  };
  const otherAccount: Target = {
    id: 'other',
    label: 'Use another account',
    kicker: 'CHOOSING',
    run: () => {
      setNote(null);
      giveUp();
    },
  };
  const leave: Target = {
    id: 'leave',
    label: 'Log out on this phone',
    kicker: 'CHOOSING',
    run: () => setAsking('here'),
  };
  const targets: Target[] = asking
    ? [
        {
          id: 'no',
          label: 'No, stay logged in',
          kicker: 'CHOOSING',
          run: () => setAsking(null),
        },
        {
          id: 'yes',
          label:
            asking === 'here'
              ? 'I have my 12 words, log out'
              : 'Log out my other phones',
          kicker: 'CHOOSING',
          run: () => {
            setAsking(null);
            setNote(null);
            (asking === 'here' ? logOut : logOutOthers)();
          },
        },
      ]
    : signingIn
    ? [signIn, ...(stage === 'on' ? [leave] : [])]
    : stage === 'on'
    ? [
        {
          id: 'now',
          label: 'Compare now',
          kicker: 'CHOOSING',
          run: () => {
            syncNow();
          },
        },
        {
          id: 'others',
          label: 'Log out my other phones',
          kicker: 'CHOOSING',
          run: () => setAsking('others'),
        },
        leave,
      ]
    : stage === 'write'
    ? [
        written
          ? {
              id: 'finish',
              label: 'Finish setting up',
              kicker: 'SAVING',
              run: () => {
                finishSetup();
              },
            }
          : {
              id: 'words',
              label: 'Go to my 12 words',
              kicker: 'OPENING',
              run: () => open({ name: 'Backup' }),
            },
        otherAccount,
      ]
    : [
        {
          id: 'open',
          label: 'Open my account',
          kicker: 'OPENING',
          run: async () => {
            const wrong = problemWith(typed);
            if (wrong) {
              setNote(wrong);
            } else if (await openWith(tidyWords(typed))) {
              setTyped('');
              setNote(null);
            } else {
              setNote(
                'These words belong to something else. Please use the paper from your first phone.',
              );
            }
          },
        },
        otherAccount,
      ];
  const numberOf = useFormTargets(targets);

  const shown = note ?? (problem ? problemInWords(problem) : null);
  return (
    <Screen>
      <ScreenHeader
        title="My account and phones"
        meta={
          message ??
          (busy
            ? 'ONE MOMENT…'
            : stage === 'on' && signedIn
            ? 'CONNECTED'
            : 'NOT CONNECTED')
        }
        onBack={goBack}
      />
      <View style={styles.block}>
        {stage === 'off' && (
          <>
            <Txt style={body(17)}>
              With an account, your documents and details are the same on all
              your phones. Everything is encrypted on this phone first: the
              server cannot read it.
            </Txt>
            <Txt style={body(17)}>
              A mistake on one phone reaches the others, so keep making backups.
            </Txt>
            <TextField
              label="Email"
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
          </>
        )}
        {stage === 'write' && (
          <Txt style={body(17)}>
            {written
              ? 'Your 12 words are on paper. They will also open this account on your next phone.'
              : 'Your account is new. Before anything is sent, write down your 12 words. A new phone needs them, and nobody can find them for you.'}
          </Txt>
        )}
        {stage === 'words' && (
          <>
            <Txt style={body(17)}>
              This account already has a vault. Type the 12 words you wrote down
              on your first phone. This phone's own backups will use the same
              words from now on.
            </Txt>
            <TextField
              label="Your 12 words, in order"
              autoCapitalize="none"
              autoComplete="off"
              multiline
              returnKeyType="done"
              submitBehavior="blurAndSubmit"
              value={typed}
              onChangeText={setTyped}
              style={styles.words}
            />
          </>
        )}
        {stage === 'on' && (
          <BlueprintBox>
            <SpecRow label="Account" value={sync.email ?? ''} />
            <SpecRow
              label="Last compared"
              value={sync.at ? momentInWords(sync.at) : 'Not yet'}
            />
            <SpecRow label="Still to send" value={`${sync.toSend}`} />
            <SpecRow
              label="Files still to fetch"
              value={`${sync.toFetch}`}
              last={sync.toErase === 0}
            />
            {sync.toErase > 0 && (
              <SpecRow
                label="Deleted, still on the server"
                value={`${sync.toErase}`}
                last
              />
            )}
          </BlueprintBox>
        )}
        {stage === 'on' && sync.erases === false && (
          <Txt style={body(17)}>
            Deleted documents are gone from this phone, but the server still has
            them, encrypted. The script in server/3-delete.sql has to be run
            there once. Oritra then removes them by itself.
          </Txt>
        )}
        {asking && (
          <Txt accessibilityLiveRegion="assertive" style={body(17)}>
            {questions[asking]}
          </Txt>
        )}
        {signingIn && !asking && (
          <TextField
            label="Password"
            autoCapitalize="none"
            autoComplete="current-password"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
        )}
        {shown && (
          <Txt accessibilityLiveRegion="polite" style={styles.note}>
            {shown}
          </Txt>
        )}
        {sync.othersOut && !asking && (
          <Txt accessibilityLiveRegion="polite" style={styles.note}>
            Your other phones are logged out. Each one closes the vault when it
            next compares.
          </Txt>
        )}
        {sync.unreadable > 0 && (
          <Txt style={body(17)}>
            {`${sync.unreadable} entries in your account could not be read and were left out.`}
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
        {stage === 'on' && (
          <Txt style={body(16, { color: colors.ink60 })}>
            Oritra compares by itself while it is open.
          </Txt>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { paddingVertical: 18, paddingHorizontal: space.screenX, gap: 16 },
  words: { minHeight: 110, textAlignVertical: 'top' },
  note: body(17, { strong: true, color: colors.accent800 }),
});
