import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, TouchableOpacity, View, Image, Animated, Dimensions } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import ConfettiCannon from 'react-native-confetti-cannon';
import AppScreen from '@/components/layout/AppScreen';
import { theme } from '@/theme';
import { useTournamentStore, useCurrentPair } from '@/modules/tournament/store/tournamentStore';
import { useAdStore } from '@/modules/ad/store/adStore';
import { useInterstitialAd } from '@/modules/ad/hooks/useAds';
import { playSound } from '@/services/sound/soundManager';

// Pool büyüklüğüne göre anlamlı tur ismi üretir.
// (Bracket her zaman 2'nin kuvveti olduğu için pool.length ile net eşleşir.)
function getRoundName(poolSize: number, t: TFunction): string {
  if (poolSize === 2) return t('tournamentPlay.roundNames.final');
  if (poolSize === 4) return t('tournamentPlay.roundNames.semiFinal');
  if (poolSize === 8) return t('tournamentPlay.roundNames.quarterFinal');
  return t('tournamentPlay.roundNames.topN', { count: poolSize });
}

export default function TournamentPlayScreen() {
  const { t } = useTranslation();
  const champion = useTournamentStore((s) => s.champion);
  const categoryTitle = useTournamentStore((s) => s.categoryTitle);
  const pool = useTournamentStore((s) => s.pool);
  const currentPairIndex = useTournamentStore((s) => s.currentPairIndex);
  const pickWinner = useTournamentStore((s) => s.pickWinner);
  const reset = useTournamentStore((s) => s.reset);
  const pair = useCurrentPair();

  const { show: showInterstitial, load: loadInterstitial, isReady: isInterstitialReady } = useInterstitialAd();
  const recordTournamentFinished = useAdStore((s) => s.recordTournamentFinished);
  const recordTournamentInterstitialShown = useAdStore((s) => s.recordTournamentInterstitialShown);
  const leavingRef = useRef(false);

  // Şampiyon ekranı açılınca, çıkışta reklam çıkacaksa önceden yükle (butona basınca
  // kullanıcı beklemesin). Sıra gelmediyse / 60 sn dolmadıysa hiç istek atılmaz.
  useEffect(() => {
    if (champion && useAdStore.getState().shouldPreloadTournamentInterstitial()) {
      loadInterstitial();
    }
  }, [!!champion]);

  const roundName = getRoundName(pool.length, t);

  // ── Tur değişince oynayan "yeni tur" animasyonu ─────────────────
  // Başlangıç değeri 1 — ilk render'da yazı görünmez olmasın diye.
  // Sadece tur GERÇEKTEN değiştiğinde 0'a düşüp tekrar 1'e "pop" ediyor.
  const roundAnim = useRef(new Animated.Value(1)).current;
  const prevRoundName = useRef(roundName);

  // ── Şampiyon ekranı giriş animasyonu (pop + fade) + konfeti ─────
  // Sadece şampiyon belirlendiğinde bir kere tetiklenir.
  const championScale = useRef(new Animated.Value(0.6)).current;
  const championOpacity = useRef(new Animated.Value(0)).current;
  const hasAnimatedChampion = useRef(false);
  const screenWidth = Dimensions.get('window').width;

  useEffect(() => {
    if (champion && !hasAnimatedChampion.current) {
      hasAnimatedChampion.current = true;

      championScale.setValue(0.6);
      championOpacity.setValue(0);
      playSound('win');

      Animated.parallel([
        Animated.spring(championScale, {
          toValue: 1,
          useNativeDriver: true,
          friction: 6,
          tension: 50,
        }),
        Animated.timing(championOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    }

    if (!champion) {
      // Turnuva sıfırlanıp yeniden oynanırsa animasyon tekrar oynasın.
      hasAnimatedChampion.current = false;
    }
  }, [champion]);

  useEffect(() => {
    if (prevRoundName.current !== roundName) {
      prevRoundName.current = roundName;

      roundAnim.setValue(0);
      Animated.spring(roundAnim, {
        toValue: 1,
        useNativeDriver: true,
        friction: 6,
        tension: 60,
      }).start();
    }
  }, [roundName]);

  // Şampiyon ekranından çıkarken (kullanıcı butona basınca): 2 turnuvada bir reklam.
  // Reklam varsa önce o gösterilir, kapanınca ekran değişir — turnuva bittiği anda
  // kullanıcının önüne aniden reklam çıkmaz.
  // Turnuva reklamı spin reklamıyla ORTAK 60 sn kuralına bağlıdır (adStore.canShowTournamentInterstitial):
  // son reklamdan 60 sn geçmediyse bu turnuvada reklam atlanır ve hak bir sonraki turnuvaya kalır.
  // Reklam hazır değilse en fazla TOURNAMENT_LEAVE_MAX_WAIT_MS beklenir (result ekranıyla aynı);
  // gösterilemezse sayaç SIFIRLANMAZ (hak kaybolmaz), kullanıcı geçirilir.
  const TOURNAMENT_LEAVE_MAX_WAIT_MS = 2500;
  const finishExit = () => {
    reset();
    router.back();
  };

  const handleExit = () => {
    if (!champion) {
      finishExit();
      return;
    }
    if (leavingRef.current) return; // çift dokunuş
    leavingRef.current = true;

    recordTournamentFinished();
    if (!useAdStore.getState().canShowTournamentInterstitial()) {
      finishExit();
      return;
    }

    const ready = isInterstitialReady();
    showInterstitial({ maxWaitMs: ready ? 0 : TOURNAMENT_LEAVE_MAX_WAIT_MS })
      .then((wasShown) => {
        if (wasShown) {
          recordTournamentInterstitialShown();
        } else {
          useAdStore.getState().recordInterstitialAttemptFailed();
        }
      })
      .catch(() => {
        useAdStore.getState().recordInterstitialAttemptFailed();
      })
      .finally(finishExit);
  };

  // ── Şampiyon ekranı ──────────────────────────────────────────
  if (champion) {
    return (
      <AppScreen>
        <ConfettiCannon
          count={80}
          origin={{ x: screenWidth / 2, y: 0 }}
          autoStart
          fadeOut
          fallSpeed={2500}
        />
        <Animated.View
          style={[
            styles.championWrap,
            { opacity: championOpacity, transform: [{ scale: championScale }] },
          ]}
        >
          <Text style={styles.championLabel}>{t('tournamentPlay.championLabel')}</Text>

          {champion.item.image ? (
            <Image
              source={{ uri: champion.item.image }}
              style={styles.championImage}
              resizeMode={champion.item.id.startsWith('game-') ? 'contain' : 'cover'}
            />
          ) : null}

          <Text style={styles.championName}>{champion.item.name}</Text>
          <Text style={styles.championMeta}>{champion.categoryTitle}</Text>

          <TouchableOpacity style={styles.primaryButton} activeOpacity={0.9} onPress={handleExit}>
            <Text style={styles.primaryButtonText}>{t('tournamentPlay.backToTournaments')}</Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </TouchableOpacity>
        </Animated.View>
      </AppScreen>
    );
  }

  // ── Eşleşme yoksa (state kaybolmuşsa) güvenli çıkış ───────────
  if (!pair) {
    return (
      <AppScreen>
        <View style={styles.championWrap}>
          <Text style={styles.championName}>{t('tournamentPlay.notFound')}</Text>
          <TouchableOpacity style={styles.primaryButton} activeOpacity={0.9} onPress={handleExit}>
            <Text style={styles.primaryButtonText}>{t('tournamentPlay.goBack')}</Text>
          </TouchableOpacity>
        </View>
      </AppScreen>
    );
  }

  const [left, right] = pair;
  const matchNumber = currentPairIndex / 2 + 1;
  const totalMatches = pool.length / 2;

  const roundScale = roundAnim.interpolate({
    inputRange: [0, 0.6, 1],
    outputRange: [0.7, 1.1, 1],
  });

  return (
    <AppScreen>
      {/* Üstteki kapatma butonu — konumu değişmedi */}
      <View style={styles.topRow}>
        <TouchableOpacity onPress={handleExit} hitSlop={12}>
          <Ionicons name="close" size={24} color={theme.colors.textMuted} />
        </TouchableOpacity>
        <View style={{ width: 24 }} />
      </View>

      {/* ── Başlık kartı: "TURNUVA" + tur adı + eşleşme sayacı ── */}
      <View style={styles.headerCard}>
        <View style={styles.headerTitleRow}>
          <Text style={styles.trophyIcon}>🏆</Text>
          <Text style={styles.appLabel}>{t('tournamentPlay.appLabel')}</Text>
        </View>

        <View style={styles.roundBadge}>
          <View style={styles.roundBadgeDot} />
          <Animated.Text
            style={[styles.roundName, { transform: [{ scale: roundScale }] }]}
          >
            {roundName.toUpperCase()}
          </Animated.Text>
          <View style={styles.roundBadgeDot} />
        </View>

        <View style={styles.matchPill}>
          <Text style={styles.matchLabel}>
            {t('tournamentPlay.matchLabel', { number: matchNumber })}{' '}
            <Text style={styles.matchLabelMuted}>{t('tournamentPlay.matchLabelMuted', { total: totalMatches })}</Text>
          </Text>
        </View>
      </View>

      {/* flex:1 + justifyContent:'center' → kategori başlığı + poster satırı BİRLİKTE,
          tek blok olarak, kalan boşlukta ortalanır. Kategori başlığı artık posterlere
          bitişik — aralarında büyük boşluk yok. */}
      <View style={styles.pairSection}>
        <View style={styles.categoryPill}>
          <Ionicons name="film-outline" size={18} color={theme.colors.primary} />
          <Text style={styles.categoryLabel}>{categoryTitle}</Text>
        </View>

        <View style={styles.pairRow}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.optionCard}
            onPress={() => pickWinner(left)}
          >
            {left.image ? (
              <Image
                source={{ uri: left.image }}
                style={styles.optionImage}
                resizeMode={left.id.startsWith('game-') ? 'contain' : 'cover'}
              />
            ) : null}
            <Text style={styles.optionName} numberOfLines={2}>
              {left.name}
            </Text>
          </TouchableOpacity>

          <View style={styles.vsWrap}>
            <Text style={styles.vsLabel}>VS</Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.optionCard}
            onPress={() => pickWinner(right)}
          >
            {right.image ? (
              <Image
                source={{ uri: right.image }}
                style={styles.optionImage}
                resizeMode={right.id.startsWith('game-') ? 'contain' : 'cover'}
              />
            ) : null}
            <Text style={styles.optionName} numberOfLines={2}>
              {right.name}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: theme.spacing.sm,
  },
  headerCard: {
    alignItems: 'center',
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.xxl,
    paddingTop: theme.spacing.xl,
    paddingBottom: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
    marginTop: theme.spacing.xl,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: theme.spacing.md,
  },
  trophyIcon: {
    fontSize: 20,
  },
  appLabel: {
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 2,
  },
  roundBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: theme.spacing.sm,
  },
  roundBadgeDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
    backgroundColor: theme.colors.primary,
  },
  roundName: {
    color: theme.colors.text,
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: 2,
  },
  matchPill: {
    backgroundColor: 'rgba(91,124,255,0.14)',
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 6,
  },
  matchLabel: {
    color: theme.colors.primary,
    fontSize: theme.typography.caption,
    fontWeight: '800',
  },
  matchLabelMuted: {
    color: theme.colors.textMuted,
    fontWeight: '700',
  },
  // Kalan tüm dikey alanı kaplar; içindeki kategori etiketi + poster satırı
  // birlikte, tek bir blok olarak ortalanır.
  pairSection: {
    flex: 1,
    justifyContent: 'center',
  },
  // Kategori başlığı artık düz metin değil — küçük bir "rozet" (pill) içinde,
  // ikonlu, posterlere bitişik. Daha modern/cool görünüm için.
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 8,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 12,
    marginBottom: theme.spacing.lg,
  },
  categoryLabel: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  pairRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  optionCard: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.xl,
    overflow: 'hidden',
    ...theme.shadow.card,
  },
  optionImage: {
    width: '100%',
    aspectRatio: 2 / 3, // dikey poster oranı
    backgroundColor: theme.colors.surfaceAlt,
  },
  optionName: {
    color: theme.colors.text,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    padding: theme.spacing.sm,
  },
  vsWrap: {
    width: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 120,
  },
  vsLabel: {
    color: theme.colors.textMuted,
    fontSize: 13,
    fontWeight: '900',
  },
  championWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  championLabel: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.subheading,
    fontWeight: '700',
    marginBottom: theme.spacing.lg,
  },
  championImage: {
    width: 220,
    height: 320,
    borderRadius: theme.radius.xl,
    marginBottom: theme.spacing.lg,
    backgroundColor: theme.colors.surfaceAlt,
  },
  championName: {
    color: theme.colors.text,
    fontSize: 24,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 6,
  },
  championMeta: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    marginBottom: theme.spacing.xl,
  },
  primaryButton: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.lg,
    minHeight: 50,
    paddingHorizontal: theme.spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonText: {
    color: theme.colors.white,
    fontSize: theme.typography.body,
    fontWeight: '800',
  },
});