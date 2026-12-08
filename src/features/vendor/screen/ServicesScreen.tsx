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
    useWindowDimensions,
    View,
} from 'react-native';
import {
    ArrowLeft,
    ArrowRight,
    ArrowUpDown,
    Briefcase,
    Camera,
    Check,
    Flower2,
    Headphones,
    LayoutGrid,
    Lock,
    Music,
    Search,
    ShieldCheck,
    SlidersHorizontal,
    Sparkles,
    Star,
    Tag,
    Truck,
    UtensilsCrossed,
    X,
    XCircle,
} from 'lucide-react-native';
import { UserTabParamList } from '@/types/UserTabParamList';
import { NativeBottomTabScreenProps } from '@react-navigation/bottom-tabs/unstable';
import { useGetAllServices } from '../vendor.hook';
import { CATEGORIES } from '../data/Categories'; // adjust path to wherever CATEGORIES lives
import ServiceCard from '@features/dashboard/components/ServiceCard'; // adjust path to wherever ServiceCard lives
import theme from '@/theme';
import DrawerHeader from '@/components/DrawerHeader';
import { DrawerActions } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { DrawerParamList } from '@/types/DrawerParamList';
import { RootStackParamList } from '@/types/RootStackParamList';

const { colors, spacing, radius, typography } = theme;

type ServicesScreenProps = NativeBottomTabScreenProps<UserTabParamList, 'Services'>;

/* ------------------------------ filter config ----------------------------- */

const PAGE_LIMIT = 10;
const FEATURED_COUNT = 10;
const SEARCH_H = 54;

type SortKey = 'relevance' | 'priceLow' | 'priceHigh';
type ModalKey = 'sort' | 'filters' | null;

// Sort has no API param, so it runs client-side on the loaded services.
const SORT_OPTIONS: { key: SortKey; label: string }[] = [
    { key: 'relevance', label: 'Relevance' },
    { key: 'priceLow', label: 'Price: Low to High' },
    { key: 'priceHigh', label: 'Price: High to Low' },
];

const PRICE_PRESETS: { label: string; min?: number; max?: number }[] = [
    { label: 'Any price' },
    { label: 'Under ₹1,000', max: 1000 },
    { label: '₹1,000 – ₹5,000', min: 1000, max: 5000 },
    { label: '₹5,000 – ₹20,000', min: 5000, max: 20000 },
    { label: 'Above ₹20,000', min: 20000 },
];

// Title / blurb / icon per category key (colors come from CATEGORIES)
const CATEGORY_META: Record<string, { title: string; desc: string; Icon: any }> = {
    Catering: {
        title: 'Catering',
        desc: 'Delicious food for every occasion and budget.',
        Icon: UtensilsCrossed,
    },
    'Makeup & Beauty': {
        title: 'Makeup & Beauty',
        desc: 'Professional beauty & grooming services.',
        Icon: Sparkles,
    },
    Photography: {
        title: 'Photography',
        desc: 'Capture every moment beautifully.',
        Icon: Camera,
    },
    Entertainment: {
        title: 'Entertainment',
        desc: 'DJ, live bands, artists & more.',
        Icon: Music,
    },
    Security: {
        title: 'Security & Bouncer',
        desc: 'Trained security staff for your safety.',
        Icon: ShieldCheck,
    },
    'Decor & Floral': {
        title: 'Decor & Floral',
        desc: 'Stunning decor & floral arrangements.',
        Icon: Flower2,
    },
    Celebrity: {
        title: 'Celebrity',
        desc: 'Book your favorite celebrities for events.',
        Icon: Star,
    },
    'Logistics & Support': {
        title: 'Logistic & Support',
        desc: 'Transport, equipment rental & event support.',
        Icon: Truck,
    },
};

const CATEGORY_KEYS = [
    'Catering',
    'Makeup & Beauty',
    'Photography',
    'Entertainment',
    'Security',
    'Decor & Floral',
    'Celebrity',
    'Logistics & Support',
];

const TRUST_ITEMS = [
    { Icon: ShieldCheck, label: 'Verified\nProfessionals' },
    { Icon: Tag, label: 'Best Price\nGuarantee' },
    { Icon: Lock, label: 'Secure\nPayments' },
    { Icon: Headphones, label: '24/7\nSupport' },
];

interface Filters {
    category?: string; // undefined = all
    minPrice?: number;
    maxPrice?: number;
    city?: string;
}

