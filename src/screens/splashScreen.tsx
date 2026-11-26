import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, StatusBar, StyleSheet, Text, View } from 'react-native';
import { theme } from '@theme/index';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/types/RootStackParamList';

const { colors, typography } = theme;

type SplashScreenProps = NativeStackScreenProps<RootStackParamList, 'splash'>;

export default function SplashScreen({ navigation }: SplashScreenProps) {
    const logoOpacity = useRef(new Animated.Value(0)).current;
    const logoScale = useRef(new Animated.Value(0.8)).current;
    const tagOpacity = useRef(new Animated.Value(0)).current;
    const tagSlide = useRef(new Animated.Value(16)).current;

    const onFinish = () => {
        navigation.navigate('login');
    };
    useEffect(() => {
        Animated.sequence([
            Animated.parallel([
                Animated.timing(logoOpacity, {
                    toValue: 1,
                    duration: 700,
                    easing: Easing.out(Easing.ease),
                    useNativeDriver: true,
                }),
                Animated.spring(logoScale, { toValue: 1, friction: 6, useNativeDriver: true }),
            ]),
            Animated.parallel([
                Animated.timing(tagOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
                Animated.timing(tagSlide, {
                    toValue: 0,
                    duration: 500,
                    easing: Easing.out(Easing.ease),
                    useNativeDriver: true,
                }),
            ]),
        ]).start();

        const timer = setTimeout(onFinish, 2800);
        return () => clearTimeout(timer);
    }, [2800, onFinish, logoOpacity, logoScale, tagOpacity, tagSlide]);

    return (
        <View style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor={colors.splashTop} />

            {/* soft orange glow at the bottom, like the design reference */}
            <View style={styles.glow} />

            <View style={styles.center}>
                <Animated.View style={{ opacity: logoOpacity, transform: [{ scale: logoScale }] }}>
                    {/* Logo already contains the "RentalMeet" wordmark + tagline */}
                    <Image
                        source={require('../assets/NameLogo.png')}
                        style={styles.logo}
                        resizeMode="contain"
                    />
                </Animated.View>

                <Animated.View
                    style={{ opacity: tagOpacity, transform: [{ translateY: tagSlide }] }}
                >
                    <Text style={styles.categories}>
                        Banquet Halls | Hotels | Lawns | Conference Halls
                    </Text>
                </Animated.View>
            </View>

            <Animated.View style={[styles.footer, { opacity: tagOpacity }]}>
                <View style={styles.dots}>
                    <View style={[styles.dot, styles.dotActive]} />
                    <View style={styles.dot} />
                    <View style={styles.dot} />
                </View>
            </Animated.View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.splashTop,
    },
    glow: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: '45%',
        backgroundColor: colors.primarySoft,
        borderTopLeftRadius: 400,
        borderTopRightRadius: 400,
        opacity: 0.9,
    },
    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 40,
    },
    logo: {
        width: 280,
        height: 70,
        marginBottom: 20,
    },
    categories: {
        ...typography.caption,
        color: colors.secondary,
        letterSpacing: 0.4,
        textAlign: 'center',
    },
    footer: {
        paddingBottom: 48,
        alignItems: 'center',
    },
    dots: {
        flexDirection: 'row',
        gap: 8,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: colors.border,
    },
    dotActive: {
        backgroundColor: colors.primary,
        width: 20,
    },
});
