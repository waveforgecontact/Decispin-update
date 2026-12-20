import { useEffect, useSyncExternalStore } from 'react';
import {
    InterstitialAd,
    RewardedAd,
    AdEventType,
    RewardedAdEventType,
    TestIds,
} from 'react-native-google-mobile-ads';
import { useAdStore } from '@/modules/ad/store/adStore';
import { adStat } from '@/modules/ad/utils/adStats';
import type { AdFormat } from '@/modules/ad/utils/adStats';

const IS_DEV = __DEV__;

const INTERSTITIAL_ID = IS_DEV
    ? TestIds.INTERSTITIAL
    : 'ca-app-pub-4166860490841357/1812015977';

const REWARDED_ID = IS_DEV
    ? TestIds.REWARDED
    : 'ca-app-pub-4166860490841357/7850906176';

const RETRY_DELAY_MS = 5000;
const MAX_RETRIES = 2; // no-fill durumunda sürekli istek atma
const LOAD_WAIT_MS = 15000;
const AD_EXPIRY_MS = 50 * 60 * 1000; // yüklenen reklam 1 saat sonra geçersiz olur; 50 dk sonrasını bayat say
const APP_OPEN_SUPPRESS_BEFORE_SHOW_MS = 10 * 60 * 1000; // tam ekran reklam açıkken
const APP_OPEN_SUPPRESS_AFTER_CLOSE_MS = 60 * 1000; // kapandıktan sonra

type AdLike = {
    load: () => void;
    show: () => Promise<void>;
    addAdEventListener: (type: any, listener: (payload?: any) => void) => () => void;
};

export type ShowAdOptions = {
    /** Reklam hazır değilse yüklenmesi için en fazla ne kadar beklenecek (ms). 0 = hiç bekleme. */
    maxWaitMs?: number;
    /** true dönerse beklemeyi bırakır ve reklamı göstermeden false döner (ör. kullanıcı ekrandan çıktı). */
    shouldAbort?: () => boolean;
    /**
     * Reklam hazır olduktan sonra, göstermeden önce beklenecek ara (ms). Kullanıcının dokunuşunun
     * bitmesine zaman tanır; yanlışlıkla reklama dokunma riskini azaltır. Varsayılan 0 (ara yok).
     */
    preShowDelayMs?: number;
};

export type AdStatus = 'idle' | 'loading' | 'ready';

type FullScreenConfig = {
    name: AdFormat;
    create: () => AdLike;
    loadedEvent: any;
    rewardEvent: any | null;
    /**
     * Kapanışta / gösterim hatasında otomatik yeniden yükleme istenip istenmediği.
     * Tanımsızsa (veya false dönerse) reklam sadece show() / load() çağrılırsa yüklenir.
     */
    wantsPreload?: () => boolean;
};

const INTERSTITIAL_CONFIG: FullScreenConfig = {
    name: 'interstitial',
    create: () => InterstitialAd.createForAdRequest(INTERSTITIAL_ID) as unknown as AdLike,
    loadedEvent: AdEventType.LOADED,
    rewardEvent: null,
    // Interstitial her açılışta değil, sadece gösterileceği zaman yüklenir (load()).
    // Gösterim HATASINDA (discard sonrası) sadece sıra gelmişse ve istek uygunsa yeniden yüklenir.
    wantsPreload: () => useAdStore.getState().shouldRequestInterstitial(),
};

const REWARDED_CONFIG: FullScreenConfig = {
    name: 'rewarded',
    create: () => RewardedAd.createForAdRequest(REWARDED_ID) as unknown as AdLike,
    loadedEvent: RewardedAdEventType.LOADED,
    rewardEvent: RewardedAdEventType.EARNED_REWARD,
    // Rewarded açılışta ve kapanışta körü körüne yüklenmez. Sadece token az iken (<= 4) önceden
    // yüklenir (useRewardedPreloadPolicy) veya token ekranı açılınca / butona basılınca istenir.
    wantsPreload: () => useAdStore.getState().wantsRewardedPreload(),
};

