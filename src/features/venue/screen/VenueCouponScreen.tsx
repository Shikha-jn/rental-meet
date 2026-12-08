import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DrawerActions } from '@react-navigation/native';
import { DrawerScreenProps } from '@react-navigation/drawer';
import {
    Building2,
    CalendarClock,
    CheckCircle2,
    LucideIcon,
    Share2,
    Tag,
    TicketPercent,
    Users,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { VenueDrawerParamList } from '@/types/VenueDrawerParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useGetOwnerCoupons } from '../venue.hook';

type VenueCouponScreenProps = DrawerScreenProps<VenueDrawerParamList, 'Coupons'>;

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
    return `₹${grouped}`;
};

const formatDate = (value?: string) => {
    if (!value) return '';
    const d = new Date(value);
    return isNaN(d.getTime())
        ? ''
        : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

type CouponStatus = 'active' | 'expired' | 'inactive' | 'used';

const STATUS_STYLE: Record<CouponStatus, { label: string; color: string; bg: string }> = {
    active: { label: 'Active', color: '#2F7D32', bg: '#DDF0DE' },
    expired: { label: 'Expired', color: '#E5383B', bg: '#FDE0E0' },
    inactive: { label: 'Inactive', color: '#3F4A66', bg: '#E6E9F2' },
    used: { label: 'Fully used', color: '#B7791F', bg: '#FBEBC8' },
};

const getStatus = (c: any): CouponStatus => {
    if (c?.isActive === false) return 'inactive';
    if (c?.expiryDate && new Date(c.expiryDate).getTime() < Date.now()) return 'expired';
    if (c?.maxUses && Number(c?.usedCount ?? 0) >= c.maxUses) return 'used';
    return 'active';
};

const FILTERS: { key: string; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'active', label: 'Active' },
    { key: 'expired', label: 'Expired' },
    { key: 'inactive', label: 'Inactive' },
];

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

const Meta: React.FC<{ Icon: LucideIcon; text?: string }> = ({ Icon, text }) =>
    text ? (
        <View style={styles.meta}>
            <Icon size={12} color={colors.textMuted} strokeWidth={2} />
            <Text style={styles.metaText} numberOfLines={1}>
                {text}
            </Text>
        </View>
    ) : null;

const CouponCard: React.FC<{ coupon: any }> = ({ coupon }) => {
    const status = getStatus(coupon);
    const s = STATUS_STYLE[status];
    const dim = status !== 'active';
    const isPercent = coupon?.discountType === 'percentage' || coupon?.discountType === 'percent';
    const discount = isPercent
        ? `${coupon?.discountValue}% OFF`
        : `${formatINR(coupon?.discountValue)} OFF`;
    const used = Number(coupon?.usedCount ?? 0);
    const max = Number(coupon?.maxUses ?? 0);
    const pct = max ? Math.min(100, (used / max) * 100) : 0;

    return (
        <View style={[styles.card, dim && { opacity: 0.85 }]}>
            <View style={styles.cardTop}>
                <View
                    style={[
                        styles.iconWrap,
                        { backgroundColor: dim ? '#E6E9F2' : colors.primaryLight },
                    ]}
                >
                    <TicketPercent
                        size={22}
                        color={dim ? '#3F4A66' : colors.primary}
                        strokeWidth={1.8}
                    />
                </View>
                <View style={styles.cardBody}>
                    <View style={styles.row}>
                        <View style={styles.codeBox}>
                            <Text style={styles.code}>{coupon?.code}</Text>
                        </View>
                        <View style={[styles.chip, { backgroundColor: s.bg }]}>
                            <Text style={[styles.chipText, { color: s.color }]}>{s.label}</Text>
                        </View>
                    </View>
                    <Text style={styles.discount}>
                        {discount}
                        {isPercent && coupon?.maxDiscount
                            ? `  ·  up to ${formatINR(coupon.maxDiscount)}`
                            : ''}
                    </Text>
                </View>
            </View>

            <View style={styles.metaBlock}>
                <Meta Icon={Building2} text={coupon?.venue?.businessName} />
                <Meta
                    Icon={Tag}
                    text={
                        coupon?.minBookingAmount
                            ? `Min. booking ${formatINR(coupon.minBookingAmount)}`
                            : 'No minimum booking'
                    }
                />
                <Meta
                    Icon={CalendarClock}
                    text={
                        coupon?.expiryDate
                            ? `Valid till ${formatDate(coupon.expiryDate)}`
                            : 'No expiry'
                    }
                />
                {!!coupon?.quotationNumber && <Meta Icon={Tag} text={coupon.quotationNumber} />}
            </View>

            <View style={styles.footer}>
                <View style={{ flex: 1 }}>
                    <View style={styles.usageTop}>
                        <Meta Icon={Users} text="Uses" />
                        <Text style={styles.usageValue}>
                            {used}/{max || '∞'}
                        </Text>
                    </View>
                    <View style={styles.track}>
                        <View style={[styles.fill, { width: `${pct}%` }]} />
                    </View>
                </View>
                <Pressable
                    hitSlop={8}
                    onPress={() =>
                        Share.share({
                            message: `Use code ${coupon?.code} to get ${discount.toLowerCase()}${
                                coupon?.venue?.businessName
                                    ? ` at ${coupon.venue.businessName}`
                                    : ''
                            }.`,
                        })
                    }
                    style={({ pressed }) => [styles.shareBtn, pressed && { opacity: 0.7 }]}
                >
                    <Share2 size={15} color={colors.primary} strokeWidth={2.2} />
                </Pressable>
            </View>
        </View>
    );
};

