import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/layout/AppScreen';
import { theme } from '@/theme';
import { getSavedWheels } from '@/services/storage/savedWheelsStorage';
import { useWheelDraftStore } from '@/modules/wheel/store/wheelDraftStore';
import type { SavedWheel } from '@/modules/saved-wheels/types';
import { promptNotificationsIfNeeded } from '@/services/notifications/notifications';
import { Analytics } from '@/services/analytics/analytics';
import { useAdStore } from '@/modules/ad/store/adStore';
import { useRevenueCat } from '@/modules/ad/hooks/useRevenueCat';
import RewardedTokenButton from '@/modules/ad/components/RewardedTokenButton';

type QuickWheelDef = {
  id: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  accent: string;
  bg: string;
  border: string;
  staticOptions?: string[];
};

type QuickWheel = QuickWheelDef & {
  title: string;
  subtitle: string;
  options: string[];
};

// 12 slices = the app's max. Two-way wheels use 6 + 6 mixed slices so the outcome stays 50/50.
// Titles, subtitles and options come from i18n (see the `quickWheels` key in the locale files).
// Wheels with `staticOptions` (e.g. dice) don't need translated options, only title + subtitle.
const quickWheelDefs: QuickWheelDef[] = [
  {
    id: 'halloween',
    icon: 'skull-outline',
    accent: '#FB923C',
    bg: 'rgba(124,58,237,0.24)',
    border: 'rgba(251,146,60,0.75)',
    staticOptions: [
      'Hocus Pocus',
      'Halloween',
      'The Nightmare Before Christmas',
      'Beetlejuice',
      'Scream',
      'The Conjuring',
      'Coraline',
      'Practical Magic',
      'Sleepy Hollow',
      'Ghostbusters',
    ],
  },
  { id: 'yesNo', icon: 'help-circle-outline', accent: '#22C55E', bg: 'rgba(34,197,94,0.16)', border: 'rgba(34,197,94,0.45)' },
  { id: 'whatToEat', icon: 'restaurant-outline', accent: '#F97316', bg: 'rgba(249,115,22,0.16)', border: 'rgba(249,115,22,0.45)' },
  { id: 'truthOrDare', icon: 'chatbubbles-outline', accent: '#EC4899', bg: 'rgba(236,72,153,0.16)', border: 'rgba(236,72,153,0.45)' },
  {
    id: 'rockPaperScissors',
    icon: 'hand-left-outline',
    accent: '#EAB308',
    bg: 'rgba(234,179,8,0.16)',
    border: 'rgba(234,179,8,0.45)',
    // 4 + 4 + 4 mixed slices keep the outcome evenly split. Emoji only, so no translation is needed.
    staticOptions: ['✊', '✋', '✌️', '✋', '✌️', '✊', '✌️', '✊', '✋', '✌️', '✊', '✋'],
  },
  {
    id: 'dice',
    icon: 'dice-outline',
    accent: '#06B6D4',
    bg: 'rgba(6,182,212,0.16)',
    border: 'rgba(6,182,212,0.45)',
    staticOptions: Array.from({ length: 12 }, (_, i) => String(i + 1)),
  },
];

function getGreetingKey(): 'morning' | 'afternoon' | 'evening' | 'night' {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 18) return 'afternoon';
  if (h >= 18 && h < 22) return 'evening';
  return 'night';
}

