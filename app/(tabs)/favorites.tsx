import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import AppScreen from '@/components/layout/AppScreen';
import { theme } from '@/theme';

export default function HistoryScreen() {
    return (
        <AppScreen>
            <View style={styles.container}>
                <Text style={styles.eyebrow}>HISTORY</Text>
                <Text style={styles.title}>Your decision timeline</Text>
                <Text style={styles.subtitle}>
                    Spin history will appear here after we connect local storage in the
                    next step.
                </Text>

                <View style={styles.emptyCard}>
                    <Text style={styles.emptyTitle}>No history yet</Text>
                    <Text style={styles.emptyText}>
                        After using the wheel, your past results will be listed here with a
                        cleaner activity view.
                    </Text>
                </View>
            </View>
        </AppScreen>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        paddingTop: theme.spacing.md,
    },
    eyebrow: {
        color: theme.colors.primary,
        fontSize: theme.typography.caption,
        fontWeight: '800',
        letterSpacing: 1.2,
        marginBottom: theme.spacing.sm,
    },
    title: {
        color: theme.colors.text,
        fontSize: theme.typography.title,
        fontWeight: '900',
        marginBottom: theme.spacing.sm,
    },
    subtitle: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        lineHeight: 24,
        marginBottom: theme.spacing.xl,
    },
    emptyCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xl,
        padding: theme.spacing.lg,
        borderWidth: 1,
        borderColor: theme.colors.border,
    },
    emptyTitle: {
        color: theme.colors.text,
        fontSize: theme.typography.subheading,
        fontWeight: '800',
        marginBottom: theme.spacing.sm,
    },
    emptyText: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        lineHeight: 22,
    },
});