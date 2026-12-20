import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Trans, useTranslation } from 'react-i18next';
import AppScreen from '@/components/layout/AppScreen';
import AppSearchBar from '@/components/ui/AppSearchBar';
import { theme } from '@/theme';
import { fetchTVDBMoviesByGenre } from '@/services/api/tvdbService';
import { fetchMealsByArea, fetchMealsByCategory, type Meal } from '@/services/api/mealService';
import { fetchGamesByGenre, type Game } from '@/services/api/gameService';
import { useWheelDraftStore } from '@/modules/wheel/store/wheelDraftStore';
import { fetchTMDBMoviesByGenreId, fetchTMDBTVShowsByGenreId } from '@/services/api/tmdbService';
import { fetchLastFmTracksByGenre } from '@/services/api/lastfmService';
import { fetchBooksByGenre } from '@/services/api/googleBooksService';
import { hapticItemToggle } from '@/services/haptics/haptics';

type ItemType = 'shows' | 'food' | 'activities' | 'games' | 'movies' | 'music' | 'books';

type RichItem = {
  name: string;
  image?: string;
  year?: string;
  rating?: string;
};

export default function DiscoverItemsScreen() {
  const { t } = useTranslation();

  const { type, genre, genreId, filterType, staticOptions, title } =
    useLocalSearchParams<{
      type?: string;
      genre?: string;
      genreId?: string;
      filterType?: string;
      staticOptions?: string;
      title?: string;
    }>();

  const itemType = (type ?? 'shows') as ItemType;
  const setOptionsFromPreset = useWheelDraftStore((state) => state.setOptionsFromPreset);

  const [items, setItems] = useState<RichItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState('');

  // ✅ Type guard: genre undefined ise hata göster
  useEffect(() => {
    if (itemType !== 'activities' && !genre) {
      console.error('❌ Genre parameter is missing!', { type, genre });
      setError(t('discoverItems.errors.missingGenre'));
    }
  }, [genre, itemType]);

  const isMediaType = itemType === 'shows' || itemType === 'movies' || itemType === 'music' || itemType === 'books';
  const wheelTitle =
    title ??
    `${genre} ${itemType === 'movies' ? t('discoverItems.suffix.movies') : itemType === 'shows' ? t('discoverItems.suffix.series') : itemType === 'music' ? t('discoverItems.suffix.tracks') : itemType === 'books' ? t('discoverItems.suffix.books') : itemType === 'games' ? t('discoverItems.suffix.games') : ''}`.trim() ??
    genre ??
    t('discoverItems.defaultTitle');

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) => (i.name ?? '').toLowerCase().includes(q));
  }, [items, query]);

  const loadItems = useCallback(async () => {
    if (itemType === 'activities' && staticOptions) {
      try {
        const opts: string[] = JSON.parse(staticOptions);
        setItems(opts.map((name) => ({ name })));
        setSelected(new Set(opts.slice(0, 8)));
      } catch (e) {
        console.error('❌ Failed to parse static options:', e);
        setError(t('discoverItems.errors.parseFailed'));
      }
      return;
    }

    // ✅ Genre validation before API calls
    if (!genre) {
      setError(t('discoverItems.errors.genreNotFound'));
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (itemType === 'shows') {
        const id = Number(genreId);
        if (!id || Number.isNaN(id)) {
          setError(t('discoverItems.errors.noGenreIdSeries'));
          return;
        }

        const shows = await fetchTMDBTVShowsByGenreId(id, 50);
        if (shows.length === 0) {
          setError(t('discoverItems.errors.noResultsFor', { genre }));
          return;
        }
        setItems(shows);
        setSelected(new Set(shows.slice(0, 8).map((r) => r.name)));
      } else if (itemType === 'food') {
        const meals: Meal[] =
          filterType === 'area'
            ? await fetchMealsByArea(genre)
            : await fetchMealsByCategory(genre);
        if (meals.length === 0) {
          setError(t('discoverItems.errors.noResultsForSimple', { genre }));
          return;
        }
        const rich = meals.map((m) => ({ name: m.name }));
        setItems(rich);
        setSelected(new Set(rich.slice(0, 8).map((r) => r.name)));
      } else if (itemType === 'games') {
        const games: Game[] = await fetchGamesByGenre(genre);
        if (games.length === 0) {
          setError(t('discoverItems.errors.noGamesFor', { genre }));
          return;
        }
        const rich = games.map((g) => ({ name: g.title }));
        setItems(rich);
        setSelected(new Set(rich.slice(0, 8).map((r) => r.name)));
      } else if (itemType === 'movies') {
        const id = Number(genreId);
        if (!id || Number.isNaN(id)) {
          setError(t('discoverItems.errors.noGenreIdMovies'));
          return;
        }

        const movies = await fetchTMDBMoviesByGenreId(id, 50);
        if (movies.length === 0) {
          setError(t('discoverItems.errors.noMoviesFor', { genre }));
          return;
        }

        setItems(movies);
        setSelected(new Set(movies.slice(0, 8).map((r) => r.name)));
      } else if (itemType === 'music') {
        const tracks = await fetchLastFmTracksByGenre(genre, 50);
        if (tracks.length === 0) {
          setError(t('discoverItems.errors.noTracksFor', { genre }));
          return;
        }

        const rich = tracks.map((t) => ({ name: t.name, image: t.image }));
        setItems(rich);
        setSelected(new Set(rich.slice(0, 8).map((r) => r.name)));
      } else if (itemType === 'books') {
        const books = await fetchBooksByGenre(genre, 40);
        if (books.length === 0) {
          setError(t('discoverItems.errors.noBooksFor', { genre }));
          return;
        }

        const rich = books.map((b) => ({
          name: b.name,
          image: b.image,
          year: b.year,
          rating: b.rating,
        }));
        setItems(rich);
        setSelected(new Set(rich.slice(0, 8).map((r) => r.name)));
      } else {
        const movies = await fetchTVDBMoviesByGenre(genre, 50);
        const rich = movies.map((m) => ({ name: m.name, image: m.image, year: m.year, rating: m.rating }));
        setItems(rich);
        setSelected(new Set(rich.slice(0, 8).map((r) => r.name)));
      }
    } catch (e) {
      console.error('❌ Error loading items:', e);
      setError(t('discoverItems.errors.generalError'));
    } finally {
      setLoading(false);
    }
  }, [itemType, genre, genreId, filterType, staticOptions]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const toggleItem = (name: string) => {
    hapticItemToggle();
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(name)) {
        if (next.size <= 2) return prev;
        next.delete(name);
      } else {
        next.add(name);
      }
      return next;
    });
  };

  const selectAll = () => setSelected(new Set(filteredItems.map((i) => i.name)));
  const clearAll = () => setSelected(new Set(filteredItems.slice(0, 2).map((i) => i.name)));

  const onSpin = () => {
    const selectedArray = items.filter((item) => selected.has(item.name)).map((i) => i.name);
    if (selectedArray.length < 2) return;
    setOptionsFromPreset(wheelTitle, selectedArray);
    router.push('/wheel/spin');
  };

  const config: Record<ItemType, { color: string; label: string }> = {
    shows: { color: '#5B7CFF', label: 'show' },
    food: { color: '#F59E0B', label: 'meal' },
    activities: { color: '#22C55E', label: 'activity' },
    games: { color: '#A855F7', label: 'game' },
    movies: { color: '#5B7CFF', label: 'movie' },
    music: { color: '#EC4899', label: 'track' },
    books: { color: '#10B981', label: 'book' },
  };

  const currentConfig = config[itemType] ?? { color: theme.colors.primary, label: 'item' };
  const showSpinBar = !loading && selected.size >= 2;

  return (
    <AppScreen>
      <View style={styles.screenWrap}>
        <ScrollView
          contentContainerStyle={[styles.content, showSpinBar && styles.contentWithFooter]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <TouchableOpacity activeOpacity={0.8} onPress={() => router.back()} style={styles.backRow}>
              <Ionicons name="chevron-back" size={18} color={theme.colors.textMuted} />
              <Text style={styles.backLabel}>{t('discoverItems.back')}</Text>
            </TouchableOpacity>

            <Text style={[styles.eyebrow, { color: currentConfig.color }]}>{genre?.toUpperCase()}</Text>
            <Text style={styles.title}>{wheelTitle}</Text>
            <Text style={styles.subtitle}>{t('discoverItems.subtitle')}</Text>

            <AppSearchBar
              value={query}
              onChangeText={setQuery}
              placeholder={t('discoverItems.searchPlaceholder')}
              style={{ marginTop: theme.spacing.md }}
            />
          </View>

          {loading && (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color={currentConfig.color} />
              <Text style={styles.loadingText}>{t('discoverItems.loading')}</Text>
            </View>
          )}

          {error && !loading && (
            <View style={styles.errorCard}>
              <Ionicons name="warning-outline" size={24} color={theme.colors.danger} />
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity onPress={loadItems} style={styles.retryBtn}>
                <Text style={styles.retryText}>{t('discoverItems.tryAgain')}</Text>
              </TouchableOpacity>
            </View>
          )}

          {!loading && !error && items.length > 0 && (
            <>
              <View style={styles.controlRow}>
                <Text style={styles.controlInfo}>
                  <Trans
                    i18nKey="discoverItems.selectedInfo"
                    values={{
                      selected: selected.size,
                      shown: filteredItems.length,
                      total: items.length,
                    }}
                    components={{ bold: <Text style={{ color: currentConfig.color, fontWeight: '800' }} /> }}
                  />
                </Text>
                <View style={styles.controlBtns}>
                  <TouchableOpacity onPress={selectAll} style={styles.controlBtn}>
                    <Text style={[styles.controlBtnText, { color: currentConfig.color }]}>{t('discoverItems.all')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={clearAll} style={styles.controlBtn}>
                    <Text style={styles.controlBtnText}>{t('discoverItems.reset')}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {filteredItems.length === 0 && query.trim().length > 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="search-outline" size={22} color={theme.colors.textMuted} />
                  <Text style={styles.emptyTitle}>{t('discoverItems.noResults')}</Text>
                  <Text style={styles.emptyText}>{t('discoverItems.tryDifferentSearch')}</Text>
                </View>
              ) : (
                <View style={styles.itemList}>
                  {filteredItems.map((item, index) => {
                    const isSelected = selected.has(item.name);
                    const hasImage = isMediaType && !!item.image;

                    return (
                      <TouchableOpacity
                        key={`${item.name}-${index}`}
                        activeOpacity={0.85}
                        style={[
                          styles.itemCard,
                          isSelected && { borderColor: currentConfig.color, backgroundColor: currentConfig.color + '11' },
                        ]}
                        onPress={() => toggleItem(item.name)}
                      >
                        {hasImage ? (
                          <Image source={{ uri: item.image }} style={styles.poster} resizeMode="cover" />
                        ) : isMediaType ? (
                          <View style={styles.posterPlaceholder}>
                            <Ionicons
                              name={itemType === 'movies' ? 'film-outline' : itemType === 'music' ? 'musical-notes-outline' : itemType === 'books' ? 'book-outline' : 'tv-outline'}
                              size={22}
                              color={theme.colors.textMuted}
                            />
                          </View>
                        ) : null}

                        <View style={[styles.itemContent, !isMediaType && { paddingLeft: theme.spacing.md }]}>
                          <Text
                            style={[styles.itemText, isSelected && { color: theme.colors.text }]}
                            numberOfLines={2}
                          >
                            {item.name}
                          </Text>
                          {(item.year || item.rating) && (
                            <View style={styles.metaRow}>
                              {item.year && <Text style={styles.metaText}>{item.year}</Text>}
                              {item.rating && (
                                <View style={styles.ratingBadge}>
                                  <Ionicons name="star" size={10} color="#F59E0B" />
                                  <Text style={styles.ratingText}>{item.rating}</Text>
                                </View>
                              )}
                            </View>
                          )}
                        </View>

                        <View style={[
                          styles.checkbox,
                          isSelected && { backgroundColor: currentConfig.color, borderColor: currentConfig.color },
                        ]}>
                          {isSelected && <Ionicons name="checkmark" size={14} color="#fff" />}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </>
          )}
        </ScrollView>

        {showSpinBar && (
          <View style={styles.spinFooter}>
            <View style={styles.spinFooterInner}>
              <View style={styles.spinFooterLeft}>
                <Text style={styles.spinFooterCount}>
                  <Trans
                    i18nKey="discoverItems.optionsSelected"
                    count={selected.size}
                    values={{ count: selected.size }}
                    components={{ bold: <Text style={{ color: currentConfig.color, fontWeight: '900' }} /> }}
                  />
                </Text>
                <Text style={styles.spinFooterSub}>{t('discoverItems.readyToSpin')}</Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.88}
                style={[styles.spinBtn, { backgroundColor: currentConfig.color }]}
                onPress={onSpin}
              >
                <Text style={styles.spinBtnText}>{t('discoverItems.spin')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screenWrap: { flex: 1 },
  content: { paddingTop: theme.spacing.md, paddingBottom: theme.spacing.xxl },
  contentWithFooter: { paddingBottom: theme.spacing.md },

  header: { marginBottom: theme.spacing.lg },
  backRow: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginBottom: theme.spacing.md },
  backLabel: { color: theme.colors.textMuted, fontSize: theme.typography.body, marginLeft: 4 },
  eyebrow: { fontSize: theme.typography.caption, fontWeight: '800', letterSpacing: 1.2, marginBottom: theme.spacing.sm },
  title: { color: theme.colors.text, fontSize: theme.typography.title, fontWeight: '900', marginBottom: theme.spacing.xs },
  subtitle: { color: theme.colors.textMuted, fontSize: theme.typography.body, lineHeight: 22 },

  loadingWrap: { alignItems: 'center', paddingTop: theme.spacing.xxl, gap: theme.spacing.md },
  loadingText: { color: theme.colors.textMuted, fontSize: theme.typography.body },

  errorCard: {
    backgroundColor: theme.colors.surface, borderRadius: theme.radius.xl,
    padding: theme.spacing.lg, borderWidth: 1, borderColor: theme.colors.danger + '44',
    alignItems: 'center', gap: theme.spacing.sm,
  },
  errorText: { color: theme.colors.textMuted, fontSize: theme.typography.body, textAlign: 'center', lineHeight: 22 },
  retryBtn: { backgroundColor: theme.colors.primary, borderRadius: theme.radius.pill, paddingHorizontal: 20, paddingVertical: 10, marginTop: theme.spacing.sm },
  retryText: { color: '#fff', fontWeight: '700', fontSize: theme.typography.body },

  controlRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: theme.spacing.md },
  controlInfo: { color: theme.colors.textMuted, fontSize: theme.typography.body },
  controlBtns: { flexDirection: 'row', gap: theme.spacing.sm },
  controlBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: theme.radius.pill, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border },
  controlBtnText: { fontSize: theme.typography.caption, fontWeight: '700', color: theme.colors.textMuted },

  itemList: { gap: theme.spacing.sm, marginBottom: theme.spacing.lg },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    paddingRight: theme.spacing.md,
    gap: theme.spacing.md,
    minHeight: 72,
  },
  poster: { width: 52, height: 78, flexShrink: 0 },
  posterPlaceholder: {
    width: 52,
    height: 78,
    backgroundColor: theme.colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  itemContent: { flex: 1, paddingVertical: theme.spacing.sm, gap: 4 },
  itemText: { color: theme.colors.textMuted, fontSize: theme.typography.body, fontWeight: '600', lineHeight: 20 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  metaText: { color: theme.colors.textMuted, fontSize: theme.typography.caption, fontWeight: '500' },
  ratingBadge: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  ratingText: { color: '#F59E0B', fontSize: theme.typography.caption, fontWeight: '700' },
  checkbox: {
    width: 22, height: 22, borderRadius: 6, borderWidth: 2,
    borderColor: theme.colors.border, alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },

  spinFooter: {
    borderTopWidth: 1, borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.background, paddingTop: theme.spacing.md, paddingBottom: theme.spacing.lg,
  },
  spinFooterInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.md },
  spinFooterLeft: { flex: 1 },
  spinFooterCount: { color: theme.colors.text, fontSize: theme.typography.subheading, fontWeight: '700' },
  spinFooterSub: { color: theme.colors.textMuted, fontSize: theme.typography.caption, marginTop: 2 },
  spinBtn: { borderRadius: theme.radius.xl, paddingHorizontal: theme.spacing.lg, paddingVertical: 14, ...theme.shadow.card },
  spinBtnText: { color: '#fff', fontSize: theme.typography.body, fontWeight: '800' },

  emptyBox: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.lg,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { color: theme.colors.text, fontSize: theme.typography.subheading, fontWeight: '900' },
  emptyText: { color: theme.colors.textMuted, fontSize: theme.typography.body, textAlign: 'center', lineHeight: 22 },
});