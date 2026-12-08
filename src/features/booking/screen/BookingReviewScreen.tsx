import React from 'react';
import {
    ActivityIndicator,
    Image,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Building2, CalendarDays, ChevronLeft, Clock, MapPin, Users } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { useToast } from '@/providers/ToastProvider';
import { RootStackParamList } from '@/types/RootStackParamList';
import { useGetMe } from '@/features/profile/profile.hook';
import { CreateBookingPayload } from '@/services/booking/booking.type';
import { useCreateVenueBooking } from '../booking.hook';

type BookingReviewScreenProps = NativeStackScreenProps<RootStackParamList, 'BookingReview'>;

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

const formatINR = (v?: number): string => {
    const n = Math.round(Number(v) || 0);
    const s = Math.abs(n).toString();
    const rest = s.slice(0, -3);
    return `${n < 0 ? '-' : ''}₹${
        rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},` : ''
    }${s.slice(-3)}`;
};

const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const fmtDate = (s: string) => {
    const d = new Date(`${s}T00:00:00`);
    return isNaN(d.getTime())
        ? s
        : `${WEEK[d.getDay()]}, ${d.getDate()} ${MONTH[d.getMonth()]} ${d.getFullYear()}`;
};
const fmt12 = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return `${h % 12 || 12}:${String(m || 0).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
};
const TYPE_LABEL: Record<string, string> = {
    hourly: 'Hourly',
    halfday: 'Half day',
    fullday: 'Full day',
    perpax: 'Per pax',
    custom: 'Custom',
};

const Card: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <View style={styles.card}>
        <Text style={styles.cardTitle}>{title}</Text>
        {children}
    </View>
);

const Line: React.FC<{ label: string; value: string; bold?: boolean }> = ({
    label,
    value,
    bold,
}) => (
    <View style={styles.line}>
        <Text style={[styles.lineLabel, bold && styles.bold]}>{label}</Text>
        <Text style={[styles.lineValue, bold && { color: colors.primary, fontSize: 16 }]}>
            {value}
        </Text>
    </View>
);

