import React, { useState } from 'react';
import {
    ActivityIndicator,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DrawerActions } from '@react-navigation/native';
import { DrawerScreenProps } from '@react-navigation/drawer';
import {
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    IndianRupee,
    LucideIcon,
    Receipt,
    XCircle,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { VendorDrawerParamList } from '@/types/VendorDrawerParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useGetVendorPayments } from '../vendor.hook';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/types/RootStackParamList';

type VendorPaymentScreenProps = DrawerScreenProps<VendorDrawerParamList, 'Payments'>;

const LIMIT = 10;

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
    paid: { label: 'Paid', color: '#2F7D32', bg: '#DDF0DE' },
    pending: { label: 'Pending', color: '#B7791F', bg: '#FBEBC8' },
    failed: { label: 'Failed', color: '#E5383B', bg: '#FDE0E0' },
    refunded: { label: 'Refunded', color: '#5B3FC4', bg: '#E4DDF8' },
};

const statusStyle = (status?: string) =>
    STATUS_STYLE[String(status ?? '').toLowerCase()] ?? {
        label: status ? String(status).replace(/^./, c => c.toUpperCase()) : 'Unknown',
        color: '#3F4A66',
        bg: '#E6E9F2',
    };

const FILTERS = ['all', 'paid', 'pending', 'failed'];

