import { useEffect, useRef } from 'react';
import {
    InterstitialAd,
    RewardedAd,
    AdEventType,
    RewardedAdEventType,
    TestIds,
} from 'react-native-google-mobile-ads';
import { useAdStore } from '@/modules/ad/store/adStore';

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
const AD_EXPIRY_MS = 55 * 60 * 1000; // yüklenen reklam 1 saat sonra geçersiz olur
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
};

type FullScreenConfig = {
    create: () => AdLike;
    loadedEvent: any;
    rewardEvent: any | null;
    reloadAfterClose: boolean;
    preloadOnMount: boolean;
};

const INTERSTITIAL_CONFIG: FullScreenConfig = {
    create: () => InterstitialAd.createForAdRequest(INTERSTITIAL_ID) as unknown as AdLike,
    loadedEvent: AdEventType.LOADED,
    rewardEvent: null,
    // Interstitial her açılışta değil, sadece gösterileceği zaman yüklenir (load()).
    reloadAfterClose: false,
    preloadOnMount: false,
};

const REWARDED_CONFIG: FullScreenConfig = {
    create: () => RewardedAd.createForAdRequest(REWARDED_ID) as unknown as AdLike,
    loadedEvent: RewardedAdEventType.LOADED,
    rewardEvent: RewardedAdEventType.EARNED_REWARD,
    // Token ekranında kullanıcı art arda izleyebilir; ekran açıkken tekrar yükle.
    reloadAfterClose: true,
    preloadOnMount: true,
};

function waitForLoad(
    loadedRef: React.MutableRefObject<boolean>,
    giveUp: () => boolean,
    timeoutMs = LOAD_WAIT_MS
): Promise<boolean> {
    return new Promise((resolve) => {
        if (loadedRef.current) { resolve(true); return; }
        const interval = setInterval(() => {
            if (loadedRef.current) {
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

function useFullScreenAd(config: FullScreenConfig) {
    const adRef = useRef<AdLike | null>(null);
    const loadedRef = useRef(false);
    const loadingRef = useRef(false);
    const loadedAtRef = useRef(0);
    const showingRef = useRef(false);
    const retryCountRef = useRef(0);
    const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const unsubscribeRef = useRef<(() => void)[]>([]);
    const mountedRef = useRef(true);

    const clearRetryTimer = () => {
        if (retryTimerRef.current) {
            clearTimeout(retryTimerRef.current);
            retryTimerRef.current = null;
        }
    };

    const clearListeners = () => {
        unsubscribeRef.current.forEach((fn) => fn());
        unsubscribeRef.current = [];
    };

    const isFresh = () =>
        loadedRef.current && Date.now() - loadedAtRef.current < AD_EXPIRY_MS;

    const load = () => {
        if (!mountedRef.current) return;
        if (useAdStore.getState().adsRemoved) return;
        if (loadingRef.current || showingRef.current) return;
        if (isFresh()) return;

        clearRetryTimer();
        clearListeners();

        const ad = config.create();
        adRef.current = ad;
        loadedRef.current = false;
        loadingRef.current = true;

        const unsubLoaded = ad.addAdEventListener(config.loadedEvent, () => {
            loadedRef.current = true;
            loadingRef.current = false;
            loadedAtRef.current = Date.now();
            retryCountRef.current = 0;
        });

        const unsubError = ad.addAdEventListener(AdEventType.ERROR, () => {
            loadedRef.current = false;
            loadingRef.current = false;
            if (!mountedRef.current || showingRef.current) return;
            if (retryCountRef.current >= MAX_RETRIES) return;

            const delay = RETRY_DELAY_MS * Math.pow(2, retryCountRef.current);
            retryCountRef.current += 1;
            retryTimerRef.current = setTimeout(() => {
                retryTimerRef.current = null;
                load();
            }, delay);
        });

        unsubscribeRef.current.push(unsubLoaded, unsubError);
        ad.load();
    };

    // Dışarıya açılan yükleme: retry sayacını sıfırlar.
    const preload = () => {
        retryCountRef.current = 0;
        load();
    };

    useEffect(() => {
        mountedRef.current = true;
        if (config.preloadOnMount) preload();
        return () => {
            mountedRef.current = false;
            clearRetryTimer();
            clearListeners();
        };
    }, []);

    // Gösterilmeye hazır, süresi dolmamış bir reklam var mı?
    const isReady = () => !useAdStore.getState().adsRemoved && isFresh();

    const show = async (options: ShowAdOptions = {}): Promise<boolean> => {
        const { maxWaitMs = LOAD_WAIT_MS, shouldAbort } = options;

        if (useAdStore.getState().adsRemoved) return false;
        if (showingRef.current) return false;
        if (shouldAbort?.()) return false;

        if (loadedRef.current && !isFresh()) loadedRef.current = false; // süresi dolmuş

        if (!loadedRef.current) {
            // Hiç bekleyemiyorsak (ör. kullanıcı çıkıyor) boşuna yeni istek de atma.
            if (maxWaitMs <= 0) return false;
            preload();
        }

        const isLoaded = await waitForLoad(
            loadedRef,
            () =>
                !mountedRef.current ||
                !!shouldAbort?.() ||
                (!loadingRef.current && retryTimerRef.current === null && !loadedRef.current),
            maxWaitMs
        );
        const ad = adRef.current;
        if (!isLoaded || !ad || !mountedRef.current) return false;
        // Beklerken kullanıcı çıkmış olabilir: reklam yüklü kalır, sonraki sefere kullanılır.
        if (shouldAbort?.()) return false;

        showingRef.current = true;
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
                showingRef.current = false;
                loadedRef.current = false;
                loadingRef.current = false;
                useAdStore.getState().suppressAppOpenAd(APP_OPEN_SUPPRESS_AFTER_CLOSE_MS);
                resolve(result);
                if (config.reloadAfterClose) preload();
            };

            if (config.rewardEvent) {
                unsubs.push(
                    ad.addAdEventListener(config.rewardEvent, () => { rewarded = true; })
                );
            }
            unsubs.push(
                ad.addAdEventListener(AdEventType.CLOSED, () =>
                    finish(config.rewardEvent ? rewarded : true)
                )
            );
            unsubs.push(ad.addAdEventListener(AdEventType.ERROR, () => finish(false)));

            ad.show().catch(() => finish(false));
        });
    };

    return { load: preload, show, isReady };
}

/**
 * Interstitial: mount'ta YÜKLEMEZ. Gösterilmesi kesinleşince load() çağır
 * (ör. sonuç ekranında bekleyen reklam varsa), sonra show().
 * show() yüklenmemişse kendisi de yükler ama kullanıcıyı bekletir.
 */
export function useInterstitialAd() {
    return useFullScreenAd(INTERSTITIAL_CONFIG);
}

/** Rewarded: ekran açılınca yükler (token ekranı), reklam kaldırıldıysa yüklemez. */
export function useRewardedAd() {
    return useFullScreenAd(REWARDED_CONFIG);
}