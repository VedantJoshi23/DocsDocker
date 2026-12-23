import React, { useEffect, useState } from 'react';
import { BackHandler, Keyboard, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Screen } from '../../components/Screen';
import { Txt } from '../../components/Txt';
import { open } from '../../navigation/navigate';
import { rememberSetupFinished } from '../../store/setup';
import { body, colors, cond, mono, space } from '../../theme';
import { NumberAccessStep } from './NumberAccessStep';
import { SourcesStep } from './SourcesStep';
import { VerifyStep } from './VerifyStep';

const STEPS = [
  {
    title: 'Set up your vault',
    body: 'One verification, then your issued documents arrive on their own.',
    Content: VerifyStep,
  },
  {
    title: 'Bring your documents in',
    body: 'Link the places your papers already live. Nothing is copied without your consent.',
    Content: SourcesStep,
  },
  {
    title: 'One more thing',
    body: 'The vault can be operated entirely by number.',
    Content: NumberAccessStep,
  },
];

export function OnboardingScreen() {
  const { top } = useSafeAreaInsets();
  const [index, setIndex] = useState(0);
  const step = STEPS[index];

  // Android back returns to the previous step; from the first it exits.
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        setIndex(i => Math.max(0, i - 1));
        return index > 0;
      },
    );
    return () => subscription.remove();
  }, [index]);

  const next = () => {
    Keyboard.dismiss();
    if (index === STEPS.length - 1) {
      rememberSetupFinished();
      open({ name: 'Home' });
    } else {
      setIndex(index + 1);
    }
  };

  return (
    <Screen key={index} statusBarColor={colors.accent900}>
      <View style={[styles.header, { paddingTop: top + 20 }]}>
        <Txt style={styles.progress}>
          {`SETUP ${index + 1} OF ${STEPS.length}`}
        </Txt>
        <Txt accessibilityRole="header" style={styles.title}>
          {step.title}
        </Txt>
        <Txt style={styles.body}>{step.body}</Txt>
      </View>
      <View style={styles.content}>
        <step.Content onNext={next} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: space.onboardX,
    paddingBottom: 16,
    backgroundColor: colors.accent900,
  },
  progress: {
    ...mono(10, { color: colors.onDark, tracking: 0.14, height: 1.55 }),
    opacity: 0.7,
  },
  title: { ...cond(30, { color: colors.onDark, height: 1.05 }), marginTop: 8 },
  body: {
    ...body(13.5, { color: colors.onDark, height: 1.55 }),
    maxWidth: 300,
    marginTop: 6,
    opacity: 0.82,
  },
  content: { padding: space.onboardX },
});
