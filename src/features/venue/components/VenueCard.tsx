import { memo, useMemo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import {
    Heart,
    Image as ImageIcon, // aliased to avoid clashing with react-native's Image
    MapPin,
    Presentation,
    ParkingCircle,
    Snowflake,
    Sparkles,
    Star,
    Users,
    Wifi,
} from 'lucide-react-native';
import theme from '@/theme';

const { colors, spacing, radius, typography } = theme;

/* --------------------------------- helpers -------------------------------- */

export const formatPrice = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export const getMaxCapacity = (capacity?: string): number => {
    if (!capacity) return 0;
    const nums = capacity.match(/\d+/g)?.map(Number) ?? [];
    return nums.length ? Math.max(...nums) : 0;
};

const getCoverImage = (venue: any): string | undefined => {
    const imgs: any[] = venue?.images ?? [];
    return (imgs.find(i => i.isFeatured) ?? imgs[0])?.url;
};

type PriceInfo = { amount: number; unit: string };

const getStartingPriceInfo = (venue: any): PriceInfo | null => {
    const p = venue?.pricing;
    if (!p) return null;

    const candidates: { amount: any; unit: string }[] = [
        { amount: p.perHour?.weekday, unit: 'hour' },
        { amount: p.perHour?.weekend, unit: 'hour' },
        { amount: p.halfDay?.weekday, unit: 'half day' },
        { amount: p.halfDay?.weekend, unit: 'half day' },
        { amount: p.fullDay?.weekday, unit: 'day' },
        { amount: p.fullDay?.weekend, unit: 'day' },
        { amount: p.onlyRent?.hourly?.rate, unit: 'hour' },
        { amount: p.onlyRent?.halfDay?.rate, unit: 'half day' },
        { amount: p.onlyRent?.fullDay?.rate, unit: 'day' },
        { amount: p.rentWithAmenities?.hourly?.rate, unit: 'hour' },
        { amount: p.rentWithAmenities?.halfDay?.rate, unit: 'half day' },
        { amount: p.rentWithAmenities?.fullDay?.rate, unit: 'day' },
        ...Object.values(p.perPax ?? {}).map((x: any) => ({ amount: x?.rate, unit: 'person' })),
    ].filter(c => typeof c.amount === 'number' && c.amount > 0);

    if (!candidates.length) return null;
    return candidates.reduce((min, c) => (c.amount < min.amount ? c : min));
};

export const getStartingPrice = (venue: any): number | null =>
    getStartingPriceInfo(venue)?.amount ?? null;

const AMENITY_CHIPS = [
    { label: 'Wi-Fi', match: /wi-?fi/i, Icon: Wifi },
    { label: 'Parking', match: /^parking$/i, Icon: ParkingCircle },
    { label: 'AC', match: /air conditioning/i, Icon: Snowflake },
    { label: 'Projector', match: /^projector$/i, Icon: Presentation },
];

const getAmenityChips = (venue: any) => {
    const basic: any[] = venue?.amenities?.basic ?? [];
    return AMENITY_CHIPS.filter(a =>
        basic.some(b => b.available !== false && a.match.test(b.name ?? '')),
    );
};

/* -------------------------------- component ------------------------------- */

interface VenueCardProps {
    venue: any;
    isFavourite?: boolean;
    onPress?: () => void;
    onToggleFavourite?: () => void;
}

const VenueCard = ({ venue, isFavourite = false, onPress, onToggleFavourite }: VenueCardProps) => {
    const cover = getCoverImage(venue);
    const price = getStartingPriceInfo(venue);
    const hasRating = venue.rating > 0;
    const isTopRated = venue.rating >= 4.5;
    const photoCount = venue.images?.length ?? 0;
    const place = [venue.location?.area, venue.location?.city].filter(Boolean).join(', ');
    const amenities = useMemo(() => getAmenityChips(venue), [venue]);
    const capacity = venue.capacity
        ? `${String(venue.capacity).replace(/\s*[–-]\s*/, ' - ')} Pax`
        : 'Capacity N/A';

    return (
        <Pressable
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.95 }]}
            onPress={onPress}
        >
            {/* Image */}
            <View style={styles.imageWrap}>
                {cover ? (
                    <Image source={{ uri: cover }} style={styles.image} resizeMode="cover" />
                ) : (
                    <View style={[styles.image, styles.imagePlaceholder]}>
                        <ImageIcon size={32} color={colors.textMuted} />
                    </View>
                )}

                {isTopRated && (
                    <View style={styles.topBadge}>
                        <Text style={styles.topBadgeText}>Top Rated</Text>
                    </View>
                )}

                <Pressable hitSlop={10} style={styles.heartBtn} onPress={onToggleFavourite}>
                    <Heart
                        size={18}
                        color={isFavourite ? colors.primary : colors.textOnPrimary}
                        fill={isFavourite ? colors.primary : 'transparent'}
                    />
                </Pressable>

                {photoCount > 0 && (
                    <View style={styles.photoBadge}>
                        <ImageIcon size={12} color={colors.textOnPrimary} />
                        <Text style={styles.photoText}>{photoCount} Photos</Text>
                    </View>
                )}
            </View>

            {/* Details */}
            <View style={styles.content}>
                <View>
                    <View style={styles.titleRow}>
                        <Text style={styles.name} numberOfLines={1}>
                            {venue.businessName}
                        </Text>
                        <View style={styles.ratingChip}>
                            {hasRating ? (
                                <Star size={12} color={colors.primary} fill={colors.primary} />
                            ) : (
                                <Sparkles size={12} color={colors.primary} />
                            )}
                            <Text style={styles.ratingText}>
                                {hasRating ? venue.rating.toFixed(1) : 'New'}
                            </Text>
                            {hasRating && (
                                <Text style={styles.reviewCount}>({venue.reviewCount})</Text>
                            )}
                        </View>
                    </View>

                    <View style={styles.metaRow}>
                        <MapPin size={14} color={colors.textMuted} />
                        <Text style={styles.metaText} numberOfLines={1}>
                            {place || 'Location not available'}
                        </Text>
                    </View>

                    <View style={styles.chipsRow}>
                        <View style={styles.metaRow}>
                            <Users size={14} color={colors.textSecondary} />
                            <Text style={styles.metaText}>{capacity}</Text>
                        </View>
                        {amenities.map(({ label, Icon }) => (
                            <View key={label} style={styles.metaRow}>
                                <Icon size={14} color={colors.textSecondary} />
                                <Text style={styles.metaText}>{label}</Text>
                            </View>
                        ))}
                    </View>
                </View>

                <View style={styles.bottomRow}>
                    {price ? (
                        <Text style={styles.price} numberOfLines={1}>
                            {formatPrice(price.amount)}
                            <Text style={styles.priceUnit}> / {price.unit}</Text>
                        </Text>
                    ) : (
                        <Text style={styles.priceOnRequest}>Price on request</Text>
                    )}

                    <Pressable style={styles.detailsBtn} onPress={onPress}>
                        <Text style={styles.detailsBtnText}>View Details</Text>
                    </Pressable>
                </View>
            </View>
        </Pressable>
    );
};

