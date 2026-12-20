import mobileAds, {
    AdsConsent,
    AdsConsentDebugGeography,
    AdsConsentPrivacyOptionsRequirementStatus,
} from 'react-native-google-mobile-ads';
import type { AdsConsentInfo, AdsConsentInfoOptions } from 'react-native-google-mobile-ads';
import { useAdStore } from '@/modules/ad/store/adStore';

// initialize() yanıt vermezse (ör. adaptör sorunu) reklam isteklerini sonsuza kadar bekletme.
const INIT_TIMEOUT_MS = 5000;

// ── Sadece geliştirme: UMP formunu test etmek için ───────────────────────────
// __DEV__ false iken (yayın sürümü) HİÇBİR ZAMAN uygulanmaz.
// EEA formunu görmek için DEBUG_GEOGRAPHY = AdsConsentDebugGeography.EEA yap ve cihazın
// test kimliğini DEBUG_TEST_DEVICE_IDS'e ekle (logcat'te "addTestDeviceHashedId(...)" satırı çıkar).
// Formu tekrar görmek için uygulama verisini temizle (veya AdsConsent.reset()).
const DEBUG_GEOGRAPHY: AdsConsentDebugGeography | undefined = undefined;
const DEBUG_TEST_DEVICE_IDS: string[] = [];

function consentOptions(): AdsConsentInfoOptions | undefined {
    if (!__DEV__ || DEBUG_GEOGRAPHY === undefined) return undefined;
    return { debugGeography: DEBUG_GEOGRAPHY, testDeviceIdentifiers: DEBUG_TEST_DEVICE_IDS };
}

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

function logConsent(stage: string, info: AdsConsentInfo) {
    if (!__DEV__) return;
    console.log(
        `[AdStats] consent ${stage} status=${info.status} canRequestAds=${info.canRequestAds} ` +
            `formAvailable=${info.isConsentFormAvailable} privacyOptions=${info.privacyOptionsRequirementStatus}`
    );
}

/**
 * UMP (Google Kullanıcı Mesajlaşma Platformu) akışı: rıza bilgisini günceller ve gerekiyorsa
 * (EEA / UK vb.) rıza formunu gösterir; kullanıcı kapatana kadar bekler.
 * Dönen değer: şu an reklam İSTEĞİ atılabilir mi?
 */
async function resolveCanRequestAds(): Promise<boolean> {
    try {
        const info = await AdsConsent.gatherConsent(consentOptions());
        logConsent('gathered', info);
        return info.canRequestAds;
    } catch (e: any) {
        if (__DEV__) console.log(`[AdStats] consent ERROR msg=${e?.message ?? 'unknown'}`);
        // Ağ yok / form yüklenemedi: önceki oturumlardan kalan bilgiye bak (ilk açılışsa false döner).
        try {
            const cached = await AdsConsent.getConsentInfo();
            logConsent('cached', cached);
            return cached.canRequestAds;
        } catch {
            return false;
        }
    }
}

/**
 * Reklam altyapısını başlatır (tekrar çağrılırsa aynı sözü döner):
 *  1) UMP rıza akışı,
 *  2) rıza reklam istemeye izin veriyorsa mobileAds().initialize(),
 *  3) adStore.adsSdkReady işaretlenir → reklam istekleri serbest kalır.
 * Rıza yoksa (canRequestAds=false) SDK başlatılmaz ve bu oturumda hiç reklam isteği atılmaz.
 * İstekler bu sırada bekler; uygulama arayüzü bu akışı beklemez (form hariç).
 */
export function initializeAdsSdk(): Promise<void> {
    if (!initPromise) {
        initPromise = (async () => {
            const canRequestAds = await resolveCanRequestAds();
            if (!canRequestAds) {
                if (__DEV__) console.log('[AdStats] sdk SKIPPED canRequestAds=false');
                return;
            }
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

/**
 * Gizlilik seçenekleri formu gerekli mi? (EEA/UK'de kullanıcının rızasını sonradan değiştirebilmesi
 * için ayarlarda bir giriş noktası ŞARTTIR.) Henüz bir arayüze bağlanmadı.
 */
export async function isPrivacyOptionsFormRequired(): Promise<boolean> {
    try {
        const info = await AdsConsent.getConsentInfo();
        return (
            info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED
        );
    } catch {
        return false;
    }
}

/** Gizlilik seçenekleri formunu gösterir (ayarlardaki "Reklam gizliliği" satırı için). */
export async function showPrivacyOptionsForm(): Promise<void> {
    try {
        const info = await AdsConsent.showPrivacyOptionsForm();
        logConsent('privacy-options', info);
    } catch (e: any) {
        if (__DEV__) console.log(`[AdStats] consent ERROR msg=${e?.message ?? 'unknown'}`);
    }
}
