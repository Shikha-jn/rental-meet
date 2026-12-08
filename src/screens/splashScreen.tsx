import React, { useEffect, useMemo, useRef } from 'react';
import {
    Animated,
    Easing,
    Image,
    StatusBar,
    StyleSheet,
    Text,
    View,
    useWindowDimensions,
} from 'react-native';
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Hotel, PartyPopper, Presentation, Trees, LucideIcon } from 'lucide-react-native';
import theme from '@theme/index';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/types/RootStackParamList';
import useAuthStore from '@/store/authStore';

const { colors, typography, spacing } = theme;

type SplashScreenProps = NativeStackScreenProps<RootStackParamList, 'Splash'>;

const SPLASH_DURATION = 3400;
const EXIT_DURATION = 350;

const LOGO_W = 250;
const LOGO_H = 62;
const RING = 170; // base diameter of the "ping" rings

const CATEGORIES: { key: string; label: string; Icon: LucideIcon }[] = [
    { key: 'banquet', label: 'Banquet Halls', Icon: PartyPopper },
    { key: 'hotels', label: 'Hotels', Icon: Hotel },
    { key: 'lawns', label: 'Lawns', Icon: Trees },
    { key: 'conference', label: 'Conference Halls', Icon: Presentation },
];

// Same skyline motif used on the role-selection screen
const SKYLINE_PATH =
    'M0 90V62h10V52l6-8 6 8v10h8V40h4v-8l4-6 4 6v8h4v50zM60 90V58h12V46l8-12 8 12v12h12v32zM112 90V50h6V30l4-8 4 8v20h6V28l5-12 5 12v62zM160 90V44h8V26l5-10 5 10v18h8v46zM206 90V56h14V44l8-10 8 10v12h14v34zM262 90V52h8V36l6-10 6 10v16h10V34l5-10 5 10v56zM318 90V60h10V48l7-9 7 9v12h18v30z';

