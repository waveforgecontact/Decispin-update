import { createAudioPlayer, setAudioModeAsync, AudioPlayer, AudioSource } from 'expo-audio';
import { getSettings } from '@/hooks/useSettings';

/**
 * Central registry of all sound effects used in the app.
 * Add a new key here + its file in assets/sounds/ to register a new effect.
 */
export type SoundKey = 'spin' | 'win' | 'result';
// Example of how this grows over time:
// export type SoundKey = 'spin' | 'win' | 'buttonTap';

const SOUND_SOURCES: Record<SoundKey, AudioSource> = {
    spin: require('../../../assets/sounds/spin.mp3'),
    win: require('../../../assets/sounds/win.mp3'),
    result: require('../../../assets/sounds/tada.mp3'),
    // buttonTap: require('../../../assets/sounds/button-tap.mp3'),
};

const playerCache = new Map<SoundKey, AudioPlayer>();
let audioModeConfigured = false;

async function ensureAudioMode() {
    if (audioModeConfigured) return;
    audioModeConfigured = true;
    try {
        await setAudioModeAsync({ playsInSilentMode: true });
    } catch {
        // ignore — worst case sounds are silent in silent mode
    }
}

/** Preload a single sound so it plays instantly the first time it's used. */
export async function preloadSound(key: SoundKey) {
    if (playerCache.has(key)) return;
    await ensureAudioMode();
    try {
        const player = createAudioPlayer(SOUND_SOURCES[key]);
        playerCache.set(key, player);
    } catch {
        // ignore load errors — playSound will just no-op if this failed
    }
}

/** Preload several sounds at once, e.g. on screen mount. */
export async function preloadSounds(keys: SoundKey[]) {
    await Promise.all(keys.map(preloadSound));
}

/** Play a sound from the start. Loads it on demand if it wasn't preloaded. Does nothing if the user has sound effects turned off in Settings. */
export async function playSound(key: SoundKey) {
    const settings = await getSettings();
    if (settings.soundEffects === false) return;

    let player = playerCache.get(key);

    if (!player) {
        await preloadSound(key);
        player = playerCache.get(key);
        if (!player) return;
    }

    try {
        player.seekTo(0);
        player.play();
    } catch {
        // ignore playback errors (e.g. silent mode edge cases)
    }
}

/** Unload every cached sound. Call this only on full app teardown, not per-screen. */
export async function unloadAllSounds() {
    playerCache.forEach((player) => {
        try {
            player.remove();
        } catch {
            // ignore
        }
    });
    playerCache.clear();
}