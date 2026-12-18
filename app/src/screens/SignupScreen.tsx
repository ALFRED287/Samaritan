import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AuthLayout, Divider, SocialRow } from '../components/AuthLayout';
import { PrimaryButton, type SocialProvider } from '../components/Buttons';
import { TextField } from '../components/TextField';
import { colors, space } from '../theme';

type Props = {
  notice?: string;
  onSubmit: (data: {
    fullName: string;
    phone: string;
    email?: string;
    password: string;
  }) => Promise<void>;
  onSocial: (provider: SocialProvider) => void;
  onGuest: () => void;
  onGoLogin: () => void;
  onOpenLegal: (kind: 'terms' | 'privacy') => void;
};

export function SignupScreen({
  notice,
  onSubmit,
  onSocial,
  onGuest,
  onGoLogin,
  onOpenLegal,
}: Props) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function submit() {
    const nextErrors: Record<string, string> = {};
    if (!firstName.trim()) nextErrors.firstName = 'Required';
    if (!lastName.trim()) nextErrors.lastName = 'Required';
    if (phone.replace(/\D/g, '').length < 9) {
      nextErrors.phone = 'Enter a valid phone number';
    }
    if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address';
    }
    if (password.length < 8) {
      nextErrors.password = 'Use at least 8 characters';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setLoading(true);
    try {
      await onSubmit({
        fullName: `${firstName.trim()} ${lastName.trim()}`,
        phone: phone.trim(),
        email: email.trim() || undefined,
        password,
      });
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
      <SocialRow onPress={onSocial} />
      <Divider text="or sign up with" />
      <View style={styles.nameRow}>
        <View style={styles.nameField}>
          <TextField
            label="First name"
            value={firstName}
            onChangeText={setFirstName}
            error={errors.firstName}
            autoCapitalize="words"
            autoComplete="given-name"
            textContentType="givenName"
          />
        </View>
        <View style={styles.nameField}>
          <TextField
            label="Last name"
            value={lastName}
            onChangeText={setLastName}
            error={errors.lastName}
            autoCapitalize="words"
            autoComplete="family-name"
            textContentType="familyName"
          />
        </View>
      </View>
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
        label="Email (optional)"
        value={email}
        onChangeText={setEmail}
        error={errors.email}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        error={errors.password}
        secure
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
      />
      <Text style={styles.consent}>
        By signing up, you agree to our{' '}
        <Text
          style={styles.link}
          onPress={() => onOpenLegal('terms')}
          accessibilityRole="link"
        >
          Terms of Service
        </Text>{' '}
        and{' '}
        <Text
          style={styles.link}
          onPress={() => onOpenLegal('privacy')}
          accessibilityRole="link"
        >
          Privacy Policy
        </Text>
        .
      </Text>
      {errors.form ? (
        <Text style={styles.formError}>{errors.form}</Text>
      ) : null}
      <PrimaryButton title="Sign up" onPress={submit} loading={loading} />
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Already have an account?{' '}
          <Text
            style={styles.link}
            onPress={onGoLogin}
            accessibilityRole="link"
          >
            Login here
          </Text>
        </Text>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  nameRow: { flexDirection: 'row', gap: space.md },
  nameField: { flex: 1 },
  consent: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: space.md,
  },
  link: { color: colors.text, fontWeight: '600' },
  formError: {
    fontSize: 14,
    color: colors.error,
    marginBottom: space.md,
  },
  footer: { marginTop: space.lg, alignItems: 'center' },
  footerText: { fontSize: 15, color: colors.muted },
});
