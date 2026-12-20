import mobileAds from 'react-native-google-mobile-ads';
import { useAdStore } from '@/modules/ad/store/adStore';

// initialize() yanıt vermezse (ör. adaptör sorunu) reklam isteklerini sonsuza kadar bekletme.
const INIT_TIMEOUT_MS = 5000;

let initPromise: Promise<void> | null = null;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
    return new Promise<T>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('timeout')), ms);
        promise.then(
            (value) => {
                clearTimeout(timer);
                resolve(value);
            },
            (error) => {
                clearTimeout(timer);
                reject(error);
            }
        );
    });
}

/**
 * Google Mobile Ads SDK'sını bir kez başlatır (tekrar çağrılırsa aynı sözü döner).
 * Bitince (başarılı, hatalı ya da zaman aşımı) adStore.adsSdkReady işaretlenir ve reklam
 * istekleri serbest kalır. Hata/zaman aşımında da serbest bırakılır: SDK ilk istekte
 * kendini tembelce başlatabildiği için reklamlar eskisi gibi çalışmaya devam eder.
 */
export function initializeAdsSdk(): Promise<void> {
    if (!initPromise) {
        initPromise = (async () => {
            try {
                const adapters = await withTimeout(mobileAds().initialize(), INIT_TIMEOUT_MS);
                if (__DEV__) console.log(`[AdStats] sdk INITIALIZED adapters=${adapters.length}`);
            } catch (e: any) {
                if (__DEV__) console.log(`[AdStats] sdk INIT_ERROR msg=${e?.message ?? 'unknown'}`);
            } finally {
                useAdStore.getState().setAdsSdkReady();
            }
        })();
    }
    return initPromise;
}
