import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Dimensions,
    FlatList,
    Image,
    LayoutChangeEvent,
    Linking,
    NativeScrollEvent,
    NativeSyntheticEvent,
    Pressable,
    RefreshControl,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import {
    BadgeCheck,
    Calendar,
    Camera,
    Car,
    ChevronLeft,
    CircleAlert,
    CircleCheck,
    Clock,
    Eye,
    Heart,
    ImageIcon,
    Images,
    MapPin,
    MessageCircle,
    MessagesSquare,
    Music,
    Navigation,
    Palette,
    PauseCircle,
    PawPrint,
    Pencil,
    Phone,
    Play,
    Share2,
    Sparkles,
    Star,
    Store,
    Tag,
    Users,
    Utensils,
    Video,
    Wine,
    X,
    type LucideIcon,
} from 'lucide-react-native';
import { RootStackParamList } from '@/types/RootStackParamList';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { useAlert } from '@/providers/AlertProvider';
import { useGetMe } from '@/features/profile/profile.hook';
import { PostThumbnail, ReelViewer } from '../components/ReelViewer';
import {
    useGetVenueBlockedDates,
    useGetVenueCoupon,
    useGetVenueDetail,
    useGetVenueMediaProfile,
    useGetVenuePosts,
    useGetVenueReview,
} from '../venue.hook';

type Props = NativeStackScreenProps<RootStackParamList, 'VenueDetail'>;

const TABS = [
    'Overview',
    'Pricing',
    'Facilities',
    'Menu',
    'Reviews',
    'Posts',
    'Photos',
    'Location',
] as const;
type TabKey = (typeof TABS)[number];

const { width: SCREEN_W } = Dimensions.get('window');
const HERO_H = 280;
const TAB_BAR_H = 52;
const BOTTOM_PAD = 110;
const SCROLL_LOCK_MS = 800;
const POST_SIZE = (SCREEN_W - spacing.lg * 2 - spacing.sm * 2) / 3;

const PAX_LABELS: Record<string, string> = {
    withoutFood: 'Without Food',
    breakfastOnly: 'Breakfast Only',
    breakfastLunch: 'Breakfast + Lunch',
    lunchOnly: 'Lunch Only',
    dinnerOnly: 'Dinner Only',
    allMeals: 'All Meals',
};
const SLOTS: Record<string, [string, string]> = {
    hourly: ['Hourly', 'Per Hour'],
    halfDay: ['Half Day', 'Per Half Day'],
    fullDay: ['Full Day', 'Per Day'],
};
const MODEL_TITLES: Record<string, string> = {
    onlyRent: 'Only Rent',
    rentWithAmenities: 'Rent + Amenities',
    customPricing: 'Custom Pricing',
};
const STATUS: Record<string, { fg: string; bg: string }> = {
    approved: { fg: '#15803D', bg: '#D9F2E1' },
    pending: { fg: '#B45309', bg: '#FDE6CC' },
    rejected: { fg: colors.danger, bg: '#FBE1E1' },
};

type PriceRow = { label: string; rate: number; unit: string; note?: string };
type PriceGroup = { title: string; rows: PriceRow[] };

const inr = (n?: number) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const cap = (s = '') => s.replace(/^./, c => c.toUpperCase());
const shortDate = (d: string) =>
    new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

