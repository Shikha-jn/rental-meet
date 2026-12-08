import React, { useEffect, useState } from 'react';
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
import { CalendarCheck, Clock, MapPin, Search, Users, X } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { VenueTabParamList } from '@/types/VenueTabParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useGetMyBookings } from '../booking.hook';

type Props = NativeBottomTabScreenProps<VenueTabParamList, 'OnlineBooking'>;

const LIMIT = 10;

const FILTERS = [
    { key: 'all', label: 'All' },
    { key: 'pending', label: 'Pending' },
    { key: 'confirmed', label: 'Confirmed' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
];

const STATUS_STYLE: Record<string, { label: string; color: string; bg: string }> = {
    pending: { label: 'Pending', color: '#B7791F', bg: '#FBEBC8' },
    confirmed: { label: 'Confirmed', color: '#2F7D32', bg: '#DDF0DE' },
    completed: { label: 'Completed', color: '#1F62B8', bg: '#DCE9F9' },
    cancelled: { label: 'Cancelled', color: '#E5383B', bg: '#FDE0E0' },
    rejected: { label: 'Rejected', color: '#E5383B', bg: '#FDE0E0' },
};

const statusStyle = (status?: string) =>
    STATUS_STYLE[String(status ?? '').toLowerCase()] ?? {
        label: status ? String(status) : 'Unknown',
        color: '#3F4A66',
        bg: '#E6E9F2',
    };

const shadow = Platform.select({
    ios: {
        shadowColor: '#201E1E',
        shadowOpacity: 0.07,
        shadowRadius: 8,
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

const BookingCard = ({ booking }: { booking: any }) => {
    const s = statusStyle(booking?.status);
    const customer =
        booking?.customerName ?? booking?.customer?.name ?? booking?.user?.name ?? 'Customer';
    const venueName = booking?.venueName ?? booking?.venue?.businessName ?? '';
    const amount = booking?.totalAmount ?? booking?.amount ?? booking?.pricing?.total;
    const date = formatDate(booking?.date ?? booking?.bookingDate ?? booking?.createdAt);
    const ref = booking?.bookingId ?? booking?.bookingNumber;
    const guests = booking?.guests ?? booking?.guestCount ?? booking?.pax;
    const slot =
        booking?.timeSlot ??
        (booking?.startTime && booking?.endTime ? `${booking.startTime} - ${booking.endTime}` : '');

    return (
        <View style={styles.card}>
            <View style={styles.cardTop}>
                <View style={styles.iconWrap}>
                    <CalendarCheck size={18} color="#1F62B8" strokeWidth={1.8} />
                </View>
                <View style={styles.flex}>
                    <Text style={styles.customer} numberOfLines={1}>
                        {customer}
                    </Text>
                    {!!ref && (
                        <Text style={styles.sub} numberOfLines={1}>
                            #{ref}
                        </Text>
                    )}
                </View>
                <View style={[styles.chip, { backgroundColor: s.bg }]}>
                    <Text style={[styles.chipText, { color: s.color }]}>{s.label}</Text>
                </View>
            </View>

            <View style={styles.metaWrap}>
                {!!venueName && (
                    <View style={styles.meta}>
                        <MapPin size={12} color={colors.textMuted} strokeWidth={2} />
                        <Text style={styles.metaText} numberOfLines={1}>
                            {venueName}
                        </Text>
                    </View>
                )}
                {!!date && (
                    <View style={styles.meta}>
                        <CalendarCheck size={12} color={colors.textMuted} strokeWidth={2} />
                        <Text style={styles.metaText}>{date}</Text>
                    </View>
                )}
                {!!slot && (
                    <View style={styles.meta}>
                        <Clock size={12} color={colors.textMuted} strokeWidth={2} />
                        <Text style={styles.metaText}>{slot}</Text>
                    </View>
                )}
                {guests != null && (
                    <View style={styles.meta}>
                        <Users size={12} color={colors.textMuted} strokeWidth={2} />
                        <Text style={styles.metaText}>{guests} guests</Text>
                    </View>
                )}
            </View>

            {amount != null && (
                <View style={styles.cardFoot}>
                    <Text style={styles.footLabel}>Total amount</Text>
                    <Text style={styles.amount}>{formatINR(amount)}</Text>
                </View>
            )}
        </View>
    );
};

const VenueOnlineBookingScreen = ({ navigation }: Props) => {
    const insets = useSafeAreaInsets();
    const [status, setStatus] = useState('all');
    const [search, setSearch] = useState('');
    const [query, setQuery] = useState('');
    const [page, setPage] = useState(1);
    const [items, setItems] = useState<any[]>([]);
    const [refreshing, setRefreshing] = useState(false);

    useEffect(() => {
        const t = setTimeout(() => {
            setQuery(search.trim());
            setPage(1);
        }, 400);
        return () => clearTimeout(t);
    }, [search]);

    const { data, isFetching, refetch } = useGetMyBookings({
        page,
        limit: LIMIT,
        status: status === 'all' ? undefined : status,
        search: query || undefined,
    });

    const list: any[] = data?.bookings ?? data?.data ?? (Array.isArray(data) ? data : []);
    const totalPages: number | undefined = data?.pages ?? data?.totalPages;
    const hasMore = totalPages != null ? page < totalPages : list.length === LIMIT;

    useEffect(() => {
        if (!data) return;
        setItems(prev => {
            if (page === 1) return list;
            const seen = new Set(prev.map(b => b._id));
            return [...prev, ...list.filter(b => !seen.has(b._id))];
        });
    }, [data]);

    const changeStatus = (key: string) => {
        if (key === status) return;
        setStatus(key);
        setPage(1);
    };

    const onRefresh = async () => {
        setRefreshing(true);
        if (page === 1) await refetch();
        else setPage(1);
        setRefreshing(false);
    };

    const initialLoading = isFetching && page === 1 && !refreshing;

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.getParent()?.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => console.log('pending')}
            />

            <View style={styles.top}>
                <View style={styles.searchBox}>
                    <Search size={16} color={colors.textMuted} strokeWidth={2} />
                    <TextInput
                        value={search}
                        onChangeText={setSearch}
                        placeholder="Search by customer or booking ID"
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

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.filters}
                >
                    {FILTERS.map(f => {
                        const on = f.key === status;
                        return (
                            <Pressable
                                key={f.key}
                                onPress={() => changeStatus(f.key)}
                                style={[styles.filter, on && styles.filterOn]}
                            >
                                <Text style={[styles.filterText, on && styles.filterTextOn]}>
                                    {f.label}
                                </Text>
                            </Pressable>
                        );
                    })}
                </ScrollView>
            </View>

            {initialLoading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={items}
                    keyExtractor={(b, i) => b?._id ?? String(i)}
                    renderItem={({ item }) => <BookingCard booking={item} />}
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                        paddingHorizontal: spacing.lg,
                        paddingBottom: insets.bottom + spacing.xl,
                        flexGrow: 1,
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
                                {query || status !== 'all'
                                    ? 'Try changing your search or filter.'
                                    : 'New online bookings will show up here.'}
                            </Text>
                        </View>
                    }
                />
            )}
        </View>
    );
};

export default VenueOnlineBookingScreen;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    flex: { flex: 1 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

    top: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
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
        ...shadow,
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
        justifyContent: 'space-between',
        marginTop: spacing.sm,
        paddingTop: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    footLabel: { ...typography.caption, fontSize: 11.5, color: colors.textMuted },
    amount: { fontSize: 15, fontWeight: '700', color: colors.primary },

    footer: { marginVertical: spacing.md },

    empty: {
        alignItems: 'center',
        marginTop: spacing.sm,
        paddingVertical: spacing.lg,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow,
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
