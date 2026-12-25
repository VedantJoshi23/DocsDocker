import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BlueprintBox } from '../../components/BlueprintBox';
import { Button } from '../../components/Button';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { SpecRow } from '../../components/SpecRow';
import { Txt } from '../../components/Txt';
import { openedStorage } from '../../lock/lockStore';
import type { Target } from '../../number-access';
import { syncNow, useSync } from '../../sync/sync';
import { body, colors, space } from '../../theme';
import { momentInWords } from '../../vault/dates';
import { say, useMessage } from '../../vault/message';
import { goBack } from '../../vault/navigate';
import type { VaultRoutes } from '../../vault/routes';
import { useFormTargets } from '../../vault/useFormTargets';
import { loadFamily, useFamily } from '../family';
import {
  endRelative,
  readHelp,
  setNominee,
  type Help,
  type Relative,
} from '../relatives';
import { firstName } from '../shown';

type Props = NativeStackScreenProps<VaultRoutes, 'Relative'>;

export function RelativeScreen({ route }: Props) {
  const { account } = route.params;
  const relative = useFamily(s => s.relatives.find(r => r.account === account));
  return relative ? <Shown relative={relative} /> : <Screen>{null}</Screen>;
}

interface Step {
  /** Read out in full before anything happens. */
  question: string;
  yes: string;
  done: string;
  /** Nothing is left to show here afterwards. */
  leaves?: boolean;
  run: () => Promise<unknown>;
}

function Shown({ relative }: { relative: Relative }) {
  const { account, name, nominee, since } = relative;
  const first = firstName(name);
  const other = useFamily(s =>
    s.relatives.find(r => r.nominee && r.account !== account),
  );
  const message = useMessage(s => s.message);
  const at = useSync(s => s.at);
  const [asked, setAsked] = useState<Step | null>(null);
  const [failed, setFailed] = useState(false);
  const [help, setHelp] = useState<Help[]>([]);

  useEffect(() => {
    let stale = false;
    readHelp(openedStorage(), account).then(
      found => stale || setHelp(found),
      () => {},
    );
    return () => {
      stale = true;
    };
  }, [account, at]);

  const steps = {
    name: {
      question: `Make ${name} your nominee? ${first} then sees everything in your vault, also ID, bank and insurance details, and can add and change things. A nominee cannot delete anything, share documents outside the family or let others in. You can take this back at any time.`,
      yes: `Yes, make ${first} my nominee`,
      done: `${first} is your nominee now`,
      run: () => setNominee(openedStorage(), account, true),
    },
    withdraw: {
      question: `Take this back? ${first} can still look at your documents and emergency details, but not change anything or see your ID and bank details.`,
      yes: 'Yes, take it back',
      done: `${first} is not your nominee any more`,
      run: () => setNominee(openedStorage(), account, false),
    },
    end: {
      question: `Stop sharing with ${name}? Nothing new reaches ${first} after this. Oritra also takes your vault off their phone the next time it connects, but nobody can be sure that no copy is left.`,
      yes: 'Yes, stop sharing',
      done: `${first} cannot see your vault any more`,
      leaves: true,
      run: () => endRelative(openedStorage(), account),
    },
  };
  const ask = (step: Step) => () => {
    setFailed(false);
    setAsked(step);
  };

  const targets: Target[] = asked
    ? [
        {
          id: 'yes',
          label: asked.yes,
          kicker: 'CHOOSING',
          run: async () => {
            try {
              await asked.run();
              say(asked.done);
              if (asked.leaves) {
                goBack();
              }
              setAsked(null);
              await loadFamily();
              syncNow();
            } catch {
              setFailed(true);
            }
          },
        },
        {
          id: 'no',
          label: 'No, leave it',
          kicker: 'CHOOSING',
          run: () => setAsked(null),
        },
      ]
    : [
        ...(nominee
          ? [
              {
                id: 'withdraw',
                label: 'Take back the nominee rights',
                kicker: 'CHOOSING' as const,
                run: ask(steps.withdraw),
              },
            ]
          : other
          ? []
          : [
              {
                id: 'name',
                label: 'Make my nominee',
                kicker: 'CHOOSING' as const,
                run: ask(steps.name),
              },
            ]),
        {
          id: 'end',
          label: 'Stop sharing',
          kicker: 'CHOOSING',
          run: ask(steps.end),
        },
      ];
  const numberOf = useFormTargets(targets);

  return (
    <Screen>
      <ScreenHeader
        title={name}
        meta={message ?? (nominee ? 'YOUR NOMINEE' : 'MAY SEE YOUR VAULT')}
        onBack={goBack}
      />
      <View style={styles.block}>
        {asked ? (
          <BlueprintBox style={styles.ask}>
            <Txt accessibilityLiveRegion="assertive" style={body(17)}>
              {asked.question}
            </Txt>
          </BlueprintBox>
        ) : (
          <View>
            <SpecRow label="Since" value={momentInWords(since)} />
            <SpecRow
              label="Sees"
              value={
                nominee
                  ? 'Everything'
                  : 'Documents, emergency details, contacts'
              }
            />
            <SpecRow
              label="Can change"
              value={nominee ? 'Documents and details' : 'Nothing'}
              last
            />
          </View>
        )}
        {failed && (
          <Txt accessibilityLiveRegion="assertive" style={styles.note}>
            That did not work. Nothing was changed. Please try again.
          </Txt>
        )}
        {targets.map(({ id, label, run }, i) =>
          asked && i === 0 ? (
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
        {!nominee && other && !asked && (
          <Txt style={body(16, { color: colors.ink60 })}>
            {`There can be one nominee. At the moment it is ${other.name}.`}
          </Txt>
        )}
      </View>
      {!asked && help.length > 0 && (
        <View style={styles.help}>
          <SectionEyebrow>{`What ${first} added or changed`}</SectionEyebrow>
          {help.map(({ id, what, at: when }, i) => (
            <SpecRow
              key={id}
              label={what}
              value={momentInWords(when)}
              last={i === help.length - 1}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { paddingVertical: 18, paddingHorizontal: space.screenX, gap: 16 },
  ask: { backgroundColor: colors.accent100 },
  note: body(17, { strong: true, color: colors.accent800 }),
  help: { paddingHorizontal: space.screenX, paddingBottom: 24 },
});
