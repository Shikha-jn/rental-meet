import React from 'react';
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
import { NativeBottomTabScreenProps } from '@react-navigation/bottom-tabs/unstable';
import {
    CalendarDays,
    CalendarRange,
    Check,
    CirclePlus,
    Flame,
    Lock,
    LucideIcon,
    Target,
    Trophy,
    Unlock,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { AmbassadorTabParamList } from '@/types/AmbassadorTabParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useGetAmbassadorDashboard } from '@/features/dashboard/dashboard.hook';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AmbassadorDrawerParamList } from '@/types/AmbassadorDrawerParamList';
import { RootStackParamList } from '@/types/RootStackParamList';

type AmbassadorChallengesScreenProps = NativeBottomTabScreenProps<
    AmbassadorTabParamList,
    'Challenges'
>;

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

const formatDate = (value?: string | null) => {
    if (!value) return '';
    const d = new Date(value);
    return isNaN(d.getTime())
        ? ''
        : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const pct = (value: number, target: number) =>
    target ? Math.min(100, Math.max(0, (value / target) * 100)) : 0;

const Bar: React.FC<{ percent: number; color?: string }> = ({
    percent,
    color = colors.primary,
}) => (
    <View style={styles.track}>
        <View style={[styles.fill, { width: `${percent}%`, backgroundColor: color }]} />
    </View>
);

const ChallengeCard: React.FC<{
    Icon: LucideIcon;
    title: string;
    subtitle: string;
    value: number;
    target: number;
    color: string;
    bg: string;
    footer?: string;
}> = ({ Icon, title, subtitle, value, target, color, bg, footer }) => {
    const done = target > 0 && value >= target;
    return (
        <View style={styles.card}>
            <View style={styles.cardTop}>
                <View style={[styles.icon, { backgroundColor: bg }]}>
                    <Icon size={20} color={color} strokeWidth={1.9} />
                </View>
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                    <Text style={styles.cardTitle}>{title}</Text>
                    <Text style={styles.cardSub}>{subtitle}</Text>
                </View>
                {done && (
                    <View style={[styles.chip, { backgroundColor: '#DDF0DE' }]}>
                        <Text style={[styles.chipText, { color: '#2F7D32' }]}>Completed</Text>
                    </View>
                )}
            </View>
            <View style={styles.progressTop}>
                <Text style={styles.progressBig}>
                    {value}
                    <Text style={styles.progressTarget}> / {target} venues</Text>
                </Text>
                <Text style={styles.progressPct}>{Math.round(pct(value, target))}%</Text>
            </View>
            <Bar percent={pct(value, target)} color={color} />
            {!!footer && <Text style={styles.footer}>{footer}</Text>}
        </View>
    );
};

const AmbassadorChallengesScreen = ({ navigation }: AmbassadorChallengesScreenProps) => {
    const insets = useSafeAreaInsets();
    const rootNav = navigation
        .getParent<NativeStackNavigationProp<AmbassadorDrawerParamList>>()
        .getParent<NativeStackNavigationProp<RootStackParamList>>();
    const {
        data: challengesData,
        isLoading: loadingChallenges,
        isRefetching,
        refetch: refetchChallenges,
    } = useGetAmbassadorDashboard();

    const d = challengesData?.data ?? challengesData ?? {};
    const c = d.challenges ?? {};
    const ps = d.profitShareStatus;
    const progress = d.progress;
    const stats = d.stats;

    const streakTarget = Number(ps?.streakTarget ?? 7);
    const streakDone = Number(ps?.streakDaysCompleted ?? 0);

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => rootNav.navigate('Notification')}
            />

            {loadingChallenges ? (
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
                            onRefresh={() => refetchChallenges()}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                >
                    <Text style={styles.title}>Challenges</Text>
                    <Text style={styles.subtitle}>List and verify venues to earn bonuses</Text>

                    <View style={styles.hero}>
                        <View style={styles.heroIcon}>
                            <Trophy size={20} color="#FFFFFF" strokeWidth={2.2} />
                        </View>
                        <View style={styles.heroText}>
                            <Text style={styles.heroLabel}>Today's verified venues</Text>
                            <Text style={styles.heroValue}>
                                {c.todayVerifiedCount ?? 0}
                                <Text style={styles.heroTarget}> / {c.dailyTarget ?? 0}</Text>
                            </Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                            <Text style={styles.heroLabel}>Bonus earned</Text>
                            <Text style={styles.heroSmall}>{formatINR(c.dailyBonusEarned)}</Text>
                        </View>
                    </View>

                    <Text style={styles.sectionTitle}>Active challenges</Text>
                    <ChallengeCard
                        Icon={CalendarDays}
                        title="Daily challenge"
                        subtitle={`Verify ${c.dailyTarget ?? 0} venues today · ${formatINR(
                            c.dailyBonusRate,
                        )} bonus`}
                        value={Number(c.todayVerifiedCount ?? 0)}
                        target={Number(c.dailyTarget ?? 0)}
                        color={colors.primary}
                        bg="#FDE6CC"
                        footer={`Bonus earned today: ${formatINR(c.dailyBonusEarned)}`}
                    />
                    <ChallengeCard
                        Icon={CalendarRange}
                        title="Monthly challenge"
                        subtitle={`Verify ${c.monthlyTarget ?? 0} venues this month`}
                        value={Number(c.thisMonthVerifiedCount ?? 0)}
                        target={Number(c.monthlyTarget ?? 0)}
                        color="#1F62B8"
                        bg="#DCE9F9"
                    />

                    {!!ps && (
                        <>
                            <Text style={styles.sectionTitle}>Power streak</Text>
                            <View style={styles.card}>
                                <View style={styles.cardTop}>
                                    <View
                                        style={[
                                            styles.icon,
                                            {
                                                backgroundColor: ps.profitShareUnlocked
                                                    ? '#DDF0DE'
                                                    : '#FBEBC8',
                                            },
                                        ]}
                                    >
                                        {ps.profitShareUnlocked ? (
                                            <Unlock size={20} color="#2F7D32" strokeWidth={1.9} />
                                        ) : (
                                            <Lock size={20} color="#B7791F" strokeWidth={1.9} />
                                        )}
                                    </View>
                                    <View style={{ flex: 1, marginLeft: spacing.md }}>
                                        <Text style={styles.cardTitle}>
                                            25% profit share{' '}
                                            {ps.profitShareUnlocked ? 'unlocked' : 'locked'}
                                        </Text>
                                        <Text style={styles.cardSub}>
                                            {ps.profitShareUnlocked
                                                ? `${
                                                      ps.daysRemaining
                                                  } days left · till ${formatDate(
                                                      ps.profitShareExpiresAt,
                                                  )}`
                                                : `${
                                                      ps.streakDaysRemaining ?? streakTarget
                                                  } days to go`}
                                        </Text>
                                    </View>
                                </View>

                                <View style={styles.dots}>
                                    {Array.from({ length: streakTarget }).map((_, i) => {
                                        const on = i < streakDone;
                                        return (
                                            <View key={i} style={[styles.dot, on && styles.dotOn]}>
                                                {on ? (
                                                    <Check
                                                        size={14}
                                                        color="#FFFFFF"
                                                        strokeWidth={3}
                                                    />
                                                ) : (
                                                    <Text style={styles.dotText}>{i + 1}</Text>
                                                )}
                                            </View>
                                        );
                                    })}
                                </View>

                                <View style={styles.progressTop}>
                                    <Text style={styles.progressLabel}>
                                        <Flame size={12} color={colors.primary} /> Streak days
                                    </Text>
                                    <Text style={styles.progressPct}>
                                        {streakDone}/{streakTarget}
                                    </Text>
                                </View>
                                <Bar
                                    percent={Number(
                                        ps.streakProgressPercentage ??
                                            pct(streakDone, streakTarget),
                                    )}
                                />

                                <View style={[styles.progressTop, { marginTop: spacing.md }]}>
                                    <Text style={styles.progressLabel}>
                                        <Target size={12} color={colors.primary} /> Streak venues
                                    </Text>
                                    <Text style={styles.progressPct}>
                                        {ps.totalStreakVenues ?? 0}/{ps.totalVenuesTarget ?? 0}
                                    </Text>
                                </View>
                                <Bar percent={Number(ps.venuesProgressPercentage ?? 0)} />

                                {!!ps.ruleTitle && (
                                    <Text style={styles.ruleTitle}>{ps.ruleTitle}</Text>
                                )}
                                {!!ps.ruleText && <Text style={styles.footer}>{ps.ruleText}</Text>}
                            </View>
                        </>
                    )}

                    {!!progress && (
                        <>
                            <Text style={styles.sectionTitle}>Level progress</Text>
                            <View style={styles.card}>
                                <View style={styles.cardTop}>
                                    <View style={styles.levelBadge}>
                                        <Text style={styles.levelBadgeText}>
                                            {progress.currentLevel}
                                        </Text>
                                    </View>
                                    <View style={{ flex: 1, marginLeft: spacing.md }}>
                                        <Text style={styles.cardTitle}>{progress.tierTitle}</Text>
                                        <Text style={styles.cardSub}>
                                            {formatINR(progress.currentRate)} per verified venue
                                        </Text>
                                    </View>
                                </View>
                                <View style={styles.progressTop}>
                                    <Text style={styles.progressLabel}>Next level</Text>
                                    <Text style={styles.progressPct}>
                                        {progress.approvedCount ?? stats?.approvedCount ?? 0}/
                                        {progress.nextTierTarget ?? 0}
                                    </Text>
                                </View>
                                <Bar percent={Number(progress.progressPercentage ?? 0)} />
                            </View>
                        </>
                    )}

                    <Pressable
                        onPress={() => navigation.navigate('ListNewVenue')}
                        style={({ pressed }) => [
                            styles.cta,
                            pressed && { backgroundColor: colors.primaryDark },
                        ]}
                    >
                        <CirclePlus size={18} color="#FFFFFF" strokeWidth={2.2} />
                        <Text style={styles.ctaText}>List a new venue</Text>
                    </Pressable>
                </ScrollView>
            )}
        </View>
    );
};

