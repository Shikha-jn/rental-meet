import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
    Bell,
    BellOff,
    CalendarCheck,
    ChevronLeft,
    CreditCard,
    Gift,
    LucideIcon,
    TicketPercent,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { RootStackParamList } from '@/types/RootStackParamList';
import { useGetNotifications } from '../notification.hook';

type NotificationScreenProps = NativeStackScreenProps<RootStackParamList, 'Notification'>;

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

const TYPE_META: Record<string, { Icon: LucideIcon; color: string; bg: string }> = {
    general: { Icon: Bell, color: colors.primary, bg: '#FDE6CC' },
    booking: { Icon: CalendarCheck, color: '#1F62B8', bg: '#DCE9F9' },
    payment: { Icon: CreditCard, color: '#2F7D32', bg: '#DDF0DE' },
    coupon: { Icon: TicketPercent, color: '#E5383B', bg: '#FDE0E0' },
    reward: { Icon: Gift, color: '#B7791F', bg: '#FBEBC8' },
};

const typeMeta = (type?: string) =>
    TYPE_META[String(type ?? '').toLowerCase()] ?? TYPE_META.general;

const timeAgo = (value?: string) => {
    if (!value) return '';
    const t = new Date(value).getTime();
    if (isNaN(t)) return '';
    const mins = Math.floor((Date.now() - t) / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins} min ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} hr ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`;
    return new Date(t).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
};

const groupOf = (value?: string) => {
    const t = new Date(value ?? 0);
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const day = 86400000;
    const diff = start.getTime() - t.getTime();
    if (diff <= 0) return 'Today';
    if (diff <= day) return 'Yesterday';
    return 'Earlier';
};

const NotificationRow: React.FC<{ item: any }> = ({ item }) => {
    const { Icon, color, bg } = typeMeta(item?.type);
    const body = item?.body ?? item?.message;
    const unread = item?.isRead === false;

    return (
        <View style={[styles.row, unread && styles.rowUnread]}>
            <View style={[styles.icon, { backgroundColor: bg }]}>
                <Icon size={18} color={color} strokeWidth={1.9} />
            </View>
            <View style={styles.rowBody}>
                <View style={styles.rowTop}>
                    <Text style={styles.rowTitle} numberOfLines={2}>
                        {item?.title}
                    </Text>
                    {unread && <View style={styles.dot} />}
                </View>
                {!!body && (
                    <Text style={styles.rowText} numberOfLines={4}>
                        {body}
                    </Text>
                )}
                {!!item?.imageUrl && <Image source={{ uri: item.imageUrl }} style={styles.image} />}
                <Text style={styles.rowTime}>{timeAgo(item?.createdAt)}</Text>
            </View>
        </View>
    );
};

const NotificationScreen = ({ navigation }: NotificationScreenProps) => {
    const insets = useSafeAreaInsets();
    const [filter, setFilter] = useState<'all' | 'unread'>('all');
    const {
        data: notification,
        isLoading: loadingNotification,
        isRefetching,
        refetch: refetchNotification,
    } = useGetNotifications();

    const list: any[] = notification?.notifications ?? [];
    const unreadCount = list.filter(n => n?.isRead === false).length;

    const groups = useMemo(() => {
        const visible = list
            .filter(n => filter === 'all' || n?.isRead === false)
            .sort((a, b) => +new Date(b?.createdAt ?? 0) - +new Date(a?.createdAt ?? 0));
        const order = ['Today', 'Yesterday', 'Earlier'];
        return order
            .map(label => ({ label, items: visible.filter(n => groupOf(n?.createdAt) === label) }))
            .filter(g => g.items.length);
    }, [list, filter]);

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <Pressable onPress={() => navigation.goBack()} hitSlop={8} style={styles.backBtn}>
                    <ChevronLeft size={20} color={colors.textPrimary} strokeWidth={2.2} />
                </Pressable>
                <View style={{ flex: 1 }}>
                    <Text style={styles.title}>Notifications</Text>
                    <Text style={styles.subtitle}>
                        {unreadCount ? `${unreadCount} unread` : "You're all caught up"}
                    </Text>
                </View>
            </View>

            {loadingNotification ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={colors.primary} />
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
                            refreshing={!!isRefetching}
                            onRefresh={() => refetchNotification()}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                >
                    <View style={styles.filters}>
                        {(['all', 'unread'] as const).map(f => {
                            const active = f === filter;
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
                                        {f === 'all'
                                            ? `All · ${list.length}`
                                            : `Unread · ${unreadCount}`}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>

                    {groups.length ? (
                        groups.map(g => (
                            <View key={g.label}>
                                <Text style={styles.groupTitle}>{g.label}</Text>
                                {g.items.map(n => (
                                    <NotificationRow key={n._id ?? n.id} item={n} />
                                ))}
                            </View>
                        ))
                    ) : (
                        <View style={styles.empty}>
                            <BellOff size={26} color={colors.textMuted} strokeWidth={1.5} />
                            <Text style={styles.emptyTitle}>No notifications</Text>
                            <Text style={styles.emptySub}>
                                {list.length
                                    ? 'No unread notifications.'
                                    : 'Updates about your account will show up here.'}
                            </Text>
                        </View>
                    )}
                </ScrollView>
            )}
        </View>
    );
};

export default NotificationScreen;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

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
    subtitle: { ...typography.body, fontSize: 13, color: colors.textSecondary, marginTop: 2 },

    filters: { flexDirection: 'row', gap: spacing.sm, paddingVertical: spacing.md },
    filterChip: {
        paddingVertical: 6,
        paddingHorizontal: 14,
        borderRadius: radius.pill,
        backgroundColor: colors.border,
    },
    filterActive: { backgroundColor: colors.primary },
    filterText: { fontSize: 12.5, fontWeight: '600', color: colors.textSecondary },
    filterTextActive: { color: colors.textOnPrimary },

    groupTitle: {
        fontSize: 14,
        fontWeight: '700',
        color: colors.textPrimary,
        marginTop: spacing.sm,
        marginBottom: spacing.sm,
    },

    row: {
        flexDirection: 'row',
        padding: spacing.md,
        marginBottom: spacing.sm,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    rowUnread: { backgroundColor: colors.primarySoft },
    icon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    rowBody: { flex: 1, marginLeft: spacing.md },
    rowTop: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
    rowTitle: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.textPrimary },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary, marginTop: 5 },
    rowText: { ...typography.body, fontSize: 12.5, color: colors.textSecondary, marginTop: 3 },
    image: { width: '100%', height: 140, borderRadius: radius.md, marginTop: spacing.sm },
    rowTime: { ...typography.caption, fontSize: 11, color: colors.textMuted, marginTop: 6 },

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
