import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Clipboard,
  Easing,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useTranslation } from 'react-i18next';
import i18n from '@/i18n';
import AppScreen from '@/components/layout/AppScreen';
import AppButton from '@/components/ui/AppButton';
import { theme } from '@/theme';
import { useWheelDraftStore } from '@/modules/wheel/store/wheelDraftStore';
import { saveHistoryItem } from '@/services/storage/historyStorage';
import { getSettings } from '@/hooks/useSettings';
import { fetchTVDBTitleByName } from '@/services/api/tvdbService';
import { fetchLastFmTrackDetail } from '@/services/api/lastfmService';
import { fetchBookDetail } from '@/services/api/googleBooksService';
import { fetchGameDetail } from '@/services/api/gameService';
import { Linking } from 'react-native';
import { playSound } from '@/services/sound/soundManager';
import { useAdStore } from '@/modules/ad/store/adStore';
import { useInterstitialAd } from '@/modules/ad/hooks/useAds';
import {
  fetchTMDBMovieDetails,
  searchTMDBMovieTopMatch,
  tmdbPosterUrl,
} from '@/services/api/tmdbService';



// ── Confetti ─────────────────────────────────────────────────────
const COLORS = ['#5B7CFF', '#A855F7', '#F59E0B', '#22C55E', '#EF4444', '#EC4899'];
const PARTICLE_COUNT = 28;

function ConfettiParticle({ delay }: { delay: number }) {
  const x = useRef(new Animated.Value(0)).current;
  const y = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const rotate = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0)).current;

  const color = COLORS[Math.floor(Math.random() * COLORS.length)];
  const startX = Math.random() * 340 - 170;
  const endX = startX + (Math.random() * 120 - 60);
  const isCircle = Math.random() > 0.5;
  const size = Math.random() * 8 + 5;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 100, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.timing(x, { toValue: startX, duration: 0, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.timing(y, { toValue: 380, duration: 1400, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.timing(x, { toValue: endX, duration: 1400, useNativeDriver: true }),
        Animated.timing(rotate, { toValue: Math.random() > 0.5 ? 1 : -1, duration: 1400, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0, duration: 1400, delay: 600, useNativeDriver: true }),
      ]),
    ]).start();
  }, []);

  const spin = rotate.interpolate({ inputRange: [-1, 1], outputRange: ['-360deg', '360deg'] });

  return (
    <Animated.View
      style={{
        position: 'absolute', top: 0, left: '50%',
        width: size, height: isCircle ? size : size * 1.6,
        borderRadius: isCircle ? size / 2 : 2,
        backgroundColor: color,
        transform: [{ translateX: x }, { translateY: y }, { rotate: spin }, { scale }],
        opacity,
      }}
    />
  );
}

function Confetti() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      {Array.from({ length: PARTICLE_COUNT }).map((_, i) => (
        <ConfettiParticle key={i} delay={i * 40} />
      ))}
    </View>
  );
}

// ── Pulse ring ───────────────────────────────────────────────────
function PulseRing({ color }: { color?: string }) {
  const scale = useRef(new Animated.Value(1)).current;
  const opacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(scale, { toValue: 1.35, duration: 1200, useNativeDriver: true }),
          Animated.timing(scale, { toValue: 1, duration: 1200, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(opacity, { toValue: 0, duration: 1200, useNativeDriver: true }),
          Animated.timing(opacity, { toValue: 0.5, duration: 1200, useNativeDriver: true }),
        ]),
      ])
    ).start();
  }, []);

  return (
    <Animated.View
      style={[styles.pulseRing, color ? { borderColor: color } : null, { transform: [{ scale }], opacity }]}
      pointerEvents="none"
    />
  );
}

// ── Info card tipleri ────────────────────────────���───────────────
type InfoCard = {
  type: 'show' | 'meal' | 'game' | 'movie' | 'music' | 'books';
  mediaType?: 'series' | 'movie';
  title: string;
  image?: string;
  description?: string;
  tags: string[];
  extra?: { label: string; value: string }[];
  sourceUrl?: string;
  sourceLabel?: string;
};

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function detectCategory(title: string, label: string): 'show' | 'meal' | 'game' | 'music' | 'books' | null {
  const combined = (title + ' ' + label).toLowerCase();
  const showKeywords = ['movie', 'film', 'show', 'series', 'watch', 'tv', 'drama', 'comedy', 'thriller', 'anime'];
  const mealKeywords = ['food', 'eat', 'meal', 'dinner', 'lunch', 'breakfast', 'restaurant', 'cook', 'recipe', 'yemek', 'cuisine'];
  const gameKeywords = ['game', 'play', 'gaming', 'oyun', 'gece', 'night'];
  const musicKeywords = ['track', 'music', 'song', 'listen', 'artist', 'album', 'müzik'];
  const bookKeywords = ['book', 'read', 'novel', 'fiction', 'author', 'chapter', 'library'];

  if (bookKeywords.some(k => combined.includes(k))) return 'books';
  if (musicKeywords.some(k => combined.includes(k))) return 'music';
  if (showKeywords.some(k => combined.includes(k))) return 'show';
  if (mealKeywords.some(k => combined.includes(k))) return 'meal';
  if (gameKeywords.some(k => combined.includes(k))) return 'game';
  return null;
}

