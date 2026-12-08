import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Linking,
    Platform,
    Pressable,
    RefreshControl,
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
    IndianRupee,
    LucideIcon,
    Mail,
    Phone,
    Repeat,
    Search,
    Users,
    X,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { VenueTabParamList } from '@/types/VenueTabParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useGetVenueCustomers } from '../customer.hook';

type CustomerScreenProps = NativeBottomTabScreenProps<VenueTabParamList, 'Customers'>;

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

const formatDate = (value?: string) => {
    if (!value) return '';
    const d = new Date(value);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const valid = (v?: string) => !!v && v.trim().toUpperCase() !== 'N/A';

const AVATAR_COLORS = [
    { color: '#1F62B8', bg: '#DCE9F9' },
    { color: '#2F7D32', bg: '#DDF0DE' },
    { color: '#B7791F', bg: '#FBEBC8' },
    { color: '#5B3FC4', bg: '#E4DDF8' },
    { color: '#0E7490', bg: '#D3EFF6' },
];

const StatCard: React.FC<{
    Icon: LucideIcon;
    label: string;
    value: string | number;
    color: string;
    bg: string;
}> = ({ Icon, label, value, color, bg }) => (
    <View style={styles.statCard}>
        <View style={[styles.statIcon, { backgroundColor: bg }]}>
            <Icon size={16} color={color} strokeWidth={1.9} />
        </View>
        <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
            {value}
        </Text>
        <Text style={styles.statLabel} numberOfLines={1}>
            {label}
        </Text>
    </View>
);

const CustomerCard: React.FC<{ customer: any; index: number }> = ({ customer, index }) => {
    const a = AVATAR_COLORS[index % AVATAR_COLORS.length];
    const name = customer?.name || 'Customer';
    const place = [customer?.city, customer?.state].filter(valid).join(', ');
    const venues: string[] = customer?.venues ?? [];
    const repeat = Number(customer?.totalBookings ?? 0) > 1;

    return (
        <View style={styles.card}>
            <View style={styles.cardTop}>
                <View style={[styles.avatar, { backgroundColor: a.bg }]}>
                    <Text style={[styles.avatarText, { color: a.color }]}>
                        {name.charAt(0).toUpperCase()}
                    </Text>
                </View>
                <View style={styles.cardText}>
                    <Text style={styles.name} numberOfLines={1}>
                        {name}
                    </Text>
                    <Text style={styles.sub} numberOfLines={1}>
                        {customer?.customerId}
                        {place ? `  ·  ${place}` : ''}
                    </Text>
                </View>
                {repeat && (
                    <View style={styles.chip}>
                        <Text style={styles.chipText}>Repeat</Text>
                    </View>
                )}
            </View>

            <View style={styles.contactRow}>
                {valid(customer?.phone) && (
                    <Pressable
                        style={({ pressed }) => [styles.contact, pressed && { opacity: 0.6 }]}
                        onPress={() => Linking.openURL(`tel:${customer.phone}`)}
                        hitSlop={6}
                    >
                        <Phone size={12} color={colors.primary} strokeWidth={2} />
                        <Text style={styles.contactText}>{customer.phone}</Text>
                    </Pressable>
                )}
                {valid(customer?.email) && (
                    <Pressable
                        style={({ pressed }) => [
                            styles.contact,
                            { flex: 1 },
                            pressed && { opacity: 0.6 },
                        ]}
                        onPress={() => Linking.openURL(`mailto:${customer.email}`)}
                        hitSlop={6}
                    >
                        <Mail size={12} color={colors.primary} strokeWidth={2} />
                        <Text style={styles.contactText} numberOfLines={1}>
                            {customer.email}
                        </Text>
                    </Pressable>
                )}
            </View>

            <View style={styles.metrics}>
                <View style={styles.metric}>
                    <Text style={styles.metricValue}>{customer?.totalBookings ?? 0}</Text>
                    <Text style={styles.metricLabel}>Bookings</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.metric}>
                    <Text style={styles.metricValue}>{formatINR(customer?.totalAmount)}</Text>
                    <Text style={styles.metricLabel}>Spent</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.metric}>
                    <Text style={styles.metricValue}>{formatDate(customer?.lastBookingDate)}</Text>
                    <Text style={styles.metricLabel}>Last booking</Text>
                </View>
            </View>

            {!!venues.length && (
                <View style={styles.venueRow}>
                    <Building2 size={12} color={colors.textMuted} strokeWidth={2} />
                    <Text style={styles.venueText} numberOfLines={1}>
                        {venues.join(' • ')}
                    </Text>
                </View>
            )}
        </View>
    );
};

