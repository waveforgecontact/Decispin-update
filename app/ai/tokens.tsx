import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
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
import { theme } from '@/theme';
import { useAdStore } from '@/modules/ad/store/adStore';
import { useRewardedAd } from '@/modules/ad/hooks/useAds';
import { useRevenueCat } from '@/modules/ad/hooks/useRevenueCat';
import { PurchasesPackage } from 'react-native-purchases';

// Animasyonlu token sayacı
function AnimatedTokenCount({ count }: { count: number }) {
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const prevCount = useRef(count);

    useEffect(() => {
        if (count !== prevCount.current) {
            prevCount.current = count;
            Animated.sequence([
                Animated.spring(scaleAnim, {
                    toValue: 1.35,
                    useNativeDriver: true,
                    speed: 30,
                    bounciness: 12,
                }),
                Animated.spring(scaleAnim, {
                    toValue: 1,
                    useNativeDriver: true,
                    speed: 20,
                    bounciness: 6,
                }),
            ]).start();
        }
    }, [count]);

    return (
        <Animated.Text style={[styles.tokenCount, { transform: [{ scale: scaleAnim }] }]}>
            {count}
        </Animated.Text>
    );
}

// Token miktarı (product id'den)
const TOKEN_LABELS: Record<string, number> = {
    'decispin_tokens_10': 10,
    'decispin_tokens_30': 30,
    'decispin_tokens_100': 100,
};

