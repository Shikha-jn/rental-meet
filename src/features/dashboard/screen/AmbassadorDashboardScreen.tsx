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
    CheckCircle2,
    ChevronRight,
    CirclePlus,
    Clock,
    Gift,
    Lock,
    LucideIcon,
    MapPin,
    Send,
    Trophy,
    Unlock,
    Wallet,
    XCircle,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { AmbassadorTabParamList } from '@/types/AmbassadorTabParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useGetMe } from '@/features/profile/profile.hook';
import { useGetAmbassadorDashboard } from '../dashboard.hook';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AmbassadorDrawerParamList } from '@/types/AmbassadorDrawerParamList';
import { RootStackParamList } from '@/types/RootStackParamList';

type AmbassadorDashboardScreenProps = NativeBottomTabScreenProps<AmbassadorTabParamList, 'Home'>;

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
    approved: { label: 'Approved', color: '#2F7D32', bg: '#DDF0DE' },
    pending: { label: 'Pending', color: '#B7791F', bg: '#FBEBC8' },
    rejected: { label: 'Rejected', color: '#E5383B', bg: '#FDE0E0' },
    suspended: { label: 'Suspended', color: '#E5383B', bg: '#FDE0E0' },
    credited: { label: 'Credited', color: '#2F7D32', bg: '#DDF0DE' },
};

const statusStyle = (status?: string) =>
    STATUS_STYLE[String(status ?? '').toLowerCase()] ?? {
        label: status ? String(status).replace(/^./, c => c.toUpperCase()) : 'Unknown',
        color: '#3F4A66',
        bg: '#E6E9F2',
    };

const clamp = (n: number) => Math.min(100, Math.max(0, Number(n) || 0));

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

const Progress: React.FC<{ label: string; value: string; percent: number }> = ({
    label,
    value,
    percent,
}) => (
    <View style={styles.progressItem}>
        <View style={styles.progressTop}>
            <Text style={styles.progressLabel}>{label}</Text>
            <Text style={styles.progressValue}>{value}</Text>
        </View>
        <View style={styles.track}>
            <View style={[styles.fill, { width: `${clamp(percent)}%` }]} />
        </View>
    </View>
);

const VenueCard: React.FC<{ venue: any; onPress: () => void }> = ({ venue, onPress }) => {
    const images: any[] = venue?.images ?? [];
    const cover = (images.find(i => i?.isFeatured) ?? images[0])?.url as string | undefined;
    const place = [venue?.location?.area, venue?.location?.city].filter(Boolean).join(', ');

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
                {!!place && (
                    <View style={styles.venueMeta}>
                        <MapPin size={12} color={colors.textMuted} strokeWidth={2} />
                        <Text style={styles.venueMetaText} numberOfLines={1}>
                            {place}
                        </Text>
                    </View>
                )}
                <View style={styles.venueFooter}>
                    <Text style={styles.venueMetaText}>{venue?.totalBookings ?? 0} bookings</Text>
                    <Text style={styles.venuePrice}>{formatINR(venue?.totalEarnings)}</Text>
                </View>
                <Text style={styles.venueMetaText}>Listed {formatDate(venue?.createdAt)}</Text>
            </View>
        </Pressable>
    );
};

const RewardRow: React.FC<{ reward: any }> = ({ reward }) => (
    <View style={styles.rewardRow}>
        <View style={[styles.statIcon, { backgroundColor: '#DDF0DE' }]}>
            <Gift size={18} color="#2F7D32" strokeWidth={1.8} />
        </View>
        <View style={styles.rewardText}>
            <Text style={styles.rewardTitle} numberOfLines={2}>
                {reward?.description || 'Reward'}
            </Text>
            <Text style={styles.rewardSub}>{formatDate(reward?.createdAt)}</Text>
        </View>
        <View style={styles.rewardRight}>
            <Text style={styles.rewardAmount}>+{formatINR(reward?.amount)}</Text>
            <StatusChip status={reward?.status} />
        </View>
    </View>
);