/* --------------------------------- helpers -------------------------------- */

const softShadow = (Platform.select({
    ios: {
        shadowColor: '#201E1E',
        shadowOpacity: 0.08,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 5 },
    },
    android: { elevation: 3 },
    default: {},
}) ?? {}) as object;

const formatPrice = (n: number) => `₹${n.toLocaleString('en-IN')}`;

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

const getStartingPrice = (service: any): number | null => {
    if (typeof service?.startingPrice === 'number' && service.startingPrice > 0) {
        return service.startingPrice;
    }
    const prices: number[] = (service?.packages ?? [])
        .map((p: any) => p?.price)
        .filter((n: any): n is number => typeof n === 'number' && n > 0);
    return prices.length ? Math.min(...prices) : null;
};

const getCategory = (key: string) => CATEGORIES.find(c => c.key === key);

/* ------------------------------ small pieces ------------------------------ */

const Chip = ({
    label,
    active,
    onPress,
}: {
    label: string;
    active?: boolean;
    onPress: () => void;
}) => (
    <Pressable
        style={[styles.chip, active && styles.chipActive]}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected: !!active }}
    >
        <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>
            {label}
        </Text>
    </Pressable>
);

const CategoryChip = ({
    label,
    Icon,
    color,
    bg,
    active,
    onPress,
}: {
    label: string;
    Icon: any;
    color: string;
    bg: string;
    active: boolean;
    onPress: () => void;
}) => (
    <Pressable
        style={[styles.chip, styles.catChip, active && styles.chipActive]}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected: active }}
    >
        <View style={[styles.catIcon, { backgroundColor: active ? 'rgba(255,255,255,0.25)' : bg }]}>
            <Icon size={14} color={active ? colors.textOnPrimary : color} />
        </View>
        <Text style={[styles.chipText, active && styles.chipTextActive]} numberOfLines={1}>
            {label}
        </Text>
    </Pressable>
);

