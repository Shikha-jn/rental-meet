import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Dimensions,
    FlatList,
    Image,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    View,
    ViewToken,
} from 'react-native';
import Video, { VideoRef } from 'react-native-video';
import { Eye, Heart, MessageCircle, Play, Volume2, VolumeX, X } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';

export type VenuePost = {
    _id: string;
    mediaType: 'video' | 'image';
    mediaUrl: string;
    thumbnailUrl?: string;
    title?: string;
    caption?: string;
    likesCount?: number;
    commentsCount?: number;
    viewsCount?: number;
};

const { height: SCREEN_H } = Dimensions.get('window');
const VIDEO_URL = /\.(mp4|mov|webm)(\?.*)?$/i;
const VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 80 };

export const PostThumbnail = ({ post }: { post: VenuePost }) => {
    const videoRef = useRef<VideoRef>(null);
    const poster =
        post.thumbnailUrl && !VIDEO_URL.test(post.thumbnailUrl) ? post.thumbnailUrl : null;

    if (post.mediaType !== 'video' || poster) {
        return <Image source={{ uri: poster ?? post.mediaUrl }} style={styles.fill} />;
    }

    return (
        <View style={[styles.fill, styles.thumbBg]} pointerEvents="none">
            <Video
                ref={videoRef}
                source={{ uri: post.mediaUrl }}
                style={styles.fill}
                resizeMode="cover"
                paused
                muted
                onLoad={() => videoRef.current?.seek(0.1)}
            />
        </View>
    );
};

type ReelItemProps = {
    post: VenuePost;
    active: boolean;
    muted: boolean;
    onToggleMute: () => void;
};

const ReelItem = ({ post, active, muted, onToggleMute }: ReelItemProps) => {
    const [paused, setPaused] = useState(false);
    const [buffering, setBuffering] = useState(true);
    const isVideo = post.mediaType === 'video';

    useEffect(() => {
        if (!active) setPaused(false);
    }, [active]);

    return (
        <View style={styles.page}>
            <Pressable style={styles.fill} onPress={() => isVideo && setPaused(p => !p)}>
                {isVideo ? (
                    <Video
                        source={{ uri: post.mediaUrl }}
                        style={styles.fill}
                        resizeMode="contain"
                        repeat
                        paused={!active || paused}
                        muted={muted}
                        onLoad={() => setBuffering(false)}
                        onBuffer={({ isBuffering }) => setBuffering(isBuffering)}
                    />
                ) : (
                    <Image
                        source={{ uri: post.mediaUrl }}
                        style={styles.fill}
                        resizeMode="contain"
                    />
                )}
                {isVideo && active && buffering && (
                    <ActivityIndicator style={styles.center} size="large" color="#fff" />
                )}
                {isVideo && active && paused && (
                    <View style={styles.center} pointerEvents="none">
                        <Play size={56} color="#fff" fill="#fff" />
                    </View>
                )}
            </Pressable>

            <View style={styles.info} pointerEvents="box-none">
                <View style={styles.flex}>
                    {!!post.title && <Text style={styles.title}>{post.title}</Text>}
                    {!!post.caption && <Text style={styles.caption}>{post.caption}</Text>}
                    <View style={styles.stats}>
                        <Heart size={14} color="#fff" />
                        <Text style={styles.statText}>{post.likesCount ?? 0}</Text>
                        <MessageCircle size={14} color="#fff" style={styles.statGap} />
                        <Text style={styles.statText}>{post.commentsCount ?? 0}</Text>
                        <Eye size={14} color="#fff" style={styles.statGap} />
                        <Text style={styles.statText}>{post.viewsCount ?? 0}</Text>
                    </View>
                </View>
                {isVideo && (
                    <Pressable style={styles.iconBtn} onPress={onToggleMute}>
                        {muted ? (
                            <VolumeX size={20} color="#fff" />
                        ) : (
                            <Volume2 size={20} color="#fff" />
                        )}
                    </Pressable>
                )}
            </View>
        </View>
    );
};

type ReelListProps = { posts: VenuePost[]; startIndex: number; onClose: () => void };

const ReelList = ({ posts, startIndex, onClose }: ReelListProps) => {
    const [activeIndex, setActiveIndex] = useState(startIndex);
    const [muted, setMuted] = useState(false);

    const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
        const first = viewableItems[0];
        if (first?.index != null) setActiveIndex(first.index);
    }).current;

    return (
        <View style={styles.root}>
            <FlatList
                data={posts}
                keyExtractor={p => p._id}
                pagingEnabled
                showsVerticalScrollIndicator={false}
                initialScrollIndex={startIndex}
                getItemLayout={(_, index) => ({
                    length: SCREEN_H,
                    offset: SCREEN_H * index,
                    index,
                })}
                viewabilityConfig={VIEWABILITY_CONFIG}
                onViewableItemsChanged={onViewableItemsChanged}
                windowSize={3}
                renderItem={({ item, index }) => (
                    <ReelItem
                        post={item}
                        active={index === activeIndex}
                        muted={muted}
                        onToggleMute={() => setMuted(m => !m)}
                    />
                )}
            />
            <Pressable style={[styles.iconBtn, styles.close]} onPress={onClose}>
                <X size={22} color="#fff" />
            </Pressable>
        </View>
    );
};

type ReelViewerProps = {
    posts: VenuePost[];
    startIndex: number | null;
    onClose: () => void;
};

export const ReelViewer = ({ posts, startIndex, onClose }: ReelViewerProps) => (
    <Modal
        visible={startIndex !== null}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={onClose}
    >
        {startIndex !== null && (
            <ReelList posts={posts} startIndex={startIndex} onClose={onClose} />
        )}
    </Modal>
);

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: '#000' },
    page: { height: SCREEN_H, backgroundColor: '#000' },
    fill: { width: '100%', height: '100%' },
    flex: { flex: 1 },
    thumbBg: { backgroundColor: colors.secondary },
    center: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },

    info: {
        position: 'absolute',
        left: spacing.lg,
        right: spacing.lg,
        bottom: spacing.xxl,
        flexDirection: 'row',
        alignItems: 'flex-end',
    },
    title: { ...typography.subtitle, color: '#fff', fontWeight: '700' },
    caption: { ...typography.body, color: '#fff', marginTop: spacing.xs },
    stats: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm },
    statText: { ...typography.caption, color: '#fff', fontWeight: '600', marginLeft: 4 },
    statGap: { marginLeft: spacing.md },

    iconBtn: {
        width: 40,
        height: 40,
        borderRadius: radius.pill,
        backgroundColor: 'rgba(32,30,30,0.6)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    close: { position: 'absolute', top: spacing.xxl + spacing.lg, right: spacing.lg },
});
