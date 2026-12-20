import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import Animated, {
    Easing,
    runOnJS,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
    withRepeat,
    withSequence,
    withSpring,
    cancelAnimation,
    interpolate,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Trans, useTranslation } from 'react-i18next';
import AppScreen from '@/components/layout/AppScreen';
import AppButton from '@/components/ui/AppButton';
import WheelCanvas from '@/modules/wheel/components/WheelCanvas';
import { theme } from '@/theme';
import { useWheelDraftStore } from '@/modules/wheel/store/wheelDraftStore';
import type { WheelOption } from '@/modules/wheel/types';
import { saveWheel } from '@/services/storage/savedWheelsStorage';
import { getSettings } from '@/hooks/useSettings';
import { hapticSpinPress } from '@/services/haptics/haptics';
import { useAdStore } from '@/modules/ad/store/adStore';
import { useWheelThemeStore } from '@/modules/wheel/store/wheelThemeStore';
import { getSliceColor, getWheelTheme } from '@/modules/wheel/themes/wheelThemes';
import { preloadSound, playSound } from '@/services/sound/soundManager';

const SPIN_DURATION = 7500;
const TICK_COUNT = 36;
const FRAME_SIZE = 324;
const INNER_RING_SIZE = FRAME_SIZE - 8;
const CANVAS_SIZE = 296;
const HUB_OUTER = 60;
const HUB_MID = 46;
const HUB_CORE = 34;
const TICK_RING_SIZE = FRAME_SIZE + 36;
const WHEEL_TOP_OFFSET = 40;
const SPIN_HINT_RING_SIZE = FRAME_SIZE + 26;

// ── Saved toast ──────────────────────────────────────────────────────────
// Native Alert yerine, uygulamanın kendi görsel diline uygun, üstten süzülerek
// giren/çıkan küçük bir onay rozeti.
const SavedToast = ({ title, onHide }: { title: string; onHide: () => void }) => {
    const { t } = useTranslation();
    const progress = useSharedValue(0);

    useEffect(() => {
        progress.value = withSequence(
            withSpring(1, { damping: 16, stiffness: 240 }),
            withTiming(1, { duration: 1300 }),
            withTiming(0, { duration: 220 }, (finished) => {
                if (finished) runOnJS(onHide)();
            })
        );
    }, []);

    const animatedStyle = useAnimatedStyle(() => ({
        opacity: progress.value,
        transform: [
            { translateY: interpolate(progress.value, [0, 1], [-18, 0]) },
            { scale: interpolate(progress.value, [0, 1], [0.92, 1]) },
        ],
    }));

    return (
        <Animated.View style={[styles.savedToast, animatedStyle]} pointerEvents="none">
            <View style={styles.savedToastIcon}>
                <Ionicons name="checkmark" size={14} color={theme.colors.white} />
            </View>
            <View style={styles.savedToastTextWrap}>
                <Text style={styles.savedToastTitle}>{t('wheelSpin.alerts.saved.title')}</Text>
                <Text style={styles.savedToastMessage} numberOfLines={1}>
                    {t('wheelSpin.alerts.saved.message', { title })}
                </Text>
            </View>
        </Animated.View>
    );
};

