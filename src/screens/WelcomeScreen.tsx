import React, { useEffect, useRef } from 'react';
import {
    Animated,
    Image,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    useWindowDimensions,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ArrowRight, Headset, LucideIcon, MapPin, ShieldCheck } from 'lucide-react-native';
import { colors, radius, shadows, spacing, typography } from '../theme';
import { RootStackParamList } from '@/types/RootStackParamList';

type WelcomeScreenProps = NativeStackScreenProps<RootStackParamList, 'Welcome'>;

const FEATURES: { key: string; Icon: LucideIcon; label: string }[] = [
    { key: 'pan-india', Icon: MapPin, label: 'Pan India\nVenues' },
    { key: 'verified', Icon: ShieldCheck, label: 'Verified Venues\n& Trusted' },
    { key: 'support', Icon: Headset, label: 'Easy Booking\n& Support' },
];

const MAX_WIDTH = 520;

const WelcomeScreen = ({ navigation }: WelcomeScreenProps) => {
    const insets = useSafeAreaInsets();
    const { width, height } = useWindowDimensions();

    const contentWidth = Math.min(width, MAX_WIDTH);
    const scale = Math.min(Math.max(width / 390, 0.85), 1.2);
    const compact = height < 700;
    const heroHeight = Math.max(
        190,
        Math.min(contentWidth * 0.85, height * (compact ? 0.3 : 0.36)),
    );
    const featureIcon = Math.round(30 * scale);

    const anims = useRef([0, 1, 2, 3].map(() => new Animated.Value(0))).current;

    useEffect(() => {
        Animated.stagger(
            110,
            anims.map(v =>
                Animated.timing(v, { toValue: 1, duration: 420, useNativeDriver: true }),
            ),
        ).start();
    }, [anims]);

    const enter = (i: number) => ({
        opacity: anims[i],
        transform: [
            { translateY: anims[i].interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) },
        ],
    });

    return (
        <View style={styles.root}>
            <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

            <View
                pointerEvents="none"
                style={[styles.blob, styles.blobTop, { width: width * 0.7, height: width * 0.7 }]}
            />
            <View
                pointerEvents="none"
                style={[
                    styles.blob,
                    styles.blobBottom,
                    { width: width * 0.55, height: width * 0.55 },
                ]}
            />

            <ScrollView
                bounces={false}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={[
                    styles.content,
                    {
                        paddingTop: insets.top + (compact ? spacing.md : spacing.xl),
                        paddingBottom: insets.bottom + spacing.lg,
                    },
                ]}
            >
                <View style={[styles.inner, { width: contentWidth }]}>
                    <Animated.View style={[styles.top, enter(0)]}>
                        <Image
                            source={require('../assets/images/logo.png')}
                            style={[styles.logo, { height: Math.round(62 * scale) }]}
                            resizeMode="contain"
                            accessibilityLabel="RentalMeet logo"
                        />

                        <View style={styles.headlineWrap}>
                            <Text
                                style={[
                                    styles.headlineDark,
                                    {
                                        fontSize: Math.round(30 * scale),
                                        lineHeight: Math.round(36 * scale),
                                    },
                                ]}
                            >
                                India’s Smart
                            </Text>
                            <Text
                                style={[
                                    styles.headlineOrange,
                                    {
                                        fontSize: Math.round(30 * scale),
                                        lineHeight: Math.round(36 * scale),
                                    },
                                ]}
                            >
                                Venue Booking Platform
                            </Text>
                            <View style={styles.taglinePill}>
                                <Text style={styles.taglineText}>
                                    Find. Compare. Book. All in One Place.
                                </Text>
                            </View>
                        </View>
                    </Animated.View>

                    <Animated.View style={[styles.heroWrap, enter(1)]}>
                        <Image
                            source={require('../assets/images/hero.png')}
                            style={{ width: '100%', height: heroHeight }}
                            resizeMode="contain"
                        />
                    </Animated.View>

                    <Animated.View style={[styles.featuresRow, enter(2)]}>
                        {FEATURES.map(({ key, Icon, label }) => (
                            <View key={key} style={styles.feature}>
                                <View
                                    style={[
                                        styles.featureIcon,
                                        {
                                            width: featureIcon + 22,
                                            height: featureIcon + 22,
                                            borderRadius: (featureIcon + 22) / 2,
                                        },
                                    ]}
                                >
                                    <Icon
                                        size={featureIcon}
                                        color={colors.primary}
                                        strokeWidth={1.75}
                                    />
                                </View>
                                <Text
                                    style={[
                                        styles.featureText,
                                        { fontSize: Math.round(12.5 * scale) },
                                    ]}
                                >
                                    {label}
                                </Text>
                            </View>
                        ))}
                    </Animated.View>

                    <Animated.View style={[styles.actions, enter(3)]}>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Get started"
                            onPress={() => navigation.navigate('RoleSelect')}
                            style={({ pressed }) => [
                                styles.primaryBtn,
                                pressed && {
                                    backgroundColor: colors.primaryDark,
                                    transform: [{ scale: 0.98 }],
                                },
                            ]}
                        >
                            <Text style={styles.primaryBtnText}>Get Started</Text>
                            <ArrowRight size={20} color={colors.textOnPrimary} strokeWidth={2.4} />
                        </Pressable>

                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Login or sign up"
                            onPress={() => navigation.navigate('Login')}
                            style={({ pressed }) => [
                                styles.outlineBtn,
                                pressed && {
                                    backgroundColor: colors.primarySoft,
                                    transform: [{ scale: 0.98 }],
                                },
                            ]}
                        >
                            <Text style={styles.outlineBtnText}>Login / Sign Up</Text>
                        </Pressable>
                    </Animated.View>
                </View>
            </ScrollView>
        </View>
    );
};

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },

    blob: { position: 'absolute', borderRadius: 999 },
    blobTop: { top: -60, right: -80, backgroundColor: colors.primaryLight },
    blobBottom: { bottom: -70, left: -90, backgroundColor: colors.primarySoft },

    content: { flexGrow: 1, alignItems: 'center', justifyContent: 'space-between' },
    inner: { flexGrow: 1, paddingHorizontal: spacing.xl, justifyContent: 'space-between' },

    top: { alignItems: 'center' },
    logo: { width: '100%' },
    headlineWrap: { alignItems: 'center', marginTop: spacing.lg },
    headlineDark: { ...typography.h1, color: colors.textPrimary, textAlign: 'center' },
    headlineOrange: { ...typography.h1, color: colors.primary, textAlign: 'center' },
    taglinePill: {
        marginTop: spacing.md,
        paddingVertical: 6,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.pill,
        backgroundColor: colors.primaryLight,
    },
    taglineText: {
        ...typography.caption,
        fontWeight: '600',
        color: colors.textSecondary,
        textAlign: 'center',
    },

    heroWrap: { alignItems: 'center', marginVertical: spacing.md },

    featuresRow: { flexDirection: 'row', gap: spacing.sm },
    feature: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.xs,
        borderRadius: radius.lg,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
    },
    featureIcon: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primaryLight,
    },
    featureText: {
        ...typography.body,
        fontWeight: '600',
        color: colors.textPrimary,
        textAlign: 'center',
        marginTop: spacing.sm,
    },

    actions: { marginTop: spacing.xl },
    primaryBtn: {
        height: 54,
        flexDirection: 'row',
        gap: spacing.sm,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        ...shadows.button,
    },
    primaryBtnText: { ...typography.button, color: colors.textOnPrimary },
    outlineBtn: {
        height: 54,
        marginTop: spacing.md,
        borderRadius: radius.pill,
        borderWidth: 1.5,
        borderColor: colors.primary,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
    },
    outlineBtnText: { ...typography.button, color: colors.primary },
});

export default WelcomeScreen;
