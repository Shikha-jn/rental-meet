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
import { Building2, CalendarDays, Download, FileText, Search, User } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { VenueDrawerParamList } from '@/types/VenueDrawerParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useGetVenueQuotationDownloads } from '../venue.hook';

type VenueQuotationScreenProps = DrawerScreenProps<VenueDrawerParamList, 'Quotations'>;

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
    return `₹${grouped}`;
};

const formatDate = (value?: string) => {
    if (!value) return '';
    const d = new Date(value);
    return isNaN(d.getTime())
        ? ''
        : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const Meta: React.FC<{ Icon: any; text?: string }> = ({ Icon, text }) =>
    text ? (
        <View style={styles.meta}>
            <Icon size={12} color={colors.textMuted} strokeWidth={2} />
            <Text style={styles.metaText} numberOfLines={1}>
                {text}
            </Text>
        </View>
    ) : null;

const QuotationRow: React.FC<{ item: any }> = ({ item }) => {
    const number = item?.quotationNumber ?? item?.quotationId ?? item?.enquiryNumber ?? 'Quotation';
    const customer =
        item?.customerName ??
        item?.customer?.name ??
        item?.customerDetails?.name ??
        item?.user?.name;
    const venueName = item?.venueName ?? item?.venue?.businessName;
    const amount =
        item?.totalAmount ?? item?.amount ?? item?.estimatedAmount ?? item?.priceBreakdown?.total;
    const date = formatDate(item?.downloadedAt ?? item?.createdAt);
    const url = item?.pdfUrl ?? item?.url ?? item?.fileUrl;

    return (
        <View style={styles.row}>
            <View style={styles.rowIcon}>
                <FileText size={18} color="#1F62B8" strokeWidth={1.8} />
            </View>
            <View style={styles.rowText}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                    {number}
                </Text>
                <Meta Icon={User} text={customer} />
                <Meta Icon={Building2} text={venueName} />
                <Meta Icon={CalendarDays} text={date} />
            </View>
            <View style={styles.rowRight}>
                {amount != null && <Text style={styles.rowAmount}>{formatINR(amount)}</Text>}
                {!!url && (
                    <Pressable
                        onPress={() => Linking.openURL(url)}
                        hitSlop={8}
                        style={({ pressed }) => [styles.dlBtn, pressed && { opacity: 0.7 }]}
                    >
                        <Download size={14} color={colors.primary} strokeWidth={2.2} />
                    </Pressable>
                )}
            </View>
        </View>
    );
};

const VenueQuotationScreen = ({ navigation }: VenueQuotationScreenProps) => {
    const insets = useSafeAreaInsets();
    const [query, setQuery] = useState('');
    const {
        data: quotationsData,
        isLoading: quotationLoading,
        isRefetching,
        refetch: refetchQuotations,
    } = useGetVenueQuotationDownloads();

    const records: any[] = quotationsData?.records ?? [];
    const total = Number(quotationsData?.total ?? records.length);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return records;
        return records.filter(r =>
            [
                r?.quotationNumber,
                r?.enquiryNumber,
                r?.customerName,
                r?.customer?.name,
                r?.customerDetails?.name,
                r?.venueName,
                r?.venue?.businessName,
            ]
                .filter(Boolean)
                .some(v => String(v).toLowerCase().includes(q)),
        );
    }, [records, query]);

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => console.log('pending')}
            />

            {quotationLoading ? (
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
                            onRefresh={() => refetchQuotations()}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                >
                    <Text style={styles.title}>Quotations</Text>
                    <Text style={styles.subtitle}>Quotations downloaded for your venues</Text>

                    <View style={styles.hero}>
                        <View style={styles.heroIcon}>
                            <Download size={20} color="#FFFFFF" strokeWidth={2.2} />
                        </View>
                        <View style={styles.heroText}>
                            <Text style={styles.heroLabel}>Total downloads</Text>
                            <Text style={styles.heroValue}>{total}</Text>
                        </View>
                    </View>

                    {records.length > 0 && (
                        <View style={styles.search}>
                            <Search size={16} color={colors.textMuted} strokeWidth={2} />
                            <TextInput
                                value={query}
                                onChangeText={setQuery}
                                placeholder="Search quotation, customer, venue"
                                placeholderTextColor={colors.textMuted}
                                style={styles.searchInput}
                            />
                        </View>
                    )}

                    <Text style={styles.sectionTitle}>Recent downloads</Text>
                    {filtered.length ? (
                        <View style={styles.listCard}>
                            {filtered.map((r, i) => (
                                <View key={r?._id ?? i}>
                                    <QuotationRow item={r} />
                                    {i < filtered.length - 1 && <View style={styles.divider} />}
                                </View>
                            ))}
                        </View>
                    ) : (
                        <View style={styles.empty}>
                            <FileText size={26} color={colors.textMuted} strokeWidth={1.5} />
                            <Text style={styles.emptyTitle}>No quotations yet</Text>
                            <Text style={styles.emptySub}>
                                {records.length
                                    ? 'No results match your search.'
                                    : 'Quotations downloaded for your venues will show up here.'}
                            </Text>
                        </View>
                    )}
                </ScrollView>
            )}
        </View>
    );
};

export default VenueQuotationScreen;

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
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.md,
        padding: spacing.md,
        borderRadius: 20,
        backgroundColor: colors.primaryLight,
    },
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
    heroValue: { fontSize: 24, fontWeight: '700', color: colors.textPrimary, marginTop: 1 },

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

    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.textPrimary,
        marginTop: spacing.lg,
        marginBottom: spacing.sm,
    },

    listCard: {
        paddingHorizontal: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    row: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
    rowIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#DCE9F9',
        alignItems: 'center',
        justifyContent: 'center',
    },
    rowText: { flex: 1, marginLeft: spacing.md, marginRight: spacing.sm },
    rowTitle: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
    meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
    metaText: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, flexShrink: 1 },
    rowRight: { alignItems: 'flex-end', gap: 6 },
    rowAmount: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
    dlBtn: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: colors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    divider: { height: 1, backgroundColor: colors.border, marginLeft: 36 + spacing.md },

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