export default function SplashScreen({ navigation }: SplashScreenProps) {
    const { width: W, height: H } = useWindowDimensions();
    const isAuthenticated = useAuthStore.getState().isAuthenticated;
    const user = useAuthStore.getState().user;
    const screenOpacity = useRef(new Animated.Value(1)).current;
    const skylineIn = useRef(new Animated.Value(0)).current;
    const logoIn = useRef(new Animated.Value(0)).current;
    const tagIn = useRef(new Animated.Value(0)).current;
    const chipAnims = useMemo(() => CATEGORIES.map(() => new Animated.Value(0)), []);
    const rings = useMemo(() => [0, 1, 2].map(() => new Animated.Value(0)), []);

    useEffect(() => {
        const smooth = Easing.bezier(0.2, 0.8, 0.2, 1);
        const rise = (v: Animated.Value, duration: number, delay = 0) =>
            Animated.timing(v, {
                toValue: 1,
                duration,
                delay,
                easing: smooth,
                useNativeDriver: true,
            });

        // Entrance: skyline rises, logo settles, tagline and categories follow
        const intro = Animated.parallel([
            rise(skylineIn, 1100),
            rise(logoIn, 750, 150),
            rise(tagIn, 650, 450),
            Animated.sequence([
                Animated.delay(800),
                Animated.stagger(
                    90,
                    chipAnims.map(v => rise(v, 600)),
                ),
            ]),
        ]);

        // Location "ping" rings behind the logo, staggered
        const pings = rings.map((v, i) =>
            Animated.sequence([
                Animated.delay(500 + i * 750),
                Animated.loop(
                    Animated.timing(v, {
                        toValue: 1,
                        duration: 2400,
                        easing: Easing.out(Easing.quad),
                        useNativeDriver: true,
                    }),
                ),
            ]),
        );

        intro.start();
        pings.forEach(p => p.start());

        // Calm exit, then move on
        const exitTimer = setTimeout(() => {
            Animated.timing(screenOpacity, {
                toValue: 0,
                duration: EXIT_DURATION,
                easing: Easing.in(Easing.cubic),
                useNativeDriver: true,
            }).start(({ finished }) => {
                if (finished) {
                    console.log('Is authenticated : ', isAuthenticated);
                    if (isAuthenticated) {
                        const role = user?.role;
                        if (role === 'customer') navigation.replace('User');
                        if (role === 'owner') navigation.replace('Venue');
                        if (role === 'vendor') navigation.replace('Vendor');
                        if (role === 'ambassador') navigation.replace('Ambassador');
                    } else {
                        navigation.replace('Welcome');
                    }
                }
            });
        }, SPLASH_DURATION - EXIT_DURATION);

        return () => {
            clearTimeout(exitTimer);
            intro.stop();
            pings.forEach(p => p.stop());
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const reveal = (v: Animated.Value, distance = 14) => ({
        opacity: v,
        transform: [
            { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) },
        ],
    });

    const skylineH = Math.min(150, H * 0.2);

    return (
        <Animated.View style={[styles.container, { opacity: screenOpacity }]}>
            <StatusBar barStyle="dark-content" backgroundColor={colors.background} />

            {/* Warm glow behind the logo */}
            <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
                <Defs>
                    <RadialGradient id="rm-splash-glow" cx="50%" cy="40%" r="60%">
                        <Stop offset="0" stopColor={colors.primary} stopOpacity={0.16} />
                        <Stop offset="1" stopColor={colors.primary} stopOpacity={0} />
                    </RadialGradient>
                </Defs>
                <Rect width="100%" height="100%" fill="url(#rm-splash-glow)" />
            </Svg>

            {/* Skyline rising from the bottom */}
            <Animated.View
                pointerEvents="none"
                style={[
                    styles.skyline,
                    {
                        opacity: skylineIn,
                        transform: [
                            {
                                translateY: skylineIn.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [60, 0],
                                }),
                            },
                        ],
                    },
                ]}
            >
                <Svg
                    width="100%"
                    height={skylineH}
                    viewBox="0 0 360 90"
                    preserveAspectRatio="xMidYMax slice"
                >
                    <Path
                        d={SKYLINE_PATH}
                        fill={colors.primary}
                        opacity={0.1}
                        transform="translate(18 9) scale(0.9)"
                    />
                    <Path d={SKYLINE_PATH} fill={colors.primary} opacity={0.2} />
                </Svg>
            </Animated.View>

            <View style={[styles.content, { paddingBottom: H * 0.1 }]}>
                {/* Logo with ping rings */}
                <View style={styles.logoWrap}>
                    {rings.map((v, i) => (
                        <Animated.View
                            key={i}
                            pointerEvents="none"
                            style={[
                                styles.ring,
                                {
                                    opacity: v.interpolate({
                                        inputRange: [0, 0.15, 1],
                                        outputRange: [0, 0.35, 0],
                                    }),
                                    transform: [
                                        {
                                            scale: v.interpolate({
                                                inputRange: [0, 1],
                                                outputRange: [0.6, 2.1],
                                            }),
                                        },
                                    ],
                                },
                            ]}
                        />
                    ))}
                    <Animated.View
                        style={{
                            opacity: logoIn,
                            transform: [
                                {
                                    scale: logoIn.interpolate({
                                        inputRange: [0, 1],
                                        outputRange: [0.9, 1],
                                    }),
                                },
                            ],
                        }}
                    >
                        <Image
                            source={require('../assets/images/logo.png')}
                            style={styles.logo}
                            resizeMode="contain"
                        />
                    </Animated.View>
                </View>

                <Animated.Text style={[styles.tagline, reveal(tagIn)]}>
                    India’s Smart Venue Booking Platform
                </Animated.Text>

                {/* What you can book */}
                <View style={styles.chips}>
                    {CATEGORIES.map(({ key, label, Icon }, i) => (
                        <Animated.View key={key} style={[styles.chip, reveal(chipAnims[i], 12)]}>
                            <View style={styles.chipIcon}>
                                <Icon size={22} color={colors.primary} strokeWidth={1.8} />
                            </View>
                            <Text style={styles.chipLabel} numberOfLines={2}>
                                {label}
                            </Text>
                        </Animated.View>
                    ))}
                </View>
            </View>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
        overflow: 'hidden',
    },

    content: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.xl,
    },

    logoWrap: {
        width: LOGO_W,
        height: LOGO_H,
        alignItems: 'center',
        justifyContent: 'center',
    },
    ring: {
        position: 'absolute',
        width: RING,
        height: RING,
        left: (LOGO_W - RING) / 2,
        top: (LOGO_H - RING) / 2,
        borderRadius: RING / 2,
        borderWidth: 1.5,
        borderColor: colors.primary,
    },
    logo: { width: LOGO_W, height: LOGO_H },

    tagline: {
        ...typography.body,
        fontSize: 15,
        color: colors.textSecondary,
        marginTop: spacing.lg,
        textAlign: 'center',
    },

    chips: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: spacing.md,
        marginTop: spacing.xxl + spacing.lg,
    },
    chip: { width: 74, alignItems: 'center' },
    chipIcon: {
        width: 52,
        height: 52,
        borderRadius: 26,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primarySoft,
        borderWidth: 1,
        borderColor: colors.primaryLight,
    },
    chipLabel: {
        ...typography.caption,
        fontSize: 12,
        lineHeight: 16,
        color: colors.textSecondary,
        textAlign: 'center',
        marginTop: spacing.sm,
    },

    skyline: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