const BookingReviewScreen = ({ navigation, route }: BookingReviewScreenProps) => {
    const insets = useSafeAreaInsets();
    const toast = useToast();
    const draft = route.params.draft;
    const { data: me } = useGetMe();
    const { mutate: createBooking, isPending } = useCreateVenueBooking();

    const pb = draft.priceBreakdown;
    const sa = draft.selectedAmenities;
    const cd = draft.customerDetails;

    const addOns = [
        ...sa.basic
            .filter(a => a.type === 'Paid')
            .map(a => ({ name: a.name, qty: a.quantity, total: a.total })),
        ...sa.beverages.map(a => ({ name: a.name, qty: a.quantity, total: a.total })),
        ...sa.refreshmentFood.map(a => ({ name: a.name, qty: a.quantity, total: a.total })),
        ...sa.lunchThalis.map(a => ({ name: a.thaliType, qty: a.quantity, total: a.total })),
        ...sa.additional.map(a => ({ name: a.name, qty: a.quantity, total: a.total })),
    ];
    const included = sa.basic.filter(a => a.type === 'Included').length;

    const handleConfirm = () => {
        const payload: CreateBookingPayload = {
            venue: draft.venueId,
            customer: me?.user?._id ?? '',
            bookingDate: draft.bookingDate,
            startTime: draft.startTime,
            endTime: draft.endTime,
            bookingType: draft.bookingType,
            amount: draft.amount,
            ownerEarnings: draft.ownerEarnings,
            selectedAmenities: draft.selectedAmenities,
            amenitiesTotal: draft.amenitiesTotal,
            priceBreakdown: draft.priceBreakdown,
            customerDetails: draft.customerDetails,
            status: 'pending',
            paymentStatus: 'pending',
        };

        createBooking(payload, {
            onSuccess: (res: any) => {
                const b = res?.booking ?? res?.data?.booking ?? {};
                navigation.replace('BookingConfirmed', {
                    bookingNumber: b.bookingNumber ?? b.bookingId ?? b._id,
                    venueName: draft.venueName,
                    bookingDate: draft.bookingDate,
                    startTime: draft.startTime,
                    endTime: draft.endTime,
                    amount: draft.amount,
                    guestCount: draft.guestCount,
                    bookingType: draft.bookingType,
                    confirmationHours: draft.confirmationHours,
                });
            },
            onError: (error: any) =>
                toast.error(error?.message || 'Could not create your booking.', 'Booking failed'),
        });
    };

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <Pressable onPress={() => navigation.goBack()} hitSlop={8} style={styles.backBtn}>
                    <ChevronLeft size={20} color={colors.textPrimary} strokeWidth={2.2} />
                </Pressable>
                <View style={{ flex: 1 }}>
                    <Text style={styles.title}>Review booking</Text>
                    <Text style={styles.subtitle}>
                        Step 2 of 2 · Check everything before you confirm
                    </Text>
                </View>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xl }}
            >
                <View style={styles.venueCard}>
                    {draft.venueImage ? (
                        <Image source={{ uri: draft.venueImage }} style={styles.venueImage} />
                    ) : (
                        <View
                            style={[
                                styles.venueImage,
                                {
                                    backgroundColor: colors.primaryLight,
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                },
                            ]}
                        >
                            <Building2 size={24} color={colors.primary} strokeWidth={1.6} />
                        </View>
                    )}
                    <View style={{ flex: 1, marginLeft: spacing.md, justifyContent: 'center' }}>
                        <Text style={styles.venueName} numberOfLines={2}>
                            {draft.venueName}
                        </Text>
                        {!!draft.venueLocation && (
                            <View style={styles.meta}>
                                <MapPin size={12} color={colors.textMuted} strokeWidth={2} />
                                <Text style={styles.metaText} numberOfLines={1}>
                                    {draft.venueLocation}
                                </Text>
                            </View>
                        )}
                    </View>
                </View>

                <Card title="Booking details">
                    <View style={styles.detailRow}>
                        <CalendarDays size={16} color={colors.primary} strokeWidth={2} />
                        <Text style={styles.detailText}>{fmtDate(draft.bookingDate)}</Text>
                    </View>
                    <View style={styles.detailRow}>
                        <Clock size={16} color={colors.primary} strokeWidth={2} />
                        <Text style={styles.detailText}>
                            {fmt12(draft.startTime)} – {fmt12(draft.endTime)} ·{' '}
                            {draft.durationHours} hrs
                        </Text>
                    </View>
                    <View style={styles.detailRow}>
                        <Users size={16} color={colors.primary} strokeWidth={2} />
                        <Text style={styles.detailText}>
                            {draft.guestCount} guests{cd.eventType ? ` · ${cd.eventType}` : ''}
                        </Text>
                    </View>
                    <View style={styles.tags}>
                        <View style={styles.tag}>
                            <Text style={styles.tagText}>{draft.pricingModel}</Text>
                        </View>
                        <View style={styles.tag}>
                            <Text style={styles.tagText}>
                                {TYPE_LABEL[draft.bookingType] ?? draft.bookingType}
                            </Text>
                        </View>
                    </View>
                    {!!cd.specialRequirements && (
                        <Text style={styles.note}>Note: {cd.specialRequirements}</Text>
                    )}
                </Card>

                {(addOns.length > 0 || included > 0 || !!sa.parking) && (
                    <Card title="Add-ons">
                        {addOns.map((a, i) => (
                            <Line
                                key={`${a.name}-${i}`}
                                label={`${a.name}${(a.qty ?? 1) > 1 ? ` × ${a.qty}` : ''}`}
                                value={formatINR(a.total)}
                            />
                        ))}
                        {!!sa.parking && (
                            <Line
                                label={`Parking (${sa.parking.cars ?? 0} car, ${
                                    sa.parking.twoWheelers ?? 0
                                } bike)`}
                                value={sa.parking.charges ? formatINR(sa.parking.charges) : 'Free'}
                            />
                        )}
                        {included > 0 && (
                            <Text style={styles.note}>
                                {included} amenities included with your booking
                            </Text>
                        )}
                    </Card>
                )}

                <Card title="Contact details">
                    <Line label="Name" value={cd.name ?? ''} />
                    <Line label="Mobile" value={cd.phone ?? ''} />
                    <Line label="Email" value={cd.email ?? ''} />
                </Card>

                <Card title="Price details">
                    <Line
                        label={`Venue rent (${draft.pricingModel})`}
                        value={formatINR(pb.basePrice)}
                    />
                    {!!pb.amenitiesTotal && (
                        <Line label="Add-ons" value={formatINR(pb.amenitiesTotal)} />
                    )}
                    {!!pb.parkingCharges && (
                        <Line label="Parking" value={formatINR(pb.parkingCharges)} />
                    )}
                    {!!pb.gst && <Line label={`GST (${pb.gstRate}%)`} value={formatINR(pb.gst)} />}
                    {!!pb.platformFeeTotal && (
                        <Line label="Platform fee + GST" value={formatINR(pb.platformFeeTotal)} />
                    )}
                    {!!pb.discount && (
                        <Line label="Discount" value={`-${formatINR(pb.discount)}`} />
                    )}
                    <View style={styles.divider} />
                    <Line label="Total payable" value={formatINR(draft.amount)} bold />
                </Card>

                <View style={styles.info}>
                    <Text style={styles.infoText}>
                        Your booking will be sent to the venue owner for confirmation
                        {draft.confirmationHours ? ` within ${draft.confirmationHours} hours` : ''}.
                    </Text>
                </View>
            </ScrollView>

            <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.sm }]}>
                <View style={{ flex: 1 }}>
                    <Text style={styles.bottomLabel}>Total</Text>
                    <Text style={styles.bottomValue}>{formatINR(draft.amount)}</Text>
                </View>
                <Pressable
                    onPress={handleConfirm}
                    disabled={isPending}
                    style={({ pressed }) => [
                        styles.cta,
                        pressed && { backgroundColor: colors.primaryDark },
                        isPending && { opacity: 0.7 },
                    ]}
                >
                    {isPending ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                        <Text style={styles.ctaText}>Confirm booking</Text>
                    )}
                </Pressable>
            </View>
        </View>
    );
};

