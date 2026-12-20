import React, { useEffect, useRef, useState } from 'react';
import {
    Alert,
    Animated,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/layout/AppScreen';
import AppButton from '@/components/ui/AppButton';
import AppInput from '@/components/ui/AppInput';
import { theme } from '@/theme';
import { useAIStore } from '@/modules/ai/store/aiStore';
import type { AIRecommendationCategory } from '@/modules/ai/types';
import { useAdStore } from '@/modules/ad/store/adStore';
import { useRewardedAd } from '@/modules/ad/hooks/useAds';

// Token bu değerin altına düşünce "token kazan" kartı gösterilir
const LOW_TOKEN_THRESHOLD = 3;

const categories: { key: AIRecommendationCategory }[] = [
    { key: 'general' },
    { key: 'food' },
    { key: 'movie' },
    { key: 'activity' },
];

export default function AIIndexScreen() {
    const { t } = useTranslation();

    const prompt = useAIStore((state) => state.prompt);
    const category = useAIStore((state) => state.category);
    const loading = useAIStore((state) => state.loading);
    const error = useAIStore((state) => state.error);
    const setPrompt = useAIStore((state) => state.setPrompt);
    const setCategory = useAIStore((state) => state.setCategory);
    const generateResult = useAIStore((state) => state.generateResult);
    const clearError = useAIStore((state) => state.clearError);

    const tokens = useAdStore((state) => state.tokens);
    const canUseAI = useAdStore((state) => state.canUseAI);
    const spendToken = useAdStore((state) => state.spendToken);
    const earnTokens = useAdStore((state) => state.earnTokens);
    const adsRemoved = useAdStore((state) => state.adsRemoved);
    const { show: showRewarded } = useRewardedAd();

    const [watchingAd, setWatchingAd] = useState(false);
    const pulseAnim = useRef(new Animated.Value(1)).current;

    const showEarnCard = tokens < LOW_TOKEN_THRESHOLD;
    const isOutOfTokens = tokens <= 0;

    // "+1" rozeti hafifçe nabız atar: dikkat çeker ama rahatsız etmez
    useEffect(() => {
        if (!showEarnCard || adsRemoved) {
            pulseAnim.setValue(1);
            return;
        }
        const loop = Animated.loop(
            Animated.sequence([
                Animated.timing(pulseAnim, { toValue: 1.1, duration: 700, useNativeDriver: true }),
                Animated.timing(pulseAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
            ])
        );
        loop.start();
        return () => loop.stop();
    }, [showEarnCard, adsRemoved]);

    const onEarnPress = async () => {
        // Reklamları kaldıran kullanıcıya ödüllü reklam gösterilmez: paketlere yönlendir
        if (adsRemoved) {
            router.push('/ai/tokens');
            return;
        }
        if (watchingAd) return;

        setWatchingAd(true);
        try {
            const rewarded = await showRewarded();
            if (rewarded) {
                earnTokens();
                Alert.alert(t('ai.earnedAlert.title'), t('ai.earnedAlert.message'));
            }
        } finally {
            setWatchingAd(false);
        }
    };

    const onGenerate = async () => {
        if (!prompt.trim()) {
            Alert.alert(t('ai.missingInfo.title'), t('ai.missingInfo.message'));
            return;
        }

        if (!canUseAI()) {
            router.push('/ai/tokens');
            return;
        }

        spendToken();
        clearError();
        const result = await generateResult();

        if (result) {
            router.push('/ai/result');
        }
    };

    return (
        <AppScreen>
            <ScrollView
            
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.heroCard}>
                    <View style={styles.eyebrowRow}>
                        <Text style={styles.eyebrow}>{t('ai.eyebrow')}</Text>
                        <TouchableOpacity
                            activeOpacity={0.75}
                            style={styles.tokenBadge}
                            onPress={() => router.push('/ai/tokens')}
                        >
                            <Text style={styles.tokenText}>🪙 {tokens}</Text>
                            <Ionicons name="add-circle" size={15} color={theme.colors.primary} />
                        </TouchableOpacity>
                    </View>
                    <Text style={styles.title}>{t('ai.title')}</Text>
                    <Text style={styles.subtitle}>
                        {t('ai.subtitle')}
                    </Text>
                </View>

                <View style={styles.section}>
                    <AppInput
                        label={t('ai.inputLabel')}
                        placeholder={t('ai.inputPlaceholder')}
                        value={prompt}
                        onChangeText={setPrompt}
                        multiline
                        numberOfLines={4}
                        textAlignVertical="top"
                        style={styles.multilineInput}
                        editable={!loading}
                    />
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>{t('ai.categoryTitle')}</Text>

                    <View style={styles.categoryRow}>
                        {categories.map((item) => {
                            const active = category === item.key;

                            return (
                                <TouchableOpacity
                                    key={item.key}
                                    activeOpacity={0.9}
                                    style={[styles.categoryChip, active && styles.categoryChipActive]}
                                    onPress={() => !loading && setCategory(item.key)}
                                >
                                    <Text
                                        style={[
                                            styles.categoryChipText,
                                            active && styles.categoryChipTextActive,
                                        ]}
                                    >
                                        {t(`ai.categories.${item.key}`)}
                                    </Text>
                                </TouchableOpacity>
                            );
                        })}
                    </View>
                </View>

                {error ? (
                    <View style={styles.errorCard}>
                        <Text style={styles.errorTitle}>{t('ai.errorTitle')}</Text>
                        <Text style={styles.errorText}>{error}</Text>
                    </View>
                ) : null}

                {showEarnCard ? (
                    <TouchableOpacity
                        activeOpacity={0.88}
                        style={[
                            styles.earnCard,
                            isOutOfTokens && styles.earnCardEmpty,
                            watchingAd && styles.earnCardLoading,
                        ]}
                        onPress={onEarnPress}
                        disabled={watchingAd || loading}
                    >
                        <View style={[styles.earnIconWrap, adsRemoved && styles.earnIconWrapBuy]}>
                            <Ionicons
                                name={
                                    adsRemoved
                                        ? 'pricetag-outline'
                                        : watchingAd
                                            ? 'hourglass-outline'
                                            : 'play-circle-outline'
                                }
                                size={24}
                                color={adsRemoved ? '#F59E0B' : '#22C55E'}
                            />
                        </View>

                        <View style={styles.earnTextWrap}>
                            <Text style={styles.earnTitle}>
                                {isOutOfTokens
                                    ? t('ai.earn.emptyTitle', { defaultValue: 'Tokenin bitti' })
                                    : t('ai.earn.lowTitle', { defaultValue: 'Tokenin azalıyor' })}
                            </Text>
                            <Text style={styles.earnSub}>
                                {adsRemoved
                                    ? t('ai.earn.buyCta', { defaultValue: 'Token paketlerine göz at' })
                                    : watchingAd
                                        ? t('tokens.watchAd.loading')
                                        : t('tokens.watchAd.subtitle')}
                            </Text>
                        </View>

                        {adsRemoved ? (
                            <Ionicons name="chevron-forward" size={18} color={theme.colors.textMuted} />
                        ) : (
                            <Animated.View style={[styles.earnBadge, { transform: [{ scale: pulseAnim }] }]}>
                                <Text style={styles.earnBadgeText}>{t('tokens.watchAd.reward')}</Text>
                            </Animated.View>
                        )}
                    </TouchableOpacity>
                ) : null}

                <View style={styles.footerCard}>
                    <Text style={styles.footerTitle}>
                        {loading ? t('ai.thinking') : t('ai.generateTitle')}
                    </Text>
                    <Text style={styles.footerText}>
                        {loading
                            ? t('ai.preparing')
                            : t('ai.footerText', { count: tokens })}
                    </Text>

                    <AppButton
                        title={loading ? t('ai.generatingButton') : t('ai.generateButton')}
                        onPress={onGenerate}
                        loading={loading}
                        disabled={loading}
                    />
                </View>
            </ScrollView>
        </AppScreen>
    );
}

const styles = StyleSheet.create({
    content: {
        paddingBottom: theme.spacing.xxl,
    },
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
    eyebrowRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: theme.spacing.sm,
    },
    eyebrow: {
        color: theme.colors.primary,
        fontSize: theme.typography.caption,
        fontWeight: '800',
        letterSpacing: 1.2,
    },
    tokenBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: 'rgba(91,124,255,0.12)',
        borderRadius: theme.radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderWidth: 1,
        borderColor: 'rgba(91,124,255,0.35)',
    },
    tokenText: {
        color: theme.colors.primary,
        fontSize: theme.typography.caption,
        fontWeight: '800',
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
    section: {
        marginBottom: theme.spacing.lg,
    },
    sectionTitle: {
        color: theme.colors.text,
        fontSize: theme.typography.subheading,
        fontWeight: '700',
        marginBottom: theme.spacing.md,
    },
    categoryRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: theme.spacing.sm,
    },
    categoryChip: {
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.border,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: theme.radius.pill,
    },
    categoryChipActive: {
        backgroundColor: theme.colors.primary,
        borderColor: theme.colors.primary,
    },
    categoryChipText: {
        color: theme.colors.text,
        fontSize: theme.typography.caption,
        fontWeight: '700',
    },
    categoryChipTextActive: {
        color: theme.colors.white,
    },
    errorCard: {
        backgroundColor: 'rgba(239,68,68,0.08)',
        borderWidth: 1,
        borderColor: 'rgba(239,68,68,0.22)',
        borderRadius: theme.radius.xl,
        padding: theme.spacing.md,
        marginBottom: theme.spacing.md,
    },
    errorTitle: {
        color: theme.colors.danger,
        fontSize: theme.typography.body,
        fontWeight: '800',
        marginBottom: 4,
    },
    errorText: {
        color: theme.colors.danger,
        fontSize: theme.typography.caption,
        lineHeight: 20,
        opacity: 0.8,
    },
    earnCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.md,
        backgroundColor: 'rgba(34,197,94,0.08)',
        borderWidth: 1,
        borderColor: 'rgba(34,197,94,0.28)',
        borderRadius: theme.radius.xl,
        padding: theme.spacing.md,
        marginBottom: theme.spacing.md,
    },
    earnCardEmpty: {
        backgroundColor: 'rgba(245,158,11,0.10)',
        borderColor: 'rgba(245,158,11,0.40)',
    },
    earnCardLoading: {
        opacity: 0.6,
    },
    earnIconWrap: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: 'rgba(34,197,94,0.14)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    earnIconWrapBuy: {
        backgroundColor: 'rgba(245,158,11,0.14)',
    },
    earnTextWrap: {
        flex: 1,
    },
    earnTitle: {
        color: theme.colors.text,
        fontSize: theme.typography.body,
        fontWeight: '800',
        marginBottom: 2,
    },
    earnSub: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
        lineHeight: 18,
    },
    earnBadge: {
        backgroundColor: 'rgba(34,197,94,0.18)',
        borderWidth: 1,
        borderColor: 'rgba(34,197,94,0.40)',
        borderRadius: theme.radius.pill,
        paddingHorizontal: 12,
        paddingVertical: 7,
    },
    earnBadgeText: {
        color: '#22C55E',
        fontSize: theme.typography.caption,
        fontWeight: '800',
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
    multilineInput: {
        minHeight: 110,
        paddingTop: 14,
    },
});