/**
 * Her reklam birimi için TEK bir denetleyici (modül seviyesinde).
 * Eskiden her ekranda ayrı hook örneği vardı: aynı ad unit'e eşzamanlı birden fazla
 * istek atılıyor ve ekrandan çıkılınca yüklenmiş reklam gösterilmeden çöpe gidiyordu.
 * Artık yüklü reklam ekranlar arasında korunur.
 */
class FullScreenAdController {
    private readonly config: FullScreenConfig;
    private ad: AdLike | null = null;
    private loaded = false;
    private loading = false;
    private loadedAt = 0;
    private showing = false; // reklam şu an ekranda
    private showRequested = false; // show() çağrısı sürüyor (eşzamanlı çift show'u engeller)
    private retryCount = 0;
    private retryTimer: ReturnType<typeof setTimeout> | null = null;
    private unsubs: (() => void)[] = [];
    private listeners = new Set<() => void>();

    constructor(config: FullScreenConfig) {
        this.config = config;
    }

    private emit() {
        this.listeners.forEach((fn) => fn());
    }

    /** UI için durum aboneliği (useSyncExternalStore). */
    subscribe = (listener: () => void) => {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };

    /** 'ready': gösterilmeye hazır, 'loading': yükleniyor / yeniden denenecek, 'idle': istek yok. */
    getStatus = (): AdStatus => {
        if (!useAdStore.getState().adsRemoved && this.isFresh()) return 'ready';
        if (this.loading || this.retryTimer !== null) return 'loading';
        return 'idle';
    };

    private clearRetryTimer() {
        if (this.retryTimer) {
            clearTimeout(this.retryTimer);
            this.retryTimer = null;
        }
    }

    private clearListeners() {
        this.unsubs.forEach((fn) => fn());
        this.unsubs = [];
    }

    private canRequest() {
        // hydrate bitmeden ve satın alma durumu (reklam kaldırıldı mı?) belli olmadan istek atma.
        return useAdStore.getState().canRequestAds();
    }

    private isFresh() {
        return this.loaded && Date.now() - this.loadedAt < AD_EXPIRY_MS;
    }

    private discard() {
        this.clearRetryTimer();
        this.clearListeners();
        this.ad = null;
        this.loaded = false;
        this.loading = false;
        this.emit();
    }

    private requestLoad() {
        if (!this.canRequest()) return;
        if (this.loading || this.showing) return;
        if (this.isFresh()) return;

        this.clearRetryTimer();
        this.clearListeners();

        const ad = this.config.create();
        this.ad = ad;
        this.loaded = false;
        this.loading = true;
        this.emit();

        const unsubLoaded = ad.addAdEventListener(this.config.loadedEvent, () => {
            this.loaded = true;
            this.loading = false;
            this.loadedAt = Date.now();
            this.retryCount = 0;
            adStat(this.config.name, 'LOADED');
            this.emit();
        });

        const unsubError = ad.addAdEventListener(AdEventType.ERROR, (e?: any) => {
            this.loaded = false;
            this.loading = false;
            // Gösterim sırasındaki hata show() dinleyicisinde (phase=show) loglanır.
            if (!this.showing) {
                adStat(this.config.name, 'ERROR', `phase=load retry=${this.retryCount}/${MAX_RETRIES} msg=${(e && (e.message || e.code)) ? String(e.message || e.code) : 'unknown'}`);
            }
            if (this.showing || this.retryCount >= MAX_RETRIES) {
                this.emit();
                return;
            }

            const delay = RETRY_DELAY_MS * Math.pow(2, this.retryCount);
            this.retryCount += 1;
            this.retryTimer = setTimeout(() => {
                this.retryTimer = null;
                this.requestLoad();
            }, delay);
            this.emit();
        });

        this.unsubs.push(unsubLoaded, unsubError);
        adStat(this.config.name, 'REQUESTED');
        ad.load();
    }

    /** Dışarıya açılan yükleme: retry sayacını sıfırlar. Zaten yükleniyorsa / hazırsa etkisizdir. */
    load = () => {
        this.retryCount = 0;
        this.requestLoad();
    };

