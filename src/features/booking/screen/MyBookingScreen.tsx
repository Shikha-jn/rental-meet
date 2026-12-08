import React, { useRef, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Image,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { NativeBottomTabScreenProps } from '@react-navigation/bottom-tabs/unstable';
import { DrawerActions } from '@react-navigation/native';
import {
    CalendarCheck,
    CalendarDays,
    CalendarX,
    CircleCheck,
    CircleX,
    Clock,
    ListChecks,
    LucideIcon,
    MapPin,
    Users,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { UserTabParamList } from '@/types/UserTabParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useGetMyBookings } from '../booking.hook';

type Props = NativeBottomTabScreenProps<UserTabParamList, 'Bookings'>;

type StatusKey = 'pending' | 'confirmed' | 'completed' | 'cancelled';
type Filter = 'all' | StatusKey;

const PAGE_SIZE = 10;

const STATUS: Record<StatusKey, { label: string; Icon: LucideIcon; color: string; bg: string }> = {
    pending: { label: 'Pending', Icon: Clock, color: '#B7791F', bg: '#FFF1C7' },
    confirmed: { label: 'Confirmed', Icon: CalendarCheck, color: '#1F62B8', bg: '#DCE9F9' },
    completed: { label: 'Completed', Icon: CircleCheck, color: '#2F7D32', bg: '#DDF0DE' },
    cancelled: { label: 'Cancelled', Icon: CircleX, color: '#E5383B', bg: '#FDE0E0' },
};

const FILTERS: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'pending', label: 'Pending' },
    { key: 'confirmed', label: 'Confirmed' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const shadow = (opacity = 0.08, blur = 10) =>
    Platform.select({
        ios: {
            shadowColor: '#201E1E',
            shadowOpacity: opacity,
            shadowRadius: blur,
            shadowOffset: { width: 0, height: 3 },
        },
        android: { elevation: 2 },
    });

const fmtDate = (v?: string, withYear = true) => {
    if (!v) return '';
    const d = new Date(v);
    if (isNaN(d.getTime())) return '';
    const base = `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]}`;
    return withYear ? `${base} ${d.getFullYear()}` : base;
};

const toBooking = (b: any) => {
    const venue = b?.venue ?? b?.venueId ?? {};
    const img = venue?.images?.[0];
    const start = b?.startDate ?? b?.eventDate ?? b?.date ?? b?.checkIn;
    const end = b?.endDate ?? b?.checkOut;
    const status = String(b?.status ?? 'pending').toLowerCase() as StatusKey;
    const sameDay = !end || fmtDate(start) === fmtDate(end);
    return {
        id: String(b?._id ?? b?.bookingId),
        code: String(b?.bookingId ?? b?._id ?? '')
            .slice(-10)
            .toUpperCase(),
        name: venue?.name ?? venue?.title ?? b?.venueName ?? 'Venue booking',
        image: (typeof img === 'string' ? img : img?.url) ?? venue?.image ?? null,
        location: [venue?.city, venue?.state].filter(Boolean).join(', '),
        dates: sameDay ? fmtDate(start) : `${fmtDate(start, false)} - ${fmtDate(end)}`,
        guests: b?.guests ?? b?.guestCount ?? b?.numberOfGuests,
        amount: Number(b?.totalAmount ?? b?.amount ?? b?.totalPrice ?? 0),
        status: STATUS[status] ? status : ('pending' as StatusKey),
    };
};
type Booking = ReturnType<typeof toBooking>;

const Stat = ({ Icon, value, label }: { Icon: LucideIcon; value: number; label: string }) => (
    <View style={styles.stat}>
        <Icon size={18} color={colors.primary} strokeWidth={1.9} />
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
    </View>
);

const BookingCard = ({ item }: { item: Booking }) => {
    const s = STATUS[item.status];
    return (
        <View style={styles.card}>
            <View style={styles.cardTop}>
                {item.image ? (
                    <Image source={{ uri: item.image }} style={styles.thumb} />
                ) : (
                    <View style={[styles.thumb, styles.thumbEmpty]}>
                        <CalendarDays size={22} color={colors.primary} strokeWidth={1.8} />
                    </View>
                )}
                <View style={styles.cardInfo}>
                    <Text style={styles.cardTitle} numberOfLines={1}>
                        {item.name}
                    </Text>
                    {!!item.location && (
                        <View style={styles.inline}>
                            <MapPin size={12} color={colors.textMuted} strokeWidth={2} />
                            <Text style={styles.cardMeta} numberOfLines={1}>
                                {item.location}
                            </Text>
                        </View>
                    )}
                    <View style={[styles.badge, { backgroundColor: s.bg }]}>
                        <s.Icon size={12} color={s.color} strokeWidth={2.2} />
                        <Text style={[styles.badgeText, { color: s.color }]}>{s.label}</Text>
                    </View>
                </View>
            </View>

            <View style={styles.cardDivider} />

            <View style={styles.metaRow}>
                {!!item.dates && (
                    <View style={styles.metaPill}>
                        <CalendarDays size={13} color={colors.primary} strokeWidth={2} />
                        <Text style={styles.metaText}>{item.dates}</Text>
                    </View>
                )}
                {!!item.guests && (
                    <View style={styles.metaPill}>
                        <Users size={13} color={colors.primary} strokeWidth={2} />
                        <Text style={styles.metaText}>{item.guests} guests</Text>
                    </View>
                )}
            </View>

            <View style={styles.cardBottom}>
                <View>
                    <Text style={styles.codeLabel}>Booking ID</Text>
                    <Text style={styles.code}>#{item.code}</Text>
                </View>
                <View style={styles.amountWrap}>
                    <Text style={styles.codeLabel}>Total</Text>
                    <Text style={styles.amount}>₹{item.amount.toLocaleString('en-IN')}</Text>
                </View>
            </View>
        </View>
    );
};

const MyBookingScreen = ({ navigation }: Props) => {
    const [limit, setLimit] = useState(PAGE_SIZE);
    const [filter, setFilter] = useState<Filter>('all');
    const [refreshing, setRefreshing] = useState(false);

    const {
        data: bookingData,
        isLoading: loadingBooking,
        isFetching,
        refetch: refetchBooking,
    } = useGetMyBookings({ page: 1, limit });

    const lastList = useRef<any[]>([]);
    if (bookingData?.bookings) lastList.current = bookingData.bookings;

    const all = lastList.current.map(toBooking);
    const list = filter === 'all' ? all : all.filter(b => b.status === filter);
    const stats = bookingData?.stats;
    const total: number = bookingData?.total ?? all.length;
    const hasMore = all.length < total;

    const onRefresh = async () => {
        setRefreshing(true);
        await refetchBooking();
        setRefreshing(false);
    };

    const onEndReached = () => {
        if (hasMore && !isFetching) setLimit(l => l + PAGE_SIZE);
    };

    const counts: Record<Filter, number> = {
        all: stats?.total ?? 0,
        pending: stats?.pending ?? 0,
        confirmed: stats?.confirmed ?? 0,
        completed: stats?.completed ?? 0,
        cancelled: stats?.cancelled ?? 0,
    };

    const header = (
        <View>
            <View style={styles.titleWrap}>
                <Text style={styles.title}>My Bookings</Text>
                <Text style={styles.subtitle}>Track and manage your reservations</Text>
            </View>

            <View style={styles.summaryCard}>
                <View style={styles.statsCard}>
                    <Stat Icon={ListChecks} value={counts.all} label="Total" />
                    <View style={styles.statDivider} />
                    <Stat Icon={Clock} value={counts.pending} label="Pending" />
                    <View style={styles.statDivider} />
                    <Stat Icon={CalendarCheck} value={counts.confirmed} label="Confirmed" />
                    <View style={styles.statDivider} />
                    <Stat Icon={CircleCheck} value={counts.completed} label="Done" />
                </View>
            </View>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
            >
                {FILTERS.map(f => {
                    const active = f.key === filter;
                    return (
                        <Pressable
                            key={f.key}
                            onPress={() => setFilter(f.key)}
                            style={[styles.chip, active && styles.chipActive]}
                        >
                            <Text style={[styles.chipText, active && styles.chipTextActive]}>
                                {f.label}
                            </Text>
                            <View style={[styles.chipCount, active && styles.chipCountActive]}>
                                <Text
                                    style={[
                                        styles.chipCountText,
                                        active && styles.chipCountTextActive,
                                    ]}
                                >
                                    {counts[f.key]}
                                </Text>
                            </View>
                        </Pressable>
                    );
                })}
            </ScrollView>
        </View>
    );

    const empty = (
        <View style={styles.empty}>
            <View style={styles.emptyIcon}>
                <CalendarX size={34} color={colors.primary} strokeWidth={1.7} />
            </View>
            <Text style={styles.emptyTitle}>
                {filter === 'all'
                    ? 'No bookings yet'
                    : `No ${STATUS[filter].label.toLowerCase()} bookings`}
            </Text>
            <Text style={styles.emptyText}>
                {filter === 'all'
                    ? 'Your venue bookings will show up here once you make one.'
                    : 'Bookings with this status will appear here.'}
            </Text>
            {filter === 'all' && (
                <Pressable
                    onPress={() => navigation.navigate('Venues')}
                    style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
                >
                    <Text style={styles.btnText}>Explore venues</Text>
                </Pressable>
            )}
        </View>
    );

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => {}}
            />
            {loadingBooking && !all.length ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={list}
                    keyExtractor={item => item.id}
                    renderItem={({ item }) => <BookingCard item={item} />}
                    ListHeaderComponent={header}
                    ListEmptyComponent={empty}
                    ListFooterComponent={
                        isFetching && !refreshing && all.length ? (
                            <ActivityIndicator style={styles.footer} color={colors.primary} />
                        ) : null
                    }
                    contentContainerStyle={styles.content}
                    showsVerticalScrollIndicator={false}
                    onEndReached={onEndReached}
                    onEndReachedThreshold={0.4}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                />
            )}
        </View>
    );
};

