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
import { Check, Crown, Sparkles } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { VenueDrawerParamList } from '@/types/VenueDrawerParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useGetPlans, useGetSubscriptionStatus } from './subscription.hook';

type SubscriptionScreenProps = DrawerScreenProps<VenueDrawerParamList, 'SubscriptionPlan'>;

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

const inr = (v: number) => {
    const s = Math.round(Number(v) || 0).toString();
    const rest = s.slice(0, -3);
    return `₹${rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},` : ''}${s.slice(-3)}`;
};

const fmtDate = (v?: string) => {
    const d = v ? new Date(v) : null;
    return d && !isNaN(d.getTime())
        ? d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
        : '';
};

const fmtLimit = (v: number | null | undefined) => (v == null ? 'Unlimited' : String(v));

const Usage: React.FC<{ label: string; used: number; limit?: number | null }> = ({
    label,
    used,
    limit,
}) => {
    const unlimited = limit == null;
    const pct = unlimited || !limit ? 0 : Math.min(100, (used / limit) * 100);
    return (
        <View style={styles.usageItem}>
            <View style={styles.usageTop}>
                <Text style={styles.usageLabel}>{label}</Text>
                <Text style={styles.usageValue}>
                    {used}/{unlimited ? '∞' : limit}
                </Text>
            </View>
            <View style={styles.track}>
                <View
                    style={[
                        styles.fill,
                        {
                            width: `${pct}%`,
                            backgroundColor: pct >= 100 ? colors.danger : colors.primary,
                        },
                    ]}
                />
            </View>
        </View>
    );
};

const SubscriptionScreen = ({ navigation }: SubscriptionScreenProps) => {
    const insets = useSafeAreaInsets();
    const [annual, setAnnual] = useState(false);
    const {
        data: statusData,
        isLoading: statusLoading,
        isRefetching: statusRefetching,
        refetch: refetchStatus,
    } = useGetSubscriptionStatus();
    const {
        data: plansData,
        isLoading: plansLoading,
        isRefetching: plansRefetching,
        refetch: refetchPlans,
    } = useGetPlans();

    const sub = statusData?.subscription;
    const usage = statusData?.usage;
    const limits = statusData?.limits;
    const plans: any[] = (plansData?.plans ?? []).filter((p: any) => p.isActive !== false);
    const currentId = sub?.plan;
    const days = Number(sub?.daysRemaining ?? 0);
    const expiring = !sub?.isFree && days <= 3;

    const onRefresh = () => {
        refetchStatus();
        refetchPlans();
    };

    const priceOf = (p: any) => {
        if (p.id === 'custom')
            return { main: `₹${p.perVenueMonthlyPrice}`, per: '/venue/month', old: '' };
        if (p.id === 'starter') return { main: '₹0', per: 'forever', old: '' };
        if (p.id === 'business')
            return annual
                ? { main: inr(p.annualPrice), per: '/year', old: inr(p.regularAnnualPrice) }
                : { main: inr(p.price), per: '/month', old: inr(p.regularMonthlyPrice) };
        return annual
            ? { main: inr(p.annualPrice), per: '/year', old: inr(p.regularAnnualPrice) }
            : { main: inr(p.price), per: '/month', old: inr(p.regularMonthlyPrice) };
    };

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => console.log('pending')}
            />

            {statusLoading || plansLoading ? (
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
                            refreshing={!!(statusRefetching || plansRefetching)}
                            onRefresh={onRefresh}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                >
                    <Text style={styles.title}>Subscription</Text>
                    <Text style={styles.subtitle}>Manage your plan and usage</Text>

                    {sub && (
                        <View style={styles.hero}>
                            <View style={styles.heroTop}>
                                <View style={styles.heroIcon}>
                                    <Crown size={20} color="#FFFFFF" strokeWidth={2.2} />
                                </View>
                                <View style={styles.heroText}>
                                    <Text style={styles.heroLabel}>Current plan</Text>
                                    <Text style={styles.heroValue}>
                                        {sub.details?.name ?? sub.plan}
                                    </Text>
                                </View>
                                <View
                                    style={[
                                        styles.chip,
                                        {
                                            backgroundColor:
                                                sub.status === 'active' ? '#DDF0DE' : '#FDE0E0',
                                        },
                                    ]}
                                >
                                    <Text
                                        style={[
                                            styles.chipText,
                                            {
                                                color:
                                                    sub.status === 'active' ? '#2F7D32' : '#E5383B',
                                            },
                                        ]}
                                    >
                                        {String(sub.status).replace(/^./, (c: string) =>
                                            c.toUpperCase(),
                                        )}
                                    </Text>
                                </View>
                            </View>
                            {!sub.isFree && (
                                <Text
                                    style={[styles.heroSub, expiring && { color: colors.danger }]}
                                >
                                    {days > 0
                                        ? `${days} day${
                                              days > 1 ? 's' : ''
                                          } left · Expires ${fmtDate(sub.expiryDate)}`
                                        : `Expires ${fmtDate(sub.expiryDate)}`}
                                </Text>
                            )}
                        </View>
                    )}

                    {usage && (
                        <>
                            <Text style={styles.sectionTitle}>Your usage</Text>
                            <View style={styles.card}>
                                <Usage
                                    label="Venues"
                                    used={usage.venuesCount}
                                    limit={usage.maxVenues}
                                />
                                <Usage
                                    label="Online bookings / month"
                                    used={usage.monthlyOnlineBookingsUsed}
                                    limit={usage.monthlyOnlineBookingsLimit}
                                />
                                <Usage
                                    label="Offline bookings / month"
                                    used={usage.monthlyOfflineBookingsUsed}
                                    limit={usage.monthlyOfflineBookingsLimit}
                                />
                                <Usage
                                    label="Photos per venue"
                                    used={usage.photosUsed}
                                    limit={usage.photosPerVenueLimit ?? limits?.photosPerVenue}
                                />
                                <Usage
                                    label="Videos per venue"
                                    used={usage.videosUsed}
                                    limit={usage.videosPerVenueLimit ?? limits?.videosPerVenue}
                                />
                            </View>
                        </>
                    )}

                    <Text style={styles.sectionTitle}>Choose a plan</Text>
                    <View style={styles.toggle}>
                        {[false, true].map(a => (
                            <Pressable
                                key={String(a)}
                                onPress={() => setAnnual(a)}
                                style={[styles.toggleBtn, annual === a && styles.toggleActive]}
                            >
                                <Text
                                    style={[
                                        styles.toggleText,
                                        annual === a && styles.toggleTextActive,
                                    ]}
                                >
                                    {a ? 'Yearly' : 'Monthly'}
                                </Text>
                            </Pressable>
                        ))}
                    </View>

                    {plans.map(p => {
                        const isCurrent = p.id === currentId;
                        const recommended = p.id === 'pro';
                        const pr = priceOf(p);
                        const l = p.limits ?? {};
                        return (
                            <View
                                key={p.id}
                                style={[
                                    styles.planCard,
                                    (isCurrent || recommended) && { borderColor: colors.primary },
                                ]}
                            >
                                <View style={styles.planTop}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.planName}>{p.name}</Text>
                                        <Text style={styles.planSub} numberOfLines={2}>
                                            {p.subtitle}
                                        </Text>
                                    </View>
                                    {(isCurrent || p.badge) && (
                                        <View
                                            style={[
                                                styles.chip,
                                                {
                                                    backgroundColor: isCurrent
                                                        ? '#DDF0DE'
                                                        : colors.primaryLight,
                                                },
                                            ]}
                                        >
                                            {!isCurrent && recommended && (
                                                <Sparkles
                                                    size={10}
                                                    color={colors.primary}
                                                    strokeWidth={2.4}
                                                />
                                            )}
                                            <Text
                                                style={[
                                                    styles.chipText,
                                                    {
                                                        color: isCurrent
                                                            ? '#2F7D32'
                                                            : colors.primaryDark,
                                                    },
                                                ]}
                                            >
                                                {isCurrent ? 'Current' : p.badge}
                                            </Text>
                                        </View>
                                    )}
                                </View>

                                <View style={styles.priceRow}>
                                    <Text style={styles.price}>{pr.main}</Text>
                                    <Text style={styles.per}>{pr.per}</Text>
                                    {!!pr.old && <Text style={styles.old}>{pr.old}</Text>}
                                </View>

                                <View style={styles.limitRow}>
                                    <View style={styles.limitBox}>
                                        <Text style={styles.limitValue}>
                                            {fmtLimit(l.maxVenues)}
                                        </Text>
                                        <Text style={styles.limitLabel}>Venues</Text>
                                    </View>
                                    <View style={styles.limitBox}>
                                        <Text style={styles.limitValue}>
                                            {fmtLimit(l.photosPerVenue)}
                                        </Text>
                                        <Text style={styles.limitLabel}>Photos</Text>
                                    </View>
                                    <View style={styles.limitBox}>
                                        <Text style={styles.limitValue}>
                                            {fmtLimit(l.videosPerVenue)}
                                        </Text>
                                        <Text style={styles.limitLabel}>Videos</Text>
                                    </View>
                                </View>

                                {(p.features as string[]).slice(0, 8).map(f => (
                                    <View key={f} style={styles.featureRow}>
                                        <View style={styles.tick}>
                                            <Check size={11} color="#2F7D32" strokeWidth={3} />
                                        </View>
                                        <Text style={styles.featureText}>{f}</Text>
                                    </View>
                                ))}

                                <Pressable
                                    disabled={isCurrent && !expiring}
                                    onPress={() =>
                                        console.log(
                                            'select plan',
                                            p.id,
                                            annual ? 'annual' : 'monthly',
                                        )
                                    }
                                    style={({ pressed }) => [
                                        styles.cta,
                                        isCurrent && !expiring && styles.ctaDisabled,
                                        pressed && { backgroundColor: colors.primaryDark },
                                    ]}
                                >
                                    <Text
                                        style={[
                                            styles.ctaText,
                                            isCurrent && !expiring && { color: colors.textMuted },
                                        ]}
                                    >
                                        {isCurrent
                                            ? expiring
                                                ? 'Renew plan'
                                                : 'Active plan'
                                            : p.id === 'custom'
                                            ? 'Contact sales'
                                            : p.id === 'starter'
                                            ? 'Downgrade'
                                            : 'Upgrade'}
                                    </Text>
                                </Pressable>
                            </View>
                        );
                    })}
                </ScrollView>
            )}
        </View>
    );
};

export default SubscriptionScreen;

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
        marginTop: spacing.md,
        padding: spacing.md,
        borderRadius: 20,
        backgroundColor: colors.primaryLight,
    },
    heroTop: { flexDirection: 'row', alignItems: 'center' },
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
    heroValue: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginTop: 1 },
    heroSub: {
        ...typography.caption,
        fontSize: 12,
        color: colors.textSecondary,
        marginTop: spacing.sm,
    },

    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.textPrimary,
        marginTop: spacing.lg,
        marginBottom: spacing.sm,
    },

    card: {
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        gap: spacing.md,
        ...shadow(),
    },
    usageItem: { gap: 6 },
    usageTop: { flexDirection: 'row', justifyContent: 'space-between' },
    usageLabel: { ...typography.caption, fontSize: 12, color: colors.textSecondary },
    usageValue: { fontSize: 12, fontWeight: '700', color: colors.textPrimary },
    track: { height: 5, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
    fill: { height: 5, borderRadius: 3 },

    toggle: {
        flexDirection: 'row',
        padding: 3,
        borderRadius: radius.pill,
        backgroundColor: colors.border,
        marginBottom: spacing.md,
    },
    toggleBtn: { flex: 1, paddingVertical: 8, borderRadius: radius.pill, alignItems: 'center' },
    toggleActive: { backgroundColor: '#FFFFFF', ...shadow(0.06, 4) },
    toggleText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
    toggleTextActive: { color: colors.textPrimary },

    planCard: {
        padding: spacing.md,
        marginBottom: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        borderWidth: 1.5,
        borderColor: 'transparent',
        ...shadow(),
    },
    planTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
    planName: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    planSub: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 2 },

    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        paddingVertical: 2,
        paddingHorizontal: 8,
        borderRadius: radius.pill,
    },
    chipText: { fontSize: 10.5, fontWeight: '700' },

    priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4, marginTop: spacing.md },
    price: { fontSize: 26, fontWeight: '700', color: colors.textPrimary },
    per: { ...typography.caption, fontSize: 12, color: colors.textMuted },
    old: {
        ...typography.caption,
        fontSize: 12,
        color: colors.textMuted,
        textDecorationLine: 'line-through',
        marginLeft: 4,
    },

    limitRow: { flexDirection: 'row', gap: spacing.sm, marginVertical: spacing.md },
    limitBox: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: spacing.sm,
        borderRadius: radius.md,
        backgroundColor: colors.primarySoft,
    },
    limitValue: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    limitLabel: { ...typography.caption, fontSize: 11, color: colors.textMuted },

    featureRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: 6 },
    tick: {
        width: 18,
        height: 18,
        borderRadius: 9,
        backgroundColor: '#DDF0DE',
        alignItems: 'center',
        justifyContent: 'center',
    },
    featureText: { flex: 1, ...typography.body, fontSize: 13, color: colors.textPrimary },

    cta: {
        marginTop: spacing.md,
        paddingVertical: 12,
        borderRadius: radius.pill,
        alignItems: 'center',
        backgroundColor: colors.primary,
    },
    ctaDisabled: { backgroundColor: colors.border },
    ctaText: { fontSize: 14, fontWeight: '700', color: colors.textOnPrimary },
});
