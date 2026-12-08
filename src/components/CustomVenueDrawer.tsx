import React from 'react';
import {
    ActivityIndicator,
    Image,
    Platform,
    Pressable,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DrawerContentComponentProps } from '@react-navigation/drawer';
import {
    Bell,
    Building2,
    CalendarCheck,
    CalendarPlus,
    ChevronRight,
    CirclePlus,
    Clapperboard,
    CreditCard,
    Crown,
    FileText,
    Gift,
    Headset,
    House,
    Info,
    LayoutGrid,
    LogOut,
    LucideIcon,
    MapPin,
    MessageSquare,
    Pencil,
    Phone,
    Settings,
    TicketPercent,
    Users,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { useAlert } from '@/providers/AlertProvider';
import useAuthStore from '@/store/authStore';
import { CommonActions } from '@react-navigation/native';
import { useGetMe } from '@/features/profile/profile.hook';

const LOGO = require('@/assets/images/logo.png');

type VenueTab = 'Home' | 'MediaPlayer' | 'OnlineBooking' | 'OfflineBooking' | 'Customers';

type Meta = {
    title: string;
    subtitle: string;
    Icon: LucideIcon;
    color: string;
    bg: string;
    order: number; // lower = higher in the menu
};

type MenuItem = Meta & {
    key: string;
    route?: string; // drawer route to open
    tab?: VenueTab; // tab inside Home (VenueTabNavigation) to open
    focused?: boolean;
};

/**
 * Any screen you add to <Drawer.Navigator> shows up in the menu automatically.
 * Add an entry here only to give it a nicer title/icon/position.
 * Unknown routes fall back to a humanised name, a generic icon and order 150.
 *
 * Orders are spaced out so the EXTRA_ITEMS below slot in between:
 *   0 Home · 10 My Venue · 20 Media Player · 30 Subscription Plan · 40 Online Booking
 *   50 Offline Booking · 60 Customers · 70 Enquiries · 80 Payment · 90 Quotations
 *   100 Coupons · 110 Add Venue · 120 Help & Support · 130 About RentalMeet
 */
const ROUTE_META: Record<string, Meta> = {
    Home: {
        title: 'Home',
        subtitle: 'Dashboard and insights',
        Icon: House,
        color: colors.primary,
        bg: '#FDE6CC',
        order: 0,
    },
    MyVenue: {
        title: 'My Venue',
        subtitle: 'Manage your venues',
        Icon: Building2,
        color: '#2F7D32',
        bg: '#DDF0DE',
        order: 10,
    },
    SubscriptionPlan: {
        title: 'Subscription Plan',
        subtitle: 'Your plan and billing cycle',
        Icon: Crown,
        color: '#B7791F',
        bg: '#FBEBC8',
        order: 30,
    },
    Enquiries: {
        title: 'Enquiries',
        subtitle: 'Track customer enquiries',
        Icon: MessageSquare,
        color: '#7B2FBE',
        bg: '#EBDDF8',
        order: 70,
    },
    Payment: {
        title: 'Payment',
        subtitle: 'Payouts and transactions',
        Icon: CreditCard,
        color: '#15803D',
        bg: '#D9F2E1',
        order: 80,
    },
    Quotations: {
        title: 'Quotations',
        subtitle: 'Create and share quotes',
        Icon: FileText,
        color: '#B4236B',
        bg: '#F9DDEC',
        order: 90,
    },
    Coupons: {
        title: 'Coupons',
        subtitle: 'Offers and discount codes',
        Icon: TicketPercent,
        color: '#E5383B',
        bg: '#FDE0E0',
        order: 100,
    },
    AddVenue: {
        title: 'Add Venue',
        subtitle: 'List a new venue',
        Icon: CirclePlus,
        color: '#1F62B8',
        bg: '#DCE9F9',
        order: 110,
    },
};

/** Items that are not drawer routes (tab shortcuts and info rows). */
const EXTRA_ITEMS: MenuItem[] = [
    {
        key: 'mediaPlayer',
        title: 'Media Player',
        subtitle: 'Photos, videos and gallery',
        Icon: Clapperboard,
        color: '#C2410C',
        bg: '#FCE3D3',
        order: 20,
        tab: 'MediaPlayer',
    },
    {
        key: 'onlineBooking',
        title: 'Online Booking',
        subtitle: 'Bookings made through the app',
        Icon: CalendarCheck,
        color: '#1F62B8',
        bg: '#DCE9F9',
        order: 40,
        tab: 'OnlineBooking',
    },
    {
        key: 'offlineBooking',
        title: 'Offline Booking',
        subtitle: 'Add and manage walk-in bookings',
        Icon: CalendarPlus,
        color: '#0E7490',
        bg: '#D3EFF6',
        order: 50,
        tab: 'OfflineBooking',
    },
    {
        key: 'customers',
        title: 'Customers',
        subtitle: 'People who booked with you',
        Icon: Users,
        color: '#5B3FC4',
        bg: '#E4DDF8',
        order: 60,
        tab: 'Customers',
    },
    {
        key: 'help',
        title: 'Help & Support',
        subtitle: 'FAQs, contact us',
        Icon: Headset,
        color: '#0E8F8A',
        bg: '#D6F2F0',
        order: 120,
    },
    {
        key: 'about',
        title: 'About RentalMeet',
        subtitle: 'Version 1.0.0',
        Icon: Info,
        color: '#3F4A66',
        bg: '#E6E9F2',
        order: 130,
    },
];

const humanize = (name: string) =>
    name.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase());

