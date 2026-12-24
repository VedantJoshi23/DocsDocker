import React from 'react';
import { StyleSheet } from 'react-native';
import { ListRowTile } from '../components/ListRowTile';
import { Txt } from '../components/Txt';
import { body, colors } from '../theme';
import { categoryName } from './categories';
import { daysUntil, expiryInWords } from './dates';
import type { VaultDocument } from './documents';
import { nameOf, usePeople } from './people';

/** Days before the expiry date when a document starts to stand out. */
export const SOON_DAYS = 30;

interface Props {
  doc: VaultDocument;
  n: number | null;
  onPress: () => void;
}

export function DocumentRow({ doc, n, onPress }: Props) {
  const soon = doc.expiry !== null && daysUntil(doc.expiry) <= SOON_DAYS;
  const name = usePeople(s => nameOf(s.people, doc.personId));
  const about = [name, categoryName(doc.category), doc.number]
    .filter(Boolean)
    .join(' · ');
  return (
    <ListRowTile
      n={n}
      title={doc.title}
      titleSize={17}
      meta={about}
      centered
      trailing={
        doc.expiry && (
          <Txt style={[styles.expiry, soon && styles.soon]}>
            {expiryInWords(doc.expiry)}
          </Txt>
        )
      }
      onPress={onPress}
    />
  );
}

const styles = StyleSheet.create({
  expiry: {
    ...body(13, { color: colors.ink60, height: 1.3 }),
    maxWidth: '42%',
    textAlign: 'right',
  },
  soon: body(13, { color: colors.accent800, height: 1.3, strong: true }),
});
