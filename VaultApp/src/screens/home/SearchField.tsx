import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Button } from '../../components/Button';
import { setSearch, useAppStore } from '../../store/appStore';
import { body, colors, space } from '../../theme';

export function SearchField() {
  const search = useAppStore(s => s.search);
  return (
    <View style={styles.field}>
      <TextInput
        accessibilityLabel="Search your documents"
        autoCorrect={false}
        maxFontSizeMultiplier={1.3}
        onChangeText={setSearch}
        placeholder="Search your documents"
        placeholderTextColor={colors.ink50}
        returnKeyType="search"
        style={styles.input}
        value={search}
      />
      {search !== '' && (
        <Button
          label="CLEAR"
          accessibilityLabel="Clear search"
          variant="ghost"
          size={12}
          onPress={() => setSearch('')}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.divider,
  },
  input: {
    ...body(16),
    // A fixed line height misaligns single-line input text on iOS.
    lineHeight: undefined,
    flex: 1,
    minHeight: space.minTarget,
    padding: 12,
  },
});
