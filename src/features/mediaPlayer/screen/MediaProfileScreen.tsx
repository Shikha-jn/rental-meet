import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Dimensions,
    Image,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { DrawerActions } from '@react-navigation/native';
import { NativeBottomTabScreenProps } from '@react-navigation/bottom-tabs/unstable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
    BadgeCheck,
    Bookmark,
    Eye,
    Film,
    Heart,
    Image as ImageIcon,
    LayoutGrid,
    LucideIcon,
    MapPin,
    Play,
    Video as VideoIcon,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { VenueTabParamList } from '@/types/VenueTabParamList';
import DrawerHeader from '@/components/DrawerHeader';
import {
    useGetOwnerVenue,
    useGetVenueMediaProfile,
    useGetVenuePosts,
} from '@/features/venue/venue.hook';
import { PostThumbnail, ReelViewer, VenuePost } from '@features/venue/components/ReelViewer';
import { getMediaPostParams } from '@services/venue/venue.type'; // adjust path

type Props = NativeBottomTabScreenProps<VenueTabParamList, 'MediaPlayer'>;
type Tab = getMediaPostParams['tab'];

const GAP = 2;
const TILE = (Dimensions.get('window').width - spacing.lg * 2 - GAP * 2) / 3;

const TABS: { key: Tab; Icon: LucideIcon; empty: string }[] = [
    { key: 'posts', Icon: LayoutGrid, empty: 'No posts yet' },
    { key: 'video', Icon: VideoIcon, empty: 'No videos yet' },
    { key: 'photo', Icon: ImageIcon, empty: 'No photos yet' },
    { key: 'saved', Icon: Bookmark, empty: 'No saved posts' },
];

