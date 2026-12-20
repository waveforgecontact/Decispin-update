import React, { useEffect, useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import * as StoreReview from 'expo-store-review';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/layout/AppScreen';
import { theme } from '@/theme';
import { useRevenueCat } from '@/modules/ad/hooks/useRevenueCat';
import { clearHistory } from '@/services/storage/historyStorage';
import { clearAIHistory } from '@/services/storage/aiHistoryStorage';
import { clearSavedWheels } from '@/services/storage/savedWheelsStorage';
import { invalidateHapticsCache } from '@/services/haptics/haptics';
import { type Settings, DEFAULT_SETTINGS } from '@/hooks/useSettings';
import { changeAppLanguage, type SupportedLanguageCode } from '@/i18n';

// ─── Types ───────────────────────────────────────────────────────────────────

const SETTINGS_KEY = 'app_settings';

const PLAY_PACKAGE = 'com.decispin.app';
const PLAY_MARKET_URL = `market://details?id=${PLAY_PACKAGE}`;
const PLAY_WEB_URL = `https://play.google.com/store/apps/details?id=${PLAY_PACKAGE}`;

const LANGUAGES = [
  { code: 'tr', label: 'Türkçe', flag: '🇹🇷' },
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'fr', label: 'Français', flag: '🇫🇷' },
  { code: 'de', label: 'Deutsch', flag: '🇩🇪' },
  { code: 'it', label: 'Italiano', flag: '🇮🇹' },
  { code: 'es', label: 'Español', flag: '🇪🇸' },
  { code: 'pt', label: 'Português (Brasil)', flag: '🇧🇷' },
  { code: 'ru', label: 'Русский', flag: '🇷🇺' },
  { code: 'id', label: 'Bahasa Indonesia', flag: '🇮🇩' },
  { code: 'ja', label: '日本語', flag: '🇯🇵' },
  { code: 'ko', label: '한국어', flag: '🇰🇷' },
] as const;

// ─── Sub-components ──────────────────────────────────────────────────────────

function SectionLabel({ title }: { title: string }) {
  return (
    <View style={styles.sectionLabelRow}>
      <View style={styles.sectionLabelLine} />
      <Text style={styles.sectionLabelText}>{title}</Text>
      <View style={styles.sectionLabelLine} />
    </View>
  );
}

function SettingRow({
  icon,
  iconColor,
  title,
  subtitle,
  value,
  onValueChange,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  title: string;
  subtitle: string;
  value: boolean;
  onValueChange: (val: boolean) => void;
}) {
  return (
    <View style={styles.settingRow}>
      <View style={[styles.settingIcon, { backgroundColor: iconColor + '18' }]}>
        <Ionicons name={icon} size={18} color={iconColor} />
      </View>
      <View style={styles.settingText}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingSubtitle}>{subtitle}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{
          false: theme.colors.border,
          true: theme.colors.primary + 'AA',
        }}
        thumbColor={value ? theme.colors.primary : theme.colors.textMuted}
      />
    </View>
  );
}

