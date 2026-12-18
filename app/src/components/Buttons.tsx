import { Ionicons } from '@expo/vector-icons';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
} from 'react-native';

import { colors, sizes } from '../theme';

export function PrimaryButton({
  title,
  onPress,
  loading,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      disabled={loading}
      style={({ pressed }) => [
        styles.primary,
        (pressed || loading) && { opacity: 0.7 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.onPrimary} />
      ) : (
        <Text style={styles.primaryText}>{title}</Text>
      )}
    </Pressable>
  );
}

export type SocialProvider = 'google' | 'apple' | 'facebook';

const icons = {
  google: 'logo-google',
  apple: 'logo-apple',
  facebook: 'logo-facebook',
} as const;

const names = {
  google: 'Google',
  apple: 'Apple',
  facebook: 'Facebook',
} as const;

export function SocialButton({
  provider,
  onPress,
}: {
  provider: SocialProvider;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Continue with ${names[provider]}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.social,
        pressed && { opacity: 0.6 },
      ]}
    >
      <Ionicons name={icons[provider]} size={22} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primary: {
    height: sizes.control,
    borderRadius: sizes.radiusPill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    color: colors.onPrimary,
    fontSize: 17,
    fontWeight: '600',
  },
  social: {
    flex: 1,
    height: sizes.control,
    borderRadius: sizes.radiusPill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
