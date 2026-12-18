import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { authApi } from '../api/auth';
import { AuthLayout } from '../components/AuthLayout';
import { PrimaryButton } from '../components/Buttons';
import { TextField } from '../components/TextField';
import { colors, space } from '../theme';

export function ForgotPasswordScreen({
  onDone,
  onBack,
}: {
  onDone: () => void;
  onBack: () => void;
}) {
  const [step, setStep] = useState<'phone' | 'reset'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function sendCode() {
    if (phone.replace(/\D/g, '').length < 9) {
      setErrors({ phone: 'Enter a valid phone number' });
      return;
    }
    setErrors({});
    setLoading(true);
    try {
      await authApi.forgotPassword(phone.trim());
      setStep('reset');
    } catch (error: unknown) {
      setErrors({
        form:
          error instanceof Error
            ? error.message
            : 'Something went wrong.',
      });
    } finally {
      setLoading(false);
    }
  }

  async function reset() {
    const nextErrors: Record<string, string> = {};
    if (!/^\d{6}$/.test(code)) nextErrors.code = 'Enter the 6-digit code';
    if (password.length < 8) nextErrors.password = 'Use at least 8 characters';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setLoading(true);
    try {
      await authApi.resetPassword(phone.trim(), code, password);
      onDone();
    } catch (error: unknown) {
      setErrors({
        form:
          error instanceof Error
            ? error.message
            : 'Something went wrong.',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout>
      <Text style={styles.title}>Reset your password</Text>
      {step === 'phone' ? (
        <>
          <Text style={styles.sub}>
            Enter your phone number and we&apos;ll text you a code.
          </Text>
          <TextField
            label="Phone number"
            value={phone}
            onChangeText={setPhone}
            error={errors.phone}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            placeholder="e.g. 0712 345 678"
          />
          {errors.form ? (
            <Text style={styles.formError}>{errors.form}</Text>
          ) : null}
          <PrimaryButton
            title="Send code"
            onPress={sendCode}
            loading={loading}
          />
        </>
      ) : (
        <>
          <Text style={styles.sub}>
            Enter the code we sent to {phone} and choose a new password.
          </Text>
          <TextField
            label="Verification code"
            value={code}
            onChangeText={(text) => setCode(text.replace(/\D/g, ''))}
            error={errors.code}
            keyboardType="number-pad"
            maxLength={6}
            autoComplete="sms-otp"
            textContentType="oneTimeCode"
          />
          <TextField
            label="New password"
            value={password}
            onChangeText={setPassword}
            error={errors.password}
            secure
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
          />
          {errors.form ? (
            <Text style={styles.formError}>{errors.form}</Text>
          ) : null}
          <PrimaryButton
            title="Reset password"
            onPress={reset}
            loading={loading}
          />
        </>
      )}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Remembered it?{' '}
          <Text
            style={styles.link}
            onPress={onBack}
            accessibilityRole="link"
          >
            Back to login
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
  formError: {
    fontSize: 14,
    color: colors.error,
    marginBottom: space.md,
  },
  footer: { marginTop: space.lg, alignItems: 'center' },
  footerText: { fontSize: 15, color: colors.muted },
  link: { color: colors.text, fontWeight: '600' },
});