function ActionRow({
  icon,
  iconColor,
  title,
  subtitle,
  onPress,
  danger,
  loading,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  title: string;
  subtitle: string;
  onPress: () => void;
  danger?: boolean;
  loading?: boolean;
}) {
  return (
    <TouchableOpacity
      activeOpacity={0.75}
      style={[styles.settingRow, loading && styles.rowDisabled]}
      onPress={onPress}
      disabled={loading}
    >
      <View style={[styles.settingIcon, { backgroundColor: iconColor + '18' }]}>
        <Ionicons name={icon} size={18} color={iconColor} />
      </View>
      <View style={styles.settingText}>
        <Text style={[styles.settingTitle, danger && { color: theme.colors.danger }]}>
          {title}
        </Text>
        <Text style={styles.settingSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons
        name={loading ? 'reload-outline' : 'chevron-forward'}
        size={16}
        color={theme.colors.textMuted}
      />
    </TouchableOpacity>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────

export default function SettingsScreen() {
  const { t, i18n } = useTranslation();
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [clearingWheel, setClearingWheel] = useState(false);
  const [clearingAI, setClearingAI] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [attributionsOpen, setAttributionsOpen] = useState(false);

  const currentLanguage =
    LANGUAGES.find((l) => i18n.language?.startsWith(l.code)) ?? LANGUAGES[0];

  const onSelectLanguage = async (code: string) => {
    if (code !== currentLanguage.code) {
      await changeAppLanguage(code as SupportedLanguageCode);
    }
    setLanguageOpen(false);
  };

  const {
    removeAdsPackage,
    isPurchasing,
    adsRemoved,
    purchasePackage,
    restorePurchases,
  } = useRevenueCat();
  const [restoring, setRestoring] = useState(false);

  const onRemoveAds = () => {
    if (!removeAdsPackage) return;
    purchasePackage(removeAdsPackage);
  };

  const onRestore = async () => {
    setRestoring(true);
    try {
      await restorePurchases();
    } finally {
      setRestoring(false);
    }
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const raw = await AsyncStorage.getItem(SETTINGS_KEY);
      if (raw) {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(raw) });
      }
    } catch { }
  };

  const updateSetting = async <K extends keyof Settings>(key: K, value: Settings[K]) => {
    const updated = { ...settings, [key]: value };
    setSettings(updated);
    try {
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
      if (key === 'haptics') invalidateHapticsCache();
    } catch { }
  };

  const onClearWheelHistory = () => {
    Alert.alert(
      t('settings.alerts.clearWheelHistory.title'),
      t('settings.alerts.clearWheelHistory.message'),
      [
        { text: t('settings.alerts.cancel'), style: 'cancel' },
        {
          text: t('settings.alerts.clear'),
          style: 'destructive',
          onPress: async () => {
            setClearingWheel(true);
            await clearHistory();
            setClearingWheel(false);
            Alert.alert(t('settings.alerts.done'), t('settings.alerts.doneMessages.wheelHistoryCleared'));
          },
        },
      ]
    );
  };

  const onClearAIHistory = () => {
    Alert.alert(
      t('settings.alerts.clearAIHistory.title'),
      t('settings.alerts.clearAIHistory.message'),
      [
        { text: t('settings.alerts.cancel'), style: 'cancel' },
        {
          text: t('settings.alerts.clear'),
          style: 'destructive',
          onPress: async () => {
            setClearingAI(true);
            await clearAIHistory();
            setClearingAI(false);
            Alert.alert(t('settings.alerts.done'), t('settings.alerts.doneMessages.aiHistoryCleared'));
          },
        },
      ]
    );
  };

  const onClearSavedWheels = () => {
    Alert.alert(
      t('settings.alerts.clearSavedWheels.title'),
      t('settings.alerts.clearSavedWheels.message'),
      [
        { text: t('settings.alerts.cancel'), style: 'cancel' },
        {
          text: t('settings.alerts.clear'),
          style: 'destructive',
          onPress: async () => {
            setClearingWheel(true);
            await clearSavedWheels();
            setClearingWheel(false);
            Alert.alert(t('settings.alerts.done'), t('settings.alerts.doneMessages.savedWheelsCleared'));
          },
        },
      ]
    );
  };

  const onClearAll = () => {
    Alert.alert(
      t('settings.alerts.clearAll.title'),
      t('settings.alerts.clearAll.message'),
      [
        { text: t('settings.alerts.cancel'), style: 'cancel' },
        {
          text: t('settings.alerts.clearEverything'),
          style: 'destructive',
          onPress: async () => {
            setClearingAll(true);
            await clearHistory();
            await clearAIHistory();
            await clearSavedWheels();
            await AsyncStorage.removeItem(SETTINGS_KEY);
            setSettings(DEFAULT_SETTINGS);
            setClearingAll(false);
            Alert.alert(t('settings.alerts.done'), t('settings.alerts.doneMessages.allCleared'));
          },
        },
      ]
    );
  };

  const openStorePage = async () => {
    try {
      await Linking.openURL(PLAY_MARKET_URL);
    } catch {
      Linking.openURL(PLAY_WEB_URL).catch(() => { });
    }
  };

  // Play In-App Review: uygulamadan çıkmadan puan penceresi açar.
  // Play kota dolduysa pencere gösterilmeyebilir. Bu durum tespit edilemez.
  // API kullanılamıyorsa ya da hata verirse Play Store sayfasına düşer.
  const onRateApp = async () => {
    try {
      if (await StoreReview.hasAction()) {
        await StoreReview.requestReview();
        return;
      }
    } catch { }
    openStorePage();
  };

  const onOpenSnapzia = () => {
    Linking.openURL('https://play.google.com/store/apps/details?id=com.watson098.snapzia');
  };

  const onContact = () => {
    router.push('/settings/contact');
  };

  return (
    <AppScreen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.eyebrowRow}>
            <View style={styles.eyebrowDot} />
            <Text style={styles.eyebrow}>{t('settings.eyebrow')}</Text>
          </View>
          <Text style={styles.title}>{t('settings.title')}</Text>
        </View>

        {/* Language */}
        <SectionLabel title={t('settings.sections.language')} />
        <View style={styles.card}>
          <TouchableOpacity
            activeOpacity={0.75}
            style={styles.settingRow}
            onPress={() => setLanguageOpen((v) => !v)}
          >
            <View style={[styles.settingIcon, { backgroundColor: theme.colors.primary + '18' }]}>
              <Ionicons name="language-outline" size={18} color={theme.colors.primary} />
            </View>
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>{t('settings.language.rowTitle')}</Text>
              <Text style={styles.settingSubtitle}>
                {t(`settings.language.names.${currentLanguage.code}`)}
              </Text>
            </View>
            <Ionicons
              name={languageOpen ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={theme.colors.textMuted}
            />
          </TouchableOpacity>

          {languageOpen &&
            LANGUAGES.map((lang) => (
              <React.Fragment key={lang.code}>
                <View style={styles.rowDivider} />
                <TouchableOpacity
                  activeOpacity={0.75}
                  style={styles.languageOption}
                  onPress={() => onSelectLanguage(lang.code)}
                >
                  <Text style={styles.languageOptionText}>
                    {t(`settings.language.names.${lang.code}`)}
                  </Text>
                  {currentLanguage.code === lang.code && (
                    <Ionicons name="checkmark" size={18} color={theme.colors.primary} />
                  )}
                </TouchableOpacity>
              </React.Fragment>
            ))}
        </View>

        {/* Premium */}
        <SectionLabel title={t('settings.sections.premium')} />
        <View style={styles.card}>
          {adsRemoved ? (
            <View style={styles.settingRow}>
              <View style={[styles.settingIcon, { backgroundColor: '#8B5CF618' }]}>
                <Ionicons name="shield-checkmark" size={18} color="#8B5CF6" />
              </View>
              <View style={styles.settingText}>
                <Text style={styles.settingTitle}>{t('settings.premium.adsRemoved.title')}</Text>
                <Text style={styles.settingSubtitle}>{t('settings.premium.adsRemoved.subtitle')}</Text>
              </View>
            </View>
          ) : (
            <ActionRow
              icon="shield-checkmark-outline"
              iconColor="#8B5CF6"
              title={t('settings.premium.removeAds.title')}
              subtitle={
                removeAdsPackage
                  ? t('settings.premium.removeAds.subtitlePrice', { price: removeAdsPackage.product.priceString })
                  : t('settings.premium.removeAds.subtitleDefault')
              }
              onPress={onRemoveAds}
              loading={isPurchasing}
            />
          )}
          <View style={styles.rowDivider} />
          <ActionRow
            icon="refresh-outline"
            iconColor={theme.colors.primary}
            title={t('settings.premium.restore.title')}
            subtitle={t('settings.premium.restore.subtitle')}
            onPress={onRestore}
            loading={restoring}
          />
        </View>

        {/* Preferences */}
        <SectionLabel title={t('settings.sections.preferences')} />
        <View style={styles.card}>
          <SettingRow
            icon="phone-portrait-outline"
            iconColor={theme.colors.primary}
            title={t('settings.preferences.haptics.title')}
            subtitle={t('settings.preferences.haptics.subtitle')}
            value={settings.haptics}
            onValueChange={(v) => updateSetting('haptics', v)}
          />
          <View style={styles.rowDivider} />
          <SettingRow
            icon="volume-high-outline"
            iconColor="#EC4899"
            title={t('settings.preferences.soundEffects.title')}
            subtitle={t('settings.preferences.soundEffects.subtitle')}
            value={settings.soundEffects}
            onValueChange={(v) => updateSetting('soundEffects', v)}
          />
          <View style={styles.rowDivider} />
          <SettingRow
            icon="time-outline"
            iconColor="#A78BFA"
            title={t('settings.preferences.saveHistory.title')}
            subtitle={t('settings.preferences.saveHistory.subtitle')}
            value={settings.saveHistory}
            onValueChange={(v) => updateSetting('saveHistory', v)}
          />
          <View style={styles.rowDivider} />
          <SettingRow
            icon="sparkles-outline"
            iconColor="#34D399"
            title={t('settings.preferences.autoSaveAI.title')}
            subtitle={t('settings.preferences.autoSaveAI.subtitle')}
            value={settings.autoSaveAI}
            onValueChange={(v) => updateSetting('autoSaveAI', v)}
          />
          <View style={styles.rowDivider} />
          <SettingRow
            icon="trophy-outline"
            iconColor="#F59E0B"
            title={t('settings.preferences.resultAnimation.title')}
            subtitle={t('settings.preferences.resultAnimation.subtitle')}
            value={settings.showResultAnimation}
            onValueChange={(v) => updateSetting('showResultAnimation', v)}
          />
        </View>

        {/* Data */}
        <SectionLabel title={t('settings.sections.data')} />
        <View style={styles.card}>
          <ActionRow
            icon="time-outline"
            iconColor="#A78BFA"
            title={t('settings.data.clearWheelHistory.title')}
            subtitle={t('settings.data.clearWheelHistory.subtitle')}
            onPress={onClearWheelHistory}
            loading={clearingWheel}
            danger
          />
          <View style={styles.rowDivider} />
          <ActionRow
            icon="sparkles-outline"
            iconColor="#34D399"
            title={t('settings.data.clearAIHistory.title')}
            subtitle={t('settings.data.clearAIHistory.subtitle')}
            onPress={onClearAIHistory}
            loading={clearingAI}
            danger
          />
          <View style={styles.rowDivider} />
          <ActionRow
            icon="bookmark-outline"
            iconColor="#F59E0B"
            title={t('settings.data.clearSavedWheels.title')}
            subtitle={t('settings.data.clearSavedWheels.subtitle')}
            onPress={onClearSavedWheels}
            loading={clearingWheel}
            danger
          />
          <View style={styles.rowDivider} />
          <ActionRow
            icon="trash-outline"
            iconColor={theme.colors.danger}
            title={t('settings.data.clearAll.title')}
            subtitle={t('settings.data.clearAll.subtitle')}
            onPress={onClearAll}
            loading={clearingAll}
            danger
          />
        </View>

        {/* Support */}
        <SectionLabel title={t('settings.sections.support')} />
        <View style={styles.card}>
          <ActionRow
            icon="star-outline"
            iconColor="#F59E0B"
            title={t('settings.support.rateApp.title')}
            subtitle={t('settings.support.rateApp.subtitle')}
            onPress={onRateApp}
          />
          <View style={styles.rowDivider} />
          <ActionRow
            icon="scan-outline"
            iconColor="#22C55E"
            title={t('settings.support.trySnapzia.title')}
            subtitle={t('settings.support.trySnapzia.subtitle')}
            onPress={onOpenSnapzia}
          />
          <View style={styles.rowDivider} />
          <ActionRow
            icon="mail-outline"
            iconColor={theme.colors.primary}
            title={t('settings.support.contact.title')}
            subtitle={t('settings.support.contact.subtitle')}
            onPress={onContact}
          />
          <View style={styles.rowDivider} />
          <ActionRow
            icon="lock-closed-outline"
            iconColor={theme.colors.primary}
            title={t('settings.support.privacyPolicy.title')}
            subtitle={t('settings.support.privacyPolicy.subtitle')}
            onPress={() => Linking.openURL('https://waveforgecontact.github.io/PrivacyPolicy/')}
          />
        </View>

        {/* About */}
        <SectionLabel title={t('settings.sections.about')} />
        <View style={styles.card}>
          <InfoRow label={t('settings.about.appName')} value="DeciSpin" />
          <View style={styles.rowDivider} />
          <InfoRow label={t('settings.about.version')} value="2..1" />
          <View style={styles.rowDivider} />
          <InfoRow label={t('settings.about.developer')} value="WaveForge" />
        </View>

        {/* Attributions */}
        <SectionLabel title={t('settings.sections.attributions')} />
        <View style={styles.card}>
          <TouchableOpacity
            activeOpacity={0.75}
            style={styles.settingRow}
            onPress={() => setAttributionsOpen((v) => !v)}
          >
            <View style={[styles.settingIcon, { backgroundColor: theme.colors.primary + '18' }]}>
              <Ionicons name="information-circle-outline" size={18} color={theme.colors.primary} />
            </View>
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>{t('settings.attributions.rowTitle')}</Text>
              <Text style={styles.settingSubtitle}>{t('settings.attributions.rowSubtitle')}</Text>
            </View>
            <Ionicons
              name={attributionsOpen ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={theme.colors.textMuted}
            />
          </TouchableOpacity>

          {attributionsOpen && (
            <>
              <View style={styles.rowDivider} />
              <InfoRow label={t('settings.attributions.tvMovies')} value={t('settings.attributions.tvMoviesValue')} />
              <View style={styles.rowDivider} />
              <InfoRow label={t('settings.attributions.music')} value={t('settings.attributions.musicValue')} />
              <View style={styles.rowDivider} />
              <InfoRow label={t('settings.attributions.movies')} value={t('settings.attributions.moviesValue')} />
              <View style={styles.rowDivider} />
              <InfoRow label={t('settings.attributions.games')} value={t('settings.attributions.gamesValue')} />
              <View style={styles.rowDivider} />
              <InfoRow label={t('settings.attributions.food')} value={t('settings.attributions.foodValue')} />
            </>
          )}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>{t('settings.footer')}</Text>
        </View>
      </ScrollView>
    </AppScreen>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  content: {
    paddingTop: theme.spacing.xl,
    paddingBottom: theme.spacing.xxl,
  },

  header: {
    marginBottom: theme.spacing.xl,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: theme.spacing.sm,
  },
  eyebrowDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.colors.primary,
  },
  eyebrow: {
    color: theme.colors.primary,
    fontSize: theme.typography.caption,
    fontWeight: '800',
    letterSpacing: 1.6,
  },
  title: {
    color: theme.colors.text,
    fontSize: 34,
    fontWeight: '900',
    lineHeight: 40,
    letterSpacing: -0.5,
  },

  sectionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  sectionLabelLine: {
    flex: 1,
    height: 1,
    backgroundColor: theme.colors.border,
  },
  sectionLabelText: {
    color: theme.colors.textMuted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },

  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
    marginBottom: theme.spacing.sm,
    ...theme.shadow.card,
  },
  rowDivider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginLeft: 62,
  },
  rowDisabled: {
    opacity: 0.5,
  },

  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: theme.spacing.md,
    gap: theme.spacing.md,
  },
  settingIcon: {
    width: 38,
    height: 38,
    borderRadius: theme.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '700',
    marginBottom: 2,
  },
  settingSubtitle: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    lineHeight: 18,
  },

  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    paddingLeft: 62,
  },
  languageOptionText: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '600',
  },

  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.md,
  },
  infoLabel: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.body,
    fontWeight: '600',
  },
  infoValue: {
    color: theme.colors.text,
    fontSize: theme.typography.body,
    fontWeight: '800',
  },

  footer: {
    alignItems: 'center',
    marginTop: theme.spacing.xl,
  },
  footerText: {
    color: theme.colors.textMuted,
    fontSize: theme.typography.caption,
    fontWeight: '600',
  },
});