export default MyBookingScreen;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    pressed: { opacity: 0.85 },
    content: { padding: spacing.lg, paddingBottom: 120 },
    footer: { marginVertical: spacing.lg },

    titleWrap: { marginBottom: spacing.md },
    title: { ...typography.h2, fontWeight: '700', color: colors.textPrimary },
    subtitle: { ...typography.body, color: colors.textSecondary, marginTop: 2 },

    summaryCard: {
        padding: spacing.md,
        borderRadius: 20,
        backgroundColor: colors.primaryLight,
    },
    statsCard: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.sm,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(0.07, 8),
    },
    stat: { flex: 1, alignItems: 'center', gap: 1 },
    statValue: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginTop: 2 },
    statLabel: { ...typography.caption, fontSize: 11, color: colors.textMuted },
    statDivider: { width: 1, height: 34, backgroundColor: colors.divider },

    chipRow: { paddingVertical: spacing.lg },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        borderRadius: radius.pill,
        paddingLeft: spacing.md,
        paddingRight: 6,
        paddingVertical: 6,
        marginRight: spacing.sm,
        backgroundColor: '#FFFFFF',
        borderWidth: 1.2,
        borderColor: colors.border,
    },
    chipActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
    chipText: { ...typography.caption, color: colors.textSecondary },
    chipTextActive: { color: colors.primary, fontWeight: '700' },
    chipCount: {
        minWidth: 20,
        height: 20,
        borderRadius: 10,
        paddingHorizontal: 5,
        backgroundColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    chipCountActive: { backgroundColor: colors.primary },
    chipCountText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
    chipCountTextActive: { color: colors.textOnPrimary },

    card: {
        padding: spacing.lg,
        marginBottom: spacing.lg,
        borderRadius: 20,
        backgroundColor: colors.surface,
        ...shadow(0.07, 8),
    },
    cardTop: { flexDirection: 'row', alignItems: 'center' },
    thumb: { width: 72, height: 72, borderRadius: radius.md },
    thumbEmpty: {
        backgroundColor: '#FDE6CC',
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardInfo: { flex: 1, marginLeft: spacing.md },
    cardTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    inline: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
    cardMeta: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, flex: 1 },
    badge: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 4,
        marginTop: spacing.sm,
        paddingVertical: 3,
        paddingHorizontal: 9,
        borderRadius: radius.pill,
    },
    badgeText: { fontSize: 11, fontWeight: '700' },
    cardDivider: {
        height: 1,
        backgroundColor: colors.border,
        marginVertical: spacing.md,
    },
    metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    metaPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingVertical: 5,
        paddingHorizontal: 10,
        borderRadius: radius.pill,
        backgroundColor: colors.background,
        borderWidth: 1,
        borderColor: colors.border,
    },
    metaText: { ...typography.caption, fontSize: 11.5, color: colors.textSecondary },
    cardBottom: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        marginTop: spacing.md,
    },
    amountWrap: { alignItems: 'flex-end' },
    codeLabel: { ...typography.caption, fontSize: 11, color: colors.textMuted },
    code: { fontSize: 13, fontWeight: '600', color: colors.textPrimary, marginTop: 1 },
    amount: { fontSize: 18, fontWeight: '700', color: colors.primary, marginTop: 1 },

    empty: { alignItems: 'center', paddingTop: spacing.xxl, paddingHorizontal: spacing.lg },
    emptyIcon: {
        width: 76,
        height: 76,
        borderRadius: 38,
        backgroundColor: colors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.lg,
    },
    emptyTitle: { fontSize: 17, fontWeight: '700', color: colors.textPrimary },
    emptyText: {
        ...typography.body,
        color: colors.textMuted,
        textAlign: 'center',
        marginTop: spacing.xs,
    },
    btn: {
        height: 46,
        minWidth: 160,
        marginTop: spacing.lg,
        paddingHorizontal: spacing.xl,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        ...shadow(0.15, 8),
    },
    btnText: { ...typography.button, fontSize: 15, color: colors.textOnPrimary },
});