    /** Politika "yüklemek istiyorum" diyorsa yükler (kapanış / hata sonrası çağrılır). */
    maybePreload = () => {
        if (this.config.wantsPreload?.()) this.load();
    };

    /** Gösterilmeye hazır, süresi dolmamış bir reklam var mı? */
    isReady = () => !useAdStore.getState().adsRemoved && this.isFresh();

    private pollUntil(
        condition: () => boolean,
        timeoutMs: number,
        giveUp: () => boolean
    ): Promise<boolean> {
        return new Promise((resolve) => {
            if (condition()) {
                resolve(true);
                return;
            }
            const interval = setInterval(() => {
                if (condition()) {
                    clearInterval(interval);
                    clearTimeout(timer);
                    resolve(true);
                } else if (giveUp()) {
                    // yükleme hatası + retry hakkı bitti: boşuna bekletme
                    clearInterval(interval);
                    clearTimeout(timer);
                    resolve(false);
                }
            }, 200);
            const timer = setTimeout(() => {
                clearInterval(interval);
                resolve(false);
            }, timeoutMs);
        });
    }

    private waitForLoad(timeoutMs: number, giveUp: () => boolean): Promise<boolean> {
        return this.pollUntil(() => this.loaded, timeoutMs, giveUp);
    }

    show = async (options: ShowAdOptions = {}): Promise<boolean> => {
        // Aynı anda ikinci bir show() çağrısı (çift dokunuş, iki ekran) reddedilir.
        if (this.showRequested || this.showing) return false;
        this.showRequested = true;
        try {
            return await this.runShow(options);
        } finally {
            this.showRequested = false;
        }
    };

    private async runShow(options: ShowAdOptions): Promise<boolean> {
        const { maxWaitMs = LOAD_WAIT_MS, shouldAbort, preShowDelayMs = 0 } = options;

        if (useAdStore.getState().adsRemoved) return false;
        if (shouldAbort?.()) return false;

        // Satın alma durumu / hydrate henüz hazır değilse kısa süre bekle (uygulama açılır açılmaz basıldıysa).
        if (!this.canRequest()) {
            if (maxWaitMs <= 0) return false;
            const ready = await this.pollUntil(
                () => this.canRequest(),
                maxWaitMs,
                () =>
                    useAdStore.getState().adsRemoved ||
                    !!shouldAbort?.()
            );
            if (!ready || !this.canRequest()) return false;
            if (shouldAbort?.()) return false;
        }

        // Bayat reklam (50 dk+) asla gösterilmez: at ve aşağıda yeniden yükle.
        if (this.loaded && !this.isFresh()) this.discard();

        if (!this.loaded) {
            // Hiç bekleyemiyorsak (ör. kullanıcı çıkıyor) boşuna yeni istek de atma.
            if (maxWaitMs <= 0) return false;
            this.load();
        }

        const isLoaded = await this.waitForLoad(
            maxWaitMs,
            () =>
                !!shouldAbort?.() ||
                (!this.loading && this.retryTimer === null && !this.loaded)
        );
        const ad = this.ad;
        if (!isLoaded || !ad) return false;
        // Beklerken kullanıcı çıkmış olabilir: reklam yüklü kalır, sonraki sefere kullanılır.
        if (shouldAbort?.()) return false;

        if (preShowDelayMs > 0) {
            await new Promise<void>((resolve) => setTimeout(resolve, preShowDelayMs));
            // Ara sırasında reklam değişmiş / bayatlamış / vazgeçilmiş olabilir.
            if (shouldAbort?.() || this.ad !== ad || !this.isFresh()) return false;
        }

        this.showing = true;
        // Tam ekran reklam kapanınca AppState 'active' olur; App Open reklamın
        // hemen arkasından çıkmasını engelle.
        useAdStore.getState().suppressAppOpenAd(APP_OPEN_SUPPRESS_BEFORE_SHOW_MS);

        return new Promise<boolean>((resolve) => {
            let settled = false;
            let rewarded = false;
            const unsubs: (() => void)[] = [];

            const finish = (result: boolean) => {
                if (settled) return;
                settled = true;
                unsubs.forEach((fn) => fn());
                this.showing = false;
                // Gösterilen reklam tek kullanımlıktır.
                this.discard();
                useAdStore.getState().suppressAppOpenAd(APP_OPEN_SUPPRESS_AFTER_CLOSE_MS);
                resolve(result);
                // Kapanışta / hatada hemen yeniden yüklemek yerine SADECE politika (gösterim
                // yaklaşıyor mu?) isterse yükle. Çağıranın sonucu işlemesi (token ekleme,
                // sayaç sıfırlama) bir sonraki tick'ten önce biter; politika güncel durumu görür.
                setTimeout(() => this.maybePreload(), 0);
            };

            if (this.config.rewardEvent) {
                unsubs.push(
                    ad.addAdEventListener(this.config.rewardEvent, () => {
                        rewarded = true;
                        adStat(this.config.name, 'REWARDED');
                    })
                );
            }
            unsubs.push(
                ad.addAdEventListener(AdEventType.OPENED, () => adStat(this.config.name, 'OPENED'))
            );
            unsubs.push(
                ad.addAdEventListener(AdEventType.CLOSED, () => {
                    adStat(this.config.name, 'CLOSED');
                    finish(this.config.rewardEvent ? rewarded : true);
                })
            );
            unsubs.push(
                ad.addAdEventListener(AdEventType.ERROR, (e?: any) => {
                    adStat(this.config.name, 'ERROR', `phase=show msg=${(e && (e.message || e.code)) ? String(e.message || e.code) : 'unknown'}`);
                    finish(false);
                })
            );

            adStat(this.config.name, 'SHOWN');
            ad.show().catch((e: any) => {
                adStat(this.config.name, 'ERROR', `phase=show(reject) msg=${(e && (e.message || e.code)) ? String(e.message || e.code) : 'unknown'}`);
                finish(false);
            });
        });
    }
}

