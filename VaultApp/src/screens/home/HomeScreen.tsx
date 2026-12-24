import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useMemo } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ListRowTile } from '../../components/ListRowTile';
import { Screen } from '../../components/Screen';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { SourceTag } from '../../components/SourceTag';
import { Txt } from '../../components/Txt';
import { searchDocuments } from '../../data/search';
import {
  categories,
  copy,
  documentsIn,
  homeMeta,
  recentDocuments,
  user,
} from '../../data/vault';
import { useScreenTargets } from '../../number-access';
import { setSearch, useAppStore } from '../../store/appStore';
import { body, colors, cond, mono, space } from '../../theme';
import { CategoryTile } from '../../components/CategoryTile';
import { categoryIcons } from './categoryIcons';
import { EmergencyBanner } from './EmergencyBanner';
import { SearchField } from '../../components/SearchField';
import { SearchResults } from './SearchResults';
import {
  categoryTargetId,
  documentTargetId,
  EMERGENCY_TARGET_ID,
  homeTargets,
  searchTargets,
} from './targets';

const categoryRows = Array.from(
  { length: Math.ceil(categories.length / 2) },
  (_, i) => categories.slice(i * 2, i * 2 + 2),
);

export function HomeScreen() {
  const { top } = useSafeAreaInsets();
  const toast = useAppStore(s => s.toast);
  const search = useAppStore(s => s.search);
  const query = search.trim();
  const results = useMemo(() => searchDocuments(query), [query]);
  const targets = useMemo(
    () => (query ? searchTargets(results) : homeTargets),
    [query, results],
  );
  const numberOf = useScreenTargets(targets);
  const runTarget = (id: string) => targets.find(t => t.id === id)?.run();

  // Android back clears a search before it leaves the app, as "0" does.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener(
        'hardwareBackPress',
        () => {
          const searching = useAppStore.getState().search !== '';
          setSearch('');
          return searching;
        },
      );
      return () => subscription.remove();
    }, []),
  );

  return (
    <Screen statusBarColor={colors.accent900}>
      <View style={[styles.header, { paddingTop: top + 18 }]}>
        <Txt style={styles.date}>{copy.homeDate}</Txt>
        <Txt accessibilityRole="header" style={styles.greeting}>
          {user.greeting}
        </Txt>
        <Txt accessibilityLiveRegion="polite" style={styles.meta}>
          {toast ?? homeMeta}
        </Txt>
      </View>

      <View style={styles.block}>
        <SearchField value={search} onChange={setSearch} />
      </View>

      {query ? (
        <SearchResults
          query={query}
          results={results}
          numberOf={numberOf}
          onOpen={runTarget}
        />
      ) : (
        <>
          <View style={[styles.block, styles.grid]}>
            {categoryRows.map(row => (
              <View key={row[0].id} style={styles.gridRow}>
                {row.map(category => {
                  const id = categoryTargetId(category.id);
                  return (
                    <CategoryTile
                      key={category.id}
                      category={{
                        ...category,
                        icon: categoryIcons[category.id],
                      }}
                      count={documentsIn(category.id).length}
                      n={numberOf(id)}
                      onPress={() => runTarget(id)}
                    />
                  );
                })}
              </View>
            ))}
          </View>

          <View style={styles.recents}>
            <SectionEyebrow>Recently opened</SectionEyebrow>
            {recentDocuments.map(doc => {
              const id = documentTargetId(doc.id);
              return (
                <ListRowTile
                  key={doc.id}
                  n={numberOf(id)}
                  title={doc.title}
                  titleSize={15}
                  trailing={<SourceTag source={doc.source} />}
                  onPress={() => runTarget(id)}
                />
              );
            })}
          </View>
        </>
      )}

      <View style={styles.spacer} />

      <View style={styles.banner}>
        <EmergencyBanner
          n={numberOf(EMERGENCY_TARGET_ID)}
          onPress={() => runTarget(EMERGENCY_TARGET_ID)}
        />
      </View>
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
  greeting: {
    ...cond(30, { color: colors.onDark, height: 1.05 }),
    marginTop: 6,
  },
  meta: {
    ...body(13, { color: colors.onDark, height: 1.55 }),
    opacity: 0.8,
    marginTop: 3,
  },
  block: { paddingTop: 14, paddingHorizontal: space.screenX },
  grid: { gap: space.gridGap },
  gridRow: { flexDirection: 'row', gap: space.gridGap },
  recents: { paddingTop: 16, paddingHorizontal: space.screenX },
  spacer: { flex: 1, minHeight: 16 },
  banner: { paddingVertical: 14, paddingHorizontal: space.screenX },
});
