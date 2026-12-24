import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ListRowTile } from '../../components/ListRowTile';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { Txt } from '../../components/Txt';
import { useScreenTargets, type Target } from '../../number-access';
import { body, colors, space } from '../../theme';
import { useAdded } from '../added';
import { readVersions, useDocuments, type Version } from '../documents';
import { goBack, open } from '../navigate';
import type { VaultRoutes } from '../routes';

type Props = NativeStackScreenProps<VaultRoutes, 'Versions'>;

/** Everything that was replaced is still here, and can be looked at. */
export function VersionsScreen({ route }: Props) {
  const { id } = route.params;
  const doc = useDocuments(s => s.documents?.find(d => d.id === id));
  const added = useAdded();
  const [versions, setVersions] = useState<Version[]>([]);
  const [failed, setFailed] = useState(false);

  // Read again when another phone adds one.
  const count = doc?.versions;
  useEffect(() => {
    let stale = false;
    readVersions(id).then(
      all => stale || setVersions(all),
      () => stale || setFailed(true),
    );
    return () => {
      stale = true;
    };
  }, [id, count]);

  const targets = useMemo(
    () =>
      versions.map(
        ({ id: file }, i): Target => ({
          id: file,
          label:
            i === 0 ? 'The newest version' : `Version ${versions.length - i}`,
          kicker: 'OPENING',
          // The page says that it is an older one if it gets a file.
          run: () =>
            open({ name: 'Pages', params: i === 0 ? { id } : { id, file } }),
        }),
      ),
    [versions, id],
  );
  const numberOf = useScreenTargets(targets);

  return (
    <Screen>
      <ScreenHeader
        title={doc?.title ?? ''}
        meta="ALL VERSIONS, THE NEWEST FIRST"
        onBack={goBack}
      />
      <View style={styles.list}>
        {failed && (
          <Txt style={styles.text}>The versions could not be read.</Txt>
        )}
        {targets.map(({ id: file, label, run }, i) => (
          <ListRowTile
            key={file}
            n={numberOf(file)}
            title={label}
            titleSize={17}
            meta={added(versions[i])}
            onPress={run}
          />
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: space.screenX, paddingBottom: 20 },
  text: { ...body(16, { color: colors.ink60 }), paddingVertical: 10 },
});
