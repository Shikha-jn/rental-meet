import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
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
import { DrawerScreenProps } from '@react-navigation/drawer';
import {
    Building2,
    CalendarDays,
    ChevronDown,
    ChevronUp,
    Clock,
    Inbox,
    Mail,
    MapPin,
    Phone,
    Search,
    Users,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { VenueDrawerParamList } from '@/types/VenueDrawerParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useGetOwnerEnquiries } from '../venue.hook';

type VenueEnquiryScreenProps = DrawerScreenProps<VenueDrawerParamList, 'Enquiries'>;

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

const STATUS_STYLE: Record<string, { label: string; color: string; bg: string }> = {
    pending: { label: 'Pending', color: '#B7791F', bg: '#FBEBC8' },
    contacted: { label: 'Contacted', color: '#1F62B8', bg: '#DCE9F9' },
    converted: { label: 'Converted', color: '#2F7D32', bg: '#DDF0DE' },
    cancelled: { label: 'Cancelled', color: '#E5383B', bg: '#FDE0E0' },
};

const FILTERS = ['all', 'pending', 'contacted', 'converted', 'cancelled'];

const statusStyle = (status?: string) =>
    STATUS_STYLE[String(status ?? '').toLowerCase()] ?? {
        label: status ? String(status).replace(/^./, c => c.toUpperCase()) : 'Unknown',
        color: '#3F4A66',
        bg: '#E6E9F2',
    };

const BOOKING_TYPE: Record<string, string> = {
    hourly: 'Hourly',
    halfday: 'Half day',
    fullday: 'Full day',
};

const formatDate = (value?: string) => {
    if (!value) return '';
    const d = new Date(value);
    return isNaN(d.getTime())
        ? ''
        : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const formatTime = (t?: string) => {
    if (!t) return '';
    if (/am|pm/i.test(t)) return t.toUpperCase();
    const [h, m] = t.split(':').map(Number);
    if (!Number.isFinite(h)) return t;
    const suffix = h >= 12 ? 'PM' : 'AM';
    return `${h % 12 || 12}:${String(m || 0).padStart(2, '0')} ${suffix}`;
};

const StatusChip: React.FC<{ status?: string }> = ({ status }) => {
    const s = statusStyle(status);
    return (
        <View style={[styles.chip, { backgroundColor: s.bg }]}>
            <Text style={[styles.chipText, { color: s.color }]}>{s.label}</Text>
        </View>
    );
};

const Meta: React.FC<{ Icon: any; text: string }> = ({ Icon, text }) =>
    text ? (
        <View style={styles.meta}>
            <Icon size={12} color={colors.textMuted} strokeWidth={2} />
            <Text style={styles.metaText} numberOfLines={1}>
                {text}
            </Text>
        </View>
    ) : null;

const PriceRow: React.FC<{ label: string; value: number; bold?: boolean }> = ({
    label,
    value,
    bold,
}) => (
    <View style={styles.priceRow}>
        <Text style={[styles.priceLabel, bold && styles.priceBold]}>{label}</Text>
        <Text style={[styles.priceValue, bold && { color: colors.primary }]}>
            {formatINR(value)}
        </Text>
    </View>
);

const EnquiryCard: React.FC<{ item: any }> = ({ item }) => {
    const [open, setOpen] = useState(false);
    const c = item?.customerDetails ?? {};
    const b = item?.bookingDetails ?? {};
    const p = item?.priceBreakdown ?? {};
    const a = item?.selectedAmenities ?? {};

    const paid: any[] = (a.basic ?? []).filter((x: any) => x?.type === 'Paid');
    const extras = [
        ...(a.beverages ?? []),
        ...(a.refreshmentFood ?? []),
        ...(a.lunchThalis ?? []),
        ...(a.additional ?? []),
    ];
    const time = [formatTime(b.startTime), formatTime(b.endTime)].filter(Boolean).join(' – ');
    const guests = b.guests ?? c.guestCount;
    const request = b.specialRequests || c.specialRequirements || item?.notes;

    return (
        <View style={styles.card}>
            <Pressable onPress={() => setOpen(o => !o)} style={styles.cardTop}>
                <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                        {(c.name || '?').trim().charAt(0).toUpperCase()}
                    </Text>
                </View>
                <View style={styles.cardBody}>
                    <View style={styles.row}>
                        <Text style={styles.name} numberOfLines={1}>
                            {c.name || 'Customer'}
                        </Text>
                        <StatusChip status={item?.status} />
                    </View>
                    <Text style={styles.enqNo}>{item?.enquiryNumber}</Text>
                    <Meta Icon={Building2} text={item?.venue?.businessName} />
                    <Meta Icon={CalendarDays} text={formatDate(b.date ?? b.bookingDate)} />
                    <Meta
                        Icon={Clock}
                        text={[time, BOOKING_TYPE[b.bookingType] ?? b.bookingType]
                            .filter(Boolean)
                            .join('  ·  ')}
                    />
                </View>
            </Pressable>

            <View style={styles.footer}>
                <View>
                    <Text style={styles.footerLabel}>Estimated total</Text>
                    <Text style={styles.amount}>{formatINR(item?.estimatedAmount ?? p.total)}</Text>
                </View>
                <Pressable onPress={() => setOpen(o => !o)} hitSlop={8} style={styles.toggle}>
                    <Text style={styles.toggleText}>{open ? 'Hide' : 'Details'}</Text>
                    {open ? (
                        <ChevronUp size={14} color={colors.primary} strokeWidth={2.2} />
                    ) : (
                        <ChevronDown size={14} color={colors.primary} strokeWidth={2.2} />
                    )}
                </Pressable>
            </View>

            {open && (
                <View style={styles.details}>
                    <View style={styles.contactRow}>
                        {!!c.phone && (
                            <Pressable
                                style={styles.contactBtn}
                                onPress={() => Linking.openURL(`tel:${c.phone}`)}
                            >
                                <Phone size={14} color="#0E7490" strokeWidth={2} />
                                <Text style={styles.contactText}>{c.phone}</Text>
                            </Pressable>
                        )}
                        {!!c.email && (
                            <Pressable
                                style={[styles.contactBtn, { flex: 1.4 }]}
                                onPress={() => Linking.openURL(`mailto:${c.email}`)}
                            >
                                <Mail size={14} color="#5B3FC4" strokeWidth={2} />
                                <Text style={styles.contactText} numberOfLines={1}>
                                    {c.email}
                                </Text>
                            </Pressable>
                        )}
                    </View>

                    <View style={styles.infoGrid}>
                        <Meta
                            Icon={Users}
                            text={guests ? `${guests} guest${guests > 1 ? 's' : ''}` : ''}
                        />
                        <Meta
                            Icon={MapPin}
                            text={[item?.venue?.location?.area, item?.venue?.location?.city]
                                .filter(Boolean)
                                .join(', ')}
                        />
                    </View>
                    {!!c.company && <Text style={styles.infoLine}>Company: {c.company}</Text>}
                    {!!c.gstin && <Text style={styles.infoLine}>GSTIN: {c.gstin}</Text>}
                    {!!(b.purpose || c.eventType) && (
                        <Text style={styles.infoLine}>Purpose: {b.purpose || c.eventType}</Text>
                    )}
                    {!!request && <Text style={styles.infoLine}>Note: {request}</Text>}

                    {(paid.length > 0 || extras.length > 0) && (
                        <>
                            <Text style={styles.subTitle}>Selected add-ons</Text>
                            <View style={styles.tags}>
                                {[...paid, ...extras].map((x: any, i: number) => (
                                    <View key={`${x.name}-${i}`} style={styles.tag}>
                                        <Text style={styles.tagText}>
                                            {x.name}
                                            {x.quantity > 1 ? ` ×${x.quantity}` : ''}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </>
                    )}

                    <Text style={styles.subTitle}>Price breakdown</Text>
                    <PriceRow
                        label={p.pricingModel ? `Base (${p.pricingModel})` : 'Base price'}
                        value={p.basePrice ?? 0}
                    />
                    {!!p.amenitiesTotal && (
                        <PriceRow label="Amenities & food" value={p.amenitiesTotal} />
                    )}
                    {!!p.parkingCharges && <PriceRow label="Parking" value={p.parkingCharges} />}
                    {!!p.gst && <PriceRow label={`GST (${p.gstRate ?? 18}%)`} value={p.gst} />}
                    {!!p.discount && <PriceRow label="Discount" value={-p.discount} />}
                    {!!p.platformFeeTotal && (
                        <PriceRow label="Platform fee + GST" value={p.platformFeeTotal} />
                    )}
                    <View style={styles.divider} />
                    <PriceRow label="Total" value={p.total ?? item?.estimatedAmount ?? 0} bold />
                    <Text style={styles.created}>Received {formatDate(item?.createdAt)}</Text>
                </View>
            )}
        </View>
    );
};

const VenueEnquiryScreen = ({ navigation }: VenueEnquiryScreenProps) => {
    const insets = useSafeAreaInsets();
    const {
        data: ownerEnquiries,
        isLoading: enquiryLoading,
        isRefetching,
        refetch: refetchEnquiry,
    } = useGetOwnerEnquiries();

    const [filter, setFilter] = useState('all');
    const [query, setQuery] = useState('');

    const enquiries: any[] = ownerEnquiries?.enquiries ?? [];

    const counts = useMemo(() => {
        const m: Record<string, number> = {};
        enquiries.forEach(e => {
            const s = String(e?.status ?? 'unknown').toLowerCase();
            m[s] = (m[s] ?? 0) + 1;
        });
        return m;
    }, [enquiries]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return enquiries
            .filter(e => filter === 'all' || String(e?.status ?? '').toLowerCase() === filter)
            .filter(
                e =>
                    !q ||
                    [
                        e?.customerDetails?.name,
                        e?.enquiryNumber,
                        e?.venue?.businessName,
                        e?.customerDetails?.phone,
                    ]
                        .filter(Boolean)
                        .some(v => String(v).toLowerCase().includes(q)),
            )
            .sort((a, b) => +new Date(b?.createdAt ?? 0) - +new Date(a?.createdAt ?? 0));
    }, [enquiries, filter, query]);

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => console.log('pending')}
            />

            {enquiryLoading ? (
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
                            onRefresh={() => refetchEnquiry()}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                >
                    <Text style={styles.title}>Enquiries</Text>
                    <Text style={styles.subtitle}>
                        {enquiries.length} enquir{enquiries.length === 1 ? 'y' : 'ies'} for your
                        venues
                    </Text>

                    <View style={styles.search}>
                        <Search size={16} color={colors.textMuted} strokeWidth={2} />
                        <TextInput
                            value={query}
                            onChangeText={setQuery}
                            placeholder="Search name, phone, enquiry no."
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
                            const n = f === 'all' ? enquiries.length : counts[f] ?? 0;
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
                                        {f === 'all' ? 'All' : statusStyle(f).label} · {n}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </ScrollView>

                    {filtered.length ? (
                        filtered.map(item => <EnquiryCard key={item._id} item={item} />)
                    ) : (
                        <View style={styles.empty}>
                            <Inbox size={26} color={colors.textMuted} strokeWidth={1.5} />
                            <Text style={styles.emptyTitle}>No enquiries found</Text>
                            <Text style={styles.emptySub}>
                                {enquiries.length
                                    ? 'Try a different filter or search.'
                                    : 'New enquiries for your venues will show up here.'}
                            </Text>
                        </View>
                    )}
                </ScrollView>
            )}
        </View>
    );
};

export default VenueEnquiryScreen;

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
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    cardTop: { flexDirection: 'row' },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: { fontSize: 16, fontWeight: '700', color: colors.primary },
    cardBody: { flex: 1, marginLeft: spacing.md },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    name: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    enqNo: { ...typography.caption, fontSize: 11, color: colors.textMuted, marginTop: 1 },
    meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
    metaText: { ...typography.caption, fontSize: 11.5, color: colors.textSecondary, flexShrink: 1 },

    chip: { paddingVertical: 2, paddingHorizontal: 8, borderRadius: radius.pill },
    chipText: { fontSize: 10.5, fontWeight: '700' },

    footer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: spacing.md,
        paddingTop: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    footerLabel: { ...typography.caption, fontSize: 11, color: colors.textMuted },
    amount: { fontSize: 16, fontWeight: '700', color: colors.primary },
    toggle: { flexDirection: 'row', alignItems: 'center', gap: 2 },
    toggleText: { fontSize: 13, fontWeight: '600', color: colors.primary },

    details: {
        marginTop: spacing.md,
        paddingTop: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    contactRow: { flexDirection: 'row', gap: spacing.sm },
    contactBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
        paddingHorizontal: spacing.sm,
        borderRadius: radius.md,
        backgroundColor: colors.primarySoft,
    },
    contactText: { flexShrink: 1, fontSize: 12, fontWeight: '600', color: colors.textPrimary },
    infoGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        columnGap: spacing.lg,
        marginTop: spacing.xs,
    },
    infoLine: { ...typography.caption, fontSize: 12, color: colors.textSecondary, marginTop: 4 },
    subTitle: {
        fontSize: 13,
        fontWeight: '700',
        color: colors.textPrimary,
        marginTop: spacing.md,
        marginBottom: 6,
    },
    tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
    tag: {
        paddingVertical: 3,
        paddingHorizontal: 9,
        borderRadius: radius.pill,
        backgroundColor: '#DCE9F9',
    },
    tagText: { fontSize: 11, fontWeight: '600', color: '#1F62B8' },

    priceRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
    priceLabel: { ...typography.caption, fontSize: 12, color: colors.textSecondary },
    priceValue: { fontSize: 12.5, fontWeight: '600', color: colors.textPrimary },
    priceBold: { fontWeight: '700', color: colors.textPrimary },
    divider: { height: 1, backgroundColor: colors.border, marginTop: spacing.sm, marginBottom: 2 },
    created: {
        ...typography.caption,
        fontSize: 10.5,
        color: colors.textMuted,
        marginTop: spacing.sm,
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
