import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { ListRowTile } from '../../components/ListRowTile';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Txt } from '../../components/Txt';
import { useScreenTargets, type Target } from '../../number-access';
import { body, colors, space } from '../../theme';
import { categoryName } from '../categories';
import { DocumentRow } from '../DocumentRow';
import { useDocuments } from '../documents';
import { useMessage } from '../message';
import { goBack, open } from '../navigate';
import type { VaultRoutes } from '../routes';

type Props = NativeStackScreenProps<VaultRoutes, 'Documents'>;

export function DocumentsScreen({ route }: Props) {
  const { category, archived = false } = route.params ?? {};
  const all = useDocuments(s => s.documents);
  const message = useMessage(s => s.message);
  const { docs, hidden } = useMemo(() => {
    const here = (all ?? []).filter(
      doc => category === undefined || doc.category === category,
    );
    return {
      docs: here
        .filter(doc => doc.archived === archived)
        .sort((a, b) => a.title.localeCompare(b.title)),
      hidden: archived ? 0 : here.filter(doc => doc.archived).length,
    };
  }, [all, category, archived]);

  const targets = useMemo(
    (): Target[] => [
      ...docs.map(
        (doc): Target => ({
          id: doc.id,
          label: doc.title,
          kicker: 'OPENING',
          run: () => open({ name: 'Document', params: { id: doc.id } }),
        }),
      ),
      ...(hidden > 0
        ? [
            {
              id: 'archived',
              label: 'Archived documents',
              kicker: 'OPENING' as const,
              run: () =>
                open({
                  name: 'Documents',
                  params: { category, archived: true },
                }),
            },
          ]
        : []),
    ],
    [docs, hidden, category],
  );
  const numberOf = useScreenTargets(targets);

  const title = category ? categoryName(category) : 'All documents';
  const count = `${docs.length} ${
    docs.length === 1 ? 'DOCUMENT' : 'DOCUMENTS'
  }`;
  return (
    <Screen>
      <ScreenHeader
        title={archived ? `${title}, archived` : title}
        meta={message ?? count}
        onBack={goBack}
      />
      <View style={styles.list}>
        {docs.length === 0 && (
          <Txt style={styles.empty}>
            {archived ? 'Nothing is archived.' : 'There is nothing here yet.'}
          </Txt>
        )}
        {docs.map((doc, i) => (
          <DocumentRow
            key={doc.id}
            doc={doc}
            n={numberOf(doc.id)}
            onPress={targets[i].run}
          />
        ))}
        {hidden > 0 && (
          <ListRowTile
            n={numberOf('archived')}
            title={`Archived (${hidden})`}
            onPress={targets[docs.length].run}
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    paddingTop: 6,
    paddingHorizontal: space.screenX,
    paddingBottom: 16,
  },
  empty: { ...body(16, { color: colors.ink60 }), paddingVertical: 14 },
});
