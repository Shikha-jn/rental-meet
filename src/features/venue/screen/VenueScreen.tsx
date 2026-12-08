import { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import {
    ArrowUpDown,
    Building2,
    Check,
    Search,
    SlidersHorizontal,
    X,
    XCircle,
} from 'lucide-react-native';
import { UserTabParamList } from '@/types/UserTabParamList';
import { NativeBottomTabScreenProps } from '@react-navigation/bottom-tabs/unstable';
import { useGetAllVenues, useGetVenueTypes } from '../venue.hook';
import { getVenueParamList } from '@services/venue/venue.type';
import theme from '@/theme'; // adjust path to wherever your theme file lives
import DrawerHeader from '@/components/DrawerHeader';
import VenueCard, { formatPrice, getMaxCapacity, getStartingPrice } from '../components/VenueCard'; // adjust path if needed
import { DrawerActions } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/types/RootStackParamList';
import { DrawerParamList } from '@/types/DrawerParamList';

const { colors, spacing, radius, typography } = theme;

type VenueScreenProps = NativeBottomTabScreenProps<UserTabParamList, 'Venues'>;

/* ------------------------------ filter config ----------------------------- */

const PAGE_LIMIT = 10;

type SortKey = 'relevance' | 'priceLow' | 'priceHigh' | 'capacity';
type ModalKey = 'sort' | 'filters' | null;

// Sort has no API param, so it runs client-side on the loaded venues.
const SORT_OPTIONS: { key: SortKey; label: string }[] = [
    { key: 'relevance', label: 'Relevance' },
    { key: 'priceLow', label: 'Price: Low to High' },
    { key: 'priceHigh', label: 'Price: High to Low' },
    { key: 'capacity', label: 'Capacity: High to Low' },
];

// `capacity` is sent to the API as this string (e.g. "50-100").
const CAPACITY_OPTIONS = ['1-50', '50-100', '100-200', '200-500', '500-1000', '1000-2000'];

const PRICE_PRESETS: { label: string; min?: number; max?: number }[] = [
    { label: 'Any price' },
    { label: 'Under ₹5,000', max: 5000 },
    { label: '₹5,000 – ₹15,000', min: 5000, max: 15000 },
    { label: '₹15,000 – ₹50,000', min: 15000, max: 50000 },
    { label: 'Above ₹50,000', min: 50000 },
];

interface Filters {
    venueType?: string;
    capacity?: string;
    minPrice?: number;
    maxPrice?: number;
    city?: string;
    location?: string;
}

/* --------------------------------- helpers -------------------------------- */

const priceLabel = (min?: number, max?: number) => {
    if (min && max) return `${formatPrice(min)} – ${formatPrice(max)}`;
    if (min) return `Above ${formatPrice(min)}`;
    if (max) return `Under ${formatPrice(max)}`;
    return 'Any price';
};

const toNumber = (s: string) => {
    const n = parseInt(s.replace(/[^\d]/g, ''), 10);
    return Number.isNaN(n) ? undefined : n;
};

/* ------------------------------ small pieces ------------------------------ */

// Selectable pill (venue types, presets, capacity options)
const Chip = ({
    label,
    active,
    onPress,
}: {
    label: string;
    active?: boolean;
    onPress: () => void;
}) => (
    <Pressable style={[styles.chip, active && styles.chipActive]} onPress={onPress}>
        <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>
            {label}
        </Text>
    </Pressable>
);

// Applied filter that can be removed with one tap
const ActiveTag = ({ label, onRemove }: { label: string; onRemove: () => void }) => (
    <Pressable style={styles.tag} onPress={onRemove} hitSlop={6}>
        <Text style={styles.tagText} numberOfLines={1}>
            {label}
        </Text>
        <X size={13} color={colors.primary} />
    </Pressable>
);

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
    <View style={styles.section}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {children}
    </View>
);

