import React from 'react';
import {
    ActivityIndicator,
    FlatList,
    Image,
    Platform,
    Pressable,
    RefreshControl,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DrawerActions } from '@react-navigation/native';
import { DrawerScreenProps } from '@react-navigation/drawer';
import {
    Building2,
    CalendarCheck,
    Clock,
    IndianRupee,
    MapPin,
    Ruler,
    Star,
    Users,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { VenueDrawerParamList } from '@/types/VenueDrawerParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useGetOwnerVenue } from '../venue.hook';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/types/RootStackParamList';

type MyVenueScreenProps = DrawerScreenProps<VenueDrawerParamList, 'MyVenue'>;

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
};

const statusStyle = (status?: string) =>
    STATUS_STYLE[String(status ?? '').toLowerCase()] ?? {
        label: status ? String(status) : 'Unknown',
        color: '#3F4A66',
        bg: '#E6E9F2',
    };

const startingPrice = (pricing: any): number | null => {
    if (!pricing) return null;
    const list = [
        pricing.perHour?.weekday,
        pricing.halfDay?.weekday,
        pricing.fullDay?.weekday,
        pricing.onlyRent?.hourly?.rate,
        pricing.onlyRent?.halfDay?.rate,
        pricing.onlyRent?.fullDay?.rate,
    ]
        .map(Number)
        .filter(n => Number.isFinite(n) && n > 0);
    return list.length ? Math.min(...list) : null;
};

const StatusChip: React.FC<{ status?: string }> = ({ status }) => {
    const s = statusStyle(status);
    return (
        <View style={[styles.chip, { backgroundColor: s.bg }]}>
            <Text style={[styles.chipText, { color: s.color }]}>{s.label}</Text>
        </View>
    );
};

const Meta: React.FC<{ Icon: any; text: string }> = ({ Icon, text }) => (
    <View style={styles.meta}>
        <Icon size={12} color={colors.textMuted} strokeWidth={2} />
        <Text style={styles.metaText} numberOfLines={1}>
            {text}
        </Text>
    </View>
);

const Metric: React.FC<{ Icon: any; value: string | number; label: string; color: string }> = ({
    Icon,
    value,
    label,
    color,
}) => (
    <View style={styles.metric}>
        <Icon size={15} color={color} strokeWidth={1.9} />
        <Text style={styles.metricValue} numberOfLines={1} adjustsFontSizeToFit>
            {value}
        </Text>
        <Text style={styles.metricLabel}>{label}</Text>
    </View>
);

interface VenueCardProps {
    venue: any;
    onView: () => void;
}
const VenueCard = ({ venue, onView }: VenueCardProps) => {
    const images: any[] = venue?.images ?? [];
    const cover = (images.find(i => i?.isFeatured) ?? images[0])?.url as string | undefined;
    const place = [venue?.location?.area, venue?.location?.city].filter(Boolean).join(', ');
    const price = startingPrice(venue?.pricing);
    const rating = Number(venue?.rating ?? 0);
    const completion = Math.min(100, Math.max(0, Number(venue?.profileCompletion ?? 0)));
    const types: string[] = venue?.venueType ?? [];
    const av = venue?.availability;

    return (
        <TouchableOpacity style={styles.card} onPress={onView}>
            {cover ? (
                <Image source={{ uri: cover }} style={styles.cover} />
            ) : (
                <View style={[styles.cover, styles.coverFallback]}>
                    <Building2 size={34} color={colors.primary} strokeWidth={1.5} />
                </View>
            )}
            <View style={styles.coverChip}>
                <StatusChip status={venue?.status} />
            </View>

            <View style={styles.body}>
                <View style={styles.titleRow}>
                    <Text style={styles.name} numberOfLines={1}>
                        {venue?.businessName || 'Untitled venue'}
                    </Text>
                    <View style={styles.meta}>
                        <Star size={13} color="#F59E0B" fill="#F59E0B" strokeWidth={1.5} />
                        <Text style={styles.rating}>{rating > 0 ? rating.toFixed(1) : 'New'}</Text>
                    </View>
                </View>

                {!!types.length && (
                    <Text style={styles.type} numberOfLines={1}>
                        {types.join(' • ')}
                        {venue?.floor ? `  ·  ${venue.floor}` : ''}
                    </Text>
                )}
                {!!place && <Meta Icon={MapPin} text={place} />}
                {!!av?.openingTime && (
                    <Meta Icon={Clock} text={`${av.openingTime} - ${av.closingTime}`} />
                )}

                <View style={styles.price}>
                    <Text style={styles.priceText}>
                        {price ? `From ${formatINR(price)}` : 'Pricing not set'}
                    </Text>
                </View>

                <View style={styles.metrics}>
                    <Metric
                        Icon={Users}
                        value={venue?.capacity || '-'}
                        label="Guests"
                        color="#5B3FC4"
                    />
                    <View style={styles.divider} />
                    <Metric
                        Icon={Ruler}
                        value={venue?.areaSqft ? `${venue.areaSqft}` : '-'}
                        label="Sq ft"
                        color="#0E7490"
                    />
                    <View style={styles.divider} />
                    <Metric
                        Icon={CalendarCheck}
                        value={venue?.totalBookings ?? 0}
                        label="Bookings"
                        color="#1F62B8"
                    />
                    <View style={styles.divider} />
                    <Metric
                        Icon={IndianRupee}
                        value={formatINR(venue?.totalEarnings)}
                        label="Earnings"
                        color={colors.primary}
                    />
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
        </TouchableOpacity>
    );
};