const compact = (n?: number) => {
    const v = Number(n || 0);
    return v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1).replace(/\.0$/, '')}K` : `${v}`;
};

const fmtTime = (t?: string) => {
    if (!t) return '';
    const [h, m] = t.split(':').map(Number);
    return `${String(h % 12 || 12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${
        h >= 12 ? 'PM' : 'AM'
    }`;
};

const buildPricing = (p: any): PriceGroup[] => {
    if (!p) return [];
    const groups: PriceGroup[] = [];

    const paxRows = Object.keys(PAX_LABELS)
        .filter(k => p.perPax?.[k]?.rate > 0)
        .map(k => ({
            label: PAX_LABELS[k],
            rate: p.perPax[k].rate,
            unit: 'Per Pax',
            note: p.perPax[k].minPax > 1 ? `Min ${p.perPax[k].minPax} pax` : undefined,
        }));
    if (paxRows.length) groups.push({ title: 'Per Pax', rows: paxRows });

    Object.keys(MODEL_TITLES).forEach(m => {
        const rows: PriceRow[] = Object.keys(SLOTS)
            .filter(s => p[m]?.[s]?.rate > 0)
            .map(s => ({
                label: SLOTS[s][0],
                rate: p[m][s].rate,
                unit: SLOTS[s][1],
                note:
                    p[m][s].extraPerHour > 0
                        ? `+${inr(p[m][s].extraPerHour)}/extra hour`
                        : undefined,
            }));
        (p[m]?.packages ?? []).forEach((pk: any) => {
            const rate = pk.price ?? pk.rate;
            if (rate > 0) rows.push({ label: pk.name, rate, unit: pk.unit ?? 'Package' });
        });
        if (rows.length) groups.push({ title: MODEL_TITLES[m], rows });
    });

    const legacy: PriceRow[] = [];
    Object.keys(SLOTS).forEach(s => {
        const key = s === 'hourly' ? 'perHour' : s;
        (['weekday', 'weekend'] as const).forEach(d => {
            const rate = p[key]?.[d];
            if (rate > 0)
                legacy.push({ label: `${SLOTS[s][0]} · ${cap(d)}`, rate, unit: SLOTS[s][1] });
        });
    });
    if (legacy.length) groups.push({ title: 'Standard Rates', rows: legacy });

    return groups;
};

const getGstNote = (tax: any) => {
    if (tax?.taxType === 'GST Extra') return `+ ${tax.gstRate}% GST`;
    if (tax?.taxType === 'GST Not Applicable') return 'No GST applicable';
    return 'Inclusive of taxes';
};

const getUpcomingBlockedDates = (dates: string[]) => {
    const today = new Date().setHours(0, 0, 0, 0);
    return [...new Set(dates.map(d => d.slice(0, 10)))].filter(d => new Date(d).getTime() >= today);
};

const SectionTitle = ({ title }: { title: string }) => (
    <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>{title}</Text>
    </View>
);

const EmptyState = ({ icon: Glyph, text }: { icon: LucideIcon; text: string }) => (
    <View style={styles.empty}>
        <Glyph size={28} color={colors.textMuted} />
        <Text style={styles.emptyText}>{text}</Text>
    </View>
);

const Stat = ({ label, value, light }: { label: string; value: string; light?: boolean }) => (
    <View style={styles.stat}>
        <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
            {value}
        </Text>
        <Text style={styles.statLabel}>{label}</Text>
    </View>
);

const Badge = ({ text, fg, bg }: { text: string; fg: string; bg: string }) => (
    <View style={[styles.badge, { backgroundColor: bg }]}>
        <Text style={[styles.badgeText, { color: fg }]}>{text}</Text>
    </View>
);

const AmenityChip = ({ name }: { name: string }) => (
    <View style={styles.chip}>
        <CircleCheck size={16} color={colors.primary} />
        <Text style={styles.chipText}>{name}</Text>
    </View>
);

const ListRow = ({ label, value, sub }: { label: string; value: string; sub?: string }) => (
    <View style={styles.listRow}>
        <View style={styles.flex}>
            <Text style={styles.listLabel}>{label}</Text>
            {!!sub && <Text style={styles.mutedSmall}>{sub}</Text>}
        </View>
        <Text style={styles.listValue}>{value}</Text>
    </View>
);

const PostTile = ({ post, onPress }: { post: any; onPress: () => void }) => (
    <Pressable style={styles.postTile} onPress={onPress}>
        <PostThumbnail post={post} />
        {post.mediaType === 'video' && (
            <View style={styles.postBadge}>
                <Play size={12} color="#fff" fill="#fff" />
            </View>
        )}
        <View style={styles.postMeta}>
            <Heart size={11} color="#fff" fill="#fff" />
            <Text style={styles.postMetaText}>{compact(post.likesCount)}</Text>
            <Eye size={11} color="#fff" style={styles.postMetaGap} />
            <Text style={styles.postMetaText}>{compact(post.viewsCount)}</Text>
        </View>
    </Pressable>
);

const VenueDetailScreen = ({ navigation, route }: Props) => {
    const { sku, id } = route.params;
    const alert = useAlert();

    const { data: me } = useGetMe();
    const { data: venueDetail, refetch: refetchVenue, isLoading } = useGetVenueDetail(sku);
    const { data: blockedDates, refetch: refetchBlocked } = useGetVenueBlockedDates(sku);
    const { data: venueReview, refetch: refetchReviews } = useGetVenueReview(id);
    const { data: venueCoupons, refetch: refetchCoupons } = useGetVenueCoupon(id);
    const { data: mediaProfile, refetch: refetchProfile } = useGetVenueMediaProfile(sku);
    const { data: posts, refetch: refetchPosts } = useGetVenuePosts(sku, {
        tab: 'posts',
        page: 1,
        limit: 10,
    });

    const [refreshing, setRefreshing] = useState(false);
    const [imgIndex, setImgIndex] = useState(0);
    const [aboutOpen, setAboutOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<TabKey>('Overview');
    const [liked, setLiked] = useState(false);
    const [preview, setPreview] = useState(false);
    const [reelIndex, setReelIndex] = useState<number | null>(null);
    const [viewH, setViewH] = useState(0);
    const [lastSectionH, setLastSectionH] = useState(0);

    const scrollRef = useRef<ScrollView>(null);
    const heroRef = useRef<FlatList<string>>(null);
    const tabScrollRef = useRef<ScrollView>(null);
    const sectionY = useRef<Partial<Record<TabKey, number>>>({});
    const tabX = useRef<Partial<Record<TabKey, { x: number; w: number }>>>({});
    const isAutoScrolling = useRef(false);
    const lockTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const venue: any = (venueDetail as any)?.venue ?? venueDetail;
    const profile: any = (mediaProfile as any)?.profile;
    const stats = profile?.stats;
    const reviews: any[] = (venueReview as any)?.reviews ?? [];
    const coupons: any[] = (venueCoupons as any)?.coupons ?? [];
    const postList: any[] = (posts as any)?.posts ?? [];
    const blocked = useMemo(
        () => getUpcomingBlockedDates((blockedDates as any)?.dates ?? []),
        [blockedDates],
    );

    const myId = (me as any)?.user?._id ?? (me as any)?.user?.id;
    const ownerId = venue?.owner?._id ?? venue?.owner;
    const isOwner = !!myId && myId === ownerId;
    const ownerView = isOwner && !preview;

    const images: string[] = useMemo(() => {
        const list = (venue?.images ?? []).map((i: any) => i.url).filter(Boolean);
        if (!list.length && profile?.coverImage) list.push(profile.coverImage);
        return list;
    }, [venue, profile]);

    const { included, paid } = useMemo(() => {
        const seen = new Set<string>();
        const available = (venue?.amenities?.basic ?? []).filter((a: any) => {
            if (a.available === false || seen.has(a.name)) return false;
            seen.add(a.name);
            return true;
        });
        return {
            included: available.filter((a: any) => a.type === 'Included'),
            paid: available.filter((a: any) => a.type === 'Paid' && a.rate > 0),
        };
    }, [venue]);

    const additionalFacilities: any[] = useMemo(
        () => (venue?.additionalFacilities ?? []).filter((f: any) => f.available),
        [venue],
    );

    const catering = venue?.cateringFacility;
    const mealGroups = useMemo(
        () =>
            [
                { key: 'lunchDinner', title: 'Lunch & Dinner' },
                { key: 'breakfast', title: 'Breakfast' },
            ]
                .map(g => ({
                    ...g,
                    items: (catering?.[g.key] ?? []).filter((m: any) => m.available),
                }))
                .filter(g => g.items.length > 0),
        [catering],
    );
    const beverages: any[] = useMemo(
        () => (catering?.beverages ?? []).filter((b: any) => b.available),
        [catering],
    );
    const hasMenu = mealGroups.length > 0 || beverages.length > 0;

    const priceGroups = useMemo(() => buildPricing(venue?.pricing), [venue]);
    const price = useMemo(() => {
        const rows = priceGroups.flatMap(g => g.rows);
        if (rows.length) return rows.reduce((a, b) => (b.rate < a.rate ? b : a));
        return venue?.startingPrice > 0 ? { rate: venue.startingPrice, unit: '' } : null;
    }, [priceGroups, venue]);

    const tabs = useMemo(
        () =>
            TABS.filter(
                t => (t !== 'Menu' || hasMenu) && (t !== 'Pricing' || priceGroups.length > 0),
            ),
        [hasMenu, priceGroups],
    );

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await Promise.all(
            [
                refetchVenue,
                refetchBlocked,
                refetchReviews,
                refetchCoupons,
                refetchProfile,
                refetchPosts,
            ].map(r => r()),
        );
        setRefreshing(false);
    }, [
        refetchVenue,
        refetchBlocked,
        refetchReviews,
        refetchCoupons,
        refetchProfile,
        refetchPosts,
    ]);

    useEffect(() => {
        if (!tabs.includes(activeTab)) setActiveTab(tabs[0]);
    }, [tabs, activeTab]);

    useEffect(() => {
        const l = tabX.current[activeTab];
        if (!l) return;
        tabScrollRef.current?.scrollTo({
            x: Math.max(l.x - SCREEN_W / 2 + l.w / 2, 0),
            animated: true,
        });
    }, [activeTab]);

    useEffect(
        () => () => {
            if (lockTimer.current) clearTimeout(lockTimer.current);
        },
        [],
    );

    const lockAutoScroll = () => {
        isAutoScrolling.current = true;
        if (lockTimer.current) clearTimeout(lockTimer.current);
        lockTimer.current = setTimeout(() => {
            isAutoScrolling.current = false;
        }, SCROLL_LOCK_MS);
    };

    const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
        if (isAutoScrolling.current) return;
        const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
        const y = contentOffset.y + TAB_BAR_H + 16;
        const atBottom = contentOffset.y + layoutMeasurement.height >= contentSize.height - 4;

        let current = tabs[0];
        tabs.forEach(t => {
            const top = sectionY.current[t];
            if (top !== undefined && y >= top) current = t;
        });
        if (atBottom) current = tabs[tabs.length - 1];
        if (current !== activeTab) setActiveTab(current);
    };

    const goToTab = (tab: TabKey) => {
        setActiveTab(tab);
        lockAutoScroll();
        scrollRef.current?.scrollTo({
            y: Math.max((sectionY.current[tab] ?? 0) - TAB_BAR_H - 8, 0),
            animated: true,
        });
    };

    const showHeroImage = (index: number) => {
        setImgIndex(index);
        heroRef.current?.scrollToIndex({ index, animated: false });
        lockAutoScroll();
        scrollRef.current?.scrollTo({ y: 0, animated: true });
        setActiveTab(tabs[0]);
    };

    const markSection = (tab: TabKey) => ({
        onLayout: (e: LayoutChangeEvent) => {
            const { y, height } = e.nativeEvent.layout;
            sectionY.current[tab] = y;
            if (tab === tabs[tabs.length - 1]) setLastSectionH(height);
        },
    });

    if (isLoading || !venue) {
        return (
            <View style={styles.center}>
                {isLoading ? (
                    <ActivityIndicator size="large" color={colors.primary} />
                ) : (
                    <EmptyState icon={CircleAlert} text="Venue details not available" />
                )}
            </View>
        );
    }

    const phone = venue.ownerInfo?.mobile || venue.owner?.phone;
    const schedule = venue.availability?.onlineBookingSchedule;
    const timing = schedule?.enabled
        ? `${fmtTime(schedule.openingTime)} - ${fmtTime(schedule.closingTime)}`
        : '24 Hours';
    const capacity = venue.capacity ? `${String(venue.capacity).replace('-', ' - ')} Pax` : null;
    const about = venue.description || profile?.bio;
    const cancel = venue.cancellationPolicy;
    const parking = venue.location?.parkingDetails;
    const verified = venue.isVerified ?? profile?.isVerified;
    const bottomSpacer = Math.max(viewH - TAB_BAR_H - 8 - lastSectionH - BOTTOM_PAD, 0);
    const st = STATUS[venue.status] ?? STATUS.pending;
    const completion = Math.min(100, Number(venue.profileCompletion ?? 0));
    const rules = venue.rulesAndPolicies;

    const ruleItems = [
        { icon: Utensils, label: 'Food', value: rules?.foodPolicy },
        { icon: Store, label: 'Outside Vendors', value: rules?.outsideVendors },
        { icon: Palette, label: 'Decoration', value: rules?.decoration },
        { icon: Music, label: 'Music / Noise', value: rules?.musicNoise },
        { icon: Wine, label: 'Alcohol', value: rules?.alcohol },
        { icon: PawPrint, label: 'Pets', value: rules?.pets },
    ].filter(r => !!r.value);

    const cancelRows = cancel
        ? [
              {
                  label: `More than ${cancel.moreThanDays} days before`,
                  refund: cancel.moreThanDaysRefund,
              },
              { label: `Within ${cancel.withinDays} days`, refund: cancel.withinDaysRefund },
              { label: `Within ${cancel.withinHours} hours`, refund: cancel.withinHoursRefund },
              { label: 'No show', refund: cancel.noShowRefund },
          ]
        : [];

    const onShare = () =>
        Share.share({ message: `Check out ${venue.businessName} on RentalMeet` }).catch(() => {});
    const onCall = () => phone && Linking.openURL(`tel:${phone}`);
    const onChat = () =>
        phone &&
        Linking.openURL(
            `https://wa.me/91${phone}?text=${encodeURIComponent(
                `Hi, I'm interested in booking ${venue.businessName}`,
            )}`,
        );
    const onOpenMap = () =>
        venue.location?.googleMapLink && Linking.openURL(venue.location.googleMapLink);
    const onBook = () => navigation.navigate('Booking', { sku });
    const onEdit = () => alert.info('Coming Soon', 'Editing venue is coming soon.');

    return (
        <View style={styles.root}>
            <ScrollView
                ref={scrollRef}
                showsVerticalScrollIndicator={false}
                stickyHeaderIndices={[2]}
                scrollEventThrottle={16}
                onScroll={onScroll}
                onScrollBeginDrag={() => {
                    isAutoScrolling.current = false;
                }}
                onLayout={e => setViewH(e.nativeEvent.layout.height)}
                contentContainerStyle={{ paddingBottom: BOTTOM_PAD }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={onRefresh}
                        tintColor={colors.primary}
                        colors={[colors.primary]}
                    />
                }
            >
                <View style={styles.hero}>
                    {images.length ? (
                        <FlatList
                            ref={heroRef}
                            data={images}
                            horizontal
                            pagingEnabled
                            showsHorizontalScrollIndicator={false}
                            keyExtractor={(u, i) => `${u}-${i}`}
                            getItemLayout={(_, index) => ({
                                length: SCREEN_W,
                                offset: SCREEN_W * index,
                                index,
                            })}
                            onMomentumScrollEnd={e =>
                                setImgIndex(Math.round(e.nativeEvent.contentOffset.x / SCREEN_W))
                            }
                            renderItem={({ item }) => (
                                <Image source={{ uri: item }} style={styles.heroImg} />
                            )}
                        />
                    ) : (
                        <View style={[styles.heroImg, styles.heroPlaceholder]}>
                            <ImageIcon size={48} color={colors.textMuted} />
                        </View>
                    )}
                    <View style={styles.heroShade} pointerEvents="none" />

                    <View style={styles.heroActions}>
                        <Pressable style={styles.roundBtn} onPress={() => navigation.goBack()}>
                            <ChevronLeft size={22} color={colors.secondary} />
                        </Pressable>
                        <View style={styles.rowGap}>
                            {preview ? (
                                <Pressable
                                    style={styles.previewPill}
                                    onPress={() => setPreview(false)}
                                >
                                    <X size={14} color="#fff" />
                                    <Text style={styles.previewText}>Exit preview</Text>
                                </Pressable>
                            ) : isOwner ? (
                                <Pressable style={styles.roundBtn} onPress={() => setPreview(true)}>
                                    <Eye size={20} color={colors.secondary} />
                                </Pressable>
                            ) : (
                                <Pressable
                                    style={styles.roundBtn}
                                    onPress={() => setLiked(p => !p)}
                                >
                                    <Heart
                                        size={20}
                                        color={liked ? colors.like : colors.secondary}
                                        fill={liked ? colors.like : 'transparent'}
                                    />
                                </Pressable>
                            )}
                            <Pressable style={styles.roundBtn} onPress={onShare}>
                                <Share2 size={20} color={colors.secondary} />
                            </Pressable>
                        </View>
                    </View>

                    {images.length > 0 && (
                        <>
                            <View style={styles.counter}>
                                <Text style={styles.counterText}>
                                    {imgIndex + 1}/{images.length}
                                </Text>
                            </View>
                            <Pressable style={styles.allPhotos} onPress={() => goToTab('Photos')}>
                                <Camera size={16} color="#fff" />
                                <Text style={styles.allPhotosText}>All Photos</Text>
                            </Pressable>
                        </>
                    )}
                </View>

                <View style={styles.summary}>
                    <View style={styles.summaryTop}>
                        {profile?.profilePhoto ? (
                            <Image source={{ uri: profile.profilePhoto }} style={styles.logo} />
                        ) : (
                            <View style={[styles.logo, styles.logoFallback]}>
                                <Text style={styles.logoText}>{venue.businessName?.[0]}</Text>
                            </View>
                        )}
                        <View style={styles.flex}>
                            <View style={styles.row}>
                                <Text style={styles.name} numberOfLines={2}>
                                    {venue.businessName}
                                </Text>
                                {verified && (
                                    <BadgeCheck
                                        size={18}
                                        color={colors.primary}
                                        style={styles.verified}
                                    />
                                )}
                            </View>
                            <View style={[styles.row, styles.mt4]}>
                                <MapPin size={15} color={colors.textSecondary} />
                                <Text style={styles.metaText} numberOfLines={1}>
                                    {venue.location?.area}, {venue.location?.city}
                                </Text>
                            </View>
                            <View style={[styles.row, styles.mt6]}>
                                <View style={styles.ratingPill}>
                                    <Star fill={colors.primary} size={12} color={colors.primary} />
                                    <Text style={styles.ratingText}>
                                        {venue.reviewCount > 0
                                            ? Number(venue.rating).toFixed(1)
                                            : 'New'}
                                    </Text>
                                </View>
                                <Text style={styles.mutedSmall}>
                                    {venue.reviewCount > 0
                                        ? `(${venue.reviewCount} Reviews)`
                                        : 'No reviews yet'}
                                </Text>
                            </View>
                        </View>
                    </View>

                    {stats && (
                        <View style={styles.statsRow}>
                            <Stat label="Posts" value={compact(stats.posts)} />
                            <Stat label="Followers" value={compact(stats.followers)} />
                            <Stat label="Likes" value={compact(stats.likes)} />
                            <Stat label="Views" value={compact(stats.views)} />
                        </View>
                    )}

                    <View style={styles.infoRow}>
                        {capacity && (
                            <View style={styles.infoItem}>
                                <Users size={16} color={colors.primary} />
                                <Text style={styles.infoText}>{capacity}</Text>
                            </View>
                        )}
                        <View style={styles.infoItem}>
                            <Clock size={16} color={colors.primary} />
                            <Text style={styles.infoText}>{timing}</Text>
                        </View>
                        {!!venue.yearEstablished && (
                            <View style={styles.infoItem}>
                                <Calendar size={16} color={colors.primary} />
                                <Text style={styles.infoText}>Since {venue.yearEstablished}</Text>
                            </View>
                        )}
                    </View>

                    {ownerView && (
                        <View style={styles.ownerCard}>
                            <View style={styles.ownerHead}>
                                <Badge text={cap(venue.status)} fg={st.fg} bg={st.bg} />
                                <Badge
                                    text={venue.isActive ? 'Live' : 'Hidden'}
                                    fg={venue.isActive ? '#15803D' : '#3F4A66'}
                                    bg={venue.isActive ? '#D9F2E1' : '#E6E9F2'}
                                />
                                <Text style={[styles.mutedSmall, styles.mlAuto]}>
                                    Profile {completion}%
                                </Text>
                            </View>
                            <View style={styles.progress}>
                                <View style={[styles.progressFill, { width: `${completion}%` }]} />
                            </View>
                            <View style={styles.ownerStats}>
                                <Stat label="Bookings" value={compact(venue.totalBookings)} />
                                <Stat label="Earnings" value={inr(venue.totalEarnings)} />
                                <Stat
                                    label="Rating"
                                    value={
                                        venue.reviewCount > 0
                                            ? Number(venue.rating).toFixed(1)
                                            : '--'
                                    }
                                />
                                <Stat label="Reviews" value={compact(venue.reviewCount)} />
                            </View>
                            {venue.isBookingStopped && (
                                <View style={styles.notice}>
                                    <PauseCircle size={16} color={colors.danger} />
                                    <Text style={styles.noticeText}>
                                        Bookings paused
                                        {venue.stopBookingReason
                                            ? `: ${venue.stopBookingReason}`
                                            : ''}
                                    </Text>
                                </View>
                            )}
                            {!!venue.rejectionReason && (
                                <View style={styles.notice}>
                                    <CircleAlert size={16} color={colors.danger} />
                                    <Text style={styles.noticeText}>{venue.rejectionReason}</Text>
                                </View>
                            )}
                        </View>
                    )}
                </View>

                <View style={styles.tabBarWrap}>
                    <ScrollView
                        ref={tabScrollRef}
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.tabBar}
                    >
                        {tabs.map(t => {
                            const active = t === activeTab;
                            return (
                                <Pressable
                                    key={t}
                                    onPress={() => goToTab(t)}
                                    onLayout={e => {
                                        const { x, width } = e.nativeEvent.layout;
                                        tabX.current[t] = { x, w: width };
                                    }}
                                    style={styles.tab}
                                >
                                    <Text style={[styles.tabText, active && styles.tabTextActive]}>
                                        {t}
                                    </Text>
                                    <View
                                        style={[styles.tabLine, active && styles.tabLineActive]}
                                    />
                                </Pressable>
                            );
                        })}
                    </ScrollView>
                </View>

                <View style={styles.section} {...markSection('Overview')}>
                    {(venue.venueType ?? []).length > 0 && (
                        <View style={styles.highlights}>
                            {venue.venueType.slice(0, 4).map((t: string) => (
                                <View key={t} style={styles.highlightChip}>
                                    <Sparkles size={14} color={colors.primary} />
                                    <Text style={styles.highlightText}>{t}</Text>
                                </View>
                            ))}
                        </View>
                    )}

                    {coupons.length > 0 && (
                        <View style={styles.couponCard}>
                            <Tag size={20} color={colors.primary} />
                            <Text style={styles.couponText}>
                                {coupons.length} offer{coupons.length > 1 ? 's' : ''}{' '}
                                {ownerView ? 'active on your venue' : 'available on this venue'}
                            </Text>
                        </View>
                    )}

                    <SectionTitle title="About This Venue" />
                    <Text style={styles.body} numberOfLines={aboutOpen ? undefined : 4}>
                        {about}
                    </Text>
                    {about?.length > 160 && (
                        <Pressable onPress={() => setAboutOpen(p => !p)}>
                            <Text style={styles.link}>{aboutOpen ? 'Show less' : 'Read more'}</Text>
                        </Pressable>
                    )}

                    {!ownerView && !!phone && (
                        <View style={styles.contactCard}>
                            <View style={styles.row}>
                                <View style={styles.callIcon}>
                                    <Phone size={20} color="#fff" />
                                </View>
                                <View style={{ marginLeft: spacing.md }}>
                                    <Text style={styles.callTitle}>Call Now</Text>
                                    <Text style={styles.callNumber}>+91 {phone}</Text>
                                </View>
                            </View>
                            <View style={[styles.row, { marginTop: spacing.md }]}>
                                <Pressable
                                    style={[styles.outlineBtn, styles.flex]}
                                    onPress={onChat}
                                >
                                    <MessageCircle size={18} color={colors.primary} />
                                    <Text style={styles.outlineBtnText}>Chat with Venue</Text>
                                </Pressable>
                                <Pressable
                                    style={[styles.solidBtnSm, { marginLeft: spacing.sm }]}
                                    onPress={onCall}
                                >
                                    <Phone size={18} color="#fff" />
                                </Pressable>
                            </View>
                        </View>
                    )}

                    {included.length > 0 && (
                        <>
                            <SectionTitle title="Included Services" />
                            <View style={styles.chipWrap}>
                                {included.slice(0, 10).map((a: any) => (
                                    <AmenityChip key={a.name} name={a.name} />
                                ))}
                            </View>
                        </>
                    )}

                    {blocked.length > 0 &&
                        (ownerView ? (
                            <>
                                <Text style={styles.subHead}>Blocked Dates</Text>
                                <View style={styles.chipWrap}>
                                    {blocked.slice(0, 8).map(d => (
                                        <View key={d} style={styles.chip}>
                                            <Calendar size={14} color={colors.danger} />
                                            <Text style={styles.chipText}>{shortDate(d)}</Text>
                                        </View>
                                    ))}
                                </View>
                            </>
                        ) : (
                            <Text style={[styles.mutedSmall, { marginTop: spacing.lg }]}>
                                {blocked.length} upcoming date{blocked.length > 1 ? 's' : ''}{' '}
                                unavailable — check while booking.
                            </Text>
                        ))}
                </View>

                {priceGroups.length > 0 && (
                    <View style={styles.section} {...markSection('Pricing')}>
                        <SectionTitle title="Pricing" />
                        {priceGroups.map(g => (
                            <View key={g.title} style={styles.card}>
                                <Text style={styles.groupTitle}>{g.title}</Text>
                                {g.rows.map(r => (
                                    <ListRow
                                        key={r.label}
                                        label={r.label}
                                        sub={r.note}
                                        value={`${inr(r.rate)} ${
                                            r.unit ? `/ ${r.unit.replace('Per ', '')}` : ''
                                        }`}
                                    />
                                ))}
                            </View>
                        ))}
                        <Text style={[styles.mutedSmall, { marginTop: spacing.sm }]}>
                            {getGstNote(venue.taxSettings)}
                        </Text>
                    </View>
                )}

                <View style={styles.section} {...markSection('Facilities')}>
                    <SectionTitle title="Facilities" />
                    <View style={styles.chipWrap}>
                        {included.map((a: any) => (
                            <AmenityChip key={a.name} name={a.name} />
                        ))}
                    </View>

                    {paid.length > 0 && (
                        <>
                            <Text style={styles.subHead}>Paid Add-ons</Text>
                            {paid.map((a: any) => (
                                <ListRow
                                    key={a.name}
                                    label={a.name}
                                    value={`${inr(a.rate)}${
                                        a.rateType === 'Per Use' ? ' / use' : ''
                                    }`}
                                />
                            ))}
                        </>
                    )}

                    {additionalFacilities.length > 0 && (
                        <>
                            <Text style={styles.subHead}>Additional Facilities</Text>
                            {additionalFacilities.map((f: any) => (
                                <ListRow
                                    key={f._id}
                                    label={f.name}
                                    sub={f.description}
                                    value={
                                        f.type === 'Included'
                                            ? 'Included'
                                            : f.charges > 0
                                            ? inr(f.charges)
                                            : 'On request'
                                    }
                                />
                            ))}
                        </>
                    )}

                    {ruleItems.length > 0 && (
                        <>
                            <Text style={styles.subHead}>Rules & Policies</Text>
                            <View style={styles.card}>
                                {ruleItems.map((r, i) => (
                                    <View
                                        key={r.label}
                                        style={[styles.ruleRow, i > 0 && styles.ruleDivider]}
                                    >
                                        <r.icon size={18} color={colors.primary} />
                                        <Text style={styles.ruleLabel}>{r.label}</Text>
                                        <Text style={styles.ruleValue} numberOfLines={2}>
                                            {r.value}
                                        </Text>
                                    </View>
                                ))}
                            </View>
                        </>
                    )}

                    {cancel && (
                        <>
                            <Text style={styles.subHead}>
                                Cancellation Policy · {cancel.policyType}
                            </Text>
                            <View style={styles.card}>
                                {cancelRows.map((r, i) => (
                                    <View
                                        key={r.label}
                                        style={[styles.ruleRow, i > 0 && styles.ruleDivider]}
                                    >
                                        <Text style={[styles.ruleLabel, styles.flex]}>
                                            {r.label}
                                        </Text>
                                        <Text style={styles.refund}>{r.refund}% refund</Text>
                                    </View>
                                ))}
                            </View>
                        </>
                    )}
                </View>

                {hasMenu && (
                    <View style={styles.section} {...markSection('Menu')}>
                        <SectionTitle title="Menu & Catering" />
                        {mealGroups.map(group => (
                            <View key={group.key}>
                                <Text style={styles.subHead}>{group.title}</Text>
                                {group.items.map((m: any) => {
                                    const dot =
                                        m.foodType === 'Veg' ? colors.success : colors.danger;
                                    return (
                                        <View key={m._id} style={styles.menuCard}>
                                            <View style={styles.flex}>
                                                <View style={styles.row}>
                                                    {!!m.foodType && (
                                                        <View
                                                            style={[
                                                                styles.foodDot,
                                                                { borderColor: dot },
                                                            ]}
                                                        >
                                                            <View
                                                                style={[
                                                                    styles.foodDotInner,
                                                                    { backgroundColor: dot },
                                                                ]}
                                                            />
                                                        </View>
                                                    )}
                                                    <Text style={styles.menuName}>{m.name}</Text>
                                                </View>
                                                <Text style={styles.mutedSmall}>{m.items}</Text>
                                            </View>
                                            <View style={styles.priceCol}>
                                                <Text style={styles.menuPrice}>
                                                    {inr(m.ratePerPlate)}
                                                </Text>
                                                <Text style={styles.mutedSmall}>per plate</Text>
                                            </View>
                                        </View>
                                    );
                                })}
                            </View>
                        ))}
                        {beverages.length > 0 && (
                            <>
                                <Text style={styles.subHead}>Beverages</Text>
                                {beverages.map((b: any) => (
                                    <ListRow
                                        key={b._id}
                                        label={b.name}
                                        value={inr(b.ratePerUnit)}
                                    />
                                ))}
                            </>
                        )}
                    </View>
                )}

                <View style={styles.section} {...markSection('Reviews')}>
                    <SectionTitle title="Reviews" />
                    {reviews.length === 0 ? (
                        <EmptyState
                            icon={MessagesSquare}
                            text={
                                ownerView
                                    ? 'No reviews yet. Reviews appear after guests complete events.'
                                    : 'No reviews yet. Be the first to review after your event.'
                            }
                        />
                    ) : (
                        reviews.slice(0, 5).map((r: any, i: number) => (
                            <View key={r._id ?? i} style={styles.reviewCard}>
                                <View style={styles.row}>
                                    <Text style={styles.menuName}>
                                        {r.user?.name ?? r.userName ?? 'Guest'}
                                    </Text>
                                    <View style={[styles.ratingPill, styles.mlAuto]}>
                                        <Star
                                            fill={colors.primary}
                                            size={12}
                                            color={colors.primary}
                                        />
                                        <Text style={styles.ratingText}>{r.rating}</Text>
                                    </View>
                                </View>
                                {!!r.comment && (
                                    <Text style={[styles.body, styles.mt6]}>{r.comment}</Text>
                                )}
                            </View>
                        ))
                    )}
                </View>

                <View style={styles.section} {...markSection('Posts')}>
                    <SectionTitle title="Posts" />
                    {postList.length === 0 ? (
                        <EmptyState icon={Video} text="No posts yet" />
                    ) : (
                        <View style={styles.postGrid}>
                            {postList.map((p: any, i: number) => (
                                <PostTile key={p._id} post={p} onPress={() => setReelIndex(i)} />
                            ))}
                        </View>
                    )}
                </View>

                <View style={styles.section} {...markSection('Photos')}>
                    <SectionTitle title="Photo Gallery" />
                    {images.length === 0 ? (
                        <EmptyState icon={Images} text="No photos uploaded yet" />
                    ) : (
                        <FlatList
                            data={images}
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            keyExtractor={(u, i) => `${u}-${i}`}
                            ItemSeparatorComponent={() => <View style={{ width: spacing.sm }} />}
                            renderItem={({ item, index }) => (
                                <Pressable onPress={() => showHeroImage(index)}>
                                    <Image source={{ uri: item }} style={styles.galleryImg} />
                                </Pressable>
                            )}
                        />
                    )}
                </View>

                <View style={styles.section} {...markSection('Location')}>
                    <SectionTitle title="Location" />
                    <View style={styles.card}>
                        <View style={styles.locRow}>
                            <MapPin size={20} color={colors.primary} />
                            <Text style={[styles.body, styles.flex, styles.locText]}>
                                {venue.location?.address}
                            </Text>
                        </View>
                        {parking && (
                            <View style={[styles.locRow, styles.ruleDivider]}>
                                <Car size={20} color={colors.primary} />
                                <Text style={[styles.body, styles.flex, styles.locText]}>
                                    {parking.type} parking · {parking.carsCapacity} cars ·{' '}
                                    {parking.twoWheelerCapacity} two-wheelers
                                </Text>
                            </View>
                        )}
                    </View>
                    <Pressable
                        style={[styles.outlineBtn, { marginTop: spacing.md }]}
                        onPress={onOpenMap}
                    >
                        <Navigation size={18} color={colors.primary} />
                        <Text style={styles.outlineBtnText}>Open in Maps</Text>
                    </Pressable>
                </View>

                <View style={{ height: bottomSpacer }} />
            </ScrollView>

            <View style={styles.bottomBar}>
                <View style={styles.flex}>
                    {price ? (
                        <>
                            <View style={styles.priceRow}>
                                <Text style={styles.bottomPrice}>{inr(price.rate)}</Text>
                                {!!price.unit && (
                                    <Text style={styles.bottomUnit}> {price.unit}</Text>
                                )}
                            </View>
                            <Text style={styles.mutedSmall} numberOfLines={1}>
                                {!ownerView && venue.isBookingStopped && venue.stopBookingReason
                                    ? venue.stopBookingReason
                                    : getGstNote(venue.taxSettings)}
                            </Text>
                        </>
                    ) : (
                        <Text style={styles.bottomUnit}>Price on request</Text>
                    )}
                </View>
                {ownerView ? (
                    <Pressable style={styles.bookBtn} onPress={onEdit}>
                        <Pencil size={20} color={colors.textOnPrimary} />
                        <Text style={styles.bookText}>Edit Venue</Text>
                    </Pressable>
                ) : (
                    <Pressable
                        style={[styles.bookBtn, venue.isBookingStopped && styles.disabled]}
                        onPress={onBook}
                        disabled={venue.isBookingStopped}
                    >
                        <Calendar size={20} color={colors.textOnPrimary} />
                        <Text style={styles.bookText}>
                            {venue.isBookingStopped ? 'Unavailable' : 'Book Now'}
                        </Text>
                    </Pressable>
                )}
            </View>

            <ReelViewer
                posts={postList}
                startIndex={reelIndex}
                onClose={() => setReelIndex(null)}
            />
        </View>
    );
};

export default VenueDetailScreen;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.background,
    },
    flex: { flex: 1 },
    row: { flexDirection: 'row', alignItems: 'center' },
    rowGap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    mt4: { marginTop: 4 },
    mt6: { marginTop: 6 },
    mlAuto: { marginLeft: 'auto' },
    disabled: { opacity: 0.5 },

    hero: { height: HERO_H, backgroundColor: colors.border },
    heroImg: { width: SCREEN_W, height: HERO_H },
    heroPlaceholder: { alignItems: 'center', justifyContent: 'center' },
    heroShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.12)' },
    heroActions: {
        position: 'absolute',
        top: spacing.sm,
        left: spacing.lg,
        right: spacing.lg,
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    roundBtn: {
        width: 40,
        height: 40,
        borderRadius: radius.pill,
        backgroundColor: 'rgba(255,255,255,0.95)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    previewPill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        height: 40,
        paddingHorizontal: spacing.md,
        borderRadius: radius.pill,
        backgroundColor: 'rgba(32,30,30,0.85)',
    },
    previewText: { ...typography.caption, color: '#fff', fontWeight: '600' },
    counter: {
        position: 'absolute',
        right: spacing.lg,
        bottom: 36,
        backgroundColor: 'rgba(32,30,30,0.75)',
        paddingHorizontal: spacing.md,
        paddingVertical: 4,
        borderRadius: radius.pill,
    },
    counterText: { ...typography.caption, color: '#fff', fontWeight: '600' },
    allPhotos: {
        position: 'absolute',
        left: spacing.lg,
        bottom: 36,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(32,30,30,0.75)',
        paddingHorizontal: spacing.md,
        paddingVertical: 6,
        borderRadius: radius.md,
    },
    allPhotosText: { ...typography.caption, color: '#fff', marginLeft: 6, fontWeight: '600' },

    summary: {
        marginTop: -24,
        backgroundColor: colors.surface,
        borderTopLeftRadius: radius.lg + 8,
        borderTopRightRadius: radius.lg + 8,
        padding: spacing.lg,
    },
    summaryTop: { flexDirection: 'row' },
    logo: { width: 72, height: 72, borderRadius: radius.md, marginRight: spacing.md },
    logoFallback: {
        backgroundColor: colors.secondary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoText: { ...typography.h1, color: colors.primary },
    name: { ...typography.h2, color: colors.textPrimary, flexShrink: 1 },
    verified: { marginLeft: 6 },
    metaText: { ...typography.body, color: colors.textSecondary, marginLeft: 4, flex: 1 },
    ratingPill: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.primarySoft,
        borderRadius: radius.pill,
        paddingHorizontal: spacing.sm,
        paddingVertical: 3,
        marginRight: spacing.sm,
    },
    ratingText: {
        ...typography.caption,
        color: colors.textPrimary,
        fontWeight: '700',
        marginLeft: 4,
    },
    mutedSmall: { ...typography.caption, color: colors.textMuted },

    statsRow: {
        flexDirection: 'row',
        marginTop: spacing.lg,
        paddingVertical: spacing.md,
        borderRadius: radius.md,
        backgroundColor: colors.primaryLight,
    },
    stat: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
    statValue: { ...typography.subtitle, fontWeight: '700', color: colors.textPrimary },
    statLabel: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },

    infoRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginTop: spacing.lg,
        paddingTop: spacing.md,
        borderTopWidth: 1,
        borderTopColor: colors.divider,
    },
    infoItem: { flexDirection: 'row', alignItems: 'center', marginRight: spacing.lg, marginTop: 4 },
    infoText: { ...typography.caption, color: colors.textSecondary, marginLeft: 6 },

    ownerCard: {
        marginTop: spacing.lg,
        padding: spacing.md,
        gap: spacing.md,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.primary,
        backgroundColor: colors.primarySoft,
    },
    ownerHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    badge: { paddingVertical: 3, paddingHorizontal: 9, borderRadius: radius.pill },
    badgeText: { fontSize: 11, fontWeight: '700' },
    progress: {
        height: 6,
        borderRadius: 3,
        backgroundColor: colors.border,
        overflow: 'hidden',
    },
    progressFill: { height: '100%', borderRadius: 3, backgroundColor: colors.primary },
    ownerStats: {
        flexDirection: 'row',
        paddingVertical: spacing.sm,
        borderRadius: radius.md,
        backgroundColor: colors.surface,
    },
    notice: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        padding: spacing.sm,
        borderRadius: radius.md,
        backgroundColor: '#FBE1E1',
    },
    noticeText: { ...typography.caption, flex: 1, color: colors.danger },

    tabBarWrap: {
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    tabBar: { paddingHorizontal: spacing.sm, height: TAB_BAR_H },
    tab: { paddingHorizontal: spacing.md, justifyContent: 'space-between', alignItems: 'center' },
    tabText: { ...typography.body, color: colors.textSecondary, marginTop: 16, fontWeight: '500' },
    tabTextActive: { color: colors.primary, fontWeight: '700' },
    tabLine: { height: 3, width: '100%', backgroundColor: 'transparent', borderRadius: 2 },
    tabLineActive: { backgroundColor: colors.primary },

    section: { paddingHorizontal: spacing.lg, paddingTop: spacing.xl },
    sectionHead: { marginBottom: spacing.md },
    sectionTitle: { ...typography.h2, fontSize: 19, color: colors.textPrimary },
    subHead: {
        ...typography.subtitle,
        fontSize: 16,
        fontWeight: '600',
        color: colors.textPrimary,
        marginTop: spacing.xl,
        marginBottom: spacing.sm,
    },
    body: { ...typography.body, color: colors.textSecondary },
    link: { ...typography.body, color: colors.primary, fontWeight: '600', marginTop: 6 },

    highlights: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        backgroundColor: colors.primaryLight,
        borderRadius: radius.lg,
        padding: spacing.md,
        marginBottom: spacing.xl,
    },
    highlightChip: {
        flexDirection: 'row',
        alignItems: 'center',
        marginRight: spacing.lg,
        marginVertical: 4,
    },
    highlightText: {
        ...typography.caption,
        color: colors.textPrimary,
        marginLeft: 6,
        fontWeight: '500',
    },
    couponCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.primarySoft,
        borderRadius: radius.md,
        padding: spacing.md,
        marginBottom: spacing.xl,
    },
    couponText: { ...typography.body, color: colors.textPrimary, marginLeft: spacing.sm, flex: 1 },

    contactCard: {
        backgroundColor: colors.primaryLight,
        borderRadius: radius.lg,
        padding: spacing.lg,
        marginTop: spacing.xl,
    },
    callIcon: {
        width: 44,
        height: 44,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    callTitle: { ...typography.subtitle, fontWeight: '700', color: colors.primary },
    callNumber: { ...typography.body, color: colors.textSecondary },
    outlineBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: 46,
        borderRadius: radius.md,
        borderWidth: 1.5,
        borderColor: colors.primary,
        backgroundColor: colors.surface,
    },
    outlineBtnText: { ...typography.body, color: colors.primary, fontWeight: '700', marginLeft: 8 },
    solidBtnSm: {
        width: 46,
        height: 46,
        borderRadius: radius.md,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },

    chipWrap: { flexDirection: 'row', flexWrap: 'wrap' },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        paddingHorizontal: spacing.md,
        paddingVertical: 8,
        marginRight: spacing.sm,
        marginBottom: spacing.sm,
        backgroundColor: colors.surface,
    },
    chipText: { ...typography.caption, color: colors.textPrimary, marginLeft: 6 },

    listRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: colors.divider,
    },
    listLabel: { ...typography.body, color: colors.textPrimary, fontWeight: '500' },
    listValue: {
        ...typography.body,
        color: colors.primary,
        fontWeight: '700',
        marginLeft: spacing.md,
    },

    card: {
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.lg,
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.lg,
        marginBottom: spacing.md,
    },
    groupTitle: {
        ...typography.body,
        fontWeight: '700',
        color: colors.textPrimary,
        paddingTop: spacing.md,
    },
    ruleRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.md },
    ruleDivider: { borderTopWidth: 1, borderTopColor: colors.divider },
    ruleLabel: { ...typography.body, color: colors.textSecondary, marginLeft: spacing.sm },
    ruleValue: {
        ...typography.body,
        color: colors.textPrimary,
        fontWeight: '600',
        marginLeft: 'auto',
        flexShrink: 1,
        textAlign: 'right',
    },
    refund: { ...typography.body, color: colors.primary, fontWeight: '700' },

    menuCard: {
        flexDirection: 'row',
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.lg,
        padding: spacing.md,
        marginBottom: spacing.sm,
        backgroundColor: colors.surface,
    },
    menuName: { ...typography.body, fontWeight: '700', color: colors.textPrimary },
    menuPrice: { ...typography.subtitle, fontSize: 17, fontWeight: '700', color: colors.primary },
    priceCol: { alignItems: 'flex-end', marginLeft: spacing.md },
    foodDot: {
        width: 14,
        height: 14,
        borderWidth: 1.5,
        borderRadius: 3,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 8,
    },
    foodDotInner: { width: 6, height: 6, borderRadius: 3 },

    reviewCard: {
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        padding: spacing.md,
        marginBottom: spacing.sm,
    },
    empty: {
        alignItems: 'center',
        paddingVertical: spacing.xl,
        backgroundColor: colors.primarySoft,
        borderRadius: radius.lg,
        paddingHorizontal: spacing.lg,
    },
    emptyText: {
        ...typography.body,
        color: colors.textSecondary,
        textAlign: 'center',
        marginTop: spacing.sm,
    },

    postGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    postTile: {
        width: POST_SIZE,
        height: POST_SIZE * 1.25,
        borderRadius: radius.sm,
        overflow: 'hidden',
    },
    postBadge: { position: 'absolute', top: 6, right: 6 },
    postMeta: {
        position: 'absolute',
        left: 6,
        bottom: 6,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(32,30,30,0.6)',
        borderRadius: radius.pill,
        paddingHorizontal: spacing.sm,
        paddingVertical: 2,
    },
    postMetaGap: { marginLeft: 8 },
    postMetaText: { ...typography.caption, color: '#fff', fontWeight: '600', marginLeft: 3 },

    galleryImg: { width: 170, height: 120, borderRadius: radius.md },

    locRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: spacing.md },
    locText: { marginLeft: spacing.sm },

    bottomBar: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.lg,
        paddingBottom: spacing.md,
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
    },
    priceRow: { flexDirection: 'row', alignItems: 'flex-end' },
    bottomPrice: { ...typography.h2, color: colors.primary },
    bottomUnit: { ...typography.body, color: colors.textSecondary, marginBottom: 2 },
    bookBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: 52,
        paddingHorizontal: spacing.xxl,
        borderRadius: radius.md,
        backgroundColor: colors.primary,
        ...(shadows.button as object),
    },
    bookText: { ...typography.button, color: colors.textOnPrimary, marginLeft: 8 },
});
