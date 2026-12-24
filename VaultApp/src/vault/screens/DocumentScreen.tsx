import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import { ActionTile } from '../../components/ActionTile';
import { BlueprintBox } from '../../components/BlueprintBox';
import { Button } from '../../components/Button';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { SpecRow } from '../../components/SpecRow';
import { Txt } from '../../components/Txt';
import files, { type Page } from '../../native/NativeVaultFiles';
import { useFamily } from '../../family/family';
import type { Relative } from '../../family/relatives';
import {
  firstName,
  mayChange,
  useShown,
  type FamilyVault,
} from '../../family/shown';
import { useSync } from '../../sync/sync';
import { useScreenTargets, type Target } from '../../number-access';
import { body, colors, space } from '../../theme';
import { setReplaces } from '../arrival';
import { categoryName } from '../categories';
import { daysUntil, expiryInWords, momentInWords } from '../dates';
import {
  readFile,
  setArchived,
  useDocuments,
  type VaultDocument,
} from '../documents';
import { say, useMessage } from '../message';
import { goBack, open } from '../navigate';
import { PageImage } from '../PageImage';
import { nameOf, usePeople } from '../people';
import { remindersAllowed } from '../reminders';
import type { VaultRoutes } from '../routes';

type Props = NativeStackScreenProps<VaultRoutes, 'Document'>;

export function DocumentScreen({ route }: Props) {
  const { id } = route.params;
  const doc = useDocuments(s => s.documents?.find(d => d.id === id));
  return doc ? <Shown doc={doc} /> : <Screen>{null}</Screen>;
}

/** Hands a copy to another app, straight from memory. */
async function share(doc: VaultDocument) {
  try {
    const { data, name } = await readFile(doc.id);
    await files!.share(data, name ?? doc.title);
  } catch {
    say('It could not be shared.');
  }
}

type Action = Target & { tile: string };

/** Who added the newest file, seen from the person holding the phone. */
function addedBy(
  helper: string | null,
  vault: FamilyVault | null,
  me: string | null,
  relatives: Relative[],
) {
  if (helper === null) {
    return vault ? `By ${firstName(vault.name)}` : 'By you';
  }
  if (helper === me) {
    return 'By you';
  }
  const name = relatives.find(r => r.account === helper)?.name;
  return !vault && name ? `By ${firstName(name)}` : 'By a nominee';
}

