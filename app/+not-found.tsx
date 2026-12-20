import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import AppScreen from '@/components/layout/AppScreen';
import { theme } from '@/theme';

export default function NotFoundScreen() {
  return (
    <AppScreen>
      <View style={styles.container}>
        <Text style={styles.title}>Sayfa bulunamadı</Text>
        <Text style={styles.text}>
          Gitmeye çalıştığın ekran mevcut değil ya da route yanlış.
        </Text>

        <Link href="/home" style={styles.link}>
          Ana sayfaya dön
        </Link>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  title: {
    fontSize: theme.typography.heading,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
    textAlign: 'center',
  },
  text: {
    fontSize: theme.typography.body,
    color: theme.colors.textMuted,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: theme.spacing.lg,
  },
  link: {
    fontSize: theme.typography.body,
    fontWeight: '700',
    color: theme.colors.primary,
  },
});