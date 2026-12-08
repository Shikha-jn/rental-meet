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
import { Phone, Repeat, UserPlus, Users } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { VendorTabParamList } from '@/types/VendorTabParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useAlert } from '@/providers/AlertProvider';
import { useGetVendorCustomers } from '../vendor.hook';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { VendorDrawerParamList } from '@/types/VendorDrawerParamList';
import { RootStackParamList } from '@/types/RootStackParamList';

type Props = NativeBottomTabScreenProps<VendorTabParamList, 'Customer'>;

const FILTERS = ['all', 'repeat', 'new'] as const;
type Filter = (typeof FILTERS)[number];

const cap = (s = '') => s.replace(/^./, c => c.toUpperCase());
const inr = (n = 0) => `₹${Number(n).toLocaleString('en-IN')}`;
const initialsOf = (name = '') =>
    name
        .trim()
        .split(/\s+/)
        .map(w => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase() || '?';

const KPI: React.FC<{ Icon: any; value: number; label: string; color: string; bg: string }> = ({
    Icon,
    value,
    label,
    color,
    bg,
}) => (
    <View style={styles.kpi}>
        <View style={[styles.kpiIcon, { backgroundColor: bg }]}>
            <Icon size={16} color={color} strokeWidth={1.9} />
        </View>
        <Text style={styles.kpiValue}>{value}</Text>
        <Text style={styles.kpiLabel} numberOfLines={1}>
            {label}
        </Text>
    </View>
);

const VendorCustomerScreen = ({ navigation }: Props) => {
    const rootNav = navigation
        .getParent<NativeStackNavigationProp<VendorDrawerParamList>>()
        .getParent<NativeStackNavigationProp<RootStackParamList>>();
    const insets = useSafeAreaInsets();
    const alert = useAlert();
    const [filter, setFilter] = useState<Filter>('all');
    const [refreshing, setRefreshing] = useState(false);

    const { data, isLoading, refetch } = useGetVendorCustomers();
    const customers: any[] = data?.customers ?? [];
    const total = data?.stats?.totalCustomers ?? customers.length;
    const repeat = data?.stats?.repeatCustomers ?? 0;
    const fresh = Math.max(0, total - repeat);

    const isRepeat = (c: any) => (c.totalBookings ?? c.bookings ?? 0) > 1;
    const list =
        filter === 'all'
            ? customers
            : customers.filter(c => (filter === 'repeat' ? isRepeat(c) : !isRepeat(c)));

    const counts: Record<Filter, number> = { all: total, repeat, new: fresh };

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await refetch();
        } finally {
            setRefreshing(false);
        }
    }, [refetch]);

    const renderItem = ({ item: c }: { item: any }) => {
        const bookings = c.totalBookings ?? c.bookings ?? 0;
        const spent = c.totalSpent ?? c.totalAmount;
        return (
            <Pressable
                onPress={() => alert.info('Coming Soon', 'Customer details are coming soon.')}
                style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
            >
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>{initialsOf(c.name)}</Text>
                </View>
                <View style={styles.body}>
                    <View style={styles.nameRow}>
                        <Text style={styles.name} numberOfLines={1}>
                            {c.name ?? 'Customer'}
                        </Text>
                        {isRepeat(c) && (
                            <View style={styles.badge}>
                                <Text style={styles.badgeText}>Repeat</Text>
                            </View>
                        )}
                    </View>
                    {!!c.phone && (
                        <View style={styles.phoneRow}>
                            <Phone size={12} color={colors.textMuted} />
                            <Text style={styles.meta}>{c.phone}</Text>
                        </View>
                    )}
                    {!!c.email && (
                        <Text style={styles.meta} numberOfLines={1}>
                            {c.email}
                        </Text>
                    )}
                </View>
                <View style={styles.side}>
                    <Text style={styles.sideValue}>{bookings}</Text>
                    <Text style={styles.meta}>{bookings === 1 ? 'booking' : 'bookings'}</Text>
                    {spent != null && <Text style={styles.spent}>{inr(spent)}</Text>}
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

            <Text style={styles.heading}>Customers</Text>

            <View style={styles.kpiRow}>
                <KPI Icon={Users} value={total} label="Total" color="#B4236B" bg="#F9DDEC" />
                <KPI Icon={Repeat} value={repeat} label="Repeat" color="#15803D" bg="#D9F2E1" />
                <KPI Icon={UserPlus} value={fresh} label="New" color="#1F62B8" bg="#DCE9F9" />
            </View>

            <View style={styles.filters}>
                {FILTERS.map(f => {
                    const active = f === filter;
                    return (
                        <Pressable
                            key={f}
                            onPress={() => setFilter(f)}
                            style={[styles.filter, active && styles.filterActive]}
                        >
                            <Text style={[styles.filterText, active && styles.filterTextActive]}>
                                {cap(f)} ({counts[f]})
                            </Text>
                        </Pressable>
                    );
                })}
            </View>

            {isLoading && !customers.length ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={list}
                    keyExtractor={(c, i) => c._id ?? String(i)}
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
                            <Users size={30} color={colors.textMuted} strokeWidth={1.6} />
                            <Text style={styles.emptyTitle}>No customers yet</Text>
                            <Text style={styles.emptyText}>
                                {filter === 'all'
                                    ? 'Customers who book your services will show up here.'
                                    : `You have no ${filter} customers.`}
                            </Text>
                        </View>
                    }
                />
            )}
        </View>
    );
};

export default VendorCustomerScreen;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

    heading: {
        ...typography.h2,
        color: colors.textPrimary,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
    },

    kpiRow: {
        flexDirection: 'row',
        gap: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
    },
    kpi: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: colors.primaryLight,
    },
    kpiIcon: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 6,
    },
    kpiValue: { fontSize: 20, fontWeight: '700', color: colors.textPrimary },
    kpiLabel: { ...typography.caption, fontSize: 12, color: colors.textSecondary },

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
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    avatar: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#FDE6CC',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: { fontSize: 16, fontWeight: '700', color: colors.primary },
    body: { flex: 1, marginLeft: spacing.md, marginRight: spacing.sm },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    name: { flexShrink: 1, fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    badge: {
        paddingVertical: 2,
        paddingHorizontal: 8,
        borderRadius: radius.pill,
        backgroundColor: '#D9F2E1',
    },
    badgeText: { fontSize: 10, fontWeight: '700', color: '#15803D' },
    phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
    meta: { ...typography.caption, fontSize: 12, color: colors.textMuted, marginTop: 1 },
    side: { alignItems: 'flex-end' },
    sideValue: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
    spent: { fontSize: 13, fontWeight: '700', color: colors.primary, marginTop: 3 },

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