export default function HomeScreen() {
  const { t } = useTranslation();
  const resetDraft = useWheelDraftStore((state) => state.resetDraft);
  const [savedWheels, setSavedWheels] = useState<SavedWheel[]>([]);
  const [greetingKey, setGreetingKey] = useState(getGreetingKey());
  const loadSavedWheel = useWheelDraftStore((state) => state.loadSavedWheel);

  const quickWheels: QuickWheel[] = quickWheelDefs.map((def) => ({
    ...def,
    title: t(`quickWheels.${def.id}.title`),
    subtitle: t(`quickWheels.${def.id}.subtitle`),
    options: def.staticOptions ?? (t(`quickWheels.${def.id}.options`, { returnObjects: true }) as string[]),
  }));

  const [showAllQuick, setShowAllQuick] = useState(false);

  // Reklam kaldırma satırı (tokens ekranındaki paketin kompakt hali)
  const adsRemovedStore = useAdStore((state) => state.adsRemoved);
  const { removeAdsPackage, adsRemoved, isPurchasing, purchasePackage } = useRevenueCat();
  const hideRemoveAds = adsRemoved || adsRemovedStore;
  const tokens = useAdStore((state) => state.tokens);

  const onRemoveAdsPress = async () => {
    if (isPurchasing) return;
    // Paket bilgisi henüz yüklenmediyse satın alma ekranına yönlendir
    if (!removeAdsPackage) {
      router.push('/ai/tokens');
      return;
    }
    await purchasePackage(removeAdsPackage);
  };

  const renderQuickCard = (item: QuickWheel, grid: boolean) => (
    <TouchableOpacity
      key={item.id}
      activeOpacity={0.9}
      style={[styles.quickCard, { backgroundColor: item.bg, borderColor: item.border }, grid && styles.quickCardGrid]}
      onPress={() => {
        Analytics.quickWheelSelected(item.id);
        loadSavedWheel(item.title, item.options);
        router.push('/wheel/spin');
      }}
    >
      <View style={[styles.quickIconWrap, { backgroundColor: item.accent + '33' }]}>
        <Ionicons name={item.icon} size={20} color={item.accent} />
      </View>

      <Text style={styles.quickTitle} numberOfLines={1}>{item.title}</Text>
      <Text style={styles.quickSubtitle} numberOfLines={1}>{item.subtitle}</Text>
    </TouchableOpacity>
  );


  useEffect(() => {
    promptNotificationsIfNeeded();
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;

      setGreetingKey(getGreetingKey());

      const run = async () => {
        const data = await getSavedWheels();
        if (active) {
          setSavedWheels(data.slice(0, 3));
        }
      };

      run();

      return () => {
        active = false;
      };
    }, [])
  );

  return (
    <AppScreen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerBlock}>
          <View style={styles.headerTopRow}>
            <View>
              <Text style={styles.greetingLabel}>{t(`greeting.${greetingKey}`)}</Text>
              <Text style={styles.pageTitle}>{t('home.title')}</Text>
            </View>
            <View style={styles.headerBadge}>
              <Ionicons name="flash" size={16} color={theme.colors.primary} />
            </View>
          </View>

          <View style={styles.statRow}>
            <View style={styles.statChip}>
              <Ionicons name="radio-button-on-outline" size={13} color={theme.colors.primary} />
              <Text style={styles.statChipText}>{t('home.chip.spin')}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statChip}>
              <Ionicons name="sparkles-outline" size={13} color="#F59E0B" />
              <Text style={styles.statChipText}>{t('home.chip.ai')}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statChip}>
              <Ionicons name="bookmark-outline" size={13} color="#22C55E" />
              <Text style={styles.statChipText}>{t('home.chip.save')}</Text>
            </View>
          </View>

          <View style={styles.tokenRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              style={styles.tokenChip}
              onPress={() => router.push('/ai/tokens')}
            >
              <Ionicons name="diamond" size={15} color="#F59E0B" />
              <Text style={styles.tokenChipCount}>{tokens}</Text>
              <Text style={styles.tokenChipLabel}>{t('home.tokenChipLabel')}</Text>
            </TouchableOpacity>

            <RewardedTokenButton />
          </View>
        </View>

        <View style={styles.heroGrid}>
          <TouchableOpacity
            activeOpacity={0.9}
            style={[styles.heroCard, styles.heroCardPrimary, styles.heroCardLeft]}
            onPress={() => { resetDraft(); router.push('/wheel/create'); }}
          >
            <View style={styles.heroIconWrap}>
              <Ionicons name="radio-button-on-outline" size={22} color="#fff" />
            </View>

            <Text style={styles.heroCardTitle}>{t('home.hero.wheelTitle')}</Text>
            <Text style={styles.heroCardText}>{t('home.hero.wheelText')}</Text>

            <View style={styles.heroActionRow}>
              <Text style={styles.heroActionText}>{t('home.hero.wheelAction')}</Text>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.9}
            style={[styles.heroCard, styles.heroCardSecondary]}
            onPress={() => router.push('/ai')}
          >
            <View style={[styles.heroIconWrap, styles.heroIconWrapSecondary]}>
              <Ionicons name="sparkles-outline" size={22} color="#fff" />
            </View>

            <Text style={styles.heroCardTitle}>{t('home.hero.aiTitle')}</Text>
            <Text style={styles.heroCardText}>{t('home.hero.aiText')}</Text>

            <View style={styles.heroActionRow}>
              <Text style={styles.heroActionText}>{t('home.hero.aiAction')}</Text>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </View>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          activeOpacity={0.9}
          style={styles.tournamentCard}
          onPress={() => router.push('/tournament')}
        >
          <View style={styles.tournamentIconWrap}>
            <Ionicons name="trophy-outline" size={24} color="#fff" />
          </View>

          <View style={styles.tournamentTextWrap}>
            <Text style={styles.tournamentTitle}>{t('home.tournament.title')}</Text>
            <Text style={styles.tournamentText}>{t('home.tournament.text')}</Text>
          </View>

          <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.85)" />
        </TouchableOpacity>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>{t('home.presetSection.title')}</Text>
              <Text style={styles.sectionSubtitle}>{t('quickWheels.subtitle')}</Text>
            </View>

            <TouchableOpacity activeOpacity={0.8} onPress={() => setShowAllQuick((v) => !v)}>
              <Text style={styles.sectionLink}>
                {showAllQuick ? t('wheelSpin.showLess') : t('common.seeAll')}
              </Text>
            </TouchableOpacity>
          </View>

          {showAllQuick ? (
            <View style={styles.quickGrid}>
              {quickWheels.map((item) => renderQuickCard(item, true))}
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
              {quickWheels.map((item) => renderQuickCard(item, false))}
            </ScrollView>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>{t('home.savedSection.title')}</Text>
              <Text style={styles.sectionSubtitle}>{t('home.savedSection.subtitle')}</Text>
            </View>

            <TouchableOpacity activeOpacity={0.8} onPress={() => router.push('/saved-wheels')}>
              <Text style={styles.sectionLink}>{t('common.manage')}</Text>
            </TouchableOpacity>
          </View>

          {savedWheels.length > 0 ? (
            savedWheels.map((item, index) => (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.9}
                style={[styles.savedCard, index !== savedWheels.length - 1 && styles.savedCardSpacing]}
                onPress={() => {
                  loadSavedWheel(item.title, item.options);
                  router.push('/wheel/spin');
                }}
              >
                <View style={styles.savedLeft}>
                  <View style={styles.savedBadge}>
                    <Ionicons name="bookmark-outline" size={18} color={theme.colors.primary} />
                  </View>

                  <View style={styles.savedTextWrap}>
                    <Text style={styles.savedTitle}>{item.title}</Text>
                    <Text style={styles.savedMeta}>
                      {t('common.options', { count: item.options.length })}
                    </Text>
                  </View>
                </View>

                <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            ))
          ) : (
            <TouchableOpacity activeOpacity={0.9} style={styles.emptyCard} onPress={() => { resetDraft(); router.push('/wheel/create'); }}>
              <View style={styles.savedLeft}>
                <View style={styles.savedBadge}>
                  <Ionicons name="add-outline" size={18} color={theme.colors.primary} />
                </View>
                <View style={styles.savedTextWrap}>
                  <Text style={styles.savedTitle}>{t('home.savedSection.emptyTitle')}</Text>
                  <Text style={styles.savedMeta}>{t('home.savedSection.emptySubtitle')}</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.section}>
          <View style={styles.recentCard}>
            <Text style={styles.recentTitle}>{t('home.recent.title')}</Text>
            <Text style={styles.recentText}>{t('home.recent.text')}</Text>

            <TouchableOpacity activeOpacity={0.85} style={styles.recentButton} onPress={() => router.push('/history')}>
              <Text style={styles.recentButtonText}>{t('home.recent.button')}</Text>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        {!hideRemoveAds ? (
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.removeAdsRow}
            onPress={onRemoveAdsPress}
            disabled={isPurchasing}
          >
            <View style={styles.removeAdsIconWrap}>
              <Ionicons name="shield-checkmark-outline" size={20} color="#8B5CF6" />
            </View>

            <View style={styles.removeAdsTextWrap}>
              <Text style={styles.removeAdsTitle} numberOfLines={1}>{t('tokens.removeAds.title')}</Text>
              <Text style={styles.removeAdsSub} numberOfLines={1}>{t('tokens.removeAds.features.bonus')}</Text>
            </View>

            <View style={styles.removeAdsPrice}>
              {isPurchasing ? (
                <ActivityIndicator size="small" color="#8B5CF6" />
              ) : (
                <Text style={styles.removeAdsPriceText}>
                  {removeAdsPackage?.product.priceString ?? t('tokens.removeAds.defaultPrice')}
                </Text>
              )}
            </View>
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: theme.spacing.xl,
    paddingBottom: theme.spacing.xxl,
  },
  headerBlock: {
    marginBottom: theme.spacing.xl,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  greetingLabel: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '600',
    marginBottom: 6,
    letterSpacing: 0.3,
  },
  pageTitle: {
    color: theme.colors.text,
    fontSize: 28,
    fontWeight: '900',
    lineHeight: 34,
    letterSpacing: -0.5,
  },
  headerBadge: {
    width: 42,
    height: 42,
    borderRadius: 999,
    backgroundColor: 'rgba(91,124,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(91,124,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  statRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.xl,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 10,
  },
  statChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  statChipText: {
    color: theme.colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
  },
  tokenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: theme.spacing.md,
  },
  tokenChip: {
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
  tokenChipCount: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '900',
  },
  tokenChipLabel: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '700',
  },
  statDivider: {
    width: 1,
    height: 14,
    backgroundColor: theme.colors.border,
  },
  heroGrid: {
    flexDirection: 'row',
    marginBottom: theme.spacing.lg,
  },
  heroCard: {
    flex: 1,
    borderRadius: theme.radius.xxl,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
    justifyContent: 'space-between',
    ...theme.shadow.card,
  },
  heroCardLeft: {
    marginRight: theme.spacing.md,
  },
  heroCardPrimary: {
    backgroundColor: theme.colors.primary,
  },
  heroCardSecondary: {
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  heroIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroIconWrapSecondary: {
    backgroundColor: 'rgba(91,124,255,0.22)',
  },
  heroCardTitle: {
    color: theme.colors.white,
    fontSize: theme.typography.subheading,
    fontWeight: '800',
    marginTop: theme.spacing.md,
    marginBottom: 4,
  },
  heroCardText: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 14,
    lineHeight: 19,
    flexShrink: 1,
  },
  heroActionRow: {
    marginTop: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroActionText: {
    color: theme.colors.white,
    fontWeight: '800',
    fontSize: theme.typography.body,
  },
  tournamentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#7C3AED',
    borderRadius: theme.radius.xxl,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.xl,
    ...theme.shadow.card,
  },
  tournamentIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  tournamentTextWrap: {
    flex: 1,
  },
  tournamentTitle: {
    color: theme.colors.white,
    fontSize: theme.typography.subheading,
    fontWeight: '800',
    marginBottom: 4,
  },
  tournamentText: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 13,
    lineHeight: 18,
  },
  section: {
    marginBottom: theme.spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subheading,
    fontWeight: '800',
    marginBottom: 4,
  },
  sectionSubtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
  },
  sectionLink: {
    color: theme.colors.primary,
    fontSize: theme.typography.caption,
    fontWeight: '800',
  },
  horizontalList: {
    paddingRight: theme.spacing.sm,
  },
  quickCard: {
    width: 160,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.md,
    marginRight: theme.spacing.md,
  },
  quickCardGrid: {
    width: '48%',
    marginRight: 0,
    marginBottom: theme.spacing.md,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  quickIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 999,
    backgroundColor: 'rgba(91,124,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.sm,
  },
  quickTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '800',
    marginBottom: 2,
  },
  quickSubtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
  },
  savedCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...theme.shadow.card,
  },
  savedCardSpacing: {
    marginBottom: theme.spacing.md,
  },
  savedLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  savedBadge: {
    width: 42,
    height: 42,
    borderRadius: 999,
    backgroundColor: 'rgba(91,124,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  savedTextWrap: {
    flex: 1,
  },
  savedTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '800',
    marginBottom: 4,
  },
  savedMeta: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
  },
  emptyCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...theme.shadow.card,
  },
  recentCard: {
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.xxl,
    padding: theme.spacing.lg,
  },
  recentTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subheading,
    fontWeight: '800',
    marginBottom: theme.spacing.sm,
  },
  recentText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    lineHeight: 22,
    marginBottom: theme.spacing.lg,
  },
  recentButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.lg,
    minHeight: 50,
    paddingHorizontal: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recentButtonText: {
    color: theme.colors.white,
    fontSize: theme.typography.body,
    fontWeight: '800',
  },
  removeAdsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(139,92,246,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(139,92,246,0.22)',
    borderRadius: theme.radius.xl,
    paddingVertical: 12,
    paddingHorizontal: theme.spacing.md,
  },
  removeAdsIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 999,
    backgroundColor: 'rgba(139,92,246,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: theme.spacing.md,
  },
  removeAdsTextWrap: {
    flex: 1,
    marginRight: theme.spacing.sm,
  },
  removeAdsTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.caption,
    fontWeight: '800',
    marginBottom: 2,
  },
  removeAdsSub: {
    color: theme.colors.textMuted,
    fontSize: 11,
  },
  removeAdsPrice: {
    minWidth: 62,
    alignItems: 'center',
    backgroundColor: 'rgba(139,92,246,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(139,92,246,0.30)',
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  removeAdsPriceText: {
    color: '#8B5CF6',
    fontSize: theme.typography.caption,
    fontWeight: '800',
  },
});