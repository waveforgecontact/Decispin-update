import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import i18next from 'i18next';

type NotificationPermissionStatus = 'granted' | 'denied' | 'undetermined';

const DAILY_REMINDER_ID_KEY = 'daily_reminder_id';
const DAILY_REMINDER_LANG_KEY = 'daily_reminder_lang';
const HOME_OPENS_KEY = 'notifications_home_opens';

// Kullanıcıya kaçıncı ana sayfa açılışında izin sorulsun (1 = ilk açılışta hemen)
const OPENS_BEFORE_PROMPT = 2;

const REMINDER_HOUR = 19;
const REMINDER_MINUTE = 0;

// Çeviri dosyalarında bu key'ler eksikse (henüz eklenmediyse) Türkçe metne düşer,
// böylece çeviri eklenene kadar bildirim boş görünmez.
function getReminderContent() {
    return {
        title: i18next.t('notifications.dailyReminder.title', {
            defaultValue: 'Karar veremiyor musun?',
        }),
        body: i18next.t('notifications.dailyReminder.body', {
            defaultValue: 'DeciSpin ile hemen karar ver!',
        }),
    };
}

Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: false,
        shouldSetBadge: false,
    }),
});

async function configureAndroidChannel() {
    if (Platform.OS !== 'android') return;
    await Notifications.setNotificationChannelAsync('daily-reminders', {
        name: 'Daily Reminders',
        importance: Notifications.AndroidImportance.DEFAULT,
    });
}

export async function getNotificationPermissionStatus(): Promise<NotificationPermissionStatus> {
    const { status } = await Notifications.getPermissionsAsync();
    return status as NotificationPermissionStatus;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionStatus> {
    // Android 13+: en az bir bildirim kanalı oluşturulmadan izin penceresi gösterilmez.
    await configureAndroidChannel();
    const { status } = await Notifications.requestPermissionsAsync();
    return status as NotificationPermissionStatus;
}

export async function ensureDailyReminderScheduled(): Promise<boolean> {
    const status = await getNotificationPermissionStatus();
    if (status !== 'granted') return false;

    await configureAndroidChannel();

    const existingId = await AsyncStorage.getItem(DAILY_REMINDER_ID_KEY);
    const scheduledLang = await AsyncStorage.getItem(DAILY_REMINDER_LANG_KEY);
    const currentLang = i18next.language;

    // Zaten bu dille planlanmışsa tekrar kurmaya gerek yok.
    if (existingId && scheduledLang === currentLang) return true;

    if (existingId) {
        // Bildirim var ama dil değişmiş — eskisini iptal edip doğru dille yeniden kur.
        await Notifications.cancelScheduledNotificationAsync(existingId);
    }

    const { title, body } = getReminderContent();

    const content: Notifications.NotificationContentInput & { channelId?: string } = {
        title,
        body,
        ...(Platform.OS === 'android' ? { channelId: 'daily-reminders' } : {}),
    };

    const trigger: Notifications.NotificationTriggerInput = Platform.select({
        android: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: REMINDER_HOUR,
            minute: REMINDER_MINUTE,
        },
        ios: {
            type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
            hour: REMINDER_HOUR,
            minute: REMINDER_MINUTE,
            repeats: true,
        },
        default: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: REMINDER_HOUR,
            minute: REMINDER_MINUTE,
        },
    }) as Notifications.NotificationTriggerInput;

    const id = await Notifications.scheduleNotificationAsync({
        content,
        trigger,
    });

    await AsyncStorage.setItem(DAILY_REMINDER_ID_KEY, id);
    await AsyncStorage.setItem(DAILY_REMINDER_LANG_KEY, currentLang);
    return true;
}

export async function cancelDailyReminder(): Promise<void> {
    const existingId = await AsyncStorage.getItem(DAILY_REMINDER_ID_KEY);
    if (existingId) {
        await Notifications.cancelScheduledNotificationAsync(existingId);
        await AsyncStorage.removeItem(DAILY_REMINDER_ID_KEY);
        await AsyncStorage.removeItem(DAILY_REMINDER_LANG_KEY);
    }
}

export async function enableDailyReminder(): Promise<boolean> {
    const status = await requestNotificationPermission();
    if (status !== 'granted') return false;
    return ensureDailyReminderScheduled();
}

export async function promptNotificationsIfNeeded(): Promise<void> {
    const status = await getNotificationPermissionStatus();

    // İzin zaten var (Android 12 ve altında varsayılan olarak verilir): hatırlatmayı kur.
    if (status === 'granted') {
        await ensureDailyReminderScheduled();
        return;
    }

    // Kullanıcı reddetmiş: tekrar sorma.
    if (status === 'denied') return;

    // Henüz cevap verilmemiş: ilk açılışta sorma, uygulamaya dönen kullanıcıya sor.
    const stored = parseInt((await AsyncStorage.getItem(HOME_OPENS_KEY)) ?? '0', 10);
    const opens = (Number.isNaN(stored) ? 0 : stored) + 1;
    await AsyncStorage.setItem(HOME_OPENS_KEY, String(opens));
    if (opens < OPENS_BEFORE_PROMPT) return;

    const result = await requestNotificationPermission();
    if (result === 'granted') {
        await ensureDailyReminderScheduled();
    }
}