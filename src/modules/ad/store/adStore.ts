import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'decispin_tokens';
const REMOVE_ADS_KEY = 'decispin_remove_ads';
const SPIN_COUNT_KEY = 'decispin_spin_count';
const FIRST_AD_SHOWN_KEY = 'decispin_first_interstitial_shown';

const INITIAL_TOKENS = 5;
export const REWARDED_TOKEN_AMOUNT = 2; // "Reklam izle +N token" butonlarındaki N
// Rewarded reklam bu token sayısına (dahil) düşünce önceden yüklenir: "token az" kartı (< 3)
// görünmeden bir adım önce (4) hazırlık başlar.
export const REWARDED_PRELOAD_TOKEN_THRESHOLD = 4;

const FIRST_AD_SPIN_THRESHOLD = 2; // yeni kullanıcı: 2. spinde ilk reklam
const SPIN_THRESHOLD = 3; // ilk reklamdan sonra: her 3 spinde 1 reklam (5, 8, 11...)
const TOURNAMENT_AD_THRESHOLD = 2; // 2 turnuvada bir reklam
const MIN_AD_GAP_MS = 60000; // GÖSTERİLEN son reklamdan sonraki 60 sn içinde yeni reklam çıkmasın
const FAILED_REQUEST_GAP_MS = 30000; // başarısız denemeden sonra yeni reklam İSTEĞİ için bekleme
const MIN_APP_OPEN_GAP_MS = 4 * 60 * 60 * 1000; // App Open reklamların 4 saatlik geçerlilik süresiyle uyumlu

// Hiç reklam gösterilmediyse (0) veya son reklamdan verilen süre geçtiyse true.
// lastInterstitialAt sadece bellekte tutulur: her oturumun İLK reklamı 60 sn kuralından muaftır.
const cooldownPassed = (lastShownAt: number, gapMs: number) =>
    lastShownAt === 0 || Date.now() - lastShownAt >= gapMs;

type AdStore = {
    tokens: number;
    spinCount: number;
    firstInterstitialShown: boolean;
    tournamentFinishCount: number;
    lastInterstitialAt: number;
    lastInterstitialFailedAt: number;
    adsRemoved: boolean;
    /**
     * Satın alma durumu (RevenueCat entitlement) sorgulandı mı? false iken reklam İSTEĞİ atılmaz:
     * aksi halde reklamı kaldıran kullanıcılara da açılışta boşuna istek gider.
     */
    entitlementReady: boolean;
    /**
     * Google Mobile Ads SDK başlatıldı mı (mobileAds().initialize())? false iken reklam İSTEĞİ atılmaz.
     */
    adsSdkReady: boolean;
    pendingInterstitial: boolean;

    // App Open ad state
    appOpenAdArmed: boolean;
    lastAppOpenAdAt: number;
    appOpenSuppressedUntil: number;

    hydrated: boolean;
    hydrate: () => Promise<void>;
    setEntitlementReady: () => void;
    setAdsSdkReady: () => void;
    /** Reklam İSTEĞİ atmaya izin var mı? (hydrate bitti + satın alma durumu belli + SDK hazır + reklam kaldırılmadı) */
    canRequestAds: () => boolean;
    /** Rewarded reklamı önceden yüklemeye değer mi? (token <= 4 ve istek atılabilir) */
    wantsRewardedPreload: () => boolean;

    // Interstitial
    isInterstitialDue: () => boolean;
    canShowInterstitial: () => boolean;
    shouldRequestInterstitial: () => boolean;
    recordSpin: () => boolean;
    recordInterstitialShown: () => void;
    recordInterstitialAttemptFailed: () => void;
    queuePendingInterstitial: () => void;
    consumePendingInterstitial: () => boolean;

    recordTournamentFinished: () => boolean;
    recordTournamentInterstitialShown: () => void;
    /** Turnuva reklamı gösterilebilir mi? (sayaç eşikte + spin reklamıyla ORTAK 60 sn kuralı + başarısızlık beklemesi) */
    canShowTournamentInterstitial: () => boolean;
    /** Şampiyon ekranı açıldığında: çıkışta reklam çıkacaksa önceden yüklemeye değer mi? */
    shouldPreloadTournamentInterstitial: () => boolean;

    // Tokens
    canUseAI: () => boolean;
    spendToken: () => void;
    spendTokens: (amount: number) => boolean;
    earnTokens: () => void;
    addTokens: (amount: number) => void;
    setAdsRemoved: (value: boolean) => void;

    // App Open ad actions
    armAppOpenAd: () => void;
    wantsAppOpenAd: () => boolean;
    canShowAppOpenAd: () => boolean;
    suppressAppOpenAd: (ms: number) => void;
    recordAppOpenAdShown: () => void;
};

