import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '../../components/Button';
import { PrimaryAction } from '../../components/PrimaryAction';
import { TextField } from '../../components/TextField';
import { Txt } from '../../components/Txt';
import { restoreVault, useLock } from '../../lock/lockStore';
import files from '../../native/NativeVaultFiles';
import { problemWith, tidyWords } from '../../storage/words';
import { body } from '../../theme';
import { askForReminders } from '../../vault/reminders';

/** Brings a vault back from its backup file and the 12 words. */
export function RestorePart() {
  const [chosen, setChosen] = useState(false);
  const [typed, setTyped] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const choose = async () => {
    try {
      files!.dropBackups();
      setChosen(await files!.chooseBackup());
      setNote(null);
    } catch {
      setNote('That file could not be opened.');
    }
  };
  const restore = async () => {
    const problem = problemWith(typed);
    if (problem || busy) {
      setNote(problem ?? note);
      return;
    }
    setBusy(true);
    setNote('Opening the backup…');
    await restoreVault(tidyWords(typed));
    if (useLock.getState().status === 'open') {
      files!.dropBackups();
      askForReminders().catch(() => {});
    } else {
      // The lock screen says what went wrong.
      setBusy(false);
      setNote(null);
    }
  };

  if (!chosen) {
    return (
      <View style={styles.part}>
        <Button
          label="I HAVE A BACKUP"
          variant="secondary"
          size={17}
          onPress={choose}
        />
        {note && <Txt style={body(16)}>{note}</Txt>}
      </View>
    );
  }
  return (
    <View style={styles.part}>
      <TextField
        label="Your 12 words, in order"
        autoCapitalize="none"
        autoComplete="off"
        multiline
        returnKeyType="done"
        submitBehavior="blurAndSubmit"
        value={typed}
        onChangeText={setTyped}
        note={note}
        style={styles.words}
      />
      <PrimaryAction label="OPEN THE BACKUP" size={18} onPress={restore} />
    </View>
  );
}

const styles = StyleSheet.create({
  part: { gap: 14, marginTop: 24 },
  words: { minHeight: 110, textAlignVertical: 'top' },
});
