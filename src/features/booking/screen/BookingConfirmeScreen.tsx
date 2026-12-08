import React, { useEffect, useRef } from 'react';
import {
    Animated,
    BackHandler,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { CalendarDays, Check, Clock, Users } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { RootStackParamList } from '@/types/RootStackParamList';

type BookingConfirmedProps = NativeStackScreenProps<RootStackParamList, 'BookingConfirmed'>;

const shadow = (opacity = 0.07, blur = 8) =>
    Platform.select({
        ios: {
            shadowColor: '#201E1E',
            shadowOpacity: opacity,
            shadowRadius: blur,
            shadowOffset: { width: 0, height: 3 },
        },
        android: { elevation: 2 },
    });

const formatINR = (v?: number): string => {
    const n = Math.round(Number(v) || 0);
    const s = Math.abs(n).toString();
    const rest = s.slice(0, -3);
    return `₹${rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},` : ''}${s.slice(-3)}`;
};

const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const fmtDate = (s: string) => {
    const d = new Date(`${s}T00:00:00`);
    return isNaN(d.getTime())
        ? s
        : `${WEEK[d.getDay()]}, ${d.getDate()} ${MONTH[d.getMonth()]} ${d.getFullYear()}`;
};
const fmt12 = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return `${h % 12 || 12}:${String(m || 0).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};

const BookingConfirmed = ({ navigation, route }: BookingConfirmedProps) => {
    const insets = useSafeAreaInsets();
    const p = route.params;
    const scale = useRef(new Animated.Value(0)).current;
    const fade = useRef(new Animated.Value(0)).current;

    const goHome = () => navigation.popToTop();

    useEffect(() => {
        Animated.sequence([
            Animated.spring(scale, { toValue: 1, friction: 5, useNativeDriver: true }),
            Animated.timing(fade, { toValue: 1, duration: 350, useNativeDriver: true }),
        ]).start();

        navigation.setOptions({ gestureEnabled: false });
        const sub = BackHandler.addEventListener('hardwareBackPress', () => {
            navigation.popToTop();
            return true;
        });
        return () => sub.remove();
    }, []);

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <Animated.View style={[styles.badgeOuter, { transform: [{ scale }] }]}>
                    <View style={styles.badgeInner}>
                        <Check size={40} color="#FFFFFF" strokeWidth={3.2} />
                    </View>
                </Animated.View>

                <Animated.View style={{ opacity: fade, alignItems: 'center', width: '100%' }}>
                    <Text style={styles.title}>Booking request sent!</Text>
                    <Text style={styles.subtitle}>
                        {p.venueName} will confirm your booking
                        {p.confirmationHours ? ` within ${p.confirmationHours} hours` : ' shortly'}.
                    </Text>

                    {!!p.bookingNumber && (
                        <View style={styles.refPill}>
                            <Text style={styles.refLabel}>Booking ID</Text>
                            <Text style={styles.refValue}>{p.bookingNumber}</Text>
                        </View>
                    )}

                    <View style={styles.card}>
                        <Text style={styles.venue} numberOfLines={2}>
                            {p.venueName}
                        </Text>
                        <View style={styles.row}>
                            <CalendarDays size={16} color={colors.primary} strokeWidth={2} />
                            <Text style={styles.rowText}>{fmtDate(p.bookingDate)}</Text>
                        </View>
                        <View style={styles.row}>
                            <Clock size={16} color={colors.primary} strokeWidth={2} />
                            <Text style={styles.rowText}>
                                {fmt12(p.startTime)} – {fmt12(p.endTime)}
                            </Text>
                        </View>
                        {!!p.guestCount && (
                            <View style={styles.row}>
                                <Users size={16} color={colors.primary} strokeWidth={2} />
                                <Text style={styles.rowText}>{p.guestCount} guests</Text>
                            </View>
                        )}
                        <View style={styles.divider} />
                        <View style={styles.totalRow}>
                            <Text style={styles.totalLabel}>Total amount</Text>
                            <Text style={styles.totalValue}>{formatINR(p.amount)}</Text>
                        </View>
                    </View>
                </Animated.View>
            </ScrollView>

            <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.sm }]}>
                <Pressable
                    onPress={goHome}
                    style={({ pressed }) => [
                        styles.cta,
                        pressed && { backgroundColor: colors.primaryDark },
                    ]}
                >
                    <Text style={styles.ctaText}>Back to home</Text>
                </Pressable>
            </View>
        </View>
    );
};

export default BookingConfirmed;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    content: {
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.xl,
    },

    badgeOuter: {
        width: 120,
        height: 120,
        borderRadius: 60,
        backgroundColor: '#DDF0DE',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.lg,
    },
    badgeInner: {
        width: 82,
        height: 82,
        borderRadius: 41,
        backgroundColor: colors.success,
        alignItems: 'center',
        justifyContent: 'center',
    },

    title: {
        ...typography.h2,
        fontSize: 22,
        fontWeight: '700',
        color: colors.textPrimary,
        textAlign: 'center',
    },
    subtitle: {
        ...typography.body,
        fontSize: 13.5,
        color: colors.textSecondary,
        textAlign: 'center',
        marginTop: 6,
        paddingHorizontal: spacing.md,
    },

    refPill: {
        alignItems: 'center',
        marginTop: spacing.md,
        paddingVertical: 8,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.lg,
        backgroundColor: colors.primaryLight,
    },
    refLabel: { ...typography.caption, fontSize: 11, color: colors.textSecondary },
    refValue: { fontSize: 15, fontWeight: '700', letterSpacing: 0.5, color: colors.textPrimary },

    card: {
        width: '100%',
        marginTop: spacing.lg,
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    venue: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.sm },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 5 },
    rowText: { fontSize: 13.5, fontWeight: '500', color: colors.textPrimary },
    divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm },
    totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    totalLabel: { ...typography.body, fontSize: 13, color: colors.textSecondary },
    totalValue: { fontSize: 18, fontWeight: '700', color: colors.primary },

    bottom: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm },
    cta: {
        height: 48,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    ctaText: { ...typography.button, fontSize: 15, color: colors.textOnPrimary },
});
