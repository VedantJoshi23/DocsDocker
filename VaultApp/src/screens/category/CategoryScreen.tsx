import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { DocumentRow } from '../../components/DocumentRow';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { categoryById, documentsIn } from '../../data/vault';
import { goBack } from '../../navigation/navigate';
import type { RootStackParamList } from '../../navigation/routes';
import { useScreenTargets } from '../../number-access';
import { space } from '../../theme';
import { categoryTargets } from './targets';

type Props = NativeStackScreenProps<RootStackParamList, 'Category'>;

export function CategoryScreen({ route }: Props) {
  const { catId } = route.params;
  const category = categoryById(catId);
  const docs = documentsIn(catId);
  const targets = useMemo(() => categoryTargets(catId), [catId]);
  const numberOf = useScreenTargets(targets);

  return (
    <Screen>
      <ScreenHeader
        title={category.name}
        meta={`${docs.length} DOCUMENTS · ${category.sub}`}
        onBack={goBack}
      />
      <View style={styles.list}>
        {docs.map((doc, i) => (
          <DocumentRow
            key={doc.id}
            doc={doc}
            n={numberOf(doc.id)}
            onPress={targets[i].run}
          />
        ))}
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
});
