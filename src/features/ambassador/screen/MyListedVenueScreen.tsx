import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    Linking,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DrawerActions } from '@react-navigation/native';
import { NativeBottomTabScreenProps } from '@react-navigation/bottom-tabs/unstable';
import {
    Building2,
    CalendarCheck,
    CalendarClock,
    Lock,
    MapPin,
    Phone,
    Search,
    Unlock,
    User,
    Users,
    Utensils,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { AmbassadorTabParamList } from '@/types/AmbassadorTabParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useGetAmbassadorVenues } from '../ambassador.hook';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AmbassadorDrawerParamList } from '@/types/AmbassadorDrawerParamList';
import { RootStackParamList } from '@/types/RootStackParamList';

type MyListedVenueScreenProps = NativeBottomTabScreenProps<AmbassadorTabParamList, 'MyListedVenue'>;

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
    resubmitted: { label: 'In Review', color: '#B7791F', bg: '#FBEBC8' },
    rejected: { label: 'Rejected', color: '#E5383B', bg: '#FDE0E0' },
    suspended: { label: 'Suspended', color: '#E5383B', bg: '#FDE0E0' },
};

const statusStyle = (status?: string) =>
    STATUS_STYLE[String(status ?? '').toLowerCase()] ?? {
        label: status ? String(status).replace(/^./, c => c.toUpperCase()) : 'Unknown',
        color: '#3F4A66',
        bg: '#E6E9F2',
    };

const FILTERS = ['all', 'approved', 'pending', 'suspended', 'rejected'];

const Meta: React.FC<{ Icon: any; text?: string }> = ({ Icon, text }) =>
    text ? (
        <View style={styles.meta}>
            <Icon size={12} color={colors.textMuted} strokeWidth={2} />
            <Text style={styles.metaText} numberOfLines={1}>
                {text}
            </Text>
        </View>
    ) : null;

const VenueCard: React.FC<{ venue: any }> = ({ venue }) => {
    const images: any[] = venue?.images ?? [];
    const cover = (images.find(i => i?.isFeatured) ?? images[0])?.url as string | undefined;
    const s = statusStyle(venue?.status);
    const place = [venue?.location?.area, venue?.location?.city, venue?.location?.state]
        .filter((v, i, a) => v && a.indexOf(v) === i)
        .join(', ');
    const types: string[] = venue?.venueType ?? [];
    const ownerName = venue?.owner?.name ?? venue?.ownerInfo?.fullName;
    const ownerPhone = venue?.owner?.phone ?? venue?.ownerInfo?.mobile;

    return (
        <View style={styles.card}>
            <View style={styles.cardTop}>
                {cover ? (
                    <Image source={{ uri: cover }} style={styles.image} />
                ) : (
                    <View style={[styles.image, styles.imageFallback]}>
                        <Building2 size={26} color={colors.primary} strokeWidth={1.6} />
                    </View>
                )}
                <View style={styles.body}>
                    <View style={styles.row}>
                        <Text style={styles.name} numberOfLines={1}>
                            {venue?.businessName || 'Untitled venue'}
                        </Text>
                        <View style={[styles.chip, { backgroundColor: s.bg }]}>
                            <Text style={[styles.chipText, { color: s.color }]}>{s.label}</Text>
                        </View>
                    </View>
                    <Meta Icon={MapPin} text={place} />
                    <Meta Icon={Users} text={venue?.capacity ? `${venue.capacity} guests` : ''} />
                    <Meta Icon={Utensils} text={venue?.foodType ? `${venue.foodType} food` : ''} />
                </View>
            </View>

            {types.length > 0 && (
                <View style={styles.tags}>
                    {types.map(t => (
                        <View key={t} style={styles.tag}>
                            <Text style={styles.tagText}>{t}</Text>
                        </View>
                    ))}
                </View>
            )}

            <View style={styles.statsRow}>
                <View style={styles.statBox}>
                    <CalendarCheck size={14} color="#1F62B8" strokeWidth={2} />
                    <Text style={styles.statValue}>{venue?.totalBookings ?? 0}</Text>
                    <Text style={styles.statLabel}>Bookings</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                    <Text style={styles.statValue}>{formatINR(venue?.grossRevenue)}</Text>
                    <Text style={styles.statLabel}>Gross revenue</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                    <Text style={[styles.statValue, { color: colors.primary }]}>
                        {formatINR(venue?.ambassadorProfitShare)}
                    </Text>
                    <Text style={styles.statLabel}>Your share</Text>
                </View>
            </View>

            {(!!ownerName || !!venue?.ambassadorListingApprovedAt) && (
                <View style={styles.footer}>
                    <View style={{ flex: 1 }}>
                        <Meta Icon={User} text={ownerName ? `Owner: ${ownerName}` : ''} />
                        <Meta
                            Icon={CalendarClock}
                            text={
                                venue?.ambassadorProfitShareExpiresAt
                                    ? `Profit share till ${formatDate(
                                          venue.ambassadorProfitShareExpiresAt,
                                      )}`
                                    : `Listed ${formatDate(venue?.createdAt)}`
                            }
                        />
                    </View>
                    {!!ownerPhone && (
                        <Pressable
                            onPress={() => Linking.openURL(`tel:${ownerPhone}`)}
                            hitSlop={8}
                            style={({ pressed }) => [styles.callBtn, pressed && { opacity: 0.7 }]}
                        >
                            <Phone size={15} color={colors.primary} strokeWidth={2.2} />
                        </Pressable>
                    )}
                </View>
            )}
        </View>
    );
};

