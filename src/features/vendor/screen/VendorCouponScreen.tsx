import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Pressable,
    RefreshControl,
    Share,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeBottomTabScreenProps } from '@react-navigation/bottom-tabs/unstable';
import { DrawerActions } from '@react-navigation/native';
import { CalendarClock, Plus, Share2, TicketPercent } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { VendorTabParamList } from '@/types/VendorTabParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useAlert } from '@/providers/AlertProvider';
import { useGetVendorCoupons } from '../vendor.hook';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { VendorDrawerParamList } from '@/types/VendorDrawerParamList';
import { RootStackParamList } from '@/types/RootStackParamList';

type Props = NativeBottomTabScreenProps<VendorTabParamList, 'Coupons'>;

const FILTERS = ['all', 'active', 'inactive', 'expired'] as const;
type Filter = (typeof FILTERS)[number];

const cap = (s = '') => s.replace(/^./, c => c.toUpperCase());
const inr = (n = 0) => `₹${Number(n).toLocaleString('en-IN')}`;
const fmtDate = (d?: string) =>
    d
        ? new Date(d).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
          })
        : '';

const statusOf = (c: any): Exclude<Filter, 'all'> => {
    const exp = c.expiryDate ?? c.validTill;
    if (exp && new Date(exp).getTime() < Date.now()) return 'expired';
    return c.isActive === false ? 'inactive' : 'active';
};

const STATUS: Record<string, { fg: string; bg: string }> = {
    active: { fg: '#15803D', bg: '#D9F2E1' },
    inactive: { fg: '#3F4A66', bg: '#E6E9F2' },
    expired: { fg: colors.danger, bg: '#FBE1E1' },
};

const VendorCouponScreen = ({ navigation }: Props) => {
    const rootNav = navigation
        .getParent<NativeStackNavigationProp<VendorDrawerParamList>>()
        .getParent<NativeStackNavigationProp<RootStackParamList>>();
    const alert = useAlert();
    const [filter, setFilter] = useState<Filter>('all');
    const [refreshing, setRefreshing] = useState(false);

    const { data, isLoading, refetch } = useGetVendorCoupons();
    const coupons: any[] = data?.coupons ?? [];

    const counts: Record<Filter, number> = {
        all: coupons.length,
        active: 0,
        inactive: 0,
        expired: 0,
    };
    coupons.forEach(c => counts[statusOf(c)]++);

    const list = filter === 'all' ? coupons : coupons.filter(c => statusOf(c) === filter);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await refetch();
        } finally {
            setRefreshing(false);
        }
    }, [refetch]);

    const shareCode = async (code: string) => {
        try {
            await Share.share({ message: `Use coupon code ${code} on RentalMeet.` });
        } catch (error) {
            console.error('Share failed:', error);
        }
    };

    const renderItem = ({ item: c }: { item: any }) => {
        const status = statusOf(c);
        const st = STATUS[status];
        const isPercent = ['percentage', 'percent'].includes(String(c.discountType).toLowerCase());
        const offer = isPercent ? `${c.discountValue ?? 0}% OFF` : `${inr(c.discountValue)} OFF`;
        const exp = fmtDate(c.expiryDate ?? c.validTill);
        const used = c.usedCount ?? 0;

        return (
            <View style={styles.card}>
                <View style={styles.offerBox}>
                    <TicketPercent size={20} color={colors.primary} strokeWidth={1.9} />
                    <Text style={styles.offer} adjustsFontSizeToFit numberOfLines={2}>
                        {offer}
                    </Text>
                </View>

                <View style={styles.body}>
                    <View style={styles.codeRow}>
                        <Text style={styles.code} numberOfLines={1}>
                            {c.code}
                        </Text>
                        <View style={[styles.badge, { backgroundColor: st.bg }]}>
                            <Text style={[styles.badgeText, { color: st.fg }]}>{cap(status)}</Text>
                        </View>
                    </View>
                    {!!(c.title ?? c.description) && (
                        <Text style={styles.meta} numberOfLines={2}>
                            {c.title ?? c.description}
                        </Text>
                    )}
                    {c.minOrderAmount ? (
                        <Text style={styles.meta}>Min order {inr(c.minOrderAmount)}</Text>
                    ) : null}
                    <View style={styles.footer}>
                        {!!exp && (
                            <View style={styles.expRow}>
                                <CalendarClock size={12} color={colors.textMuted} />
                                <Text style={styles.meta}>{exp}</Text>
                            </View>
                        )}
                        <Text style={styles.meta}>
                            Used {used}
                            {c.usageLimit ? `/${c.usageLimit}` : ''}
                        </Text>
                    </View>
                </View>

                <Pressable hitSlop={8} onPress={() => shareCode(c.code)} style={styles.shareBtn}>
                    <Share2 size={18} color={colors.primary} />
                </Pressable>
            </View>
        );
    };

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => rootNav.navigate('Notification')}
            />

            <View style={styles.headRow}>
                <Text style={styles.heading}>Coupons</Text>
                <Pressable
                    onPress={() => rootNav.navigate('VendorCreateCoupon')}
                    style={({ pressed }) => [
                        styles.addBtn,
                        pressed && { backgroundColor: colors.primaryDark },
                    ]}
                >
                    <Plus size={16} color={colors.textOnPrimary} strokeWidth={2.4} />
                    <Text style={styles.addText}>Create</Text>
                </Pressable>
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

            {isLoading && !coupons.length ? (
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
                            <TicketPercent size={30} color={colors.textMuted} strokeWidth={1.6} />
                            <Text style={styles.emptyTitle}>No coupons found</Text>
                            <Text style={styles.emptyText}>
                                {filter === 'all'
                                    ? 'Create a coupon to offer discounts on your services.'
                                    : `You have no ${filter} coupons.`}
                            </Text>
                        </View>
                    }
                />
            )}
        </View>
    );
};

export default VendorCouponScreen;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

    headRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
    },
    heading: { ...typography.h2, color: colors.textPrimary },
    addBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        height: 34,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
    },
    addText: { fontSize: 14, fontWeight: '600', color: colors.textOnPrimary },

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
    offerBox: {
        width: 78,
        alignSelf: 'stretch',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        paddingHorizontal: 6,
        borderRadius: radius.md,
        backgroundColor: colors.primaryLight,
    },
    offer: { fontSize: 14, fontWeight: '700', color: colors.primary, textAlign: 'center' },
    body: { flex: 1, marginLeft: spacing.md },
    codeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    code: {
        flexShrink: 1,
        fontSize: 16,
        fontWeight: '700',
        color: colors.textPrimary,
        letterSpacing: 0.5,
    },
    badge: { paddingVertical: 2, paddingHorizontal: 8, borderRadius: radius.pill },
    badgeText: { fontSize: 10, fontWeight: '700' },
    meta: { ...typography.caption, fontSize: 12, color: colors.textMuted, marginTop: 2 },
    footer: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: 2 },
    expRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    shareBtn: { marginLeft: spacing.sm, padding: 4 },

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