const fallbackMeta = (name: string): Meta => ({
    title: humanize(name),
    subtitle: '',
    Icon: LayoutGrid,
    color: '#3F4A66',
    bg: '#E6E9F2',
    order: 150,
});

const MENU_ICON_SIZE = 40;

const shadow = (opacity = 0.08, blur = 10) =>
    Platform.select({
        ios: {
            shadowColor: '#201E1E',
            shadowOpacity: opacity,
            shadowRadius: blur,
            shadowOffset: { width: 0, height: 3 },
        },
        android: { elevation: 2 },
    });

const Stat: React.FC<{
    Icon: LucideIcon;
    value: string;
    label: string;
    onPress?: () => void;
}> = ({ Icon, value, label, onPress }) => (
    <Pressable
        style={({ pressed }) => [styles.stat, pressed && !!onPress && { opacity: 0.6 }]}
        onPress={onPress}
        disabled={!onPress}
    >
        <Icon size={18} color={colors.primary} strokeWidth={1.9} />
        <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
            {value}
        </Text>
        <Text style={styles.statLabel}>{label}</Text>
    </Pressable>
);

const CustomVenueDrawer: React.FC<DrawerContentComponentProps> = ({
    navigation,
    state,
    descriptors,
}) => {
    const insets = useSafeAreaInsets();
    const alert = useAlert();
    const { removeAuth } = useAuthStore();
    const { data: userData, isLoading: userLoading } = useGetMe();
    const user = userData?.user;

    const name: string = user?.name?.trim() || 'Guest';
    const email: string = user?.email || '';
    const rawPhone: string = String(user?.phone ?? '').replace(/\D/g, '');
    const phone =
        rawPhone.length === 10 ? `+91 ${rawPhone.slice(0, 5)} ${rawPhone.slice(5)}` : rawPhone;
    const location = [user?.city, user?.state].filter(Boolean).join(', ');
    const selfie: string | undefined = user?.profilePicture || undefined;
    const unread = Number(user?.unread ?? 0);
    const referralCode: string = user?.referralCode || '';
    const referralCount = Number(user?.referralCount ?? user?.referrals?.length ?? 0);

    // Tab currently shown inside the Home route (nested state exists once the tabs have rendered)
    const homeRoute = state.routes.find(r => r.name === 'Home');
    const homeTabState = homeRoute?.state as
        | { index?: number; routes?: { name: string }[] }
        | undefined;
    const activeTab: string = homeTabState?.routes?.[homeTabState.index ?? 0]?.name ?? 'Home';
    const homeFocused = state.routes[state.index]?.name === 'Home';

    // Menu = every drawer route that isn't hidden + the extra items, sorted by `order`
    const routeItems: MenuItem[] = state.routes
        .map((route, index) => {
            const options = descriptors[route.key]?.options ?? {};
            const hidden = StyleSheet.flatten(options.drawerItemStyle)?.display === 'none';
            if (hidden) return null;
            const meta = ROUTE_META[route.name] ?? fallbackMeta(route.name);
            const label = typeof options.drawerLabel === 'string' ? options.drawerLabel : null;
            const isHome = route.name === 'Home';
            return {
                ...meta,
                title: label ?? meta.title,
                key: route.key,
                route: route.name,
                // "Home" is only active while its Home tab is showing
                focused: state.index === index && (!isHome || activeTab === 'Home'),
            } as MenuItem;
        })
        .filter((i): i is MenuItem => !!i);

    const extraItems: MenuItem[] = EXTRA_ITEMS.map(item => ({
        ...item,
        focused: !!item.tab && homeFocused && activeTab === item.tab,
    }));

    const menu = [...routeItems, ...extraItems].sort((a, b) => a.order - b.order);

    const handleMenu = (item: MenuItem) => {
        navigation.closeDrawer();
        if (item.tab) {
            (navigation as any).navigate('Home', { screen: item.tab });
            return;
        }
        if (item.route) {
            // Home route: always land on its Home tab
            if (item.route === 'Home') {
                (navigation as any).navigate('Home', { screen: 'Home' });
                return;
            }
            (navigation as any).navigate(item.route);
            return;
        }
        alert.info('Coming Soon', `${item.title} is coming soon.`);
    };

    const handleEditProfile = () => {
        navigation.closeDrawer();
        (navigation as any).navigate('EditProfile');
    };

    const handleShareReferral = async () => {
        if (!referralCode) return;
        try {
            await Share.share({
                message: `Join me on RentalMeet and use my referral code ${referralCode} when you sign up.`,
            });
        } catch (error) {
            console.error('Share failed:', error);
        }
    };

    const handleLogout = () => {
        alert.showAlert({
            title: 'Logout',
            message: 'Are you sure you want to log out?',
            buttons: [
                {
                    text: 'Cancel',
                    onPress: alert.hideAlert,
                    style: 'cancel',
                },
                {
                    text: 'Log Out',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await removeAuth();

                            // The drawer may be the root navigator, so fall back to its own dispatch.
                            (navigation.getParent() ?? navigation).dispatch(
                                CommonActions.reset({
                                    index: 0,
                                    routes: [{ name: 'Welcome' }],
                                }),
                            );
                        } catch (error) {
                            console.error('Logout failed:', error);
                            alert.info('Logout Failed', 'Unable to log out. Please try again.');
                        }
                    },
                },
            ],
        });
    };

    const initials = name
        .split(/\s+/)
        .map((w: string) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

    if (userLoading) {
        return (
            <View style={[styles.root, styles.center]}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    return (
        <View style={styles.root}>
            <View style={styles.topBar}>
                <Image source={LOGO} style={styles.logo} resizeMode="contain" />
                <View style={styles.topActions}>
                    <Pressable
                        style={styles.iconBtn}
                        hitSlop={8}
                        onPress={() => alert.info('Coming Soon', 'Notifications are coming soon.')}
                    >
                        <Bell size={19} color={colors.textPrimary} strokeWidth={1.8} />
                        {unread > 0 && (
                            <View style={styles.bellBadge}>
                                <Text style={styles.bellBadgeText}>{unread}</Text>
                            </View>
                        )}
                    </Pressable>
                    <Pressable
                        style={styles.iconBtn}
                        hitSlop={8}
                        onPress={() => alert.info('Coming Soon', 'Settings are coming soon.')}
                    >
                        <Settings size={19} color={colors.textPrimary} strokeWidth={1.8} />
                    </Pressable>
                </View>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: insets.bottom + spacing.lg }}
            >
                <View style={styles.profileCard}>
                    <View style={styles.avatarWrap}>
                        {selfie ? (
                            <Image source={{ uri: selfie }} style={styles.avatar} />
                        ) : (
                            <View style={[styles.avatar, styles.avatarFallback]}>
                                <Text style={styles.avatarInitials}>{initials}</Text>
                            </View>
                        )}
                        <Pressable
                            style={styles.avatarEdit}
                            hitSlop={8}
                            onPress={handleEditProfile}
                        >
                            <Pencil size={12} color="#FFFFFF" strokeWidth={2.4} />
                        </Pressable>
                    </View>

                    <Text style={styles.name} numberOfLines={1}>
                        {name}
                    </Text>
                    {!!email && (
                        <Text style={styles.email} numberOfLines={1}>
                            {email}
                        </Text>
                    )}

                    <View style={styles.pills}>
                        {!!phone && (
                            <View style={styles.pill}>
                                <Phone size={12} color={colors.primary} strokeWidth={2} />
                                <Text style={styles.pillText}>{phone}</Text>
                            </View>
                        )}
                        {!!location && (
                            <View style={styles.pill}>
                                <MapPin size={12} color={colors.primary} strokeWidth={2} />
                                <Text style={styles.pillText}>{location}</Text>
                            </View>
                        )}
                    </View>

                    <Pressable
                        style={({ pressed }) => [
                            styles.editBtn,
                            pressed && { backgroundColor: '#FDE6CC' },
                        ]}
                        onPress={handleEditProfile}
                    >
                        <Pencil size={14} color={colors.primary} strokeWidth={2} />
                        <Text style={styles.editText}>Edit Profile</Text>
                    </Pressable>

                    <View style={styles.statsCard}>
                        <Stat
                            Icon={Gift}
                            value={referralCode || '--'}
                            label="Referral code"
                            onPress={referralCode ? handleShareReferral : undefined}
                        />
                        <View style={styles.statDivider} />
                        <Stat Icon={Users} value={`${referralCount}`} label="Total referrals" />
                    </View>
                </View>

                <View style={styles.menu}>
                    {menu.map((item, i) => (
                        <View key={item.key}>
                            <Pressable
                                onPress={() => handleMenu(item)}
                                style={({ pressed }) => [
                                    styles.menuRow,
                                    item.focused && styles.menuRowActive,
                                    pressed && { backgroundColor: 'rgba(0,0,0,0.03)' },
                                ]}
                            >
                                <View style={[styles.menuIcon, { backgroundColor: item.bg }]}>
                                    <item.Icon size={20} color={item.color} strokeWidth={1.8} />
                                </View>
                                <View style={styles.menuText}>
                                    <Text style={styles.menuTitle}>{item.title}</Text>
                                    {!!item.subtitle && (
                                        <Text style={styles.menuSubtitle} numberOfLines={1}>
                                            {item.subtitle}
                                        </Text>
                                    )}
                                </View>
                                <ChevronRight size={18} color={colors.textMuted} />
                            </Pressable>
                            {i < menu.length - 1 && <View style={styles.menuDivider} />}
                        </View>
                    ))}
                </View>

                <Pressable
                    onPress={handleLogout}
                    style={({ pressed }) => [
                        styles.logout,
                        pressed && { backgroundColor: colors.primaryLight },
                    ]}
                >
                    <LogOut size={18} color={colors.primary} strokeWidth={2} />
                    <Text style={styles.logoutText}>Logout</Text>
                </Pressable>
            </ScrollView>
        </View>
    );
};

