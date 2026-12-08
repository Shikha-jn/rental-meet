import React, { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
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
    CalendarCheck,
    CalendarClock,
    CalendarDays,
    Clock,
    IndianRupee,
    LucideIcon,
    MapPin,
    Phone,
    Search,
    Users,
    Wallet,
    X,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { VenueTabParamList } from '@/types/VenueTabParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useGetOwnerVenue } from '@/features/venue/venue.hook';
import { useGetOfflineBooking, useGetOfflineBookingStats } from '../booking.hook';

type Props = NativeBottomTabScreenProps<VenueTabParamList, 'OfflineBooking'>;

const LIMIT = 10;

const FILTERS = [
    { key: 'all', label: 'All' },
    { key: 'confirmed', label: 'Confirmed' },
    { key: 'pending', label: 'Pending' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
];

const STATUS_STYLE: Record<string, { label: string; color: string; bg: string }> = {
    confirmed: { label: 'Confirmed', color: '#2F7D32', bg: '#DDF0DE' },
    pending: { label: 'Pending', color: '#B7791F', bg: '#FBEBC8' },
    completed: { label: 'Completed', color: '#1F62B8', bg: '#DCE9F9' },
    cancelled: { label: 'Cancelled', color: '#E5383B', bg: '#FDE0E0' },
    paid: { label: 'Paid', color: '#2F7D32', bg: '#DDF0DE' },
    partial: { label: 'Partial', color: '#B7791F', bg: '#FBEBC8' },
    'partially paid': { label: 'Partial', color: '#B7791F', bg: '#FBEBC8' },
    overdue: { label: 'Overdue', color: '#E5383B', bg: '#FDE0E0' },
};

const statusStyle = (s?: string) =>
    STATUS_STYLE[String(s ?? '').toLowerCase()] ?? {
        label: s ? String(s) : 'Unknown',
        color: '#3F4A66',
        bg: '#E6E9F2',
    };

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

const formatINR = (value: any): string => {
    const n = Math.round(Number(value ?? 0));
    if (!Number.isFinite(n)) return '₹0';
    const s = Math.abs(n).toString();
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3);
    const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}` : last3;
    return `${n < 0 ? '-' : ''}₹${grouped}`;
};

const formatDate = (value?: string) => {
    if (!value) return '';
    const d = new Date(value);
    return isNaN(d.getTime())
        ? ''
        : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const Chip = ({ status }: { status?: string }) => {
    const s = statusStyle(status);
    return (
        <View style={[styles.chip, { backgroundColor: s.bg }]}>
            <Text style={[styles.chipText, { color: s.color }]}>{s.label}</Text>
        </View>
    );
};

const StatCard = ({
    Icon,
    label,
    value,
    color,
    bg,
}: {
    Icon: LucideIcon;
    label: string;
    value: string | number;
    color: string;
    bg: string;
}) => (
    <View style={styles.statCard}>
        <View style={[styles.statIcon, { backgroundColor: bg }]}>
            <Icon size={18} color={color} strokeWidth={1.9} />
        </View>
        <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
            {value}
        </Text>
        <Text style={styles.statLabel} numberOfLines={1}>
            {label}
        </Text>
    </View>
);

const MiniStat = ({ label, value, color }: { label: string; value: number; color: string }) => (
    <View style={styles.miniItem}>
        <Text style={[styles.miniValue, { color }]}>{value}</Text>
        <Text style={styles.miniLabel}>{label}</Text>
    </View>
);

const BookingCard = ({ booking }: { booking: any }) => {
    const place = [booking?.venueName, booking?.hallName].filter(Boolean).join(' · ');
    const slot = [booking?.eventSlot, booking?.eventType].filter(Boolean).join(' · ');
    const slotTime =
        booking?.startTime && booking?.endTime ? `${booking.startTime} - ${booking.endTime}` : '';
    const due = Number(booking?.balanceDue ?? 0);

    return (
        <View style={styles.card}>
            <View style={styles.cardTop}>
                <View style={styles.iconWrap}>
                    <CalendarCheck size={18} color="#1F62B8" strokeWidth={1.8} />
                </View>
                <View style={styles.flex}>
                    <Text style={styles.customer} numberOfLines={1}>
                        {booking?.customerName || 'Customer'}
                    </Text>
                    {!!booking?.bookingId && (
                        <Text style={styles.sub} numberOfLines={1}>
                            #{booking.bookingId}
                        </Text>
                    )}
                </View>
                <Chip status={booking?.bookingStatus} />
            </View>

            <View style={styles.metaWrap}>
                {!!place && (
                    <View style={styles.meta}>
                        <MapPin size={12} color={colors.textMuted} strokeWidth={2} />
                        <Text style={styles.metaText} numberOfLines={1}>
                            {place}
                        </Text>
                    </View>
                )}
                {!!booking?.eventDate && (
                    <View style={styles.meta}>
                        <CalendarDays size={12} color={colors.textMuted} strokeWidth={2} />
                        <Text style={styles.metaText}>{formatDate(booking.eventDate)}</Text>
                    </View>
                )}
                {!!(slot || slotTime) && (
                    <View style={styles.meta}>
                        <Clock size={12} color={colors.textMuted} strokeWidth={2} />
                        <Text style={styles.metaText}>{slotTime || slot}</Text>
                    </View>
                )}
                {booking?.guestCount != null && (
                    <View style={styles.meta}>
                        <Users size={12} color={colors.textMuted} strokeWidth={2} />
                        <Text style={styles.metaText}>{booking.guestCount} guests</Text>
                    </View>
                )}
                {!!booking?.customerPhone && (
                    <View style={styles.meta}>
                        <Phone size={12} color={colors.textMuted} strokeWidth={2} />
                        <Text style={styles.metaText}>{booking.customerPhone}</Text>
                    </View>
                )}
            </View>

            <View style={styles.cardFoot}>
                <View style={styles.footCol}>
                    <Text style={styles.footLabel}>Total</Text>
                    <Text style={styles.footValue}>{formatINR(booking?.totalAmount)}</Text>
                </View>
                <View style={styles.footCol}>
                    <Text style={styles.footLabel}>Paid</Text>
                    <Text style={[styles.footValue, { color: '#2F7D32' }]}>
                        {formatINR(booking?.totalPaid)}
                    </Text>
                </View>
                <View style={styles.footCol}>
                    <Text style={styles.footLabel}>Due</Text>
                    <Text style={[styles.footValue, due > 0 && { color: '#E5383B' }]}>
                        {formatINR(due)}
                    </Text>
                </View>
                <Chip status={booking?.paymentStatus} />
            </View>
        </View>
    );
};

const VenueOfflineBookingScreen = ({ navigation }: Props) => {
    const insets = useSafeAreaInsets();
    const [page, setPage] = useState(1);
    const [items, setItems] = useState<any[]>([]);
    const [status, setStatus] = useState('all');
    const [venueId, setVenueId] = useState('all');
    const [search, setSearch] = useState('');
    const [refreshing, setRefreshing] = useState(false);

    const {
        data: statsRes,
        isLoading: statsLoading,
        refetch: refetchStats,
    } = useGetOfflineBookingStats();
    const { data: venueRes, refetch: refetchVenues } = useGetOwnerVenue();
    const {
        data: bookingRes,
        isLoading: bookingLoading,
        isFetching,
        refetch: refetchBookings,
    } = useGetOfflineBooking({ page, limit: LIMIT });

    const stats = statsRes?.stats ?? statsRes;
    const venues: any[] = venueRes?.venues ?? [];
    const list: any[] = bookingRes?.bookings ?? [];
    const totalPages: number | undefined = bookingRes?.pagination?.totalPages;
    const hasMore = totalPages != null ? page < totalPages : list.length === LIMIT;

    useEffect(() => {
        if (!bookingRes) return;
        setItems(prev => {
            if (page === 1) return list;
            const seen = new Set(prev.map(b => b._id));
            return [...prev, ...list.filter(b => !seen.has(b._id))];
        });
    }, [bookingRes]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return items.filter(b => {
            if (status !== 'all' && String(b.bookingStatus).toLowerCase() !== status) return false;
            if (venueId !== 'all' && (b.venue?._id ?? b.venue) !== venueId) return false;
            if (!q) return true;
            return [b.customerName, b.customerPhone, b.bookingId]
                .filter(Boolean)
                .some(v => String(v).toLowerCase().includes(q));
        });
    }, [items, status, venueId, search]);

    const onRefresh = async () => {
        setRefreshing(true);
        if (page !== 1) setPage(1);
        await Promise.all([refetchStats(), refetchVenues(), refetchBookings()]);
        setRefreshing(false);
    };

    const header = (
        <View>
            {!!stats && (
                <>
                    <View style={styles.hero}>
                        <View style={styles.heroIcon}>
                            <IndianRupee size={20} color="#FFFFFF" strokeWidth={2.2} />
                        </View>
                        <View style={styles.heroText}>
                            <Text style={styles.heroLabel}>Total booking value</Text>
                            <Text style={styles.heroValue} numberOfLines={1} adjustsFontSizeToFit>
                                {formatINR(stats.totalBookingValue)}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.grid}>
                        <StatCard
                            Icon={CalendarCheck}
                            label="Total bookings"
                            value={stats.totalBookings ?? 0}
                            color="#1F62B8"
                            bg="#DCE9F9"
                        />
                        <StatCard
                            Icon={Wallet}
                            label="Collected"
                            value={formatINR(stats.totalAmountCollected)}
                            color="#2F7D32"
                            bg="#DDF0DE"
                        />
                        <StatCard
                            Icon={CalendarClock}
                            label="Upcoming events"
                            value={stats.upcomingEvents ?? 0}
                            color="#B7791F"
                            bg="#FBEBC8"
                        />
                        <StatCard
                            Icon={IndianRupee}
                            label="Balance due"
                            value={formatINR(stats.totalBalanceDue)}
                            color={colors.primary}
                            bg="#FDE6CC"
                        />
                    </View>

                    <View style={styles.miniCard}>
                        <MiniStat
                            label="Fully paid"
                            value={stats.fullyPaidCount ?? 0}
                            color="#2F7D32"
                        />
                        <View style={styles.divider} />
                        <MiniStat
                            label="Partial"
                            value={stats.partiallyPaidCount ?? 0}
                            color="#B7791F"
                        />
                        <View style={styles.divider} />
                        <MiniStat
                            label="Pending"
                            value={stats.pendingPaymentCount ?? 0}
                            color="#1F62B8"
                        />
                        <View style={styles.divider} />
                        <MiniStat label="Overdue" value={stats.overdueCount ?? 0} color="#E5383B" />
                    </View>
                </>
            )}

            <Text style={styles.sectionTitle}>Bookings</Text>

            <View style={styles.searchBox}>
                <Search size={16} color={colors.textMuted} strokeWidth={2} />
                <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Search by customer, phone or booking ID"
                    placeholderTextColor={colors.textMuted}
                    style={styles.searchInput}
                    returnKeyType="search"
                />
                {!!search && (
                    <Pressable onPress={() => setSearch('')} hitSlop={8}>
                        <X size={16} color={colors.textMuted} strokeWidth={2} />
                    </Pressable>
                )}
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filters}>
                {FILTERS.map(f => {
                    const on = f.key === status;
                    return (
                        <Pressable
                            key={f.key}
                            onPress={() => setStatus(f.key)}
                            style={[styles.filter, on && styles.filterOn]}
                        >
                            <Text style={[styles.filterText, on && styles.filterTextOn]}>
                                {f.label}
                            </Text>
                        </Pressable>
                    );
                })}
            </ScrollView>

            {venues.length > 1 && (
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.filters}
                >
                    {[{ _id: 'all', businessName: 'All venues' }, ...venues].map(v => {
                        const on = v._id === venueId;
                        return (
                            <Pressable
                                key={v._id}
                                onPress={() => setVenueId(v._id)}
                                style={[styles.filter, on && styles.filterOn]}
                            >
                                <Text style={[styles.filterText, on && styles.filterTextOn]}>
                                    {v.businessName}
                                </Text>
                            </Pressable>
                        );
                    })}
                </ScrollView>
            )}
        </View>
    );

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.getParent()?.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => console.log('pending')}
            />

            {(bookingLoading || statsLoading) && !items.length ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={(b, i) => b?._id ?? String(i)}
                    renderItem={({ item }) => <BookingCard booking={item} />}
                    ListHeaderComponent={header}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                        paddingHorizontal: spacing.lg,
                        paddingBottom: insets.bottom + spacing.xl,
                    }}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                    onEndReachedThreshold={0.4}
                    onEndReached={() => {
                        if (!isFetching && hasMore && items.length) setPage(p => p + 1);
                    }}
                    ListFooterComponent={
                        isFetching && page > 1 ? (
                            <ActivityIndicator
                                style={styles.footer}
                                size="small"
                                color={colors.primary}
                            />
                        ) : null
                    }
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <CalendarCheck size={26} color={colors.textMuted} strokeWidth={1.5} />
                            <Text style={styles.emptyTitle}>No bookings found</Text>
                            <Text style={styles.emptySub}>
                                {search || status !== 'all' || venueId !== 'all'
                                    ? 'Try changing your search or filters.'
                                    : 'Offline bookings you add will show up here.'}
                            </Text>
                        </View>
                    }
                />
            )}
        </View>
    );
};

export default VenueOfflineBookingScreen;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    flex: { flex: 1 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

    hero: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.sm,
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

    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
    statCard: {
        width: '48.5%',
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    statIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    statValue: {
        fontSize: 20,
        fontWeight: '700',
        color: colors.textPrimary,
        marginTop: spacing.sm,
    },
    statLabel: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 1 },

    miniCard: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.sm,
        paddingVertical: spacing.sm,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    miniItem: { flex: 1, alignItems: 'center' },
    miniValue: { fontSize: 16, fontWeight: '700' },
    miniLabel: { ...typography.caption, fontSize: 11, color: colors.textMuted, marginTop: 1 },
    divider: { width: 1, height: 30, backgroundColor: colors.divider },

    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.textPrimary,
        marginTop: spacing.lg,
    },

    searchBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginTop: spacing.sm,
        paddingHorizontal: spacing.md,
        height: 44,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: colors.border,
    },
    searchInput: { flex: 1, fontSize: 13, color: colors.textPrimary, paddingVertical: 0 },

    filters: { marginTop: spacing.sm },
    filter: {
        paddingVertical: 6,
        paddingHorizontal: spacing.md,
        marginRight: spacing.sm,
        borderRadius: radius.pill,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: colors.border,
    },
    filterOn: { backgroundColor: colors.primary, borderColor: colors.primary },
    filterText: { fontSize: 12, fontWeight: '600', color: colors.textPrimary },
    filterTextOn: { color: '#FFFFFF' },

    card: {
        marginTop: spacing.sm,
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    cardTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    iconWrap: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#DCE9F9',
        alignItems: 'center',
        justifyContent: 'center',
    },
    customer: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
    sub: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 1 },

    chip: { paddingVertical: 2, paddingHorizontal: 8, borderRadius: radius.pill },
    chipText: { fontSize: 10.5, fontWeight: '700' },

    metaWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.sm },
    meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    metaText: { ...typography.caption, fontSize: 11.5, color: colors.textSecondary },

    cardFoot: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.sm,
        paddingTop: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    footCol: { flex: 1 },
    footLabel: { ...typography.caption, fontSize: 10.5, color: colors.textMuted },
    footValue: { fontSize: 13.5, fontWeight: '700', color: colors.textPrimary, marginTop: 1 },

    footer: { marginVertical: spacing.md },

    empty: {
        alignItems: 'center',
        marginTop: spacing.sm,
        paddingVertical: spacing.lg,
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
