// src/services/haptics/haptics.ts
// Centralized haptic feedback service
// All haptic calls in the app should go through this module.

import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { getSettings } from '@/hooks/useSettings';

// ── Guard ────────────────────────────────────────────────────────
// Haptics only work on physical iOS/Android devices.
// Simulators/emulators silently ignore them but we skip the call
// entirely to avoid unnecessary async overhead.

const HAPTICS_SUPPORTED = Platform.OS === 'ios' || Platform.OS === 'android';

let cachedEnabled: boolean | null = null;
let cacheExpiry = 0;

async function isEnabled(): Promise<boolean> {
  if (!HAPTICS_SUPPORTED) return false;

  const now = Date.now();
  // Cache the settings read for 5 seconds to avoid repeated AsyncStorage hits
  if (cachedEnabled !== null && now < cacheExpiry) return cachedEnabled;

  try {
    const settings = await getSettings();
    cachedEnabled = !!settings.haptics;
    cacheExpiry = now + 5_000;
    return cachedEnabled;
  } catch {
    return true; // Default to enabled on read error
  }
}

// Call this whenever the user toggles haptics in Settings
// so the next haptic call reflects the new value immediately.
export function invalidateHapticsCache(): void {
  cachedEnabled = null;
  cacheExpiry = 0;
}

async function run(fn: () => Promise<void>): Promise<void> {
  if (!(await isEnabled())) return;
  try {
    await fn();
  } catch {
    // Silently ignore — some devices report haptics as available but fail at runtime
  }
}

// ── Impact feedback ──────────────────────────────────────────────
// Use for button presses, selections, and physical interactions.

/** Light tap — subtle acknowledgement (e.g. toggling a chip) */
export function hapticLight(): Promise<void> {
  return run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
}

/** Medium tap — standard button / card press */
export function hapticMedium(): Promise<void> {
  return run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
}

/** Heavy tap — important or destructive action confirmation */
export function hapticHeavy(): Promise<void> {
  return run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy));
}

// ── Notification feedback ────────────────────────────────────────
// Use for outcomes — success, warning, error.

/** Success pulse — wheel result revealed, AI suggestions loaded */
export function hapticSuccess(): Promise<void> {
  return run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}

/** Warning pulse — action blocked, missing input */
export function hapticWarning(): Promise<void> {
  return run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
}

/** Error pulse — network failure, destructive action completed */
export function hapticError(): Promise<void> {
  return run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
}

// ── Selection feedback ───────────────────────────────────────────
// Use for scroll snapping, picker changes, and item selection.

/** Soft tick — item selected/deselected in a list */
export function hapticSelect(): Promise<void> {
  return run(() => Haptics.selectionAsync());
}

// ── Semantic aliases ─────────────────────────────────────────────
// Named wrappers so call sites read like intent, not implementation.

/** User presses the Spin button */
export const hapticSpinPress = hapticMedium;

/** Wheel stops — winner is revealed */
export const hapticSpinResult = hapticSuccess;

/** Item checked/unchecked in discover list */
export const hapticItemToggle = hapticSelect;

/** Category card tapped */
export const hapticCardPress = hapticLight;

/** Destructive action confirmed (clear history, delete wheel) */
export const hapticDestructive = hapticError;

/** AI result received */
export const hapticAIResult = hapticSuccess;

/** Settings toggle changed */
export const hapticToggle = hapticLight;

/** Save action completed */
export const hapticSave = hapticMedium;