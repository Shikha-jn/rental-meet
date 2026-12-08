import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    FlatList,
    Keyboard,
    Modal,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    useWindowDimensions,
    View,
} from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import {
    ArrowUpDown,
    Building2,
    CalendarDays,
    Check,
    ChevronDown,
    MapPin,
    Search,
    SlidersHorizontal,
    Users,
    X,
} from 'lucide-react-native';
import { NativeBottomTabScreenProps } from '@react-navigation/bottom-tabs/unstable';
import { DrawerActions } from '@react-navigation/native';
import theme from '@theme/index';
import { UserTabParamList } from '@/types/UserTabParamList';
import { useGetAllVenues, useGetVenueTypes } from '@/features/venue/venue.hook';
import { useGetAllServices } from '@/features/vendor/vendor.hook';
import { getVenueParamList } from '@services/venue/venue.type';
import { FONTS } from '@/theme/fonts';
import DrawerHeader from '@/components/DrawerHeader';
import Skeleton from '@/components/Skeleton';
import VenueCard, { getStartingPrice } from '@features/venue/components/VenueCard';
import ServiceCard, { SERVICE_CARD_W } from '../components/ServiceCard';
import { useAlert } from '@/providers/AlertProvider';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { DrawerParamList } from '@/types/DrawerParamList';
import { RootStackParamList } from '@/types/RootStackParamList';

const { colors, spacing, radius, typography, shadows } = theme;

type UserDashboardScreenProps = NativeBottomTabScreenProps<UserTabParamList, 'Home'>;

interface PickerOption {
    value: string;
    label: string;
    leading?: string;
}

interface VenueType {
    _id: string;
    name: string;
    icon?: string;
}

type SheetKey = 'city' | 'date' | 'guests' | 'price' | 'area' | 'sort';

/* -------------------------------------------------------------------------- */
/*                                Static config                               */
/* -------------------------------------------------------------------------- */

const CITIES = [
    { name: 'Bhopal', state: 'Madhya Pradesh' },
    { name: 'Indore', state: 'Madhya Pradesh' },
    { name: 'Jabalpur', state: 'Madhya Pradesh' },
    { name: 'Gwalior', state: 'Madhya Pradesh' },
    { name: 'Ujjain', state: 'Madhya Pradesh' },
    { name: 'Khajuraho', state: 'Madhya Pradesh' },
    { name: 'Chhindwara', state: 'Madhya Pradesh' },
    { name: 'Itarsi', state: 'Madhya Pradesh' },
    { name: 'Sehore', state: 'Madhya Pradesh' },
    { name: 'Betul', state: 'Madhya Pradesh' },
    { name: 'Jaipur', state: 'Rajasthan' },
    { name: 'Jodhpur', state: 'Rajasthan' },
];

// Sent to the API as `capacity` (e.g. "50-100")
const GUEST_RANGES = ['1-50', '50-100', '100-200', '200-500', '500-1000', '1000-2000'];

// Sent to the API as minPrice / maxPrice
const PRICE_RANGES: { key: string; label: string; min?: number; max?: number }[] = [
    { key: 'lt2k', label: 'Under ₹2,000', max: 2000 },
    { key: '2k-10k', label: '₹2,000 – ₹10,000', min: 2000, max: 10000 },
    { key: '10k-50k', label: '₹10,000 – ₹50,000', min: 10000, max: 50000 },
    { key: '50k+', label: '₹50,000 & above', min: 50000 },
];

// Sort has no API param, so it runs client-side on the loaded venues.
const SORTS = [
    { value: 'relevance', label: 'Relevance' },
    { value: 'priceAsc', label: 'Price: Low to High' },
    { value: 'priceDesc', label: 'Price: High to Low' },
    { value: 'rating', label: 'Top rated' },
];

const ANY = '__any';
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/* -------------------------------------------------------------------------- */
/*                                   Helpers                                  */
/* -------------------------------------------------------------------------- */

