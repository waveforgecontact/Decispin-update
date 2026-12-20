import React from 'react';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import AppScreen from '@/components/layout/AppScreen';

export default function WheelDetailScreen() {
    const { t } = useTranslation();

    return (
        <AppScreen>
            <Text style={{ color: 'white', fontSize: 20 }}>{t('wheelDetail.title')}</Text>
        </AppScreen>
    );
}