function detectPreferredScreenType(title: string, label: string): 'series' | 'movie' | undefined {
  const combined = (title + ' ' + label).toLowerCase();
  if (combined.includes('movie') || combined.includes('film')) return 'movie';
  if (combined.includes('series') || combined.includes('show') || combined.includes('tv')) return 'series';
  return undefined;
}

function toYear(dateStr?: string): string | undefined {
  if (!dateStr) return undefined;
  if (typeof dateStr !== 'string') return undefined;
  if (dateStr.length < 4) return undefined;
  return dateStr.slice(0, 4);
}

function toRating(voteAverage?: number): string | undefined {
  if (typeof voteAverage !== 'number') return undefined;
  if (Number.isNaN(voteAverage)) return undefined;
  return voteAverage.toFixed(1);
}

async function fetchTMDBMovieInfoCardByTitle(label: string): Promise<InfoCard | null> {
  const top = await searchTMDBMovieTopMatch(label);
  if (!top) return null;

  const details = await fetchTMDBMovieDetails(top.id);
  const title = details?.title ?? top.title ?? label;

  const year = toYear(details?.release_date ?? top.release_date);
  const rating = toRating(details?.vote_average ?? top.vote_average);

  const genres = (details?.genres ?? [])
    .map((g) => g?.name)
    .filter(Boolean)
    .slice(0, 3) as string[];

  return {
    type: 'movie',
    mediaType: 'movie',
    title,
    image: tmdbPosterUrl(details?.poster_path ?? top.poster_path, 'w342'),
    description: (details?.overview ?? top.overview)
      ? stripHtml(String(details?.overview ?? top.overview))
      : undefined,
    tags: [i18n.t('wheelResult.tags.movie'), ...genres, year].filter(Boolean) as string[],
    extra: [
      year ? { label: i18n.t('wheelResult.extra.year'), value: year } : null,
      rating ? { label: i18n.t('wheelResult.extra.score'), value: rating } : null,
      details?.runtime ? { label: i18n.t('wheelResult.extra.runtime'), value: i18n.t('wheelResult.extra.minutes', { count: details.runtime }) } : null,
      details?.original_language ? { label: i18n.t('wheelResult.extra.language'), value: details.original_language.toUpperCase() } : null,
      { label: i18n.t('wheelResult.extra.source'), value: i18n.t('wheelResult.poweredBy.tmdb') },
    ].filter(Boolean) as { label: string; value: string }[],
    sourceUrl: `https://www.themoviedb.org/movie/${top.id}`,
    sourceLabel: i18n.t('wheelResult.viewOn.tmdb'),
  };
}