export default CustomVenueDrawer;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    center: { alignItems: 'center', justifyContent: 'center' },

    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
    },
    logo: { width: 140, height: 38 },
    topActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    iconBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    bellBadge: {
        position: 'absolute',
        top: -3,
        right: -3,
        minWidth: 16,
        height: 16,
        borderRadius: 8,
        paddingHorizontal: 4,
        backgroundColor: colors.primary,
        borderWidth: 1.5,
        borderColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    bellBadgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '700' },

    profileCard: {
        alignItems: 'center',
        marginHorizontal: spacing.lg,
        marginTop: spacing.xs,
        paddingTop: spacing.lg,
        paddingHorizontal: spacing.md,
        paddingBottom: spacing.md,
        borderRadius: 20,
        backgroundColor: colors.primaryLight,
    },
    avatarWrap: { marginBottom: spacing.sm },
    avatar: {
        width: 84,
        height: 84,
        borderRadius: 42,
        borderWidth: 3,
        borderColor: '#FFFFFF',
        ...shadow(0.15, 10),
    },
    avatarFallback: {
        backgroundColor: '#FDE6CC',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarInitials: { fontSize: 28, fontWeight: '700', color: colors.primary },
    avatarEdit: {
        position: 'absolute',
        right: 0,
        bottom: 0,
        width: 26,
        height: 26,
        borderRadius: 13,
        backgroundColor: colors.primary,
        borderWidth: 2.5,
        borderColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    name: {
        ...typography.h2,
        fontSize: 19,
        fontWeight: '700',
        color: colors.textPrimary,
        textAlign: 'center',
    },
    email: {
        ...typography.body,
        fontSize: 13,
        color: colors.textSecondary,
        marginTop: 1,
        textAlign: 'center',
    },
    pills: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 6,
        marginTop: spacing.sm,
    },
    pill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingVertical: 4,
        paddingHorizontal: 10,
        borderRadius: radius.pill,
        backgroundColor: '#FFFFFF',
    },
    pillText: { ...typography.caption, fontSize: 11, color: colors.textSecondary },
    editBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        minWidth: 140,
        height: 36,
        marginTop: spacing.md,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.pill,
        borderWidth: 1.2,
        borderColor: colors.primary,
        backgroundColor: '#FFFFFF',
    },
    editText: { ...typography.body, fontSize: 14, color: colors.primary, fontWeight: '600' },

    statsCard: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'stretch',
        marginTop: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(0.07, 8),
    },
    stat: { flex: 1, alignItems: 'center', gap: 1, paddingHorizontal: spacing.sm },
    statValue: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginTop: 2 },
    statLabel: { ...typography.caption, fontSize: 11, color: colors.textMuted },
    statDivider: { width: 1, height: 34, backgroundColor: colors.divider },

    menu: { marginTop: spacing.md, paddingHorizontal: spacing.lg },
    menuRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 9,
        borderRadius: radius.md,
    },
    menuRowActive: { backgroundColor: colors.primaryLight },
    menuIcon: {
        width: MENU_ICON_SIZE,
        height: MENU_ICON_SIZE,
        borderRadius: MENU_ICON_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    menuText: { flex: 1, marginLeft: spacing.md, marginRight: spacing.sm },
    menuTitle: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
    menuSubtitle: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 1 },
    menuDivider: {
        height: 1,
        backgroundColor: colors.border,
        marginLeft: MENU_ICON_SIZE + spacing.md,
    },

    logout: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        height: 44,
        marginHorizontal: spacing.lg,
        marginTop: spacing.lg,
        borderRadius: radius.pill,
        borderWidth: 1.2,
        borderColor: colors.primary,
        backgroundColor: '#FFFFFF',
    },
    logoutText: { ...typography.button, fontSize: 15, color: colors.primary },
});
