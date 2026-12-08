import React, { useCallback, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    Linking,
    Pressable,
    RefreshControl,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
    AlertTriangle,
    ArrowLeft,
    BadgeCheck,
    Briefcase,
    CalendarClock,
    CheckCircle2,
    Clock,
    FileText,
    Heart,
    IndianRupee,
    Mail,
    MapPin,
    MessageCircle,
    Package,
    Phone,
    Share2,
    ShoppingBag,
    Ticket,
    Truck,
    UserRound,
} from 'lucide-react-native';

import { RootStackParamList } from '@/types/RootStackParamList';
import theme from '@/theme';
import { useGetServiceCoupon, useGetServiceDetail } from '../vendor.hook';

const { colors, spacing, radius, typography, shadows } = theme;

type ServiceDetailScreenProps = NativeStackScreenProps<RootStackParamList, 'ServiceDetail'>;

/* ----------------------------- Types ----------------------------- */

type ServicePackage = {
    _id: string;
    sno: number;
    name: string;
    price: number;
    unit: string;
    minQty?: number;
    maxQty?: number | null;
};

type AvailabilityDay = {
    _id?: string;
    day: string;
    isAvailable: boolean;
    startTime: string;
    endTime: string;
};

type Service = {
    _id: string;
    title: string;
    companyName?: string;
    brandName?: string;
    category: string;
    description?: string;
    specialization?: string[];
    tags?: string[];
    officeAddress?: string;
    area?: string;
    city?: string;
    state?: string;
    pincode?: string;
    serviceableAreas?: string[];
    startingPrice?: number;
    minimumOrderPrice?: number;
    experienceYears?: number;
    packages?: ServicePackage[];
    featuredImage?: string;
    images?: string[];
    advanceBooking?: string;
    confirmationHours?: number;
    customAdvanceDays?: number;
    status?: string;
    isActive?: boolean;
    isBookingStopped?: boolean;
    stopBookingReason?: string;
    availability?: AvailabilityDay[];
    contactInfo?: {
        fullName?: string;
        primaryMobile?: string;
        secondaryMobile?: string;
        role?: string;
    };
};

type Coupon = {
    _id?: string;
    code?: string;
    title?: string;
    description?: string;
    discountValue?: number;
    discountType?: string;
};

/* ----------------------------- Helpers ----------------------------- */

const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const formatPrice = (value?: number) =>
    typeof value === 'number' ? `₹${value.toLocaleString('en-IN')}` : '—';

const formatTime = (time?: string) => {
    if (!time) return '';
    const [h, m] = time.split(':').map(Number);
    const suffix = h >= 12 ? 'PM' : 'AM';
    const hour = h % 12 === 0 ? 12 : h % 12;
    return `${hour}:${String(m ?? 0).padStart(2, '0')} ${suffix}`;
};

const formatAdvance = (value?: string) => {
    if (!value) return '—';
    const match = value.match(/^(\d+)\s*h$/i);
    if (match) return `${match[1]} hrs`;
    return value;
};

const formatUnit = (unit?: string) => (unit ? unit.replace(/^per\s+/i, '').toLowerCase() : 'unit');

/* ----------------------------- Small components ----------------------------- */

const IconButton = ({ onPress, children }: { onPress?: () => void; children: React.ReactNode }) => (
    <Pressable
        onPress={onPress}
        hitSlop={8}
        style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.8 }]}
    >
        {children}
    </Pressable>
);

const SectionCard = ({
    title,
    icon,
    children,
}: {
    title: string;
    icon?: React.ReactNode;
    children: React.ReactNode;
}) => (
    <View style={styles.card}>
        <View style={styles.cardHeader}>
            {icon}
            <Text style={styles.cardTitle}>{title}</Text>
        </View>
        {children}
    </View>
);

const StatItem = ({
    icon,
    value,
    label,
}: {
    icon: React.ReactNode;
    value: string;
    label: string;
}) => (
    <View style={styles.statItem}>
        <View style={styles.statIcon}>{icon}</View>
        <Text style={styles.statValue} numberOfLines={1}>
            {value}
        </Text>
        <Text style={styles.statLabel} numberOfLines={1}>
            {label}
        </Text>
    </View>
);