export default function TokensScreen() {
    const { t } = useTranslation();

    const tokens = useAdStore((state) => state.tokens);
    const earnTokens = useAdStore((state) => state.earnTokens);
    const { show: showRewarded } = useRewardedAd();
    const [watchingAd, setWatchingAd] = useState(false);

    const {
        removeAdsPackage,
        tokenPackages,
        isLoading,
        isPurchasing,
        adsRemoved,
        purchasePackage,
        restorePurchases,
    } = useRevenueCat();

    const glowAnim = useRef(new Animated.Value(0.6)).current;

    useEffect(() => {
        Animated.loop(
            Animated.sequence([
                Animated.timing(glowAnim, { toValue: 1, duration: 1800, useNativeDriver: true }),
                Animated.timing(glowAnim, { toValue: 0.6, duration: 1800, useNativeDriver: true }),
            ])
        ).start();
    }, []);

    const onWatchAd = async () => {
        setWatchingAd(true);
        try {
            const rewarded = await showRewarded({ maxWaitMs: 8000 });
            if (rewarded) {
                earnTokens();
                Alert.alert(t('tokens.earnedAlert.title'), t('tokens.earnedAlert.message'));
            } else {
                // Reklam yüklenemedi / yarıda kapatıldı: kullanıcı sessiz kalmasın.
                Alert.alert(
                    t('ads.rewarded.notReadyTitle'),
                    t('ads.rewarded.notReadyMessage')
                );
            }
        } finally {
            setWatchingAd(false);
        }
    };

    const onPurchase = async (pkg: PurchasesPackage) => {
        await purchasePackage(pkg);
    };

    // Token paketini sıraya göre bul (10, 30, 100)
    const sortedTokenPackages = [...tokenPackages].sort((a, b) => {
        const aTokens = TOKEN_LABELS[a.product.identifier] ?? 0;
        const bTokens = TOKEN_LABELS[b.product.identifier] ?? 0;
        return aTokens - bTokens;
    });

    return (
        <AppScreen>
            <ScrollView
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={false}
            >
                {/* Back */}
                <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => router.back()}
                    style={styles.backRow}
                >
                    <Ionicons name="chevron-back" size={18} color={theme.colors.textMuted} />
                    <Text style={styles.backText}>{t('tokens.back')}</Text>
                </TouchableOpacity>

                {/* Sıfır token uyarısı */}
                {tokens === 0 && (
                    <View style={styles.emptyBanner}>
                        <Ionicons name="warning-outline" size={18} color="#EF4444" />
                        <Text style={styles.emptyBannerText}>
                            {t('tokens.emptyBanner')}
                        </Text>
                    </View>
                )}

                {/* Token hero */}
                <View style={styles.heroCard}>
                    <Animated.View style={[styles.glowRing, { opacity: glowAnim }]} />
                    <View style={styles.coinWrap}>
                        <Text style={styles.coinEmoji}>🪙</Text>
                    </View>
                    <Text style={styles.heroLabel}>{t('tokens.heroLabel')}</Text>
                    <AnimatedTokenCount count={tokens} />
                    <Text style={[styles.heroSub, tokens === 0 && styles.heroSubDanger]}>
                        {t('tokens.heroSub', { count: tokens })}
                    </Text>
                    <View style={styles.progressTrack}>
                        <View
                            style={[
                                styles.progressFill,
                                { width: `${Math.min((tokens / 20) * 100, 100)}%` as any },
                            ]}
                        />
                    </View>
                    <Text style={styles.progressHint}>{t('tokens.progressHint')}</Text>
                </View>

                {/* Remove Ads */}
                {!adsRemoved && (
                    <View style={styles.sectionBlock}>
                        <View style={styles.sectionLabelRow}>
                            <View style={[styles.sectionDot, { backgroundColor: '#8B5CF6' }]} />
                            <Text style={styles.sectionLabel}>{t('tokens.sections.removeAds')}</Text>
                        </View>

                        <TouchableOpacity
                            activeOpacity={0.88}
                            style={styles.removeAdsCard}
                            onPress={() => removeAdsPackage && onPurchase(removeAdsPackage)}
                            disabled={isPurchasing}
                        >
                            {/* Üst satır: icon + başlık + fiyat */}
                            <View style={styles.removeAdsHeader}>
                                <View style={[styles.adIconWrap, { backgroundColor: 'rgba(139,92,246,0.12)', borderColor: 'rgba(139,92,246,0.22)' }]}>
                                    <Ionicons name="shield-checkmark-outline" size={26} color="#8B5CF6" />
                                </View>
                                <View style={styles.adTextWrap}>
                                    <Text style={styles.adTitle}>{t('tokens.removeAds.title')}</Text>
                                    <Text style={styles.adSub}>{t('tokens.removeAds.subtitle')}</Text>
                                </View>
                                <View style={[styles.adRewardBadge, { backgroundColor: 'rgba(139,92,246,0.14)', borderColor: 'rgba(139,92,246,0.3)' }]}>
                                    {isPurchasing
                                        ? <ActivityIndicator size="small" color="#8B5CF6" />
                                        : <Text style={[styles.adRewardText, { color: '#8B5CF6' }]}>
                                            {removeAdsPackage?.product.priceString ?? t('tokens.removeAds.defaultPrice')}
                                          </Text>
                                    }
                                </View>
                            </View>

                            {/* Alt satır: özellikler */}
                            <View style={styles.removeAdsFeatures}>
                                {[
                                    { icon: 'ban-outline', text: t('tokens.removeAds.features.noAds') },
                                    { icon: 'gift-outline', text: t('tokens.removeAds.features.bonus') },
                                    { icon: 'heart-outline', text: t('tokens.removeAds.features.support') },
                                ].map((item) => (
                                    <View key={item.text} style={styles.removeAdsFeatureRow}>
                                        <Ionicons name={item.icon as any} size={15} color="#8B5CF6" />
                                        <Text style={styles.removeAdsFeatureText}>{item.text}</Text>
                                    </View>
                                ))}
                            </View>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Ads Removed badge */}
                {adsRemoved && (
                    <View style={styles.adsRemovedBanner}>
                        <Ionicons name="shield-checkmark" size={18} color="#8B5CF6" />
                        <Text style={styles.adsRemovedText}>{t('tokens.adsRemovedBanner')}</Text>
                    </View>
                )}

                {/* Watch ad */}
                {!adsRemoved && (
                    <View style={styles.sectionBlock}>
                        <View style={styles.sectionLabelRow}>
                            <View style={styles.sectionDot} />
                            <Text style={styles.sectionLabel}>{t('tokens.sections.earnTokens')}</Text>
                        </View>
                        <TouchableOpacity
                            activeOpacity={0.88}
                            style={[styles.adCard, watchingAd && styles.adCardLoading]}
                            onPress={onWatchAd}
                            disabled={watchingAd}
                        >
                            <View style={styles.adLeft}>
                                <View style={styles.adIconWrap}>
                                    <Ionicons
                                        name={watchingAd ? 'hourglass-outline' : 'play-circle-outline'}
                                        size={26}
                                        color="#22C55E"
                                    />
                                </View>
                                <View style={styles.adTextWrap}>
                                    <Text style={styles.adTitle}>
                                        {watchingAd ? t('tokens.watchAd.loading') : t('tokens.watchAd.title')}
                                    </Text>
                                    <Text style={styles.adSub}>{t('tokens.watchAd.subtitle')}</Text>
                                </View>
                            </View>
                            <View style={styles.adRewardBadge}>
                                <Text style={styles.adRewardText}>{t('tokens.watchAd.reward')}</Text>
                            </View>
                        </TouchableOpacity>
                    </View>
                )}

                {/* Buy Tokens */}
                <View style={styles.sectionBlock}>
                    <View style={styles.sectionLabelRow}>
                        <View style={[styles.sectionDot, { backgroundColor: '#F59E0B' }]} />
                        <Text style={styles.sectionLabel}>{t('tokens.sections.buyTokens')}</Text>
                    </View>

                    {(() => {
                        // Statik fallback paketler — fiyat gelince gerçekle değişir
                        const STATIC_PACKS = [
                            { id: 'decispin_tokens_10', tokens: 10, price: '$0.99', popular: false },
                            { id: 'decispin_tokens_30', tokens: 30, price: '$1.99', popular: true },
                            { id: 'decispin_tokens_100', tokens: 100, price: '$4.99', popular: false },
                        ];

                        return (
                            <View style={styles.packsGrid}>
                                {STATIC_PACKS.map((staticPack) => {
                                    const livePkg = sortedTokenPackages.find(
                                        (p) => p.product.identifier === staticPack.id
                                    );
                                    const price = livePkg?.product.priceString ?? staticPack.price;
                                    return (
                                        <TouchableOpacity
                                            key={staticPack.id}
                                            activeOpacity={0.85}
                                            style={[styles.packCard, staticPack.popular && styles.packCardPopular]}
                                            onPress={() => livePkg && onPurchase(livePkg)}
                                            disabled={isPurchasing || !livePkg}
                                        >
                                            {staticPack.popular && (
                                                <View style={styles.popularBadge}>
                                                    <Text style={styles.popularBadgeText}>{t('tokens.buy.popularBadge')}</Text>
                                                </View>
                                            )}
                                            {isPurchasing
                                                ? <ActivityIndicator color={theme.colors.text} />
                                                : <>
                                                    <Text style={styles.packTokens}>{staticPack.tokens}</Text>
                                                    <Text style={styles.packTokensLabel}>{t('tokens.buy.tokensLabel')}</Text>
                                                    <Text style={[styles.packPrice, !livePkg && styles.packPriceMuted]}>{price}</Text>
                                                </>
                                            }
                                        </TouchableOpacity>
                                    );
                                })}
                            </View>
                        );
                    })()}
                </View>

                {/* Restore */}
                <TouchableOpacity onPress={restorePurchases} style={styles.restoreBtn}>
                    <Text style={styles.restoreText}>{t('tokens.restore')}</Text>
                </TouchableOpacity>

                {/* Info */}
                <View style={styles.infoCard}>
                    <Ionicons name="information-circle-outline" size={16} color={theme.colors.textMuted} />
                    <Text style={styles.infoText}>
                        {t('tokens.info')}
                    </Text>
                </View>
            </ScrollView>
        </AppScreen>
    );
}