const AmbassadorDashboardScreen = ({ navigation }: AmbassadorDashboardScreenProps) => {
    const insets = useSafeAreaInsets();
    const rootNav = navigation
        .getParent<NativeStackNavigationProp<AmbassadorDrawerParamList>>()
        .getParent<NativeStackNavigationProp<RootStackParamList>>();
    const { data: userData } = useGetMe();
    const {
        data: dashboardData,
        isLoading: loadingDashboard,
        isRefetching,
        refetch: refetchDashboard,
    } = useGetAmbassadorDashboard();

    const d = dashboardData?.data ?? dashboardData ?? {};
    const profile = d.profile;
    const stats = d.stats;
    const progress = d.progress;
    const challenges = d.challenges;
    const ps = d.profitShareStatus;
    const recentVenues: any[] = d.recentVenues ?? [];
    const recentRewards: any[] = d.recentRewards ?? [];

    const firstName =
        (userData?.profile?.personalInfo?.fullName ?? userData?.user?.name ?? '')
            .trim()
            .split(/\s+/)[0] || 'there';

    const openDrawer = () => navigation.getParent()?.dispatch(DrawerActions.openDrawer());
    const goDrawer = (route: string) => (navigation.getParent() as any)?.navigate(route);
    const goTab = (route: keyof AmbassadorTabParamList) => navigation.navigate(route as any);

    const dailyPct = challenges?.dailyTarget
        ? (challenges.todayVerifiedCount / challenges.dailyTarget) * 100
        : 0;
    const monthlyPct = challenges?.monthlyTarget
        ? (challenges.thisMonthVerifiedCount / challenges.monthlyTarget) * 100
        : 0;

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={openDrawer}
                onNotificationPress={() => rootNav.navigate('Notification')}
            />

            {loadingDashboard ? (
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
                    <Text style={styles.greeting}>Hello, {firstName} 👋</Text>
                    <Text style={styles.greetingSub}>
                        {[profile?.tierTitle, profile?.badge].filter(Boolean).join(' · ') ||
                            "Here's how you're doing"}
                    </Text>

                    <View style={styles.hero}>
                        <View style={styles.heroIcon}>
                            <Wallet size={20} color="#FFFFFF" strokeWidth={2.2} />
                        </View>
                        <View style={styles.heroText}>
                            <Text style={styles.heroLabel}>Wallet balance</Text>
                            <Text style={styles.heroValue} numberOfLines={1} adjustsFontSizeToFit>
                                {formatINR(profile?.walletBalance)}
                            </Text>
                        </View>
                        <View style={styles.heroRight}>
                            <Text style={styles.heroLabel}>Total earned</Text>
                            <Text style={styles.heroSmall}>
                                {formatINR(stats?.totalEarnings ?? profile?.totalEarnings)}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.grid}>
                        <StatCard
                            Icon={Send}
                            label="Submitted"
                            value={stats?.totalSubmitted ?? 0}
                            color="#1F62B8"
                            bg="#DCE9F9"
                            onPress={() => goTab('MyListedVenue')}
                        />
                        <StatCard
                            Icon={CheckCircle2}
                            label="Approved"
                            value={stats?.approvedCount ?? 0}
                            color="#2F7D32"
                            bg="#DDF0DE"
                            onPress={() => goTab('MyListedVenue')}
                        />
                        <StatCard
                            Icon={Clock}
                            label="Pending"
                            value={stats?.pendingCount ?? 0}
                            color="#B7791F"
                            bg="#FBEBC8"
                            onPress={() => goTab('MyListedVenue')}
                        />
                        <StatCard
                            Icon={XCircle}
                            label="Rejected"
                            value={stats?.rejectedCount ?? 0}
                            color="#E5383B"
                            bg="#FDE0E0"
                            onPress={() => goTab('MyListedVenue')}
                        />
                    </View>

                    <SectionHeader title="Quick actions" />
                    <View style={styles.quickRow}>
                        <QuickAction
                            Icon={CirclePlus}
                            label="List venue"
                            color={colors.primary}
                            bg="#FDE6CC"
                            onPress={() => goTab('ListNewVenue')}
                        />
                        <QuickAction
                            Icon={Building2}
                            label="My venues"
                            color="#2F7D32"
                            bg="#DDF0DE"
                            onPress={() => goTab('MyListedVenue')}
                        />
                        <QuickAction
                            Icon={CalendarCheck}
                            label="Bookings"
                            color="#1F62B8"
                            bg="#DCE9F9"
                            onPress={() => goTab('VenueBooking')}
                        />
                        <QuickAction
                            Icon={Trophy}
                            label="Challenges"
                            color="#B7791F"
                            bg="#FBEBC8"
                            onPress={() => goTab('Challenges')}
                        />
                    </View>

                    {!!progress && (
                        <>
                            <SectionHeader title="Your level" />
                            <View style={styles.card}>
                                <View style={styles.levelTop}>
                                    <View style={styles.levelBadge}>
                                        <Text style={styles.levelBadgeText}>
                                            {progress.currentLevel}
                                        </Text>
                                    </View>
                                    <View style={{ flex: 1, marginLeft: spacing.md }}>
                                        <Text style={styles.levelTitle}>{progress.tierTitle}</Text>
                                        <Text style={styles.levelSub}>
                                            {formatINR(progress.currentRate)} per verified venue
                                        </Text>
                                    </View>
                                </View>
                                <Progress
                                    label="Next level"
                                    value={`${progress.approvedCount ?? 0}/${
                                        progress.nextTierTarget ?? 0
                                    } venues`}
                                    percent={progress.progressPercentage}
                                />
                            </View>
                        </>
                    )}

                    {!!challenges && (
                        <>
                            <SectionHeader
                                title="Challenges"
                                actionLabel="View all"
                                onPress={() => goTab('Challenges')}
                            />
                            <View style={styles.card}>
                                <Progress
                                    label={`Daily target · ${formatINR(
                                        challenges.dailyBonusRate,
                                    )} bonus`}
                                    value={`${challenges.todayVerifiedCount ?? 0}/${
                                        challenges.dailyTarget ?? 0
                                    }`}
                                    percent={dailyPct}
                                />
                                <View style={{ height: spacing.md }} />
                                <Progress
                                    label="Monthly target"
                                    value={`${challenges.thisMonthVerifiedCount ?? 0}/${
                                        challenges.monthlyTarget ?? 0
                                    }`}
                                    percent={monthlyPct}
                                />
                                <Text style={styles.note}>
                                    Daily bonus earned today:{' '}
                                    {formatINR(challenges.dailyBonusEarned)}
                                </Text>
                            </View>
                        </>
                    )}

                    {!!ps && (
                        <>
                            <SectionHeader title="Profit share" />
                            <View style={styles.card}>
                                <View style={styles.levelTop}>
                                    <View
                                        style={[
                                            styles.lockIcon,
                                            {
                                                backgroundColor: ps.profitShareUnlocked
                                                    ? '#DDF0DE'
                                                    : '#FBEBC8',
                                            },
                                        ]}
                                    >
                                        {ps.profitShareUnlocked ? (
                                            <Unlock size={18} color="#2F7D32" strokeWidth={2} />
                                        ) : (
                                            <Lock size={18} color="#B7791F" strokeWidth={2} />
                                        )}
                                    </View>
                                    <View style={{ flex: 1, marginLeft: spacing.md }}>
                                        <Text style={styles.levelTitle}>
                                            {ps.profitShareUnlocked ? 'Unlocked' : 'Locked'}
                                            {ps.profitShareUnlocked && ps.daysRemaining
                                                ? ` · ${ps.daysRemaining} days left`
                                                : ''}
                                        </Text>
                                        <Text style={styles.levelSub} numberOfLines={3}>
                                            {ps.ruleTitle}
                                        </Text>
                                    </View>
                                </View>
                                <View style={{ height: spacing.md }} />
                                <Progress
                                    label="Streak days"
                                    value={`${ps.streakDaysCompleted ?? 0}/${ps.streakTarget ?? 0}`}
                                    percent={ps.streakProgressPercentage}
                                />
                                <View style={{ height: spacing.md }} />
                                <Progress
                                    label="Streak venues"
                                    value={`${ps.totalStreakVenues ?? 0}/${
                                        ps.totalVenuesTarget ?? 0
                                    }`}
                                    percent={ps.venuesProgressPercentage}
                                />
                                {!!ps.ruleText && <Text style={styles.note}>{ps.ruleText}</Text>}
                            </View>
                        </>
                    )}

                    <SectionHeader title="Earnings breakdown" />
                    <View style={styles.card}>
                        {[
                            ['Instant listing', stats?.instantListingEarnings],
                            ['Challenge bonus', stats?.challengeBonusEarnings],
                            ['Booking share', stats?.bookingShareEarnings],
                        ].map(([label, value], i) => (
                            <View
                                key={label as string}
                                style={[styles.breakRow, i > 0 && styles.breakBorder]}
                            >
                                <Text style={styles.breakLabel}>{label}</Text>
                                <Text style={styles.breakValue}>{formatINR(value as number)}</Text>
                            </View>
                        ))}
                    </View>

                    <SectionHeader
                        title="Recent venues"
                        actionLabel={recentVenues.length ? 'View all' : undefined}
                        onPress={() => goTab('MyListedVenue')}
                    />
                    {recentVenues.length ? (
                        recentVenues.map(v => (
                            <VenueCard
                                key={v._id}
                                venue={v}
                                onPress={() => goTab('MyListedVenue')}
                            />
                        ))
                    ) : (
                        <View style={styles.empty}>
                            <Building2 size={26} color={colors.textMuted} strokeWidth={1.5} />
                            <Text style={styles.emptyTitle}>No venues yet</Text>
                            <Text style={styles.emptySub}>
                                List your first venue to start earning.
                            </Text>
                        </View>
                    )}

                    <SectionHeader
                        title="Recent rewards"
                        actionLabel={recentRewards.length ? 'View all' : undefined}
                        onPress={() => goDrawer('EarningWallet')}
                    />
                    {recentRewards.length ? (
                        <View style={styles.listCard}>
                            {recentRewards.map((r, i) => (
                                <View key={r?._id ?? i}>
                                    <RewardRow reward={r} />
                                    {i < recentRewards.length - 1 && (
                                        <View style={styles.divider} />
                                    )}
                                </View>
                            ))}
                        </View>
                    ) : (
                        <View style={styles.empty}>
                            <Gift size={26} color={colors.textMuted} strokeWidth={1.5} />
                            <Text style={styles.emptyTitle}>No rewards yet</Text>
                            <Text style={styles.emptySub}>
                                Rewards for verified venues will show up here.
                            </Text>
                        </View>
                    )}
                </ScrollView>
            )}
        </View>
    );
};

