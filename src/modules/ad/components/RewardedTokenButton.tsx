import React, { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TouchableOpacity } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import { theme } from '@/theme';
import { useRewardedAd, useRewardedStatus } from '@/modules/ad/hooks/useAds';
import { REWARDED_TOKEN_AMOUNT, useAdStore } from '@/modules/ad/store/adStore';

type Props = {
    /** Ödül verildikten sonra çağrılır (ör. token yetersiz ekranını kapatmak için). */
    onRewarded?: () => void;
    style?: object;
};

/**
 * "Reklam izle +N token" butonu.
 * Ana ekranda token göstergesinin yanında ve token bittiğinde çıkan ekranda kullan.
 * Reklamlar kaldırıldıysa görünmez (rewarded reklam o kullanıcıda yüklenmez).
 */
export default function RewardedTokenButton({ onRewarded, style }: Props) {
    const { t } = useTranslation();
    const adsRemoved = useAdStore((s) => s.adsRemoved);
    const earnTokens = useAdStore((s) => s.earnTokens);
    const { show } = useRewardedAd();
    const status = useRewardedStatus();
    const [busy, setBusy] = useState(false);
    // Reklam hazır değilse (yükleniyor) kullanıcıya net geri bildirim ver.
    const adLoading = busy || status === 'loading';

    if (adsRemoved) return null;

    const onPress = async () => {
        if (busy) return;
        setBusy(true);
        try {
            const rewarded = await show({ maxWaitMs: 8000 });
            if (rewarded) {
                earnTokens();
                onRewarded?.();
            } else {
                Alert.alert(
                    t('ads.rewarded.notReadyTitle'),
                    t('ads.rewarded.notReadyMessage')
                );
            }
        } finally {
            setBusy(false);
        }
    };

    return (
        <TouchableOpacity
            style={[styles.btn, style]}
            onPress={onPress}
            activeOpacity={0.85}
            disabled={busy}
        >
            {adLoading ? (
                <ActivityIndicator size="small" color={theme.colors.white} />
            ) : (
                <Ionicons name="play-circle" size={16} color={theme.colors.white} />
            )}
            <Text style={styles.text}>
                {adLoading
                    ? t('tokens.watchAd.loading')
                    : t('ads.rewarded.button', {
                          amount: REWARDED_TOKEN_AMOUNT,
                      })}
            </Text>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    btn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        backgroundColor: theme.colors.primary,
        borderRadius: theme.radius.pill,
        paddingHorizontal: 14,
        paddingVertical: 8,
    },
    text: {
        color: theme.colors.white,
        fontSize: theme.typography.caption,
        fontWeight: '800',
    },
});