async function fetchInfoCard(
  label: string,
  category: 'show' | 'meal' | 'game' | 'music' | 'books',
  titleContext?: string,
  sourceType?: string
): Promise<InfoCard | null> {
  try {
    // movies discovery'den geldiyse TMDB
    if (sourceType === 'movies') {
      return await fetchTMDBMovieInfoCardByTitle(label);
    }

    if (category === 'show') {
      const preferredType = detectPreferredScreenType(titleContext ?? '', label);
      const item = await fetchTVDBTitleByName(label, preferredType);
      if (!item) return null;
      return {
        type: 'show',
        mediaType: item.type,
        title: item.name,
        image: item.image ?? undefined,
        description: item.overview ? stripHtml(item.overview) : undefined,
        tags: [item.type === 'movie' ? i18n.t('wheelResult.tags.movie') : i18n.t('wheelResult.tags.series'), ...(item.genres?.slice(0, 3) ?? []), item.status].filter(Boolean) as string[],
        extra: [
          item.year ? { label: i18n.t('wheelResult.extra.year'), value: item.year } : null,
          item.rating ? { label: i18n.t('wheelResult.extra.score'), value: item.rating } : null,
          item.network ? { label: item.type === 'movie' ? i18n.t('wheelResult.extra.studioNetwork') : i18n.t('wheelResult.extra.network'), value: item.network } : null,
          item.language ? { label: i18n.t('wheelResult.extra.language'), value: item.language } : null,
          item.country ? { label: i18n.t('wheelResult.extra.country'), value: item.country } : null,
          { label: i18n.t('wheelResult.extra.source'), value: i18n.t('wheelResult.poweredBy.tvdb') },
        ].filter(Boolean) as { label: string; value: string }[],
        sourceUrl: (item as any).slug
          ? `https://www.thetvdb.com/${item.type === 'movie' ? 'movies' : 'series'}/${(item as any).slug}`
          : `https://www.thetvdb.com/search?query=${encodeURIComponent(item.name)}`,
        sourceLabel: i18n.t('wheelResult.viewOn.tvdb'),
      };
    }

    if (category === 'meal') {
      const res = await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(label)}`);
      const data = await res.json();
      const meal = data?.meals?.[0];
      if (!meal) return null;
      const ingredients: string[] = [];
      for (let i = 1; i <= 5; i++) {
        const ing = meal[`strIngredient${i}`];
        if (ing && ing.trim()) ingredients.push(ing);
      }
      return {
        type: 'meal',
        title: meal.strMeal,
        image: meal.strMealThumb,
        description: meal.strInstructions ? meal.strInstructions : undefined,
        tags: [meal.strCategory, meal.strArea].filter(Boolean),
        extra: [
          ingredients.length ? { label: i18n.t('wheelResult.extra.mainIngredients'), value: ingredients.join(', ') } : null,
          meal.strYoutube ? { label: i18n.t('wheelResult.extra.recipeVideo'), value: i18n.t('wheelResult.extra.youtube') } : null,
          { label: i18n.t('wheelResult.extra.source'), value: i18n.t('wheelResult.poweredBy.mealdb') },
        ].filter(Boolean) as { label: string; value: string }[],
        sourceUrl: meal.idMeal ? `https://www.themealdb.com/meal/${meal.idMeal}` : undefined,
        sourceLabel: i18n.t('wheelResult.viewOn.fullRecipe'),
      };
    }

    if (category === 'game') {
      const res = await fetch(`https://www.freetogame.com/api/games?sort-by=popularity`);
      const data: any[] = await res.json();
      const game = data?.find(g =>
        g.title?.toLowerCase().includes(label.toLowerCase()) ||
        label.toLowerCase().includes(g.title?.toLowerCase())
      );
      if (!game) return null;

      const detail = await fetchGameDetail(game.id);

      return {
        type: 'game',
        title: detail?.title ?? game.title,
        image: detail?.thumbnail ?? game.thumbnail,
        description: detail?.description ?? game.short_description,
        tags: [detail?.genre ?? game.genre, detail?.platform ?? game.platform].filter(Boolean),
        extra: [
          { label: i18n.t('wheelResult.extra.platform'), value: detail?.platform ?? game.platform },
          { label: i18n.t('wheelResult.extra.genre'), value: detail?.genre ?? game.genre },
          detail?.developer ? { label: i18n.t('wheelResult.extra.developer'), value: detail.developer } : null,
          detail?.publisher ? { label: i18n.t('wheelResult.extra.publisher'), value: detail.publisher } : null,
          detail?.release_date ? { label: i18n.t('wheelResult.extra.released'), value: detail.release_date } : null,
          { label: i18n.t('wheelResult.extra.source'), value: i18n.t('wheelResult.poweredBy.freeToGame') },
        ].filter(Boolean) as { label: string; value: string }[],
        sourceUrl: detail?.game_url ?? game.game_url ?? undefined,
        sourceLabel: i18n.t('wheelResult.viewOn.playNow'),
      };
    }

    if (category === 'music') {
      // label format: "Track Name — Artist Name"
      const parts = label.split('—').map(s => s.trim());
      const trackName = parts[0] ?? label;
      const artistName = parts[1] ?? '';
      const detail = await fetchLastFmTrackDetail(trackName, artistName);
      if (!detail) return null;
      return {
        type: 'music',
        title: `${detail.name} — ${detail.artist}`,
        image: detail.image,
        description: undefined,
        tags: [i18n.t('wheelResult.tags.music'), ...(detail.tags ?? []), detail.album].filter(Boolean) as string[],
        extra: [
          detail.album ? { label: i18n.t('wheelResult.extra.album'), value: detail.album } : null,
          detail.listeners ? { label: i18n.t('wheelResult.extra.listeners'), value: detail.listeners } : null,
          detail.playcount ? { label: i18n.t('wheelResult.extra.playCount'), value: detail.playcount } : null,
          { label: i18n.t('wheelResult.extra.source'), value: i18n.t('wheelResult.poweredBy.lastfm') },
        ].filter(Boolean) as { label: string; value: string }[],
        sourceUrl: detail.url ?? undefined,
        sourceLabel: i18n.t('wheelResult.viewOn.lastfm'),
      };
    }

    if (category === 'books') {
      const detail = await fetchBookDetail(label);
      if (!detail) return null;
      const year = detail.publishedDate ? String(detail.publishedDate).slice(0, 4) : undefined;
      const authors = detail.authors?.join(', ');
      return {
        type: 'books',
        title: detail.title,
        image: detail.thumbnail,
        description: detail.description,
        tags: [i18n.t('wheelResult.tags.book'), ...(detail.categories ?? []), year].filter(Boolean) as string[],
        extra: [
          authors ? { label: i18n.t('wheelResult.extra.author'), value: authors } : null,
          year ? { label: i18n.t('wheelResult.extra.year'), value: year } : null,
          detail.pageCount ? { label: i18n.t('wheelResult.extra.pages'), value: String(detail.pageCount) } : null,
          detail.language ? { label: i18n.t('wheelResult.extra.language'), value: detail.language } : null,
          detail.averageRating ? { label: i18n.t('wheelResult.extra.rating'), value: `${detail.averageRating.toFixed(1)} / 5` } : null,
          { label: i18n.t('wheelResult.extra.source'), value: i18n.t('wheelResult.poweredBy.googleBooks') },
        ].filter(Boolean) as { label: string; value: string }[],
        sourceUrl: detail.previewLink ?? undefined,
        sourceLabel: i18n.t('wheelResult.viewOn.googleBooks'),
      };
    }
  } catch {
    return null;
  }
  return null;
}