export default AmbassadorDashboardScreen;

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
    greetingSub: { ...typography.body, fontSize: 13, color: colors.textSecondary, marginTop: 2 },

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
    heroRight: { alignItems: 'flex-end' },
    heroLabel: { ...typography.caption, fontSize: 12, color: colors.textSecondary },
    heroValue: { fontSize: 24, fontWeight: '700', color: colors.textPrimary, marginTop: 1 },
    heroSmall: { fontSize: 15, fontWeight: '700', color: colors.textPrimary, marginTop: 1 },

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

    card: { padding: spacing.md, borderRadius: radius.lg, backgroundColor: '#FFFFFF', ...shadow() },
    levelTop: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
    levelBadge: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: radius.md,
        backgroundColor: colors.primary,
    },
    levelBadgeText: { fontSize: 14, fontWeight: '700', color: colors.textOnPrimary },
    levelTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
    levelSub: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 1 },
    lockIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    note: {
        ...typography.caption,
        fontSize: 11.5,
        color: colors.textSecondary,
        marginTop: spacing.md,
    },

    progressItem: { gap: 6 },
    progressTop: { flexDirection: 'row', justifyContent: 'space-between' },
    progressLabel: { ...typography.caption, fontSize: 12, color: colors.textSecondary },
    progressValue: { fontSize: 12, fontWeight: '700', color: colors.textPrimary },
    track: { height: 5, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
    fill: { height: 5, borderRadius: 3, backgroundColor: colors.primary },

    breakRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: spacing.sm,
    },
    breakBorder: { borderTopWidth: 1, borderTopColor: colors.border },
    breakLabel: { ...typography.body, fontSize: 13, color: colors.textSecondary },
    breakValue: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },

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
    venueMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
    venueMetaText: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 2 },
    venueFooter: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 2,
    },
    venuePrice: { fontSize: 13, fontWeight: '700', color: colors.primary },

    chip: { paddingVertical: 2, paddingHorizontal: 8, borderRadius: radius.pill },
    chipText: { fontSize: 10.5, fontWeight: '700' },

    listCard: {
        paddingHorizontal: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    rewardRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
    rewardText: { flex: 1, marginLeft: spacing.md, marginRight: spacing.sm },
    rewardTitle: { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
    rewardSub: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 1 },
    rewardRight: { alignItems: 'flex-end', gap: 4 },
    rewardAmount: { fontSize: 14, fontWeight: '700', color: '#2F7D32' },
    divider: { height: 1, backgroundColor: colors.border, marginLeft: 36 + spacing.md },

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
