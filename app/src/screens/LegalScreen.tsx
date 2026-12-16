import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, space } from '../theme';

export function LegalScreen({
  kind,
  onBack,
}: {
  kind: 'terms' | 'privacy';
  onBack: () => void;
}) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Pressable
          onPress={onBack}
          hitSlop={12}
          accessibilityRole="button"
        >
          <Text style={styles.back}>‹ Back</Text>
        </Pressable>
        <Text style={styles.title}>
          {kind === 'terms' ? 'Terms of Service' : 'Privacy Policy'}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  scroll: {
    padding: space.lg,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  back: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: space.lg,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
  },
});
