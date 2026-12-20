import React, { useCallback, useState } from 'react';
import {
    Alert,
    FlatList,
    RefreshControl,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/layout/AppScreen';
import AppButton from '@/components/ui/AppButton';
import SectionHeader from '@/components/ui/SectionHeader';
import { theme } from '@/theme';
import type { AIResult } from '@/modules/ai/types';
import { clearAIHistory, getAIHistory } from '@/services/storage/aiHistoryStorage';
import { useWheelDraftStore } from '@/modules/wheel/store/wheelDraftStore';

function formatDate(timestamp: number, locale: string): string {
    return new Date(timestamp).toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export default function AIHistoryScreen() {
    const { t, i18n } = useTranslation();

    const [items, setItems] = useState<AIResult[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [clearing, setClearing] = useState(false);

    const setOptionsFromPreset = useWheelDraftStore(
        (state) => state.setOptionsFromPreset
    );

    const loadHistory = async () => {
        const data = await getAIHistory();
        setItems(data);
    };

    useFocusEffect(
        useCallback(() => {
            let active = true;

            const run = async () => {
                setLoading(true);
                const data = await getAIHistory();

                if (active) {
                    setItems(data);
                    setLoading(false);
                }
            };

            run();

            return () => {
                active = false;
            };
        }, [])
    );

    const onRefresh = async () => {
        setRefreshing(true);
        await loadHistory();
        setRefreshing(false);
    };

    const onClear = () => {
        Alert.alert(t('aiHistory.clearAlert.title'), t('aiHistory.clearAlert.message'), [
            { text: t('aiHistory.clearAlert.cancel'), style: 'cancel' },
            {
                text: t('aiHistory.clearAlert.confirm'),
                style: 'destructive',
                onPress: async () => {
                    setClearing(true);
                    await clearAIHistory();
                    await loadHistory();
                    setClearing(false);
                },
            },
        ]);
    };

    return (
        <AppScreen>
            <FlatList
                data={items}
                keyExtractor={(item, index) => `${item.createdAt}-${item.title}-${index}`}
                contentContainerStyle={[
                    styles.content,
                    items.length === 0 && styles.emptyContent,
                ]}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                }
                ListHeaderComponent={
                    <View>
                        <SectionHeader
                            eyebrow={t('aiHistory.eyebrow')}
                            title={t('aiHistory.title')}
                            subtitle={t('aiHistory.subtitle')}
                        />

                        {items.length > 0 ? (
                            <AppButton
                                title={t('aiHistory.clearButton')}
                                variant="secondary"
                                onPress={onClear}
                                loading={clearing}
                                style={styles.clearButton}
                            />
                        ) : null}
                    </View>
                }
                renderItem={({ item }) => (
                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>{item.title}</Text>
                        <Text style={styles.cardPrompt}>
                            {t('aiHistory.promptLabel', { prompt: item.prompt || t('aiHistory.noPrompt') })}
                        </Text>
                        <Text style={styles.cardDate}>{formatDate(item.createdAt, i18n.language)}</Text>

                        <View style={styles.chips}>
                            {item.suggestions.slice(0, 4).map((suggestion) => (
                                <View key={suggestion.id} style={styles.chip}>
                                    <Text style={styles.chipText}>{suggestion.label}</Text>
                                </View>
                            ))}
                        </View>

                        <AppButton
                            title={t('aiHistory.createWheelButton')}
                            onPress={() => {
                                setOptionsFromPreset(
                                    item.title,
                                    item.suggestions.map((suggestion) => suggestion.label)
                                );
                                router.push('/wheel/spin');
                            }}
                            style={{ marginTop: theme.spacing.md }}
                        />
                    </View>
                )}
                ListEmptyComponent={
                    !loading ? (
                        <View style={styles.emptyCard}>
                            <Text style={styles.emptyTitle}>{t('aiHistory.emptyTitle')}</Text>
                            <Text style={styles.emptyText}>
                                {t('aiHistory.emptyText')}
                            </Text>
                        </View>
                    ) : (
                        <View style={styles.emptyCard}>
                            <Text style={styles.emptyTitle}>{t('aiHistory.loadingTitle')}</Text>
                        </View>
                    )
                }
            />
        </AppScreen>
    );
}

const styles = StyleSheet.create({
    content: {
        paddingTop: theme.spacing.md,
        paddingBottom: theme.spacing.xxl,
    },
    emptyContent: {
        flexGrow: 1,
    },
    clearButton: {
        marginBottom: theme.spacing.lg,
    },
    card: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xl,
        padding: theme.spacing.lg,
        borderWidth: 1,
        borderColor: theme.colors.border,
        marginBottom: theme.spacing.md,
        ...theme.shadow.card,
    },
    cardTitle: {
        color: theme.colors.text,
        fontSize: theme.typography.subheading,
        fontWeight: '800',
        marginBottom: theme.spacing.xs,
    },
    cardPrompt: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        lineHeight: 22,
        marginBottom: theme.spacing.xs,
    },
    cardDate: {
        color: theme.colors.primary,
        fontSize: theme.typography.caption,
        fontWeight: '700',
        marginBottom: theme.spacing.md,
    },
    chips: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: theme.spacing.sm,
    },
    chip: {
        backgroundColor: theme.colors.surfaceAlt,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 8,
    },
    chipText: {
        color: theme.colors.text,
        fontSize: theme.typography.caption,
        fontWeight: '700',
    },
    emptyCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xl,
        padding: theme.spacing.lg,
        borderWidth: 1,
        borderColor: theme.colors.border,
        justifyContent: 'center',
    },
    emptyTitle: {
        color: theme.colors.text,
        fontSize: theme.typography.subheading,
        fontWeight: '800',
        marginBottom: theme.spacing.sm,
        textAlign: 'center',
    },
    emptyText: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        lineHeight: 22,
        textAlign: 'center',
    },
});