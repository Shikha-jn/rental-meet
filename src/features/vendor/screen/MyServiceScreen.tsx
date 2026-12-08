import React, { useCallback, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Image,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeBottomTabScreenProps } from '@react-navigation/bottom-tabs/unstable';
import { DrawerActions } from '@react-navigation/native';
import {
    BadgeCheck,
    Briefcase,
    CalendarCheck,
    MapPin,
    MessageSquare,
    Package,
    PauseCircle,
    Plus,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { VendorTabParamList } from '@/types/VendorTabParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useAlert } from '@/providers/AlertProvider';
import { useGetVendorServices } from '../vendor.hook';
import { useToast } from '@/providers/ToastProvider';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { VendorDrawerParamList } from '@/types/VendorDrawerParamList';
import { RootStackParamList } from '@/types/RootStackParamList';

type Props = NativeBottomTabScreenProps<VendorTabParamList, 'MyService'>;

const FILTERS = ['all', 'approved', 'pending', 'draft'] as const;
type Filter = (typeof FILTERS)[number];

const STATUS: Record<string, { fg: string; bg: string }> = {
    approved: { fg: '#15803D', bg: '#D9F2E1' },
    pending: { fg: '#B45309', bg: '#FDE6CC' },
    draft: { fg: '#3F4A66', bg: '#E6E9F2' },
    rejected: { fg: colors.danger, bg: '#FBE1E1' },
};

const cap = (s = '') => s.replace(/^./, c => c.toUpperCase());
const inr = (n = 0) => `₹${Number(n).toLocaleString('en-IN')}`;

const Metric: React.FC<{ Icon: any; value: number | string; label: string }> = ({
    Icon,
    value,
    label,
}) => (
    <View style={styles.metric}>
        <Icon size={14} color={colors.primary} strokeWidth={2} />
        <Text style={styles.metricValue}>{value}</Text>
        <Text style={styles.metricLabel}>{label}</Text>
    </View>
);

const MyServiceScreen = ({ navigation }: Props) => {
    const rootNav = navigation
        .getParent<NativeStackNavigationProp<VendorDrawerParamList>>()
        .getParent<NativeStackNavigationProp<RootStackParamList>>();
    const toast = useToast();
    const alert = useAlert();
    const [filter, setFilter] = useState<Filter>('all');
    const [refreshing, setRefreshing] = useState(false);

    const { data, isLoading, refetch } = useGetVendorServices();
    const services: any[] = data?.services ?? [];

    const counts = useMemo(() => {
        const c: Record<string, number> = { all: services.length };
        services.forEach(s => (c[s.status] = (c[s.status] ?? 0) + 1));
        return c;
    }, [services]);

    const list = filter === 'all' ? services : services.filter(s => s.status === filter);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await refetch();
        } finally {
            setRefreshing(false);
        }
    }, [refetch]);

    const renderItem = ({ item: s }: { item: any }) => {
        const st = STATUS[s.status] ?? STATUS.draft;
        return (
            <Pressable
                onPress={() => alert.info('Coming Soon', 'Service details screen')}
                style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
            >
                <View style={styles.top}>
                    {s.featuredImage ? (
                        <Image source={{ uri: s.featuredImage }} style={styles.img} />
                    ) : (
                        <View style={[styles.img, styles.imgFallback]}>
                            <Briefcase size={24} color={colors.primary} />
                        </View>
                    )}
                    <View style={styles.body}>
                        <View style={styles.titleRow}>
                            <Text style={styles.title} numberOfLines={1}>
                                {s.title}
                            </Text>
                            {s.isVerified && <BadgeCheck size={16} color={colors.success} />}
                        </View>
                        <Text style={styles.meta} numberOfLines={1}>
                            {s.category}
                            {s.experienceYears ? ` • ${s.experienceYears} yrs experience` : ''}
                        </Text>
                        <View style={styles.locRow}>
                            <MapPin size={12} color={colors.textMuted} />
                            <Text style={styles.meta} numberOfLines={1}>
                                {[s.city, s.state].filter(Boolean).join(', ')}
                            </Text>
                        </View>
                        <Text style={styles.price}>From {inr(s.startingPrice)}</Text>
                    </View>
                    <View style={[styles.badge, { backgroundColor: st.bg }]}>
                        <Text style={[styles.badgeText, { color: st.fg }]}>{cap(s.status)}</Text>
                    </View>
                </View>

                <View style={styles.metrics}>
                    <Metric Icon={Package} value={s.packages?.length ?? 0} label="Packages" />
                    <View style={styles.divider} />
                    <Metric Icon={MessageSquare} value={s.totalEnquiries ?? 0} label="Enquiries" />
                    <View style={styles.divider} />
                    <Metric Icon={CalendarCheck} value={s.totalBookings ?? 0} label="Bookings" />
                </View>

                {s.isBookingStopped && (
                    <View style={styles.paused}>
                        <PauseCircle size={16} color={colors.danger} />
                        <Text style={styles.pausedText} numberOfLines={2}>
                            Bookings paused
                            {s.stopBookingReason ? `: ${s.stopBookingReason}` : ''}
                        </Text>
                    </View>
                )}
            </Pressable>
        );
    };

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => rootNav.navigate('Notification')}
            />

            <View style={styles.headRow}>
                <Text style={styles.heading}>My Services</Text>
                <Pressable
                    onPress={() => {
                        if (services.length >= 1) {
                            toast.error(
                                'You can only list a maximum of one service on this platform.',
                                'Limit Error',
                            );
                        }
                    }}
                    style={({ pressed }) => [
                        styles.addBtn,
                        pressed && { backgroundColor: colors.primaryDark },
                    ]}
                >
                    <Plus size={16} color={colors.textOnPrimary} strokeWidth={2.4} />
                    <Text style={styles.addText}>Add</Text>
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
                                {cap(f)} ({counts[f] ?? 0})
                            </Text>
                        </Pressable>
                    );
                })}
            </View>

            {isLoading && !services.length ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={list}
                    keyExtractor={s => s._id}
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
                            <Briefcase size={30} color={colors.textMuted} strokeWidth={1.6} />
                            <Text style={styles.emptyTitle}>No services found</Text>
                            <Text style={styles.emptyText}>
                                {filter === 'all'
                                    ? 'Add a service to start receiving bookings.'
                                    : `You have no ${filter} services.`}
                            </Text>
                        </View>
                    }
                />
            )}
        </View>
    );
};