const interstitialController = new FullScreenAdController(INTERSTITIAL_CONFIG);
const rewardedController = new FullScreenAdController(REWARDED_CONFIG);

const interstitialApi = {
    load: interstitialController.load,
    show: interstitialController.show,
    isReady: interstitialController.isReady,
};

const rewardedApi = {
    load: rewardedController.load,
    show: rewardedController.show,
    isReady: rewardedController.isReady,
};

/**
 * Interstitial: mount'ta YÜKLEMEZ. Gösterilmesi kesinleşince load() çağır
 * (ör. sonuç ekranında bekleyen reklam varsa), sonra show().
 * show() yüklenmemişse kendisi de yükler ama kullanıcıyı bekletir.
 * Tüm ekranlar aynı (tek) denetleyiciyi paylaşır; yüklü reklam ekrandan çıkılınca kaybolmaz.
 */
export function useInterstitialAd() {
    return interstitialApi;
}

/** Rewarded: tüm ekranlar aynı (tek) denetleyiciyi paylaşır. */
export function useRewardedAd() {
    return rewardedApi;
}

/** Rewarded reklamın durumu ('idle' | 'loading' | 'ready'): butonlarda "yükleniyor" göstermek için. */
export function useRewardedStatus(): AdStatus {
    return useSyncExternalStore(rewardedController.subscribe, rewardedController.getStatus);
}

/**
 * Rewarded ön yükleme politikası (kök layout'ta bir kez çağır):
 * token <= 4 iken (ve istek atılabilirse) reklam hazır tutulur; token artınca/azalınca,
 * hydrate / satın alma durumu hazır olunca yeniden değerlendirilir.
 */
export function useRewardedPreloadPolicy() {
    useEffect(() => {
        rewardedController.maybePreload();
        return useAdStore.subscribe((state, prev) => {
            if (
                state.tokens !== prev.tokens ||
                state.hydrated !== prev.hydrated ||
                state.entitlementReady !== prev.entitlementReady ||
                state.adsSdkReady !== prev.adsSdkReady ||
                state.adsRemoved !== prev.adsRemoved
            ) {
                rewardedController.maybePreload();
            }
        });
    }, []);
}