function InfoCardView({ card, slideAnim, opacityAnim }: {
  card: InfoCard;
  slideAnim: Animated.Value;
  opacityAnim: Animated.Value;
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [truncatable, setTruncatable] = useState(false);

  const iconMap = {
    show: 'film-outline',
    meal: 'restaurant-outline',
    game: 'game-controller-outline',
    movie: 'film-outline',
    music: 'musical-notes-outline',
    books: 'book-outline',
  } as const;

  const colorMap: Record<InfoCard['type'], string> = {
    show: '#A78BFA',
    meal: '#F59E0B',
    game: '#22C55E',
    movie: '#5B7CFF',
    music: '#EC4899',
    books: '#10B981',
  };

  return (
    <Animated.View style={[styles.infoCard, { opacity: opacityAnim, transform: [{ translateY: slideAnim }] }]}>
      <View style={styles.infoCardHeader}>
        <View style={[styles.infoCardIconWrap, { backgroundColor: colorMap[card.type] + '18' }]}>
          <Ionicons name={iconMap[card.type]} size={16} color={colorMap[card.type]} />
        </View>
        <Text style={styles.infoCardEyebrow}>
          {card.type === 'movie'
            ? t('wheelResult.about.movie')
            : card.type === 'show'
              ? (card.mediaType === 'movie' ? t('wheelResult.about.movie') : t('wheelResult.about.series'))
              : card.type === 'meal'
                ? t('wheelResult.about.dish')
                : card.type === 'music'
                  ? t('wheelResult.about.track')
                  : card.type === 'books'
                    ? t('wheelResult.about.book')
                    : t('wheelResult.about.game')}
        </Text>
      </View>

      <View style={styles.infoCardBody}>
        {card.image ? <Image source={{ uri: card.image }} style={styles.infoCardImage} resizeMode="cover" /> : null}

        <View style={styles.infoCardContent}>
          <Text style={styles.infoCardTitle}>{card.title}</Text>

          <View style={styles.infoCardTags}>
            {card.tags.map((tag) => (
              <View key={tag} style={styles.infoCardTag}>
                <Text style={styles.infoCardTagText}>{tag}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>

      {card.description ? (
        <View style={styles.infoCardDescWrap}>
          <Text
            style={styles.infoCardDesc}
            numberOfLines={expanded ? undefined : 4}
            onTextLayout={(e) => {
              if (!truncatable && e.nativeEvent.lines.length > 4) {
                setTruncatable(true);
              }
            }}
          >
            {card.description}
          </Text>

          {truncatable ? (
            <TouchableOpacity onPress={() => setExpanded((v) => !v)} activeOpacity={0.7}>
              <Text style={[styles.infoCardReadMore, { color: colorMap[card.type] }]}>
                {expanded ? t('wheelResult.showLess') : t('wheelResult.readMore')}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      {card.extra && card.extra.length > 0 ? (
        <View style={styles.infoCardExtras}>
          {card.extra.map((e) => (
            <View key={e.label} style={styles.infoCardExtraRow}>
              <Text style={styles.infoCardExtraLabel}>{e.label}</Text>
              <Text style={styles.infoCardExtraValue}>{e.value}</Text>
            </View>
          ))}

          {card.sourceUrl ? (
            <TouchableOpacity
              onPress={() => Linking.openURL(card.sourceUrl!)}
              activeOpacity={0.7}
              style={styles.infoCardSourceLinkRow}
            >
              <Text style={[styles.infoCardSourceLinkText, { color: colorMap[card.type] }]}>
                {card.sourceLabel ?? t('wheelResult.viewSource')}
              </Text>
              <Ionicons name="open-outline" size={14} color={colorMap[card.type]} />
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
    </Animated.View>
  );
}

// ── Etikete göre sonuç teması (Yes/No, Truth/Dare, emojili etiketler) ──
type ResultLook = {
  accent?: string;   // pill, rozet ve pulse ring rengi
  emoji?: string;    // ismin üstünde büyük gösterilen emoji
  text: string;      // baştaki emoji çıkarılmış etiket
  confetti: boolean;
  big: boolean;      // Yes / No için çok büyük yazı
};

const YES_NO_KEYS = ['yes', 'no', 'evet', 'hayır'];
const NEGATIVE_KEYS = ['no', 'hayır'];
const ACCENT_BY_LABEL: Record<string, string> = {
  yes: '#22C55E',
  evet: '#22C55E',
  no: '#EF4444',
  'hayır': '#EF4444',
  truth: '#7C5CFF',
  dare: '#F59E0B',
};

function isEmojiCodePoint(cp: number) {
  return cp >= 0x1f000 || (cp >= 0x2600 && cp <= 0x27bf) || cp === 0xfe0f || cp === 0x200d;
}

function getResultLook(label: string): ResultLook {
  const chars = Array.from(label.trim());
  let i = 0;
  while (i < chars.length && isEmojiCodePoint(chars[i].codePointAt(0) ?? 0)) i++;

  const emoji = i > 0 ? chars.slice(0, i).join('') : undefined;
  const text = chars.slice(i).join('').trim();
  const key = text.toLowerCase();

  return {
    accent: ACCENT_BY_LABEL[key],
    emoji,
    text,
    confetti: !NEGATIVE_KEYS.includes(key),
    big: YES_NO_KEYS.includes(key),
  };
}

export default function WheelResultScreen() {
  const { t } = useTranslation();

  const draft = useWheelDraftStore((state) => state.draft);
  const result = useWheelDraftStore((state) => state.result);
  const clearResult = useWheelDraftStore((state) => state.clearResult);
  const resetDraft = useWheelDraftStore((state) => state.resetDraft);

  const consumePendingInterstitial = useAdStore((state) => state.consumePendingInterstitial);
  const recordInterstitialShown = useAdStore((state) => state.recordInterstitialShown);
  const { load: loadInterstitial, show: showInterstitial, isReady: isInterstitialReady } = useInterstitialAd();

  const hasSavedRef = useRef(false);
  const scaleAnim = useRef(new Animated.Value(0.7)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;

  const [copied, setCopied] = useState(false);
  const insets = useSafeAreaInsets();
  const scrollBottomPadding = insets.bottom + 24;

  const [showConfetti, setShowConfetti] = useState(false);
  const [infoCard, setInfoCard] = useState<InfoCard | null>(null);
  const [infoLoading, setInfoLoading] = useState(false);

  const [saveHistoryEnabled, setSaveHistoryEnabled] = useState(false);

  const otherOptions = draft.options
    .filter((o) => o.label.trim().length > 0 && o.label !== result?.selectedOption.label)
    .map((o) => o.label);

  // Reklam sonuç ekranından ÇIKARKEN gösterilir (spin sırasında / sonuç ekranındayken değil).
  // Sıra geldiyse (ilk reklam 2. spinde, sonra her 3 spinde bir) ve 60 sn kuralı uygunsa:
  //  - reklam hazırsa hemen gösterilir,
  //  - hazır değilse en fazla LEAVE_MAX_WAIT_MS beklenir, yine olmazsa kullanıcı geçirilir
  //    ve hak kaybolmaz: sayaç sıfırlanmadığı için bir sonraki çıkışta tekrar denenir.
  // LEAVE_MAX_WAIT_MS = 0 yapılırsa kullanıcı hiç bekletilmez (garanti zayıflar).
  const LEAVE_MAX_WAIT_MS = 2500;
  // Butona basıldıktan sonra reklam bu kadar ms gecikmeyle açılır: dokunuş bitsin, reklam
  // basılan butonun hemen altında/üstünde belirip yanlışlıkla tıklanmasın.
  const AD_PRE_SHOW_DELAY_MS = 350;
  const leavingRef = useRef(false);
  // Reklam hazır değilken (en fazla LEAVE_MAX_WAIT_MS) kullanıcıya "yükleniyor" göstermek için.
  const [adWaiting, setAdWaiting] = useState(false);

  // Sonuç ekranı açılır açılmaz reklamı önceden yükle ki çıkışta hazır olsun.
  useEffect(() => {
    const hadPending = consumePendingInterstitial();
    if (hadPending || useAdStore.getState().shouldRequestInterstitial()) {
      loadInterstitial(); // zaten yükleniyorsa/hazırsa etkisiz
    }
  }, []);

  const showDueInterstitial = async () => {
    const store = useAdStore.getState();
    if (!store.canShowInterstitial()) return; // sıra gelmedi / reklam kaldırıldı / 60 sn dolmadı

    const ready = isInterstitialReady();
    // Hazır değilse ve kısa süre önce başarısız olduysa yeni istek atma, hak bir sonrakine kalsın.
    if (!ready && !store.shouldRequestInterstitial()) return;

    if (!ready) setAdWaiting(true);
    try {
      const wasShown = await showInterstitial({
        maxWaitMs: ready ? 0 : LEAVE_MAX_WAIT_MS,
        preShowDelayMs: AD_PRE_SHOW_DELAY_MS,
      });
      if (wasShown) {
        recordInterstitialShown();
      } else {
        useAdStore.getState().recordInterstitialAttemptFailed();
      }
    } catch {
      useAdStore.getState().recordInterstitialAttemptFailed();
    } finally {
      setAdWaiting(false);
    }
  };

  useEffect(() => {
    getSettings().then((s) => {
      setSaveHistoryEnabled(!!s.saveHistory);

      if (s.showResultAnimation) {
        setShowConfetti(true);
        playSound('result');
        Animated.parallel([
          Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, speed: 10, bounciness: 10 }),
          Animated.timing(opacityAnim, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.timing(slideAnim, { toValue: 0, duration: 500, easing: Easing.out(Easing.exp), useNativeDriver: true }),
        ]).start();
      } else {
        scaleAnim.setValue(1);
        opacityAnim.setValue(1);
        slideAnim.setValue(0);
      }
    });
  }, []);

  useEffect(() => {
    const persistResult = async () => {
      if (!result || hasSavedRef.current) return;
      const settings = await getSettings();
      if (settings.haptics) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (settings.saveHistory) {
        await saveHistoryItem({
          id: `${result.createdAt}-${result.selectedOption.id}`,
          wheelTitle: result.title,
          selectedLabel: result.selectedOption.label,
          options: draft.options.filter((item) => item.label.trim().length > 0).map((item) => item.label),
          createdAt: result.createdAt,
          sourceType: draft.sourceType,
          sourceLabel: draft.sourceLabel,
        });
      }
      hasSavedRef.current = true;
    };
    persistResult();
  }, [result, draft]);

  useEffect(() => {
    if (!result) return;

    const label = result.selectedOption.label;
    const title = result.title;

    const category = detectCategory(title, label);
    if (!category && String(draft.sourceType ?? '') !== 'movies' && String(draft.sourceType ?? '') !== 'music' && String(draft.sourceType ?? '') !== 'books') return;

    setInfoLoading(true);
    fetchInfoCard(label, category ?? (String(draft.sourceType ?? '') === 'music' ? 'music' : String(draft.sourceType ?? '') === 'books' ? 'books' : 'show'), title, String(draft.sourceType ?? ''))
      .then((card) => setInfoCard(card))
      .finally(() => setInfoLoading(false));
  }, [result, draft.sourceType]);

  const onCopy = () => {
    if (!result) return;
    Clipboard.setString(result.selectedOption.label);
    setCopied(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTimeout(() => setCopied(false), 2000);
  };

  const leaveScreen = async (navigate: () => void) => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    try {
      await showDueInterstitial();
    } finally {
      navigate();
    }
  };

  const onSpinAgain = () => leaveScreen(() => { clearResult(); router.replace('/wheel/spin'); });
  const onCreateNew = () => leaveScreen(() => { resetDraft(); router.replace('/wheel/create'); });
  const onGoHome = () => leaveScreen(() => { clearResult(); router.replace('/home'); });
  const onOpenHistory = () => { router.push('/history'); };

  if (!result) {
    return (
      <AppScreen>
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconWrap}>
            <Ionicons name="alert-circle-outline" size={28} color={theme.colors.primary} />
          </View>
          <Text style={styles.emptyTitle}>{t('wheelResult.empty.title')}</Text>
          <Text style={styles.emptyText}>{t('wheelResult.empty.text')}</Text>
          <AppButton title={t('wheelResult.empty.goToSpin')} onPress={() => router.replace('/wheel/spin')} style={{ marginTop: theme.spacing.md }} />
        </View>
      </AppScreen>
    );
  }

  const look = getResultLook(result.selectedOption.label);

  return (
    <AppScreen>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: scrollBottomPadding }]} showsVerticalScrollIndicator={false}>
        {showConfetti && look.confetti && <Confetti />}

        <Animated.View style={[styles.heroCard, { transform: [{ scale: scaleAnim }], opacity: opacityAnim }]}>
          <View style={[styles.winnerBadge, look.accent ? { backgroundColor: look.accent } : null]}>
            <Ionicons name="trophy-outline" size={13} color={theme.colors.white} />
            <Text style={styles.winnerBadgeText}>{t('wheelResult.wheelHasDecided')}</Text>
          </View>

          <Text style={styles.resultTitle} numberOfLines={1}>{result.title}</Text>

          <View style={styles.resultPillWrap}>
            <PulseRing color={look.accent} />
            <View style={[styles.resultPill, look.accent ? { backgroundColor: look.accent } : null]}>
              <View style={[styles.resultPillInner, look.accent ? { backgroundColor: look.accent } : null]}>
                {look.emoji ? <Text style={styles.resultEmoji}>{look.emoji}</Text> : null}
                {look.text ? (
                  <Text style={[styles.resultValue, look.big && styles.resultValueBig]} numberOfLines={2} adjustsFontSizeToFit>
                    {look.text}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>

          <View style={styles.heroBottom}>
            <TouchableOpacity activeOpacity={0.8} style={[styles.copyBtn, copied && styles.copyBtnActive]} onPress={onCopy}>
              <Ionicons name={copied ? 'checkmark-outline' : 'copy-outline'} size={14} color={copied ? '#22C55E' : theme.colors.textMuted} />
              <Text style={[styles.copyBtnText, copied && styles.copyBtnTextActive]}>
                {copied ? t('wheelResult.copied') : t('wheelResult.copy')}
              </Text>
            </TouchableOpacity>

            <View style={styles.metaRow}>
              {saveHistoryEnabled && (
                <View style={styles.metaChip}>
                  <Ionicons name="bookmark-outline" size={12} color={theme.colors.primary} />
                  <Text style={styles.metaChipText}>{t('wheelResult.saved')}</Text>
                </View>
              )}
              <View style={styles.metaChip}>
                <Ionicons name="radio-button-on-outline" size={12} color={theme.colors.primary} />
                <Text style={styles.metaChipText}>{t('wheelResult.optsCount', { count: draft.options.filter(o => o.label.trim()).length })}</Text>
              </View>
            </View>
          </View>
        </Animated.View>

        {infoLoading && (
          <Animated.View style={[styles.infoCardSkeleton, { opacity: opacityAnim }]}>
            <View style={styles.skeletonHeader} />
            <View style={styles.skeletonLine} />
            <View style={[styles.skeletonLine, { width: '65%' }]} />
          </Animated.View>
        )}

        {!infoLoading && infoCard && (
          <InfoCardView card={infoCard} slideAnim={slideAnim} opacityAnim={opacityAnim} />
        )}

        {otherOptions.length > 0 && (
          <Animated.View style={[styles.othersCard, { opacity: opacityAnim, transform: [{ translateY: slideAnim }] }]}>
            <Text style={styles.othersTitle}>{t('wheelResult.otherOptionsTitle')}</Text>
            <View style={styles.othersChips}>
              {otherOptions.slice(0, 10).map((opt, index) => (
                <View key={`${opt}-${index}`} style={styles.otherChip}>
                  <Text style={styles.otherChipText} numberOfLines={1}>{opt}</Text>
                </View>
              ))}
              {otherOptions.length > 10 && (
                <View style={styles.otherChip}>
                  <Text style={styles.otherChipText}>{t('wheelResult.moreOptions', { count: otherOptions.length - 10 })}</Text>
                </View>
              )}
            </View>
          </Animated.View>
        )}

        <Animated.View style={[styles.actions, { opacity: opacityAnim, transform: [{ translateY: slideAnim }] }]}>
          <AppButton title={t('wheelResult.spinAgain')} onPress={onSpinAgain} />
          <View style={styles.secondaryActions}>
            <TouchableOpacity activeOpacity={0.85} style={styles.secondaryBtn} onPress={onOpenHistory}>
              <Ionicons name="time-outline" size={18} color={theme.colors.text} />
              <Text style={styles.secondaryBtnText}>{t('wheelResult.history')}</Text>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.85} style={styles.secondaryBtn} onPress={onCreateNew}>
              <Ionicons name="add-circle-outline" size={18} color={theme.colors.text} />
              <Text style={styles.secondaryBtnText}>{t('wheelResult.newWheel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.85} style={styles.secondaryBtn} onPress={onGoHome}>
              <Ionicons name="home-outline" size={18} color={theme.colors.text} />
              <Text style={styles.secondaryBtnText}>{t('wheelResult.home')}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </ScrollView>

      {adWaiting && (
        <View style={styles.adWaitOverlay}>
          <View style={styles.adWaitPill}>
            <ActivityIndicator size="small" color={theme.colors.white} />
            <Text style={styles.adWaitText}>{t('tokens.watchAd.loading')}</Text>
          </View>
        </View>
      )}
    </AppScreen>
  );
}

// styles kısmı: senin önceki result.tsx ile aynı (değiştirmedim)
const styles = StyleSheet.create({
  scroll: {
    flexGrow: 1,
    paddingTop: theme.spacing.lg,
    // paddingBottom dinamik olarak ScrollView prop'unda veriliyor (scrollBottomPadding)
  },

  heroCard: {
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: theme.radius.xxl,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    overflow: 'hidden',
    marginBottom: theme.spacing.md,
    ...theme.shadow.card,
  },
  winnerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: theme.radius.pill,
    marginBottom: theme.spacing.sm,
  },
  winnerBadgeText: {
    color: theme.colors.white,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  resultTitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: theme.spacing.md,
  },
  resultPillWrap: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  pulseRing: {
    position: 'absolute',
    width: '105%',
    aspectRatio: 1,
    borderRadius: 999,
    borderWidth: 2.5,
    borderColor: theme.colors.primary,
  },
  resultPill: {
    width: '100%',
    minHeight: 90,
    borderRadius: theme.radius.xxl,
    backgroundColor: theme.colors.primary,
    padding: 3,
    ...theme.shadow.card,
  },
  resultPillInner: {
    flex: 1,
    minHeight: 84,
    borderRadius: theme.radius.xl,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
  },
  resultValue: {
    color: theme.colors.white,
    fontSize: 30,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 36,
  },
  resultEmoji: {
    fontSize: 56,
    lineHeight: 68,
    textAlign: 'center',
    marginBottom: 2,
  },
  resultValueBig: {
    fontSize: 56,
    lineHeight: 64,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  heroBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: theme.spacing.xs,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  copyBtnActive: { borderColor: '#22C55E44', backgroundColor: '#22C55E11' },
  copyBtnText: { color: theme.colors.textMuted, fontSize: 12, fontWeight: '700' },
  copyBtnTextActive: { color: '#22C55E' },
  metaRow: { flexDirection: 'row', gap: theme.spacing.sm },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(91,124,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(91,124,255,0.22)',
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  metaChipText: { color: theme.colors.text, fontSize: 11, fontWeight: '700' },

  infoCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
    overflow: 'hidden',
    ...theme.shadow.card,
  },
  infoCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    paddingBottom: 0,
  },
  infoCardIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCardEyebrow: {
    color: theme.colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
  },
  infoCardBody: {
    flexDirection: 'row',
    padding: theme.spacing.md,
    gap: theme.spacing.md,
  },
  infoCardImage: {
    width: 80,
    height: 80,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surfaceAlt,
  },
  infoCardContent: { flex: 1, justifyContent: 'center' },
  infoCardTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.subheading,
    fontWeight: '800',
    marginBottom: theme.spacing.sm,
  },
  infoCardTags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  infoCardTag: {
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  infoCardTagText: { color: theme.colors.textMuted, fontSize: 11, fontWeight: '700' },
  infoCardDescWrap: {
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.md,
  },
  infoCardDesc: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    lineHeight: 20,
  },
  infoCardReadMore: {
    fontSize: theme.typography.caption,
    fontWeight: '800',
    marginTop: 6,
  },
  infoCardSourceLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 4,
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  infoCardSourceLinkText: {
    fontSize: 13,
    fontWeight: '800',
  },
  infoCardExtras: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    gap: 6,
  },
  infoCardExtraRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoCardExtraLabel: { color: theme.colors.textMuted, fontSize: 12, fontWeight: '600' },
  infoCardExtraValue: { color: theme.colors.text, fontSize: 12, fontWeight: '700' },

  infoCardSkeleton: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  skeletonHeader: {
    height: 14,
    width: '40%',
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: 6,
  },
  skeletonLine: {
    height: 12,
    width: '80%',
    backgroundColor: theme.colors.surfaceAlt,
    borderRadius: 6,
  },

  othersCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  othersTitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: theme.spacing.sm,
  },
  othersChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  otherChip: {
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
    maxWidth: 150,
  },
  otherChipText: { color: theme.colors.textMuted, fontSize: 12, fontWeight: '600' },

  actions: { gap: theme.spacing.sm },

  // Reklam yüklenirken (en fazla 2,5 sn) ekranı kilitleyip "yükleniyor" gösterir.
  adWaitOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(7,11,56,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  adWaitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  adWaitText: { color: theme.colors.text, fontSize: 13, fontWeight: '700' },
  secondaryActions: { flexDirection: 'row', gap: theme.spacing.sm, marginTop: theme.spacing.sm },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.xl,
    paddingVertical: theme.spacing.md,
    ...theme.shadow.card,
  },
  secondaryBtnText: { color: theme.colors.text, fontSize: 12, fontWeight: '700' },

  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: theme.spacing.lg },
  emptyIconWrap: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: 'rgba(91,124,255,0.12)',
    borderWidth: 1, borderColor: 'rgba(91,124,255,0.22)',
    alignItems: 'center', justifyContent: 'center', marginBottom: theme.spacing.md,
  },
  emptyTitle: { color: theme.colors.text, fontSize: theme.typography.heading, fontWeight: '800', marginBottom: theme.spacing.sm, textAlign: 'center' },
  emptyText: { color: theme.colors.textMuted, fontSize: theme.typography.body, textAlign: 'center', lineHeight: 22 },
});