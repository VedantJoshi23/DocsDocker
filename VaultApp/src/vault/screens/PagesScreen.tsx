import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { ActionTile } from '../../components/ActionTile';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Txt } from '../../components/Txt';
import files, { type Page } from '../../native/NativeVaultFiles';
import { useScreenTargets, type Target } from '../../number-access';
import { body, colors, space } from '../../theme';
import { readFile, useDocuments, type StoredFile } from '../documents';
import { goBack } from '../navigate';
import type { VaultRoutes } from '../routes';

type Props = NativeStackScreenProps<VaultRoutes, 'Pages'>;

const ZOOMS = [1, 1.5, 2, 3];
/** Sharp enough for most phones, before zooming in. */
const BASE_WIDTH = 1080;

/** One page at a time, with buttons instead of pinching so that voice can do it too. */
export function PagesScreen({ route }: Props) {
  const { id, file: version } = route.params;
  const { width } = useWindowDimensions();
  const title = useDocuments(s => s.documents?.find(d => d.id === id)?.title);
  const [file, setFile] = useState<StoredFile | null>(null);
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(0);
  const [page, setPage] = useState<Page | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    readFile(id, version).then(setFile, () => setFailed(true));
  }, [id, version]);

  useEffect(() => {
    let stale = false;
    if (file) {
      files!
        .page(file.data, file.password, index, BASE_WIDTH * ZOOMS[zoom])
        .then(
          next => stale || setPage(next),
          () => stale || setFailed(true),
        );
    }
    return () => {
      stale = true;
    };
  }, [file, index, zoom]);

  const count = page?.count ?? 1;
  const actions = useMemo(
    (): (Target & { tile: string })[] => [
      ...(zoom < ZOOMS.length - 1
        ? [
            {
              id: 'bigger',
              tile: 'BIGGER',
              label: 'Bigger',
              kicker: 'SHOWING' as const,
              run: () => setZoom(zoom + 1),
            },
          ]
        : []),
      ...(zoom > 0
        ? [
            {
              id: 'smaller',
              tile: 'SMALLER',
              label: 'Smaller',
              kicker: 'SHOWING' as const,
              run: () => setZoom(zoom - 1),
            },
          ]
        : []),
      ...(index > 0
        ? [
            {
              id: 'previous',
              tile: '← PAGE',
              label: 'Previous page',
              kicker: 'SHOWING' as const,
              run: () => setIndex(index - 1),
            },
          ]
        : []),
      ...(index < count - 1
        ? [
            {
              id: 'next',
              tile: 'PAGE →',
              label: 'Next page',
              kicker: 'SHOWING' as const,
              run: () => setIndex(index + 1),
            },
          ]
        : []),
    ],
    [zoom, index, count],
  );
  const numberOf = useScreenTargets(actions);

  const shown = width * ZOOMS[zoom];
  return (
    <Screen>
      <ScreenHeader
        title={title ?? ''}
        meta={`${version ? 'OLDER VERSION · ' : ''}PAGE ${
          index + 1
        } OF ${count}`}
        onBack={goBack}
      />
      <View style={styles.actions}>
        {actions.map(({ id: action, tile, label, run }) => (
          <ActionTile
            key={action}
            label={tile}
            accessibilityLabel={label}
            n={numberOf(action)}
            onPress={run}
          />
        ))}
      </View>
      {page ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
        >
          <Image
            accessible
            accessibilityLabel={`Page ${index + 1}`}
            source={{ uri: page.uri }}
            fadeDuration={0}
            style={{ width: shown, height: (shown * page.height) / page.width }}
          />
        </ScrollView>
      ) : (
        <Txt style={styles.text}>
          {failed ? 'This document could not be shown.' : 'Opening…'}
        </Txt>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: space.tileGap,
    padding: space.screenX,
  },
  text: { ...body(16, { color: colors.ink60 }), padding: space.screenX },
});
