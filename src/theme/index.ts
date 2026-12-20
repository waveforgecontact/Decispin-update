import { colors } from './colors';

export const theme = {
    colors,
    spacing: {
        xs: 4,
        sm: 8,
        md: 16,
        lg: 24,
        xl: 32,
        xxl: 40,
    },
    radius: {
        sm: 8,
        md: 12,
        lg: 18,
        xl: 24,
        xxl: 30,
        pill: 999,
    },
    typography: {
        hero: 38,
        title: 30,
        heading: 22,
        subheading: 18,
        body: 16,
        button: 16,
        caption: 13,
    },
    shadow: {
        card: {
            shadowColor: '#000',
            shadowOpacity: 0.2,
            shadowRadius: 18,
            shadowOffset: {
                width: 0,
                height: 8,
            },
            elevation: 6,
        },
    },
} as const;

export type AppTheme = typeof theme;