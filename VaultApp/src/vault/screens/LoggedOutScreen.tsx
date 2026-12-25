import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { PrimaryAction } from '../../components/PrimaryAction';
import { Screen } from '../../components/Screen';
import { TextField } from '../../components/TextField';
import { Txt } from '../../components/Txt';
import { closeVault, showEmergency } from '../../lock/lockStore';
import { connect, logOut, useSync } from '../../sync/sync';
import { body, colors, cond, mono, space } from '../../theme';
import { problemInWords } from '../syncWords';

/** In place of the whole vault, once another phone has logged this one out. */
export function LoggedOutScreen() {
  const { top } = useSafeAreaInsets();
  const { email, busy, problem } = useSync();
  const [password, setPassword] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);

  const signIn = async () => {
    if (!password) {
      setNote('Please type your password.');
      return;
    }
    setNote(null);
    await connect(email!, password);
    setPassword('');
  };
  const shown =
    note ??
    (busy
      ? 'One moment…'
      : problem && problem !== 'loggedOut'
      ? problemInWords(problem)
      : null);

  return (
    <Screen statusBarColor={colors.accent900}>
      <View style={[styles.header, { paddingTop: top + 20 }]}>
        <Txt style={styles.name}>VAULT</Txt>
        <Txt accessibilityRole="header" style={styles.title}>
          This phone was logged out
        </Txt>
        <Txt style={styles.text}>
          Another phone of yours did this. The vault stays closed here until you
          sign in again.
        </Txt>
      </View>
      <View style={styles.content}>
        {asking ? (
          <>
            <Txt accessibilityLiveRegion="assertive" style={body(17)}>
              Take the vault off this phone? Your documents stay in your account
              and on your other phones. To use them here again you need your
              email, your password and your 12 words.
            </Txt>
            <PrimaryAction
              label="NO, LEAVE IT"
              size={18}
              onPress={() => setAsking(false)}
            />
            <Button
              label="YES, TAKE IT OFF"
              variant="secondary"
              size={17}
              onPress={() => {
                setAsking(false);
                logOut();
              }}
            />
          </>
        ) : (
          <>
            <Txt style={body(17)}>{email}</Txt>
            <TextField
              label="Password"
              autoCapitalize="none"
              autoComplete="current-password"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
            {shown && (
              <Txt accessibilityLiveRegion="polite" style={styles.note}>
                {shown}
              </Txt>
            )}
            <PrimaryAction label="SIGN IN" size={18} onPress={signIn} />
            <Button
              label="TAKE THE VAULT OFF THIS PHONE"
              variant="secondary"
              size={17}
              onPress={() => setAsking(true)}
            />
          </>
        )}
        <Button
          label="EMERGENCY"
          accessibilityLabel="Emergency, without opening the vault"
          variant="secondary"
          size={17}
          onPress={() => {
            closeVault();
            showEmergency(true);
          }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: space.onboardX,
    paddingBottom: 20,
    backgroundColor: colors.accent900,
  },
  name: {
    ...mono(10, { color: colors.onDark, tracking: 0.14, height: 1.55 }),
    opacity: 0.7,
  },
  title: { ...cond(30, { color: colors.onDark, height: 1.05 }), marginTop: 8 },
  text: {
    ...body(16, { color: colors.onDark, height: 1.5 }),
    marginTop: 8,
    opacity: 0.9,
  },
  content: { padding: space.onboardX, gap: 16 },
  note: body(17, { strong: true, color: colors.accent800 }),
});