function Shown({ doc }: { doc: VaultDocument }) {
  const message = useMessage(s => s.message);
  const name = usePeople(s => nameOf(s.people, doc.personId));
  const vault = useShown(s => s.vault);
  const relatives = useFamily(s => s.relatives);
  const me = useSync(s => s.account);
  const [page, setPage] = useState<Page | null>(null);
  const [failed, setFailed] = useState(false);
  const [sharing, setSharing] = useState(false);
  const { id, fileAddedAt, archived } = doc;

  // Looked at again when the person comes back from the question or the settings.
  const [allowed, setAllowed] = useState(remindersAllowed);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', () =>
      setAllowed(remindersAllowed()),
    );
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    let stale = false;
    setPage(null);
    readFile(id)
      .then(({ data, password }) => files!.page(data, password, 0, 1000))
      .then(
        first => stale || setPage(first),
        () => stale || setFailed(true),
      );
    return () => {
      stale = true;
    };
  }, [id, fileAddedAt]);

  const actions = useMemo(() => {
    const all: Action[] = [
      {
        id: 'view',
        tile: 'VIEW',
        label: 'View the document',
        kicker: 'OPENING',
        run: () => open({ name: 'Pages', params: { id } }),
      },
      {
        id: 'share',
        tile: 'SHARE',
        label: 'Share a copy',
        kicker: 'CONFIRM SHARE',
        run: () => setSharing(true),
      },
      {
        id: 'change',
        tile: 'DETAILS',
        label: 'Change the details',
        kicker: 'OPENING',
        run: () => open({ name: 'Details', params: { id, file: false } }),
      },
      {
        id: 'replace',
        tile: 'REPLACE',
        label: 'Replace with a new version',
        kicker: 'OPENING',
        run: () => {
          setReplaces(id);
          open({ name: 'Add' });
        },
      },
      {
        id: 'archive',
        tile: archived ? 'BRING BACK' : 'ARCHIVE',
        label: archived ? 'Bring back from the archive' : 'Archive it',
        kicker: 'CHOOSING',
        run: () =>
          setArchived(id, !archived).then(
            () => say(archived ? 'Back in your lists' : 'Archived'),
            () => say('That did not work. Nothing was changed.'),
          ),
      },
    ];
    // Somebody else's documents stay in the family, and only a nominee may
    // change them.
    return all.filter(
      action =>
        action.id === 'view' ||
        (action.id === 'share' ? vault === null : mayChange(vault)),
    );
  }, [id, archived, vault]);
  const answers = useMemo(
    (): Target[] => [
      {
        id: 'share-yes',
        label: 'Share it now',
        kicker: 'CONFIRM SHARE',
        run: () => {
          setSharing(false);
          share(doc);
        },
      },
      {
        id: 'share-no',
        label: 'Do not share',
        kicker: 'CHOOSING',
        run: () => setSharing(false),
      },
    ],
    [doc],
  );
  const numberOf = useScreenTargets(sharing ? answers : actions);

  const added = [
    addedBy(doc.helper, vault, me, relatives),
    doc.cameFrom && `from ${doc.cameFrom}`,
    momentInWords(fileAddedAt),
  ]
    .filter(Boolean)
    .join(', ');
  const rows: [string, string][] = [
    ...(name ? [['Belongs to', name] as [string, string]] : []),
    ['Kept under', categoryName(doc.category)],
    ['Number', doc.number ?? 'None'],
    ['Expiry', doc.expiry ? expiryInWords(doc.expiry) : 'No expiry date'],
    ...(vault === null && doc.expiry && !archived && daysUntil(doc.expiry) >= 0
      ? [
          [
            'Reminders',
            allowed
              ? '30, 7 and 1 days before, and on the day'
              : 'Off. Allow notifications for Vault in the phone settings.',
          ] as [string, string],
        ]
      : []),
    ['Added', added],
    ...(doc.versions > 1
      ? [['Older versions kept', `${doc.versions - 1}`] as [string, string]]
      : []),
  ];

  return (
    <Screen>
      <ScreenHeader
        title={doc.title}
        meta={
          message ??
          (archived ? 'ARCHIVED' : categoryName(doc.category).toUpperCase())
        }
        onBack={goBack}
      />
      <View style={styles.block}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View the document"
          onPress={actions[0].run}
        >
          <PageImage
            page={page}
            height={220}
            label="The first page"
            text={failed ? 'This document could not be shown.' : 'Opening…'}
          />
        </Pressable>
      </View>

      {sharing && (
        <View style={styles.block}>
          <BlueprintBox style={styles.ask}>
            <Txt accessibilityLiveRegion="assertive" style={body(17)}>
              Share a copy outside Vault? Whoever gets it can keep it and pass
              it on, and Vault cannot take it back.
            </Txt>
            {answers.map(({ id: answer, label, run }, i) => (
              <Button
                key={answer}
                label={label.toUpperCase()}
                n={numberOf(answer)}
                variant={i === 0 ? 'primary' : 'secondary'}
                size={17}
                onPress={run}
              />
            ))}
          </BlueprintBox>
        </View>
      )}

      {!sharing && (
        <View style={[styles.block, styles.actions]}>
          {[actions.slice(0, 3), actions.slice(3)]
            .filter(row => row.length > 0)
            .map(row => (
              <View key={row[0].id} style={styles.row}>
                {row.map(({ id: action, tile, label, run }) => (
                  <ActionTile
                    key={action}
                    label={tile}
                    accessibilityLabel={label}
                    n={numberOf(action)}
                    onPress={run}
                  />
                ))}
              </View>
            ))}
        </View>
      )}

      <View style={[styles.block, styles.last]}>
        <SectionEyebrow>Record</SectionEyebrow>
        {rows.map(([label, value], i) => (
          <SpecRow
            key={label}
            label={label}
            value={value}
            last={i === rows.length - 1}
          />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { paddingTop: 16, paddingHorizontal: space.screenX },
  ask: { gap: 12, backgroundColor: colors.accent100 },
  actions: { gap: space.tileGap },
  row: { flexDirection: 'row', gap: space.tileGap },
  last: { paddingBottom: 20 },
});