// Support both `data = body` and `data = axios response`
const unwrap = (data: any, key: string) => ((data as any)?.[key] ? data : (data as any)?.data);
const pickList = <T,>(data: any, key: string): T[] => unwrap(data, key)?.[key] ?? [];

const pad = (n: number) => String(n).padStart(2, '0');
const toISODate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const formatDate = (d: Date) =>
    `${DAYS[d.getDay()].slice(0, 3)}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;

// Date filter (client-side): venue must be open that weekday and not blocked on that date
const isVenueFreeOn = (venue: any, isoDate: string) => {
    const weekday = DAYS[new Date(`${isoDate}T00:00:00`).getDay()];
    const days: string[] = venue?.availability?.availableDays ?? [];
    if (days.length > 0 && !days.includes(weekday)) return false;
    return !(venue?.blockedDates ?? []).some(
        (b: any) => String(b?.date ?? '').slice(0, 10) === isoDate,
    );
};

/* -------------------------------------------------------------------------- */
/*                               Small components                             */
/* -------------------------------------------------------------------------- */

const SectionHeader = ({
    title,
    right,
    onViewAll,
}: {
    title: string;
    right?: React.ReactNode;
    onViewAll?: () => void;
}) => (
    <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {right}
        {!right && onViewAll && (
            <Pressable onPress={onViewAll} hitSlop={10} accessibilityRole="button">
                <Text style={styles.viewAll}>View all</Text>
            </Pressable>
        )}
    </View>
);

/** Stacked label + value tile used in the search card (City / Date / Guests) */
const SearchTile = ({
    Icon,
    label,
    value,
    onPress,
}: {
    Icon: LucideIcon;
    label: string;
    value?: string | null;
    onPress: () => void;
}) => (
    <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ?? 'Any'}`}
        style={({ pressed }) => [styles.tile, pressed && { backgroundColor: colors.primarySoft }]}
    >
        <View style={styles.tileLabelRow}>
            <Icon size={14} color={value ? colors.primary : colors.textSecondary} />
            <Text style={styles.tileLabel}>{label}</Text>
        </View>
        <Text
            numberOfLines={1}
            style={[styles.tileValue, !value && { color: colors.textMuted, fontWeight: '400' }]}
        >
            {value ?? 'Any'}
        </Text>
    </Pressable>
);

const FilterChip = ({
    label,
    icon,
    active,
    chevron = true,
    onPress,
}: {
    label: string;
    icon?: React.ReactNode;
    active?: boolean;
    chevron?: boolean;
    onPress: () => void;
}) => (
    <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ selected: !!active }}
        style={({ pressed }) => [
            styles.chip,
            active && styles.chipActive,
            pressed && { opacity: 0.75 },
        ]}
    >
        {icon}
        <Text
            numberOfLines={1}
            style={[styles.chipLabel, active && { color: colors.primary, fontWeight: '600' }]}
        >
            {label}
        </Text>
        {chevron && <ChevronDown size={16} color={active ? colors.primary : colors.textPrimary} />}
    </Pressable>
);

