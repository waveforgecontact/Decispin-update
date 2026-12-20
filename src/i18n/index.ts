import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';
import AsyncStorage from '@react-native-async-storage/async-storage';

import en from './locales/en.json';
import tr from './locales/tr.json';
import es from './locales/es.json';
import de from './locales/de.json';
import fr from './locales/fr.json';
import it from './locales/it.json';
import pt from './locales/pt-BR.json';
import ru from './locales/ru.json';
import id from './locales/id.json';
import ja from './locales/ja.json';
import ko from './locales/ko.json';

const LANGUAGE_KEY = 'user-language';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'es', label: 'Español' },
  { code: 'de', label: 'Deutsch' },
  { code: 'fr', label: 'Français' },
  { code: 'it', label: 'Italiano' },
  { code: 'pt', label: 'Português (Brasil)' },
  { code: 'ru', label: 'Русский' },
  { code: 'id', label: 'Bahasa Indonesia' },
  { code: 'ja', label: '日本語' },
  { code: 'ko', label: '한국어' },
] as const;

export type SupportedLanguageCode = (typeof SUPPORTED_LANGUAGES)[number]['code'];

const resources = {
  en: { translation: en },
  tr: { translation: tr },
  es: { translation: es },
  de: { translation: de },
  fr: { translation: fr },
  it: { translation: it },
  pt: { translation: pt },
  ru: { translation: ru },
  id: { translation: id },
  ja: { translation: ja },
  ko: { translation: ko },
};

function resolveInitialLanguage(saved: string | null): SupportedLanguageCode {
  if (saved && resources[saved as SupportedLanguageCode]) {
    return saved as SupportedLanguageCode;
  }

  const deviceLanguage = Localization.getLocales()[0]?.languageCode;
  if (deviceLanguage && resources[deviceLanguage as SupportedLanguageCode]) {
    return deviceLanguage as SupportedLanguageCode;
  }

  return 'en';
}

let initialized = false;

export async function initI18n(): Promise<void> {
  if (initialized) return;

  const saved = await AsyncStorage.getItem(LANGUAGE_KEY);
  const lng = resolveInitialLanguage(saved);

  await i18n.use(initReactI18next).init({
    resources,
    lng,
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    compatibilityJSON: 'v4',
  });

  initialized = true;
}

export async function changeAppLanguage(code: SupportedLanguageCode): Promise<void> {
  await AsyncStorage.setItem(LANGUAGE_KEY, code);
  await i18n.changeLanguage(code);
}

export default i18n;