const Sheet = ({
    visible,
    title,
    onClose,
    children,
    footer,
}: {
    visible: boolean;
    title: string;
    onClose: () => void;
    children: ReactNode;
    footer?: ReactNode;
}) => (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
        <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <Pressable style={styles.backdrop} onPress={onClose}>
                <Pressable style={styles.sheet} onPress={() => {}}>
                    <View style={styles.sheetHandle} />
                    <View style={styles.sheetHeader}>
                        <Text style={styles.sheetTitle}>{title}</Text>
                        <Pressable hitSlop={10} onPress={onClose} style={styles.closeBtn}>
                            <X size={18} color={colors.textPrimary} />
                        </Pressable>
                    </View>
                    <ScrollView
                        style={styles.sheetScroll}
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                    >
                        {children}
                    </ScrollView>
                    {footer}
                </Pressable>
            </Pressable>
        </KeyboardAvoidingView>
    </Modal>
);

const OptionRow = ({
    label,
    selected,
    onPress,
}: {
    label: string;
    selected: boolean;
    onPress: () => void;
}) => (
    <Pressable style={styles.sheetRow} onPress={onPress}>
        <Text
            style={[styles.sheetRowText, selected && { color: colors.primary, fontWeight: '600' }]}
        >
            {label}
        </Text>
        {selected && <Check size={20} color={colors.primary} />}
    </Pressable>
);

/* -------------------------------- component ------------------------------- */

