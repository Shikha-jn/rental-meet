import { Platform, TextStyle } from 'react-native';

/**
 * RentalMeet theme — colors sampled directly from the logo:
 *  - Orange  rgb(248,157,9)  -> #F89D09
 *  - Charcoal rgb(32,30,30)  -> #201E1E
 */
export const colors = {
    primary: '#F89D09',
    primaryDark: '#E08A00', // pressed state
    primaryLight: '#FEF1E8', // soft tint (illustration / backgrounds)
    primarySoft: '#FFF8EC',

    secondary: '#201E1E', // logo charcoal
    textPrimary: '#201E1E',
    textSecondary: '#5F5B5B',
    textMuted: '#8E8A8A',
    textOnPrimary: '#FFFFFF',

    background: '#FFFFFF',
    surface: '#FFFFFF',
    border: '#EDEAEA',
    divider: '#E6E2E2',

    like: '#E5484D',
    success: '#2E9E5B',
    danger: '#D64545',
} as const;

export const spacing = {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
} as const;

export const radius = {
    sm: 8,
    md: 12,
    lg: 16,
    pill: 999,
} as const;

const fontFamily = Platform.select({
    ios: 'System',
    android: 'sans-serif',
    default: 'System',
});

export const typography: Record<
    'h1' | 'h2' | 'subtitle' | 'body' | 'caption' | 'button',
    TextStyle
> = {
    h1: { fontFamily, fontSize: 30, fontWeight: '700', lineHeight: 36 },
    h2: { fontFamily, fontSize: 22, fontWeight: '600', lineHeight: 28 },
    subtitle: { fontFamily, fontSize: 18, fontWeight: '400', lineHeight: 26 },
    body: { fontFamily, fontSize: 14, fontWeight: '400', lineHeight: 20 },
    caption: { fontFamily, fontSize: 13, fontWeight: '400', lineHeight: 18 },
    button: { fontFamily, fontSize: 17, fontWeight: '600', lineHeight: 22 },
};

export const shadows = {
    button: Platform.select({
        ios: {
            shadowColor: colors.primary,
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.3,
            shadowRadius: 10,
        },
        android: { elevation: 5 },
        default: {},
    }),
};

const theme = { colors, spacing, radius, typography, shadows };
export type Theme = typeof theme;
export default theme;