const compact = (n?: number) => {
    const v = Number(n ?? 0);
    return v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(1)}K` : `${v}`;
};

const Stat = ({ label, value }: { label: string; value?: number }) => (
    <View style={styles.stat}>
        <Text style={styles.statValue}>{compact(value)}</Text>
        <Text style={styles.statLabel}>{label}</Text>
    </View>
);

const MediaProfileScreen = ({ navigation }: Props) => {
    const insets = useSafeAreaInsets();
    const [viewerIndex, setViewerIndex] = useState<number | null>(null);
    const [selectedSku, setSelectedSku] = useState<string>();
    const [tab, setTab] = useState<Tab>('posts');
    const [refreshing, setRefreshing] = useState(false);

    const { data: venueData, isLoading: loadingVenue, refetch: refetchVenue } = useGetOwnerVenue();
    const venues: any[] = venueData?.venues ?? [];
    const sku = selectedSku ?? (venues.find(v => v.status === 'approved') ?? venues[0])?.sku;

    const {
        data: profileRes,
        isLoading: loadingProfile,
        refetch: refetchProfile,
    } = useGetVenueMediaProfile(sku);
    const {
        data: postsRes,
        isLoading: loadingPosts,
        refetch: refetchPosts,
    } = useGetVenuePosts(sku, { tab, page: 1, limit: 30 });

    const profile = profileRes?.profile ?? profileRes;
    const posts: VenuePost[] = useMemo(
        () =>
            (postsRes?.posts ?? []).map((p: any) => ({
                ...p,
                mediaType: p.mediaType === 'video' ? 'video' : 'image',
            })),
        [postsRes],
    );

    const loading = loadingVenue || (!!sku && loadingProfile);

    const onRefresh = async () => {
        setRefreshing(true);
        await Promise.all([refetchVenue(), refetchProfile(), refetchPosts()]);
        setRefreshing(false);
    };

    const loc = [profile?.location?.address, profile?.location?.city, profile?.location?.state]
        .filter(Boolean)
        .join(', ');

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.getParent()?.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => console.log('pending')}
            />

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : !profile ? (
                <View style={styles.center}>
                    <Film size={28} color={colors.textMuted} strokeWidth={1.5} />
                    <Text style={styles.emptyTitle}>No media profile</Text>
                </View>
            ) : (
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={{
                        paddingHorizontal: spacing.lg,
                        paddingBottom: insets.bottom + spacing.xl,
                    }}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                >
                    {venues.length > 1 && (
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            style={styles.chips}
                        >
                            {venues.map(v => {
                                const on = v.sku === sku;
                                return (
                                    <Pressable
                                        key={v._id}
                                        onPress={() => setSelectedSku(v.sku)}
                                        style={[styles.chip, on && styles.chipOn]}
                                    >
                                        <Text style={[styles.chipText, on && styles.chipTextOn]}>
                                            {v.businessName}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </ScrollView>
                    )}

                    <View style={styles.card}>
                        <View style={styles.headRow}>
                            {profile.profilePhoto ? (
                                <Image
                                    source={{ uri: profile.profilePhoto }}
                                    style={styles.avatar}
                                />
                            ) : (
                                <View style={[styles.avatar, styles.avatarFallback]}>
                                    <Text style={styles.avatarText}>
                                        {(profile.businessName ?? 'V').charAt(0).toUpperCase()}
                                    </Text>
                                </View>
                            )}
                            <View style={styles.flex}>
                                <View style={styles.nameRow}>
                                    <Text style={styles.name} numberOfLines={1}>
                                        {profile.businessName}
                                    </Text>
                                    {profile.isVerified && (
                                        <BadgeCheck size={16} color="#1F62B8" strokeWidth={2} />
                                    )}
                                </View>
                                {!!profile.venueType?.length && (
                                    <Text style={styles.sub} numberOfLines={1}>
                                        {profile.venueType.join(' • ')}
                                    </Text>
                                )}
                                {!!loc && (
                                    <View style={styles.nameRow}>
                                        <MapPin
                                            size={12}
                                            color={colors.textMuted}
                                            strokeWidth={2}
                                        />
                                        <Text style={styles.sub} numberOfLines={1}>
                                            {loc}
                                        </Text>
                                    </View>
                                )}
                            </View>
                        </View>

                        {!!profile.bio && <Text style={styles.bio}>{profile.bio}</Text>}

                        <View style={styles.statsRow}>
                            <Stat label="Posts" value={profile.stats?.posts} />
                            <View style={styles.divider} />
                            <Stat label="Followers" value={profile.stats?.followers} />
                            <View style={styles.divider} />
                            <Stat label="Following" value={profile.stats?.following} />
                            <View style={styles.divider} />
                            <Stat label="Enquiries" value={profile.stats?.enquiries} />
                        </View>

                        {!!profile.subscriptionPlan && (
                            <View style={styles.plan}>
                                <Text style={styles.planText}>{profile.subscriptionPlan} plan</Text>
                            </View>
                        )}
                    </View>

                    <View style={styles.tabs}>
                        {TABS.map(({ key, Icon }) => {
                            const on = key === tab;
                            return (
                                <Pressable
                                    key={key}
                                    onPress={() => setTab(key)}
                                    style={[styles.tabBtn, on && styles.tabBtnOn]}
                                >
                                    <Icon
                                        size={20}
                                        color={on ? colors.primary : colors.textMuted}
                                        strokeWidth={on ? 2.2 : 1.8}
                                    />
                                </Pressable>
                            );
                        })}
                    </View>

                    {loadingPosts ? (
                        <ActivityIndicator
                            style={styles.gridLoader}
                            size="small"
                            color={colors.primary}
                        />
                    ) : posts.length ? (
                        <View style={styles.grid}>
                            {posts.map((p, i) => (
                                <Pressable key={p._id} onPress={() => setViewerIndex(i)}>
                                    <View style={styles.tile}>
                                        <PostThumbnail post={p} />
                                        {p.mediaType === 'video' && (
                                            <View style={styles.tag}>
                                                <Play size={12} color="#fff" fill="#fff" />
                                            </View>
                                        )}
                                        <View style={styles.tileStats}>
                                            <Eye size={11} color="#fff" />
                                            <Text style={styles.tileText}>
                                                {compact(p.viewsCount)}
                                            </Text>
                                            <Heart size={11} color="#fff" style={styles.tileGap} />
                                            <Text style={styles.tileText}>
                                                {compact(p.likesCount)}
                                            </Text>
                                        </View>
                                    </View>
                                </Pressable>
                            ))}
                        </View>
                    ) : (
                        <View style={[styles.card, styles.emptyCard]}>
                            {React.createElement(TABS.find(t => t.key === tab)!.Icon, {
                                size: 26,
                                color: colors.textMuted,
                                strokeWidth: 1.5,
                            })}
                            <Text style={styles.emptyTitle}>
                                {TABS.find(t => t.key === tab)!.empty}
                            </Text>
                            <Text style={styles.emptySub}>
                                {tab === 'saved'
                                    ? 'Posts you save will show up here.'
                                    : 'Content you publish will show up here.'}
                            </Text>
                        </View>
                    )}
                </ScrollView>
            )}

            <ReelViewer
                posts={posts}
                startIndex={viewerIndex}
                onClose={() => setViewerIndex(null)}
            />
        </View>
    );
};

export default MediaProfileScreen;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    flex: { flex: 1 },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

    chips: { marginTop: spacing.sm },
    chip: {
        paddingVertical: 6,
        paddingHorizontal: spacing.md,
        marginRight: spacing.sm,
        borderRadius: radius.pill,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: colors.border,
    },
    chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { fontSize: 12, fontWeight: '600', color: colors.textPrimary },
    chipTextOn: { color: '#FFFFFF' },

    card: {
        marginTop: spacing.md,
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        shadowColor: '#201E1E',
        shadowOpacity: 0.07,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
        elevation: 2,
    },
    headRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    avatar: { width: 64, height: 64, borderRadius: 32 },
    avatarFallback: {
        backgroundColor: colors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: { fontSize: 24, fontWeight: '700', color: colors.primary },
    nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
    name: { flexShrink: 1, fontSize: 17, fontWeight: '700', color: colors.textPrimary },
    sub: { ...typography.caption, fontSize: 12, color: colors.textSecondary, flexShrink: 1 },
    bio: { ...typography.body, fontSize: 13, color: colors.textPrimary, marginTop: spacing.md },

    statsRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.md },
    stat: { flex: 1, alignItems: 'center' },
    statValue: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    statLabel: { ...typography.caption, fontSize: 11, color: colors.textMuted, marginTop: 1 },
    divider: { width: 1, height: 28, backgroundColor: colors.divider },

    plan: {
        alignSelf: 'flex-start',
        marginTop: spacing.md,
        paddingVertical: 3,
        paddingHorizontal: 10,
        borderRadius: radius.pill,
        backgroundColor: colors.primaryLight,
    },
    planText: { fontSize: 11, fontWeight: '700', color: colors.primary },

    tabs: {
        flexDirection: 'row',
        marginTop: spacing.lg,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    tabBtn: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: spacing.sm,
        borderBottomWidth: 2,
        borderBottomColor: 'transparent',
        marginBottom: -1,
    },
    tabBtnOn: { borderBottomColor: colors.primary },

    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP, marginTop: spacing.sm },
    gridLoader: { marginTop: spacing.xl },
    tile: {
        width: TILE,
        height: TILE * 1.3,
        overflow: 'hidden',
        borderRadius: radius.sm ?? 6,
        backgroundColor: colors.secondary,
    },
    tag: { position: 'absolute', top: 6, right: 6 },
    tileStats: {
        position: 'absolute',
        left: 6,
        bottom: 6,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
    },
    tileText: { fontSize: 10.5, fontWeight: '600', color: '#fff' },
    tileGap: { marginLeft: 6 },

    emptyCard: { alignItems: 'center', paddingVertical: spacing.lg },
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
