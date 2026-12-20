import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { AppOpenAd, AdEventType, TestIds } from 'react-native-google-mobile-ads';
import { useAdStore } from '@/modules/ad/store/adStore';
import { adStat } from '@/modules/ad/utils/adStats';

const IS_DEV = __DEV__;

const APP_OPEN_AD_ID = IS_DEV
    ? TestIds.APP_OPEN
    : 'ca-app-pub-4166860490841357/3612103568';

// App Open reklamlar yüklendikten 4 saat sonra geçersiz olur.
const AD_EXPIRY_MS = 3.5 * 60 * 60 * 1000;
// Uygulama en az bu kadar arka plandaysa reklam göster (kısa geçişlerde gösterme).
const MIN_BACKGROUND_MS = 30 * 1000;
// Art arda arka plan/ön plan geçişlerinde (ve no-fill sonrası) istek şişmesini önlemek için
// iki App Open isteği arasında en az bu kadar süre geçmeli. Mevcut 30 sn değeri yeniden kullanıldı:
// bundan kısa süren geçişler zaten reklam göstermez.
const MIN_REQUEST_GAP_MS = MIN_BACKGROUND_MS;

/**
 * - Cold start'ta HİÇBİR ZAMAN reklam göstermez.
 * - adStore.armAppOpenAd() çağrılana kadar (ilk spin sonrası) hiç yüklemez, göstermez.
 * - Reklam, "silahlandığı" anda DEĞİL, kullanıcı uygulamadan çıkarken (arka plana giderken)
 *   yüklenir: gösterim ancak bir sonraki ön plana dönüşte olabileceği için daha erken istek
 *   atmak sadece gösterilmeyen LOADED üretir.
 * - Reklam sadece gerçekten gösterilebilecekse yüklenir (adsRemoved / cooldown / bastırma kontrolü).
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
    const lastRequestAtRef = useRef(0);
    const appStateRef = useRef<AppStateStatus>(AppState.currentState);

    const ensureLoaded = () => {
        const state = useAdStore.getState();
        if (!state.hydrated || !state.wantsAppOpenAd()) return;
        if (isShowingRef.current || loadingRef.current) return;
        // Tam ekran reklam / satın alma ekranı sırasında ya da hemen sonrasında yükleme.
        if (Date.now() < state.appOpenSuppressedUntil) return;

        const fresh = loadedRef.current && Date.now() - loadedAtRef.current < AD_EXPIRY_MS;
        if (fresh) return;

        // Son istekten beri çok az zaman geçtiyse tekrar istek atma (hızlı geçişler / no-fill).
        if (Date.now() - lastRequestAtRef.current < MIN_REQUEST_GAP_MS) return;
        lastRequestAtRef.current = Date.now();

        const ad = AppOpenAd.createForAdRequest(APP_OPEN_AD_ID);
        adRef.current = ad;
        loadedRef.current = false;
        loadingRef.current = true;

        ad.addAdEventListener(AdEventType.LOADED, () => {
            loadedRef.current = true;
            loadingRef.current = false;
            loadedAtRef.current = Date.now();
            adStat('appOpen', 'LOADED');
        });

        // Hata olursa hemen tekrar deneme: bir sonraki foreground dönüşünde denenir.
        ad.addAdEventListener(AdEventType.ERROR, (e?: any) => {
            loadedRef.current = false;
            loadingRef.current = false;
            isShowingRef.current = false;
            adStat('appOpen', 'ERROR', `msg=${(e && (e.message || e.code)) ? String(e.message || e.code) : 'unknown'}`);
        });

        ad.addAdEventListener(AdEventType.OPENED, () => {
            adStat('appOpen', 'OPENED');
        });

        ad.addAdEventListener(AdEventType.CLOSED, () => {
            adStat('appOpen', 'CLOSED');
            isShowingRef.current = false;
            loadedRef.current = false;
            useAdStore.getState().recordAppOpenAdShown();
            // Cooldown (4 saat) dolana kadar yeniden yükleme yok; sonraki
            // foreground dönüşünde ensureLoaded() uygunsa yükler.
        });

        adStat('appOpen', 'REQUESTED');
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
        adStat('appOpen', 'SHOWN');
        adRef.current.show().catch((e: any) => {
            isShowingRef.current = false;
            adStat('appOpen', 'ERROR', `phase=show(reject) msg=${(e && (e.message || e.code)) ? String(e.message || e.code) : 'unknown'}`);
        });
    };

    useEffect(() => {
        // Not: burada (mount / hydrate / arm anında) YÜKLEMİYORUZ; reklam kullanıcı
        // uygulamadan ayrılırken yüklenir (aşağıdaki AppState dinleyicisi).

        const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
            const prevState = appStateRef.current;

            if (prevState === 'active' && nextState.match(/inactive|background/)) {
                backgroundedAtRef.current = Date.now();
                // Gösterim yaklaşıyor (kullanıcı döndüğünde gösterilebilir): şimdi yükle.
                ensureLoaded();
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
        };
    }, []);
}