// services/review/reviewManager.ts
import * as StoreReview from 'expo-store-review';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY_SPIN_COUNT = 'spin_count_since_last_prompt';
const KEY_LAST_PROMPT = 'review_last_prompt_date';
const KEY_PROMPT_COUNT = 'review_prompt_total';

const SPIN_THRESHOLD = 4;      // ilk seferinde 4 spin
const COOLDOWN_DAYS = 21;      // sonraki denemeler arası minimum gün
const MAX_PROMPTS = 3;         // toplamda en fazla kaç kez sorulsun

export async function trackSpinForReview() {
  const totalPromptsStr = await AsyncStorage.getItem(KEY_PROMPT_COUNT);
  const totalPrompts = parseInt(totalPromptsStr ?? '0', 10);
  if (totalPrompts >= MAX_PROMPTS) return; // artık hiç sorma

  const countStr = await AsyncStorage.getItem(KEY_SPIN_COUNT);
  const count = (parseInt(countStr ?? '0', 10)) + 1;
  await AsyncStorage.setItem(KEY_SPIN_COUNT, String(count));

  if (count < SPIN_THRESHOLD) return;

  const lastPromptStr = await AsyncStorage.getItem(KEY_LAST_PROMPT);
  if (lastPromptStr) {
    const daysSince = (Date.now() - Number(lastPromptStr)) / 86400000;
    if (daysSince < COOLDOWN_DAYS) return;
  }

  if (await StoreReview.hasAction()) {
    await StoreReview.requestReview();
    await AsyncStorage.setItem(KEY_LAST_PROMPT, String(Date.now()));
    await AsyncStorage.setItem(KEY_PROMPT_COUNT, String(totalPrompts + 1));
    await AsyncStorage.setItem(KEY_SPIN_COUNT, '0');
  }
}