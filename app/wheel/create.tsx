import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  LayoutAnimation,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import Svg, { Circle, Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/layout/AppScreen';
import { theme } from '@/theme';
import { useWheelDraftStore } from '@/modules/wheel/store/wheelDraftStore';
import type { WheelOption } from '@/modules/wheel/types';

const MAX_OPTIONS = 12;
const MAX_LABEL_LENGTH = 40;
const MAX_TITLE_LENGTH = 60;

const SEGMENT_COLORS = [
  '#5B7CFF', '#7C5CFF', '#22C55E', '#F59E0B',
  '#EF4444', '#06B6D4', '#EC4899', '#8B5CF6',
  '#F97316', '#14B8A6', '#84CC16', '#A855F7',
];

// Hızlı başlangıç şablonları. Başlık ve seçenek metinleri i18n'den gelir:
// wheelCreate.templates.<id>.title / .options (seçenekler virgülle ayrılmış).
// "blank" her zaman en başta: boş çark oluşturma ekranı.
const TEMPLATES = [
  { id: 'blank', emoji: '✨' },
  { id: 'yesNo', emoji: '👍' },
  { id: 'food', emoji: '🍕' },
  { id: 'activity', emoji: '🎉' },
  { id: 'movie', emoji: '🎬' },
  { id: 'dice', emoji: '🎲' },
] as const;

/* ───────────────────────── Canlı çark önizlemesi ───────────────────────── */

const PREVIEW_W = 104;
const PREVIEW_H = 112;
const CX = PREVIEW_W / 2;
const CY = 60;
const R = 44;

const polar = (a: number) => ({ x: CX + R * Math.cos(a), y: CY + R * Math.sin(a) });

const slicePath = (start: number, end: number) => {
  const s = polar(start);
  const e = polar(end);
  const large = end - start > Math.PI ? 1 : 0;
  return `M ${CX} ${CY} L ${s.x} ${s.y} A ${R} ${R} 0 ${large} 1 ${e.x} ${e.y} Z`;
};

function WheelPreview({ colors }: { colors: string[] }) {
  const n = colors.length;

  return (
    <View style={styles.previewWrap}>
      <Svg width={PREVIEW_W} height={PREVIEW_H}>
        {n === 0 && (
          <Circle
            cx={CX}
            cy={CY}
            r={R}
            fill={theme.colors.surfaceAlt}
            stroke={theme.colors.border}
            strokeWidth={2}
          />
        )}

        {n === 1 && <Circle cx={CX} cy={CY} r={R} fill={colors[0]} />}

        {n >= 2 &&
          colors.map((color, i) => {
            const step = (Math.PI * 2) / n;
            const start = -Math.PI / 2 + i * step;
            return (
              <Path
                key={i}
                d={slicePath(start, start + step)}
                fill={color}
                stroke={theme.colors.background}
                strokeWidth={1.5}
              />
            );
          })}

        {/* merkez */}
        <Circle cx={CX} cy={CY} r={9} fill={theme.colors.background} />
        {/* ok */}
        <Path d={`M ${CX - 8} 8 L ${CX + 8} 8 L ${CX} 24 Z`} fill={theme.colors.primary} />
      </Svg>
    </View>
  );
}

/* ───────────────────────────────── Ekran ───────────────────────────────── */

export default function WheelCreateScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const footerBottomPadding = insets.bottom + 8;

  const draft = useWheelDraftStore((state) => state.draft);
  const setTitle = useWheelDraftStore((state) => state.setTitle);
  const updateOption = useWheelDraftStore((state) => state.updateOption);
  const addOption = useWheelDraftStore((state) => state.addOption);
  const removeOption = useWheelDraftStore((state) => state.removeOption);

  const inputRefs = useRef<Record<string, TextInput | null>>({});
  const [showNotEnough, setShowNotEnough] = useState(false);

  // Ekran açıldığında draft tamamen boşsa varsayılan olarak "Ne yesem" şablonu yüklenir
  const startedEmpty = useRef(
    draft.options.every((o: WheelOption) => o.label.trim().length === 0),
  ).current;

  const options: WheelOption[] = draft.options;
  const filledCount = options.filter((o) => o.label.trim().length > 0).length;
  const canAdd = options.length < MAX_OPTIONS;
  const canContinue = filledCount >= 2;

  const previewColors = useMemo(
    () =>
      options
        .map((o, i) => ({ filled: o.label.trim().length > 0, color: SEGMENT_COLORS[i % SEGMENT_COLORS.length] }))
        .filter((x) => x.filled)
        .map((x) => x.color),
    [options],
  );

  // Satır eklenince/silinince yumuşak geçiş
  useEffect(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
  }, [options.length]);

  // Otomatik büyüyen liste: son satıra yazı girilince altına boş satır açılır.
  // Ayrı bir "Ekle" butonuna gerek kalmaz.
  useEffect(() => {
    const last = options[options.length - 1];
    if (last && last.label.trim().length > 0 && options.length < MAX_OPTIONS) {
      addOption();
    }
  }, [options, addOption]);

  // Boş çark: başlığı temizler, tüm seçenekleri boşaltır, fazla satırları siler
  // (en az 2 satır kalır) ve ilk satıra odaklanır.
  const applyBlank = () => {
    setTitle('');

    // Önce tüm etiketleri boşalt
    useWheelDraftStore.getState().draft.options.forEach((o: WheelOption) => {
      updateOption(o.id, '');
    });

    // 2'den fazla satır varsa fazlalıkları sil (sonsuz döngüye karşı sınırlı)
    for (
      let i = 0;
      i < MAX_OPTIONS && useWheelDraftStore.getState().draft.options.length > 2;
      i++
    ) {
      const list = useWheelDraftStore.getState().draft.options;
      removeOption(list[list.length - 1].id);
    }

    // 2'den az satır varsa tamamla
    for (
      let i = 0;
      i < MAX_OPTIONS && useWheelDraftStore.getState().draft.options.length < 2;
      i++
    ) {
      addOption();
    }

    // State güncellendikten sonra ilk satıra odaklan
    setTimeout(() => {
      const first = useWheelDraftStore.getState().draft.options[0];
      if (first) inputRefs.current[first.id]?.focus();
    }, 50);
  };

  const applyTemplate = (tpl: (typeof TEMPLATES)[number]) => {
    if (tpl.id === 'blank') {
      applyBlank();
      return;
    }

    const title = t(`wheelCreate.templates.${tpl.id}.title`);
    const labels = t(`wheelCreate.templates.${tpl.id}.options`)
      .split(',')
      .map((s) => s.trim().slice(0, MAX_LABEL_LENGTH))
      .filter(Boolean)
      .slice(0, MAX_OPTIONS);

    setTitle(title.slice(0, MAX_TITLE_LENGTH));

    // Yeterli satır yoksa aç (sonsuz döngüye karşı sınırlı)
    for (
      let i = 0;
      i < MAX_OPTIONS && useWheelDraftStore.getState().draft.options.length < labels.length;
      i++
    ) {
      addOption();
    }

    useWheelDraftStore.getState().draft.options.forEach((o: WheelOption, i: number) => {
      updateOption(o.id, labels[i] ?? '');
    });

    Keyboard.dismiss();
  };

  // İlk açılışta (draft boşsa) varsayılan olarak "food" (Ne yesem) şablonunu uygula
  useEffect(() => {
    if (startedEmpty) {
      const food = TEMPLATES.find((tpl) => tpl.id === 'food');
      if (food) applyTemplate(food);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // "+" butonu: yeni boş satır ekler ve ona odaklanır.
  const onAddPress = () => {
    if (useWheelDraftStore.getState().draft.options.length >= MAX_OPTIONS) return;
    addOption();
    setTimeout(() => {
      const list = useWheelDraftStore.getState().draft.options;
      const last = list[list.length - 1];
      if (last) inputRefs.current[last.id]?.focus();
    }, 50);
  };

  const onContinue = () => {
    Keyboard.dismiss();
    if (!canContinue) {
      setShowNotEnough(true);
      return;
    }
    router.push('/wheel/spin');
  };

  const statusText = !canAdd
    ? t('wheelCreate.maxLimit', { max: MAX_OPTIONS })
    : filledCount < 2
      ? t('wheelCreate.moreNeeded', { count: 2 - filledCount })
      : t('wheelCreate.readyToSpin', { count: filledCount });

  return (
    <AppScreen>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <View style={styles.screenWrap}>
          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          >
            {/* ── Önizleme + başlık ── */}
            <View style={styles.topRow}>
              <WheelPreview colors={previewColors} />

              <View style={styles.topRight}>
                <View style={styles.titleInputWrap}>
                  <TextInput
                    style={styles.titleInput}
                    placeholder={t('wheelCreate.titlePlaceholder')}
                    placeholderTextColor={theme.colors.textMuted}
                    value={draft.title}
                    onChangeText={(text) => setTitle(text.slice(0, MAX_TITLE_LENGTH))}
                    returnKeyType="next"
                    onSubmitEditing={() => {
                      const first = options[0];
                      if (first) inputRefs.current[first.id]?.focus();
                    }}
                    maxLength={MAX_TITLE_LENGTH}
                    autoCorrect={false}
                    autoCapitalize="sentences"
                  />
                </View>
                <Text style={[styles.status, canContinue && styles.statusReady]}>{statusText}</Text>
              </View>
            </View>

            {/* ── Hızlı başlangıç şablonları ── */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.chipsRow}
              style={styles.chipsScroll}
            >
              {TEMPLATES.map((tpl) => (
                <TouchableOpacity
                  key={tpl.id}
                  activeOpacity={0.75}
                  style={styles.chip}
                  onPress={() => applyTemplate(tpl)}
                >
                  <Text style={styles.chipEmoji}>{tpl.emoji}</Text>
                  <Text style={styles.chipText}>
                    {t(`wheelCreate.templates.${tpl.id}.title`)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* ── Seçenekler ── */}
            <View style={styles.optionsList}>
              {options.map((option, index) => {
                const isFilled = option.label.trim().length > 0;
                const isLast = index === options.length - 1;
                const isGhost = !isFilled && isLast && filledCount > 0;
                const color = SEGMENT_COLORS[index % SEGMENT_COLORS.length];

                return (
                  <View
                    key={option.id}
                    style={[
                      styles.optionRow,
                      isFilled && { borderColor: color + '66' },
                      isGhost && styles.optionRowGhost,
                    ]}
                  >
                    <View
                      style={[
                        styles.optionDot,
                        { backgroundColor: isFilled ? color : theme.colors.border },
                      ]}
                    />

                    <TextInput
                      ref={(ref) => { inputRefs.current[option.id] = ref; }}
                      style={styles.optionInput}
                      placeholder={t('wheelCreate.optionPlaceholder', { index: index + 1 })}
                      placeholderTextColor={theme.colors.textMuted}
                      value={option.label}
                      onChangeText={(text) => updateOption(option.id, text.slice(0, MAX_LABEL_LENGTH))}
                      returnKeyType={isLast && !canAdd ? 'done' : 'next'}
                      blurOnSubmit={false}
                      onSubmitEditing={() => {
                        const next = useWheelDraftStore.getState().draft.options[index + 1];
                        if (next) {
                          inputRefs.current[next.id]?.focus();
                          return;
                        }
                        Keyboard.dismiss();
                      }}
                      maxLength={MAX_LABEL_LENGTH}
                      autoCorrect={false}
                      autoCapitalize="sentences"
                    />

                    {options.length > 2 && !isGhost && (
                      <TouchableOpacity
                        onPress={() => removeOption(option.id)}
                        style={styles.removeBtn}
                        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                      >
                        <Ionicons name="close-circle" size={22} color={theme.colors.textMuted + '99'} />
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })}
            </View>

            {/* ── Yeni seçenek ekle ── */}
            {canAdd && (
              <TouchableOpacity
                activeOpacity={0.75}
                style={styles.addBtn}
                onPress={onAddPress}
                accessibilityRole="button"
                accessibilityLabel={t('wheelCreate.addAnother')}
              >
                <Ionicons name="add" size={24} color={theme.colors.primary} />
              </TouchableOpacity>
            )}

            <View style={styles.bottomPad} />
          </ScrollView>

          {/* ── Sticky footer ── */}
          <View style={[styles.footer, { paddingBottom: footerBottomPadding }]}>
            <TouchableOpacity
              activeOpacity={canContinue ? 0.88 : 0.4}
              style={[styles.spinBtn, !canContinue && styles.spinBtnDisabled]}
              onPress={onContinue}
            >
              {canContinue ? (
                <View style={styles.spinBtnInner}>
                  <Text style={styles.spinBtnText}>{t('wheelCreate.spinNow')}</Text>
                  <View style={styles.spinBtnArrow}>
                    <Ionicons name="arrow-forward" size={16} color="#fff" />
                  </View>
                </View>
              ) : (
                <Text style={styles.spinBtnTextDisabled}>{t('wheelCreate.addOptionsCta')}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>

      {/* ── Yetersiz seçenek uyarısı (uygulama temasına uygun) ── */}
      <Modal
        visible={showNotEnough}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowNotEnough(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={styles.modalBackdrop}
          onPress={() => setShowNotEnough(false)}
        >
          <TouchableOpacity activeOpacity={1} style={styles.modalCard}>
            <View style={styles.modalIconWrap}>
              <Ionicons name="alert-circle" size={30} color={theme.colors.primary} />
            </View>
            <Text style={styles.modalTitle}>{t('wheelCreate.alerts.notEnough.title')}</Text>
            <Text style={styles.modalMessage}>{t('wheelCreate.alerts.notEnough.message')}</Text>
            <TouchableOpacity
              activeOpacity={0.88}
              style={styles.modalBtn}
              onPress={() => setShowNotEnough(false)}
            >
              <Text style={styles.modalBtnText}>{t('wheelCreate.alerts.ok')}</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screenWrap: { flex: 1 },

  content: {
    paddingTop: theme.spacing.xl,
  },

  // ── Üst alan: önizleme + başlık ──
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.sm,
  },
  previewWrap: {
    width: PREVIEW_W,
    height: PREVIEW_H,
  },
  topRight: {
    flex: 1,
    gap: 8,
  },
  titleInputWrap: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 14,
  },
  titleInput: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '700',
    padding: 0,
  },
  status: {
    color: theme.colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 4,
  },
  statusReady: {
    color: theme.colors.primary,
  },

  // ── Şablon çipleri ──
  chipsScroll: {
    flexGrow: 0,
    marginBottom: theme.spacing.md,
  },
  chipsRow: {
    gap: 8,
    paddingRight: theme.spacing.md,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  chipEmoji: {
    fontSize: 14,
  },
  chipText: {
    color: theme.colors.text,
    fontSize: theme.typography.caption,
    fontWeight: '700',
  },

  // ── Seçenek satırları ──
  optionsList: {
    gap: 8,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    minHeight: 54,
    paddingLeft: theme.spacing.md,
  },
  optionRowGhost: {
    borderStyle: 'dashed',
    backgroundColor: 'transparent',
  },
  optionDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    flexShrink: 0,
  },
  optionInput: {
    flex: 1,
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '600',
    paddingVertical: 15,
    paddingHorizontal: 12,
  },
  removeBtn: {
    paddingHorizontal: 12,
    flexShrink: 0,
  },

  addBtn: {
    marginTop: 8,
    minHeight: 54,
    borderRadius: theme.radius.xl,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  bottomPad: { height: theme.spacing.lg },

  // ── Uyarı modalı ──
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    alignItems: 'center',
    ...theme.shadow.card,
  },
  modalIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
  },
  modalTitle: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  modalMessage: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: theme.spacing.lg,
  },
  modalBtn: {
    alignSelf: 'stretch',
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.xl,
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalBtnText: {
    color: '#fff',
    fontSize: theme.typography.body,
    fontWeight: '800',
  },

  // ── Footer ──
  footer: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    backgroundColor: theme.colors.background,
    paddingTop: theme.spacing.md,
    // paddingBottom dinamik olarak style prop'ta veriliyor (footerBottomPadding)
  },
  spinBtn: {
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.xl,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.card,
  },
  spinBtnDisabled: {
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  spinBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  spinBtnText: {
    color: '#fff',
    fontSize: theme.typography.body,
    fontWeight: '800',
  },
  spinBtnTextDisabled: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    fontWeight: '700',
  },
  spinBtnArrow: {
    width: 24,
    height: 24,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});