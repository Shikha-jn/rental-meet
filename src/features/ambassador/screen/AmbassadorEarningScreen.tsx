import React, { useState } from 'react';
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
import { DrawerScreenProps } from '@react-navigation/drawer';
import {
    ArrowDownToLine,
    Banknote,
    CalendarCheck,
    Gift,
    Landmark,
    Lock,
    LucideIcon,
    Trophy,
    Unlock,
    Wallet,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { AmbassadorDrawerParamList } from '@/types/AmbassadorDrawerParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useGetAmbassadorEarnings, useGetAmbassadorPayouts } from '../ambassador.hook';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/types/RootStackParamList';
import RequestPayoutModal from '../model/RequestPayout';

type AmbassadorEarningScreenProps = DrawerScreenProps<AmbassadorDrawerParamList, 'EarningWallet'>;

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

const humanize = (v?: string) =>
    String(v ?? '')
        .replace(/_/g, ' ')
        .replace(/^./, c => c.toUpperCase());

const STATUS_STYLE: Record<string, { label: string; color: string; bg: string }> = {
    credited: { label: 'Credited', color: '#2F7D32', bg: '#DDF0DE' },
    completed: { label: 'Completed', color: '#2F7D32', bg: '#DDF0DE' },
    pending: { label: 'Pending', color: '#B7791F', bg: '#FBEBC8' },
    processing: { label: 'Processing', color: '#1F62B8', bg: '#DCE9F9' },
    failed: { label: 'Failed', color: '#E5383B', bg: '#FDE0E0' },
    rejected: { label: 'Rejected', color: '#E5383B', bg: '#FDE0E0' },
};

const statusStyle = (status?: string) =>
    STATUS_STYLE[String(status ?? '').toLowerCase()] ?? {
        label: humanize(status) || 'Unknown',
        color: '#3F4A66',
        bg: '#E6E9F2',
    };

const StatusChip: React.FC<{ status?: string }> = ({ status }) => {
    const s = statusStyle(status);
    return (
        <View style={[styles.chip, { backgroundColor: s.bg }]}>
            <Text style={[styles.chipText, { color: s.color }]}>{s.label}</Text>
        </View>
    );
};

const StatCard: React.FC<{
    Icon: LucideIcon;
    label: string;
    value: string;
    color: string;
    bg: string;
}> = ({ Icon, label, value, color, bg }) => (
    <View style={styles.statCard}>
        <View style={[styles.statIcon, { backgroundColor: bg }]}>
            <Icon size={16} color={color} strokeWidth={1.9} />
        </View>
        <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
            {value}
        </Text>
        <Text style={styles.statLabel} numberOfLines={2}>
            {label}
        </Text>
    </View>
);

const RewardRow: React.FC<{ reward: any }> = ({ reward }) => {
    const images: any[] = reward?.venue?.images ?? [];
    const cover = (images.find(i => i?.isFeatured) ?? images[0])?.url as string | undefined;
    return (
        <View style={styles.row}>
            {cover ? (
                <Image source={{ uri: cover }} style={styles.rowImage} />
            ) : (
                <View
                    style={[
                        styles.rowImage,
                        {
                            backgroundColor: '#DDF0DE',
                            alignItems: 'center',
                            justifyContent: 'center',
                        },
                    ]}
                >
                    <Gift size={18} color="#2F7D32" strokeWidth={1.8} />
                </View>
            )}
            <View style={styles.rowText}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                    {reward?.venue?.businessName || humanize(reward?.rewardType)}
                </Text>
                <Text style={styles.rowSub} numberOfLines={2}>
                    {reward?.description || humanize(reward?.rewardType)}
                </Text>
                <Text style={styles.rowSub}>
                    {[humanize(reward?.rewardType), formatDate(reward?.createdAt)]
                        .filter(Boolean)
                        .join(' · ')}
                </Text>
            </View>
            <View style={styles.rowRight}>
                <Text style={[styles.rowAmount, { color: '#2F7D32' }]}>
                    +{formatINR(reward?.amount)}
                </Text>
                <StatusChip status={reward?.status} />
            </View>
        </View>
    );
};

const PayoutRow: React.FC<{ payout: any }> = ({ payout }) => (
    <View style={styles.row}>
        <View
            style={[
                styles.rowImage,
                { backgroundColor: '#DCE9F9', alignItems: 'center', justifyContent: 'center' },
            ]}
        >
            <ArrowDownToLine size={18} color="#1F62B8" strokeWidth={1.8} />
        </View>
        <View style={styles.rowText}>
            <Text style={styles.rowTitle} numberOfLines={1}>
                {payout?.payoutNumber}
            </Text>
            <Text style={styles.rowSub}>
                {[payout?.payoutMethod, formatDate(payout?.processedAt ?? payout?.createdAt)]
                    .filter(Boolean)
                    .join(' · ')}
            </Text>
            {!!payout?.transactionReference && (
                <Text style={styles.rowSub}>Ref: {payout.transactionReference}</Text>
            )}
        </View>
        <View style={styles.rowRight}>
            <Text style={styles.rowAmount}>{formatINR(payout?.amount)}</Text>
            <StatusChip status={payout?.status} />
        </View>
    </View>
);

const AmbassadorEarningScreen = ({ navigation }: AmbassadorEarningScreenProps) => {
    const insets = useSafeAreaInsets();
    const rootNav = navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();
    const [tab, setTab] = useState<'rewards' | 'payouts'>('rewards');
    const [payoutModalVisible, setPayoutModalVisible] = useState(false);
    const {
        data: earnings,
        isLoading: loadingEarnings,
        isRefetching: refetchingEarnings,
        refetch: refetchEarnings,
    } = useGetAmbassadorEarnings();
    const {
        data: payouts,
        isLoading: loadingPayouts,
        isRefetching: refetchingPayouts,
        refetch: refetchPayouts,
    } = useGetAmbassadorPayouts();

    const e = earnings?.data ?? earnings ?? {};
    const breakdown = e.breakdown ?? {};
    const ps = e.profitShareStatus;
    const bank = e.bankDetails;
    const rewards: any[] = e.rewards ?? e.recentRewards ?? [];
    const payoutList: any[] = payouts?.payouts ?? [];

    const bankLine = [
        bank?.bankName,
        bank?.accountNumber && `A/C ${bank.accountNumber}`,
        bank?.ifscCode,
    ]
        .filter(Boolean)
        .join(' · ');

    const onRefresh = () => {
        refetchEarnings();
        refetchPayouts();
    };

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => rootNav.navigate('Notification')}
            />

            {loadingEarnings || loadingPayouts ? (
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
                            refreshing={!!(refetchingEarnings || refetchingPayouts)}
                            onRefresh={onRefresh}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                >
                    <Text style={styles.title}>Earnings</Text>
                    <Text style={styles.subtitle}>Your wallet, rewards and payouts</Text>

                    <View style={styles.hero}>
                        <View style={styles.heroIcon}>
                            <Wallet size={20} color="#FFFFFF" strokeWidth={2.2} />
                        </View>
                        <View style={styles.heroText}>
                            <Text style={styles.heroLabel}>Wallet balance</Text>
                            <Text style={styles.heroValue} numberOfLines={1} adjustsFontSizeToFit>
                                {formatINR(e.walletBalance)}
                            </Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                            <Text style={styles.heroLabel}>Total earned</Text>
                            <Text style={styles.heroSmall}>{formatINR(e.totalEarnings)}</Text>
                        </View>
                    </View>

                    <Pressable
                        onPress={() => setPayoutModalVisible(true)}
                        style={({ pressed }) => [
                            styles.payoutButton,
                            pressed && styles.payoutButtonPressed,
                        ]}
                    >
                        <View style={styles.payoutButtonIcon}>
                            <Banknote size={18} color="#FFFFFF" strokeWidth={2} />
                        </View>
                        <Text style={styles.payoutButtonText}>Request payout</Text>
                        <ArrowDownToLine
                            size={17}
                            color={colors.primary}
                            strokeWidth={2}
                            style={styles.payoutButtonArrow}
                        />
                    </Pressable>

                    <View style={styles.grid}>
                        <StatCard
                            Icon={Gift}
                            label="Listing rewards"
                            value={formatINR(
                                breakdown.listingRewards ?? e.summary?.instantListingEarnings,
                            )}
                            color="#2F7D32"
                            bg="#DDF0DE"
                        />
                        <StatCard
                            Icon={Trophy}
                            label="Challenge bonus"
                            value={formatINR(
                                breakdown.challengeBonuses ?? e.summary?.challengeBonusEarnings,
                            )}
                            color="#B7791F"
                            bg="#FBEBC8"
                        />
                        <StatCard
                            Icon={CalendarCheck}
                            label="Booking share"
                            value={formatINR(
                                breakdown.bookingShare ?? e.summary?.bookingShareEarnings,
                            )}
                            color="#1F62B8"
                            bg="#DCE9F9"
                        />
                    </View>

                    {!!ps && (
                        <View style={styles.banner}>
                            <View
                                style={[
                                    styles.bannerIcon,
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
                                <Text style={styles.bannerTitle}>
                                    Profit share {ps.profitShareUnlocked ? 'unlocked' : 'locked'}
                                </Text>
                                <Text style={styles.bannerSub}>
                                    {ps.profitShareUnlocked
                                        ? `${ps.daysRemaining} days remaining`
                                        : `Streak ${ps.streakDaysCompleted}/${ps.streakTarget} days · ${ps.totalStreakVenues}/${ps.totalVenuesTarget} venues`}
                                </Text>
                            </View>
                        </View>
                    )}

                    {!!bank && (
                        <>
                            <Text style={styles.sectionTitle}>Payout account</Text>
                            <View style={styles.card}>
                                <View style={styles.bankRow}>
                                    <View style={[styles.statIcon, { backgroundColor: '#E4DDF8' }]}>
                                        <Landmark size={18} color="#5B3FC4" strokeWidth={1.9} />
                                    </View>
                                    <View style={{ flex: 1, marginLeft: spacing.md }}>
                                        <Text style={styles.rowTitle}>
                                            {bank.accountHolderName || 'Account holder'}
                                        </Text>
                                        {!!bankLine && (
                                            <Text style={styles.rowSub}>{bankLine}</Text>
                                        )}
                                    </View>
                                </View>
                                {!!bank.upiId && (
                                    <View style={styles.upiRow}>
                                        <Banknote
                                            size={14}
                                            color={colors.primary}
                                            strokeWidth={2}
                                        />
                                        <Text style={styles.upiText}>UPI: {bank.upiId}</Text>
                                    </View>
                                )}
                            </View>
                        </>
                    )}

                    <View style={styles.toggle}>
                        {(['rewards', 'payouts'] as const).map(t => (
                            <Pressable
                                key={t}
                                onPress={() => setTab(t)}
                                style={[styles.toggleBtn, tab === t && styles.toggleActive]}
                            >
                                <Text
                                    style={[
                                        styles.toggleText,
                                        tab === t && styles.toggleTextActive,
                                    ]}
                                >
                                    {t === 'rewards'
                                        ? `Rewards · ${rewards.length}`
                                        : `Payouts · ${payouts?.count ?? payoutList.length}`}
                                </Text>
                            </Pressable>
                        ))}
                    </View>

                    {(tab === 'rewards' ? rewards : payoutList).length ? (
                        <View style={styles.listCard}>
                            {(tab === 'rewards' ? rewards : payoutList).map((item, i, arr) => (
                                <View key={item?._id ?? i}>
                                    {tab === 'rewards' ? (
                                        <RewardRow reward={item} />
                                    ) : (
                                        <PayoutRow payout={item} />
                                    )}
                                    {i < arr.length - 1 && <View style={styles.divider} />}
                                </View>
                            ))}
                        </View>
                    ) : (
                        <View style={styles.empty}>
                            {tab === 'rewards' ? (
                                <Gift size={26} color={colors.textMuted} strokeWidth={1.5} />
                            ) : (
                                <ArrowDownToLine
                                    size={26}
                                    color={colors.textMuted}
                                    strokeWidth={1.5}
                                />
                            )}
                            <Text style={styles.emptyTitle}>
                                {tab === 'rewards' ? 'No rewards yet' : 'No payouts yet'}
                            </Text>
                            <Text style={styles.emptySub}>
                                {tab === 'rewards'
                                    ? 'Rewards for verified venues will show up here.'
                                    : 'Your payout history will show up here.'}
                            </Text>
                        </View>
                    )}
                </ScrollView>
            )}

            <RequestPayoutModal
                visible={payoutModalVisible}
                onClose={() => {
                    setPayoutModalVisible(false);
                    refetchEarnings();
                    refetchPayouts();
                }}
                upiId={e.upiId ?? bank?.upiId}
                bankDetails={bank}
                walletBalance={Number(e.walletBalance ?? 0)}
            />
        </View>
    );
};

export default AmbassadorEarningScreen;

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
    heroSmall: { fontSize: 15, fontWeight: '700', color: colors.textPrimary, marginTop: 1 },

    payoutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.sm,
        padding: spacing.sm,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: colors.primaryLight,
        ...shadow(0.06, 6),
    },
    payoutButtonPressed: {
        backgroundColor: colors.primarySoft,
        transform: [{ scale: 0.995 }],
    },
    payoutButtonIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primary,
    },
    payoutButtonText: {
        flex: 1,
        marginLeft: spacing.md,
        fontSize: 14,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    payoutButtonArrow: {
        marginRight: spacing.xs,
    },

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
        fontSize: 17,
        fontWeight: '700',
        color: colors.textPrimary,
        marginTop: spacing.sm,
    },
    statLabel: { ...typography.caption, fontSize: 11, color: colors.textMuted, marginTop: 1 },

    banner: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.sm,
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    bannerIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    bannerTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
    bannerSub: { ...typography.caption, fontSize: 12, color: colors.textSecondary, marginTop: 1 },

    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.textPrimary,
        marginTop: spacing.lg,
        marginBottom: spacing.sm,
    },
    card: { padding: spacing.md, borderRadius: radius.lg, backgroundColor: '#FFFFFF', ...shadow() },
    bankRow: { flexDirection: 'row', alignItems: 'center' },
    upiRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: spacing.sm,
        paddingVertical: 8,
        paddingHorizontal: spacing.sm,
        borderRadius: radius.md,
        backgroundColor: colors.primarySoft,
    },
    upiText: { fontSize: 12.5, fontWeight: '600', color: colors.textPrimary },

    toggle: {
        flexDirection: 'row',
        padding: 3,
        marginTop: spacing.lg,
        marginBottom: spacing.md,
        borderRadius: radius.pill,
        backgroundColor: colors.border,
    },
    toggleBtn: { flex: 1, paddingVertical: 8, borderRadius: radius.pill, alignItems: 'center' },
    toggleActive: { backgroundColor: '#FFFFFF', ...shadow(0.06, 4) },
    toggleText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
    toggleTextActive: { color: colors.textPrimary },

    listCard: {
        paddingHorizontal: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
    rowImage: { width: 44, height: 44, borderRadius: radius.md },
    rowText: { flex: 1, marginLeft: spacing.md, marginRight: spacing.sm },
    rowTitle: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
    rowSub: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 1 },
    rowRight: { alignItems: 'flex-end', gap: 4 },
    rowAmount: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
    divider: { height: 1, backgroundColor: colors.border, marginLeft: 44 + spacing.md },

    chip: { paddingVertical: 2, paddingHorizontal: 8, borderRadius: radius.pill },
    chipText: { fontSize: 10.5, fontWeight: '700' },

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
