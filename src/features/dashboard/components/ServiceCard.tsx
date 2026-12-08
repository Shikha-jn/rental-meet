import { memo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Image as ImageIcon, MapPin } from 'lucide-react-native'; // aliased to avoid clashing with react-native's Image
import theme from '@/theme';
import { formatPrice } from '@features/venue/components/VenueCard';

const { colors, spacing, radius, typography } = theme;

export const SERVICE_CARD_W = 250;

/* --------------------------------- helpers -------------------------------- */

// Cheapest package decides the "starts from" price + its unit ("Per Event" -> "event")
const getServicePrice = (service: any): { amount: number; unit: string } | null => {
    const packages: any[] = (service?.packages ?? []).filter(
        (p: any) => typeof p?.price === 'number' && p.price > 0,
    );
    const cheapest = packages.length
        ? packages.reduce((min, p) => (p.price < min.price ? p : min))
        : null;

    const amount: number | undefined =
        service?.startingPrice > 0 ? service.startingPrice : cheapest?.price;
    if (!amount) return null;

    const unit = String(cheapest?.unit ?? 'Per Event')
        .replace(/^per\s+/i, '')
        .toLowerCase();
    return { amount, unit };
};

/* -------------------------------- component ------------------------------- */

interface ServiceCardProps {
    service: any;
    onPress?: (service: any) => void;
}

const ServiceCard = ({ service, onPress }: ServiceCardProps) => {
    const price = getServicePrice(service);
    const place = [service.area, service.city].filter(Boolean).join(', ');

    return (
        <Pressable
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.95 }]}
            onPress={() => onPress?.(service)}
        >
            {/* Image */}
            <View style={styles.imageWrap}>
                {service.featuredImage ? (
                    <Image
                        source={{ uri: service.featuredImage }}
                        style={styles.image}
                        resizeMode="cover"
                    />
                ) : (
                    <View style={[styles.image, styles.imagePlaceholder]}>
                        <ImageIcon size={32} color={colors.textMuted} />
                    </View>
                )}

                {!!service.category && (
                    <View style={styles.categoryBadge}>
                        <Text style={styles.categoryText} numberOfLines={1}>
                            {service.category}
                        </Text>
                    </View>
                )}
            </View>

            {/* Details */}
            <View style={styles.content}>
                <View>
                    <Text style={styles.name} numberOfLines={1}>
                        {service.title}
                    </Text>
                    <View style={styles.metaRow}>
                        <MapPin size={14} color={colors.textMuted} />
                        <Text style={styles.metaText} numberOfLines={1}>
                            {place || 'Location not available'}
                        </Text>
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

                    <Pressable style={styles.detailsBtn} onPress={() => onPress?.(service)}>
                        <Text style={styles.detailsBtnText}>View</Text>
                    </Pressable>
                </View>
            </View>
        </Pressable>
    );
};

export default memo(ServiceCard);

/* --------------------------------- styles --------------------------------- */

const styles = StyleSheet.create({
    card: {
        width: SERVICE_CARD_W,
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
    imageWrap: { height: 120, backgroundColor: colors.primaryLight },
    image: { ...StyleSheet.absoluteFillObject },
    imagePlaceholder: { alignItems: 'center', justifyContent: 'center' },
    categoryBadge: {
        position: 'absolute',
        top: spacing.sm,
        left: spacing.sm,
        maxWidth: '80%',
        backgroundColor: colors.primary,
        paddingHorizontal: spacing.sm,
        paddingVertical: 3,
        borderRadius: radius.sm,
    },
    categoryText: {
        ...typography.caption,
        fontSize: 11,
        fontWeight: '700',
        color: colors.textOnPrimary,
    },

    /* content */
    content: {
        padding: spacing.md,
        gap: spacing.md,
    },
    name: {
        ...typography.body,
        fontSize: 16,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
    metaText: { ...typography.caption, color: colors.textSecondary, flexShrink: 1 },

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
