import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeBottomTabScreenProps } from '@react-navigation/bottom-tabs/unstable';
import { DrawerActions } from '@react-navigation/native';
import { CalendarX2, CalendarDays, ChevronRight, User } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { VendorTabParamList } from '@/types/VendorTabParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useAlert } from '@/providers/AlertProvider';
import { useGetVendorBookings } from '../vendor.hook';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { VendorDrawerParamList } from '@/types/VendorDrawerParamList';
import { RootStackParamList } from '@/types/RootStackParamList';

type Props = NativeBottomTabScreenProps<VendorTabParamList, 'Booking'>;

const FILTERS = ['all', 'enquiry', 'pending', 'confirmed', 'cancelled'] as const;
type Filter = (typeof FILTERS)[number];

const STATUS: Record<string, { fg: string; bg: string }> = {
    enquiry: { fg: '#1F62B8', bg: '#DCE9F9' },
    pending: { fg: '#B45309', bg: '#FDE6CC' },
    confirmed: { fg: '#15803D', bg: '#D9F2E1' },
    completed: { fg: '#0E8F8A', bg: '#D6F2F0' },
    cancelled: { fg: colors.danger, bg: '#FBE1E1' },
};

const cap = (s = '') => s.replace(/^./, c => c.toUpperCase());
const inr = (n = 0) => `₹${Number(n).toLocaleString('en-IN')}`;
const fmtDate = (d?: string) =>
    d
        ? new Date(d).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
          })
        : '--';

const VendorBookingScreen = ({ navigation }: Props) => {
    const rootNav = navigation
        .getParent<NativeStackNavigationProp<VendorDrawerParamList>>()
        .getParent<NativeStackNavigationProp<RootStackParamList>>();
    const insets = useSafeAreaInsets();
    const alert = useAlert();
    const [filter, setFilter] = useState<Filter>('all');
    const [refreshing, setRefreshing] = useState(false);

    const { data, isLoading, refetch } = useGetVendorBookings();
    const bookings: any[] = data?.bookings ?? [];
    const stats: Record<string, number> = data?.stats ?? {};

    const list = filter === 'all' ? bookings : bookings.filter(b => b.status === filter);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await refetch();
        } finally {
            setRefreshing(false);
        }
    }, [refetch]);

    const renderItem = ({ item: b }: { item: any }) => {
        const st = STATUS[b.status] ?? STATUS.pending;
        const amount = b.totalAmount ?? b.amount;
        return (
            <Pressable
                onPress={() => alert.info('Coming Soon', 'Booking details are coming soon.')}
                style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
            >
                <View style={styles.cardTop}>
                    <View style={styles.avatar}>
                        <User size={18} color={colors.primary} />
                    </View>
                    <View style={styles.body}>
                        <Text style={styles.title} numberOfLines={1}>
                            {b.serviceTitle ?? b.service?.title ?? 'Service'}
                        </Text>
                        <Text style={styles.meta} numberOfLines={1}>
                            {b.customerName ?? b.customer?.name ?? 'Customer'}
                        </Text>
                    </View>
                    <View style={[styles.badge, { backgroundColor: st.bg }]}>
                        <Text style={[styles.badgeText, { color: st.fg }]}>{cap(b.status)}</Text>
                    </View>
                </View>

                <View style={styles.cardBottom}>
                    <View style={styles.dateRow}>
                        <CalendarDays size={14} color={colors.textMuted} />
                        <Text style={styles.meta}>
                            {fmtDate(b.eventDate ?? b.date ?? b.createdAt)}
                        </Text>
                    </View>
                    <View style={styles.dateRow}>
                        {amount != null && <Text style={styles.price}>{inr(amount)}</Text>}
                        <ChevronRight size={18} color={colors.textMuted} />
                    </View>
                </View>
            </Pressable>
        );
    };

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => rootNav.navigate('Notification')}
            />

            <Text style={styles.heading}>Bookings</Text>

            <View style={styles.filters}>
                {FILTERS.map(f => {
                    const active = f === filter;
                    const count = f === 'all' ? stats.total ?? bookings.length : stats[f] ?? 0;
                    return (
                        <Pressable
                            key={f}
                            onPress={() => setFilter(f)}
                            style={[styles.filter, active && styles.filterActive]}
                        >
                            <Text style={[styles.filterText, active && styles.filterTextActive]}>
                                {cap(f)} ({count})
                            </Text>
                        </Pressable>
                    );
                })}
            </View>

            {isLoading && !bookings.length ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={list}
                    keyExtractor={(b, i) => b._id ?? String(i)}
                    renderItem={renderItem}
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.listContent}
                    ItemSeparatorComponent={() => <View style={{ height: spacing.md }} />}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <CalendarX2 size={30} color={colors.textMuted} strokeWidth={1.6} />
                            <Text style={styles.emptyTitle}>No bookings found</Text>
                            <Text style={styles.emptyText}>
                                {filter === 'all'
                                    ? 'New enquiries and bookings will show up here.'
                                    : `You have no ${filter} bookings.`}
                            </Text>
                        </View>
                    }
                />
            )}
        </View>
    );
};

export default VendorBookingScreen;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

    heading: {
        ...typography.h2,
        color: colors.textPrimary,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
    },

    filters: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.md,
    },
    filter: {
        paddingVertical: 6,
        paddingHorizontal: spacing.md,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    filterActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
    filterText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },
    filterTextActive: { color: colors.primary },

    listContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, flexGrow: 1 },

    card: {
        padding: spacing.md,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    cardTop: { flexDirection: 'row', alignItems: 'center' },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#FDE6CC',
        alignItems: 'center',
        justifyContent: 'center',
    },
    body: { flex: 1, marginLeft: spacing.md, marginRight: spacing.sm },
    title: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    meta: { ...typography.caption, fontSize: 12, color: colors.textMuted, marginTop: 1 },
    badge: { paddingVertical: 3, paddingHorizontal: 9, borderRadius: radius.pill },
    badgeText: { fontSize: 11, fontWeight: '700' },

    cardBottom: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: spacing.md,
        paddingTop: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: colors.divider,
    },
    dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    price: { fontSize: 14, fontWeight: '700', color: colors.primary },

    empty: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: spacing.xxl,
        gap: 4,
    },
    emptyTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.textPrimary,
        marginTop: spacing.sm,
    },
    emptyText: { ...typography.caption, color: colors.textMuted, textAlign: 'center' },
});
