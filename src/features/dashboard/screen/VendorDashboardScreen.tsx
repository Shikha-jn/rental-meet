import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeBottomTabScreenProps } from '@react-navigation/bottom-tabs/unstable';
import { DrawerActions } from '@react-navigation/native';
import {
    Briefcase,
    CalendarCheck,
    CalendarX2,
    ChevronRight,
    IndianRupee,
    LucideIcon,
    PauseCircle,
    Users,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { VendorTabParamList } from '@/types/VendorTabParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useGetVendorStats } from '../dashboard.hook';
import { useGetVendorBookings, useGetVendorServices } from '@/features/vendor/vendor.hook';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { VendorDrawerParamList } from '@/types/VendorDrawerParamList';
import { RootStackParamList } from '@/types/RootStackParamList';

type Props = NativeBottomTabScreenProps<VendorTabParamList, 'Home'>;

const inr = (n = 0) => `₹${Number(n).toLocaleString('en-IN')}`;
const cap = (s = '') => s.replace(/^./, c => c.toUpperCase());

const STATUS_COLOR: Record<string, { fg: string; bg: string }> = {
    approved: { fg: '#15803D', bg: '#D9F2E1' },
    pending: { fg: '#B45309', bg: '#FDE6CC' },
    draft: { fg: '#3F4A66', bg: '#E6E9F2' },
    rejected: { fg: colors.danger, bg: '#FBE1E1' },
};

const KPI: React.FC<{
    Icon: LucideIcon;
    value: string;
    label: string;
    color: string;
    bg: string;
}> = ({ Icon, value, label, color, bg }) => (
    <View style={styles.kpi}>
        <View style={[styles.kpiIcon, { backgroundColor: bg }]}>
            <Icon size={18} color={color} strokeWidth={1.9} />
        </View>
        <Text style={styles.kpiValue} numberOfLines={1} adjustsFontSizeToFit>
            {value}
        </Text>
        <Text style={styles.kpiLabel}>{label}</Text>
    </View>
);

const SectionHead: React.FC<{ title: string; action?: string; onPress?: () => void }> = ({
    title,
    action,
    onPress,
}) => (
    <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {!!action && (
            <Pressable onPress={onPress} hitSlop={8} style={styles.sectionAction}>
                <Text style={styles.sectionActionText}>{action}</Text>
                <ChevronRight size={16} color={colors.primary} />
            </Pressable>
        )}
    </View>
);

const VendorDashboardScreen = ({ navigation }: Props) => {
    const insets = useSafeAreaInsets();
    const rootNav = navigation
        .getParent<NativeStackNavigationProp<VendorDrawerParamList>>()
        .getParent<NativeStackNavigationProp<RootStackParamList>>();
    const [refreshing, setRefreshing] = useState(false);

    const { data: dash, isLoading: l1, refetch: r1 } = useGetVendorStats();
    const { data: svc, isLoading: l2, refetch: r2 } = useGetVendorServices();
    const { data: bk, isLoading: l3, refetch: r3 } = useGetVendorBookings();

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await Promise.all([r1(), r2(), r3()]);
        } finally {
            setRefreshing(false);
        }
    }, [r1, r2, r3]);

    const stats = dash?.stats;
    const bs = stats?.serviceBookingStats;
    const services: any[] = svc?.services ?? [];
    const bookings: any[] = bk?.bookings ?? [];
    const trend: { key: string; label: string; bookings: number; revenue: number }[] =
        stats?.crmCharts?.monthlyTrend ?? [];
    const maxTrend = Math.max(1, ...trend.map(t => t.bookings));

    const bookingChips = [
        { label: 'Enquiry', value: bs?.enquiry ?? 0 },
        { label: 'Pending', value: bs?.pending ?? 0 },
        { label: 'Confirmed', value: bs?.confirmed ?? 0 },
        { label: 'Completed', value: bs?.completed ?? 0 },
        { label: 'Cancelled', value: bs?.cancelled ?? 0 },
    ];

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => rootNav.navigate('Notification')}
            />

            {(l1 || l2 || l3) && !stats && !services.length ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{ paddingBottom: spacing.xxl }}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                >
                    <View style={styles.kpiGrid}>
                        <KPI
                            Icon={Briefcase}
                            value={`${stats?.approved ?? 0}/${stats?.total ?? 0}`}
                            label="Live services"
                            color="#2F7D32"
                            bg="#DDF0DE"
                        />
                        <KPI
                            Icon={CalendarCheck}
                            value={String(bs?.total ?? 0)}
                            label="Total bookings"
                            color="#1F62B8"
                            bg="#DCE9F9"
                        />
                        <KPI
                            Icon={IndianRupee}
                            value={inr(bs?.totalRevenue)}
                            label="Revenue"
                            color={colors.primary}
                            bg="#FDE6CC"
                        />
                        <KPI
                            Icon={Users}
                            value={String(stats?.totalCustomers ?? 0)}
                            label="Customers"
                            color="#B4236B"
                            bg="#F9DDEC"
                        />
                    </View>

                    <SectionHead
                        title="Bookings"
                        action="View all"
                        onPress={() => navigation.navigate('Booking' as any)}
                    />
                    <View style={styles.card}>
                        <View style={styles.chipRow}>
                            {bookingChips.map((c, i) => (
                                <React.Fragment key={c.label}>
                                    {i > 0 && <View style={styles.chipDivider} />}
                                    <View style={styles.chip}>
                                        <Text style={styles.chipValue}>{c.value}</Text>
                                        <Text style={styles.chipLabel} numberOfLines={1}>
                                            {c.label}
                                        </Text>
                                    </View>
                                </React.Fragment>
                            ))}
                        </View>
                    </View>

                    <SectionHead title="Last 6 months" />
                    <View style={styles.card}>
                        <View style={styles.bars}>
                            {trend.map(t => (
                                <View key={t.key} style={styles.barCol}>
                                    <Text style={styles.barCount}>{t.bookings}</Text>
                                    <View style={styles.barTrack}>
                                        <View
                                            style={[
                                                styles.barFill,
                                                {
                                                    height: `${Math.max(
                                                        4,
                                                        (t.bookings / maxTrend) * 100,
                                                    )}%`,
                                                },
                                            ]}
                                        />
                                    </View>
                                    <Text style={styles.barLabel} numberOfLines={1}>
                                        {t.label.split(' ')[0]}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    </View>

                    <SectionHead
                        title="My services"
                        action="Manage"
                        onPress={() => navigation.navigate('MyService' as any)}
                    />
                    <View style={styles.list}>
                        {services.length === 0 ? (
                            <View style={[styles.card, styles.empty]}>
                                <Briefcase size={26} color={colors.textMuted} strokeWidth={1.6} />
                                <Text style={styles.emptyTitle}>No services yet</Text>
                                <Text style={styles.emptyText}>
                                    Add a service to start receiving bookings.
                                </Text>
                            </View>
                        ) : (
                            services.map(s => {
                                const st = STATUS_COLOR[s.status] ?? STATUS_COLOR.draft;
                                return (
                                    <Pressable
                                        key={s._id}
                                        onPress={() => navigation.navigate('MyService' as any)}
                                        style={({ pressed }) => [
                                            styles.svcRow,
                                            pressed && { opacity: 0.7 },
                                        ]}
                                    >
                                        {s.featuredImage ? (
                                            <Image
                                                source={{ uri: s.featuredImage }}
                                                style={styles.svcImg}
                                            />
                                        ) : (
                                            <View style={[styles.svcImg, styles.svcImgFallback]}>
                                                <Briefcase size={20} color={colors.primary} />
                                            </View>
                                        )}
                                        <View style={styles.svcBody}>
                                            <Text style={styles.svcTitle} numberOfLines={1}>
                                                {s.title}
                                            </Text>
                                            <Text style={styles.svcMeta} numberOfLines={1}>
                                                {s.category} • {s.city}
                                            </Text>
                                            <Text style={styles.svcPrice}>
                                                From {inr(s.startingPrice)}
                                            </Text>
                                        </View>
                                        <View style={styles.svcSide}>
                                            <View
                                                style={[styles.badge, { backgroundColor: st.bg }]}
                                            >
                                                <Text style={[styles.badgeText, { color: st.fg }]}>
                                                    {cap(s.status)}
                                                </Text>
                                            </View>
                                            {s.isBookingStopped && (
                                                <View style={styles.stopped}>
                                                    <PauseCircle size={12} color={colors.danger} />
                                                    <Text style={styles.stoppedText}>
                                                        Bookings paused
                                                    </Text>
                                                </View>
                                            )}
                                        </View>
                                    </Pressable>
                                );
                            })
                        )}
                    </View>

                    {services.some(s => s.isBookingStopped && s.stopBookingReason) && (
                        <View style={styles.notice}>
                            <PauseCircle size={18} color={colors.danger} />
                            <Text style={styles.noticeText}>
                                {services.find(s => s.isBookingStopped)?.stopBookingReason}
                            </Text>
                        </View>
                    )}

                    <SectionHead title="Recent bookings" />
                    <View style={styles.list}>
                        {bookings.length === 0 ? (
                            <View style={[styles.card, styles.empty]}>
                                <CalendarX2 size={26} color={colors.textMuted} strokeWidth={1.6} />
                                <Text style={styles.emptyTitle}>No bookings yet</Text>
                                <Text style={styles.emptyText}>
                                    New requests will show up here.
                                </Text>
                            </View>
                        ) : (
                            bookings.slice(0, 5).map((b: any) => (
                                <View key={b._id} style={styles.bookRow}>
                                    <View style={styles.svcBody}>
                                        <Text style={styles.svcTitle} numberOfLines={1}>
                                            {b.serviceTitle ?? b.service?.title ?? 'Booking'}
                                        </Text>
                                        <Text style={styles.svcMeta} numberOfLines={1}>
                                            {b.customerName ?? b.customer?.name ?? ''}
                                        </Text>
                                    </View>
                                    <Text style={styles.badgeText}>{cap(b.status)}</Text>
                                </View>
                            ))
                        )}
                    </View>
                </ScrollView>
            )}
        </View>
    );
};

