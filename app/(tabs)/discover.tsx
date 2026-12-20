import React, { useRef } from 'react';
import {
    Animated,
    Dimensions,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Trans, useTranslation } from 'react-i18next';
import AppScreen from '@/components/layout/AppScreen';
import { theme } from '@/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type DiscoverCategory = {
    id: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
    accentColor: string;
};

// Display text (title/subtitle/description/count/tags) now comes from i18n via category.id
const CATEGORIES: DiscoverCategory[] = [
    { id: 'shows', icon: 'tv-outline', color: '#5B7CFF', accentColor: '#7C9BFF' },
    { id: 'music', icon: 'musical-notes-outline', color: '#EC4899', accentColor: '#F472B6' },
    { id: 'games', icon: 'game-controller-outline', color: '#A855F7', accentColor: '#C084FC' },
    { id: 'books', icon: 'book-outline', color: '#10B981', accentColor: '#34D399' },
    { id: 'food', icon: 'restaurant-outline', color: '#F59E0B', accentColor: '#FBB740' },
    { id: 'activities', icon: 'walk-outline', color: '#22C55E', accentColor: '#4ADE80' },
];

const QUICK_SPINS = [
    { type: 'shows', icon: 'film-outline' as const },
    { type: 'music', icon: 'musical-notes-outline' as const },
    { type: 'games', icon: 'game-controller-outline' as const },
    { type: 'books', icon: 'book-outline' as const },
    { type: 'food', icon: 'fast-food-outline' as const },
    { type: 'activities', icon: 'bicycle-outline' as const },
];

function CategoryCard({ cat, index }: { cat: DiscoverCategory; index: number }) {
    const { t } = useTranslation();
    const scale = useRef(new Animated.Value(1)).current;

    const tags = t(`discover.categories.${cat.id}.tags`, { returnObjects: true }) as string[];

    const onPressIn = () => {
        Animated.spring(scale, {
            toValue: 0.97,
            useNativeDriver: true,
            speed: 50,
            bounciness: 4,
        }).start();
    };

    const onPressOut = () => {
        Animated.spring(scale, {
            toValue: 1,
            useNativeDriver: true,
            speed: 50,
            bounciness: 4,
        }).start();
    };

    return (
        <Animated.View style={{ transform: [{ scale }] }}>
            <TouchableOpacity
                activeOpacity={1}
                onPressIn={onPressIn}
                onPressOut={onPressOut}
                onPress={() =>
                    router.push({
                        pathname: '/discover/category',
                        params: { type: cat.id },
                    })
                }
            >
                <View style={[styles.categoryCard, { borderColor: cat.color + '33' }]}>
                    <View style={[styles.cardGlow, { backgroundColor: cat.color + '18' }]} />

                    <View style={styles.cardHeader}>
                        <View
                            style={[
                                styles.iconContainer,
                                { backgroundColor: cat.color + '20', borderColor: cat.color + '40' },
                            ]}
                        >
                            <Ionicons name={cat.icon} size={24} color={cat.color} />
                        </View>
                        <View
                            style={[
                                styles.countBadge,
                                { backgroundColor: cat.color + '18', borderColor: cat.color + '33' },
                            ]}
                        >
                            <Text style={[styles.countText, { color: cat.color }]}>
                                {t(`discover.categories.${cat.id}.count`)}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.titleBlock}>
                        <Text style={styles.cardTitle}>{t(`discover.categories.${cat.id}.title`)}</Text>
                        <Text style={[styles.cardTitleAccent, { color: cat.color }]}>
                            {t(`discover.categories.${cat.id}.subtitle`)}
                        </Text>
                    </View>

                    <Text style={styles.cardDescription}>
                        {t(`discover.categories.${cat.id}.description`)}
                    </Text>

                    <View style={styles.tagRow}>
                        {tags.slice(0, 4).map((tag) => (
                            <View key={tag} style={[styles.tag, { backgroundColor: cat.color + '12' }]}>
                                <Text style={[styles.tagText, { color: cat.accentColor }]}>{tag}</Text>
                            </View>
                        ))}
                        <View style={[styles.tag, { backgroundColor: cat.color + '12' }]}>
                            <Text style={[styles.tagText, { color: cat.accentColor }]}>{t('discover.tagMore')}</Text>
                        </View>
                    </View>

                    <View style={[styles.cardFooter, { borderTopColor: cat.color + '22' }]}>
                        <Text style={[styles.browseText, { color: cat.color }]}>{t('discover.browseAndSpin')}</Text>
                        <View style={[styles.arrowWrap, { backgroundColor: cat.color + '20' }]}>
                            <Ionicons name="arrow-forward" size={16} color={cat.color} />
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        </Animated.View>
    );
}