export default MyServiceScreen;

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
        padding: spacing.md,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    top: { flexDirection: 'row', alignItems: 'flex-start' },
    img: { width: 72, height: 72, borderRadius: radius.md },
    imgFallback: { backgroundColor: '#FDE6CC', alignItems: 'center', justifyContent: 'center' },
    body: { flex: 1, marginLeft: spacing.md, marginRight: spacing.sm },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    title: { flexShrink: 1, fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    meta: { ...typography.caption, fontSize: 12, color: colors.textMuted, marginTop: 1 },
    locRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 1 },
    price: { fontSize: 14, fontWeight: '700', color: colors.primary, marginTop: 4 },
    badge: { paddingVertical: 3, paddingHorizontal: 9, borderRadius: radius.pill },
    badgeText: { fontSize: 11, fontWeight: '700' },

    metrics: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.md,
        backgroundColor: colors.primarySoft,
    },
    metric: { flex: 1, alignItems: 'center', gap: 1 },
    metricValue: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    metricLabel: { fontSize: 11, color: colors.textMuted },
    divider: { width: 1, height: 28, backgroundColor: colors.divider },

    paused: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginTop: spacing.sm,
        padding: spacing.sm,
        borderRadius: radius.md,
        backgroundColor: '#FBE1E1',
    },
    pausedText: { flex: 1, ...typography.caption, fontSize: 12, color: colors.danger },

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