const PickerSheet = ({
    visible,
    title,
    options,
    selected,
    onSelect,
    onClose,
}: {
    visible: boolean;
    title: string;
    options: PickerOption[];
    selected?: string | null;
    onSelect: (value: string) => void;
    onClose: () => void;
}) => (
    <Modal
        visible={visible}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={onClose}
    >
        <View style={styles.sheetRoot}>
            <Pressable
                style={StyleSheet.absoluteFill}
                onPress={onClose}
                accessibilityLabel="Close"
            />
            <View style={styles.sheet}>
                <View style={styles.sheetHandle} />
                <View style={styles.sheetHeader}>
                    <Text style={styles.sheetTitle}>{title}</Text>
                    <Pressable onPress={onClose} hitSlop={12} accessibilityLabel="Close">
                        <X size={22} color={colors.textMuted} />
                    </Pressable>
                </View>
                <FlatList
                    data={options}
                    keyExtractor={o => o.value}
                    showsVerticalScrollIndicator={false}
                    ItemSeparatorComponent={() => <View style={styles.sheetDivider} />}
                    renderItem={({ item }) => {
                        const active = item.value === selected;
                        return (
                            <Pressable
                                onPress={() => onSelect(item.value)}
                                accessibilityRole="button"
                                accessibilityState={{ selected: active }}
                                style={({ pressed }) => [
                                    styles.sheetRow,
                                    (pressed || active) && { backgroundColor: colors.primarySoft },
                                ]}
                            >
                                {!!item.leading && (
                                    <Text style={styles.sheetEmoji}>{item.leading}</Text>
                                )}
                                <Text
                                    style={[
                                        styles.sheetRowText,
                                        active && { color: colors.primary, fontWeight: '600' },
                                    ]}
                                >
                                    {item.label}
                                </Text>
                                {active && <Check size={20} color={colors.primary} />}
                            </Pressable>
                        );
                    }}
                />
            </View>
        </View>
    </Modal>
);

/* -------------------------------------------------------------------------- */
/*                                   Screen                                   */
/* -------------------------------------------------------------------------- */

