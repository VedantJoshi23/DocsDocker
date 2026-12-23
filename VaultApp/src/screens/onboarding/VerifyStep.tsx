import React from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { BlueprintBox } from '../../components/BlueprintBox';
import { Button } from '../../components/Button';
import { PrimaryAction } from '../../components/PrimaryAction';
import { SectionEyebrow } from '../../components/SectionEyebrow';
import { Txt } from '../../components/Txt';
import { documentById } from '../../data/vault';
import { aadhaar } from '../../services/aadhaar';
import { showToast, useAppStore } from '../../store/appStore';
import { body, colors, mono, space } from '../../theme';

export function VerifyStep({ onNext }: { onNext: () => void }) {
  const toast = useAppStore(s => s.toast);

  const sendOtp = async () => {
    try {
      await aadhaar.requestOtp();
      onNext();
    } catch {
      showToast('Could not send the OTP — try again');
    }
  };

  return (
    <>
      <BlueprintBox style={styles.card}>
        <SectionEyebrow>Verify with Aadhaar</SectionEyebrow>
        <Txt style={styles.label}>AADHAAR NUMBER</Txt>
        {/* Uncontrolled on purpose: what is typed is neither read nor kept. */}
        <TextInput
          accessibilityLabel="Aadhaar number"
          autoCorrect={false}
          defaultValue={documentById('aadhaar').number}
          keyboardType="number-pad"
          maxFontSizeMultiplier={1.3}
          style={styles.input}
        />
        <Txt accessibilityLiveRegion="polite" style={styles.note}>
          {toast ?? 'OTP goes to the mobile registered with UIDAI'}
        </Txt>
      </BlueprintBox>
      <PrimaryAction label="SEND OTP" size={16} onPress={sendOtp} />
      <Button
        label="Use mobile number instead"
        variant="ghost"
        size={13}
        onPress={onNext}
      />
    </>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, marginBottom: 16 },
  label: { ...mono(10.5, { color: colors.ink55 }), marginTop: 10 },
  input: {
    ...body(17),
    // A fixed line height misaligns single-line input text on iOS.
    lineHeight: undefined,
    letterSpacing: 1.36,
    minHeight: space.minTarget,
    marginTop: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  note: { ...mono(10.5, { color: colors.ink50 }), marginTop: 10 },
});
