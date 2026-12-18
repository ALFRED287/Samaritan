import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../auth/AuthContext';
import { PrimaryButton } from '../components/Buttons';
import { colors, space } from '../theme';

export function HomeScreen() {
  const { user, signOut } = useAuth();
  const firstName = user?.fullName.split(' ')[0] ?? '';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={styles.wrap}>
        <Text style={styles.title}>Welcome, {firstName}</Text>
        <Text style={styles.sub}>
          You&apos;re signed in. Campaigns arrive in the next phase.
        </Text>
        <PrimaryButton title="Log out" onPress={signOut} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    justifyContent: 'center',
    padding: space.lg,
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
    marginBottom: space.sm,
  },
  sub: {
    fontSize: 15,
    color: colors.muted,
    marginBottom: space.xl,
  },
});
