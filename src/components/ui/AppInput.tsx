import React from 'react';
import {
    StyleProp,
    StyleSheet,
    Text,
    TextInput,
    TextInputProps,
    View,
    ViewStyle,
    TextStyle,
} from 'react-native';
import { theme } from '@/theme';

type AppInputProps = TextInputProps & {
    label?: string;
    containerStyle?: StyleProp<ViewStyle>;
    style?: StyleProp<TextStyle>;
};

export default function AppInput({
    label,
    containerStyle,
    style,
    ...props
}: AppInputProps) {
    return (
        <View style={containerStyle}>
            {label ? <Text style={styles.label}>{label}</Text> : null}
            <TextInput
                style={[styles.input, style]}
                placeholderTextColor={theme.colors.textMuted}
                {...props}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    label: {
        color: theme.colors.text,
        fontSize: theme.typography.body,
        fontWeight: '600',
        marginBottom: theme.spacing.sm,
    },
    input: {
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.lg,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: 14,
        color: theme.colors.text,
        fontSize: theme.typography.body,
    },
});