/** Category card (2 per row): icon + arrow on top, title and blurb below */
const CategoryCard = ({
    categoryKey,
    width,
    onPress,
}: {
    categoryKey: string;
    width: number;
    onPress: () => void;
}) => {
    const cat = getCategory(categoryKey);
    const meta = CATEGORY_META[categoryKey];
    if (!meta) return null;
    const Icon = meta.Icon;
    const tint = cat?.color ?? colors.primary;
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Browse ${meta.title}`}
            style={({ pressed }) => [
                styles.catCard,
                { width, backgroundColor: cat?.bg ?? colors.primarySoft },
                pressed && styles.pressed,
            ]}
            onPress={onPress}
        >
            <View style={styles.catCardTop}>
                <View style={styles.catCardIcon}>
                    <Icon size={24} color={tint} />
                </View>
                <View style={styles.catCardArrow}>
                    <ArrowRight size={15} color={tint} />
                </View>
            </View>
            <Text style={styles.catCardTitle} numberOfLines={1}>
                {meta.title}
            </Text>
            <Text style={styles.catCardDesc} numberOfLines={2}>
                {meta.desc}
            </Text>
        </Pressable>
    );
};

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
                        <Pressable
                            hitSlop={10}
                            onPress={onClose}
                            style={styles.closeBtn}
                            accessibilityLabel="Close"
                        >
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
    <Pressable
        style={[styles.sheetRow, selected && styles.sheetRowSelected]}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected }}
    >
        <Text
            style={[styles.sheetRowText, selected && { color: colors.primary, fontWeight: '700' }]}
        >
            {label}
        </Text>
        {selected && <Check size={20} color={colors.primary} />}
    </Pressable>
);

/* -------------------------------- component ------------------------------- */

const ServiceScreen = ({ navigation }: ServicesScreenProps) => {
    const { width: screenW } = useWindowDimensions();
    const rootNav = navigation.getParent<NativeStackNavigationProp<DrawerParamList>>().getParent<NativeStackNavigationProp<RootStackParamList>>();
    const [page, setPage] = useState(1);
    const [services, setServices] = useState<any[]>([]);
    const [refreshing, setRefreshing] = useState(false);

    // filters (sent to API)
    const [filters, setFilters] = useState<Filters>({});
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState(''); // debounced

    // client-side only
    const [sortKey, setSortKey] = useState<SortKey>('relevance');
    const [browsing, setBrowsing] = useState(false); // "View all" from the landing view

    // modal + draft (edits only apply when "Show results" is tapped)
    const [modal, setModal] = useState<ModalKey>(null);
    const [draft, setDraft] = useState<Filters>({});

    // debounce search
    useEffect(() => {
        const t = setTimeout(() => setSearch(searchInput.trim()), 400);
        return () => clearTimeout(t);
    }, [searchInput]);

    // NOTE: param names are assumed; rename to match your backend / hook types.
    const params = useMemo(() => {
        const p: Record<string, any> = { page, limit: PAGE_LIMIT };
        if (search) p.search = search;
        if (filters.category) p.category = filters.category;
        if (filters.minPrice) p.minPrice = filters.minPrice;
        if (filters.maxPrice) p.maxPrice = filters.maxPrice;
        if (filters.city) p.city = filters.city;
        return p;
    }, [page, search, filters]);

    // Any filter/search change -> back to page 1
    const filterKey = JSON.stringify({ search, filters });
    useEffect(() => {
        setPage(1);
        setServices([]);
    }, [filterKey]);

    const {
        data: serviceData,
        refetch: refetchService,
        isLoading: serviceLoading,
        isFetching: serviceFetching,
    } = useGetAllServices(params as any);

    // Support both `data = body` and `data = axios response`
    const body: any = (serviceData as any)?.services ? serviceData : (serviceData as any)?.data;
    const totalServices: number = body?.total ?? services.length;
    const totalPages: number = body?.pages ?? 1;

    // Accumulate pages (skip while a new request is in flight to avoid stale data)
    useEffect(() => {
        const incoming: any[] | undefined = body?.services;
        if (!incoming || serviceFetching) return;
        setServices(prev => {
            if (page === 1) return incoming;
            const seen = new Set(prev.map(s => s._id));
            return [...prev, ...incoming.filter(s => !seen.has(s._id))];
        });
    }, [body, page, serviceFetching]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        if (page !== 1) setPage(1);
        await refetchService();
        setRefreshing(false);
    }, [page, refetchService]);

    const onEndReached = () => {
        if (!serviceFetching && page < totalPages) setPage(p => p + 1);
    };

    const sortedServices = useMemo(() => {
        if (sortKey === 'relevance') return services;
        return [...services].sort((a, b) => {
            const pa = getStartingPrice(a) ?? Number.MAX_SAFE_INTEGER;
            const pb = getStartingPrice(b) ?? Number.MAX_SAFE_INTEGER;
            return sortKey === 'priceLow' ? pa - pb : pb - pa;
        });
    }, [services, sortKey]);

    /* ------------------------------ filter helpers ---------------------------- */

    const priceActive = !!filters.minPrice || !!filters.maxPrice;
    // Filters that live inside the sheet (category has its own row / cards)
    const sheetFilterCount = (priceActive ? 1 : 0) + (filters.city ? 1 : 0);
    const hasAnyFilter = !!search || !!filters.category || sheetFilterCount > 0;

    // Landing (categories) view vs. results list
    const showResults = browsing || hasAnyFilter;

    const openFilters = () => {
        setDraft(filters);
        setModal('filters');
    };
    const closeModal = () => setModal(null);

    const applyDraft = () => {
        setFilters(f => ({
            category: f.category,
            minPrice: draft.minPrice,
            maxPrice: draft.maxPrice,
            city: draft.city?.trim() || undefined,
        }));
        closeModal();
    };

    const resetDraft = () => setDraft(d => ({ category: d.category }));
    const clearSheetFilters = () => setFilters(f => ({ category: f.category }));

    // Back to the landing view
    const clearAll = () => {
        setFilters({});
        setSearchInput('');
        setSearch('');
        setSortKey('relevance');
        setBrowsing(false);
        setPage(1);
    };

    const selectCategory = (key?: string) => setFilters(f => ({ ...f, category: key }));

    const openService = useCallback((_service: any) => {
        rootNav.navigate('ServiceDetail', {
            slug: _service?.slug,
            id: _service?._id
        })
    }, []);

    const sortLabel = SORT_OPTIONS.find(o => o.key === sortKey)!.label;

    /* -------------------------------- layout ---------------------------------- */

    const contentW = screenW - spacing.lg * 2;
    const cardGap = spacing.sm + 2;
    const catW = (contentW - cardGap) / 2;

    /* -------------------------------- renderers ------------------------------- */

    const renderService = ({ item }: { item: any }) => (
        <View style={styles.cardWrap}>
            <ServiceCard service={item} onPress={openService} />
        </View>
    );

    const renderEmpty = () => {
        if (!showResults) return null;
        return serviceLoading || (serviceFetching && page === 1) ? (
            <View style={styles.centerBox}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        ) : (
            <View style={styles.centerBox}>
                <View style={styles.emptyIcon}>
                    <Briefcase size={34} color={colors.primary} />
                </View>
                <Text style={styles.emptyTitle}>No services found</Text>
                <Text style={styles.emptySub}>Try a different search or remove some filters.</Text>
                <Pressable style={styles.clearAllBtn} onPress={clearAll}>
                    <Text style={styles.clearAllText}>Clear all filters</Text>
                </Pressable>
            </View>
        );
    };

    /* ---- search bar (shared by landing + results) ---- */
    const searchBar = (
        <View key="search" style={[styles.searchCard, !showResults && styles.searchOverlap]}>
            <Search size={20} color={colors.primary} />
            <TextInput
                value={searchInput}
                onChangeText={setSearchInput}
                placeholder="Search services (e.g. Catering)"
                placeholderTextColor={colors.textMuted}
                style={styles.searchInput}
                returnKeyType="search"
            />
            {!!searchInput && (
                <Pressable
                    onPress={() => setSearchInput('')}
                    hitSlop={8}
                    accessibilityLabel="Clear search"
                >
                    <XCircle size={18} color={colors.textMuted} />
                </Pressable>
            )}
            <Pressable
                style={[styles.filterBtn, sheetFilterCount > 0 && styles.filterBtnActive]}
                onPress={openFilters}
                accessibilityLabel="Filters"
            >
                <SlidersHorizontal
                    size={18}
                    color={sheetFilterCount > 0 ? colors.textOnPrimary : colors.primary}
                />
                {sheetFilterCount > 0 && (
                    <View style={styles.badge}>
                        <Text style={styles.badgeText}>{sheetFilterCount}</Text>
                    </View>
                )}
            </Pressable>
        </View>
    );

    /* ---- landing view: category cards + featured + trust strip ---- */
    const featured = services.slice(0, FEATURED_COUNT);

    const landing = (
        <View key="landing">
            <View style={styles.sectionHeader}>
                <Text style={styles.sectionHeading}>Browse by category</Text>
            </View>
            <View style={styles.catGrid}>
                {CATEGORY_KEYS.map(k => (
                    <CategoryCard
                        key={k}
                        categoryKey={k}
                        width={catW}
                        onPress={() => selectCategory(k)}
                    />
                ))}
            </View>

            {(serviceLoading || featured.length > 0) && (
                <View style={styles.featuredBlock}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionHeading}>Featured Service Providers</Text>
                        <Pressable onPress={() => setBrowsing(true)} hitSlop={10}>
                            <Text style={styles.viewAll}>View All</Text>
                        </Pressable>
                    </View>

                    {featured.length === 0 ? (
                        <ActivityIndicator
                            style={{ marginVertical: spacing.xl }}
                            color={colors.primary}
                        />
                    ) : (
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.hList}
                        >
                            {featured.map(s => (
                                <ServiceCard key={s._id} service={s} onPress={openService} />
                            ))}
                        </ScrollView>
                    )}
                </View>
            )}

            <View style={styles.trustStrip}>
                {TRUST_ITEMS.map(({ Icon, label }) => (
                    <View key={label} style={styles.trustItem}>
                        <View style={styles.trustIcon}>
                            <Icon size={20} color={colors.primary} />
                        </View>
                        <Text style={styles.trustText}>{label}</Text>
                    </View>
                ))}
            </View>
        </View>
    );

    /* ---- results view: category chips + applied filters + count/sort ---- */
    const resultsHead = (
        <View key="results">
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
                keyboardShouldPersistTaps="handled"
            >
                {CATEGORIES.map(cat => {
                    const isAll = cat.key === 'all';
                    const active = isAll ? !filters.category : filters.category === cat.key;
                    const Icon = isAll ? LayoutGrid : CATEGORY_META[cat.key]?.Icon ?? LayoutGrid;
                    return (
                        <CategoryChip
                            key={cat.key}
                            label={cat.label}
                            Icon={Icon}
                            color={cat.color}
                            bg={cat.bg}
                            active={active}
                            onPress={() =>
                                selectCategory(
                                    isAll || filters.category === cat.key ? undefined : cat.key,
                                )
                            }
                        />
                    );
                })}
            </ScrollView>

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
                    {!!filters.city && (
                        <ActiveTag
                            label={filters.city}
                            onRemove={() => setFilters(f => ({ ...f, city: undefined }))}
                        />
                    )}
                    <Pressable onPress={clearSheetFilters} hitSlop={8} style={styles.clearLink}>
                        <Text style={styles.clearLinkText}>Clear all</Text>
                    </Pressable>
                </ScrollView>
            )}

            <View style={styles.resultsBar}>
                <Text style={styles.resultsText}>
                    <Text style={styles.resultsCount}>{totalServices}</Text>{' '}
                    {totalServices === 1 ? 'service' : 'services'}
                </Text>
                <Pressable style={styles.sortBtn} hitSlop={8} onPress={() => setModal('sort')}>
                    <ArrowUpDown size={14} color={colors.primary} />
                    <Text style={styles.sortText} numberOfLines={1}>
                        {sortKey === 'relevance' ? 'Sort' : sortLabel}
                    </Text>
                </Pressable>
            </View>
        </View>
    );

    const header = (
        <View>
            {showResults ? (
                <View key="top-results" style={styles.topRow}>
                    <Pressable
                        onPress={clearAll}
                        hitSlop={10}
                        style={styles.backBtn}
                        accessibilityLabel="Back to categories"
                    >
                        <ArrowLeft size={20} color={colors.textPrimary} />
                    </Pressable>
                    <Text style={styles.topTitle}>Services</Text>
                </View>
            ) : (
                <View key="top-hero" style={styles.hero}>
                    <View style={styles.heroBlobLg} pointerEvents="none" />
                    <View style={styles.heroBlobSm} pointerEvents="none" />
                    <Text style={styles.heroTitle}>Services</Text>
                    <Text style={styles.heroSubtitle}>
                        Everything you need for a perfect event, all under one platform.
                    </Text>
                </View>
            )}

            {searchBar}

            {showResults ? resultsHead : landing}
        </View>
    );

    return (
        <View style={styles.container}>
            <DrawerHeader
                onMenuPress={() => navigation.getParent()?.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => console.log('testing')}
            />

            <FlatList
                data={showResults ? sortedServices : []}
                keyExtractor={item => item._id}
                renderItem={renderService}
                ListHeaderComponent={header}
                ListEmptyComponent={renderEmpty}
                ListFooterComponent={
                    showResults && serviceFetching && page > 1 ? (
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
                onEndReached={showResults ? onEndReached : undefined}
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

            {/* ---------- Filters sheet ---------- */}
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
                <Section title="Starting price">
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

                <Section title="Location">
                    <View style={styles.inputBox}>
                        <Text style={styles.inputLabel}>City</Text>
                        <TextInput
                            value={draft.city ?? ''}
                            onChangeText={t => setDraft(d => ({ ...d, city: t }))}
                            placeholder="e.g. Jodhpur"
                            placeholderTextColor={colors.textMuted}
                            style={styles.input}
                        />
                    </View>
                </Section>
            </Sheet>
        </View>
    );
};

export default ServiceScreen;

/* --------------------------------- styles --------------------------------- */

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    listContent: { paddingBottom: spacing.xl },
    pressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },

    /* hero (landing): tinted panel the search bar overlaps */
    hero: {
        backgroundColor: colors.primarySoft,
        borderBottomLeftRadius: 28,
        borderBottomRightRadius: 28,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.lg,
        paddingBottom: spacing.xl + SEARCH_H / 2,
        overflow: 'hidden',
    },
    heroBlobLg: {
        position: 'absolute',
        top: -40,
        right: -50,
        width: 200,
        height: 200,
        borderRadius: 100,
        backgroundColor: colors.primary,
        opacity: 0.09,
    },
    heroBlobSm: {
        position: 'absolute',
        top: 84,
        right: 110,
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: colors.primary,
        opacity: 0.12,
    },
    heroTitle: { ...typography.h1, color: colors.textPrimary },
    heroSubtitle: {
        ...typography.subtitle,
        fontSize: 16,
        lineHeight: 24,
        color: colors.textSecondary,
        marginTop: spacing.xs,
        maxWidth: '72%',
    },

    /* top row (results) */
    topRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        paddingBottom: spacing.md,
    },
    backBtn: {
        width: 38,
        height: 38,
        borderRadius: 19,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
    },
    topTitle: { ...typography.h2, color: colors.textPrimary },

    /* search */
    searchCard: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        marginHorizontal: spacing.lg,
        paddingLeft: spacing.md,
        paddingRight: spacing.sm,
        height: SEARCH_H,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        ...softShadow,
    },
    searchOverlap: { marginTop: -(SEARCH_H / 2), zIndex: 2 },
    searchInput: {
        flex: 1,
        ...typography.body,
        color: colors.textPrimary,
        paddingVertical: 0,
    },
    filterBtn: {
        width: 40,
        height: 40,
        borderRadius: radius.md,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
    },
    filterBtnActive: { backgroundColor: colors.primary },
    badge: {
        position: 'absolute',
        top: -6,
        right: -6,
        minWidth: 18,
        height: 18,
        paddingHorizontal: 4,
        borderRadius: 9,
        backgroundColor: colors.textPrimary,
        borderWidth: 2,
        borderColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
    },
    badgeText: { ...typography.caption, fontSize: 10, fontWeight: '700', color: colors.surface },

    /* section headings */
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.lg,
        marginTop: spacing.xl,
        marginBottom: spacing.md,
    },
    sectionHeading: { ...typography.h2, fontSize: 20, color: colors.textPrimary },
    viewAll: { ...typography.body, fontWeight: '600', color: colors.primary },

    /* category cards */
    catGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm + 2,
        paddingHorizontal: spacing.lg,
    },
    catCard: {
        padding: spacing.md,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
    },
    catCardTop: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: spacing.md,
    },
    catCardIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
    },
    catCardArrow: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
    },
    catCardTitle: {
        ...typography.body,
        fontSize: 15,
        fontWeight: '700',
        color: colors.textPrimary,
    },
    catCardDesc: {
        ...typography.caption,
        fontSize: 12,
        lineHeight: 17,
        color: colors.textSecondary,
        marginTop: 3,
        minHeight: 34,
    },

    /* featured providers */
    featuredBlock: { marginTop: spacing.xs },
    hList: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm, gap: spacing.md },

    /* trust strip */
    trustStrip: {
        flexDirection: 'row',
        marginHorizontal: spacing.lg,
        marginTop: spacing.xl,
        paddingVertical: spacing.lg,
        paddingHorizontal: spacing.xs,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    trustItem: { flex: 1, alignItems: 'center', gap: spacing.sm },
    trustIcon: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
    },
    trustText: {
        ...typography.caption,
        fontSize: 11,
        lineHeight: 15,
        textAlign: 'center',
        color: colors.textPrimary,
        fontWeight: '500',
    },

    /* results view */
    chipRow: {
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        gap: spacing.sm,
    },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.lg,
        height: 38,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    catChip: { paddingLeft: spacing.xs + 2, paddingRight: spacing.md, gap: 6 },
    catIcon: {
        width: 26,
        height: 26,
        borderRadius: 13,
        alignItems: 'center',
        justifyContent: 'center',
    },
    chipActive: {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
    },
    chipText: { ...typography.body, color: colors.textPrimary, fontWeight: '500' },
    chipTextActive: { color: colors.textOnPrimary, fontWeight: '600' },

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
        paddingTop: spacing.lg,
        paddingBottom: spacing.xs,
    },
    resultsText: { ...typography.body, color: colors.textSecondary },
    resultsCount: { fontWeight: '700', color: colors.textPrimary },
    sortBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        maxWidth: '60%',
        height: 34,
        paddingHorizontal: spacing.md,
        borderRadius: radius.pill,
        backgroundColor: colors.primarySoft,
    },
    sortText: { ...typography.caption, color: colors.primary, fontWeight: '700' },

    cardWrap: { alignItems: 'center', marginTop: spacing.md },

    centerBox: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.xxl * 2,
        paddingHorizontal: spacing.xl,
        gap: spacing.sm,
    },
    emptyIcon: {
        width: 76,
        height: 76,
        borderRadius: 38,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.xs,
    },
    emptyTitle: { ...typography.subtitle, fontWeight: '700', color: colors.textPrimary },
    emptySub: { ...typography.body, color: colors.textMuted, textAlign: 'center' },
    clearAllBtn: {
        marginTop: spacing.md,
        paddingHorizontal: spacing.xl,
        height: 42,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    clearAllText: { ...typography.body, color: colors.textOnPrimary, fontWeight: '600' },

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
        paddingHorizontal: spacing.md,
        borderRadius: radius.md,
    },
    sheetRowSelected: { backgroundColor: colors.primarySoft },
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
        height: 48,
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