export default memo(VenueCard);

/* --------------------------------- styles --------------------------------- */

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row',
        marginHorizontal: spacing.lg,
        marginTop: spacing.md,
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
        shadowColor: colors.secondary,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
        elevation: 3,
    },

    /* image */
    imageWrap: {
        width: '38%',
        minHeight: 160,
        backgroundColor: colors.primaryLight,
    },
    image: { ...StyleSheet.absoluteFillObject },
    imagePlaceholder: { alignItems: 'center', justifyContent: 'center' },
    topBadge: {
        position: 'absolute',
        top: spacing.sm,
        left: spacing.sm,
        backgroundColor: colors.primary,
        paddingHorizontal: spacing.sm,
        paddingVertical: 3,
        borderRadius: radius.sm,
    },
    topBadgeText: {
        ...typography.caption,
        fontSize: 11,
        fontWeight: '700',
        color: colors.textOnPrimary,
    },
    heartBtn: {
        position: 'absolute',
        top: spacing.sm,
        right: spacing.sm,
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: 'rgba(32,30,30,0.45)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    photoBadge: {
        position: 'absolute',
        left: spacing.sm,
        bottom: spacing.sm,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: 'rgba(32,30,30,0.6)',
        paddingHorizontal: spacing.sm,
        paddingVertical: 4,
        borderRadius: radius.sm,
    },
    photoText: {
        ...typography.caption,
        fontSize: 11,
        fontWeight: '600',
        color: colors.textOnPrimary,
    },

    /* content */
    content: {
        flex: 1,
        padding: spacing.md,
        justifyContent: 'space-between',
        gap: spacing.sm,
    },
    titleRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
    },
    name: {
        flex: 1,
        ...typography.body,
        fontSize: 16,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    ratingChip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        backgroundColor: colors.primarySoft,
        paddingHorizontal: 6,
        paddingVertical: 3,
        borderRadius: radius.sm,
    },
    ratingText: {
        ...typography.caption,
        fontSize: 12,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    reviewCount: { ...typography.caption, fontSize: 11, color: colors.textMuted },

    metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
    metaText: { ...typography.caption, color: colors.textSecondary, flexShrink: 1 },
    chipsRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.md },

    bottomRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: spacing.sm,
    },
    price: {
        flexShrink: 1,
        ...typography.subtitle,
        fontWeight: '700',
        color: colors.primary,
    },
    priceUnit: { ...typography.caption, fontWeight: '400', color: colors.textMuted },
    priceOnRequest: {
        flexShrink: 1,
        ...typography.caption,
        fontWeight: '600',
        color: colors.textSecondary,
    },
    detailsBtn: {
        paddingHorizontal: spacing.md,
        height: 34,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    detailsBtnText: {
        ...typography.caption,
        fontWeight: '600',
        color: colors.primary,
    },
});
