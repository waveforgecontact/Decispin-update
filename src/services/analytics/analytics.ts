// src/services/analytics/analytics.ts
import { getAnalytics, logEvent, logScreenView } from '@react-native-firebase/analytics';

const analyticsInstance = getAnalytics();

export const Analytics = {
    aiWheelGenerated: (params: {
        category: string;
        promptLength: number;
        suggestionCount: number;
        durationMs: number;
        success: boolean;
        errorReason?: string;
    }) =>
        logEvent(analyticsInstance, 'ai_wheel_generated', {
            category: params.category,
            prompt_length: params.promptLength,
            suggestion_count: params.suggestionCount,
            duration_ms: params.durationMs,
            success: params.success,
            error_reason: params.errorReason ?? 'none',
        }),

    // Kullanıcının uygulamada ilk kez çark çevirdiği an (aktivasyon ölçümü)
    firstSpin: () => logEvent(analyticsInstance, 'first_spin').catch(() => {}),

    // Ana sayfadaki hazır çarklardan birine dokunuldu (hangi çarkın kullanıldığını ölçer)
    quickWheelSelected: (wheelId: string) =>
        logEvent(analyticsInstance, 'quick_wheel_selected', { wheel_id: wheelId }).catch(() => {}),

    // Turnuva listesinde bir kategoriye dokunuldu (en çok oynanan kategorileri ölçer)
    tournamentCategorySelected: (params: { categoryId: string; group: string; source: string }) =>
        logEvent(analyticsInstance, 'tournament_category_selected', {
            category_id: params.categoryId,
            group: params.group,
            source: params.source,
        }).catch(() => {}),

    // Seçilen kategoriden yeterli görselli item çıkmadı, turnuva başlatılamadı
    tournamentNotEnoughData: (params: { categoryId: string; itemCount: number }) =>
        logEvent(analyticsInstance, 'tournament_not_enough_data', {
            category_id: params.categoryId,
            item_count: params.itemCount,
        }).catch(() => {}),

    screenView: (screenName: string, screenClass?: string) =>
        logScreenView(analyticsInstance, {
            screen_name: screenName,
            screen_class: screenClass ?? screenName,
        }),
};