const UserDashboardScreen = ({ navigation }: UserDashboardScreenProps) => {
    const alert = useAlert();
    const { width: screenW } = useWindowDimensions();
    const rootNav = navigation
        .getParent<NativeStackNavigationProp<DrawerParamList>>()
        .getParent<NativeStackNavigationProp<RootStackParamList>>();
    /* ------------------------------ Search state ------------------------------ */
    const [queryInput, setQueryInput] = useState('');
    const [query, setQuery] = useState(''); // debounced
    const [city, setCity] = useState<(typeof CITIES)[number] | null>(null);
    const [date, setDate] = useState<string | null>(null);
    const [typeId, setTypeId] = useState<string | null>(null);
    const [guests, setGuests] = useState<string | null>(null);
    const [priceKey, setPriceKey] = useState<string | null>(null);
    const [area, setArea] = useState<string | null>(null);
    const [sort, setSort] = useState('relevance');
    const [favorites, setFavorites] = useState<Record<string, boolean>>({});
    const [sheet, setSheet] = useState<SheetKey | null>(null);
    const [refreshing, setRefreshing] = useState(false);

    const scrollRef = useRef<ScrollView>(null);
    const listY = useRef(0);

    // debounce search
    useEffect(() => {
        const t = setTimeout(() => setQuery(queryInput.trim()), 400);
        return () => clearTimeout(t);
    }, [queryInput]);

    /* ------------------------------ Data (hooks) ------------------------------ */
    const {
        data: venueTypesData,
        refetch: refetchVenueType,
        isLoading: venueTypeLoading,
    } = useGetVenueTypes();

    const venueTypes = useMemo(
        () => pickList<VenueType>(venueTypesData, 'venueTypes'),
        [venueTypesData],
    );
    const selectedType = venueTypes.find(t => t._id === typeId);
    const priceRange = PRICE_RANGES.find(p => p.key === priceKey);

    // City / type / guests / price / area / search are filtered by the API
    const params: getVenueParamList = useMemo(() => {
        const p: getVenueParamList = { page: 1, limit: 10 };
        if (query) p.search = query;
        if (selectedType) p.venueType = selectedType.name;
        if (guests) p.capacity = guests;
        if (priceRange?.min) p.minPrice = priceRange.min;
        if (priceRange?.max) p.maxPrice = priceRange.max;
        if (city) p.city = city.name;
        if (area) p.location = area;
        return p;
    }, [query, selectedType, guests, priceRange, city, area]);

    const {
        data: venuesData,
        refetch: refetchVenues,
        isLoading: venuesLoading,
    } = useGetAllVenues(params);
    const {
        data: servicesData,
        refetch: refetchServices,
        isLoading: servicesLoading,
    } = useGetAllServices({ page: 1, limit: 10 });

    const venues = useMemo(() => pickList<any>(venuesData, 'venues'), [venuesData]);
    const services = useMemo(() => pickList<any>(servicesData, 'services'), [servicesData]);
    const totalVenues: number | undefined = unwrap(venuesData, 'venues')?.total;

    const dateOptions = useMemo<PickerOption[]>(() => {
        const today = new Date();
        return Array.from({ length: 45 }).map((_, i) => {
            const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
            return {
                value: toISODate(d),
                label: i === 0 ? `Today · ${formatDate(d)}` : formatDate(d),
            };
        });
    }, []);

    const dateLabel = date
        ? dateOptions.find(o => o.value === date)?.label.replace('Today · ', '')
        : null;

    const areas = useMemo(() => {
        const set = new Set(venues.map(v => v.location?.area).filter((a: any): a is string => !!a));
        if (area) set.add(area);
        return Array.from(set).sort();
    }, [venues, area]);

    /* ------------------------- Client-side date + sort ------------------------ */
    const visibleVenues = useMemo(() => {
        const list = date ? venues.filter(v => isVenueFreeOn(v, date)) : [...venues];

        const amount = (v: any) => getStartingPrice(v);
        if (sort === 'priceAsc') {
            list.sort((a, b) => (amount(a) ?? Infinity) - (amount(b) ?? Infinity));
        } else if (sort === 'priceDesc') {
            list.sort((a, b) => (amount(b) ?? -1) - (amount(a) ?? -1));
        } else if (sort === 'rating') {
            list.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
        }
        return list;
    }, [venues, date, sort]);

    const foundCount = date ? visibleVenues.length : totalVenues ?? visibleVenues.length;

    const activeFilterCount = [typeId, guests, priceKey, area, city, date, query].filter(
        Boolean,
    ).length;

    const resetFilters = useCallback(() => {
        setQueryInput('');
        setQuery('');
        setCity(null);
        setDate(null);
        setTypeId(null);
        setGuests(null);
        setPriceKey(null);
        setArea(null);
        setSort('relevance');
    }, []);

    /* ------------------------------ Navigation ------------------------------- */
    const openExplore = useCallback(() => {
        navigation.navigate('Venues');
    }, [navigation]);

    const openServices = useCallback(() => {
        navigation.navigate('Services');
    }, [navigation]);

    const openVenue = useCallback(
        (_venue: any) => {
            rootNav.navigate('VenueDetail', {
                sku: _venue?.sku,
                id: _venue?._id,
            });
        },
        [navigation],
    );

    const openService = useCallback(
        (_service: any) => {
            // TODO: navigate to a service detail route with { serviceId: _service._id }
            navigation.navigate('Services');
        },
        [navigation],
    );

    const toggleFavorite = useCallback((id: string) => {
        setFavorites(f => ({ ...f, [id]: !f[id] }));
    }, []);

    const handleSearch = () => {
        Keyboard.dismiss();
        setQuery(queryInput.trim());
        scrollRef.current?.scrollTo({ y: Math.max(listY.current - 8, 0), animated: true });
    };

    /* -------------------------------- Refresh -------------------------------- */
    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await Promise.all([refetchVenueType(), refetchVenues(), refetchServices()]);
        } finally {
            setRefreshing(false);
        }
    }, [refetchVenueType, refetchVenues, refetchServices]);

    /* ----------------------------- Picker sheets ------------------------------ */
    const withAny = (label: string, options: PickerOption[]): PickerOption[] => [
        { value: ANY, label },
        ...options,
    ];

    const sheetConfig: Record<
        SheetKey,
        {
            title: string;
            options: PickerOption[];
            selected?: string | null;
            onSelect: (v: string) => void;
        }
    > = {
        city: {
            title: 'Select city',
            options: withAny(
                'All cities',
                CITIES.map(c => ({ value: c.name, label: `${c.name}, ${c.state}` })),
            ),
            selected: city?.name ?? ANY,
            onSelect: v => setCity(v === ANY ? null : CITIES.find(c => c.name === v) ?? null),
        },
        date: {
            title: 'Event date',
            options: withAny('Any date', dateOptions),
            selected: date ?? ANY,
            onSelect: v => setDate(v === ANY ? null : v),
        },
        guests: {
            title: 'Number of guests',
            options: withAny(
                'Any',
                GUEST_RANGES.map(g => ({ value: g, label: g.replace('-', '–') })),
            ),
            selected: guests ?? ANY,
            onSelect: v => setGuests(v === ANY ? null : v),
        },
        price: {
            title: 'Price',
            options: withAny(
                'Any price',
                PRICE_RANGES.map(p => ({ value: p.key, label: p.label })),
            ),
            selected: priceKey ?? ANY,
            onSelect: v => setPriceKey(v === ANY ? null : v),
        },
        area: {
            title: 'Area',
            options: withAny(
                'All areas',
                areas.map(a => ({ value: a, label: a })),
            ),
            selected: area ?? ANY,
            onSelect: v => setArea(v === ANY ? null : v),
        },
        sort: {
            title: 'Sort by',
            options: SORTS,
            selected: sort,
            onSelect: v => setSort(v),
        },
    };
    const activeSheet = sheet ? sheetConfig[sheet] : null;

    const sortLabel = SORTS.find(s => s.value === sort)?.label ?? 'Sort';

    /* --------------------------------- Render --------------------------------- */
    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.getParent()?.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() =>
                    alert.info('Coming Soon', 'Notification option coming soon')
                }
            />

            <ScrollView
                ref={scrollRef}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: spacing.xxl * 2 }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={colors.primary}
                        colors={[colors.primary]}
                    />
                }
            >
                {/* Hero + search */}
                <View style={styles.hero}>
                    <View style={styles.heroBlob} pointerEvents="none" />
                    <Text style={styles.heroTitle}>Find the perfect venue</Text>
                    <Text style={styles.heroSubtitle}>
                        Compare venues by city, date and guest count
                    </Text>

                    <View style={styles.searchCard}>
                        <View style={styles.searchInputWrap}>
                            <Search size={20} color={colors.textSecondary} />
                            <TextInput
                                value={queryInput}
                                onChangeText={setQueryInput}
                                placeholder="Search by venue name or area"
                                placeholderTextColor={colors.textMuted}
                                returnKeyType="search"
                                onSubmitEditing={handleSearch}
                                style={styles.searchInput}
                            />
                            {queryInput.length > 0 && (
                                <Pressable
                                    onPress={() => setQueryInput('')}
                                    hitSlop={10}
                                    accessibilityRole="button"
                                    accessibilityLabel="Clear search"
                                >
                                    <X size={18} color={colors.textMuted} />
                                </Pressable>
                            )}
                        </View>

                        <View style={styles.tileRow}>
                            <SearchTile
                                Icon={MapPin}
                                label="City"
                                value={city?.name}
                                onPress={() => setSheet('city')}
                            />
                            <View style={styles.tileDivider} />
                            <SearchTile
                                Icon={CalendarDays}
                                label="Date"
                                value={dateLabel}
                                onPress={() => setSheet('date')}
                            />
                            <View style={styles.tileDivider} />
                            <SearchTile
                                Icon={Users}
                                label="Guests"
                                value={guests?.replace('-', '–')}
                                onPress={() => setSheet('guests')}
                            />
                        </View>

                        <Pressable
                            onPress={handleSearch}
                            accessibilityRole="button"
                            style={({ pressed }) => [
                                styles.searchBtn,
                                shadows.button,
                                pressed && { backgroundColor: colors.primaryDark },
                            ]}
                        >
                            <Search size={18} color={colors.textOnPrimary} />
                            <Text style={styles.searchBtnText}>Search venues</Text>
                        </Pressable>
                    </View>
                </View>

                {/* Venue types */}
                {(venueTypeLoading || venueTypes.length > 0) && (
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.typeList}
                    >
                        {venueTypeLoading && venueTypes.length === 0
                            ? [0, 1, 2, 3, 4].map(i => <Skeleton key={i} width={72} height={96} />)
                            : venueTypes.map(t => {
                                  const active = t._id === typeId;
                                  return (
                                      <Pressable
                                          key={t._id}
                                          onPress={() => setTypeId(active ? null : t._id)}
                                          accessibilityRole="button"
                                          accessibilityState={{ selected: active }}
                                          style={({ pressed }) => [
                                              styles.typeItem,
                                              pressed && { opacity: 0.7 },
                                          ]}
                                      >
                                          <View
                                              style={[
                                                  styles.typeIconBox,
                                                  active && styles.typeIconBoxActive,
                                              ]}
                                          >
                                              <Text style={styles.typeEmoji}>{t.icon ?? '🏢'}</Text>
                                          </View>
                                          <Text
                                              style={[
                                                  styles.typeName,
                                                  active && {
                                                      color: colors.primary,
                                                      fontWeight: '600',
                                                  },
                                              ]}
                                              numberOfLines={2}
                                          >
                                              {t.name}
                                          </Text>
                                      </Pressable>
                                  );
                              })}
                    </ScrollView>
                )}

                {/* Filter chips */}
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.chipList}
                >
                    {activeFilterCount > 0 ? (
                        <FilterChip
                            label={`Clear (${activeFilterCount})`}
                            icon={<X size={16} color={colors.primary} />}
                            active
                            chevron={false}
                            onPress={resetFilters}
                        />
                    ) : (
                        <View style={styles.filterHint}>
                            <SlidersHorizontal size={16} color={colors.textSecondary} />
                        </View>
                    )}
                    <FilterChip
                        label={priceRange?.label ?? 'Price'}
                        active={!!priceKey}
                        onPress={() => setSheet('price')}
                    />
                    <FilterChip
                        label={area ?? 'Area'}
                        active={!!area}
                        onPress={() => setSheet('area')}
                    />
                    <FilterChip
                        label={sort === 'relevance' ? 'Sort' : sortLabel}
                        icon={
                            <ArrowUpDown
                                size={16}
                                color={sort !== 'relevance' ? colors.primary : colors.textPrimary}
                            />
                        }
                        active={sort !== 'relevance'}
                        chevron={false}
                        onPress={() => setSheet('sort')}
                    />
                </ScrollView>

                {/* Featured venues */}
                <View
                    style={styles.section}
                    onLayout={e => {
                        listY.current = e.nativeEvent.layout.y;
                    }}
                >
                    <SectionHeader
                        title="Featured venues"
                        right={
                            !venuesLoading && (
                                <Text style={styles.foundText}>
                                    <Text style={styles.foundCount}>{foundCount}</Text>{' '}
                                    {foundCount === 1 ? 'venue' : 'venues'} found
                                </Text>
                            )
                        }
                    />

                    {venuesLoading && venues.length === 0 ? (
                        <View style={styles.skeletonList}>
                            {[0, 1, 2].map(i => (
                                <Skeleton key={i} width={screenW - spacing.lg * 2} height={160} />
                            ))}
                        </View>
                    ) : visibleVenues.length > 0 ? (
                        visibleVenues.map(v => (
                            <VenueCard
                                key={v._id}
                                venue={v}
                                isFavourite={!!favorites[v._id]}
                                onToggleFavourite={() => toggleFavorite(v._id)}
                                onPress={() => openVenue(v)}
                            />
                        ))
                    ) : (
                        <View style={styles.empty}>
                            <Building2 size={32} color={colors.textMuted} />
                            <Text style={styles.emptyTitle}>No venues match your search</Text>
                            <Text style={styles.emptyText}>
                                Try changing or clearing your filters.
                            </Text>
                            <Pressable
                                onPress={resetFilters}
                                accessibilityRole="button"
                                style={styles.emptyBtn}
                            >
                                <Text style={styles.emptyBtnText}>Clear filters</Text>
                            </Pressable>
                        </View>
                    )}

                    {venues.length > 0 && (
                        <Pressable
                            onPress={openExplore}
                            accessibilityRole="button"
                            style={({ pressed }) => [
                                styles.exploreBtn,
                                pressed && { backgroundColor: colors.primarySoft },
                            ]}
                        >
                            <Text style={styles.exploreBtnText}>Explore all venues</Text>
                        </Pressable>
                    )}
                </View>

                {/* Services */}
                {(servicesLoading || services.length > 0) && (
                    <View style={styles.section}>
                        <SectionHeader title="Event services" onViewAll={openServices} />
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.hList}
                        >
                            {servicesLoading && services.length === 0
                                ? [0, 1].map(i => (
                                      <Skeleton key={i} width={SERVICE_CARD_W} height={232} />
                                  ))
                                : services.map(s => (
                                      <ServiceCard key={s._id} service={s} onPress={openService} />
                                  ))}
                        </ScrollView>
                    </View>
                )}
            </ScrollView>

            {/* One reusable sheet for date / guests / price / area / city / sort */}
            <PickerSheet
                visible={!!sheet}
                title={activeSheet?.title ?? ''}
                options={activeSheet?.options ?? []}
                selected={activeSheet?.selected}
                onSelect={value => {
                    activeSheet?.onSelect(value);
                    setSheet(null);
                }}
                onClose={() => setSheet(null)}
            />
        </View>
    );
};

