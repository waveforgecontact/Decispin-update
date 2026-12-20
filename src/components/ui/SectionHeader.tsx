import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '@/theme';

type SectionHeaderProps = {
    eyebrow?: string;
    title: string;
    subtitle?: string;
};

export default function SectionHeader({
    eyebrow,
    title,
    subtitle,
}: SectionHeaderProps) {
    return (
        <View style={styles.container}>
            {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginBottom: theme.spacing.xl,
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
    },
});