import React, { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { BlueprintBox } from '../../components/BlueprintBox';
import { Button } from '../../components/Button';
import { ListRowTile } from '../../components/ListRowTile';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { Txt } from '../../components/Txt';
import { openedStorage } from '../../lock/lockStore';
import files from '../../native/NativeVaultFiles';
import native from '../../native/NativeVaultSync';
import type { Target } from '../../number-access';
import { syncNow, useSync } from '../../sync/sync';
import { body, colors, space } from '../../theme';
import { say, useMessage } from '../../vault/message';
import { goBack, open } from '../../vault/navigate';
import { usePeople } from '../../vault/people';
import { problemInWords } from '../../vault/syncWords';
import { useFormTargets } from '../../vault/useFormTargets';
import { readCode, type Code } from '../code';
import { loadFamily, showVault, useFamily } from '../family';
import { addRelative } from '../relatives';
import { firstName } from '../shown';

/** Who may see this vault, and whose vaults this person may see. */
export function FamilyScreen() {
  const { relatives, vaults } = useFamily();
  const { stage, signedIn, family, account, problem, busy } = useSync();
  const message = useMessage(s => s.message);
  const people = usePeople(s => s.people) ?? [];
  const owner = people.find(p => p.owner);
  const lookedAfter = people.filter(p => !p.owner).map(p => p.name);
  const [found, setFound] = useState<Code | null>(null);
  /** It came as a picture, so nobody saw whose phone it was on. */
  const [sent, setSent] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const scan = async () => {
    setNote(null);
    let text: string | null;
    try {
      text = await native!.scan();
    } catch {
      setNote(
        Platform.OS === 'ios'
          ? "The camera did not open. Allow it for Oritra in the phone's settings, or choose a picture of the code."
          : 'The code reader did not open. The first time, it needs the internet. Please try again in a minute.',
      );
      return;
    }
    if (text !== null) {
      setSent(false);
      look(readCode(text), 'That is not a code from Oritra.');
    }
  };
  const choosePicture = async () => {
    setNote(null);
    try {
      const texts = await files!.pickCode();
      if (texts) {
        setSent(true);
        look(
          texts.map(readCode).find(code => code !== null) ?? null,
          'There is no code from Oritra in that picture. Please choose the picture that your relative sent you.',
        );
      }
    } catch {
      setNote('That picture could not be opened. Please choose another.');
    }
  };
  const look = (code: Code | null, otherwise: string) => {
    if (!code) {
      setNote(otherwise);
    } else if (code.account === account) {
      setNote('That is your own code. Oritra needs the one of your relative.');
    } else if (relatives.some(r => r.account === code.account)) {
      setNote(`${code.name} can already see your vault.`);
    } else {
      setFound(code);
    }
  };
  const letIn = async (code: Code) => {
    try {
      await addRelative(openedStorage(), code);
      await loadFamily();
      setFound(null);
      say(`Shared with ${firstName(code.name)}`);
      syncNow();
    } catch {
      setNote('That did not work. Nothing was shared. Please try again.');
    }
  };

  const ready = stage === 'on' && signedIn && family === true && !!owner;
  const first: Target[] = found
    ? [
        {
          id: 'yes',
          label: `Yes, let ${firstName(found.name)} see it`,
          kicker: 'CONFIRM SHARE',
          run: () => letIn(found),
        },
        {
          id: 'no',
          label: 'No, do not share',
          kicker: 'CHOOSING',
          run: () => setFound(null),
        },
      ]
    : stage !== 'on' || !signedIn
    ? [
        {
          id: 'account',
          label: 'Connect to my account',
          kicker: 'OPENING',
          run: () => open({ name: 'Sync' }),
        },
      ]
    : !owner
    ? [
        {
          id: 'person',
          label: 'Fill in my name',
          kicker: 'OPENING',
          run: () => open({ name: 'Person', params: {} }),
        },
      ]
    : ready
    ? [
        {
          id: 'scan',
          label: 'Let someone see my vault',
          kicker: 'OPENING',
          run: scan,
        },
        {
          id: 'picture',
          label: 'Choose their code from my photos',
          kicker: 'OPENING',
          run: choosePicture,
        },
        {
          id: 'code',
          label: 'Show or send my code',
          kicker: 'OPENING',
          run: () => open({ name: 'Code' }),
        },
      ]
    : [
        {
          id: 'again',
          label: 'Try again',
          kicker: 'CHOOSING',
          run: () => {
            syncNow();
          },
        },
      ];
  const lists: Target[] = found
    ? []
    : [
        ...vaults.map(
          (vault): Target => ({
            id: `vault:${vault.account}`,
            label: `The vault of ${vault.name}`,
            kicker: 'OPENING',
            run: () => {
              showVault(vault);
            },
          }),
        ),
        ...relatives.map(
          (relative): Target => ({
            id: `relative:${relative.account}`,
            label: `What ${relative.name} may see`,
            kicker: 'OPENING',
            run: () =>
              open({
                name: 'Relative',
                params: { account: relative.account },
              }),
          }),
        ),
      ];
  const numberOf = useFormTargets([...lists, ...first]);
  const run = (id: string) => lists.find(t => t.id === id)!.run();

  const why = found
    ? null
    : stage !== 'on' || !signedIn
    ? 'Sharing goes through your account. Your relatives need an account of their own.'
    : !owner
    ? 'Please fill in your name first, so that your relatives see whose vault it is.'
    : ready
    ? null
    : busy
    ? 'One moment…'
    : family === false
    ? 'The server is not ready for families yet. The script in server/2-family.sql has to be run there once.'
    : problem
    ? problemInWords(problem)
    : 'Oritra has to reach the server first.';

  return (
    <Screen>
      <ScreenHeader
        title="My family"
        meta={message ?? 'EACH PERSON HAS THEIR OWN VAULT'}
        onBack={goBack}
      />
      {!found && vaults.length > 0 && (
        <View style={styles.list}>
          <SectionEyebrow>Vaults you can open</SectionEyebrow>
          {vaults.map(({ account: id, name, nominee }) => (
            <ListRowTile
              key={id}
              centered
              n={numberOf(`vault:${id}`)}
              title={name}
              titleSize={17}
              meta={nominee ? 'You are the nominee' : 'You can look'}
              onPress={() => run(`vault:${id}`)}
            />
          ))}
        </View>
      )}
      {!found && (
        <View style={styles.list}>
          <SectionEyebrow>Who can see your vault</SectionEyebrow>
          {relatives.length === 0 && (
            <Txt style={styles.empty}>Nobody yet, only you.</Txt>
          )}
          {relatives.map(({ account: id, name, nominee }) => (
            <ListRowTile
              key={id}
              centered
              n={numberOf(`relative:${id}`)}
              title={name}
              titleSize={17}
              meta={nominee ? 'Your nominee: may change it too' : 'May look'}
              onPress={() => run(`relative:${id}`)}
            />
          ))}
        </View>
      )}
      <View style={styles.block}>
        {found && (
          <BlueprintBox style={styles.ask}>
            <Txt accessibilityLiveRegion="assertive" style={styles.question}>
              {`Let ${found.name} see your vault?`}
            </Txt>
            {sent && (
              <Txt style={body(17, { strong: true })}>
                {`This code came as a picture. Anybody can write a name in one, so share only if ${found.name} sent it to you. If you are not sure, call and ask.`}
              </Txt>
            )}
            <Txt style={body(17)}>
              They will see your documents, with the numbers printed on them,
              your emergency details and your trusted contacts.
              {lookedAfter.length > 0
                ? ` The same goes for ${lookedAfter.join(' and ')}.`
                : ''}{' '}
              New documents reach them by themselves.
            </Txt>
            <Txt style={body(17)}>
              They will not see the other lines in My information, such as bank
              details, and they cannot change anything.
            </Txt>
            <Txt style={body(17)}>
              You can end this at any time. But nobody can be sure that what has
              reached their phone is gone then.
            </Txt>
          </BlueprintBox>
        )}
        {why && <Txt style={body(17)}>{why}</Txt>}
        {note && (
          <Txt accessibilityLiveRegion="assertive" style={styles.note}>
            {note}
          </Txt>
        )}
        {first.map(({ id, label, run: go }, i) =>
          i === 0 ? (
            <PrimaryAction
              key={id}
              label={label.toUpperCase()}
              n={numberOf(id)}
              size={18}
              onPress={go}
            />
          ) : (
            <Button
              key={id}
              label={label.toUpperCase()}
              n={numberOf(id)}
              variant="secondary"
              size={17}
              onPress={go}
            />
          ),
        )}
        {ready && !found && (
          <Txt style={body(16, { color: colors.ink60 })}>
            To let someone see your vault, scan the code on their phone, or
            choose the picture of it that they sent you. To see theirs, show or
            send them yours.
          </Txt>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { paddingTop: 16, paddingHorizontal: space.screenX },
  block: { paddingVertical: 18, paddingHorizontal: space.screenX, gap: 16 },
  empty: { ...body(16, { color: colors.ink60 }), paddingVertical: 10 },
  ask: { gap: 12, backgroundColor: colors.accent100 },
  question: body(20, { strong: true }),
  note: body(17, { strong: true, color: colors.accent800 }),
});