const MyVenueScreen = ({ navigation }: MyVenueScreenProps) => {
    const rootNav = navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();
    const insets = useSafeAreaInsets();
    const { data: venueData, isLoading, isRefetching, refetch } = useGetOwnerVenue();
    const venues: any[] = venueData?.venues ?? [];

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => console.log('pending')}
            />

            {isLoading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={venues}
                    keyExtractor={(v, i) => v?._id ?? String(i)}
                    renderItem={({ item }) => (
                        <VenueCard
                            venue={item}
                            onView={() =>
                                rootNav.navigate('VenueDetail', {
                                    sku: item?.sku,
                                    id: item?._id,
                                })
                            }
                        />
                    )}
                    ListHeaderComponent={
                        <View>
                            <Text style={styles.title}>My venues</Text>
                            <Text style={styles.titleSub}>
                                {venues.length} {venues.length === 1 ? 'venue' : 'venues'} listed
                            </Text>
                        </View>
                    }
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <Building2 size={26} color={colors.textMuted} strokeWidth={1.5} />
                            <Text style={styles.emptyTitle}>No venues yet</Text>
                            <Text style={styles.emptySub}>
                                Add your first venue to start receiving bookings.
                            </Text>
                        </View>
                    }
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingHorizontal: spacing.lg,
                        paddingBottom: insets.bottom + spacing.xl,
                    }}
                    refreshControl={
                        <RefreshControl
                            refreshing={!!isRefetching}
                            onRefresh={() => refetch()}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                />
            )}
        </View>
    );
};

export default MyVenueScreen;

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
    titleSub: {
        ...typography.body,
        fontSize: 13,
        color: colors.textSecondary,
        marginTop: 2,
        marginBottom: spacing.md,
    },

    card: {
        marginBottom: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    cover: {
        width: '100%',
        height: 150,
        borderTopLeftRadius: radius.lg,
        borderTopRightRadius: radius.lg,
    },
    coverFallback: {
        backgroundColor: colors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    coverChip: { position: 'absolute', top: spacing.sm, right: spacing.sm },
    body: { padding: spacing.md },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    name: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    rating: { ...typography.caption, fontSize: 12, fontWeight: '600', color: colors.textSecondary },
    type: { ...typography.caption, fontSize: 12, color: colors.textSecondary, marginTop: 2 },
    meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
    metaText: { ...typography.caption, fontSize: 11.5, color: colors.textMuted },

    price: {
        alignSelf: 'flex-start',
        marginTop: spacing.sm,
        paddingVertical: 3,
        paddingHorizontal: spacing.sm,
        borderRadius: radius.pill,
        backgroundColor: colors.primarySoft,
    },
    priceText: { fontSize: 13, fontWeight: '700', color: colors.primary },

    metrics: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.md,
        backgroundColor: '#F8F6F6',
    },
    metric: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 2 },
    metricValue: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
    metricLabel: { ...typography.caption, fontSize: 10.5, color: colors.textMuted },
    divider: { width: 1, height: 34, backgroundColor: colors.divider },

    progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: spacing.md },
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
