import React from 'react';
import { Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTranslation } from 'react-i18next';
import { theme } from '@/theme';

// Tab bar içerik yüksekliği (ikon + label için sabit alan)
const TAB_CONTENT_HEIGHT = 56;

// Sistem navigation bar'ının hemen üstüne eklenen ekstra boşluk
const EXTRA_BOTTOM_GAP = 12;

export default function TabsLayout() {
    const insets = useSafeAreaInsets();
    const { t } = useTranslation();

    /**
     * Her telefon modelinde doğru çalışması için:
     *  - insets.bottom  → gesture bar / home indicator yüksekliği (gesture nav = ~34px, button nav = 0px)
     *  - EXTRA_BOTTOM_GAP → içeriğin gesture bar'dan görsel olarak uzaklaşması için sabit boşluk
     *  - Minimum 16px fallback → eski/düz kenarlı cihazlar için
     */
    const systemInset = insets.bottom;
    const bottomPadding = systemInset + EXTRA_BOTTOM_GAP;
    const tabBarHeight = TAB_CONTENT_HEIGHT + bottomPadding;

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: theme.colors.primary,
                tabBarInactiveTintColor: theme.colors.textMuted,
                tabBarShowLabel: true,
                tabBarStyle: {
                    backgroundColor: theme.colors.surface,
                    borderTopColor: theme.colors.border,
                    borderTopWidth: 1,
                    height: tabBarHeight,
                    paddingTop: 10,
                    paddingBottom: bottomPadding,
                },
                tabBarLabelStyle: {
                    fontSize: 12,
                    fontWeight: '700',
                },
            }}
        >
            <Tabs.Screen
                name="home"
                options={{
                    title: t('tabs.home'),
                    tabBarIcon: ({ color, size, focused }) => (
                        <Ionicons
                            name={focused ? 'home' : 'home-outline'}
                            size={size}
                            color={color}
                        />
                    ),
                }}
            />

            <Tabs.Screen
                name="discover"
                options={{
                    title: t('tabs.discover'),
                    tabBarIcon: ({ color, size, focused }) => (
                        <Ionicons
                            name={focused ? 'compass' : 'compass-outline'}
                            size={size}
                            color={color}
                        />
                    ),
                }}
            />

            <Tabs.Screen
                name="history"
                options={{
                    title: t('tabs.history'),
                    tabBarIcon: ({ color, size, focused }) => (
                        <Ionicons
                            name={focused ? 'time' : 'time-outline'}
                            size={size}
                            color={color}
                        />
                    ),
                }}
            />

            <Tabs.Screen
                name="settings"
                options={{
                    title: t('tabs.settings'),
                    tabBarIcon: ({ color, size, focused }) => (
                        <Ionicons
                            name={focused ? 'settings' : 'settings-outline'}
                            size={size}
                            color={color}
                        />
                    ),
                }}
            />

            <Tabs.Screen
                name="favorites"
                options={{
                    href: null,
                }}
            />
        </Tabs>
    );
}