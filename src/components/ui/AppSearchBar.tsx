import React from 'react';
import { StyleSheet, TextInput, TouchableOpacity, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { theme } from '@/theme';

type Props = {
    value: string;
    onChangeText: (text: string) => void;
    placeholder?: string;
    style?: any;
};

export default function AppSearchBar({
    value,
    onChangeText,
    placeholder = 'Search…',
    style,
}: Props) {
    const hasValue = value.trim().length > 0;

    return (
        <View style={[styles.wrap, style]}>
            <Ionicons name="search-outline" size={18} color={theme.colors.textMuted} />
            <TextInput
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                placeholderTextColor={theme.colors.textMuted}
                style={styles.input}
                autoCapitalize="none"
                autoCorrect={false}
                clearButtonMode="while-editing"
                returnKeyType="search"
            />
            {hasValue ? (
                <TouchableOpacity activeOpacity={0.8} onPress={() => onChangeText('')} style={styles.clearBtn}>
                    <Ionicons name="close-circle" size={18} color={theme.colors.textMuted} />
                </TouchableOpacity>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: theme.colors.surface,
        borderWidth: 1,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.xl,
        paddingHorizontal: theme.spacing.md,
        paddingVertical: 12,
        ...theme.shadow.card,
    },
    input: {
        flex: 1,
        color: theme.colors.text,
        fontSize: theme.typography.body,
        fontWeight: '700',
    },
    clearBtn: {
        paddingLeft: 6,
        paddingVertical: 2,
    },
});