export default VendorDashboardScreen;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

    kpiGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
    },
    kpi: {
        width: '47.8%',
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: colors.primaryLight,
    },
    kpiIcon: {
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.sm,
    },
    kpiValue: { fontSize: 22, fontWeight: '700', color: colors.textPrimary },
    kpiLabel: { ...typography.caption, color: colors.textSecondary, marginTop: 1 },

    sectionHead: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.lg,
        marginTop: spacing.xl,
        marginBottom: spacing.sm,
    },
    sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    sectionAction: { flexDirection: 'row', alignItems: 'center' },
    sectionActionText: { ...typography.caption, color: colors.primary, fontWeight: '600' },

    card: {
        marginHorizontal: spacing.lg,
        padding: spacing.md,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },

    chipRow: { flexDirection: 'row', alignItems: 'center' },
    chip: { flex: 1, alignItems: 'center' },
    chipValue: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
    chipLabel: { fontSize: 10.5, color: colors.textMuted, marginTop: 1 },
    chipDivider: { width: 1, height: 28, backgroundColor: colors.divider },

    bars: { flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: spacing.sm },
    barCol: { flex: 1, alignItems: 'center', height: '100%' },
    barCount: { fontSize: 11, color: colors.textSecondary, marginBottom: 4 },
    barTrack: {
        flex: 1,
        width: '100%',
        justifyContent: 'flex-end',
        borderRadius: radius.sm,
        backgroundColor: colors.primarySoft,
        overflow: 'hidden',
    },
    barFill: { width: '100%', backgroundColor: colors.primary, borderRadius: radius.sm },
    barLabel: { fontSize: 11, color: colors.textMuted, marginTop: 4 },

    list: { paddingHorizontal: spacing.lg, gap: spacing.sm },
    svcRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    svcImg: { width: 56, height: 56, borderRadius: radius.md },
    svcImgFallback: {
        backgroundColor: '#FDE6CC',
        alignItems: 'center',
        justifyContent: 'center',
    },
    svcBody: { flex: 1, marginLeft: spacing.md, marginRight: spacing.sm },
    svcTitle: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
    svcMeta: { ...typography.caption, fontSize: 12, color: colors.textMuted, marginTop: 1 },
    svcPrice: { fontSize: 13, fontWeight: '600', color: colors.primary, marginTop: 3 },
    svcSide: { alignItems: 'flex-end', gap: 6 },
    badge: { paddingVertical: 3, paddingHorizontal: 9, borderRadius: radius.pill },
    badgeText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
    stopped: { flexDirection: 'row', alignItems: 'center', gap: 3 },
    stoppedText: { fontSize: 10.5, color: colors.danger, fontWeight: '600' },

    notice: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginHorizontal: spacing.lg,
        marginTop: spacing.sm,
        padding: spacing.md,
        borderRadius: radius.md,
        backgroundColor: '#FBE1E1',
    },
    noticeText: { flex: 1, ...typography.caption, color: colors.danger },

    bookRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
    },

    empty: { alignItems: 'center', paddingVertical: spacing.xl, gap: 4 },
    emptyTitle: {
        fontSize: 15,
        fontWeight: '600',
        color: colors.textPrimary,
        marginTop: spacing.xs,
    },
    emptyText: { ...typography.caption, color: colors.textMuted, textAlign: 'center' },
});
