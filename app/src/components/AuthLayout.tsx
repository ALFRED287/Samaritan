import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, space } from '../theme';
import { SocialButton, type SocialProvider } from './Buttons';

export function AuthLayout({
  onGuest,
  notice,
  children,
}: {
  onGuest?: () => void;
  notice?: string;
  children: ReactNode;
}) {
  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.container}>
            <View style={styles.topBar}>
              {onGuest ? (
                <Pressable
                  onPress={onGuest}
                  hitSlop={12}
                  accessibilityRole="button"
                >
                  <Text style={styles.guest}>Continue as guest</Text>
                </Pressable>
              ) : null}
            </View>
            {notice ? (
              <Text style={styles.notice}>{notice}</Text>
            ) : null}
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function SocialRow({
  onPress,
}: {
  onPress: (provider: SocialProvider) => void;
}) {
  return (
    <View style={styles.row}>
      <SocialButton
        provider="google"
        onPress={() => onPress('google')}
      />
      {Platform.OS === 'ios' && (
        <SocialButton
          provider="apple"
          onPress={() => onPress('apple')}
        />
      )}
      <SocialButton
        provider="facebook"
        onPress={() => onPress('facebook')}
      />
    </View>
  );
}

export function Divider({ text }: { text: string }) {
  return (
    <View style={styles.divider}>
      <View style={styles.line} />
      <Text style={styles.dividerText}>{text}</Text>
      <View style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  keyboard: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: 'center' },
  container: {
    width: '100%',
    maxWidth: 420,
    paddingHorizontal: space.lg,
    paddingBottom: space.xl,
  },
  topBar: {
    alignItems: 'flex-end',
    paddingTop: space.md,
    paddingBottom: space.lg,
  },
  guest: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  notice: {
    fontSize: 14,
    color: colors.muted,
    textAlign: 'center',
    marginBottom: space.md,
  },
  row: {
    flexDirection: 'row',
    gap: space.md,
    marginBottom: space.lg,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: space.lg,
  },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: {
    marginHorizontal: space.md,
    fontSize: 14,
    color: colors.muted,
  },
});
