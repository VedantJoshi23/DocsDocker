import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useMemo, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { CategoryTile } from '../../components/CategoryTile';
import { ListRowTile } from '../../components/ListRowTile';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { SearchField } from '../../components/SearchField';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { Txt } from '../../components/Txt';
import { showMine, showVault, useFamily } from '../../family/family';
import { firstName, mayChange, useShown } from '../../family/shown';
import { closeVault } from '../../lock/lockStore';
import {
  useScreenTargets,
  type Command,
  type Target,
} from '../../number-access';
import { hasServer } from '../../sync/server';
import { useSync } from '../../sync/sync';
import { body, colors, cond, mono, space } from '../../theme';
import { useBackup } from '../backup';
import { categories, categoryName } from '../categories';
import { dayInWords, daysUntil, momentInWords, today } from '../dates';
import { DocumentRow, SOON_DAYS } from '../DocumentRow';
import {
  searchDocuments,
  useDocuments,
  type VaultDocument,
} from '../documents';
import { useMessage } from '../message';
import { open } from '../navigate';
import { nameOf, usePeople } from '../people';
import { usePlaces } from '../places';
import { syncLine } from '../syncWords';

const RECENT = 3;

const rows = [0, 2, 4].map(i => categories.slice(i, i + 2));

const openDocument = (doc: VaultDocument) =>
  open({ name: 'Document', params: { id: doc.id } });

const documentTarget = (doc: VaultDocument): Target => ({
  id: doc.id,
  label: doc.title,
  kicker: 'OPENING',
  run: () => openDocument(doc),
});

const addTarget: Target = {
  id: 'add',
  label: 'Add a document',
  kicker: 'OPENING',
  run: () => open({ name: 'Add' }),
};

const backupTarget: Target = {
  id: 'backup',
  label: 'Backup',
  kicker: 'OPENING',
  run: () => open({ name: 'Backup' }),
};

const syncTarget: Target = {
  id: 'sync',
  label: 'My account and phones',
  kicker: 'OPENING',
  run: () => open({ name: 'Sync' }),
};

const voiceTarget: Target = {
  id: 'voice',
  label: 'Voice',
  kicker: 'OPENING',
  run: () => open({ name: 'Voice' }),
};

const familyTarget: Target = {
  id: 'family',
  label: 'My family',
  kicker: 'OPENING',
  run: () => open({ name: 'Family' }),
};

const mineTarget: Target = {
  id: 'mine',
  label: 'Back to my vault',
  kicker: 'OPENING',
  run: () => {
    showMine();
  },
};

const personTarget: Target = {
  id: 'person',
  label: 'Fill in my emergency details',
  kicker: 'OPENING',
  run: () => open({ name: 'Person', params: {} }),
};

const categoryTargets = categories.map(
  ({ id, name }): Target => ({
    id: `category:${id}`,
    label: name,
    kicker: 'OPENING',
    run: () => open({ name: 'Documents', params: { category: id } }),
  }),
);

