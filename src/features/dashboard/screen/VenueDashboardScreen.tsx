import React from 'react';
import {
    ActivityIndicator,
    Image,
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
import { NativeBottomTabScreenProps } from '@react-navigation/bottom-tabs/unstable';
import {
    Building2,
    CalendarCheck,
    CalendarClock,
    CalendarPlus,
    CheckCircle2,
    ChevronRight,
    CirclePlus,
    Clock,
    IndianRupee,
    LucideIcon,
    MapPin,
    Star,
    Users,
    XCircle,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { VenueTabParamList } from '@/types/VenueTabParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useGetMe } from '@/features/profile/profile.hook';
import { useGetVenueDashboard } from '../dashboard.hook';

type VenueDashboardScreenProps = NativeBottomTabScreenProps<VenueTabParamList, 'Home'>;

/* ----------------------------- helpers ----------------------------- */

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

/** 1234567 -> "12,34,567" (Indian grouping, no Intl dependency) */
const formatINR = (value: number | string | undefined | null): string => {
    const n = Math.round(Number(value ?? 0));
    if (!Number.isFinite(n)) return '₹0';
    const s = Math.abs(n).toString();
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3);
    const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}` : last3;
    return `${n < 0 ? '-' : ''}₹${grouped}`;
};

const STATUS_STYLE: Record<string, { label: string; color: string; bg: string }> = {
    approved: { label: 'Approved', color: '#2F7D32', bg: '#DDF0DE' },
    pending: { label: 'Pending', color: '#B7791F', bg: '#FBEBC8' },
    resubmitted: { label: 'In Review', color: '#B7791F', bg: '#FBEBC8' },
    rejected: { label: 'Rejected', color: '#E5383B', bg: '#FDE0E0' },
    confirmed: { label: 'Confirmed', color: '#2F7D32', bg: '#DDF0DE' },
    cancelled: { label: 'Cancelled', color: '#E5383B', bg: '#FDE0E0' },
    completed: { label: 'Completed', color: '#1F62B8', bg: '#DCE9F9' },
};

const statusStyle = (status?: string) =>
    STATUS_STYLE[String(status ?? '').toLowerCase()] ?? {
        label: status ? String(status) : 'Unknown',
        color: '#3F4A66',
        bg: '#E6E9F2',
    };

/** Lowest configured price across the venue's pricing options. */
const startingPrice = (pricing: any): number | null => {
    if (!pricing) return null;
    const candidates = [
        pricing.perHour?.weekday,
        pricing.halfDay?.weekday,
        pricing.fullDay?.weekday,
        pricing.onlyRent?.hourly?.rate,
        pricing.onlyRent?.halfDay?.rate,
        pricing.onlyRent?.fullDay?.rate,
    ]
        .map(Number)
        .filter(n => Number.isFinite(n) && n > 0);
    return candidates.length ? Math.min(...candidates) : null;
};

const formatDate = (value?: string) => {
    if (!value) return '';
    const d = new Date(value);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

/* --------------------------- small components --------------------------- */

const SectionHeader: React.FC<{ title: string; actionLabel?: string; onPress?: () => void }> = ({
    title,
    actionLabel,
    onPress,
}) => (
    <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {!!actionLabel && !!onPress && (
            <Pressable onPress={onPress} hitSlop={8} style={styles.sectionAction}>
                <Text style={styles.sectionActionText}>{actionLabel}</Text>
                <ChevronRight size={14} color={colors.primary} strokeWidth={2.2} />
            </Pressable>
        )}
    </View>
);

const StatCard: React.FC<{
    Icon: LucideIcon;
    label: string;
    value: string | number;
    color: string;
    bg: string;
    onPress?: () => void;
}> = ({ Icon, label, value, color, bg, onPress }) => (
    <Pressable
        onPress={onPress}
        disabled={!onPress}
        style={({ pressed }) => [styles.statCard, pressed && !!onPress && { opacity: 0.7 }]}
    >
        <View style={[styles.statIcon, { backgroundColor: bg }]}>
            <Icon size={18} color={color} strokeWidth={1.9} />
        </View>
        <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
            {value}
        </Text>
        <Text style={styles.statLabel} numberOfLines={1}>
            {label}
        </Text>
    </Pressable>
);

const QuickAction: React.FC<{
    Icon: LucideIcon;
    label: string;
    color: string;
    bg: string;
    onPress: () => void;
}> = ({ Icon, label, color, bg, onPress }) => (
    <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.quickAction, pressed && { opacity: 0.7 }]}
    >
        <View style={[styles.quickIcon, { backgroundColor: bg }]}>
            <Icon size={20} color={color} strokeWidth={1.8} />
        </View>
        <Text style={styles.quickLabel} numberOfLines={2}>
            {label}
        </Text>
    </Pressable>
);

const StatusChip: React.FC<{ status?: string }> = ({ status }) => {
    const s = statusStyle(status);
    return (
        <View style={[styles.chip, { backgroundColor: s.bg }]}>
            <Text style={[styles.chipText, { color: s.color }]}>{s.label}</Text>
        </View>
    );
};

const VenueCard: React.FC<{ venue: any; onPress: () => void }> = ({ venue, onPress }) => {
    const images: any[] = venue?.images ?? [];
    const cover = (images.find(i => i?.isFeatured) ?? images[0])?.url as string | undefined;
    const place = [venue?.location?.area, venue?.location?.city].filter(Boolean).join(', ');
    const price = startingPrice(venue?.pricing);
    const rating = Number(venue?.rating ?? 0);
    const completion = Math.min(100, Math.max(0, Number(venue?.profileCompletion ?? 0)));

    return (
        <Pressable
            onPress={onPress}
            style={({ pressed }) => [styles.venueCard, pressed && { opacity: 0.85 }]}
        >
            {cover ? (
                <Image source={{ uri: cover }} style={styles.venueImage} />
            ) : (
                <View style={[styles.venueImage, styles.venueImageFallback]}>
                    <Building2 size={26} color={colors.primary} strokeWidth={1.6} />
                </View>
            )}

            <View style={styles.venueBody}>
                <View style={styles.venueTop}>
                    <Text style={styles.venueName} numberOfLines={1}>
                        {venue?.businessName || 'Untitled venue'}
                    </Text>
                    <StatusChip status={venue?.status} />
                </View>

                {!!venue?.venueType?.length && (
                    <Text style={styles.venueType} numberOfLines={1}>
                        {venue.venueType.join(' • ')}
                        {venue?.capacity ? `  ·  ${venue.capacity} guests` : ''}
                    </Text>
                )}

                {!!place && (
                    <View style={styles.venueMeta}>
                        <MapPin size={12} color={colors.textMuted} strokeWidth={2} />
                        <Text style={styles.venueMetaText} numberOfLines={1}>
                            {place}
                        </Text>
                    </View>
                )}

                <View style={styles.venueFooter}>
                    <Text style={styles.venuePrice}>
                        {price ? `From ${formatINR(price)}` : 'Pricing not set'}
                    </Text>
                    <View style={styles.venueMeta}>
                        <Star size={12} color="#F59E0B" fill="#F59E0B" strokeWidth={1.5} />
                        <Text style={styles.venueMetaText}>
                            {rating > 0 ? rating.toFixed(1) : 'New'}
                        </Text>
                    </View>
                </View>

                {completion < 100 && (
                    <View style={styles.progressRow}>
                        <View style={styles.progressTrack}>
                            <View style={[styles.progressFill, { width: `${completion}%` }]} />
                        </View>
                        <Text style={styles.progressText}>{completion}% complete</Text>
                    </View>
                )}
            </View>
        </Pressable>
    );
};

const BookingRow: React.FC<{ booking: any }> = ({ booking }) => {
    const customer =
        booking?.customerName ?? booking?.customer?.name ?? booking?.user?.name ?? 'Customer';
    const venueName = booking?.venueName ?? booking?.venue?.businessName ?? '';
    const amount = booking?.totalAmount ?? booking?.amount ?? booking?.pricing?.total;
    const date = formatDate(booking?.date ?? booking?.bookingDate ?? booking?.createdAt);

    return (
        <View style={styles.bookingRow}>
            <View style={[styles.statIcon, { backgroundColor: '#DCE9F9' }]}>
                <CalendarCheck size={18} color="#1F62B8" strokeWidth={1.8} />
            </View>
            <View style={styles.bookingText}>
                <Text style={styles.bookingTitle} numberOfLines={1}>
                    {customer}
                </Text>
                <Text style={styles.bookingSub} numberOfLines={1}>
                    {[venueName, date].filter(Boolean).join(' · ')}
                </Text>
            </View>
            <View style={styles.bookingRight}>
                {amount != null && <Text style={styles.bookingAmount}>{formatINR(amount)}</Text>}
                <StatusChip status={booking?.status} />
            </View>
        </View>
    );
};

/* ------------------------------- screen ------------------------------- */

const VenueDashboardScreen = ({ navigation }: VenueDashboardScreenProps) => {
    const insets = useSafeAreaInsets();
    const { data: userData } = useGetMe();
    const {
        data: venueDashboard,
        isLoading: dashboardLoading,
        isRefetching,
        refetch: refetchDashboard,
    } = useGetVenueDashboard();

    const stats = venueDashboard?.stats;
    const recentVenues: any[] = venueDashboard?.recentVenues ?? [];
    const recentBookings: any[] = venueDashboard?.recentBookings ?? [];
    const firstName = (userData?.user?.name ?? '').trim().split(/\s+/)[0] || 'there';

    const openDrawer = () => navigation.getParent()?.dispatch(DrawerActions.openDrawer());
    // Drawer routes live on the parent navigator
    const goDrawer = (route: string) => (navigation.getParent() as any)?.navigate(route);

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={openDrawer}
                onNotificationPress={() => console.log('pending ')}
            />

            {dashboardLoading ? (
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
                            onRefresh={() => refetchDashboard()}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                >
                    {/* Greeting + earnings hero */}
                    <Text style={styles.greeting}>Hello, {firstName} 👋</Text>
                    <Text style={styles.greetingSub}>Here's how your venues are doing</Text>

                    <View style={styles.hero}>
                        <View style={styles.heroIcon}>
                            <IndianRupee size={20} color="#FFFFFF" strokeWidth={2.2} />
                        </View>
                        <View style={styles.heroText}>
                            <Text style={styles.heroLabel}>Total earnings</Text>
                            <Text style={styles.heroValue} numberOfLines={1} adjustsFontSizeToFit>
                                {formatINR(stats?.totalEarnings)}
                            </Text>
                        </View>
                    </View>

                    {/* Booking + venue stats */}
                    <View style={styles.grid}>
                        <StatCard
                            Icon={CalendarCheck}
                            label="Total bookings"
                            value={stats?.totalBookings ?? 0}
                            color="#1F62B8"
                            bg="#DCE9F9"
                            onPress={() => navigation.navigate('OnlineBooking')}
                        />
                        <StatCard
                            Icon={CalendarClock}
                            label="Pending bookings"
                            value={stats?.pendingBookings ?? 0}
                            color="#B7791F"
                            bg="#FBEBC8"
                            onPress={() => navigation.navigate('OnlineBooking')}
                        />
                        <StatCard
                            Icon={CheckCircle2}
                            label="Confirmed"
                            value={stats?.confirmedBookings ?? 0}
                            color="#2F7D32"
                            bg="#DDF0DE"
                            onPress={() => navigation.navigate('OnlineBooking')}
                        />
                        <StatCard
                            Icon={Building2}
                            label="Total venues"
                            value={stats?.totalVenues ?? 0}
                            color={colors.primary}
                            bg="#FDE6CC"
                            onPress={() => goDrawer('MyVenue')}
                        />
                    </View>

                    {/* Venue status breakdown */}
                    <View style={styles.statusCard}>
                        <View style={styles.statusItem}>
                            <CheckCircle2 size={18} color="#2F7D32" strokeWidth={1.9} />
                            <Text style={styles.statusValue}>{stats?.approvedVenues ?? 0}</Text>
                            <Text style={styles.statusLabel}>Approved</Text>
                        </View>
                        <View style={styles.statusDivider} />
                        <View style={styles.statusItem}>
                            <Clock size={18} color="#B7791F" strokeWidth={1.9} />
                            <Text style={styles.statusValue}>{stats?.pendingVenues ?? 0}</Text>
                            <Text style={styles.statusLabel}>Pending</Text>
                        </View>
                        <View style={styles.statusDivider} />
                        <View style={styles.statusItem}>
                            <XCircle size={18} color="#E5383B" strokeWidth={1.9} />
                            <Text style={styles.statusValue}>{stats?.rejectedVenues ?? 0}</Text>
                            <Text style={styles.statusLabel}>Rejected</Text>
                        </View>
                    </View>

                    {/* Quick actions */}
                    <SectionHeader title="Quick actions" />
                    <View style={styles.quickRow}>
                        <QuickAction
                            Icon={CirclePlus}
                            label="Add venue"
                            color={colors.primary}
                            bg="#FDE6CC"
                            onPress={() => goDrawer('AddVenue')}
                        />
                        <QuickAction
                            Icon={CalendarPlus}
                            label="Offline booking"
                            color="#0E7490"
                            bg="#D3EFF6"
                            onPress={() => navigation.navigate('OfflineBooking')}
                        />
                        <QuickAction
                            Icon={CalendarCheck}
                            label="Online booking"
                            color="#1F62B8"
                            bg="#DCE9F9"
                            onPress={() => navigation.navigate('OnlineBooking')}
                        />
                        <QuickAction
                            Icon={Users}
                            label="Customers"
                            color="#5B3FC4"
                            bg="#E4DDF8"
                            onPress={() => navigation.navigate('Customers')}
                        />
                    </View>

                    {/* Recent venues */}
                    <SectionHeader
                        title="Recent venues"
                        actionLabel={recentVenues.length ? 'View all' : undefined}
                        onPress={() => goDrawer('MyVenue')}
                    />
                    {recentVenues.length ? (
                        recentVenues.map(venue => (
                            <VenueCard
                                key={venue._id}
                                venue={venue}
                                onPress={() => goDrawer('MyVenue')}
                            />
                        ))
                    ) : (
                        <View style={styles.empty}>
                            <Building2 size={26} color={colors.textMuted} strokeWidth={1.5} />
                            <Text style={styles.emptyTitle}>No venues yet</Text>
                            <Text style={styles.emptySub}>
                                Add your first venue to start receiving bookings.
                            </Text>
                        </View>
                    )}

                    {/* Recent bookings */}
                    <SectionHeader
                        title="Recent bookings"
                        actionLabel={recentBookings.length ? 'View all' : undefined}
                        onPress={() => navigation.navigate('OnlineBooking')}
                    />
                    {recentBookings.length ? (
                        <View style={styles.bookingCard}>
                            {recentBookings.map((b, i) => (
                                <View key={b?._id ?? i}>
                                    <BookingRow booking={b} />
                                    {i < recentBookings.length - 1 && (
                                        <View style={styles.bookingDivider} />
                                    )}
                                </View>
                            ))}
                        </View>
                    ) : (
                        <View style={styles.empty}>
                            <CalendarCheck size={26} color={colors.textMuted} strokeWidth={1.5} />
                            <Text style={styles.emptyTitle}>No bookings yet</Text>
                            <Text style={styles.emptySub}>
                                New bookings for your venues will show up here.
                            </Text>
                        </View>
                    )}
                </ScrollView>
            )}
        </View>
    );
};

export default VenueDashboardScreen;

/* ------------------------------- styles ------------------------------- */

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

    greeting: {
        ...typography.h2,
        fontSize: 20,
        fontWeight: '700',
        color: colors.textPrimary,
        marginTop: spacing.sm,
    },
    greetingSub: {
        ...typography.body,
        fontSize: 13,
        color: colors.textSecondary,
        marginTop: 2,
    },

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

    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
        marginTop: spacing.md,
    },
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

    statusCard: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.sm,
        paddingVertical: spacing.sm,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    statusItem: { flex: 1, alignItems: 'center', gap: 1 },
    statusValue: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginTop: 2 },
    statusLabel: { ...typography.caption, fontSize: 11, color: colors.textMuted },
    statusDivider: { width: 1, height: 34, backgroundColor: colors.divider },

    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: spacing.lg,
        marginBottom: spacing.sm,
    },
    sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    sectionAction: { flexDirection: 'row', alignItems: 'center', gap: 2 },
    sectionActionText: { fontSize: 13, fontWeight: '600', color: colors.primary },

    quickRow: { flexDirection: 'row', gap: spacing.sm },
    quickAction: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: spacing.sm,
        paddingHorizontal: 4,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(0.05, 6),
    },
    quickIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    quickLabel: {
        ...typography.caption,
        fontSize: 11,
        fontWeight: '600',
        color: colors.textPrimary,
        textAlign: 'center',
        marginTop: 6,
    },

    venueCard: {
        flexDirection: 'row',
        padding: spacing.sm,
        marginBottom: spacing.sm,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    venueImage: { width: 88, height: 88, borderRadius: radius.md },
    venueImageFallback: {
        backgroundColor: colors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    venueBody: { flex: 1, marginLeft: spacing.sm, justifyContent: 'center' },
    venueTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    venueName: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    venueType: { ...typography.caption, fontSize: 11.5, color: colors.textSecondary, marginTop: 2 },
    venueMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
    venueMetaText: { ...typography.caption, fontSize: 11.5, color: colors.textMuted },
    venueFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 2,
    },
    venuePrice: { fontSize: 13, fontWeight: '700', color: colors.primary, marginTop: 3 },

    progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
    progressTrack: {
        flex: 1,
        height: 5,
        borderRadius: 3,
        backgroundColor: colors.border,
        overflow: 'hidden',
    },
    progressFill: { height: 5, borderRadius: 3, backgroundColor: colors.primary },
    progressText: { ...typography.caption, fontSize: 10.5, color: colors.textMuted },

    chip: { paddingVertical: 2, paddingHorizontal: 8, borderRadius: radius.pill },
    chipText: { fontSize: 10.5, fontWeight: '700' },

    bookingCard: {
        paddingHorizontal: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    bookingRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
    bookingText: { flex: 1, marginLeft: spacing.md, marginRight: spacing.sm },
    bookingTitle: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
    bookingSub: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 1 },
    bookingRight: { alignItems: 'flex-end', gap: 4 },
    bookingAmount: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
    bookingDivider: { height: 1, backgroundColor: colors.border, marginLeft: 36 + spacing.md },

    empty: {
        alignItems: 'center',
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