export default BookingReviewScreen;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
    },
    backBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: { ...typography.h2, fontSize: 20, fontWeight: '700', color: colors.textPrimary },
    subtitle: { ...typography.body, fontSize: 12.5, color: colors.textSecondary, marginTop: 2 },

    venueCard: {
        flexDirection: 'row',
        padding: spacing.sm,
        marginTop: spacing.xs,
        borderRadius: radius.lg,
        backgroundColor: colors.primaryLight,
    },
    venueImage: { width: 72, height: 72, borderRadius: radius.md },
    venueName: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
    metaText: { ...typography.caption, fontSize: 11.5, color: colors.textSecondary, flexShrink: 1 },

    card: {
        marginTop: spacing.md,
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    cardTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: colors.textPrimary,
        marginBottom: spacing.sm,
    },

    detailRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 5 },
    detailText: { fontSize: 13.5, fontWeight: '500', color: colors.textPrimary },
    tags: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
    tag: {
        paddingVertical: 3,
        paddingHorizontal: 10,
        borderRadius: radius.pill,
        backgroundColor: '#DCE9F9',
    },
    tagText: { fontSize: 11, fontWeight: '600', color: '#1F62B8' },
    note: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: spacing.sm },

    line: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 4,
        gap: spacing.md,
    },
    lineLabel: { flex: 1, ...typography.body, fontSize: 13, color: colors.textSecondary },
    lineValue: { fontSize: 13, fontWeight: '600', color: colors.textPrimary },
    bold: { fontWeight: '700', color: colors.textPrimary },
    divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm },

    info: {
        marginTop: spacing.md,
        padding: spacing.md,
        borderRadius: radius.md,
        backgroundColor: colors.primarySoft,
    },
    infoText: { fontSize: 12, fontWeight: '500', color: colors.textSecondary },

    bottom: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        backgroundColor: '#FFFFFF',
    },
    bottomLabel: { ...typography.caption, fontSize: 11.5, color: colors.textMuted },
    bottomValue: { fontSize: 20, fontWeight: '700', color: colors.textPrimary },
    cta: {
        height: 48,
        paddingHorizontal: spacing.xl,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    ctaText: { ...typography.button, fontSize: 15, color: colors.textOnPrimary },
});
