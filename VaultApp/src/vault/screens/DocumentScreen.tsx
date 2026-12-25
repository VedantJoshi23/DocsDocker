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
import { mayChange, useShown } from '../../family/shown';
import { syncSoon } from '../../sync/sync';
import { useScreenTargets, type Target } from '../../number-access';
import { body, colors, space } from '../../theme';
import { useAdded } from '../added';
import { setReplaces } from '../arrival';
import { categoryName } from '../categories';
import { daysUntil, expiryInWords } from '../dates';
import {
  deleteDocument,
  loadDocuments,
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
  return doc ? (
    <Shown doc={doc} />
  ) : (
    <Screen>
      <ScreenHeader
        title="Document"
        meta="NOT IN THE VAULT ANY MORE"
        onBack={goBack}
      />
    </Screen>
  );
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

/** Deleting asks twice. */
type Question = 'share' | 'delete' | 'sure';

async function deleteForGood({ id, title }: VaultDocument) {
  try {
    await deleteDocument(id);
  } catch {
    say('That did not work. Nothing was deleted.');
    return;
  }
  goBack();
  await loadDocuments();
  say(`${title} is deleted`);
  syncSoon();
}

function Shown({ doc }: { doc: VaultDocument }) {
  const message = useMessage(s => s.message);
  const name = usePeople(s => nameOf(s.people, doc.personId));
  const vault = useShown(s => s.vault);
  const added = useAdded();
  const [page, setPage] = useState<Page | null>(null);
  const [failed, setFailed] = useState(false);
  const [question, setQuestion] = useState<Question | null>(null);
  const { id, fileAddedAt, archived, versions } = doc;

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
        run: () => setQuestion('share'),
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
      ...(versions > 1
        ? [
            {
              id: 'versions',
              tile: 'VERSIONS',
              label: 'Older versions',
              kicker: 'OPENING' as const,
              run: () => open({ name: 'Versions', params: { id } }),
            },
          ]
        : []),
      // Out of the lists first, so that it never takes just one press.
      ...(archived && vault === null
        ? [
            {
              id: 'delete',
              tile: 'DELETE',
              label: 'Delete it for ever',
              kicker: 'CHOOSING' as const,
              run: () => setQuestion('delete'),
            },
          ]
        : []),
    ];
    // Somebody else's documents stay in the family, and only a nominee may
    // change them.
    return all.filter(
      action =>
        action.id === 'view' ||
        action.id === 'versions' ||
        (action.id === 'share' ? vault === null : mayChange(vault)),
    );
  }, [id, archived, versions, vault]);
  const answers = useMemo((): Target[] => {
    const no: Target = {
      id: 'no',
      label: question === 'share' ? 'Do not share' : 'No, keep it',
      kicker: 'CHOOSING',
      run: () => setQuestion(null),
    };
    if (question === 'share') {
      const yes: Target = {
        id: 'yes',
        label: 'Share it now',
        kicker: 'CONFIRM SHARE',
        run: () => {
          setQuestion(null);
          share(doc);
        },
      };
      return [yes, no];
    }
    // The other way round the second time: the same number twice deletes nothing.
    return question === 'delete'
      ? [
          {
            id: 'yes',
            label: 'Yes, go on',
            kicker: 'CHOOSING',
            run: () => setQuestion('sure'),
          },
          no,
        ]
      : [
          no,
          {
            id: 'sure',
            label: 'Yes, delete it for ever',
            kicker: 'CHOOSING',
            run: () => {
              setQuestion(null);
              deleteForGood(doc);
            },
          },
        ];
  }, [doc, question]);
  const asked: Record<Question, string> = {
    share:
      'Share a copy outside Oritra? Whoever gets it can keep it and pass it on, and Oritra cannot take it back.',
    delete: `Delete ${doc.title} for ever?${
      versions > 1
        ? ` ${versions === 2 ? 'Both' : `All ${versions}`} versions of it go.`
        : ''
    } It goes from your phones, from the phones of everybody who can see your vault, and from the server. Phones that are not connected now follow later. Backup files you saved before still have it, and so does any copy that somebody kept.`,
    sure: `Are you sure? Nobody can bring ${doc.title} back.`,
  };
  const numberOf = useScreenTargets(question ? answers : actions);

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
              : 'Off. Allow notifications for Oritra in the phone settings.',
          ] as [string, string],
        ]
      : []),
    ['Added', added({ ...doc, addedAt: fileAddedAt })],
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

      {question && (
        <View style={styles.block}>
          <BlueprintBox style={styles.ask}>
            <Txt accessibilityLiveRegion="assertive" style={body(17)}>
              {asked[question]}
            </Txt>
            {answers.map(({ id: answer, label, run }) => (
              <Button
                key={answer}
                label={label.toUpperCase()}
                n={numberOf(answer)}
                variant={
                  answer === (question === 'share' ? 'yes' : 'no')
                    ? 'primary'
                    : 'secondary'
                }
                size={17}
                onPress={run}
              />
            ))}
          </BlueprintBox>
        </View>
      )}

      {!question && (
        <View style={[styles.block, styles.actions]}>
          {[actions.slice(0, 3), actions.slice(3, 6), actions.slice(6)]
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