export default function WheelSpinScreen() {
    const { t } = useTranslation();
    const insets = useSafeAreaInsets();
    const scrollBottomPadding = insets.bottom + 24;

    const draft = useWheelDraftStore((state) => state.draft);
    const setSpinResult = useWheelDraftStore((state) => state.setSpinResult);
    const recordSpin = useAdStore((state) => state.recordSpin);
    const queuePendingInterstitial = useAdStore((state) => state.queuePendingInterstitial);
    const wheelTheme = useWheelThemeStore((state) => getWheelTheme(state.selectedThemeId));

    const [isSpinning, setIsSpinning] = useState(false);
    const [saving, setSaving] = useState(false);
    const [showAllOptions, setShowAllOptions] = useState(false);
    const [savedToast, setSavedToast] = useState<{ key: number; title: string } | null>(null);

    const OPTIONS_PREVIEW_COUNT = 6;

    const rotation = useSharedValue(0);
    const accumulatedAngle = useRef(0);

    // Elle çevirme (pan gesture) için: son açı, son zaman damgası ve açısal hız.
    const dragLastAngle = useSharedValue(0);
    const dragLastTime = useSharedValue(0);
    const dragVelocity = useSharedValue(0);
    const dragTotalRotation = useSharedValue(0);
    const isDragging = useSharedValue(false);

    useEffect(() => {
        preloadSound('spin');
        preloadSound('result');
        // Intentionally not unloading on unmount — soundManager caches sounds
        // across screens so they replay instantly if the user spins again.
    }, []);

    const glowOpacity = useSharedValue(0.12);
    const glowScale = useSharedValue(1);
    const pointerTranslate = useSharedValue(0);
    const hubScale = useSharedValue(1);
    const ringRotation = useSharedValue(0);

    // Elle çevrilebilir olduğunu göstermek için çarkın etrafında yavaşça
    // dönen ince kesikli halka — kalıcı, sessiz, metinsiz bir görsel ipucu.
    const spinHintRotation = useSharedValue(0);

    useEffect(() => {
        spinHintRotation.value = withRepeat(
            withTiming(360, { duration: 14000, easing: Easing.linear }),
            -1,
            false
        );
    }, [spinHintRotation]);

    const spinHintStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${spinHintRotation.value}deg` }],
    }));

    const filledOptions = useMemo(
        () => draft.options.filter((o: WheelOption) => o.label.trim().length > 0),
        [draft.options]
    );

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${rotation.value}deg` }],
    }));

    const ringStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${ringRotation.value}deg` }],
    }));

    const glowStyle = useAnimatedStyle(() => ({
        opacity: glowOpacity.value,
        transform: [{ scale: glowScale.value }],
    }));

    const outerGlowStyle = useAnimatedStyle(() => ({
        opacity: interpolate(glowOpacity.value, [0.12, 0.35], [0.06, 0.16]),
        transform: [{ scale: interpolate(glowScale.value, [1, 1.15], [1, 1.22]) }],
    }));

    const pointerStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: pointerTranslate.value }],
    }));

    const hubStyle = useAnimatedStyle(() => ({
        transform: [{ scale: hubScale.value }],
    }));

    const handleSpinEnd = useCallback(
        async (winnerIndex: number) => {
            const winner = filledOptions[winnerIndex];
            if (!winner) return;

            setSpinResult(winner);
            setIsSpinning(false);

            glowOpacity.value = withTiming(0.12, { duration: 800 });
            glowScale.value = withTiming(1, { duration: 800 });
            pointerTranslate.value = withSpring(0);
            hubScale.value = withSpring(1);

            const shouldShow = recordSpin();
            if (shouldShow) queuePendingInterstitial();
            useAdStore.getState().armAppOpenAd();

            setTimeout(() => {
                router.push('/wheel/result');
            }, 280);
        },
        [
            filledOptions,
            setSpinResult,
            glowOpacity,
            glowScale,
            pointerTranslate,
            hubScale,
            recordSpin,
            queuePendingInterstitial,
        ]
    );

    // Buton ile veya elle çevirerek tetiklenen spin'in ortak animasyon mantığı.
    // İkisi de AYNI süre/easing/tur sayısıyla döner — sadece yön (direction)
    // elle çevirmede kullanıcının bıraktığı hıza göre belirlenir.
    const startSpinAnimation = useCallback(
        (winnerIndex: number, direction: 1 | -1) => {
            setIsSpinning(true);
            playSound('spin');

            glowOpacity.value = withRepeat(
                withSequence(
                    withTiming(0.35, { duration: 700, easing: Easing.inOut(Easing.sin) }),
                    withTiming(0.18, { duration: 700, easing: Easing.inOut(Easing.sin) })
                ),
                -1,
                true
            );

            glowScale.value = withRepeat(
                withSequence(
                    withTiming(1.15, { duration: 900, easing: Easing.inOut(Easing.sin) }),
                    withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) })
                ),
                -1,
                true
            );

            pointerTranslate.value = withRepeat(
                withSequence(
                    withTiming(-8, { duration: 70, easing: Easing.out(Easing.cubic) }),
                    withSpring(0, { damping: 6, stiffness: 400 })
                ),
                -1,
                false
            );

            hubScale.value = withRepeat(
                withSequence(
                    withTiming(1.12, { duration: 600 }),
                    withTiming(1, { duration: 600 })
                ),
                -1,
                true
            );

            ringRotation.value = withTiming(ringRotation.value - 360 * direction, {
                duration: SPIN_DURATION * 0.6,
                easing: Easing.linear,
            });

            const sliceDeg = 360 / filledOptions.length;
            const winnerMid = winnerIndex * sliceDeg + sliceDeg / 2;

            const normalizedNow = ((accumulatedAngle.current % 360) + 360) % 360;
            const targetNorm = (360 - winnerMid + 360) % 360;

            let delta = targetNorm - normalizedNow;
            if (direction === 1) {
                if (delta <= 0) delta += 360;
            } else {
                if (delta >= 0) delta -= 360;
            }

            const extraTurns = (8 + Math.floor(Math.random() * 5)) * 360 * direction;
            const totalDelta = extraTurns + delta;
            const newTarget = accumulatedAngle.current + totalDelta;

            accumulatedAngle.current = newTarget;

            rotation.value = withTiming(
                newTarget,
                {
                    duration: SPIN_DURATION,
                    easing: Easing.bezier(0.17, 0.67, 0.12, 1),
                },
                (finished) => {
                    'worklet';
                    if (finished) {
                        runOnJS(handleSpinEnd)(winnerIndex);
                    }
                }
            );
        },
        [
            filledOptions,
            rotation,
            accumulatedAngle,
            glowOpacity,
            glowScale,
            pointerTranslate,
            hubScale,
            ringRotation,
            handleSpinEnd,
        ]
    );

    // Elle çevirip bıraktığında (eşiği geçen gerçek bir "fırlatma" ise) çağrılır.
    // Kazananı rastgele seçip AYNI startSpinAnimation'ı kullanır — böylece hız/süre
    // butonla birebir aynı olur, sadece yön flick'in yönüne göre belirlenir.
    const commitManualSpin = useCallback(
        (direction: 1 | -1) => {
            if (isSpinning || filledOptions.length < 2) return;
            const winnerIndex = Math.floor(Math.random() * filledOptions.length);
            startSpinAnimation(winnerIndex, direction);
        },
        [isSpinning, filledOptions, startSpinAnimation]
    );

    // Sürükleme bittiğinde (eşiği geçmese bile) çarkın son bıraktığı açıyı
    // accumulatedAngle ile senkron tut ki bir sonraki buton/flick spin'i
    // yanlış bir başlangıç noktasından hesaplanmasın.
    const syncAccumulatedAngle = useCallback(() => {
        accumulatedAngle.current = rotation.value;
    }, [rotation]);

    // Bir sürüklemenin "gerçek bir çevirme" sayılması için gereken eşikler.
    // Bunların altında kalan ufak dokunuş/kaydırmalar spin tetiklemez —
    // çark sadece elin altında hafifçe kayar ve öylece kalır.
    const MIN_DRAG_ROTATION_DEG = 40;
    const MIN_RELEASE_VELOCITY = 250; // derece/saniye

    const panGesture = Gesture.Pan()
        .minDistance(6)
        .onBegin((e) => {
            'worklet';
            if (isSpinning || filledOptions.length < 2) return;
            isDragging.value = true;
            cancelAnimation(rotation);
            const cx = FRAME_SIZE / 2;
            const cy = FRAME_SIZE / 2;
            dragLastAngle.value = (Math.atan2(e.y - cy, e.x - cx) * 180) / Math.PI;
            dragLastTime.value = Date.now();
            dragVelocity.value = 0;
            dragTotalRotation.value = 0;
        })
        .onUpdate((e) => {
            'worklet';
            if (!isDragging.value) return;
            const cx = FRAME_SIZE / 2;
            const cy = FRAME_SIZE / 2;
            const angle = (Math.atan2(e.y - cy, e.x - cx) * 180) / Math.PI;

            let delta = angle - dragLastAngle.value;
            if (delta > 180) delta -= 360;
            if (delta < -180) delta += 360;

            // Parmağın altında çark canlı takip eder (sadece görsel, henüz
            // bir spin tetiklenmiş değil).
            rotation.value += delta;
            dragTotalRotation.value += Math.abs(delta);

            const now = Date.now();
            const dt = now - dragLastTime.value;
            if (dt > 0) {
                dragVelocity.value = (delta / dt) * 1000; // derece/saniye
            }
            dragLastAngle.value = angle;
            dragLastTime.value = now;
        })
        .onFinalize(() => {
            'worklet';
            if (!isDragging.value) return;
            isDragging.value = false;
            runOnJS(syncAccumulatedAngle)();

            const rotatedEnough = dragTotalRotation.value >= MIN_DRAG_ROTATION_DEG;
            const releasedFast = Math.abs(dragVelocity.value) >= MIN_RELEASE_VELOCITY;

            if (!rotatedEnough || !releasedFast) {
                // Yetersiz bir dokunuş/kaydırma — spin tetikleme, çark olduğu
                // yerde kalır.
                return;
            }

            const direction = dragVelocity.value >= 0 ? 1 : -1;
            runOnJS(commitManualSpin)(direction);
        })
        .enabled(!isSpinning && filledOptions.length >= 2);

    const onSpin = async () => {
        if (isSpinning) return;
        hapticSpinPress();

        if (filledOptions.length < 2) {
            Alert.alert(t('wheelSpin.alerts.invalidWheel.title'), t('wheelSpin.alerts.invalidWheel.message'));
            router.replace('/wheel/create');
            return;
        }

        const winnerIndex = Math.floor(Math.random() * filledOptions.length);

        const settings = await getSettings();
        if (!settings.showResultAnimation) {
            const winner = filledOptions[winnerIndex];
            if (!winner) return;
            setSpinResult(winner);
            router.push('/wheel/result');
            return;
        }

        startSpinAnimation(winnerIndex, 1);
    };

    const onSaveWheel = async () => {
        const title = draft.title.trim();

        if (!title) {
            Alert.alert(
                t('wheelSpin.alerts.titleRequired.title'),
                t('wheelSpin.alerts.titleRequired.message'),
                [{ text: t('wheelSpin.alerts.ok') }]
            );
            return;
        }

        if (filledOptions.length < 2) {
            Alert.alert(t('wheelSpin.alerts.invalidWheel.title'), t('wheelSpin.alerts.invalidWheel.message'));
            return;
        }

        setSaving(true);

        await saveWheel({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            title,
            options: filledOptions.map((o) => o.label),
            createdAt: Date.now(),
        });

        setSaving(false);

        setSavedToast({ key: Date.now(), title });
    };

    const ticks = useMemo(
        () =>
            Array.from({ length: TICK_COUNT }, (_, i) => ({
                angle: (i * 360) / TICK_COUNT,
                isMajor: i % 3 === 0,
            })),
        []
    );

    return (
        <AppScreen>
            {savedToast && (
                <View style={[styles.savedToastSlot, { top: insets.top + theme.spacing.sm }]} pointerEvents="none">
                    <SavedToast
                        key={savedToast.key}
                        title={savedToast.title}
                        onHide={() => setSavedToast(null)}
                    />
                </View>
            )}

            <ScrollView
                contentContainerStyle={[styles.scrollContent, { paddingBottom: scrollBottomPadding }]}
                showsVerticalScrollIndicator={false}
            >
                <View style={styles.topCard}>
                    <View style={styles.eyebrowRow}>
                        <View style={styles.modePill}>
                            <View style={[styles.modeDot, isSpinning && styles.modeDotLive]} />
                            <Text style={styles.eyebrow}>{t('wheelSpin.eyebrow')}</Text>
                        </View>

                        <View style={[styles.liveBadge, isSpinning && styles.liveBadgeActive]}>
                            <Text
                                style={[
                                    styles.liveBadgeText,
                                    isSpinning && styles.liveBadgeTextActive,
                                ]}
                            >
                                {isSpinning ? t('wheelSpin.live') : t('wheelSpin.ready')}
                            </Text>
                        </View>
                    </View>

                    <Text style={styles.titleText} numberOfLines={1}>
                        {draft.title.trim() || t('wheelSpin.untitledWheel')}
                    </Text>

                    <Text style={styles.subtitle}>
                        <Trans
                            i18nKey="wheelSpin.subtitle"
                            components={{ bold: <Text style={styles.subtitleHighlight} /> }}
                        />
                    </Text>
                </View>

                <View style={styles.wheelShell}>
                    <Animated.View style={[styles.wheelGlowOuter, outerGlowStyle, { backgroundColor: wheelTheme.glowOuter }]} />
                    <Animated.View style={[styles.wheelGlow, glowStyle, { backgroundColor: wheelTheme.glowInner }]} />

                    <Animated.View style={[styles.tickRing, ringStyle]}>
                        {ticks.map(({ angle, isMajor }) => (
                            <View
                                key={angle}
                                style={[
                                    styles.tickWrapper,
                                    { transform: [{ rotate: `${angle}deg` }] },
                                ]}
                            >
                                <View style={[styles.tick, isMajor ? styles.tickMajor : styles.tickMinor]} />
                            </View>
                        ))}
                    </Animated.View>

                    <Animated.View style={[styles.pointerWrap, pointerStyle]}>
                        <View style={styles.pointerGlow} />
                        <View style={styles.pointerStem} />
                        <View style={styles.pointerTriangle} />
                    </Animated.View>

                    <GestureDetector gesture={panGesture}>
                        <View style={[styles.wheelFrame, { borderColor: wheelTheme.frameBorder, shadowColor: wheelTheme.glowColor }]}>
                            <View style={[styles.wheelInnerRing, { borderColor: wheelTheme.innerRingBorder }]}>
                                <Animated.View style={animatedStyle}>
                                    <WheelCanvas options={filledOptions} size={CANVAS_SIZE} />
                                </Animated.View>
                            </View>
                        </View>
                    </GestureDetector>

                    <Animated.View style={[styles.centerHub, hubStyle]}>
                        <View style={styles.centerHubRing}>
                            <View style={styles.centerHubCore}>
                                <Text style={styles.centerDotText}>{isSpinning ? '✦' : '⚡'}</Text>
                            </View>
                        </View>
                    </Animated.View>

                    {!isSpinning && (
                        <Animated.View style={[styles.spinHintRing, spinHintStyle]} pointerEvents="none">
                            <Svg width={SPIN_HINT_RING_SIZE} height={SPIN_HINT_RING_SIZE}>
                                <Circle
                                    cx={SPIN_HINT_RING_SIZE / 2}
                                    cy={SPIN_HINT_RING_SIZE / 2}
                                    r={SPIN_HINT_RING_SIZE / 2 - 1.5}
                                    fill="none"
                                    stroke={theme.colors.primary}
                                    strokeWidth={2}
                                    strokeLinecap="round"
                                    strokeDasharray="1.5, 11"
                                    opacity={0.4}
                                />
                                <Circle
                                    cx={SPIN_HINT_RING_SIZE / 2}
                                    cy={1.5}
                                    r={2.5}
                                    fill={theme.colors.primary}
                                    opacity={0.85}
                                />
                            </Svg>
                        </Animated.View>
                    )}
                </View>

                <TouchableOpacity
                    activeOpacity={0.85}
                    style={styles.themeBtn}
                    disabled={isSpinning}
                    onPress={() => router.push('/wheel/themes')}
                >
                    <Ionicons name="color-palette" size={16} color={theme.colors.text} />
                    <Text style={styles.themeBtnText}>
                        {t('wheelSpin.themeButton')}
                    </Text>
                    <View style={styles.themeBtnDots}>
                        {wheelTheme.segmentColors.slice(0, 4).map((color) => (
                            <View key={color} style={[styles.themeBtnDot, { backgroundColor: color }]} />
                        ))}
                    </View>
                    <Ionicons name="chevron-forward" size={14} color={theme.colors.textMuted} />
                </TouchableOpacity>

                <View style={styles.optionsCard}>
                    <View style={styles.optionsHeader}>
                        <Text style={styles.optionsTitle}>{t('wheelSpin.includedOptions')}</Text>
                        <View style={styles.optionsCountBadge}>
                            <Text style={styles.optionsCount}>{t('wheelSpin.optionsTotal', { count: filledOptions.length })}</Text>
                        </View>
                    </View>

                    <View style={styles.optionTags}>
                        {(showAllOptions
                            ? filledOptions
                            : filledOptions.slice(0, OPTIONS_PREVIEW_COUNT)
                        ).map((option: WheelOption, i: number) => (
                            <View
                                key={option.id}
                                style={[
                                    styles.optionTag,
                                    {
                                        borderColor: getSliceColor(wheelTheme.segmentColors, i, filledOptions.length) + '55',
                                    },
                                ]}
                            >
                                <View
                                    style={[
                                        styles.optionDot,
                                        {
                                            backgroundColor: getSliceColor(wheelTheme.segmentColors, i, filledOptions.length),
                                        },
                                    ]}
                                />
                                <Text style={styles.optionTagText} numberOfLines={1}>
                                    {option.label}
                                </Text>
                            </View>
                        ))}
                    </View>

                    {filledOptions.length > OPTIONS_PREVIEW_COUNT ? (
                        <TouchableOpacity
                            activeOpacity={0.75}
                            onPress={() => setShowAllOptions((prev) => !prev)}
                            style={styles.showMoreBtn}
                        >
                            <Text style={styles.showMoreText}>
                                {showAllOptions
                                    ? t('wheelSpin.showLess')
                                    : t('wheelSpin.showMore', { count: filledOptions.length - OPTIONS_PREVIEW_COUNT })}
                            </Text>
                            <Ionicons
                                name={showAllOptions ? 'chevron-up' : 'chevron-down'}
                                size={14}
                                color={theme.colors.primary}
                            />
                        </TouchableOpacity>
                    ) : null}
                </View>

                <View style={styles.footerActions}>
                    <AppButton
                        title={isSpinning ? t('wheelSpin.spinning') : t('wheelSpin.spinNow')}
                        onPress={onSpin}
                        loading={isSpinning}
                    />
                    <AppButton
                        title={t('wheelSpin.saveWheel')}
                        variant="secondary"
                        onPress={onSaveWheel}
                        loading={saving}
                        disabled={isSpinning}
                        style={{ marginTop: theme.spacing.sm }}
                    />
                    <AppButton
                        title={t('wheelSpin.backToEdit')}
                        variant="ghost"
                        onPress={() => router.back()}
                        style={{ marginTop: theme.spacing.xs }}
                        disabled={isSpinning}
                    />
                </View>
            </ScrollView>
        </AppScreen>
    );
}

const styles = StyleSheet.create({
    scrollContent: {
        flexGrow: 1,
    },
    savedToastSlot: {
        position: 'absolute',
        left: theme.spacing.lg,
        right: theme.spacing.lg,
        zIndex: 20,
        alignItems: 'center',
    },
    savedToast: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.spacing.sm,
        alignSelf: 'stretch',
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xxl,
        borderWidth: 1,
        borderColor: theme.colors.border,
        paddingVertical: 10,
        paddingHorizontal: theme.spacing.md,
        ...theme.shadow.card,
    },
    savedToastIcon: {
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: theme.colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    savedToastTextWrap: {
        flex: 1,
    },
    savedToastTitle: {
        color: theme.colors.text,
        fontSize: theme.typography.body,
        fontWeight: '700',
    },
    savedToastMessage: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.caption,
        marginTop: 1,
    },
    topCard: {
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.radius.xxl,
        padding: theme.spacing.lg,
        borderWidth: 1,
        borderColor: theme.colors.border,
        marginTop: theme.spacing.md,
        marginBottom: theme.spacing.lg,
        ...theme.shadow.card,
    },
    eyebrowRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: theme.spacing.sm,
    },
    modePill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    modeDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: theme.colors.primary,
        opacity: 0.5,
    },
    modeDotLive: {
        backgroundColor: '#22C55E',
        opacity: 1,
    },
    eyebrow: {
        color: theme.colors.primary,
        fontSize: theme.typography.caption,
        fontWeight: '800',
        letterSpacing: 1.3,
    },
    liveBadge: {
        backgroundColor: 'rgba(91,124,255,0.10)',
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 5,
    },
    liveBadgeActive: {
        backgroundColor: 'rgba(34,197,94,0.13)',
        borderColor: 'rgba(34,197,94,0.4)',
    },
    liveBadgeText: {
        color: theme.colors.text,
        fontSize: 11,
        fontWeight: '800',
        letterSpacing: 0.6,
    },
    liveBadgeTextActive: {
        color: '#22C55E',
    },
    titleText: {
        color: theme.colors.text,
        fontSize: theme.typography.title,
        fontWeight: '800',
        marginBottom: theme.spacing.xs,
    },
    subtitle: {
        color: theme.colors.textMuted,
        fontSize: theme.typography.body,
        lineHeight: 22,
    },
    subtitleHighlight: {
        color: theme.colors.primary,
        fontWeight: '800',
    },
    themeBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'center',
        gap: 8,
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.pill,
        paddingHorizontal: 14,
        paddingVertical: 9,
        marginBottom: theme.spacing.lg,
    },
    themeBtnText: {
        color: theme.colors.text,
        fontSize: theme.typography.caption,
        fontWeight: '800',
    },
    themeBtnDots: {
        flexDirection: 'row',
        gap: 3,
    },
    themeBtnDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    wheelShell: {
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: theme.spacing.xl,
        paddingTop: WHEEL_TOP_OFFSET,
        paddingBottom: 16,
    },
    spinHintRing: {
        position: 'absolute',
        width: SPIN_HINT_RING_SIZE,
        height: SPIN_HINT_RING_SIZE,
        top: WHEEL_TOP_OFFSET + FRAME_SIZE / 2 - SPIN_HINT_RING_SIZE / 2,
    },
    wheelGlowOuter: {
        position: 'absolute',
        width: FRAME_SIZE + 80,
        height: FRAME_SIZE + 80,
        borderRadius: (FRAME_SIZE + 80) / 2,
        backgroundColor: 'rgba(91,124,255,0.15)',
        top: WHEEL_TOP_OFFSET + FRAME_SIZE / 2 - (FRAME_SIZE + 80) / 2,
    },
    wheelGlow: {
        position: 'absolute',
        width: FRAME_SIZE + 20,
        height: FRAME_SIZE + 20,
        borderRadius: (FRAME_SIZE + 20) / 2,
        backgroundColor: 'rgba(91,124,255,0.22)',
        top: WHEEL_TOP_OFFSET + FRAME_SIZE / 2 - (FRAME_SIZE + 20) / 2,
    },
    tickRing: {
        position: 'absolute',
        width: TICK_RING_SIZE,
        height: TICK_RING_SIZE,
        top: WHEEL_TOP_OFFSET + FRAME_SIZE / 2 - TICK_RING_SIZE / 2,
    },
    tickWrapper: {
        position: 'absolute',
        width: TICK_RING_SIZE,
        height: TICK_RING_SIZE,
        top: 0,
        left: 0,
        alignItems: 'center',
    },
    tick: {
        position: 'absolute',
        top: 0,
        borderRadius: 1,
        backgroundColor: 'rgba(255,255,255,0.18)',
    },
    tickMajor: {
        width: 2,
        height: 8,
        backgroundColor: 'rgba(255,255,255,0.32)',
    },
    tickMinor: {
        width: 1.5,
        height: 5,
    },
    pointerWrap: {
        position: 'absolute',
        top: 26,
        zIndex: 20,
        alignItems: 'center',
    },
    pointerGlow: {
        position: 'absolute',
        top: 10,
        alignSelf: 'center',
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    pointerStem: {
        width: 5,
        height: 9,
        backgroundColor: theme.colors.white,
        borderTopLeftRadius: 3,
        borderTopRightRadius: 3,
    },
    pointerTriangle: {
        width: 0,
        height: 0,
        borderLeftWidth: 12,
        borderRightWidth: 12,
        borderTopWidth: 22,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderTopColor: theme.colors.white,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.4,
        shadowRadius: 4,
    },
    wheelFrame: {
        width: FRAME_SIZE,
        height: FRAME_SIZE,
        borderRadius: FRAME_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.surface,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.10)',
        shadowColor: theme.colors.primary,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.28,
        shadowRadius: 24,
        elevation: 14,
    },
    wheelInnerRing: {
        width: INNER_RING_SIZE,
        height: INNER_RING_SIZE,
        borderRadius: INNER_RING_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: 'rgba(91,124,255,0.18)',
        overflow: 'hidden',
    },
    centerHub: {
        position: 'absolute',
        width: HUB_OUTER,
        height: HUB_OUTER,
        borderRadius: HUB_OUTER / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.background,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.14)',
        left: '50%',
        marginLeft: -HUB_OUTER / 2,
        top: WHEEL_TOP_OFFSET + FRAME_SIZE / 2 - HUB_OUTER / 2,
        zIndex: 15,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.45,
        shadowRadius: 10,
        elevation: 10,
    },
    centerHubRing: {
        width: HUB_MID,
        height: HUB_MID,
        borderRadius: HUB_MID / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.surfaceAlt,
        borderWidth: 1,
        borderColor: 'rgba(91,124,255,0.25)',
    },
    centerHubCore: {
        width: HUB_CORE,
        height: HUB_CORE,
        borderRadius: HUB_CORE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: theme.colors.surface,
    },
    centerDotText: {
        fontSize: 18,
    },
    optionsCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radius.xl,
        padding: theme.spacing.md,
        borderWidth: 1,
        borderColor: theme.colors.border,
        marginBottom: theme.spacing.lg,
        ...theme.shadow.card,
    },
    optionsHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: theme.spacing.md,
    },
    optionsTitle: {
        color: theme.colors.text,
        fontSize: theme.typography.subheading,
        fontWeight: '700',
    },
    optionsCountBadge: {
        backgroundColor: 'rgba(91,124,255,0.12)',
        borderRadius: theme.radius.pill,
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderWidth: 1,
        borderColor: 'rgba(91,124,255,0.22)',
    },
    optionsCount: {
        color: theme.colors.primary,
        fontSize: theme.typography.caption,
        fontWeight: '700',
    },
    optionTags: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: theme.spacing.sm,
    },
    optionTag: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.radius.pill,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderWidth: 1,
        gap: 6,
    },
    optionDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },
    optionTagText: {
        color: theme.colors.text,
        fontSize: theme.typography.caption,
        fontWeight: '700',
        maxWidth: 120,
    },
    footerActions: {
        marginTop: theme.spacing.sm,
    },
    showMoreBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        marginTop: theme.spacing.md,
        paddingVertical: theme.spacing.sm,
        borderTopWidth: 1,
        borderTopColor: theme.colors.border,
    },
    showMoreText: {
        color: theme.colors.primary,
        fontSize: theme.typography.caption,
        fontWeight: '700',
    },
});