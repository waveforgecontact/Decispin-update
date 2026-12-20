import React from 'react';
import {
    ActivityIndicator,
    Pressable,
    StyleProp,
    StyleSheet,
    Text,
    ViewStyle,
} from 'react-native';
import { theme } from '@/theme';

type AppButtonProps = {
    title: string;
    onPress?: () => void;
    style?: StyleProp<ViewStyle>;
    disabled?: boolean;
    loading?: boolean;
    variant?: 'primary' | 'secondary' | 'ghost';
};

export default function AppButton({
    title,
    onPress,
    style,
    disabled = false,
    loading = false,
    variant = 'primary',
}: AppButtonProps) {
    const isDisabled = disabled || loading;

    return (
        <Pressable
            disabled={isDisabled}
            onPress={onPress}
            style={({ pressed }) => [
                styles.base,
                variant === 'primary' && styles.primary,
                variant === 'secondary' && styles.secondary,
                variant === 'ghost' && styles.ghost,
                pressed && !isDisabled && styles.pressed,
                isDisabled && styles.disabled,
                style,
            ]}
        >
            {loading ? (
                <ActivityIndicator color={theme.colors.white} />
            ) : (
                <Text
                    style={[
                        styles.text,
                        variant === 'secondary' && styles.secondaryText,
                        variant === 'ghost' && styles.ghostText,
                    ]}
                >
                    {title}
                </Text>
            )}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    base: {
        minHeight: 52,
        borderRadius: theme.radius.lg,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: theme.spacing.lg,
    },
    primary: {
        backgroundColor: theme.colors.primary,
    },
    secondary: {
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.border,
    },
    ghost: {
        backgroundColor: 'transparent',
    },
    pressed: {
        transform: [{ scale: 0.985 }],
    },
    disabled: {
        opacity: 0.55,
    },
    text: {
        color: theme.colors.white,
        fontSize: theme.typography.button,
        fontWeight: '700',
    },
    secondaryText: {
        color: theme.colors.text,
    },
    ghostText: {
        color: theme.colors.primary,
    },
});