const MyListedVenueScreen = ({ navigation }: MyListedVenueScreenProps) => {
    const insets = useSafeAreaInsets();
    const rootNav = navigation
        .getParent<NativeStackNavigationProp<AmbassadorDrawerParamList>>()
        .getParent<NativeStackNavigationProp<RootStackParamList>>();
    const [filter, setFilter] = useState('all');
    const [query, setQuery] = useState('');
    const {
        data: listedVenues,
        isLoading: loadingListedVenues,
        isRefetching,
        refetch: refetchListedVenues,
    } = useGetAmbassadorVenues();

    const venues: any[] = listedVenues?.venues ?? [];
    const ps = listedVenues?.profitShareStatus;

    const counts = useMemo(() => {
        const m: Record<string, number> = { all: venues.length };
        venues.forEach(v => {
            const st = String(v?.status ?? '').toLowerCase();
            m[st] = (m[st] ?? 0) + 1;
        });
        return m;
    }, [venues]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return venues
            .filter(v => filter === 'all' || String(v?.status ?? '').toLowerCase() === filter)
            .filter(
                v =>
                    !q ||
                    [v?.businessName, v?.location?.city, v?.location?.area, v?.owner?.name]
                        .filter(Boolean)
                        .some(x => String(x).toLowerCase().includes(q)),
            )
            .sort((a, b) => +new Date(b?.createdAt ?? 0) - +new Date(a?.createdAt ?? 0));
    }, [venues, filter, query]);

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => rootNav.navigate('Notification')}
            />

            {loadingListedVenues ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                        paddingHorizontal: spacing.lg,
                        paddingBottom: insets.bottom + spacing.xl,
                    }}
                    refreshControl={
                        <RefreshControl
                            refreshing={!!isRefetching}
                            onRefresh={() => refetchListedVenues()}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                >
                    <Text style={styles.title}>My Listed Venues</Text>
                    <Text style={styles.subtitle}>
                        {listedVenues?.count ?? venues.length} venue
                        {(listedVenues?.count ?? venues.length) === 1 ? '' : 's'} listed by you
                    </Text>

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

                    <View style={styles.search}>
                        <Search size={16} color={colors.textMuted} strokeWidth={2} />
                        <TextInput
                            value={query}
                            onChangeText={setQuery}
                            placeholder="Search venue, city, owner"
                            placeholderTextColor={colors.textMuted}
                            style={styles.searchInput}
                        />
                    </View>

                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.filters}
                    >
                        {FILTERS.map(f => {
                            const active = f === filter;
                            return (
                                <Pressable
                                    key={f}
                                    onPress={() => setFilter(f)}
                                    style={[styles.filterChip, active && styles.filterActive]}
                                >
                                    <Text
                                        style={[
                                            styles.filterText,
                                            active && styles.filterTextActive,
                                        ]}
                                    >
                                        {f === 'all' ? 'All' : statusStyle(f).label} ·{' '}
                                        {counts[f] ?? 0}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </ScrollView>

                    {filtered.length ? (
                        filtered.map(v => <VenueCard key={v._id} venue={v} />)
                    ) : (
                        <View style={styles.empty}>
                            <Building2 size={26} color={colors.textMuted} strokeWidth={1.5} />
                            <Text style={styles.emptyTitle}>No venues found</Text>
                            <Text style={styles.emptySub}>
                                {venues.length
                                    ? 'Try a different filter or search.'
                                    : 'Venues you list will show up here.'}
                            </Text>
                        </View>
                    )}
                </ScrollView>
            )}
        </View>
    );
};

export default MyListedVenueScreen;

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

    banner: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.md,
        padding: spacing.md,
        borderRadius: 20,
        backgroundColor: colors.primaryLight,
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

    search: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginTop: spacing.md,
        paddingHorizontal: spacing.md,
        borderRadius: radius.pill,
        backgroundColor: '#FFFFFF',
        ...shadow(0.05, 6),
    },
    searchInput: { flex: 1, paddingVertical: 10, fontSize: 13, color: colors.textPrimary },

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
        padding: spacing.sm,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    cardTop: { flexDirection: 'row' },
    image: { width: 88, height: 88, borderRadius: radius.md },
    imageFallback: {
        backgroundColor: colors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    body: { flex: 1, marginLeft: spacing.sm, justifyContent: 'center' },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    name: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
    metaText: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, flexShrink: 1 },

    chip: { paddingVertical: 2, paddingHorizontal: 8, borderRadius: radius.pill },
    chipText: { fontSize: 10.5, fontWeight: '700' },

    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing.sm },
    tag: {
        paddingVertical: 3,
        paddingHorizontal: 9,
        borderRadius: radius.pill,
        backgroundColor: '#DCE9F9',
    },
    tagText: { fontSize: 11, fontWeight: '600', color: '#1F62B8' },

    statsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.sm,
        paddingVertical: spacing.sm,
        borderRadius: radius.md,
        backgroundColor: colors.primarySoft,
    },
    statBox: { flex: 1, alignItems: 'center', gap: 1 },
    statValue: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
    statLabel: { ...typography.caption, fontSize: 10.5, color: colors.textMuted },
    statDivider: { width: 1, height: 30, backgroundColor: colors.divider },

    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.sm,
        paddingTop: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    callBtn: {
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
