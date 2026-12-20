import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Settings = {
    haptics: boolean;
    saveHistory: boolean;
    showResultAnimation: boolean;
    autoSaveAI: boolean;
    soundEffects: boolean;
};

const SETTINGS_KEY = 'app_settings';

export const DEFAULT_SETTINGS: Settings = {
    haptics: true,
    saveHistory: true,
    showResultAnimation: true,
    autoSaveAI: true,
    soundEffects: true,
};

export async function getSettings(): Promise<Settings> {
    try {
        const raw = await AsyncStorage.getItem(SETTINGS_KEY);
        if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch { }
    return DEFAULT_SETTINGS;
}

export function useSettings() {
    const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

    useEffect(() => {
        getSettings().then(setSettings);
    }, []);

    const updateSetting = async <K extends keyof Settings>(
        key: K,
        value: Settings[K]
    ) => {
        const updated = { ...settings, [key]: value };
        setSettings(updated);
        try {
            await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
        } catch { }
    };

    return { settings, updateSetting };
}