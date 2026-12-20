import React from 'react';
import { Text } from 'react-native';
import AppScreen from '@/components/layout/AppScreen';

export default function OnboardingScreen() {
    return (
        <AppScreen>
            <Text style={{ color: 'white', fontSize: 20 }}>Onboarding Screen</Text>
        </AppScreen>
    );
}