import { useEffect, useState } from 'react';
import Purchases, { PurchasesPackage, CustomerInfo } from 'react-native-purchases';
import { useAdStore } from '@/modules/ad/store/adStore';
import { Alert } from 'react-native';

// Token miktarları (product id → token sayısı)
const TOKEN_AMOUNTS: Record<string, number> = {
    'decispin_tokens_10': 10,
    'decispin_tokens_30': 30,
    'decispin_tokens_100': 100,
};

const REMOVE_ADS_BONUS_TOKENS = 10;

export function useRevenueCat() {
    const [packages, setPackages] = useState<PurchasesPackage[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isPurchasing, setIsPurchasing] = useState(false);
    const addTokens = useAdStore((s) => s.addTokens);
    const setAdsRemoved = useAdStore((s) => s.setAdsRemoved);
    const adsRemoved = useAdStore((s) => s.adsRemoved);

    useEffect(() => {
        // configure _layout.tsx'te yapılıyor, burada sadece offerings yükle
        loadOfferings();
    }, []);

    const loadOfferings = async () => {
        try {
            const offerings = await Purchases.getOfferings();
            if (offerings.current?.availablePackages) {
                setPackages(offerings.current.availablePackages);
            }
        } catch (e) {
            console.error('RevenueCat offerings error:', e);
        } finally {
            setIsLoading(false);
        }
    };

    const restorePurchases = async () => {
        try {
            const customerInfo: CustomerInfo = await Purchases.restorePurchases();
            if (customerInfo.entitlements.active['remove_ads']) {
                setAdsRemoved(true);
                Alert.alert('✅ Restored', 'Your purchases have been restored.');
            } else {
                Alert.alert('No Purchases', 'No previous purchases found.');
            }
        } catch (e) {
            console.error('Restore error:', e);
            Alert.alert('Restore Failed', 'Could not restore purchases. Try again.');
        }
    };

    const purchasePackage = async (pkg: PurchasesPackage) => {
        setIsPurchasing(true);
        // Google Play satın alma ekranından dönünce App Open reklam çıkmasın.
        useAdStore.getState().suppressAppOpenAd(10 * 60 * 1000);
        try {
            const { customerInfo } = await Purchases.purchasePackage(pkg);
            const productId = pkg.product.identifier;

            // Önce product id'ye göre karar ver (daha güvenli)
            if (productId === 'decispin_remove_ads') {
                setAdsRemoved(true);
                addTokens(REMOVE_ADS_BONUS_TOKENS);
                Alert.alert('🎉 Ads Removed!', `All ads removed. +${REMOVE_ADS_BONUS_TOKENS} bonus tokens!`);
                return true;
            }

            // Token paketi
            const tokenAmount = TOKEN_AMOUNTS[productId];
            if (tokenAmount) {
                addTokens(tokenAmount);
                Alert.alert('🪙 Tokens Added!', `${tokenAmount} tokens added to your balance.`);
                return true;
            }

            return true;
        } catch (e: any) {
            if (!e.userCancelled) {
                Alert.alert('Purchase Failed', 'Something went wrong. Please try again.');
            }
            return false;
        } finally {
            setIsPurchasing(false);
            useAdStore.getState().suppressAppOpenAd(60 * 1000);
        }
    };

    const removeAdsPackage = packages.find(
        (p) => p.product.identifier === 'decispin_remove_ads'
    );
    const tokenPackages = packages.filter(
        (p) => p.product.identifier in TOKEN_AMOUNTS
    );

    return {
        packages,
        removeAdsPackage,
        tokenPackages,
        isLoading,
        isPurchasing,
        adsRemoved,
        purchasePackage,
        restorePurchases,
    };
}