export default AmbassadorChallengesScreen;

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
    heroTarget: { fontSize: 15, fontWeight: '600', color: colors.textMuted },
    heroSmall: { fontSize: 15, fontWeight: '700', color: colors.textPrimary, marginTop: 1 },

    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.textPrimary,
        marginTop: spacing.lg,
        marginBottom: spacing.sm,
    },

    card: {
        marginBottom: spacing.sm,
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    cardTop: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
    icon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
    cardSub: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 1 },

    chip: { paddingVertical: 2, paddingHorizontal: 8, borderRadius: radius.pill },
    chipText: { fontSize: 10.5, fontWeight: '700' },

    progressTop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 6,
    },
    progressBig: { fontSize: 20, fontWeight: '700', color: colors.textPrimary },
    progressTarget: { fontSize: 12, fontWeight: '500', color: colors.textMuted },
    progressPct: { fontSize: 12, fontWeight: '700', color: colors.textPrimary },
    progressLabel: { ...typography.caption, fontSize: 12, color: colors.textSecondary },
    track: { height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
    fill: { height: 6, borderRadius: 3 },
    footer: {
        ...typography.caption,
        fontSize: 11.5,
        color: colors.textSecondary,
        marginTop: spacing.sm,
    },

    dots: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: spacing.md },
    dot: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dotOn: { backgroundColor: colors.primary },
    dotText: { fontSize: 12, fontWeight: '700', color: colors.textMuted },

    ruleTitle: {
        fontSize: 12.5,
        fontWeight: '700',
        color: colors.textPrimary,
        marginTop: spacing.md,
    },

    levelBadge: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: radius.md,
        backgroundColor: colors.primary,
    },
    levelBadgeText: { fontSize: 14, fontWeight: '700', color: colors.textOnPrimary },

    cta: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        height: 46,
        marginTop: spacing.lg,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
    },
    ctaText: { ...typography.button, fontSize: 15, color: colors.textOnPrimary },
});
