import { TextStyle, ViewStyle } from 'react-native';

// ---------------------------------------------------------------------------
// Colors (taken from the RentalMeet logo)
// Logo orange   -> "Rental" wordmark
// Logo charcoal -> "Meet" wordmark and tagline
// ---------------------------------------------------------------------------
export const colors = {
    // Brand
    primary: '#F99D0B',
    primaryDark: '#E08600',
    primaryLight: '#FFB63D',
    primarySoft: '#FFF4E0',
    secondary: '#212121',

    // Neutrals
    white: '#FFFFFF',
    background: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceAlt: '#FFF9F0',
    border: '#E8E8E8',
    divider: '#F0F0F0',
    slate: '#4A4A4A',
    overlay: 'rgba(33, 33, 33, 0.55)',

    // Text
    textPrimary: '#212121',
    textSecondary: '#6B6B6B',
    textHint: '#9E9E9E',
    textOnPrimary: '#FFFFFF',

    // Status
    success: '#2E9E5B',
    successSoft: '#E6F6EC',
    warning: '#F2B705',
    warningSoft: '#FFF8DB',
    danger: '#D93025',
    dangerSoft: '#FDECEA',
    error: '#D93025',
    rating: '#F99D0B',

    // Splash
    splashTop: '#FFFFFF',
    splashBottom: '#FFE2B0',
} as const;

// Colors used by Alert + Toast for each message type
export const status = {
    success: { color: colors.success, tint: colors.successSoft, iconColor: colors.white },
    error: { color: colors.danger, tint: colors.dangerSoft, iconColor: colors.white },
    warning: { color: colors.warning, tint: colors.warningSoft, iconColor: colors.secondary },
    info: { color: colors.secondary, tint: '#F2F2F2', iconColor: colors.white },
    confirm: { color: colors.primary, tint: colors.primarySoft, iconColor: colors.white },
} as const;

// ---------------------------------------------------------------------------
// Typography (add Poppins to your project, or change the names below)
// ---------------------------------------------------------------------------
export const fontFamily = {
    regular: 'Poppins-Regular',
    medium: 'Poppins-Medium',
    semibold: 'Poppins-SemiBold',
    bold: 'Poppins-Bold',
} as const;

export const typography = {
    h1: { fontFamily: fontFamily.bold, fontSize: 32, lineHeight: 40, color: colors.textPrimary },
    h2: { fontFamily: fontFamily.bold, fontSize: 24, lineHeight: 32, color: colors.textPrimary },
    h3: { fontFamily: fontFamily.bold, fontSize: 20, lineHeight: 28, color: colors.textPrimary },
    title: { fontFamily: fontFamily.semibold, fontSize: 16, lineHeight: 24, color: colors.textPrimary },
    bodyStrong: { fontFamily: fontFamily.semibold, fontSize: 14, lineHeight: 20, color: colors.textPrimary },
    body: { fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 20, color: colors.textSecondary },
    label: { fontFamily: fontFamily.medium, fontSize: 13, lineHeight: 18, color: colors.textSecondary },
    caption: { fontFamily: fontFamily.regular, fontSize: 12, lineHeight: 16, color: colors.textSecondary },
    button: { fontFamily: fontFamily.semibold, fontSize: 16, lineHeight: 24, color: colors.textOnPrimary },
} satisfies Record<string, TextStyle>;

// ---------------------------------------------------------------------------
// Spacing, radius, sizes, motion, shadows
// ---------------------------------------------------------------------------
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, pill: 999 } as const;

export const sizes = { screenPadding: 16, tabBarHeight: 64 } as const;

export const motion = { fast: 150, normal: 250, slow: 400 } as const;

export const shadows = {
    card: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
    },
    glow: {
        shadowColor: colors.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35,
        shadowRadius: 12,
        elevation: 6,
    },
    floating: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.18,
        shadowRadius: 24,
        elevation: 12,
    },
} satisfies Record<string, ViewStyle>;

// ---------------------------------------------------------------------------
// Ready-made component styles
// ---------------------------------------------------------------------------
export const components = {
    primaryButton: {
        height: 52,
        borderRadius: radius.md,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    outlineButton: {
        height: 52,
        borderRadius: radius.md,
        borderWidth: 1.5,
        borderColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    input: {
        height: 52,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: spacing.lg,
        backgroundColor: colors.surface,
    },
    card: {
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        ...shadows.card,
    },
} satisfies Record<string, ViewStyle>;

// ---------------------------------------------------------------------------
// Single theme object
// ---------------------------------------------------------------------------
export const theme = {
    colors,
    status,
    fontFamily,
    typography,
    spacing,
    radius,
    sizes,
    motion,
    shadows,
    components,
};

export type Theme = typeof theme;
export default theme;