import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import AppScreen from '@/components/layout/AppScreen';
import AppButton from '@/components/ui/AppButton';
import { router } from 'expo-router';
import { theme } from '@/theme';

export default function ModalScreen() {
  return (
    <>
      <Stack.Screen options={{ presentation: 'modal', title: 'Modal' }} />
      <AppScreen>
        <View style={styles.container}>
          <Text style={styles.title}>Modal Screen</Text>
          <Text style={styles.text}>
            Bu ekran şimdilik placeholder olarak duruyor.
          </Text>

          <AppButton title="Go Home" onPress={() => router.replace('/home')} />
        </View>
      </AppScreen>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    gap: theme.spacing.md,
  },
  title: {
    fontSize: theme.typography.heading,
    fontWeight: '700',
    color: theme.colors.text,
  },
  text: {
    fontSize: theme.typography.body,
    color: theme.colors.textMuted,
    lineHeight: 22,
  },
});