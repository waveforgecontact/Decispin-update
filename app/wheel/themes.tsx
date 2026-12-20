import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/layout/AppScreen';
import { theme } from '@/theme';
import { useAdStore } from '@/modules/ad/store/adStore';
import WheelCanvas from '@/modules/wheel/components/WheelCanvas';
import { useWheelThemeStore } from '@/modules/wheel/store/wheelThemeStore';
import { WHEEL_THEMES, type WheelTheme } from '@/modules/wheel/themes/wheelThemes';

// Önizleme çarkı için sahte seçenekler (yazılar gizli, sadece renkler görünür).
const PREVIEW_OPTIONS = Array.from({ length: 8 }, (_, i) => ({ id: `p${i}`, label: 'x' })) as any[];

export default function WheelThemesScreen() {
    const { t } = useTranslation();
    const tokens = useAdStore((s) => s.tokens);
    const selectedId = useWheelThemeStore((s) => s.selectedThemeId);
    const unlockedIds = useWheelThemeStore((s) => s.unlockedThemeIds);
    const selectTheme = useWheelThemeStore((s) => s.selectTheme);
    const unlockTheme = useWheelThemeStore((s) => s.unlockTheme);

    const themeName = (item: WheelTheme) =>
        t(`wheelThemes.names.${item.id}`);

    const onPressTheme = (item: WheelTheme) => {
        if (unlockedIds.includes(item.id)) {
            selectTheme(item.id);
            return;
        }

        const name = themeName(item);

        if (tokens < item.price) {
            Alert.alert(
                t('wheelThemes.notEnough.title'),
                t('wheelThemes.notEnough.message', {
                    name,
                    price: item.price,
                    tokens,
                }),
                [
                    { text: t('wheelThemes.cancel'), style: 'cancel' },
                    {
                        text: t('wheelThemes.getTokens'),
                        onPress: () => router.push('/ai/tokens'),
                    },
                ]
            );
            return;
        }

        Alert.alert(
            name,
            t('wheelThemes.confirm.message', {
                price: item.price,
            }),
            [
                { text: t('wheelThemes.cancel'), style: 'cancel' },
                {
                    text: t('wheelThemes.confirm.action', {
                        price: item.price,
                    }),
                    onPress: () => {
                        const result = unlockTheme(item.id);
                        if (result === 'insufficient') {
                            Alert.alert(
                                t('wheelThemes.notEnough.title')
                            );
                        }
                    },
                },
            ]
        );
    };

    return (
        <AppScreen>
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <TouchableOpacity activeOpacity={0.8} onPress={() => router.back()} style={styles.backRow}>
                    <Ionicons name="chevron-back" size={18} color={theme.colors.textMuted} />
                    <Text style={styles.backText}>{t('wheelThemes.back')}</Text>
                </TouchableOpacity>

                <View style={styles.headerRow}>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.title}>{t('wheelThemes.title')}</Text>
                        <Text style={styles.subtitle}>
                            {t('wheelThemes.subtitle')}
                        </Text>
                    </View>
                    <TouchableOpacity
                        activeOpacity={0.85}
                        style={styles.balanceChip}
                        onPress={() => router.push('/ai/tokens')}
                    >
                        <Ionicons name="diamond" size={15} color="#F59E0B" />
                        <Text style={styles.balanceText}>{tokens}</Text>
                    </TouchableOpacity>
                </View>

                {WHEEL_THEMES.map((item) => {
                    const unlocked = unlockedIds.includes(item.id);
                    const selected = selectedId === item.id;
                    const affordable = tokens >= item.price;

                    return (
                        <TouchableOpacity
                            key={item.id}
                            activeOpacity={0.9}
                            onPress={() => onPressTheme(item)}
                            style={[styles.card, selected && styles.cardSelected]}
                        >
                            <View style={[styles.preview, !unlocked && styles.previewLocked]}>
                                <WheelCanvas
                                    options={PREVIEW_OPTIONS}
                                    size={92}
                                    wheelTheme={item}
                                    showLabels={false}
                                />
                                {!unlocked && (
                                    <View style={styles.lockBadge}>
                                        <Ionicons name="lock-closed" size={14} color="#FFFFFF" />
                                    </View>
                                )}
                            </View>

                            <View style={styles.cardBody}>
                                <Text style={styles.cardTitle}>{themeName(item)}</Text>
                                <Text style={styles.cardSub}>
                                    {unlocked
                                        ? t('wheelThemes.owned')
                                        : t('wheelThemes.locked')}
                                </Text>
                            </View>

                            {selected ? (
                                <View style={[styles.statusPill, styles.statusSelected]}>
                                    <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                                    <Text style={styles.statusSelectedText}>
                                        {t('wheelThemes.selected')}
                                    </Text>
                                </View>
                            ) : unlocked ? (
                                <View style={styles.statusPill}>
                                    <Text style={styles.statusText}>
                                        {t('wheelThemes.use')}
                                    </Text>
                                </View>
                            ) : (
                                <View style={[styles.statusPill, affordable ? styles.statusBuy : styles.statusNeedMore]}>
                                    <Ionicons name="diamond" size={13} color="#F59E0B" />
                                    <Text style={styles.statusText}>{item.price}</Text>
                                </View>
                            )}
                        </TouchableOpacity>
                    );
                })}
            </ScrollView>
        </AppScreen>
    );
}

const styles = StyleSheet.create({
    content: {
        paddingTop: theme.spacing.xl,
        paddingBottom: theme.spacing.xxl,
    },
    backRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: theme.spacing.lg,
    },
    backText: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        fontWeight: '600',
    },
    headerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.md,
        marginBottom: theme.spacing.xl,
    },
    title: {
        color: theme.colors.text,
        fontSize: 26,
        fontWeight: '900',
        letterSpacing: -0.4,
    },
    subtitle: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
        marginTop: 4,
    },
    balanceChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        paddingHorizontal: 14,
        paddingVertical: 8,
    },
    balanceText: {
        color: theme.colors.text,
        fontSize: theme.typography.body,
        fontWeight: '900',
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.md,
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.xl,
        padding: theme.spacing.md,
        marginBottom: theme.spacing.md,
    },
    cardSelected: {
        borderColor: theme.colors.primary,
        borderWidth: 2,
    },
    preview: {
        width: 92,
        height: 92,
    },
    previewLocked: {
        opacity: 0.75,
    },
    lockBadge: {
        position: 'absolute',
        right: -2,
        bottom: -2,
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: 'rgba(0,0,0,0.7)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardBody: {
        flex: 1,
    },
    cardTitle: {
        color: theme.colors.text,
        fontSize: theme.typography.body,
        fontWeight: '800',
    },
    cardSub: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
        marginTop: 2,
    },
    statusPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.radius.pill,
        paddingHorizontal: 12,
        paddingVertical: 8,
    },
    statusSelected: {
        backgroundColor: theme.colors.primary,
    },
    statusSelectedText: {
        color: '#FFFFFF',
        fontSize: theme.typography.caption,
        fontWeight: '800',
    },
    statusBuy: {
        borderWidth: 1,
        borderColor: '#F59E0B',
    },
    statusNeedMore: {
        opacity: 0.7,
    },
    statusText: {
        color: theme.colors.text,
        fontSize: theme.typography.caption,
        fontWeight: '800',
    },
});