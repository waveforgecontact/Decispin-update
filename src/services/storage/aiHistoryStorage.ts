import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AIResult } from '@/modules/ai/types';

const AI_HISTORY_KEY = 'ai_history';

export async function getAIHistory(): Promise<AIResult[]> {
    try {
        const raw = await AsyncStorage.getItem(AI_HISTORY_KEY);

        if (!raw) {
            return [];
        }

        const parsed = JSON.parse(raw) as AIResult[];

        if (!Array.isArray(parsed)) {
            return [];
        }

        return parsed.sort((a, b) => b.createdAt - a.createdAt);
    } catch (error) {
        console.error('getAIHistory error:', error);
        return [];
    }
}

export async function saveAIHistoryItem(item: AIResult): Promise<void> {
    try {
        const existing = await getAIHistory();
        const updated = [item, ...existing];
        await AsyncStorage.setItem(AI_HISTORY_KEY, JSON.stringify(updated));
    } catch (error) {
        console.error('saveAIHistoryItem error:', error);
    }
}

export async function clearAIHistory(): Promise<void> {
    try {
        await AsyncStorage.removeItem(AI_HISTORY_KEY);
    } catch (error) {
        console.error('clearAIHistory error:', error);
    }
}