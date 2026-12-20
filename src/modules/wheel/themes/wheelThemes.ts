import { theme } from '@/theme';

export type WheelThemeId = 'classic' | 'sunset' | 'ocean' | 'forest' | 'candy' | 'neon' | 'gold';

export type WheelTheme = {
    id: WheelThemeId;
    /** i18n yoksa gösterilen varsayılan ad */
    name: string;
    /** Açmak için gereken token (0 = ücretsiz) */
    price: number;

    // Dilimler
    segmentColors: string[];
    labelColor: string;
    sliceStroke: string;
    dividerStroke: string;

    // Çark dış halkaları ve göbek
    rimFill: string;
    rimStroke: string;
    ringStroke: string;
    hubHalo: string;
    hubFill: string;
    hubStroke: string;
    hubDot: string;

    // Spin ekranındaki çerçeve ve parlamalar
    glowOuter: string;
    glowInner: string;
    glowColor: string;
    frameBorder: string;
    innerRingBorder: string;
};

// Mevcut (ücretsiz) görünümün birebir aynısı.
const CLASSIC: WheelTheme = {
    id: 'classic',
    name: 'Klasik',
    price: 0,
    segmentColors: [
        '#5B7CFF', '#7C5CFF', '#22C55E', '#F59E0B',
        '#EF4444', '#06B6D4', '#EC4899', '#8B5CF6',
    ],
    labelColor: '#FFFFFF',
    sliceStroke: 'rgba(11,18,32,0.9)',
    dividerStroke: 'rgba(255,255,255,0.16)',
    rimFill: theme.colors.surface,
    rimStroke: 'rgba(255,255,255,0.08)',
    ringStroke: theme.colors.border,
    hubHalo: 'rgba(255,255,255,0.08)',
    hubFill: theme.colors.background,
    hubStroke: '#FFFFFF',
    hubDot: theme.colors.primary,
    glowOuter: 'rgba(91,124,255,0.15)',
    glowInner: 'rgba(91,124,255,0.22)',
    glowColor: theme.colors.primary,
    frameBorder: 'rgba(255,255,255,0.10)',
    innerRingBorder: 'rgba(91,124,255,0.18)',
};

const make = (
    id: WheelThemeId,
    name: string,
    price: number,
    overrides: Partial<WheelTheme>
): WheelTheme => ({ ...CLASSIC, id, name, price, ...overrides });

const SUNSET = make('sunset', 'Gün Batımı', 8, {
    segmentColors: ['#FF7A59', '#FF4E6A', '#FFB347', '#C74B8E', '#F7567C', '#FF9F43', '#8E3B9F', '#FF6B35'],
    rimStroke: 'rgba(255,170,100,0.35)',
    ringStroke: 'rgba(255,122,89,0.45)',
    hubStroke: '#FFE2CC',
    hubDot: '#FF7A59',
    glowOuter: 'rgba(255,122,89,0.14)',
    glowInner: 'rgba(255,122,89,0.22)',
    glowColor: '#FF7A59',
    frameBorder: 'rgba(255,170,100,0.25)',
    innerRingBorder: 'rgba(255,122,89,0.28)',
});

const OCEAN = make('ocean', 'Okyanus', 8, {
    segmentColors: ['#0EA5E9', '#06B6D4', '#2563EB', '#14B8A6', '#38BDF8', '#0891B2', '#1D4ED8', '#2DD4BF'],
    rimStroke: 'rgba(56,189,248,0.35)',
    ringStroke: 'rgba(14,165,233,0.45)',
    hubStroke: '#CFF1FF',
    hubDot: '#0EA5E9',
    glowOuter: 'rgba(14,165,233,0.14)',
    glowInner: 'rgba(14,165,233,0.22)',
    glowColor: '#0EA5E9',
    frameBorder: 'rgba(56,189,248,0.25)',
    innerRingBorder: 'rgba(14,165,233,0.28)',
});

const FOREST = make('forest', 'Orman', 10, {
    segmentColors: ['#2F855A', '#38A169', '#6B8E23', '#A3752C', '#276749', '#5B8C3A', '#8B5E34', '#3F7D58'],
    rimStroke: 'rgba(104,211,145,0.30)',
    ringStroke: 'rgba(56,161,105,0.45)',
    hubStroke: '#D6F5DF',
    hubDot: '#38A169',
    glowOuter: 'rgba(56,161,105,0.14)',
    glowInner: 'rgba(56,161,105,0.22)',
    glowColor: '#38A169',
    frameBorder: 'rgba(104,211,145,0.22)',
    innerRingBorder: 'rgba(56,161,105,0.28)',
});

