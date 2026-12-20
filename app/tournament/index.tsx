import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/layout/AppScreen';
import { theme } from '@/theme';
import { TOURNAMENT_CATEGORIES } from '@/modules/tournament/categories';
import type { TournamentGroup } from '@/modules/tournament/types';
import { fetchTMDBCollectionItems, fetchTMDBItemsByCompany, fetchTMDBItemsByGenre, fetchTMDBTopRatedItems, trimToBracketSize } from '../../src/services/api/tmdbService';
import { fetchRawgGamesByGenre } from '@/services/api/rawgService';
import { useTournamentStore } from '@/modules/tournament/store/tournamentStore';
import { Analytics } from '@/services/analytics/analytics';

const GROUP_FILTER_IDS: (TournamentGroup | 'all')[] = ['all', 'film', 'oyun'];

// Listeyi, 2'nin kuvveti olan en büyük boyuta kırpar (64 → 64, 57 → 32 gibi).
// bracketSize tanımlı özel kategoriler (örn. 64'lük "tüm zamanların en iyisi") için kullanılır;
// tmdbService'teki trimToBracketSize'ın üst limitine takılmamak için ayrı tutuldu.
function trimToPowerOfTwo<T>(items: T[]): T[] {
  if (items.length < 2) return items;
  const size = Math.pow(2, Math.floor(Math.log2(items.length)));
  return items.slice(0, size);
}

// Kategori kaynağına (collection / company / genre / en iyi filmler / oyun) göre doğru veriyi döner.
// Hem kapak görseli çekerken hem de turnuva başlatırken bu tek fonksiyon kullanılır.
async function fetchCategoryItems(category: (typeof TOURNAMENT_CATEGORIES)[number], limit?: number) {
  if (category.source === 'tmdb-collection') {
    return fetchTMDBCollectionItems(category.sourceId!);
  }
  if (category.source === 'tmdb-genre') {
    return fetchTMDBItemsByGenre(category.sourceId!, limit ?? 32);
  }
  if (category.source === 'tmdb-top-rated') {
    // Tüm zamanların en iyi filmi: çok oy almış filmler arasından puana göre en yüksekler.
    return fetchTMDBTopRatedItems(limit ?? category.bracketSize ?? 32);
  }
  if (category.source === 'freetogame-genre') {
    // Oyunlar elle seçilmiş bilindik oyun listesinden gelir (bkz. rawgService.ts).
    // Varsayılan havuz 32, kategoride bracketSize varsa (örn. 64) o kullanılır.
    const games = await fetchRawgGamesByGenre(category.genreKey!, limit ?? category.bracketSize ?? 32);
    return games
      .filter((g) => !!g.background_image)
      .map((g) => ({ id: `game-${g.id}`, name: g.name, image: g.background_image as string }));
  }
  return fetchTMDBItemsByCompany(category.sourceId!, limit ?? 32);
}