export const useAdStore = create<AdStore>((set, get) => ({
    tokens: INITIAL_TOKENS,
    spinCount: 0,
    firstInterstitialShown: false,
    tournamentFinishCount: 0,
    lastInterstitialAt: 0,
    lastInterstitialFailedAt: 0,
    adsRemoved: false,
    entitlementReady: false,
    adsSdkReady: false,
    pendingInterstitial: false,

    appOpenAdArmed: false,
    lastAppOpenAdAt: 0,
    appOpenSuppressedUntil: 0,

    hydrated: false,

    hydrate: async () => {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        const tokens = stored !== null ? parseInt(stored) : INITIAL_TOKENS;
        const adsRemoved = (await AsyncStorage.getItem(REMOVE_ADS_KEY)) === 'true';
        const storedSpinCount = parseInt((await AsyncStorage.getItem(SPIN_COUNT_KEY)) ?? '0', 10);
        const spinCount = Number.isFinite(storedSpinCount) ? storedSpinCount : 0;
        const firstInterstitialShown = (await AsyncStorage.getItem(FIRST_AD_SHOWN_KEY)) === 'true';
        set({ tokens, adsRemoved, spinCount, firstInterstitialShown, hydrated: true });
    },

    setEntitlementReady: () => {
        if (!get().entitlementReady) set({ entitlementReady: true });
    },

    setAdsSdkReady: () => {
        if (!get().adsSdkReady) set({ adsSdkReady: true });
    },

    canRequestAds: () => {
        const s = get();
        return s.hydrated && s.entitlementReady && s.adsSdkReady && !s.adsRemoved;
    },

    wantsRewardedPreload: () => {
        return get().canRequestAds() && get().tokens <= REWARDED_PRELOAD_TOKEN_THRESHOLD;
    },

    // ── Interstitial ────────────────────────────────────────────────────────

    // Sıra geldi mi? İlk reklam 2. spinde, sonrası her 3 spinde bir.
    // Reklam GÖSTERİLENE kadar sayaç sıfırlanmaz: gösterilemezse hak kaybolmaz,
    // bir sonraki fırsatta (sonuç ekranından çıkış) tekrar denenir.
    isInterstitialDue: () => {
        if (get().adsRemoved) return false;
        const threshold = get().firstInterstitialShown ? SPIN_THRESHOLD : FIRST_AD_SPIN_THRESHOLD;
        return get().spinCount >= threshold;
    },

    // Sıra gelmiş VE son gösterilen reklamdan 60 sn geçmiş mi?
    canShowInterstitial: () => {
        return get().isInterstitialDue() && cooldownPassed(get().lastInterstitialAt, MIN_AD_GAP_MS);
    },

    // Yeni bir reklam İSTEĞİ atmak uygun mu? (başarısız denemeden hemen sonra
    // art arda istek atıp AdMob request/impression oranını bozmamak için)
    shouldRequestInterstitial: () => {
        return get().canShowInterstitial() && cooldownPassed(get().lastInterstitialFailedAt, FAILED_REQUEST_GAP_MS);
    },

    // Her spin bittiğinde çağrılır. true dönerse reklam yüklenmeye başlanmalı.
    recordSpin: () => {
        if (get().adsRemoved) return false;
        const newCount = get().spinCount + 1;
        set({ spinCount: newCount });
        AsyncStorage.setItem(SPIN_COUNT_KEY, String(newCount));
        return get().shouldRequestInterstitial();
    },

    recordInterstitialShown: () => {
        set({
            spinCount: 0,
            firstInterstitialShown: true,
            pendingInterstitial: false,
            lastInterstitialAt: Date.now(),
        });
        AsyncStorage.setItem(SPIN_COUNT_KEY, '0');
        AsyncStorage.setItem(FIRST_AD_SHOWN_KEY, 'true');
    },

    // Reklam istendi ama gösterilemedi (yüklenemedi / ERROR / show() reddedildi).
    // Sayaç sıfırlanmaz (hak kaybolmaz) ve 60 sn kuralı BAŞLAMAZ; sadece yeni
    // istek atmak kısa süre bekletilir. Hazır bir reklam varsa yine hemen gösterilir.
    recordInterstitialAttemptFailed: () => {
        set({ lastInterstitialFailedAt: Date.now() });
    },

    // Spin ekranı reklamın yüklenmeye başlaması gerektiğini bildirir;
    // sonuç ekranı mount olunca bayrağı tüketip reklamı önceden yükler.
    queuePendingInterstitial: () => {
        set({ pendingInterstitial: true });
    },

    consumePendingInterstitial: () => {
        const shouldLoad = get().pendingInterstitial;
        if (shouldLoad) set({ pendingInterstitial: false });
        return shouldLoad;
    },

    // ── Turnuva ─────────────────────────────────────────────────────────────

    // Bir turnuva bittiğinde (şampiyon belirlendiğinde) çağrılır.
    // Sayaç eşiğe ulaştıysa true döner — reklam gösterilmeli demektir.
    recordTournamentFinished: () => {
        if (get().adsRemoved) return false;
        const newCount = get().tournamentFinishCount + 1;
        set({ tournamentFinishCount: newCount });
        return newCount >= TOURNAMENT_AD_THRESHOLD;
    },

    // Turnuva reklamı GÖSTERİLDİ: turnuva sayacını sıfırla ve ORTAK 60 sn kuralını başlat
    // (hemen ardından spin reklamı çıkmasın). Spin sayacına dokunmaz.
    recordTournamentInterstitialShown: () => {
        set({ tournamentFinishCount: 0, lastInterstitialAt: Date.now() });
    },

    // recordTournamentFinished() çağrıldıktan SONRA kullanılır (sayaç güncel).
    // Sayaç eşiğe ulaştıysa bile son reklamdan 60 sn geçmediyse gösterilmez;
    // sayaç sıfırlanmadığı için hak kaybolmaz, bir sonraki turnuvada tekrar denenir.
    canShowTournamentInterstitial: () => {
        if (get().adsRemoved) return false;
        return (
            get().tournamentFinishCount >= TOURNAMENT_AD_THRESHOLD &&
            cooldownPassed(get().lastInterstitialAt, MIN_AD_GAP_MS) &&
            cooldownPassed(get().lastInterstitialFailedAt, FAILED_REQUEST_GAP_MS)
        );
    },

    // Şampiyon ekranı açıldığında (turnuva henüz sayılmadı): bu turnuva sayılınca eşik dolacak mı?
    shouldPreloadTournamentInterstitial: () => {
        if (get().adsRemoved) return false;
        return (
            get().tournamentFinishCount + 1 >= TOURNAMENT_AD_THRESHOLD &&
            cooldownPassed(get().lastInterstitialAt, MIN_AD_GAP_MS) &&
            cooldownPassed(get().lastInterstitialFailedAt, FAILED_REQUEST_GAP_MS)
        );
    },

    // ── Token ───────────────────────────────────────────────────────────────

    canUseAI: () => get().tokens >= 1,

    spendToken: () => {
        const newTokens = Math.max(0, get().tokens - 1);
        set({ tokens: newTokens });
        AsyncStorage.setItem(STORAGE_KEY, String(newTokens));
    },

    // Mağaza harcamaları (tema vb.). Yeterli token yoksa hiçbir şey yapmaz ve false döner.
    spendTokens: (amount: number) => {
        if (amount <= 0) return true;
        if (get().tokens < amount) return false;
        const newTokens = get().tokens - amount;
        set({ tokens: newTokens });
        AsyncStorage.setItem(STORAGE_KEY, String(newTokens));
        return true;
    },

    // Rewarded reklam ödülü
    earnTokens: () => {
        const newTokens = get().tokens + REWARDED_TOKEN_AMOUNT;
        set({ tokens: newTokens });
        AsyncStorage.setItem(STORAGE_KEY, String(newTokens));
    },

    addTokens: (amount: number) => {
        const newTokens = get().tokens + amount;
        set({ tokens: newTokens });
        AsyncStorage.setItem(STORAGE_KEY, String(newTokens));
    },

    setAdsRemoved: (value: boolean) => {
        set({ adsRemoved: value });
        AsyncStorage.setItem(REMOVE_ADS_KEY, String(value));
    },

    // ── App Open ────────────────────────────────────────────────────────────

    // Kullanıcı uygulama içinde en az bir kez anlamlı bir aksiyon yaptığında
    // (örn. ilk spin) çağrılır. Cold start'ta App Open reklamı hiç gösterme,
    // sadece bir sonraki foreground dönüşünde göster.
    armAppOpenAd: () => {
        if (get().appOpenAdArmed) return;
        set({ appOpenAdArmed: true });
    },

    // Reklam YÜKLEMEYE değer mi? (gösterilebilir durumda olabilir: reklam kaldırılmamış,
    // kullanıcı silahlanmış, cooldown geçmiş). Geçici bastırma burada dikkate alınmaz.
    wantsAppOpenAd: () => {
        if (!get().canRequestAds()) return false;
        if (!get().appOpenAdArmed) return false;
        return cooldownPassed(get().lastAppOpenAdAt, MIN_APP_OPEN_GAP_MS);
    },

    // Şu an GÖSTERİLEBİLİR mi? (interstitial/rewarded/satın alma dönüşünde değil)
    canShowAppOpenAd: () => {
        if (!get().wantsAppOpenAd()) return false;
        return Date.now() >= get().appOpenSuppressedUntil;
    },

    // Tam ekran reklam veya satın alma ekranı sonrası App Open reklamı geçici bastır.
    suppressAppOpenAd: (ms: number) => {
        set({ appOpenSuppressedUntil: Date.now() + ms });
    },

    recordAppOpenAdShown: () => {
        set({ lastAppOpenAdAt: Date.now() });
    },
}));