const styles = StyleSheet.create({
    content: {
        paddingTop: theme.spacing.md,
        paddingHorizontal: theme.spacing.lg,
        paddingBottom: theme.spacing.xl * 2,
    },
    backRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: theme.spacing.lg,
    },
    backText: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
        fontWeight: '600',
    },
    emptyBanner: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        backgroundColor: 'rgba(239,68,68,0.10)',
        borderWidth: 1,
        borderColor: 'rgba(239,68,68,0.28)',
        borderRadius: theme.radius.xl,
        padding: theme.spacing.md,
        marginBottom: theme.spacing.md,
    },
    emptyBannerText: {
        flex: 1,
        color: '#EF4444',
        fontSize: theme.typography.caption,
        lineHeight: 18,
        fontWeight: '600',
    },
    heroCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xl,
        borderWidth: 1,
        borderColor: theme.colors.border,
        padding: theme.spacing.xl,
        alignItems: 'center',
        marginBottom: theme.spacing.xl,
        overflow: 'hidden',
        ...theme.shadow.card,
    },
    glowRing: {
        position: 'absolute',
        width: 160,
        height: 160,
        borderRadius: 80,
        backgroundColor: 'rgba(245,158,11,0.08)',
        top: -20,
    },
    coinWrap: {
        width: 64,
        height: 64,
        borderRadius: theme.radius.xl,
        backgroundColor: 'rgba(245,158,11,0.14)',
        borderWidth: 1,
        borderColor: 'rgba(245,158,11,0.28)',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: theme.spacing.md,
    },
    coinEmoji: { fontSize: 34 },
    heroLabel: {
        color: theme.colors.textMuted,
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 1.6,
        marginBottom: theme.spacing.sm,
    },
    tokenCount: {
        color: theme.colors.text,
        fontSize: 64,
        fontWeight: '900',
        lineHeight: 72,
        letterSpacing: -2,
        marginBottom: theme.spacing.sm,
    },
    heroSub: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
        fontWeight: '600',
        marginBottom: theme.spacing.lg,
        textAlign: 'center',
    },
    heroSubDanger: { color: '#EF4444', fontWeight: '700' },
    progressTrack: {
        width: '100%',
        height: 6,
        borderRadius: 3,
        backgroundColor: theme.colors.border,
        overflow: 'hidden',
        marginBottom: 6,
    },
    progressFill: {
        height: '100%',
        borderRadius: 3,
        backgroundColor: '#F59E0B',
    },
    progressHint: {
        color: theme.colors.textMuted,
        fontSize: 11,
        fontWeight: '600',
    },
    sectionBlock: { marginBottom: theme.spacing.xl },
    sectionLabelRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: theme.spacing.md,
    },
    sectionDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: '#22C55E',
    },
    sectionLabel: {
        color: theme.colors.textMuted,
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 1.4,
        flex: 1,
    },
    removeAdsCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xl,
        borderWidth: 1.5,
        borderColor: 'rgba(139,92,246,0.3)',
        padding: theme.spacing.md,
        flexDirection: 'column',
        ...theme.shadow.card,
    },
    adsRemovedBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        backgroundColor: 'rgba(139,92,246,0.10)',
        borderWidth: 1,
        borderColor: 'rgba(139,92,246,0.28)',
        borderRadius: theme.radius.xl,
        padding: theme.spacing.md,
        marginBottom: theme.spacing.xl,
    },
    adsRemovedText: {
        color: '#8B5CF6',
        fontSize: theme.typography.caption,
        fontWeight: '600',
    },
    adCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xl,
        borderWidth: 1.5,
        borderColor: 'rgba(34,197,94,0.3)',
        padding: theme.spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        ...theme.shadow.card,
    },
    adCardLoading: { opacity: 0.6 },
    adLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        gap: theme.spacing.md,
    },
    adIconWrap: {
        width: 50,
        height: 50,
        borderRadius: theme.radius.xl,
        backgroundColor: 'rgba(34,197,94,0.12)',
        borderWidth: 1,
        borderColor: 'rgba(34,197,94,0.22)',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
    },
    adTextWrap: { flex: 1 },
    adTitle: {
        color: theme.colors.text,
        fontSize: theme.typography.body,
        fontWeight: '800',
        marginBottom: 3,
    },
    adSub: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
        lineHeight: 18,
    },
    adRewardBadge: {
        backgroundColor: 'rgba(34,197,94,0.14)',
        borderRadius: theme.radius.pill,
        borderWidth: 1,
        borderColor: 'rgba(34,197,94,0.3)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        marginLeft: theme.spacing.sm,
        flexShrink: 0,
    },
    adRewardText: {
        color: '#22C55E',
        fontSize: theme.typography.body,
        fontWeight: '900',
    },
    packsGrid: {
        flexDirection: 'row',
        gap: theme.spacing.md,
    },
    packCard: {
        flex: 1,
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xl,
        borderWidth: 1,
        borderColor: theme.colors.border,
        padding: theme.spacing.md,
        alignItems: 'center',
        ...theme.shadow.card,
    },
    packCardPopular: {
        borderColor: '#F59E0B55',
        backgroundColor: 'rgba(245,158,11,0.06)',
    },
    popularBadge: {
        backgroundColor: '#F59E0B',
        borderRadius: theme.radius.pill,
        paddingHorizontal: 7,
        paddingVertical: 3,
        marginBottom: theme.spacing.sm,
    },
    popularBadgeText: {
        color: '#000',
        fontSize: 9,
        fontWeight: '900',
        letterSpacing: 0.5,
    },
    packTokens: {
        color: theme.colors.text,
        fontSize: 28,
        fontWeight: '900',
        letterSpacing: -1,
    },
    packTokensLabel: {
        color: theme.colors.textMuted,
        fontSize: 11,
        fontWeight: '700',
        marginBottom: theme.spacing.sm,
    },
    packPriceMuted: {
        opacity: 0.45,
    },
    packPrice: {
        color: theme.colors.text,
        fontSize: theme.typography.body,
        fontWeight: '800',
    },
    removeAdsHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: theme.spacing.md,
    },
    removeAdsFeatures: {
        gap: 8,
        paddingTop: theme.spacing.sm,
        borderTopWidth: 1,
        borderTopColor: 'rgba(139,92,246,0.15)',
    },
    removeAdsFeatureRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    removeAdsFeatureText: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
        fontWeight: '600',
    },
    restoreBtn: {
        alignItems: 'center',
        paddingVertical: theme.spacing.md,
        marginBottom: theme.spacing.md,
    },
    restoreText: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
        fontWeight: '600',
        textDecorationLine: 'underline',
    },
    infoCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xl,
        borderWidth: 1,
        borderColor: theme.colors.border,
        padding: theme.spacing.md,
    },
    infoText: {
        flex: 1,
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
        lineHeight: 18,
    },
});