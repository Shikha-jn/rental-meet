import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DrawerActions } from '@react-navigation/native';
import { NativeBottomTabScreenProps } from '@react-navigation/bottom-tabs/unstable';
import {
    Building2,
    CalendarCheck,
    CalendarDays,
    IndianRupee,
    Search,
    User,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { AmbassadorTabParamList } from '@/types/AmbassadorTabParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useGetAmbassadorBookings } from '../ambassador.hook';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AmbassadorDrawerParamList } from '@/types/AmbassadorDrawerParamList';
import { RootStackParamList } from '@/types/RootStackParamList';

type AmbassadorVenueBookingScreenProps = NativeBottomTabScreenProps<
    AmbassadorTabParamList,
    'VenueBooking'
>;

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

const formatINR = (value: number | string | undefined | null): string => {
    const n = Math.round(Number(value ?? 0));
    if (!Number.isFinite(n)) return '₹0';
    const s = Math.abs(n).toString();
    const rest = s.slice(0, -3);
    const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${s.slice(-3)}` : s;
    return `${n < 0 ? '-' : ''}₹${grouped}`;
};

const formatDate = (value?: string) => {
    if (!value) return '';
    const d = new Date(value);
    return isNaN(d.getTime())
        ? ''
        : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const STATUS_STYLE: Record<string, { label: string; color: string; bg: string }> = {
    pending: { label: 'Pending', color: '#B7791F', bg: '#FBEBC8' },
    confirmed: { label: 'Confirmed', color: '#2F7D32', bg: '#DDF0DE' },
    completed: { label: 'Completed', color: '#1F62B8', bg: '#DCE9F9' },
    cancelled: { label: 'Cancelled', color: '#E5383B', bg: '#FDE0E0' },
};

const statusStyle = (status?: string) =>
    STATUS_STYLE[String(status ?? '').toLowerCase()] ?? {
        label: status ? String(status).replace(/^./, c => c.toUpperCase()) : 'Unknown',
        color: '#3F4A66',
        bg: '#E6E9F2',
    };

const FILTERS = ['all', 'pending', 'confirmed', 'completed', 'cancelled'];

const Meta: React.FC<{ Icon: any; text?: string }> = ({ Icon, text }) =>
    text ? (
        <View style={styles.meta}>
            <Icon size={12} color={colors.textMuted} strokeWidth={2} />
            <Text style={styles.metaText} numberOfLines={1}>
                {text}
            </Text>
        </View>
    ) : null;

const BookingCard: React.FC<{ item: any }> = ({ item }) => {
    const customer =
        item?.customerName ?? item?.customer?.name ?? item?.customerDetails?.name ?? 'Customer';
    const venueName = item?.venueName ?? item?.venue?.businessName;
    const amount = item?.totalAmount ?? item?.amount ?? item?.priceBreakdown?.total;
    const share = item?.ambassadorShare ?? item?.ambassadorProfitShare ?? item?.shareAmount;
    const date = formatDate(item?.date ?? item?.bookingDate ?? item?.createdAt);
    const s = statusStyle(item?.status);

    return (
        <View style={styles.card}>
            <View style={styles.cardTop}>
                <View style={[styles.icon, { backgroundColor: '#DCE9F9' }]}>
                    <CalendarCheck size={18} color="#1F62B8" strokeWidth={1.8} />
                </View>
                <View style={styles.cardBody}>
                    <View style={styles.row}>
                        <Text style={styles.name} numberOfLines={1}>
                            {venueName || 'Venue booking'}
                        </Text>
                        <View style={[styles.chip, { backgroundColor: s.bg }]}>
                            <Text style={[styles.chipText, { color: s.color }]}>{s.label}</Text>
                        </View>
                    </View>
                    <Meta Icon={User} text={customer} />
                    <Meta Icon={CalendarDays} text={date} />
                </View>
            </View>
            <View style={styles.footer}>
                <View>
                    <Text style={styles.footerLabel}>Booking amount</Text>
                    <Text style={styles.amount}>{formatINR(amount)}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.footerLabel}>Your share</Text>
                    <Text style={[styles.amount, { color: '#2F7D32' }]}>{formatINR(share)}</Text>
                </View>
            </View>
        </View>
    );
};

const AmbassadorVenueBookingScreen = ({ navigation }: AmbassadorVenueBookingScreenProps) => {
    const rootNav = navigation
        .getParent<NativeStackNavigationProp<AmbassadorDrawerParamList>>()
        .getParent<NativeStackNavigationProp<RootStackParamList>>();
    const insets = useSafeAreaInsets();
    const [filter, setFilter] = useState('all');
    const [query, setQuery] = useState('');
    const {
        data: ambassadorBookings,
        isLoading: loadingAmbassadorBooking,
        isRefetching,
        refetch: refetchAmbassadorBooking,
    } = useGetAmbassadorBookings();

    const bookings: any[] = ambassadorBookings?.bookings ?? [];
    const count = Number(ambassadorBookings?.count ?? bookings.length);

    const counts = useMemo(() => {
        const m: Record<string, number> = { all: bookings.length };
        bookings.forEach(b => {
            const st = String(b?.status ?? '').toLowerCase();
            m[st] = (m[st] ?? 0) + 1;
        });
        return m;
    }, [bookings]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return bookings
            .filter(b => filter === 'all' || String(b?.status ?? '').toLowerCase() === filter)
            .filter(
                b =>
                    !q ||
                    [
                        b?.customerName,
                        b?.customer?.name,
                        b?.customerDetails?.name,
                        b?.venueName,
                        b?.venue?.businessName,
                    ]
                        .filter(Boolean)
                        .some(v => String(v).toLowerCase().includes(q)),
            )
            .sort(
                (a, b) =>
                    +new Date(b?.date ?? b?.createdAt ?? 0) -
                    +new Date(a?.date ?? a?.createdAt ?? 0),
            );
    }, [bookings, filter, query]);

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => rootNav.navigate('Notification')}
            />

            {loadingAmbassadorBooking ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                        paddingHorizontal: spacing.lg,
                        paddingBottom: insets.bottom + spacing.xl,
                    }}
                    refreshControl={
                        <RefreshControl
                            refreshing={!!isRefetching}
                            onRefresh={() => refetchAmbassadorBooking()}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                >
                    <Text style={styles.title}>Venue Bookings</Text>
                    <Text style={styles.subtitle}>Bookings on venues you listed</Text>

                    <View style={styles.hero}>
                        <View style={styles.heroIcon}>
                            <IndianRupee size={20} color="#FFFFFF" strokeWidth={2.2} />
                        </View>
                        <View style={styles.heroText}>
                            <Text style={styles.heroLabel}>Total share earnings</Text>
                            <Text style={styles.heroValue} numberOfLines={1} adjustsFontSizeToFit>
                                {formatINR(ambassadorBookings?.totalShareEarnings)}
                            </Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                            <Text style={styles.heroLabel}>Bookings</Text>
                            <Text style={styles.heroSmall}>{count}</Text>
                        </View>
                    </View>

                    {bookings.length > 0 && (
                        <>
                            <View style={styles.search}>
                                <Search size={16} color={colors.textMuted} strokeWidth={2} />
                                <TextInput
                                    value={query}
                                    onChangeText={setQuery}
                                    placeholder="Search venue or customer"
                                    placeholderTextColor={colors.textMuted}
                                    style={styles.searchInput}
                                />
                            </View>

                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={false}
                                contentContainerStyle={styles.filters}
                            >
                                {FILTERS.map(f => {
                                    const active = f === filter;
                                    return (
                                        <Pressable
                                            key={f}
                                            onPress={() => setFilter(f)}
                                            style={[
                                                styles.filterChip,
                                                active && styles.filterActive,
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.filterText,
                                                    active && styles.filterTextActive,
                                                ]}
                                            >
                                                {f === 'all' ? 'All' : statusStyle(f).label} ·{' '}
                                                {counts[f] ?? 0}
                                            </Text>
                                        </Pressable>
                                    );
                                })}
                            </ScrollView>
                        </>
                    )}

                    <Text
                        style={[
                            styles.sectionTitle,
                            bookings.length === 0 && { marginTop: spacing.lg },
                        ]}
                    >
                        Bookings
                    </Text>
                    {filtered.length ? (
                        filtered.map((b, i) => <BookingCard key={b?._id ?? i} item={b} />)
                    ) : (
                        <View style={styles.empty}>
                            <Building2 size={26} color={colors.textMuted} strokeWidth={1.5} />
                            <Text style={styles.emptyTitle}>No bookings yet</Text>
                            <Text style={styles.emptySub}>
                                {bookings.length
                                    ? 'Try a different filter or search.'
                                    : 'Bookings on your listed venues will show up here.'}
                            </Text>
                        </View>
                    )}
                </ScrollView>
            )}
        </View>
    );
};

export default AmbassadorVenueBookingScreen;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

    title: {
        ...typography.h2,
        fontSize: 20,
        fontWeight: '700',
        color: colors.textPrimary,
        marginTop: spacing.sm,
    },
    subtitle: { ...typography.body, fontSize: 13, color: colors.textSecondary, marginTop: 2 },

    hero: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.md,
        padding: spacing.md,
        borderRadius: 20,
        backgroundColor: colors.primaryLight,
    },
    heroIcon: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    heroText: { flex: 1, marginLeft: spacing.md },
    heroLabel: { ...typography.caption, fontSize: 12, color: colors.textSecondary },
    heroValue: { fontSize: 24, fontWeight: '700', color: colors.textPrimary, marginTop: 1 },
    heroSmall: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginTop: 1 },

    search: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginTop: spacing.md,
        paddingHorizontal: spacing.md,
        borderRadius: radius.pill,
        backgroundColor: '#FFFFFF',
        ...shadow(0.05, 6),
    },
    searchInput: { flex: 1, paddingVertical: 10, fontSize: 13, color: colors.textPrimary },

    filters: { gap: spacing.sm, paddingVertical: spacing.md },
    filterChip: {
        paddingVertical: 6,
        paddingHorizontal: 14,
        borderRadius: radius.pill,
        backgroundColor: colors.border,
    },
    filterActive: { backgroundColor: colors.primary },
    filterText: { fontSize: 12.5, fontWeight: '600', color: colors.textSecondary },
    filterTextActive: { color: colors.textOnPrimary },

    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.textPrimary,
        marginBottom: spacing.sm,
    },

    card: {
        marginBottom: spacing.sm,
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    cardTop: { flexDirection: 'row' },
    icon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardBody: { flex: 1, marginLeft: spacing.md },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    name: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
    metaText: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, flexShrink: 1 },

    chip: { paddingVertical: 2, paddingHorizontal: 8, borderRadius: radius.pill },
    chipText: { fontSize: 10.5, fontWeight: '700' },

    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: spacing.md,
        paddingTop: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    footerLabel: { ...typography.caption, fontSize: 11, color: colors.textMuted },
    amount: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },

    empty: {
        alignItems: 'center',
        paddingVertical: spacing.xl,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(0.05, 6),
    },
    emptyTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.textPrimary,
        marginTop: spacing.sm,
    },
    emptySub: {
        ...typography.caption,
        fontSize: 12,
        color: colors.textMuted,
        textAlign: 'center',
        marginTop: 2,
    },
});