const VenueScreen = ({ navigation }: VenueScreenProps) => {
    const rootNav = navigation
        .getParent<NativeStackNavigationProp<DrawerParamList>>()
        .getParent<NativeStackNavigationProp<RootStackParamList>>();
    const [page, setPage] = useState(1);
    const [venues, setVenues] = useState<any[]>([]);
    const [refreshing, setRefreshing] = useState(false);

    // filters (sent to API)
    const [filters, setFilters] = useState<Filters>({});
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState(''); // debounced

    // client-side only
    const [sortKey, setSortKey] = useState<SortKey>('relevance');
    const [favourites, setFavourites] = useState<Set<string>>(new Set());

    // modal + draft (edits in the sheet only apply when "Show results" is tapped)
    const [modal, setModal] = useState<ModalKey>(null);
    const [draft, setDraft] = useState<Filters>({});

    // debounce search
    useEffect(() => {
        const t = setTimeout(() => setSearch(searchInput.trim()), 400);
        return () => clearTimeout(t);
    }, [searchInput]);

    const params: getVenueParamList = useMemo(() => {
        const p: getVenueParamList = { page, limit: PAGE_LIMIT };
        if (search) p.search = search;
        if (filters.venueType) p.venueType = filters.venueType;
        if (filters.capacity) p.capacity = filters.capacity;
        if (filters.minPrice) p.minPrice = filters.minPrice;
        if (filters.maxPrice) p.maxPrice = filters.maxPrice;
        if (filters.city) p.city = filters.city;
        if (filters.location) p.location = filters.location;
        return p;
    }, [page, search, filters]);

    // Any filter/search change -> back to page 1
    const filterKey = JSON.stringify({ search, filters });
    useEffect(() => {
        setPage(1);
        setVenues([]);
    }, [filterKey]);

    const {
        data: venueData,
        refetch: refetchVenue,
        isLoading: venueLoading,
        isFetching: venueFetching,
    } = useGetAllVenues(params);

    const { data: venueTypeData, refetch: refetchVenueType } = useGetVenueTypes();

    // Support both `data = body` and `data = axios response`
    const body: any = (venueData as any)?.venues ? venueData : (venueData as any)?.data;
    const totalVenues: number = body?.total ?? venues.length;
    const totalPages: number = body?.pages ?? 1;

    const typesBody: any = (venueTypeData as any)?.venueTypes
        ? venueTypeData
        : (venueTypeData as any)?.data;
    const venueTypes: any[] = typesBody?.venueTypes ?? [];

    // Accumulate pages (skip while a new request is in flight to avoid stale data)
    useEffect(() => {
        const incoming: any[] | undefined = body?.venues;
        if (!incoming || venueFetching) return;
        setVenues(prev => {
            if (page === 1) return incoming;
            const seen = new Set(prev.map(v => v._id));
            return [...prev, ...incoming.filter(v => !seen.has(v._id))];
        });
    }, [body, page, venueFetching]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        if (page !== 1) setPage(1);
        await Promise.all([refetchVenue(), refetchVenueType()]);
        setRefreshing(false);
    }, [page, refetchVenue, refetchVenueType]);

    const onEndReached = () => {
        if (!venueFetching && page < totalPages) setPage(p => p + 1);
    };

    const toggleFavourite = (id: string) =>
        setFavourites(prev => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });

    const sortedVenues = useMemo(() => {
        if (sortKey === 'relevance') return venues;
        return [...venues].sort((a, b) => {
            if (sortKey === 'capacity')
                return getMaxCapacity(b.capacity) - getMaxCapacity(a.capacity);
            const pa = getStartingPrice(a) ?? Number.MAX_SAFE_INTEGER;
            const pb = getStartingPrice(b) ?? Number.MAX_SAFE_INTEGER;
            return sortKey === 'priceLow' ? pa - pb : pb - pa;
        });
    }, [venues, sortKey]);

    /* ------------------------------ filter helpers ---------------------------- */

    const priceActive = !!filters.minPrice || !!filters.maxPrice;
    // Filters that live inside the sheet (venue type has its own always-visible row)
    const sheetFilterCount =
        (priceActive ? 1 : 0) +
        (filters.capacity ? 1 : 0) +
        (filters.city ? 1 : 0) +
        (filters.location ? 1 : 0);
    const hasAnyFilter = !!search || !!filters.venueType || sheetFilterCount > 0;

    const openFilters = () => {
        setDraft(filters);
        setModal('filters');
    };
    const closeModal = () => setModal(null);

    const applyDraft = () => {
        setFilters(f => ({
            ...draft,
            city: draft.city?.trim() || undefined,
            location: draft.location?.trim() || undefined,
            venueType: f.venueType,
        }));
        closeModal();
    };

    const resetDraft = () => setDraft(d => ({ venueType: d.venueType }));

    const clearSheetFilters = () => setFilters(f => ({ venueType: f.venueType }));

    const clearAll = () => {
        setFilters({});
        setSearchInput('');
        setSearch('');
        setSortKey('relevance');
    };

    const sortLabel = SORT_OPTIONS.find(o => o.key === sortKey)!.label;

    /* -------------------------------- renderers ------------------------------- */

    const renderVenue = ({ item }: { item: any }) => (
        <VenueCard
            venue={item}
            isFavourite={favourites.has(item._id)}
            onToggleFavourite={() => toggleFavourite(item._id)}
            onPress={() =>
                rootNav.navigate('VenueDetail', {
                    sku: item?.sku,
                    id: item?._id,
                })
            }
        />
    );

    const renderEmpty = () =>
        venueLoading || (venueFetching && page === 1) ? (
            <View style={styles.centerBox}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        ) : (
            <View style={styles.centerBox}>
                <Building2 size={48} color={colors.textMuted} />
                <Text style={styles.emptyTitle}>No venues found</Text>
                <Text style={styles.emptySub}>Try a different search or remove some filters.</Text>
                {hasAnyFilter && (
                    <Pressable style={styles.clearAllBtn} onPress={clearAll}>
                        <Text style={styles.clearAllText}>Clear all filters</Text>
                    </Pressable>
                )}
            </View>
        );

    return (
        <View style={styles.container}>
            <DrawerHeader
                onMenuPress={() => navigation.getParent()?.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => console.log('testing')}
            />
            <View style={styles.header}>
                {/* Search + Filters button */}
                <View style={styles.searchRow}>
                    <View style={styles.searchBox}>
                        <Search size={18} color={colors.textMuted} />
                        <TextInput
                            value={searchInput}
                            onChangeText={setSearchInput}
                            placeholder="Search venue, area or city"
                            placeholderTextColor={colors.textMuted}
                            style={styles.searchInput}
                            returnKeyType="search"
                        />
                        {!!searchInput && (
                            <Pressable onPress={() => setSearchInput('')} hitSlop={8}>
                                <XCircle size={18} color={colors.textMuted} />
                            </Pressable>
                        )}
                    </View>

                    <Pressable
                        style={[styles.filterBtn, sheetFilterCount > 0 && styles.filterBtnActive]}
                        onPress={openFilters}
                    >
                        <SlidersHorizontal
                            size={20}
                            color={sheetFilterCount > 0 ? colors.textOnPrimary : colors.textPrimary}
                        />
                        {sheetFilterCount > 0 && (
                            <View style={styles.badge}>
                                <Text style={styles.badgeText}>{sheetFilterCount}</Text>
                            </View>
                        )}
                    </Pressable>
                </View>

                {/* Venue types: one-tap quick filter */}
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.chipRow}
                    keyboardShouldPersistTaps="handled"
                >
                    <Chip
                        label="All"
                        active={!filters.venueType}
                        onPress={() => setFilters(f => ({ ...f, venueType: undefined }))}
                    />
                    {venueTypes.map(t => (
                        <Chip
                            key={t._id}
                            label={t.name}
                            active={filters.venueType === t.name}
                            onPress={() =>
                                setFilters(f => ({
                                    ...f,
                                    venueType: f.venueType === t.name ? undefined : t.name,
                                }))
                            }
                        />
                    ))}
                </ScrollView>

                {/* Applied filters: tap to remove */}
                {sheetFilterCount > 0 && (
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.tagRow}
                        keyboardShouldPersistTaps="handled"
                    >
                        {priceActive && (
                            <ActiveTag
                                label={priceLabel(filters.minPrice, filters.maxPrice)}
                                onRemove={() =>
                                    setFilters(f => ({
                                        ...f,
                                        minPrice: undefined,
                                        maxPrice: undefined,
                                    }))
                                }
                            />
                        )}
                        {!!filters.capacity && (
                            <ActiveTag
                                label={`${filters.capacity} guests`}
                                onRemove={() => setFilters(f => ({ ...f, capacity: undefined }))}
                            />
                        )}
                        {!!filters.city && (
                            <ActiveTag
                                label={filters.city}
                                onRemove={() => setFilters(f => ({ ...f, city: undefined }))}
                            />
                        )}
                        {!!filters.location && (
                            <ActiveTag
                                label={filters.location}
                                onRemove={() => setFilters(f => ({ ...f, location: undefined }))}
                            />
                        )}
                        <Pressable onPress={clearSheetFilters} hitSlop={8} style={styles.clearLink}>
                            <Text style={styles.clearLinkText}>Clear all</Text>
                        </Pressable>
                    </ScrollView>
                )}

                {/* Result count + sort */}
                <View style={styles.resultsBar}>
                    <Text style={styles.resultsText}>
                        {totalVenues} {totalVenues === 1 ? 'venue' : 'venues'}
                    </Text>
                    <Pressable style={styles.sortBtn} hitSlop={8} onPress={() => setModal('sort')}>
                        <ArrowUpDown size={15} color={colors.primary} />
                        <Text style={styles.sortText} numberOfLines={1}>
                            {sortKey === 'relevance' ? 'Sort' : sortLabel}
                        </Text>
                    </Pressable>
                </View>
            </View>

            {/* ---------- Results ---------- */}
            <FlatList
                data={sortedVenues}
                keyExtractor={item => item._id}
                renderItem={renderVenue}
                ListEmptyComponent={renderEmpty}
                ListFooterComponent={
                    venueFetching && page > 1 ? (
                        <ActivityIndicator
                            style={{ marginVertical: spacing.lg }}
                            color={colors.primary}
                        />
                    ) : (
                        <View style={{ height: spacing.xl }} />
                    )
                }
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                keyboardDismissMode="on-drag"
                onEndReached={onEndReached}
                onEndReachedThreshold={0.5}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={colors.primary}
                        colors={[colors.primary]}
                    />
                }
            />

            {/* ---------- Sort sheet ---------- */}
            <Sheet visible={modal === 'sort'} title="Sort by" onClose={closeModal}>
                {SORT_OPTIONS.map(opt => (
                    <OptionRow
                        key={opt.key}
                        label={opt.label}
                        selected={sortKey === opt.key}
                        onPress={() => {
                            setSortKey(opt.key);
                            closeModal();
                        }}
                    />
                ))}
            </Sheet>

            {/* ---------- All filters in one sheet ---------- */}
            <Sheet
                visible={modal === 'filters'}
                title="Filters"
                onClose={closeModal}
                footer={
                    <View style={styles.footerRow}>
                        <Pressable style={styles.resetBtn} onPress={resetDraft} hitSlop={8}>
                            <Text style={styles.resetBtnText}>Reset</Text>
                        </Pressable>
                        <Pressable style={styles.applyBtn} onPress={applyDraft}>
                            <Text style={styles.applyBtnText}>Show results</Text>
                        </Pressable>
                    </View>
                }
            >
                <Section title="Price">
                    <View style={styles.wrap}>
                        {PRICE_PRESETS.map(p => {
                            const selected = draft.minPrice === p.min && draft.maxPrice === p.max;
                            return (
                                <Chip
                                    key={p.label}
                                    label={p.label}
                                    active={selected}
                                    onPress={() =>
                                        setDraft(d => ({ ...d, minPrice: p.min, maxPrice: p.max }))
                                    }
                                />
                            );
                        })}
                    </View>
                    <View style={styles.inputRow}>
                        <View style={styles.inputBox}>
                            <Text style={styles.inputLabel}>Min (₹)</Text>
                            <TextInput
                                value={draft.minPrice ? String(draft.minPrice) : ''}
                                onChangeText={t => setDraft(d => ({ ...d, minPrice: toNumber(t) }))}
                                keyboardType="number-pad"
                                placeholder="0"
                                placeholderTextColor={colors.textMuted}
                                style={styles.input}
                            />
                        </View>
                        <View style={styles.inputBox}>
                            <Text style={styles.inputLabel}>Max (₹)</Text>
                            <TextInput
                                value={draft.maxPrice ? String(draft.maxPrice) : ''}
                                onChangeText={t => setDraft(d => ({ ...d, maxPrice: toNumber(t) }))}
                                keyboardType="number-pad"
                                placeholder="Any"
                                placeholderTextColor={colors.textMuted}
                                style={styles.input}
                            />
                        </View>
                    </View>
                </Section>

                <Section title="Guests">
                    <View style={styles.wrap}>
                        <Chip
                            label="Any"
                            active={!draft.capacity}
                            onPress={() => setDraft(d => ({ ...d, capacity: undefined }))}
                        />
                        {CAPACITY_OPTIONS.map(c => (
                            <Chip
                                key={c}
                                label={c}
                                active={draft.capacity === c}
                                onPress={() =>
                                    setDraft(d => ({
                                        ...d,
                                        capacity: d.capacity === c ? undefined : c,
                                    }))
                                }
                            />
                        ))}
                    </View>
                </Section>

                <Section title="Location">
                    <View style={styles.inputRow}>
                        <View style={styles.inputBox}>
                            <Text style={styles.inputLabel}>City</Text>
                            <TextInput
                                value={draft.city ?? ''}
                                onChangeText={t => setDraft(d => ({ ...d, city: t }))}
                                placeholder="e.g. Bhopal"
                                placeholderTextColor={colors.textMuted}
                                style={styles.input}
                            />
                        </View>
                        <View style={styles.inputBox}>
                            <Text style={styles.inputLabel}>Area</Text>
                            <TextInput
                                value={draft.location ?? ''}
                                onChangeText={t => setDraft(d => ({ ...d, location: t }))}
                                placeholder="e.g. MP Nagar"
                                placeholderTextColor={colors.textMuted}
                                style={styles.input}
                            />
                        </View>
                    </View>
                </Section>
            </Sheet>
        </View>
    );
};