const VenueCouponScreen = ({ navigation }: VenueCouponScreenProps) => {
    const insets = useSafeAreaInsets();
    const [filter, setFilter] = useState('all');
    const {
        data: couponData,
        isLoading: loadingCoupons,
        isRefetching,
        refetch: refetchCoupons,
    } = useGetOwnerCoupons();

    const coupons: any[] = couponData?.coupons ?? [];

    const counts = useMemo(() => {
        const m: Record<string, number> = {
            all: coupons.length,
            active: 0,
            expired: 0,
            inactive: 0,
        };
        coupons.forEach(c => {
            const st = getStatus(c);
            m[st] = (m[st] ?? 0) + 1;
        });
        return m;
    }, [coupons]);

    const totalUses = coupons.reduce((sum, c) => sum + Number(c?.usedCount ?? 0), 0);

    const filtered = useMemo(
        () =>
            coupons
                .filter(c => filter === 'all' || getStatus(c) === filter)
                .sort((a, b) => +new Date(b?.createdAt ?? 0) - +new Date(a?.createdAt ?? 0)),
        [coupons, filter],
    );

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => console.log('pending')}
            />

            {loadingCoupons ? (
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
                            refreshing={!!isRefetching}
                            onRefresh={() => refetchCoupons()}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                >
                    <Text style={styles.title}>Coupons</Text>
                    <Text style={styles.subtitle}>Discount codes for your venues</Text>

                    <View style={styles.grid}>
                        <StatCard
                            Icon={TicketPercent}
                            label="Total coupons"
                            value={coupons.length}
                            color={colors.primary}
                            bg="#FDE6CC"
                        />
                        <StatCard
                            Icon={CheckCircle2}
                            label="Active"
                            value={counts.active}
                            color="#2F7D32"
                            bg="#DDF0DE"
                        />
                        <StatCard
                            Icon={Users}
                            label="Total uses"
                            value={totalUses}
                            color="#1F62B8"
                            bg="#DCE9F9"
                        />
                    </View>

                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.filters}
                    >
                        {FILTERS.map(f => {
                            const active = f.key === filter;
                            return (
                                <Pressable
                                    key={f.key}
                                    onPress={() => setFilter(f.key)}
                                    style={[styles.filterChip, active && styles.filterActive]}
                                >
                                    <Text
                                        style={[
                                            styles.filterText,
                                            active && styles.filterTextActive,
                                        ]}
                                    >
                                        {f.label} · {counts[f.key] ?? 0}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </ScrollView>

                    {filtered.length ? (
                        filtered.map(c => <CouponCard key={c._id} coupon={c} />)
                    ) : (
                        <View style={styles.empty}>
                            <TicketPercent size={26} color={colors.textMuted} strokeWidth={1.5} />
                            <Text style={styles.emptyTitle}>No coupons found</Text>
                            <Text style={styles.emptySub}>
                                {coupons.length
                                    ? 'Try a different filter.'
                                    : 'Coupons created for your venues will show up here.'}
                            </Text>
                        </View>
                    )}
                </ScrollView>
            )}
        </View>
    );
};

export default VenueCouponScreen;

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

    card: {
        marginBottom: spacing.sm,
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    cardTop: { flexDirection: 'row', alignItems: 'center' },
    iconWrap: {
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardBody: { flex: 1, marginLeft: spacing.md },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.xs,
    },
    codeBox: {
        paddingVertical: 3,
        paddingHorizontal: 10,
        borderRadius: radius.sm,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: colors.primary,
        backgroundColor: colors.primarySoft,
    },
    code: { fontSize: 14, fontWeight: '700', letterSpacing: 0.8, color: colors.textPrimary },
    discount: { fontSize: 15, fontWeight: '700', color: colors.primary, marginTop: 4 },

    chip: { paddingVertical: 2, paddingHorizontal: 8, borderRadius: radius.pill },
    chipText: { fontSize: 10.5, fontWeight: '700' },

    metaBlock: {
        marginTop: spacing.sm,
        paddingTop: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
    metaText: { ...typography.caption, fontSize: 11.5, color: colors.textSecondary, flexShrink: 1 },

    footer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: spacing.md,
        marginTop: spacing.md,
    },
    usageTop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    usageValue: { fontSize: 12, fontWeight: '700', color: colors.textPrimary },
    track: { height: 5, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
    fill: { height: 5, borderRadius: 3, backgroundColor: colors.primary },
    shareBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: colors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
    },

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