const StatCard: React.FC<{
    Icon: LucideIcon;
    label: string;
    value: string | number;
    color: string;
    bg: string;
}> = ({ Icon, label, value, color, bg }) => (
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

const PaymentRow: React.FC<{ item: any }> = ({ item }) => {
    const customer =
        item?.customerName ?? item?.customer?.name ?? item?.customerDetails?.name ?? 'Customer';
    const serviceName = item?.serviceName ?? item?.service?.title ?? '';
    const amount =
        item?.totalAmount ?? item?.amount ?? item?.priceBreakdown?.total ?? item?.pricing?.total;
    const status = item?.paymentStatus ?? item?.payment?.status ?? item?.status;
    const method = item?.paymentMethod ?? item?.payment?.method;
    const date = formatDate(item?.paidAt ?? item?.date ?? item?.bookingDate ?? item?.createdAt);
    const ref = item?.bookingNumber ?? item?.bookingId ?? item?.paymentId;
    const s = statusStyle(status);

    return (
        <View style={styles.row}>
            <View style={[styles.statIcon, { backgroundColor: s.bg }]}>
                <Receipt size={18} color={s.color} strokeWidth={1.8} />
            </View>
            <View style={styles.rowText}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                    {customer}
                </Text>
                <Text style={styles.rowSub} numberOfLines={1}>
                    {[serviceName, date].filter(Boolean).join(' · ')}
                </Text>
                {!!(ref || method) && (
                    <Text style={styles.rowSub} numberOfLines={1}>
                        {[ref, method].filter(Boolean).join(' · ')}
                    </Text>
                )}
            </View>
            <View style={styles.rowRight}>
                {amount != null && <Text style={styles.rowAmount}>{formatINR(amount)}</Text>}
                <View style={[styles.chip, { backgroundColor: s.bg }]}>
                    <Text style={[styles.chipText, { color: s.color }]}>{s.label}</Text>
                </View>
            </View>
        </View>
    );
};

const VendorPaymentScreen = ({ navigation }: VendorPaymentScreenProps) => {
    const rootNav = navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();
    const insets = useSafeAreaInsets();
    const [page, setPage] = useState(1);
    const [status, setStatus] = useState('all');

    const {
        data: payments,
        isLoading: loadingPayments,
        isFetching,
        refetch: refetchPayments,
    } = useGetVendorPayments({
        page,
        limit: LIMIT,
        status: status === 'all' ? undefined : status,
    });

    const stats = payments?.stats;
    const bookings: any[] = payments?.bookings ?? [];
    const totalPages = Number(payments?.totalPages ?? 0);
    const total = Number(payments?.total ?? 0);

    const changeStatus = (f: string) => {
        setStatus(f);
        setPage(1);
    };

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => rootNav.navigate('Notification')}
            />

            {loadingPayments ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingHorizontal: spacing.lg,
                        paddingBottom: insets.bottom + spacing.xl,
                    }}
                    refreshControl={
                        <RefreshControl
                            refreshing={false}
                            onRefresh={() => refetchPayments()}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                >
                    <Text style={styles.title}>Payments</Text>
                    <Text style={styles.subtitle}>Track revenue and payment status</Text>

                    <View style={styles.hero}>
                        <View style={styles.heroIcon}>
                            <IndianRupee size={20} color="#FFFFFF" strokeWidth={2.2} />
                        </View>
                        <View style={styles.heroText}>
                            <Text style={styles.heroLabel}>Total revenue</Text>
                            <Text style={styles.heroValue} numberOfLines={1} adjustsFontSizeToFit>
                                {formatINR(stats?.totalRevenue)}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.grid}>
                        <StatCard
                            Icon={CheckCircle2}
                            label="Paid"
                            value={stats?.paid ?? 0}
                            color="#2F7D32"
                            bg="#DDF0DE"
                        />
                        <StatCard
                            Icon={Clock}
                            label="Pending"
                            value={stats?.pending ?? 0}
                            color="#B7791F"
                            bg="#FBEBC8"
                        />
                        <StatCard
                            Icon={XCircle}
                            label="Failed"
                            value={stats?.failed ?? 0}
                            color="#E5383B"
                            bg="#FDE0E0"
                        />
                    </View>

                    <View style={styles.titleRow}>
                        <Text style={styles.sectionTitle}>Transactions</Text>
                        {isFetching && <ActivityIndicator size="small" color={colors.primary} />}
                    </View>

                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.filters}
                    >
                        {FILTERS.map(f => {
                            const active = f === status;
                            return (
                                <Pressable
                                    key={f}
                                    onPress={() => changeStatus(f)}
                                    style={[styles.filterChip, active && styles.filterActive]}
                                >
                                    <Text
                                        style={[
                                            styles.filterText,
                                            active && styles.filterTextActive,
                                        ]}
                                    >
                                        {f === 'all' ? 'All' : statusStyle(f).label}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </ScrollView>

                    {bookings.length ? (
                        <View style={styles.listCard}>
                            {bookings.map((b, i) => (
                                <View key={b?._id ?? i}>
                                    <PaymentRow item={b} />
                                    {i < bookings.length - 1 && <View style={styles.divider} />}
                                </View>
                            ))}
                        </View>
                    ) : (
                        <View style={styles.empty}>
                            <Receipt size={26} color={colors.textMuted} strokeWidth={1.5} />
                            <Text style={styles.emptyTitle}>No payments yet</Text>
                            <Text style={styles.emptySub}>
                                {status === 'all'
                                    ? 'Payments for your service bookings will show up here.'
                                    : 'No payments with this status.'}
                            </Text>
                        </View>
                    )}

                    {totalPages > 1 && (
                        <View style={styles.pager}>
                            <Pressable
                                disabled={page <= 1}
                                onPress={() => setPage(p => p - 1)}
                                style={[styles.pagerBtn, page <= 1 && styles.pagerDisabled]}
                            >
                                <ChevronLeft
                                    size={16}
                                    color={colors.textPrimary}
                                    strokeWidth={2.2}
                                />
                            </Pressable>
                            <Text style={styles.pagerText}>
                                Page {page} of {totalPages} · {total} total
                            </Text>
                            <Pressable
                                disabled={page >= totalPages}
                                onPress={() => setPage(p => p + 1)}
                                style={[
                                    styles.pagerBtn,
                                    page >= totalPages && styles.pagerDisabled,
                                ]}
                            >
                                <ChevronRight
                                    size={16}
                                    color={colors.textPrimary}
                                    strokeWidth={2.2}
                                />
                            </Pressable>
                        </View>
                    )}
                </ScrollView>
            )}
        </View>
    );
};

export default VendorPaymentScreen;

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

    grid: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
    statCard: {
        flex: 1,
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

    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: spacing.lg,
    },
    sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },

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

    listCard: {
        paddingHorizontal: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
    rowText: { flex: 1, marginLeft: spacing.md, marginRight: spacing.sm },
    rowTitle: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
    rowSub: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 1 },
    rowRight: { alignItems: 'flex-end', gap: 4 },
    rowAmount: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
    divider: { height: 1, backgroundColor: colors.border, marginLeft: 36 + spacing.md },

    chip: { paddingVertical: 2, paddingHorizontal: 8, borderRadius: radius.pill },
    chipText: { fontSize: 10.5, fontWeight: '700' },

    pager: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: spacing.md,
    },
    pagerBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
        ...shadow(0.05, 6),
    },
    pagerDisabled: { opacity: 0.4 },
    pagerText: { ...typography.caption, fontSize: 12, color: colors.textSecondary },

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