export default VenueScreen;

/* --------------------------------- styles --------------------------------- */

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },

    /* header / filter area */
    header: {
        backgroundColor: colors.background,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.divider,
        paddingBottom: spacing.xs,
        paddingTop: spacing.sm,
    },
    title: {
        ...typography.h2,
        color: colors.textPrimary,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        paddingBottom: spacing.sm,
    },

    searchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.lg,
    },
    searchBox: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.md,
        height: 46,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.primarySoft,
    },
    searchInput: {
        flex: 1,
        ...typography.body,
        color: colors.textPrimary,
        paddingVertical: 0,
    },
    filterBtn: {
        width: 46,
        height: 46,
        borderRadius: 23,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
    },
    filterBtnActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    badge: {
        position: 'absolute',
        top: -4,
        right: -4,
        minWidth: 18,
        height: 18,
        paddingHorizontal: 4,
        borderRadius: 9,
        backgroundColor: colors.textPrimary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    badgeText: { ...typography.caption, fontSize: 11, fontWeight: '700', color: colors.surface },

    chipRow: {
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        gap: spacing.sm,
    },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        height: 36,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    chipActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    chipText: { ...typography.body, color: colors.textPrimary, fontWeight: '500' },
    chipTextActive: { color: colors.textOnPrimary },

    tagRow: {
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
        gap: spacing.sm,
        alignItems: 'center',
    },
    tag: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: spacing.md,
        height: 30,
        borderRadius: radius.pill,
        backgroundColor: colors.primarySoft,
        borderWidth: 1,
        borderColor: colors.primary,
    },
    tagText: { ...typography.caption, color: colors.primary, fontWeight: '600' },
    clearLink: { paddingHorizontal: spacing.xs },
    clearLinkText: { ...typography.caption, color: colors.textSecondary, fontWeight: '600' },

    resultsBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        paddingBottom: spacing.xs,
    },
    resultsText: { ...typography.body, color: colors.textSecondary },
    sortBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, maxWidth: '60%' },
    sortText: { ...typography.body, color: colors.primary, fontWeight: '600' },

    /* list */
    listContent: { paddingBottom: spacing.xl },

    centerBox: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.xxl * 2,
        gap: spacing.sm,
    },
    emptyTitle: { ...typography.subtitle, fontWeight: '600', color: colors.textPrimary },
    emptySub: { ...typography.body, color: colors.textMuted },
    clearAllBtn: {
        marginTop: spacing.md,
        paddingHorizontal: spacing.xl,
        height: 40,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    clearAllText: { ...typography.body, color: colors.primary, fontWeight: '600' },

    /* sheets */
    backdrop: {
        flex: 1,
        backgroundColor: 'rgba(32,30,30,0.45)',
        justifyContent: 'flex-end',
    },
    sheet: {
        maxHeight: '88%',
        backgroundColor: colors.surface,
        borderTopLeftRadius: radius.lg + 8,
        borderTopRightRadius: radius.lg + 8,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        paddingBottom: spacing.xl,
    },
    sheetHandle: {
        alignSelf: 'center',
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: colors.divider,
        marginBottom: spacing.md,
    },
    sheetHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: spacing.sm,
    },
    sheetTitle: { ...typography.h2, color: colors.textPrimary },
    closeBtn: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
    },
    sheetScroll: { flexGrow: 0 },
    sheetRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingVertical: spacing.lg,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.divider,
    },
    sheetRowText: { ...typography.subtitle, fontSize: 16, color: colors.textPrimary },

    section: {
        paddingVertical: spacing.lg,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.divider,
    },
    sectionTitle: {
        ...typography.subtitle,
        fontWeight: '700',
        color: colors.textPrimary,
        marginBottom: spacing.md,
    },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },

    inputRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md },
    inputBox: { flex: 1 },
    inputLabel: { ...typography.caption, color: colors.textSecondary, marginBottom: 6 },
    input: {
        height: 46,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        paddingHorizontal: spacing.md,
        ...typography.body,
        color: colors.textPrimary,
        backgroundColor: colors.primarySoft,
    },

    footerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.lg,
        paddingTop: spacing.lg,
    },
    resetBtn: { paddingHorizontal: spacing.sm, height: 50, justifyContent: 'center' },
    resetBtnText: {
        ...typography.button,
        fontSize: 16,
        color: colors.textPrimary,
        textDecorationLine: 'underline',
    },
    applyBtn: {
        flex: 1,
        height: 50,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    applyBtnText: { ...typography.button, fontSize: 16, color: colors.textOnPrimary },
});