export default UserDashboardScreen;

/* -------------------------------------------------------------------------- */
/*                                   Styles                                   */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },

    /* Hero + search */
    hero: {
        backgroundColor: colors.primarySoft,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        paddingBottom: spacing.xl,
        borderBottomLeftRadius: radius.lg + 8,
        borderBottomRightRadius: radius.lg + 8,
        overflow: 'hidden',
    },
    heroBlob: {
        position: 'absolute',
        top: -60,
        right: -50,
        width: 180,
        height: 180,
        borderRadius: 90,
        backgroundColor: colors.primaryLight,
        opacity: 0.6,
    },
    heroTitle: {
        ...typography.h2,
        fontSize: 24,
        lineHeight: 30,
        color: colors.textPrimary,
        fontFamily: FONTS.semiBold,
    },
    heroSubtitle: {
        ...typography.body,
        fontSize: 14,
        color: colors.textSecondary,
        marginTop: 4,
        marginBottom: spacing.lg,
    },
    searchCard: {
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        padding: spacing.md,
        gap: spacing.md,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1,
        shadowRadius: 18,
        elevation: 5,
    },
    searchInputWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        height: 48,
        paddingHorizontal: spacing.md,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
    },
    searchInput: {
        flex: 1,
        height: 44,
        padding: 0,
        ...typography.body,
        fontSize: 15,
        color: colors.textPrimary,
    },
    tileRow: {
        flexDirection: 'row',
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        overflow: 'hidden',
    },
    tile: {
        flex: 1,
        paddingVertical: spacing.sm + 2,
        paddingHorizontal: spacing.md,
        gap: 2,
    },
    tileLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    tileLabel: { ...typography.caption, fontSize: 12, color: colors.textSecondary },
    tileValue: {
        ...typography.body,
        fontSize: 14,
        fontWeight: '600',
        color: colors.textPrimary,
    },
    tileDivider: { width: 1, backgroundColor: colors.border },
    searchBtn: {
        height: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        borderRadius: radius.md,
        backgroundColor: colors.primary,
    },
    searchBtnText: {
        ...typography.body,
        fontSize: 16,
        fontWeight: '600',
        color: colors.textOnPrimary,
    },

    /* Venue types */
    typeList: {
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.lg,
        gap: spacing.md,
    },
    typeItem: { width: 72, alignItems: 'center', gap: spacing.sm },
    typeIconBox: {
        width: 64,
        height: 64,
        borderRadius: radius.lg,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.primarySoft,
        borderWidth: 1,
        borderColor: '#FBE6CC',
    },
    typeIconBoxActive: {
        backgroundColor: colors.primaryLight,
        borderColor: colors.primary,
        borderWidth: 1.5,
    },
    typeEmoji: { fontSize: 28 },
    typeName: {
        ...typography.caption,
        fontSize: 12,
        lineHeight: 15,
        color: colors.textPrimary,
        textAlign: 'center',
        minHeight: 30,
    },

    /* Filter chips */
    chipList: {
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        paddingBottom: 2,
        gap: spacing.sm + 2,
        alignItems: 'center',
    },
    filterHint: {
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        height: 40,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    chipActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
    chipLabel: { ...typography.body, fontSize: 14, color: colors.textPrimary, maxWidth: 140 },

    /* Sections */
    section: { marginTop: spacing.xl },
    sectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.lg,
        marginBottom: spacing.xs,
    },
    sectionTitle: {
        ...typography.h2,
        fontSize: 20,
        color: colors.textPrimary,
        fontFamily: FONTS.semiBold, // weight comes from the font itself
    },
    viewAll: { ...typography.body, fontSize: 15, fontWeight: '500', color: colors.primary },
    foundText: { ...typography.body, fontSize: 14, color: colors.textSecondary },
    foundCount: { color: colors.primary, fontWeight: '600' },
    hList: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.md },

    skeletonList: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.md },

    /* Empty + explore */
    empty: {
        alignItems: 'center',
        gap: spacing.sm,
        marginTop: spacing.md,
        marginHorizontal: spacing.lg,
        paddingVertical: spacing.xl,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        borderStyle: 'dashed',
    },
    emptyTitle: { ...typography.body, fontSize: 16, fontWeight: '600', color: colors.textPrimary },
    emptyText: { ...typography.caption, color: colors.textSecondary, marginBottom: spacing.xs },
    emptyBtn: {
        height: 36,
        paddingHorizontal: spacing.lg,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.md,
        borderWidth: 1.2,
        borderColor: colors.primary,
        backgroundColor: colors.surface,
    },
    emptyBtnText: { ...typography.body, fontSize: 13, fontWeight: '600', color: colors.primary },
    exploreBtn: {
        height: 46,
        marginTop: spacing.lg,
        marginHorizontal: spacing.lg,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.pill,
        borderWidth: 1.2,
        borderColor: colors.primary,
        backgroundColor: colors.surface,
    },
    exploreBtnText: { ...typography.body, fontSize: 15, fontWeight: '600', color: colors.primary },

    /* Picker sheet */
    sheetRoot: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(32,30,30,0.5)' },
    sheet: {
        maxHeight: '70%',
        backgroundColor: colors.surface,
        borderTopLeftRadius: radius.lg + 4,
        borderTopRightRadius: radius.lg + 4,
        paddingTop: spacing.sm,
        paddingBottom: spacing.xl,
    },
    sheetHandle: {
        alignSelf: 'center',
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: colors.border,
        marginBottom: spacing.md,
    },
    sheetHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.xl,
        paddingBottom: spacing.md,
    },
    sheetTitle: { ...typography.h2, fontSize: 20, color: colors.textPrimary },
    sheetRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.xl,
        paddingVertical: spacing.md + 2,
    },
    sheetEmoji: { fontSize: 22 },
    sheetRowText: { flex: 1, ...typography.body, fontSize: 16, color: colors.textPrimary },
    sheetDivider: { height: 1, backgroundColor: colors.divider, marginHorizontal: spacing.xl },
});