export function HomeScreen() {
  const { top } = useSafeAreaInsets();
  const all = useDocuments(s => s.documents);
  const message = useMessage(s => s.message);
  const { people, contacts, notes } = usePeople();
  const owner = people?.find(p => p.owner);
  /** Whose vault this is, if it is not the own one. */
  const vault = useShown(s => s.vault);
  const { vaults, relatives } = useFamily();
  const mayAdd = mayChange(vault);
  const detailsMissing = vault === null && people !== null && !owner;
  const [search, setSearch] = useState('');
  const query = search.trim();

  const { kept, soon, recent } = useMemo(() => {
    const shown = (all ?? []).filter(doc => !doc.archived);
    const expiring = shown
      .filter(doc => doc.expiry && daysUntil(doc.expiry) <= SOON_DAYS)
      .sort((a, b) => a.expiry!.localeCompare(b.expiry!));
    return {
      kept: shown,
      soon: expiring,
      recent: shown.filter(doc => !expiring.includes(doc)).slice(0, RECENT),
    };
  }, [all]);
  const results = useMemo(
    () =>
      query
        ? searchDocuments(
            kept,
            query,
            doc =>
              `${categoryName(doc.category)} ${
                nameOf(people, doc.personId) ?? ''
              }`,
          )
        : [],
    [kept, query, people],
  );

  const vaultTargets = useMemo(
    () =>
      vaults.map(
        (other): Target => ({
          id: `vault:${other.account}`,
          label: `The vault of ${other.name}`,
          kicker: 'OPENING',
          run: () => {
            showVault(other);
          },
        }),
      ),
    [vaults],
  );
  const targets = useMemo(
    () =>
      query
        ? results.map(documentTarget)
        : [
            ...soon.map(documentTarget),
            ...(mayAdd ? [addTarget] : []),
            ...(detailsMissing ? [personTarget] : []),
            ...categoryTargets,
            ...recent.map(documentTarget),
            ...(vault
              ? [mineTarget]
              : [
                  ...(hasServer ? [...vaultTargets, familyTarget] : []),
                  backupTarget,
                  ...(hasServer ? [syncTarget] : []),
                  voiceTarget,
                ]),
          ],
    [query, results, soon, recent, detailsMissing, mayAdd, vault, vaultTargets],
  );
  // Any document can be opened by saying its name, whether it is shown or not.
  const commands = useMemo(
    () =>
      kept.map((doc): Command => {
        const same = kept.filter(
          other => other.title.toLowerCase() === doc.title.toLowerCase(),
        );
        return {
          phrase: doc.title.toLowerCase(),
          label: same.length > 1 ? `All called ${doc.title}` : doc.title,
          kicker: 'OPENING',
          run: () =>
            same.length > 1 ? setSearch(doc.title) : openDocument(doc),
        };
      }),
    [kept],
  );
  const numberOf = useScreenTargets(targets, commands);

  const backupAt = useBackup(s => s.at);
  const places = usePlaces(s => s.places);
  const sync = useSync();
  const newSince = [
    ...kept,
    ...(people ?? []),
    ...contacts,
    ...notes,
    ...places,
  ].filter(item => backupAt === null || item.changedAt > backupAt).length;
  const backupLine =
    backupAt === null
      ? 'None yet. Without one, a lost phone means lost documents.'
      : `Saved on ${momentInWords(backupAt)}${
          newSince > 0 ? ` · ${newSince} added or changed since` : ''
        }`;

  // Android back clears a search before it leaves the app.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          setSearch('');
          if (search === '' && vault) {
            showMine();
            return true;
          }
          return search !== '';
        },
      );
      return () => subscription.remove();
    }, [search, vault]),
  );

  if (all === null) {
    return <Screen statusBarColor={colors.accent900}>{null}</Screen>;
  }

  const count = `${kept.length} ${
    kept.length === 1 ? 'document' : 'documents'
  }`;
  const list = (docs: VaultDocument[]) =>
    docs.map(doc => (
      <DocumentRow
        key={doc.id}
        doc={doc}
        n={numberOf(doc.id)}
        onPress={() => openDocument(doc)}
      />
    ));

  return (
    <Screen statusBarColor={colors.accent900}>
      <View style={[styles.header, { paddingTop: top + 18 }]}>
        <Txt style={styles.date}>{dayInWords(today()).toUpperCase()}</Txt>
        <Txt accessibilityRole="header" style={styles.title}>
          {vault
            ? `${firstName(vault.name)}’s vault`
            : owner
            ? `Namaste, ${firstName(owner.name)}`
            : 'Your vault'}
        </Txt>
        <Txt accessibilityLiveRegion="polite" style={styles.meta}>
          {message ??
            `${count} · ${
              vault === null
                ? 'kept on this phone, encrypted'
                : vault.nominee
                ? 'you are the nominee'
                : 'you can look, not change'
            }`}
        </Txt>
      </View>

      {kept.length > 0 && (
        <View style={styles.block}>
          <SearchField value={search} onChange={setSearch} />
        </View>
      )}

      {query ? (
        <View style={styles.block}>
          <SectionEyebrow>
            {`${results.length} ${results.length === 1 ? 'result' : 'results'}`}
          </SectionEyebrow>
          {results.length === 0 && (
            <Txt style={styles.empty}>{`No documents match “${query}”`}</Txt>
          )}
          {list(results)}
        </View>
      ) : (
        <>
          {soon.length > 0 && (
            <View style={styles.block}>
              <SectionEyebrow>Needs renewing</SectionEyebrow>
              {list(soon)}
            </View>
          )}
          {mayAdd && (
            <View style={styles.block}>
              <PrimaryAction
                label="ADD A DOCUMENT"
                n={numberOf(addTarget.id)}
                size={18}
                onPress={addTarget.run}
              />
            </View>
          )}
          {detailsMissing && (
            <View style={styles.block}>
              <ListRowTile
                n={numberOf(personTarget.id)}
                title="Fill in your emergency details"
                titleSize={17}
                meta="Blood group, allergies and whom to call"
                centered
                onPress={personTarget.run}
              />
            </View>
          )}
          <View style={[styles.block, styles.grid]}>
            {rows.map(row => (
              <View key={row[0].id} style={styles.gridRow}>
                {row.map(category => (
                  <CategoryTile
                    key={category.id}
                    category={category}
                    count={kept.filter(d => d.category === category.id).length}
                    n={numberOf(`category:${category.id}`)}
                    onPress={() =>
                      open({
                        name: 'Documents',
                        params: { category: category.id },
                      })
                    }
                  />
                ))}
              </View>
            ))}
          </View>
          {recent.length > 0 && (
            <View style={styles.block}>
              <SectionEyebrow>Added last</SectionEyebrow>
              {list(recent)}
            </View>
          )}
          {vault ? (
            <View style={[styles.block, styles.close]}>
              <Button
                label="BACK TO MY VAULT"
                n={numberOf(mineTarget.id)}
                variant="secondary"
                size={17}
                onPress={mineTarget.run}
              />
            </View>
          ) : (
            <>
              {hasServer && (
                <View style={styles.block}>
                  <SectionEyebrow>Family</SectionEyebrow>
                  {vaults.map(({ account, name, nominee }, i) => (
                    <ListRowTile
                      key={account}
                      n={numberOf(`vault:${account}`)}
                      title={`${name}’s vault`}
                      titleSize={17}
                      meta={nominee ? 'You are the nominee' : 'You can look'}
                      centered
                      onPress={vaultTargets[i].run}
                    />
                  ))}
                  <ListRowTile
                    n={numberOf(familyTarget.id)}
                    title={familyTarget.label}
                    titleSize={17}
                    meta={
                      relatives.length === 0
                        ? 'Let a relative see your vault, or see theirs'
                        : `${relatives
                            .map(r => firstName(r.name))
                            .join(', ')} can see your vault`
                    }
                    centered
                    onPress={familyTarget.run}
                  />
                </View>
              )}
              <View style={styles.block}>
                <ListRowTile
                  n={numberOf(backupTarget.id)}
                  title="Backup"
                  titleSize={17}
                  meta={backupLine}
                  centered
                  onPress={backupTarget.run}
                />
              </View>
              {hasServer && (
                <View style={styles.block}>
                  <ListRowTile
                    n={numberOf(syncTarget.id)}
                    title={syncTarget.label}
                    titleSize={17}
                    meta={syncLine(sync)}
                    centered
                    onPress={syncTarget.run}
                  />
                </View>
              )}
              <View style={styles.block}>
                <ListRowTile
                  n={numberOf(voiceTarget.id)}
                  title={voiceTarget.label}
                  titleSize={17}
                  meta="How Oritra speaks, and what it listens for"
                  centered
                  onPress={voiceTarget.run}
                />
              </View>
              <View style={[styles.block, styles.close]}>
                <Button
                  label="CLOSE MY VAULT"
                  variant="secondary"
                  onPress={closeVault}
                />
              </View>
            </>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: space.screenX,
    paddingBottom: 14,
    backgroundColor: colors.accent900,
  },
  date: {
    ...mono(10, { color: colors.onDark, tracking: 0.14, height: 1.55 }),
    opacity: 0.7,
  },
  title: { ...cond(30, { color: colors.onDark }), marginTop: 6 },
  meta: {
    ...body(14, { color: colors.onDark, height: 1.5 }),
    opacity: 0.85,
    marginTop: 3,
  },
  block: { paddingTop: 16, paddingHorizontal: space.screenX },
  grid: { gap: space.gridGap },
  gridRow: { flexDirection: 'row', gap: space.gridGap },
  empty: { ...body(16, { color: colors.ink60 }), paddingVertical: 12 },
  close: { paddingTop: 24, paddingBottom: 20 },
});