const CustomerScreen = ({ navigation }: CustomerScreenProps) => {
    const insets = useSafeAreaInsets();
    const { data: customerData, isLoading, isRefetching, refetch } = useGetVenueCustomers();
    const [query, setQuery] = useState('');

    const stats = customerData?.stats;
    const customers: any[] = customerData?.customers ?? [];

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return customers;
        return customers.filter(c =>
            [c?.name, c?.phone, c?.email, c?.customerId].some(v =>
                String(v ?? '')
                    .toLowerCase()
                    .includes(q),
            ),
        );
    }, [customers, query]);

    const header = (
        <View>
            <Text style={styles.title}>Customers</Text>
            <Text style={styles.titleSub}>People who have booked your venues</Text>

            <View style={styles.grid}>
                <StatCard
                    Icon={Users}
                    label="Customers"
                    value={stats?.totalCustomers ?? 0}
                    color="#1F62B8"
                    bg="#DCE9F9"
                />
                <StatCard
                    Icon={Repeat}
                    label="Repeat"
                    value={stats?.repeatCustomers ?? 0}
                    color="#5B3FC4"
                    bg="#E4DDF8"
                />
                <StatCard
                    Icon={IndianRupee}
                    label="Total spent"
                    value={formatINR(stats?.totalSpent)}
                    color={colors.primary}
                    bg="#FDE6CC"
                />
            </View>

            <View style={styles.search}>
                <Search size={16} color={colors.textMuted} strokeWidth={2} />
                <TextInput
                    value={query}
                    onChangeText={setQuery}
                    placeholder="Search name, phone or email"
                    placeholderTextColor={colors.textMuted}
                    style={styles.searchInput}
                    autoCorrect={false}
                />
                {!!query && (
                    <Pressable onPress={() => setQuery('')} hitSlop={8}>
                        <X size={16} color={colors.textMuted} strokeWidth={2} />
                    </Pressable>
                )}
            </View>
        </View>
    );

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.getParent()?.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => console.log('pending')}
            />

            {isLoading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={filtered}
                    keyExtractor={(c, i) => c?.customerId ?? String(i)}
                    renderItem={({ item, index }) => <CustomerCard customer={item} index={index} />}
                    ListHeaderComponent={header}
                    ListEmptyComponent={
                        <View style={styles.empty}>
                            <CalendarCheck size={26} color={colors.textMuted} strokeWidth={1.5} />
                            <Text style={styles.emptyTitle}>
                                {query ? 'No matches found' : 'No customers yet'}
                            </Text>
                            <Text style={styles.emptySub}>
                                {query
                                    ? 'Try a different name, phone or email.'
                                    : 'Customers will appear here after their first booking.'}
                            </Text>
                        </View>
                    }
                    keyboardShouldPersistTaps="handled"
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

export default CustomerScreen;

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
    },

    grid: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
    statCard: {
        flex: 1,
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    statIcon: {
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    statValue: {
        fontSize: 17,
        fontWeight: '700',
        color: colors.textPrimary,
        marginTop: spacing.sm,
    },
    statLabel: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 1 },

    search: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginTop: spacing.md,
        marginBottom: spacing.md,
        paddingHorizontal: spacing.md,
        height: 44,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: colors.border,
    },
    searchInput: {
        flex: 1,
        fontSize: 14,
        color: colors.textPrimary,
        paddingVertical: 0,
    },

    card: {
        padding: spacing.md,
        marginBottom: spacing.sm,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    cardTop: { flexDirection: 'row', alignItems: 'center' },
    avatar: {
        width: 42,
        height: 42,
        borderRadius: 21,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: { fontSize: 17, fontWeight: '700' },
    cardText: { flex: 1, marginLeft: spacing.md, marginRight: spacing.sm },
    name: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    sub: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 1 },

    chip: {
        paddingVertical: 2,
        paddingHorizontal: 8,
        borderRadius: radius.pill,
        backgroundColor: '#E4DDF8',
    },
    chipText: { fontSize: 10.5, fontWeight: '700', color: '#5B3FC4' },

    contactRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.lg,
        marginTop: spacing.sm,
    },
    contact: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    contactText: { ...typography.caption, fontSize: 12, color: colors.textSecondary },

    metrics: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.md,
        backgroundColor: colors.primarySoft,
    },
    metric: { flex: 1, alignItems: 'center' },
    metricValue: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
    metricLabel: { ...typography.caption, fontSize: 10.5, color: colors.textMuted, marginTop: 1 },
    divider: { width: 1, height: 28, backgroundColor: colors.divider },

    venueRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: spacing.sm },
    venueText: { flex: 1, ...typography.caption, fontSize: 11.5, color: colors.textMuted },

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
