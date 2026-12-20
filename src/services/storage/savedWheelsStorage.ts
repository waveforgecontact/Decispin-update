import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SavedWheel } from '@/modules/saved-wheels/types';

const STORAGE_KEY = 'saved_wheels';

export async function getSavedWheels(): Promise<SavedWheel[]> {
    try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);

        if (!raw) {
            return [];
        }

        const parsed = JSON.parse(raw) as SavedWheel[];

        if (!Array.isArray(parsed)) {
            return [];
        }

        // en yeni en üstte
        return parsed.sort((a, b) => b.createdAt - a.createdAt);
    } catch (error) {
        console.error('getSavedWheels error:', error);
        return [];
    }
}

export async function saveWheel(item: SavedWheel): Promise<void> {
    try {
        const existing = await getSavedWheels();

        // aynı wheel tekrar eklenmesin (basit duplicate kontrol)
        const exists = existing.some(
            (w) =>
                w.title.trim().toLowerCase() === item.title.trim().toLowerCase() &&
                JSON.stringify(w.options) === JSON.stringify(item.options)
        );

        if (exists) {
            return;
        }

        const updated = [item, ...existing];

        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (error) {
        console.error('saveWheel error:', error);
    }
}

export async function deleteSavedWheel(id: string): Promise<void> {
    try {
        const existing = await getSavedWheels();

        const updated = existing.filter((w) => w.id !== id);

        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (error) {
        console.error('deleteSavedWheel error:', error);
    }
}

export async function clearSavedWheels(): Promise<void> {
    try {
        await AsyncStorage.removeItem(STORAGE_KEY);
    } catch (error) {
        console.error('clearSavedWheels error:', error);
    }
}