import 'react-native-reanimated';
import { useEffect, useState } from 'react';
import { Stack, usePathname, useSegments } from 'expo-router';
import Purchases from 'react-native-purchases';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useAdStore } from '@/modules/ad/store/adStore';
import { useAppOpenAd } from '@/modules/ad/hooks/useAppOpenAd';
import { useRewardedPreloadPolicy } from '@/modules/ad/hooks/useAds';
import { initializeAdsSdk } from '@/modules/ad/services/adsSdk';
import { Analytics } from '@/services/analytics/analytics';
import { initI18n } from '../src/i18n';

const RC_API_KEY = 'goog_iejHGRzSNsGCElEDUhWssCRzUgS';

// RevenueCat yanıt vermezse (çevrimdışı vb.) reklam isteklerini sonsuza kadar bekletme.
const ENTITLEMENT_TIMEOUT_MS = 5000;

function ScreenTracker() {
  const pathname = usePathname();
  const segments = useSegments();

  useEffect(() => {
    // (tabs)/home gibi grup parantezlerini temizleyip okunabilir isim üret
    const screenName = segments.length > 0 ? segments.join('/') : 'index';
    Analytics.screenView(screenName, pathname);
  }, [pathname]);

  return null;
}

export default function RootLayout() {
  const hydrate = useAdStore((state) => state.hydrate);
  const setAdsRemoved = useAdStore((state) => state.setAdsRemoved);
  const [i18nReady, setI18nReady] = useState(false);

  useAppOpenAd();
  useRewardedPreloadPolicy();

  useEffect(() => {
    initI18n().finally(() => setI18nReady(true));

    hydrate();

    // Reklam SDK'sını başlat (bitene kadar reklam isteği atılmaz: adStore.adsSdkReady).
    initializeAdsSdk();

    // RevenueCat initialize
    Purchases.configure({ apiKey: RC_API_KEY });

    // Mevcut satın alımları kontrol et. Sonuç belli olana kadar (veya zaman aşımına kadar)
    // reklam isteği atılmaz: reklamı kaldıran kullanıcıya boşuna istek gitmesin.
    const markEntitlementReady = () => useAdStore.getState().setEntitlementReady();
    const entitlementTimeout = setTimeout(markEntitlementReady, ENTITLEMENT_TIMEOUT_MS);
    Purchases.getCustomerInfo()
      .then((customerInfo) => {
        if (customerInfo.entitlements.active['remove_ads']) {
          setAdsRemoved(true);
        }
      })
      .catch(() => {})
      .finally(() => {
        clearTimeout(entitlementTimeout);
        markEntitlementReady();
      });
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      {i18nReady ? (
        <>
          <ScreenTracker />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
            <Stack.Screen name="discover/category" />
            <Stack.Screen name="discover/items" />
            <Stack.Screen name="saved-wheels/index" />
            <Stack.Screen name="wheel/create" />
            <Stack.Screen name="wheel/[id]" />
            <Stack.Screen name="wheel/spin" />
            <Stack.Screen name="wheel/result" />
            <Stack.Screen name="ai/index" />
            <Stack.Screen name="ai/result" />
            <Stack.Screen name="ai/history" />
            <Stack.Screen name="ai/tokens" />
            <Stack.Screen name="onboarding/index" />
            <Stack.Screen name="onboarding/preferences" />
            <Stack.Screen name="settings/contact" />
          </Stack>
        </>
      ) : null}
    </GestureHandlerRootView>
  );
}