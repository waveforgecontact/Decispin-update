import React, { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/layout/AppScreen';
import AppButton from '@/components/ui/AppButton';
import { theme } from '@/theme';
import { useAIStore } from '@/modules/ai/store/aiStore';
import { useWheelDraftStore } from '@/modules/wheel/store/wheelDraftStore';
import { saveAIHistoryItem } from '@/services/storage/aiHistoryStorage';
import { getSettings } from '@/hooks/useSettings';

export default function AIResultScreen() {
    const { t } = useTranslation();

    const result = useAIStore((state) => state.result);
    const clearResult = useAIStore((state) => state.clearResult);
    const setOptionsFromAI = useWheelDraftStore((state) => state.setOptionsFromAI);

    const hasSavedRef = useRef(false);

    useEffect(() => {
        const persist = async () => {
            if (!result || hasSavedRef.current) return;

            const settings = await getSettings();

            if (settings.haptics) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }

            if (settings.autoSaveAI) {
                await saveAIHistoryItem(result);
            }

            hasSavedRef.current = true;
        };

        persist();
    }, [result]);

    const onCreateWheel = () => {
        if (!result) return;
        setOptionsFromAI(
            result.title,
            result.suggestions.map((item) => item.label)
        );
        router.push('/wheel/spin');
    };

    const onBackToAI = () => {
        clearResult();
        router.replace('/ai');
    };

    const onOpenHistory = () => {
        router.push('/ai/history');
    };

    if (!result) {
        return (
            <AppScreen>
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyTitle}>{t('aiResult.emptyTitle')}</Text>
                    <Text style={styles.emptyText}>
                        {t('aiResult.emptyText')}
                    </Text>
                    <AppButton title={t('aiResult.goToAI')} onPress={() => router.replace('/ai')} />
                </View>
            </AppScreen>
        );
    }

    return (
        <AppScreen>
            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.heroCard}>
                    <Text style={styles.eyebrow}>{t('aiResult.eyebrow')}</Text>
                    <Text style={styles.title}>{result.title}</Text>
                    <Text style={styles.subtitle}>
                        {t('aiResult.promptLabel', { prompt: result.prompt || t('aiResult.noPrompt') })}
                    </Text>
                </View>

                <View style={styles.list}>
                    {result.suggestions.map((item, index) => (
                        <View key={item.id} style={styles.suggestionCard}>
                            <View style={styles.suggestionTop}>
                                <View style={styles.indexBadge}>
                                    <Text style={styles.indexBadgeText}>{index + 1}</Text>
                                </View>
                                <Text style={styles.suggestionTitle}>{item.label}</Text>
                            </View>
                            <Text style={styles.suggestionReason}>{item.reason}</Text>
                        </View>
                    ))}
                </View>

                <View style={styles.footerCard}>
                    <Text style={styles.footerTitle}>{t('aiResult.footerTitle')}</Text>
                    <Text style={styles.footerText}>
                        {t('aiResult.footerText')}
                    </Text>
                    <AppButton title={t('aiResult.createWheelButton')} onPress={onCreateWheel} />
                    <AppButton
                        title={t('aiResult.openHistoryButton')}
                        variant="secondary"
                        onPress={onOpenHistory}
                        style={{ marginTop: theme.spacing.sm }}
                    />
                    <AppButton
                        title={t('aiResult.backButton')}
                        variant="ghost"
                        onPress={onBackToAI}
                        style={{ marginTop: theme.spacing.sm }}
                    />
                </View>
            </ScrollView>
        </AppScreen>
    );
}

const styles = StyleSheet.create({
    content: { paddingBottom: theme.spacing.xxl },
    heroCard: {
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.radius.xxl,
        padding: theme.spacing.lg,
        borderWidth: 1,
        borderColor: theme.colors.border,
        marginTop: theme.spacing.md,
        marginBottom: theme.spacing.lg,
        ...theme.shadow.card,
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
        fontWeight: '800',
        marginBottom: theme.spacing.sm,
    },
    subtitle: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        lineHeight: 24,
    },
    list: { gap: theme.spacing.md, marginBottom: theme.spacing.lg },
    suggestionCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xl,
        padding: theme.spacing.md,
        borderWidth: 1,
        borderColor: theme.colors.border,
        ...theme.shadow.card,
    },
    suggestionTop: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: theme.spacing.sm,
    },
    indexBadge: {
        width: 30,
        height: 30,
        borderRadius: 999,
        backgroundColor: 'rgba(91,124,255,0.16)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: theme.spacing.sm,
    },
    indexBadgeText: { color: theme.colors.primary, fontWeight: '800' },
    suggestionTitle: {
        color: theme.colors.text,
        fontSize: theme.typography.subheading,
        fontWeight: '800',
        flex: 1,
    },
    suggestionReason: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        lineHeight: 22,
    },
    footerCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xl,
        padding: theme.spacing.lg,
        borderWidth: 1,
        borderColor: theme.colors.border,
    },
    footerTitle: {
        color: theme.colors.text,
        fontSize: theme.typography.subheading,
        fontWeight: '700',
        marginBottom: theme.spacing.xs,
    },
    footerText: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        lineHeight: 22,
        marginBottom: theme.spacing.md,
    },
    emptyContainer: { flex: 1, justifyContent: 'center' },
    emptyTitle: {
        color: theme.colors.text,
        fontSize: theme.typography.heading,
        fontWeight: '800',
        marginBottom: theme.spacing.sm,
        textAlign: 'center',
    },
    emptyText: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        textAlign: 'center',
        marginBottom: theme.spacing.lg,
        lineHeight: 22,
    },
});