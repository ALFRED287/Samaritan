import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { authApi } from '../api/auth';
import { AuthLayout } from '../components/AuthLayout';
import { PrimaryButton } from '../components/Buttons';
import { TextField } from '../components/TextField';
import { colors, space } from '../theme';

export function VerifyPhoneScreen({
  phone,
  onVerified,
  onBack,
}: {
  phone: string;
  onVerified: () => void;
  onBack: () => void;
}) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [wait, setWait] = useState(60);

  useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  async function verify() {
    if (!/^\d{6}$/.test(code)) {
      setError('Enter the 6-digit code');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await authApi.verifyPhone(phone, code);
      onVerified();
    } catch (verificationError: unknown) {
      setError(
        verificationError instanceof Error
          ? verificationError.message
          : 'Something went wrong.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    setError('');
    try {
      await authApi.resendOtp(phone, 'PHONE_VERIFY');
      setWait(60);
    } catch (resendError: unknown) {
      setError(
        resendError instanceof Error
          ? resendError.message
          : 'Something went wrong.',
      );
    }
  }

  return (
    <AuthLayout>
      <Text style={styles.title}>Verify your phone</Text>
      <Text style={styles.sub}>We sent a 6-digit code to {phone}.</Text>
      <TextField
        label="Verification code"
        value={code}
        onChangeText={(text) => setCode(text.replace(/\D/g, ''))}
        error={error}
        keyboardType="number-pad"
        maxLength={6}
        autoComplete="sms-otp"
        textContentType="oneTimeCode"
      />
      <View style={{ height: space.sm }} />
      <PrimaryButton title="Verify" onPress={verify} loading={loading} />
      <View style={styles.footer}>
        {wait > 0 ? (
          <Text style={styles.footerText}>Resend code in {wait}s</Text>
        ) : (
          <Text style={styles.footerText}>
            Didn&apos;t get a code?{' '}
            <Text
              style={styles.link}
              onPress={resend}
              accessibilityRole="link"
            >
              Resend code
            </Text>
          </Text>
        )}
        <Text style={[styles.footerText, { marginTop: space.md }]}>
          Wrong number?{' '}
          <Text
            style={styles.link}
            onPress={onBack}
            accessibilityRole="link"
          >
            Go back
          </Text>
        </Text>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    marginBottom: space.sm,
  },
  sub: { fontSize: 15, color: colors.muted, marginBottom: space.lg },
  footer: { marginTop: space.lg, alignItems: 'center' },
  footerText: { fontSize: 15, color: colors.muted },
  link: { color: colors.text, fontWeight: '600' },
});