const CANDY = make('candy', 'Şeker', 12, {
    segmentColors: ['#FFADAD', '#FFD6A5', '#FDFFB6', '#CAFFBF', '#9BF6FF', '#A0C4FF', '#BDB2FF', '#FFC6FF'],
    labelColor: '#3B2A4A',
    sliceStroke: 'rgba(255,255,255,0.75)',
    dividerStroke: 'rgba(255,255,255,0.5)',
    rimFill: '#FFF5FB',
    rimStroke: 'rgba(192,132,252,0.45)',
    ringStroke: 'rgba(192,132,252,0.55)',
    hubHalo: 'rgba(192,132,252,0.18)',
    hubFill: '#FFFFFF',
    hubStroke: '#C084FC',
    hubDot: '#C084FC',
    glowOuter: 'rgba(244,114,182,0.14)',
    glowInner: 'rgba(192,132,252,0.22)',
    glowColor: '#C084FC',
    frameBorder: 'rgba(244,114,182,0.30)',
    innerRingBorder: 'rgba(192,132,252,0.30)',
});

const NEON = make('neon', 'Neon', 15, {
    segmentColors: ['#00F5D4', '#F15BB5', '#FEE440', '#9B5DE5', '#00BBF9', '#FF6B6B', '#B8F400', '#FF9F1C'],
    labelColor: '#0B1220',
    sliceStroke: '#0B1220',
    dividerStroke: 'rgba(11,18,32,0.35)',
    rimStroke: 'rgba(0,245,212,0.65)',
    ringStroke: 'rgba(241,91,181,0.65)',
    hubStroke: '#00F5D4',
    hubDot: '#F15BB5',
    glowOuter: 'rgba(0,245,212,0.14)',
    glowInner: 'rgba(241,91,181,0.24)',
    glowColor: '#00F5D4',
    frameBorder: 'rgba(0,245,212,0.40)',
    innerRingBorder: 'rgba(241,91,181,0.35)',
});

const GOLD = make('gold', 'Altın', 25, {
    segmentColors: ['#D4AF37', '#F3D98B', '#B8860B', '#E8C468', '#C9A227', '#F7E7A8', '#A67C00', '#EBCB6B'],
    labelColor: '#2B1D05',
    sliceStroke: 'rgba(43,29,5,0.85)',
    dividerStroke: 'rgba(255,245,200,0.35)',
    rimFill: '#1A1304',
    rimStroke: '#D4AF37',
    ringStroke: '#B8860B',
    hubHalo: 'rgba(212,175,55,0.22)',
    hubFill: '#1A1304',
    hubStroke: '#D4AF37',
    hubDot: '#F3D98B',
    glowOuter: 'rgba(212,175,55,0.14)',
    glowInner: 'rgba(212,175,55,0.24)',
    glowColor: '#D4AF37',
    frameBorder: 'rgba(212,175,55,0.45)',
    innerRingBorder: 'rgba(212,175,55,0.35)',
});

export const WHEEL_THEMES: WheelTheme[] = [CLASSIC, SUNSET, OCEAN, FOREST, CANDY, NEON, GOLD];

export const DEFAULT_WHEEL_THEME_ID: WheelThemeId = 'classic';

export function getWheelTheme(id: WheelThemeId | string | undefined): WheelTheme {
    return WHEEL_THEMES.find((t) => t.id === id) ?? CLASSIC;
}

/**
 * Dilim rengi. Çark ve spin ekranındaki seçenek etiketleri AYNI fonksiyonu kullanır,
 * böylece renkler her zaman eşleşir. Seçenek sayısı palet uzunluğunun katından
 * bir fazlaysa (ör. 9 seçenek / 8 renk) son dilim ilk dilimle yan yana aynı renge
 * düşmesin diye ikinci renge kaydırılır.
 */
export function getSliceColor(palette: string[], index: number, total: number): string {
    const len = palette.length;
    let idx = index % len;
    if (total > 1 && index === total - 1 && idx === 0) idx = 1 % len;
    return palette[idx];
}
