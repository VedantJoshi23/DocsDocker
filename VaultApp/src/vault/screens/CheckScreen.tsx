import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Button } from '../../components/Button';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { TextField } from '../../components/TextField';
import { Txt } from '../../components/Txt';
import { useScreenTargets, type Target } from '../../number-access';
import { body, space } from '../../theme';
import {
  forgetArrival,
  setReplaces,
  tryPassword,
  useArrival,
} from '../arrival';
import { findSameFile, useDocuments } from '../documents';
import { goBack, open, openFromHome } from '../navigate';
import { PageImage } from '../PageImage';
import type { VaultRoutes } from '../routes';

type Props = NativeStackScreenProps<VaultRoutes, 'Check'>;

/** "Use this picture?": nothing is kept until the person has seen it. */
export function CheckScreen({ navigation }: Props) {
  const { height } = useWindowDimensions();
  const current = useArrival(s => s.current);
  const replaces = useArrival(s => s.replaces);
  const old = useDocuments(s => s.documents?.find(d => d.id === replaces));
  const [password, setPassword] = useState('');
  const [same, setSame] = useState<{ id: string; title: string } | null>(null);
  const file = current.stage === 'ready' ? current.file : null;

  // Leaving turns the file down. When the vault closes by itself, it waits.
  useEffect(
    () => navigation.addListener('beforeRemove', forgetArrival),
    [navigation],
  );

  useEffect(() => {
    let stale = false;
    setSame(null);
    if (file) {
      findSameFile(file.data).then(
        found => stale || setSame(found),
        () => {},
      );
    }
    return () => {
      stale = true;
    };
  }, [file]);

  const targets = useMemo((): Target[] => {
    const other: Target = {
      id: 'other',
      label: 'No, choose another',
      kicker: 'OPENING',
      run: () => {
        if (replaces === null) {
          openFromHome({ name: 'Add' });
          return;
        }
        openFromHome(
          { name: 'Document', params: { id: replaces } },
          { name: 'Add' },
        );
        // Leaving this screen forgot it, but only the file was turned down.
        setReplaces(replaces);
      },
    };
    if (current.stage === 'locked') {
      return [
        {
          id: 'unlock',
          label: 'Open with this password',
          kicker: 'OPENING',
          run: () => tryPassword(password),
        },
        other,
      ];
    }
    if (current.stage !== 'ready') {
      return [other];
    }
    return [
      same
        ? {
            id: 'use',
            label: 'Open the one you have',
            kicker: 'OPENING',
            run: () =>
              openFromHome({ name: 'Document', params: { id: same.id } }),
          }
        : {
            id: 'use',
            label:
              current.file.type === 'pdf'
                ? 'Use this document'
                : 'Use this picture',
            kicker: 'OPENING',
            run: () =>
              open({
                name: 'Details',
                params: { id: replaces ?? undefined, file: true },
              }),
          },
      other,
    ];
  }, [current, password, same, replaces]);
  const numberOf = useScreenTargets(targets);

  const page = current.stage === 'ready' ? current.page : null;
  const picture = page?.type === 'picture';
  const meta = [
    file?.from ? `FROM ${file.from.toUpperCase()}` : 'FROM ANOTHER APP',
    page && page.count > 1 ? `${page.count} PAGES` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Screen>
      <ScreenHeader
        title={picture ? 'Use this picture?' : 'Use this document?'}
        meta={file ? meta : 'A FILE FOR YOUR VAULT'}
        onBack={goBack}
      />
      {current.stage === 'locked' ? (
        <View style={styles.block}>
          <Txt style={body(17)}>
            This PDF is locked with a password. The email or website it came
            from usually says what it is.
          </Txt>
          <TextField
            label="Password of the PDF"
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={targets[0].run}
            autoCapitalize="none"
            autoComplete="off"
            note={current.wrong ? 'That password did not open it.' : null}
          />
        </View>
      ) : (
        <View style={styles.block}>
          <PageImage
            page={page}
            height={Math.max(220, height * 0.45)}
            label="The first page of the file"
            text={
              current.stage === 'failed' ? current.message : 'Opening the file…'
            }
          />
          {old && (
            <Txt style={body(17)}>
              {`This becomes the new version of ${old.title}. The old one is kept.`}
            </Txt>
          )}
          {same && (
            <Txt accessibilityLiveRegion="polite" style={body(17)}>
              {`This exact file is already in your vault, as ${same.title}.`}
            </Txt>
          )}
        </View>
      )}
      <View style={styles.block}>
        {targets.map(({ id, label, run }) =>
          id === 'other' ? (
            <Button
              key={id}
              label={label.toUpperCase()}
              n={numberOf(id)}
              variant="secondary"
              size={17}
              onPress={run}
            />
          ) : (
            <PrimaryAction
              key={id}
              label={label.toUpperCase()}
              n={numberOf(id)}
              size={18}
              onPress={run}
            />
          ),
        )}
      </View>
      <View style={styles.tail} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { paddingTop: 16, paddingHorizontal: space.screenX, gap: 14 },
  tail: { height: 20 },
});