export default function TournamentListScreen() {
  const { t } = useTranslation();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [activeGroup, setActiveGroup] = useState<TournamentGroup | 'all'>('all');
  // Her kategorinin otomatik çekilen kapak görseli: { [categoryId]: imageUrl }
  const [coverImages, setCoverImages] = useState<Record<string, string | undefined>>({});
  const startTournament = useTournamentStore((s) => s.startTournament);

  const GROUP_FILTERS = useMemo(
    () => GROUP_FILTER_IDS.map((id) => ({ id, label: t(`tournamentList.filters.${id}`) })),
    [t]
  );

  // ── Ekrana giriş analizi (ekran ilk açıldığında bir kere) ──────────
  useEffect(() => {
    Analytics.screenView('tournament_list').catch(() => {});
  }, []);

  // ── Kapak görsellerini bir kere, ekran açılınca çek ve cache'le ────
  useEffect(() => {
    let active = true;

    const loadCovers = async () => {
      const entries = await Promise.all(
        TOURNAMENT_CATEGORIES.map(async (category) => {
          try {
            const items = await fetchCategoryItems(category, 5); // kapak için sadece birkaç item yeter

            // En popüler / ilk sırada gelen, görseli olan item kapak olsun
            const firstWithImage = items.find((i) => !!i.image);
            return [category.id, firstWithImage?.image] as const;
          } catch (err) {
            // GEÇİCİ DEBUG: hatanın gerçek sebebini terminalde görmek için.
            // Sorunu bulduktan sonra bu console.warn'ı kaldırabilirsin.
            console.warn(`[kapak yükleme hatası] ${category.id}:`, err);
            return [category.id, undefined] as const;
          }
        })
      );

      if (active) {
        setCoverImages(Object.fromEntries(entries));
      }
    };

    loadCovers();
    return () => {
      active = false;
    };
  }, []);

  const handleSelectCategory = async (categoryId: string) => {
    const category = TOURNAMENT_CATEGORIES.find((c) => c.id === categoryId);
    if (!category || loadingId) return;

    Analytics.tournamentCategorySelected({
      categoryId: category.id,
      group: category.group,
      source: category.source,
    });

    setLoadingId(categoryId);

    try {
      const items = await fetchCategoryItems(category);

      // bracketSize tanımlı özel kategorilerde (64'lük) kendi kırpmamızı kullanıyoruz.
      const bracketReady = category.bracketSize
        ? trimToPowerOfTwo(items)
        : trimToBracketSize(items);

      if (bracketReady.length < 4) {
        // Yeterli görselli item yoksa kullanıcıyı bilgilendir, ekrana geçme
        console.warn(`Yetersiz veri: ${t(category.title)} için sadece ${items.length} item bulundu.`);
        Analytics.tournamentNotEnoughData({ categoryId: category.id, itemCount: items.length });
        Alert.alert(
          t('tournamentList.alerts.notEnoughData.title'),
          t('tournamentList.alerts.notEnoughData.message', { count: items.length })
        );
        setLoadingId(null);
        return;
      }

      startTournament(t(category.title), bracketReady);
      router.push('/tournament/play');
    } finally {
      setLoadingId(null);
    }
  };

  const visibleCategories =
    activeGroup === 'all'
      ? TOURNAMENT_CATEGORIES
      : TOURNAMENT_CATEGORIES.filter((c) => c.group === activeGroup);

  return (
    <AppScreen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.headerBlock}>
          <Text style={styles.pageTitle}>{t('tournamentList.title')}</Text>
          <Text style={styles.pageSubtitle}>{t('tournamentList.subtitle')}</Text>
        </View>

        {/* ── Grup filtre çubuğu ───────────────────────────────── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {GROUP_FILTERS.map((filter) => {
            const isActive = activeGroup === filter.id;
            return (
              <TouchableOpacity
                key={filter.id}
                activeOpacity={0.85}
                style={[styles.filterChip, isActive && styles.filterChipActive]}
                onPress={() => setActiveGroup(filter.id)}
              >
                <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
                  {filter.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* ── 2 sütunlu kategori grid'i ────────────────────────── */}
        <View style={styles.grid}>
          {visibleCategories.map((category) => {
            const cover = coverImages[category.id];
            const isLoadingThis = loadingId === category.id;

            return (
              <TouchableOpacity
                key={category.id}
                activeOpacity={0.9}
                style={styles.gridCard}
                disabled={loadingId !== null}
                onPress={() => handleSelectCategory(category.id)}
              >
                <View style={styles.gridImageWrap}>
                  {cover ? (
                    <Image
                      source={{ uri: cover }}
                      style={styles.gridImage}
                      resizeMode={category.source === 'freetogame-genre' ? 'contain' : 'cover'}
                    />
                  ) : (
                    <View style={styles.gridImagePlaceholder}>
                      <Ionicons name="trophy-outline" size={28} color={theme.colors.textMuted} />
                    </View>
                  )}

                  {isLoadingThis && (
                    <View style={styles.gridImageOverlay}>
                      <ActivityIndicator color="#fff" />
                    </View>
                  )}
                </View>

                <Text style={styles.gridTitle} numberOfLines={2}>
                  {t(category.title)}
                </Text>
                <Text style={styles.gridSubtitle} numberOfLines={1}>
                  {t(category.subtitle)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {visibleCategories.length === 0 && (
          <Text style={styles.emptyText}>{t('tournamentList.emptyText')}</Text>
        )}
      </ScrollView>
    </AppScreen>
  );
}

const GRID_GAP = 14;

const styles = StyleSheet.create({
  content: {
    paddingBottom: theme.spacing.xl,
  },
  headerBlock: {
    marginBottom: theme.spacing.lg,
    marginTop: theme.spacing.sm,
  },
  pageTitle: {
    color: theme.colors.text,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  pageSubtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    marginTop: 6,
  },

  // ── Filtre çubuğu ────────────────────────────────────────────
  filterRow: {
    gap: 8,
    paddingBottom: theme.spacing.lg,
  },
  filterChip: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 8,
  },
  filterChipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  filterChipText: {
    color: theme.colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  filterChipTextActive: {
    color: theme.colors.white,
  },

  // ── Grid ─────────────────────────────────────────────────────
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridCard: {
    width: '48%',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.xl,
    overflow: 'hidden',
    marginBottom: GRID_GAP,
    ...theme.shadow.card,
  },
  gridImageWrap: {
    width: '100%',
    aspectRatio: 1, // resimde gösterdiğin gibi kare
    backgroundColor: theme.colors.surfaceAlt,
  },
  gridImage: {
    width: '100%',
    height: '100%',
  },
  gridImagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridImageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridTitle: {
    color: theme.colors.text,
    fontSize: 14,
    fontWeight: '800',
    marginTop: theme.spacing.sm,
    marginHorizontal: theme.spacing.sm,
  },
  gridSubtitle: {
    color: theme.colors.textMuted,
    fontSize: 11,
    marginTop: 3,
    marginHorizontal: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  emptyText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    textAlign: 'center',
    marginTop: theme.spacing.xl,
  },
});