export default function DiscoverScreen() {
    const { t } = useTranslation();

    return (
        <AppScreen>
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <View style={styles.header}>
                    <View style={styles.eyebrowRow}>
                        <View style={styles.eyebrowDot} />
                        <Text style={styles.eyebrow}>{t('discover.eyebrow')}</Text>
                    </View>
                    <Text style={styles.title}>{t('discover.title')}</Text>
                    <Text style={styles.subtitle}>{t('discover.subtitle')}</Text>
                </View>

                <View style={styles.quickSection}>
                    <Text style={styles.quickLabel}>{t('discover.quickLabel')}</Text>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.quickScroll}
                    >
                        {QUICK_SPINS.map((item) => (
                            <TouchableOpacity
                                key={item.type}
                                activeOpacity={0.85}
                                style={styles.quickChip}
                                onPress={() =>
                                    router.push({
                                        pathname: '/discover/category',
                                        params: { type: item.type },
                                    })
                                }
                            >
                                <Ionicons name={item.icon} size={14} color={theme.colors.primary} />
                                <Text style={styles.quickChipText}>{t(`discover.quickSpins.${item.type}`)}</Text>
                            </TouchableOpacity>
                        ))}
                    </ScrollView>
                </View>

                <View style={styles.dividerRow}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>{t('discover.categoriesDivider')}</Text>
                    <View style={styles.dividerLine} />
                </View>

                <View style={styles.cardList}>
                    {CATEGORIES.map((cat, index) => (
                        <CategoryCard key={cat.id} cat={cat} index={index} />
                    ))}
                </View>

                <TouchableOpacity
                    activeOpacity={0.85}
                    style={styles.hintCard}
                    onPress={() => router.push('/ai')}
                >
                    <Ionicons name="sparkles-outline" size={16} color={theme.colors.primary} />
                    <Text style={styles.hintText}>
                        <Trans
                            i18nKey="discover.hint"
                            components={{ bold: <Text style={{ color: theme.colors.primary, fontWeight: '800' }} /> }}
                        />
                    </Text>
                </TouchableOpacity>
            </ScrollView>
        </AppScreen>
    );
}

const styles = StyleSheet.create({
    content: {
        paddingTop: theme.spacing.xl,
        paddingBottom: theme.spacing.xxl,
    },

    header: {
        marginBottom: theme.spacing.xl,
    },
    eyebrowRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: theme.spacing.sm,
    },
    eyebrowDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: theme.colors.primary,
    },
    eyebrow: {
        color: theme.colors.primary,
        fontSize: theme.typography.caption,
        fontWeight: '800',
        letterSpacing: 1.6,
    },
    title: {
        color: theme.colors.text,
        fontSize: 36,
        fontWeight: '900',
        lineHeight: 42,
        marginBottom: theme.spacing.sm,
        letterSpacing: -0.5,
    },
    subtitle: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        lineHeight: 24,
    },

    quickSection: {
        marginBottom: theme.spacing.xl,
    },
    quickLabel: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
        fontWeight: '700',
        letterSpacing: 0.8,
        marginBottom: theme.spacing.sm,
    },
    quickScroll: {
        gap: theme.spacing.sm,
        paddingRight: theme.spacing.md,
    },
    quickChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        paddingHorizontal: 14,
        paddingVertical: 9,
    },
    quickChipText: {
        color: theme.colors.text,
        fontSize: theme.typography.caption,
        fontWeight: '700',
    },

    dividerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.sm,
        marginBottom: theme.spacing.lg,
    },
    dividerLine: {
        flex: 1,
        height: 1,
        backgroundColor: theme.colors.border,
    },
    dividerText: {
        color: theme.colors.textMuted,
        fontSize: 10,
        fontWeight: '800',
        letterSpacing: 1.2,
    },

    cardList: {
        gap: theme.spacing.md,
        marginBottom: theme.spacing.lg,
    },
    categoryCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xxl,
        borderWidth: 1,
        padding: theme.spacing.lg,
        overflow: 'hidden',
        ...theme.shadow.card,
    },
    cardGlow: {
        position: 'absolute',
        top: 0,
        right: 0,
        width: 160,
        height: 160,
        borderRadius: 80,
        transform: [{ translateX: 40 }, { translateY: -40 }],
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: theme.spacing.md,
    },
    iconContainer: {
        width: 50,
        height: 50,
        borderRadius: theme.radius.xl,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    countBadge: {
        borderWidth: 1,
        borderRadius: theme.radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 5,
    },
    countText: {
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 0.4,
    },
    titleBlock: {
        marginBottom: theme.spacing.sm,
    },
    cardTitle: {
        color: theme.colors.text,
        fontSize: 26,
        fontWeight: '900',
        lineHeight: 30,
        letterSpacing: -0.3,
    },
    cardTitleAccent: {
        fontSize: 26,
        fontWeight: '900',
        lineHeight: 30,
        letterSpacing: -0.3,
    },
    cardDescription: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        lineHeight: 22,
        marginBottom: theme.spacing.md,
    },
    tagRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        marginBottom: theme.spacing.md,
    },
    tag: {
        borderRadius: theme.radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 4,
    },
    tagText: {
        fontSize: 11,
        fontWeight: '700',
    },
    cardFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderTopWidth: 1,
        paddingTop: theme.spacing.md,
    },
    browseText: {
        fontSize: theme.typography.body,
        fontWeight: '800',
    },
    arrowWrap: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },

    hintCard: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        backgroundColor: 'rgba(91,124,255,0.08)',
        borderWidth: 1,
        borderColor: 'rgba(91,124,255,0.20)',
        borderRadius: theme.radius.xl,
        padding: theme.spacing.md,
    },
    hintText: {
        flex: 1,
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
        lineHeight: 20,
    },
});