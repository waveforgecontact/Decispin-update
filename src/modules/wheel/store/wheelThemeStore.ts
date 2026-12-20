import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAdStore } from '@/modules/ad/store/adStore';
import {
    DEFAULT_WHEEL_THEME_ID,
    WHEEL_THEMES,
    getWheelTheme,
    type WheelThemeId,
} from '@/modules/wheel/themes/wheelThemes';

const SELECTED_KEY = 'decispin_wheel_theme_selected';
const UNLOCKED_KEY = 'decispin_wheel_themes_unlocked';

export type UnlockResult = 'ok' | 'insufficient' | 'already' | 'invalid';

type WheelThemeStore = {
    selectedThemeId: WheelThemeId;
    unlockedThemeIds: WheelThemeId[];
    hydrated: boolean;

    hydrate: () => Promise<void>;
    isUnlocked: (id: WheelThemeId) => boolean;
    selectTheme: (id: WheelThemeId) => boolean;
    unlockTheme: (id: WheelThemeId) => UnlockResult;
};

const isValidId = (id: string): id is WheelThemeId => WHEEL_THEMES.some((t) => t.id === id);

export const useWheelThemeStore = create<WheelThemeStore>((set, get) => ({
    selectedThemeId: DEFAULT_WHEEL_THEME_ID,
    unlockedThemeIds: [DEFAULT_WHEEL_THEME_ID],
    hydrated: false,

    hydrate: async () => {
        try {
            const [selectedRaw, unlockedRaw] = await Promise.all([
                AsyncStorage.getItem(SELECTED_KEY),
                AsyncStorage.getItem(UNLOCKED_KEY),
            ]);

            let unlocked: WheelThemeId[] = [DEFAULT_WHEEL_THEME_ID];
            if (unlockedRaw) {
                const parsed = JSON.parse(unlockedRaw);
                if (Array.isArray(parsed)) {
                    unlocked = Array.from(
                        new Set([DEFAULT_WHEEL_THEME_ID, ...parsed.filter((x) => typeof x === 'string' && isValidId(x))])
                    ) as WheelThemeId[];
                }
            }

            // Seçili tema açık değilse klasiğe dön (bozuk/eski veri koruması).
            const selected: WheelThemeId =
                selectedRaw && isValidId(selectedRaw) && unlocked.includes(selectedRaw)
                    ? selectedRaw
                    : DEFAULT_WHEEL_THEME_ID;

            set({ selectedThemeId: selected, unlockedThemeIds: unlocked, hydrated: true });
        } catch {
            set({ hydrated: true });
        }
    },

    isUnlocked: (id) => get().unlockedThemeIds.includes(id),

    selectTheme: (id) => {
        if (!get().unlockedThemeIds.includes(id)) return false;
        set({ selectedThemeId: id });
        AsyncStorage.setItem(SELECTED_KEY, id);
        return true;
    },

    // Tokenı harcar, temayı kalıcı açar ve otomatik seçer.
    unlockTheme: (id) => {
        if (!isValidId(id)) return 'invalid';
        if (get().unlockedThemeIds.includes(id)) return 'already';

        const price = getWheelTheme(id).price;
        if (!useAdStore.getState().spendTokens(price)) return 'insufficient';

        const unlocked = [...get().unlockedThemeIds, id];
        set({ unlockedThemeIds: unlocked, selectedThemeId: id });
        AsyncStorage.setItem(UNLOCKED_KEY, JSON.stringify(unlocked));
        AsyncStorage.setItem(SELECTED_KEY, id);
        return 'ok';
    },
}));

// Uygulama açılırken kendiliğinden yükle (_layout'a dokunmaya gerek yok).
useWheelThemeStore.getState().hydrate();