const InfoRow = ({
    icon,
    label,
    value,
    onPress,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
    onPress?: () => void;
}) => (
    <Pressable onPress={onPress} disabled={!onPress} style={styles.infoRow}>
        <View style={styles.infoIcon}>{icon}</View>
        <View style={{ flex: 1 }}>
            <Text style={styles.infoLabel}>{label}</Text>
            <Text style={[styles.infoValue, onPress && { color: colors.primaryDark }]}>
                {value}
            </Text>
        </View>
    </Pressable>
);

const Chip = ({ label }: { label: string }) => (
    <View style={styles.chip}>
        <Text style={styles.chipText}>{label}</Text>
    </View>
);

/* ----------------------------- Screen ----------------------------- */

const ServiceDetailScreen = ({ navigation, route }: ServiceDetailScreenProps) => {
    const slug = route.params.slug;
    const id = route.params.id;

    const {
        data: serviceDetail,
        isLoading: serviceDetailLoading,
        refetch: refetchServiceDetail,
    } = useGetServiceDetail(slug);
    const {
        data: serviceCoupons,
        isLoading: serviceCouponLoading,
        refetch: refetchServiceCoupon,
    } = useGetServiceCoupon(id);

    const [saved, setSaved] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    const service: Service | undefined = serviceDetail?.service;
    const coupons: Coupon[] = serviceCoupons?.coupons ?? [];

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await Promise.all([refetchServiceDetail(), refetchServiceCoupon()]);
        } finally {
            setRefreshing(false);
        }
    }, [refetchServiceDetail, refetchServiceCoupon]);

    const phone = service?.contactInfo?.primaryMobile;
    const bookingStopped = !!service?.isBookingStopped;

    const handleCall = () => {
        if (phone) Linking.openURL(`tel:${phone}`);
    };

    const handleShare = async () => {
        if (!service) return;
        try {
            await Share.share({
                message: `${service.title} – ${service.category} in ${service.city}. Check it out on RentalMeet.`,
            });
        } catch {
            // user dismissed share sheet
        }
    };

    // TODO: wire to your enquiry / booking flows
    const handleRequestQuote = () => {};
    const handleBookNow = () => {};

    const heroImage = service?.featuredImage || service?.images?.[0];
    const gallery = useMemo(() => service?.images ?? [], [service?.images]);

    const today = useMemo(() => {
        const idx = new Date().getDay(); // 0 = Sunday
        return DAY_ORDER[(idx + 6) % 7];
    }, []);

    const availability = useMemo(() => {
        const list = service?.availability ?? [];
        return [...list].sort((a, b) => DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day));
    }, [service?.availability]);

    const todayAvailability = availability.find(d => d.day === today);

    /* ---------- Loading / empty ---------- */

    if (serviceDetailLoading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    if (!service) {
        return (
            <View style={styles.center}>
                <AlertTriangle size={40} color={colors.textMuted} />
                <Text style={[styles.cardTitle, { marginTop: spacing.md }]}>Service not found</Text>
                <Text style={[styles.mutedText, { marginTop: spacing.xs }]}>
                    This listing may have been removed or is unavailable.
                </Text>
                <Pressable
                    style={[styles.outlineBtn, { marginTop: spacing.xl }]}
                    onPress={() => navigation.goBack()}
                >
                    <Text style={styles.outlineBtnText}>Go back</Text>
                </Pressable>
            </View>
        );
    }

    const location = [service.area, service.city, service.state].filter(Boolean).join(', ');
    const isVerified = service.status === 'approved' && service.isActive;
    const experienceLabel =
        service.experienceYears && service.experienceYears > 0
            ? `${service.experienceYears}+ Years`
            : 'New';

    /* ---------- Render ---------- */

    return (
        <View style={styles.screen}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 120 }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={colors.primary}
                        colors={[colors.primary]}
                    />
                }
            >
                {/* Hero */}
                <View style={styles.hero}>
                    {heroImage ? (
                        <Image
                            source={{ uri: heroImage }}
                            style={styles.heroImage}
                            resizeMode="cover"
                        />
                    ) : (
                        <View style={[styles.heroImage, styles.heroPlaceholder]}>
                            <Truck size={56} color={colors.primary} />
                        </View>
                    )}
                    <View style={[styles.heroActions, { top: spacing.sm }]}>
                        <IconButton onPress={() => navigation.goBack()}>
                            <ArrowLeft size={20} color={colors.textPrimary} />
                        </IconButton>
                        <View style={styles.row}>
                            <IconButton onPress={handleShare}>
                                <Share2 size={19} color={colors.textPrimary} />
                            </IconButton>
                            <View style={{ width: spacing.sm }} />
                            <IconButton onPress={() => setSaved(s => !s)}>
                                <Heart
                                    size={19}
                                    color={saved ? colors.primary : colors.textPrimary}
                                    fill={saved ? colors.primary : 'transparent'}
                                />
                            </IconButton>
                        </View>
                    </View>
                </View>

                {/* Title block */}
                <View style={styles.titleBlock}>
                    <View style={styles.row}>
                        <Text style={styles.title} numberOfLines={2}>
                            {service.title}
                        </Text>
                    </View>
                    <View style={[styles.row, { flexWrap: 'wrap', marginTop: spacing.sm }]}>
                        {isVerified && (
                            <View style={styles.verifiedBadge}>
                                <BadgeCheck size={14} color={colors.primaryDark} />
                                <Text style={styles.verifiedText}>Verified</Text>
                            </View>
                        )}
                        <View style={styles.categoryBadge}>
                            <Text style={styles.categoryText}>{service.category}</Text>
                        </View>
                    </View>
                    {!!location && (
                        <View style={[styles.row, { marginTop: spacing.md }]}>
                            <MapPin size={15} color={colors.textMuted} />
                            <Text style={[styles.mutedText, { marginLeft: spacing.xs, flex: 1 }]}>
                                {location}
                            </Text>
                        </View>
                    )}
                </View>

                {/* Booking stopped banner */}
                {bookingStopped && (
                    <View style={styles.banner}>
                        <AlertTriangle size={18} color={colors.primaryDark} />
                        <View style={{ flex: 1, marginLeft: spacing.md }}>
                            <Text style={styles.bannerTitle}>Bookings are paused</Text>
                            <Text style={styles.bannerText}>
                                {service.stopBookingReason ||
                                    'This service is not accepting bookings right now.'}
                            </Text>
                        </View>
                    </View>
                )}

                {/* Stats */}
                <View style={styles.statsCard}>
                    <StatItem
                        icon={<IndianRupee size={18} color={colors.primary} />}
                        value={formatPrice(service.startingPrice)}
                        label="Starting price"
                    />
                    <View style={styles.statDivider} />
                    <StatItem
                        icon={<ShoppingBag size={18} color={colors.primary} />}
                        value={formatPrice(service.minimumOrderPrice)}
                        label="Min. order"
                    />
                    <View style={styles.statDivider} />
                    <StatItem
                        icon={<Briefcase size={18} color={colors.primary} />}
                        value={experienceLabel}
                        label="Experience"
                    />
                    <View style={styles.statDivider} />
                    <StatItem
                        icon={<CalendarClock size={18} color={colors.primary} />}
                        value={formatAdvance(service.advanceBooking)}
                        label="Advance"
                    />
                </View>

                {/* About */}
                <SectionCard title="About" icon={<FileText size={18} color={colors.textPrimary} />}>
                    <Text style={styles.bodyText}>
                        {service.description || 'No description provided.'}
                    </Text>
                    {!!service.specialization?.length && (
                        <View style={styles.chipWrap}>
                            {service.specialization.map(s => (
                                <Chip key={s} label={s} />
                            ))}
                        </View>
                    )}
                    <View style={styles.highlightRow}>
                        <View style={styles.highlight}>
                            <CheckCircle2 size={16} color={colors.primary} />
                            <Text style={styles.highlightText}>
                                Confirmation in {service.confirmationHours ?? 3} hrs
                            </Text>
                        </View>
                        {!!service.customAdvanceDays && (
                            <View style={styles.highlight}>
                                <CheckCircle2 size={16} color={colors.primary} />
                                <Text style={styles.highlightText}>
                                    Up to {service.customAdvanceDays} days advance
                                </Text>
                            </View>
                        )}
                    </View>
                </SectionCard>

                {/* Packages */}
                {!!service.packages?.length && (
                    <SectionCard
                        title="Packages"
                        icon={<Package size={18} color={colors.textPrimary} />}
                    >
                        {service.packages.map((pkg, index) => (
                            <View
                                key={pkg._id}
                                style={[styles.packageRow, index > 0 && styles.packageRowBorder]}
                            >
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.packageName}>{pkg.name}</Text>
                                    <Text style={styles.mutedText}>
                                        Min qty {pkg.minQty ?? 1}
                                        {pkg.maxQty ? ` • Max qty ${pkg.maxQty}` : ''}
                                    </Text>
                                </View>
                                <View style={{ alignItems: 'flex-end' }}>
                                    <Text style={styles.packagePrice}>
                                        {formatPrice(pkg.price)}
                                    </Text>
                                    <Text style={styles.mutedText}>per {formatUnit(pkg.unit)}</Text>
                                </View>
                            </View>
                        ))}
                    </SectionCard>
                )}

                {/* Offers */}
                {!serviceCouponLoading && coupons.length > 0 && (
                    <SectionCard
                        title="Offers"
                        icon={<Ticket size={18} color={colors.textPrimary} />}
                    >
                        {coupons.map((c, i) => (
                            <View key={c._id ?? c.code ?? i} style={styles.couponRow}>
                                <View style={styles.couponCode}>
                                    <Text style={styles.couponCodeText}>{c.code}</Text>
                                </View>
                                <Text
                                    style={[styles.bodyText, { flex: 1, marginLeft: spacing.md }]}
                                >
                                    {c.title || c.description}
                                </Text>
                            </View>
                        ))}
                    </SectionCard>
                )}

                {/* Availability */}
                {availability.length > 0 && (
                    <SectionCard
                        title="Working Hours"
                        icon={<Clock size={18} color={colors.textPrimary} />}
                    >
                        {todayAvailability && (
                            <View style={styles.todayPill}>
                                <View
                                    style={[
                                        styles.dot,
                                        {
                                            backgroundColor: todayAvailability.isAvailable
                                                ? '#22A55B'
                                                : colors.textMuted,
                                        },
                                    ]}
                                />
                                <Text style={styles.todayText}>
                                    {todayAvailability.isAvailable
                                        ? `Today • ${formatTime(
                                              todayAvailability.startTime,
                                          )} – ${formatTime(todayAvailability.endTime)}`
                                        : 'Closed today'}
                                </Text>
                            </View>
                        )}
                        {availability.map(d => {
                            const isToday = d.day === today;
                            return (
                                <View key={d.day} style={styles.hoursRow}>
                                    <Text style={[styles.hoursDay, isToday && styles.hoursToday]}>
                                        {d.day}
                                    </Text>
                                    <Text style={[styles.hoursTime, isToday && styles.hoursToday]}>
                                        {d.isAvailable
                                            ? `${formatTime(d.startTime)} – ${formatTime(
                                                  d.endTime,
                                              )}`
                                            : 'Closed'}
                                    </Text>
                                </View>
                            );
                        })}
                    </SectionCard>
                )}

                {/* Service areas */}
                {!!service.serviceableAreas?.length && (
                    <SectionCard
                        title="Serviceable Areas"
                        icon={<MapPin size={18} color={colors.textPrimary} />}
                    >
                        <View style={styles.chipWrap}>
                            {service.serviceableAreas.map(a => (
                                <Chip key={a} label={a} />
                            ))}
                        </View>
                    </SectionCard>
                )}

                {/* Gallery */}
                {gallery.length > 0 && (
                    <View style={{ marginTop: spacing.xl }}>
                        <Text
                            style={[
                                styles.cardTitle,
                                { marginHorizontal: spacing.lg, marginBottom: spacing.md },
                            ]}
                        >
                            Gallery
                        </Text>
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={{ paddingHorizontal: spacing.lg }}
                        >
                            {gallery.map((uri, i) => (
                                <Image
                                    key={`${uri}-${i}`}
                                    source={{ uri }}
                                    style={styles.galleryImage}
                                />
                            ))}
                        </ScrollView>
                    </View>
                )}

                {/* Contact */}
                <SectionCard
                    title="Contact Information"
                    icon={<UserRound size={18} color={colors.textPrimary} />}
                >
                    {!!service.contactInfo?.fullName && (
                        <InfoRow
                            icon={<UserRound size={16} color={colors.primary} />}
                            label={
                                service.contactInfo.role
                                    ? `Contact (${service.contactInfo.role})`
                                    : 'Contact'
                            }
                            value={service.contactInfo.fullName}
                        />
                    )}
                    {!!phone && (
                        <InfoRow
                            icon={<Phone size={16} color={colors.primary} />}
                            label="Phone"
                            value={`+91 ${phone}`}
                            onPress={handleCall}
                        />
                    )}
                    {!!service.contactInfo?.secondaryMobile && (
                        <InfoRow
                            icon={<Mail size={16} color={colors.primary} />}
                            label="Alternate phone"
                            value={`+91 ${service.contactInfo.secondaryMobile}`}
                            onPress={() =>
                                Linking.openURL(`tel:${service.contactInfo?.secondaryMobile}`)
                            }
                        />
                    )}
                    {!!service.officeAddress && (
                        <InfoRow
                            icon={<MapPin size={16} color={colors.primary} />}
                            label="Office address"
                            value={`${service.officeAddress}${
                                service.pincode ? ` – ${service.pincode}` : ''
                            }`}
                            onPress={() =>
                                Linking.openURL(
                                    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                        `${service.officeAddress}, ${service.city ?? ''}`,
                                    )}`,
                                )
                            }
                        />
                    )}
                    <Pressable
                        style={({ pressed }) => [styles.chatBtn, pressed && { opacity: 0.85 }]}
                        onPress={handleRequestQuote}
                    >
                        <MessageCircle size={18} color={colors.primaryDark} />
                        <Text style={styles.chatBtnText}>Chat with Vendor</Text>
                    </Pressable>
                </SectionCard>
            </ScrollView>

            {/* Bottom action bar */}
            <View style={[styles.bottomBar, { paddingBottom: spacing.md }]}>
                <Pressable
                    style={({ pressed }) => [
                        styles.outlineBtn,
                        { flex: 1 },
                        pressed && { opacity: 0.8 },
                    ]}
                    onPress={handleCall}
                    disabled={!phone}
                >
                    <Phone size={17} color={colors.primaryDark} />
                    <Text style={styles.outlineBtnText}>Call</Text>
                </Pressable>
                <View style={{ width: spacing.sm }} />
                <Pressable
                    style={({ pressed }) => [
                        styles.outlineBtn,
                        { flex: 1.3 },
                        pressed && { opacity: 0.8 },
                    ]}
                    onPress={handleRequestQuote}
                >
                    <FileText size={17} color={colors.primaryDark} />
                    <Text style={styles.outlineBtnText}>Get Quote</Text>
                </Pressable>
                <View style={{ width: spacing.sm }} />
                <Pressable
                    style={({ pressed }) => [
                        styles.primaryBtn,
                        { flex: 1.5 },
                        bookingStopped && styles.primaryBtnDisabled,
                        !bookingStopped && pressed && { backgroundColor: colors.primaryDark },
                    ]}
                    onPress={handleBookNow}
                    disabled={bookingStopped}
                >
                    <Text style={styles.primaryBtnText}>
                        {bookingStopped ? 'Unavailable' : 'Book Now'}
                    </Text>
                </Pressable>
            </View>
        </View>
    );
};

export default ServiceDetailScreen;

/* ----------------------------- Styles ----------------------------- */

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.background,
        padding: spacing.xl,
    },
    row: { flexDirection: 'row', alignItems: 'center' },

    /* hero */
    hero: { height: 240, backgroundColor: colors.primarySoft },
    heroImage: { width: '100%', height: '100%' },
    heroPlaceholder: {
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primaryLight,
    },
    heroActions: {
        position: 'absolute',
        left: spacing.lg,
        right: spacing.lg,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    iconButton: {
        width: 40,
        height: 40,
        borderRadius: radius.pill,
        backgroundColor: 'rgba(255,255,255,0.95)',
        alignItems: 'center',
        justifyContent: 'center',
    },

    /* title */
    titleBlock: {
        marginTop: -radius.lg,
        backgroundColor: colors.surface,
        borderTopLeftRadius: radius.lg + 8,
        borderTopRightRadius: radius.lg + 8,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.xl,
    },
    title: { ...typography.h2, color: colors.textPrimary, flex: 1 },
    verifiedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.primarySoft,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs + 1,
        borderRadius: radius.pill,
        marginRight: spacing.sm,
    },
    verifiedText: {
        ...typography.caption,
        color: colors.primaryDark,
        fontWeight: '600',
        marginLeft: spacing.xs,
    },
    categoryBadge: {
        backgroundColor: colors.background,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs + 1,
        borderRadius: radius.pill,
    },
    categoryText: { ...typography.caption, color: colors.textSecondary, fontWeight: '500' },

    /* banner */
    banner: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginHorizontal: spacing.lg,
        marginTop: spacing.lg,
        padding: spacing.lg,
        backgroundColor: colors.primarySoft,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.primaryLight,
    },
    bannerTitle: { ...typography.body, fontWeight: '600', color: colors.textPrimary },
    bannerText: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },

    /* stats */
    statsCard: {
        flexDirection: 'row',
        marginHorizontal: spacing.lg,
        marginTop: spacing.lg,
        paddingVertical: spacing.lg,
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
    },
    statItem: { flex: 1, alignItems: 'center', paddingHorizontal: spacing.xs },
    statIcon: {
        width: 36,
        height: 36,
        borderRadius: radius.pill,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.sm,
    },
    statValue: { ...typography.body, fontWeight: '700', color: colors.textPrimary },
    statLabel: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
    statDivider: { width: 1, backgroundColor: colors.divider, marginVertical: spacing.xs },

    /* cards */
    card: {
        marginHorizontal: spacing.lg,
        marginTop: spacing.lg,
        padding: spacing.lg,
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.md,
        gap: spacing.sm,
    },
    cardTitle: { ...typography.subtitle, fontWeight: '600', color: colors.textPrimary },
    bodyText: { ...typography.body, color: colors.textSecondary },
    mutedText: { ...typography.caption, color: colors.textMuted },

    chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
    chip: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs + 2,
        borderRadius: radius.pill,
        backgroundColor: colors.primarySoft,
        borderWidth: 1,
        borderColor: colors.primaryLight,
    },
    chipText: { ...typography.caption, color: colors.textPrimary },

    highlightRow: { marginTop: spacing.lg, gap: spacing.sm },
    highlight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    highlightText: { ...typography.body, color: colors.textSecondary },

    /* packages */
    packageRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md },
    packageRowBorder: { borderTopWidth: 1, borderTopColor: colors.divider },
    packageName: {
        ...typography.body,
        fontWeight: '600',
        color: colors.textPrimary,
        marginBottom: 2,
    },
    packagePrice: { ...typography.subtitle, fontWeight: '700', color: colors.primaryDark },

    /* coupons */
    couponRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
    couponCode: {
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.xs + 2,
        borderRadius: radius.sm,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: colors.primary,
        backgroundColor: colors.primarySoft,
    },
    couponCodeText: { ...typography.caption, fontWeight: '700', color: colors.primaryDark },

    /* hours */
    todayPill: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        backgroundColor: colors.primarySoft,
        paddingHorizontal: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.pill,
        marginBottom: spacing.md,
    },
    dot: { width: 8, height: 8, borderRadius: 4, marginRight: spacing.sm },
    todayText: { ...typography.caption, fontWeight: '600', color: colors.textPrimary },
    hoursRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: spacing.sm - 2,
    },
    hoursDay: { ...typography.body, color: colors.textSecondary },
    hoursTime: { ...typography.body, color: colors.textSecondary },
    hoursToday: { color: colors.textPrimary, fontWeight: '700' },

    /* gallery */
    galleryImage: {
        width: 150,
        height: 110,
        borderRadius: radius.md,
        marginRight: spacing.md,
        backgroundColor: colors.primaryLight,
    },

    /* contact */
    infoRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: spacing.sm },
    infoIcon: {
        width: 34,
        height: 34,
        borderRadius: radius.pill,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.md,
    },
    infoLabel: { ...typography.caption, color: colors.textMuted },
    infoValue: { ...typography.body, color: colors.textPrimary, fontWeight: '500', marginTop: 1 },
    chatBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        marginTop: spacing.lg,
        paddingVertical: spacing.md + 2,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.primary,
    },
    chatBtnText: { ...typography.body, fontWeight: '600', color: colors.primaryDark },

    /* bottom bar */
    bottomBar: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        flexDirection: 'row',
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    outlineBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs + 2,
        height: 48,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.primary,
        backgroundColor: colors.surface,
    },
    outlineBtnText: { ...typography.body, fontWeight: '600', color: colors.primaryDark },
    primaryBtn: {
        height: 48,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.md,
        backgroundColor: colors.primary,
        ...(shadows.button as object),
    },
    primaryBtnDisabled: {
        backgroundColor: colors.border,
        shadowOpacity: 0,
        elevation: 0,
    },
    primaryBtnText: { ...typography.body, fontWeight: '700', color: colors.textOnPrimary },
});
