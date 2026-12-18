import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AuthLayout, Divider, SocialRow } from '../components/AuthLayout';
import { PrimaryButton, type SocialProvider } from '../components/Buttons';
import { TextField } from '../components/TextField';
import { colors, space } from '../theme';

type Props = {
  notice?: string;
  onSubmit: (phone: string, password: string) => Promise<void>;
  onSocial: (provider: SocialProvider) => void;
  onGuest: () => void;
  onForgot: () => void;
  onGoSignup: () => void;
};

export function LoginScreen({
  notice,
  onSubmit,
  onSocial,
  onGuest,
  onForgot,
  onGoSignup,
}: Props) {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{
    phone?: string;
    password?: string;
    form?: string;
  }>({});
  const [loading, setLoading] = useState(false);

  async function submit() {
    const nextErrors: typeof errors = {};
    if (phone.replace(/\D/g, '').length < 9) {
      nextErrors.phone = 'Enter a valid phone number';
    }
    if (!password) nextErrors.password = 'Enter your password';
    setErrors(nextErrors);
    if (nextErrors.phone || nextErrors.password) return;

    setLoading(true);
    try {
      await onSubmit(phone.trim(), password);
    } catch (error: unknown) {
      setErrors({
        form:
          error instanceof Error
            ? error.message
            : 'Something went wrong. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout onGuest={onGuest} notice={notice}>
      <Text style={styles.title}>Log into your account</Text>
      <SocialRow onPress={onSocial} />
      <Divider text="or log in with" />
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
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secure
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password"
      />
      <Text
        style={styles.forgot}
        onPress={onForgot}
        accessibilityRole="link"
      >
        Forgot password?
      </Text>
      {errors.form ? (
        <Text style={styles.formError}>{errors.form}</Text>
      ) : null}
      <PrimaryButton title="Login" onPress={submit} loading={loading} />
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Don&apos;t have an account?{' '}
          <Text
            style={styles.link}
            onPress={onGoSignup}
            accessibilityRole="link"
          >
            Sign up here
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
    marginBottom: space.lg,
  },
  forgot: {
    fontSize: 14,
    color: colors.muted,
    marginTop: -space.sm,
    marginBottom: space.lg,
  },
  formError: {
    fontSize: 14,
    color: colors.error,
    marginBottom: space.md,
  },
  footer: {
    marginTop: space.lg,
    alignItems: 'center',
  },
  footerText: { fontSize: 15, color: colors.muted },
  link: { color: colors.text, fontWeight: '600' },
});
