import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { AppOpenAd, AdEventType, TestIds } from 'react-native-google-mobile-ads';
import { useAdStore } from '@/modules/ad/store/adStore';

const IS_DEV = __DEV__;

const APP_OPEN_AD_ID = IS_DEV
    ? TestIds.APP_OPEN
    : 'ca-app-pub-4166860490841357/3612103568';

// App Open reklamlar yüklendikten 4 saat sonra geçersiz olur.
const AD_EXPIRY_MS = 3.5 * 60 * 60 * 1000;
// Uygulama en az bu kadar arka plandaysa reklam göster (kısa geçişlerde gösterme).
const MIN_BACKGROUND_MS = 30 * 1000;

/**
 * - Cold start'ta HİÇBİR ZAMAN reklam göstermez.
 * - adStore.armAppOpenAd() çağrılana kadar (ilk spin sonrası) hiç yüklemez, göstermez.
 * - Reklam sadece gerçekten gösterilebilecekse yüklenir (adsRemoved / cooldown kontrolü).
 * - Interstitial / rewarded / satın alma ekranından dönüşte gösterilmez
 *   (adStore.appOpenSuppressedUntil).
 * - Uygulama MIN_BACKGROUND_MS'den kısa süre arka planda kaldıysa gösterilmez.
 * - Yüklenen reklam süresi dolmadan gösterilir, dolduysa yeniden yüklenir.
 */
export function useAppOpenAd() {
    const adRef = useRef<AppOpenAd | null>(null);
    const loadedRef = useRef(false);
    const loadingRef = useRef(false);
    const loadedAtRef = useRef(0);
    const isShowingRef = useRef(false);
    const backgroundedAtRef = useRef(0);
    const appStateRef = useRef<AppStateStatus>(AppState.currentState);

    const ensureLoaded = () => {
        const state = useAdStore.getState();
        if (!state.hydrated || !state.wantsAppOpenAd()) return;
        if (isShowingRef.current || loadingRef.current) return;

        const fresh = loadedRef.current && Date.now() - loadedAtRef.current < AD_EXPIRY_MS;
        if (fresh) return;

        const ad = AppOpenAd.createForAdRequest(APP_OPEN_AD_ID);
        adRef.current = ad;
        loadedRef.current = false;
        loadingRef.current = true;

        ad.addAdEventListener(AdEventType.LOADED, () => {
            loadedRef.current = true;
            loadingRef.current = false;
            loadedAtRef.current = Date.now();
        });

        // Hata olursa hemen tekrar deneme: bir sonraki foreground dönüşünde denenir.
        ad.addAdEventListener(AdEventType.ERROR, () => {
            loadedRef.current = false;
            loadingRef.current = false;
            isShowingRef.current = false;
        });

        ad.addAdEventListener(AdEventType.CLOSED, () => {
            isShowingRef.current = false;
            loadedRef.current = false;
            useAdStore.getState().recordAppOpenAdShown();
            // Cooldown (4 saat) dolana kadar yeniden yükleme yok; sonraki
            // foreground dönüşünde ensureLoaded() uygunsa yükler.
        });

        ad.load();
    };

    const tryShow = () => {
        if (isShowingRef.current) return;
        if (!useAdStore.getState().canShowAppOpenAd()) return;
        if (!loadedRef.current || !adRef.current) return;

        if (Date.now() - loadedAtRef.current >= AD_EXPIRY_MS) {
            loadedRef.current = false; // süresi dolmuş
            return;
        }

        isShowingRef.current = true;
        adRef.current.show().catch(() => {
            isShowingRef.current = false;
        });
    };

    useEffect(() => {
        ensureLoaded();

        // Hydrate bitince / kullanıcı "silahlanınca" yükle.
        const unsubStore = useAdStore.subscribe((state, prev) => {
            if (
                (state.hydrated && !prev.hydrated) ||
                (state.appOpenAdArmed && !prev.appOpenAdArmed) ||
                (!state.adsRemoved && prev.adsRemoved)
            ) {
                ensureLoaded();
            }
        });

        const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
            const prevState = appStateRef.current;

            if (prevState === 'active' && nextState.match(/inactive|background/)) {
                backgroundedAtRef.current = Date.now();
            }

            // Sadece arka plandan ön plana dönüşte — cold start'ta değil.
            if (prevState.match(/inactive|background/) && nextState === 'active') {
                const awayMs =
                    backgroundedAtRef.current > 0 ? Date.now() - backgroundedAtRef.current : 0;
                if (awayMs >= MIN_BACKGROUND_MS) tryShow();
                ensureLoaded(); // bir sonraki dönüş için hazırla
            }

            appStateRef.current = nextState;
        });

        return () => {
            sub.remove();
            unsubStore();
        };
    }, []);
}