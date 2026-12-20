import AsyncStorage from '@react-native-async-storage/async-storage';
import type { HistoryItem } from '@/modules/history/types';

const HISTORY_STORAGE_KEY = 'random_decision_history';

export async function getHistory(): Promise<HistoryItem[]> {
  try {
    const raw = await AsyncStorage.getItem(HISTORY_STORAGE_KEY);

    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw) as Partial<HistoryItem>[];

    if (!Array.isArray(parsed)) {
      return [];
    }

    const normalized: HistoryItem[] = parsed.map((item, index) => ({
      id: item.id ?? `history-${index}-${Date.now()}`,
      wheelTitle: item.wheelTitle ?? 'Untitled Wheel',
      selectedLabel: item.selectedLabel ?? 'Unknown',
      options: item.options ?? [item.selectedLabel ?? 'Unknown'],
      createdAt: item.createdAt ?? Date.now(),
      sourceType: item.sourceType ?? 'custom',
      sourceLabel: item.sourceLabel ?? undefined,
    }));

    return normalized.sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    console.error('getHistory error:', error);
    return [];
  }
}

export async function saveHistoryItem(item: HistoryItem): Promise<void> {
  try {
    const existing = await getHistory();
    const updated = [item, ...existing];
    await AsyncStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error('saveHistoryItem error:', error);
  }
}

export async function deleteHistoryItem(id: string): Promise<void> {
  try {
    const existing = await getHistory();
    const updated = existing.filter((item) => item.id !== id);
    await AsyncStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error('deleteHistoryItem error:', error);
  }
}

/**
 * Sadece sourceType === 'ai' olan wheel spin kayıtlarını temizler.
 * (AI Generated sekmesindeki AI Wheel Spin kartları için)
 */
export async function clearAIWheelSpins(): Promise<void> {
  try {
    const existing = await getHistory();
    const updated = existing.filter((item) => item.sourceType !== 'ai');
    await AsyncStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
  } catch (error) {
    console.error('clearAIWheelSpins error:', error);
  }
}

export async function clearHistory(): Promise<void> {
  try {
    await AsyncStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch (error) {
    console.error('clearHistory error:', error);
  }
}