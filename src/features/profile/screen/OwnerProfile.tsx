import React, { useRef, useCallback, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Animated,
    RefreshControl,
    Image,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { NativeBottomTabScreenProps } from '@react-navigation/bottom-tabs/unstable';
import { useAlert } from '@/context/AlertContext';
import { OwnerTabParamList } from '@/navigations/tabNavigations/OwnerTabNavigation';
import { useAuthStore } from '@/store/useAuthStore';
import { Colors, Radii, Spacing, Shadows, Typography } from '@/theme';
import { RootStackParamList } from '@/types/RootStackParamList';
import { User } from '../types/User';
import { useGetMyProfile } from '../hooks/useGetMyProfile';
import { useGetAllBookings } from '@/features/booking/hooks/useGetAllbookings';
import Loader from '@/components/UI/loader';
import { useChangePassword } from '../hooks/useChangePassword';
import { useUpdateProfile } from '../hooks/useUpdateProfile';
import ChangePasswordModal from '../models/ChangePasswordModal';
import EditProfileModal from '../models/EditProfileModal';
import { VendorTabParamList } from '@/navigations/tabNavigations/VendorTabNavigation';
import { useUploadImage } from '../hooks/useUploadImage';
import { useDeactivateAccount } from '../hooks/useDeactivateAccount';
import { useDeleteAccount } from '../hooks/useDeletAccount';
import { Asset, launchCamera, launchImageLibrary } from 'react-native-image-picker';
import DeviceInfo from 'react-native-device-info';

const appVersion = DeviceInfo.getVersion();
// ─── Config ───────────────────────────────────────────────────────────────────

const USER_TYPE_CONFIG: Record<string, { label: string; icon: string; color: string; bg: string }> =
    {
        customer: { label: 'Client', icon: 'person', color: Colors.info, bg: Colors.infoLight },
        owner: {
            label: 'Space Owner',
            icon: 'business',
            color: Colors.primary,
            bg: Colors.primaryLight,
        },
        vendor: {
            label: 'Service Vendor',
            icon: 'construct',
            color: Colors.success,
            bg: Colors.successLight,
        },
    };

// ─── Menu item ────────────────────────────────────────────────────────────────
function MenuItem({ item }: { item: any }) {
    const scale = useRef(new Animated.Value(1)).current;
    const onPressIn = () =>
        Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, speed: 30 }).start();
    const onPressOut = () =>
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 22 }).start();

    return (
        <Animated.View style={{ transform: [{ scale }] }}>
            <TouchableOpacity
                style={styles.menuItem}
                onPress={item.onPress}
                onPressIn={onPressIn}
                onPressOut={onPressOut}
                activeOpacity={1}
            >
                <View style={styles.menuItemLeft}>
                    <View
                        style={[
                            styles.menuIconWrap,
                            { backgroundColor: item.iconBg ?? Colors.primaryLight },
                        ]}
                    >
                        <Ionicons
                            name={item.icon}
                            size={20}
                            color={item.iconColor ?? Colors.primary}
                        />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={styles.menuItemTitle}>{item.title}</Text>
                        {item.subtitle ? (
                            <Text style={styles.menuItemSubtitle}>{item.subtitle}</Text>
                        ) : null}
                    </View>
                </View>
                <View style={styles.menuChevronWrap}>
                    <Ionicons name="chevron-forward" size={16} color={Colors.border} />
                </View>
            </TouchableOpacity>
        </Animated.View>
    );
}

// ─── Menu section ─────────────────────────────────────────────────────────────
function MenuSection({ title, items }: { title: string; items: any[] }) {
    return (
        <View style={styles.section}>
            <Text style={styles.sectionLabel}>{title}</Text>
            <View style={styles.sectionCard}>
                {items.map((item, i) => (
                    <View key={item.id}>
                        <MenuItem item={item} />
                        {i < items.length - 1 && <View style={styles.menuDivider} />}
                    </View>
                ))}
            </View>
        </View>
    );
}

type tabParamlist = OwnerTabParamList & VendorTabParamList;
type ProfileProps = NativeBottomTabScreenProps<tabParamlist, 'profile'>;

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function ProfileScreen({ navigation }: ProfileProps) {
    const alert = useAlert();

    const {
        data: userData,
        isLoading: isProfileLoading,
        isRefetching: isProfileRefetching,
        refetch: refetchProfile,
    } = useGetMyProfile();

    const {
        data: bookingData,
        isLoading: isBookingsLoading,
        isRefetching: isBookingsRefetching,
        refetch: refetchBookings,
    } = useGetAllBookings(
        {
            enabled: true,
        },
        {},
    );
    const { mutate: updateUser } = useUpdateProfile();
    const { mutate: changePassword } = useChangePassword();

    const { user, logOut } = useAuthStore();

    const profile: Partial<User> = userData?.user;
    const bookings = bookingData?.pages.flatMap(page => page.bookings ?? []) ?? [];
    const stats = bookingData?.pages[0]?.stats;

    const totalBookings = stats?.total ?? 0;
    const completedCount = stats?.completed ?? 0;
    const pendingCount = (stats?.pending ?? 0) + (stats?.confirmed ?? 0);
    const [editProfileVisible, setEditProfileVisible] = useState(false);
    const [changePasswordVisible, setChangePasswordVisible] = useState(false);
    // True on the very first load (no data yet)
    const isInitialLoading = (isProfileLoading && !userData) || (isBookingsLoading && !bookingData);

    // True during pull-to-refresh (data already exists, just re-fetching)
    const isRefreshing = isProfileRefetching || isBookingsRefetching;
    const { mutate: uploadProfilePhoto } = useUploadImage();
    const { mutate: deactivateAccount } = useDeactivateAccount();
    const { mutate: deleteAccount } = useDeleteAccount();
    // ── Pull-to-refresh: fire both refetches together ─────────────────────────
    const handleRefresh = useCallback(() => {
        refetchProfile();
        refetchBookings();
    }, [refetchProfile, refetchBookings]);

    const typeCfg = USER_TYPE_CONFIG[user?.role ?? 'customer'] ?? USER_TYPE_CONFIG.customer;

    // ── Display values ────────────────────────────────────────────────────────
    const displayName = profile?.name ?? user?.name ?? 'User';
    const displayEmail = profile?.email ?? user?.email ?? '';
    const displayPhone = profile?.phone ?? '';
    const referralCode = profile?.referralCode ?? '';
    const initials = displayName.slice(0, 2).toUpperCase();
    const [profilePicUrl, setProfilePicUrl] = useState<string | null>(null);
    const [uploadingPhoto, setUploadingPhoto] = useState(false);

    // ── Parent stack navigator ────────────────────────────────────────────────
    const rootNav = navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();

    // ── Logout ────────────────────────────────────────────────────────────────
    const handleLogout = () => {
        alert.show({
            type: 'confirm',
            title: 'Log Out',
            message: 'Are you sure you want to log out?',
            buttons: [
                { label: 'Cancel', onPress: alert.dismiss, style: 'ghost' },
                {
                    label: 'Log Out',
                    onPress: async () => {
                        rootNav.reset({ index: 0, routes: [{ name: 'login' }] });
                        await logOut();
                        alert.dismiss();
                    },
                },
            ],
        });
    };

    // ── Menu items ────────────────────────────────────────────────────────────
    const accountItems = [
        user?.role === 'owner' && {
            id: 'my-venues',
            icon: 'business-outline',
            iconColor: Colors.primary,
            iconBg: Colors.primaryLight,
            title: 'My Venues',
            subtitle: 'Manage your listed spaces',
            onPress: () => navigation.navigate('venues'),
        },
        user?.role === 'vendor' && {
            id: 'my-services',
            icon: 'construct-outline',
            iconColor: Colors.success,
            iconBg: Colors.successLight,
            title: 'My Services',
            subtitle: 'Manage your offered services',
            onPress: () => navigation.navigate('myService'),
        },
        {
            id: 'edit-profile',
            icon: 'person-circle-outline',
            iconColor: Colors.primary,
            iconBg: Colors.primaryLight,
            title: 'Edit Profile',
            subtitle: 'Update your personal info',
            onPress: () => setEditProfileVisible(true),
        },
        {
            id: 'change-password',
            icon: 'lock-closed-outline',
            iconColor: Colors.warning,
            iconBg: Colors.warningLight,
            title: 'Change Password',
            subtitle: 'Update your password',
            onPress: () => setChangePasswordVisible(true),
        },
    ].filter(Boolean) as any[];

    const preferenceItems = [
        {
            id: 'notifications',
            icon: 'notifications-outline',
            iconColor: Colors.warning,
            iconBg: Colors.warningLight,
            title: 'Notifications',
            subtitle: 'Alerts & reminders',
            onPress: () => rootNav.navigate('notification'),
        },
        {
            id: 'help',
            icon: 'help-circle-outline',
            iconColor: Colors.charcoalLight,
            iconBg: Colors.border,
            title: 'Help & Support',
            subtitle: 'support@rentalmeet.com',
            onPress: () => alert.info('Help', 'Contact us at support@rentalmeet.com'),
        },
        {
            id: 'about',
            icon: 'information-circle-outline',
            iconColor: Colors.charcoalLight,
            iconBg: Colors.border,
            title: 'About RentalMeet',
            subtitle: `Version ${appVersion}`,
            onPress: () =>
                alert.info(
                    'RentalMeet',
                    `Version ${appVersion}\n\nBook your perfect space with ease.`,
                ),
        },
    ];

    const quickActions = [
        user?.role === 'owner' && {
            id: 'enquiry',
            icon: 'chatbubbles',
            iconColor: Colors.warning,
            iconBg: Colors.warningLight,
            title: 'Enquires',
            subtitle: 'View enquires regarding venue.',
            onPress: () => rootNav.navigate('enquires'),
        },
        {
            id: 'quotations',
            icon: 'document-text-outline', // better for quotations/docs
            iconColor: Colors.warning,
            iconBg: Colors.warningLight,
            title: 'Quotations',
            subtitle: 'View price quotes & requests',
            onPress: () => rootNav.navigate('quotationDownload'),
        },
        {
            id: 'coupons',
            icon: 'pricetag-outline', // perfect for coupons/offers
            iconColor: Colors.warning,
            iconBg: Colors.warningLight,
            title: 'Coupons',
            subtitle: 'Discounts & promo offers',
            onPress: () => rootNav.navigate('venueCoupon'),
        },
    ];
    const handleDeactivateAccount = () => {
        alert.show({
            type: 'confirm',
            title: 'Deactivate Account',
            message:
                'Your account will be temporarily disabled. You can reactivate it later by logging in again. Continue?',
            buttons: [
                { label: 'Cancel', onPress: alert.dismiss, style: 'ghost' },
                {
                    label: 'Deactivate',
                    onPress: () => {
                        deactivateAccount(undefined as any, {
                            onSuccess: async () => {
                                alert.dismiss();
                                navigation
                                    .getParent<NativeStackNavigationProp<RootStackParamList>>()
                                    .reset({ index: 0, routes: [{ name: 'login' }] });
                                await logOut();
                            },
                            onError: () => {
                                alert.dismiss();
                                alert.error?.(
                                    'Deactivation failed',
                                    'Could not deactivate your account. Please try again.',
                                );
                            },
                        });
                    },
                },
            ],
        });
    };

    const handleDeleteAccount = () => {
        alert.show({
            type: 'confirm',
            title: 'Delete Account',
            message:
                'This will permanently delete your account and all associated data. This action cannot be undone. Are you absolutely sure?',
            buttons: [
                { label: 'Cancel', onPress: alert.dismiss, style: 'ghost' },
                {
                    label: 'Delete Permanently',
                    style: 'danger',
                    onPress: () => {
                        // Second confirmation since this is irreversible
                        alert.show({
                            type: 'confirm',
                            title: 'Final Confirmation',
                            message:
                                'Last chance — type nothing, just confirm: delete your account forever?',
                            buttons: [
                                { label: 'Cancel', onPress: alert.dismiss, style: 'ghost' },
                                {
                                    label: 'Yes, Delete',
                                    style: 'danger',
                                    onPress: () => {
                                        deleteAccount(undefined as any, {
                                            onSuccess: async () => {
                                                alert.dismiss();
                                                navigation
                                                    .getParent<
                                                        NativeStackNavigationProp<RootStackParamList>
                                                    >()
                                                    .reset({
                                                        index: 0,
                                                        routes: [{ name: 'login' }],
                                                    });
                                                await logOut();
                                            },
                                            onError: () => {
                                                alert.dismiss();
                                                alert.error?.(
                                                    'Deletion failed',
                                                    'Could not delete your account. Please try again.',
                                                );
                                            },
                                        });
                                    },
                                },
                            ],
                        });
                    },
                },
            ],
        });
    };

    const handleUploadPhoto = (asset: Asset) => {
        if (!asset.uri) return;

        const formData = new FormData();
        formData.append('file', {
            uri: asset.uri,
            type: asset.type ?? 'image/jpeg',
            name: asset.fileName ?? `profile_${Date.now()}.jpg`,
        } as any);

        formData.append('folder', 'profiles');
        setUploadingPhoto(true);

        uploadProfilePhoto(formData, {
            onSuccess: (res: any) => {
                const url = res?.url ?? res?.data?.url ?? res?.image?.url;
                if (!url) {
                    alert.error?.('Upload failed', 'Could not get the uploaded image URL.');
                    return;
                }
                setProfilePicUrl(url);

                // Persist it on the profile
                updateUser({ profilePicture: url } as any, {
                    onSuccess: () => {
                        refetchProfile();
                    },
                    onError: () => {
                        alert.error?.('Update failed', 'Photo uploaded but profile update failed.');
                    },
                });
            },
            onError: () => {
                alert.error?.('Upload failed', 'Could not upload your photo. Please try again.');
            },
            onSettled: () => {
                setUploadingPhoto(false);
            },
        });
    };

    const pickFromCamera = async () => {
        const result = await launchCamera({
            mediaType: 'photo',
            quality: 0.8,
            maxWidth: 1080,
            maxHeight: 1080,
            saveToPhotos: true,
        });
        if (result.didCancel || !result.assets?.length) return;
        if (result.errorCode) {
            alert.error?.('Camera error', result.errorMessage ?? 'Could not open camera.');
            return;
        }
        handleUploadPhoto(result.assets[0]);
    };

    const pickFromGallery = async () => {
        const result = await launchImageLibrary({
            mediaType: 'photo',
            quality: 0.8,
            maxWidth: 1080,
            maxHeight: 1080,
            selectionLimit: 1,
        });
        if (result.didCancel || !result.assets?.length) return;
        if (result.errorCode) {
            alert.error?.('Gallery error', result.errorMessage ?? 'Could not open gallery.');
            return;
        }
        handleUploadPhoto(result.assets[0]);
    };

    const handlePhotoOptions = () => {
        alert.show({
            type: 'confirm',
            title: 'Update Profile Photo',
            message: 'Choose a source for your new profile photo.',
            buttons: [
                {
                    label: 'Take Photo',
                    onPress: () => {
                        alert.dismiss();
                        pickFromCamera();
                    },
                },
                {
                    label: 'Gallery',
                    onPress: () => {
                        alert.dismiss();
                        pickFromGallery();
                    },
                },
                { label: 'Cancel', onPress: alert.dismiss, style: 'ghost' },
            ],
        });
    };
    // ── Initial load spinner (full screen) ────────────────────────────────────
    if (isInitialLoading) {
        return (
            <View style={styles.container}>
                <View style={styles.header}>
                    <View style={styles.headerAccentBar} />
                    <View style={styles.headerContent}>
                        <View>
                            <Text style={styles.headerEyebrow}>ACCOUNT</Text>
                            <Text style={styles.headerTitle}>Profile</Text>
                        </View>
                    </View>
                </View>
                <Loader size="md" label="Loading profile…" style={styles.loader} />
            </View>
        );
    }

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <View style={styles.container}>
            {/* ── Header ── */}
            <View style={styles.header}>
                <View style={styles.headerAccentBar} />
                <View style={styles.headerContent}>
                    <View>
                        <Text style={styles.headerEyebrow}>ACCOUNT</Text>
                        <Text style={styles.headerTitle}>Profile</Text>
                    </View>
                    {/* Subtle refetch indicator in header instead of blocking UI */}
                    {isRefreshing && !isInitialLoading && (
                        <View style={styles.refreshingBadge}>
                            <Ionicons name="sync-outline" size={13} color={Colors.primary} />
                            <Text style={styles.refreshingText}>Syncing…</Text>
                        </View>
                    )}
                </View>
            </View>

            <ScrollView
                style={styles.content}
                contentContainerStyle={styles.contentPadding}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={isRefreshing}
                        onRefresh={handleRefresh}
                        tintColor={Colors.primary}
                        colors={[Colors.primary]}
                    />
                }
            >
                {/* ── Profile card ── */}
                <View style={styles.profileCard}>
                    <View style={styles.profileBanner} />
                    <View style={styles.profileContent}>
                        {/* Avatar */}
                        <View style={styles.avatarWrapper}>
                            <View style={styles.avatarRing}>
                                <View style={styles.avatar}>
                                    {profilePicUrl || (user && user.profilePicture) ? (
                                        <Image
                                            source={{ uri: profilePicUrl ?? user?.profilePicture }}
                                            style={styles.avatarImage}
                                        />
                                    ) : (
                                        <Text style={styles.avatarInitials}>{initials}</Text>
                                    )}
                                </View>
                            </View>
                            <TouchableOpacity
                                style={styles.cameraBtn}
                                activeOpacity={0.8}
                                onPress={handlePhotoOptions}
                            >
                                <Ionicons name="camera" size={14} color={Colors.white} />
                            </TouchableOpacity>
                        </View>

                        <Text style={styles.userName}>{displayName}</Text>
                        <Text style={styles.userEmail}>{displayEmail}</Text>

                        {!!displayPhone && (
                            <View style={styles.phoneRow}>
                                <Ionicons
                                    name="call-outline"
                                    size={13}
                                    color={Colors.charcoalLight}
                                />
                                <Text style={styles.phoneText}>{displayPhone}</Text>
                            </View>
                        )}

                        {/* Role badge */}
                        <View style={[styles.typeBadge, { backgroundColor: typeCfg.bg }]}>
                            <Ionicons name={typeCfg.icon as any} size={13} color={typeCfg.color} />
                            <Text style={[styles.typeBadgeText, { color: typeCfg.color }]}>
                                {typeCfg.label}
                            </Text>
                        </View>

                        {!!referralCode && (
                            <View style={styles.referralRow}>
                                <Ionicons
                                    name="gift-outline"
                                    size={13}
                                    color={Colors.primaryDark}
                                />
                                <Text style={styles.referralLabel}>Referral Code</Text>
                                <Text style={styles.referralCode}>{referralCode}</Text>
                            </View>
                        )}

                        {/* Stats */}
                        <View style={styles.statsRow}>
                            <View style={styles.statItem}>
                                <Text style={styles.statNum}>{totalBookings}</Text>
                                <Text style={styles.statLabel}>Bookings</Text>
                            </View>
                            <View style={styles.statDivider} />
                            <View style={styles.statItem}>
                                <Text style={styles.statNum}>{completedCount}</Text>
                                <Text style={styles.statLabel}>Completed</Text>
                            </View>
                            <View style={styles.statDivider} />
                            <View style={styles.statItem}>
                                <Text style={styles.statNum}>{pendingCount}</Text>
                                <Text style={styles.statLabel}>Pending</Text>
                            </View>
                        </View>
                    </View>
                </View>

                <MenuSection title="ACCOUNT" items={accountItems} />
                <MenuSection title="QUICK ACTION" items={quickActions} />
                <MenuSection title="PREFERENCES" items={preferenceItems} />

                <View style={styles.menuSection}>
                    <Text style={styles.menuSectionLabel}>ACCOUNT ACTIONS</Text>
                    <View style={styles.menuSectionCard}>
                        <MenuItem
                            item={{
                                id: 'deactivate',
                                icon: 'pause-circle-outline',
                                iconColor: Colors.warning,
                                iconBg: Colors.warningLight,
                                title: 'Deactivate Account',
                                subtitle: 'Temporarily disable your account',
                                onPress: handleDeactivateAccount,
                            }}
                        />
                        <View style={styles.menuDivider} />
                        <MenuItem
                            item={{
                                id: 'delete',
                                icon: 'trash-outline',
                                iconColor: Colors.danger,
                                iconBg: Colors.dangerLight,
                                title: 'Delete Account',
                                subtitle: 'Permanently remove your account',
                                onPress: handleDeleteAccount,
                            }}
                        />
                    </View>
                </View>
                {/* Logout */}
                <TouchableOpacity
                    style={styles.logoutBtn}
                    onPress={handleLogout}
                    activeOpacity={0.8}
                >
                    <View style={styles.logoutIconWrap}>
                        <Ionicons name="log-out-outline" size={18} color={Colors.danger} />
                    </View>
                    <Text style={styles.logoutText}>Log Out</Text>
                </TouchableOpacity>

                <Text style={styles.versionText}>RentalMeet v1.0.0</Text>
            </ScrollView>
            <EditProfileModal
                visible={editProfileVisible}
                onClose={() => {
                    setEditProfileVisible(false);
                    handleRefresh();
                }}
                user={profile}
                mutate={updateUser}
            />
            <ChangePasswordModal
                visible={changePasswordVisible}
                onClose={() => setChangePasswordVisible(false)}
                mutate={changePassword}
            />
        </View>
    );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.background },

    header: {
        backgroundColor: Colors.surface,
        borderBottomLeftRadius: Radii.xxl,
        borderBottomRightRadius: Radii.xxl,
        paddingBottom: Spacing.xl,
        ...Shadows.header,
    },
    headerAccentBar: { height: 4, backgroundColor: Colors.primary },
    headerContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center', // changed from flex-start to vertically centre the sync badge
        paddingHorizontal: Spacing.xl,
        paddingTop: Spacing.xl,
    },
    headerEyebrow: {
        fontSize: Typography.sm,
        fontWeight: Typography.bold,
        color: Colors.primary,
        letterSpacing: Typography.wider,
        marginBottom: Spacing.xxs,
    },
    headerTitle: {
        fontSize: Typography.xxl,
        fontWeight: Typography.extraBold,
        color: Colors.charcoal,
        letterSpacing: Typography.tight,
    },

    // Subtle "Syncing…" badge shown during background refetch
    refreshingBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        backgroundColor: Colors.primaryLight,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: Radii.full,
        borderWidth: 1,
        borderColor: Colors.primaryBorder,
    },
    refreshingText: {
        fontSize: Typography.sm,
        color: Colors.primary,
        fontWeight: Typography.bold,
    },

    loader: { paddingTop: 80 },

    content: { flex: 1 },
    contentPadding: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.xl, paddingBottom: 120 },

    profileCard: {
        backgroundColor: Colors.surface,
        borderRadius: 24,
        marginBottom: Spacing.xl,
        ...Shadows.card,
    },
    profileBanner: {
        height: 72,
        backgroundColor: Colors.primaryLight,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        borderBottomLeftRadius: 48,
        borderBottomRightRadius: 48,
    },
    profileContent: {
        alignItems: 'center',
        paddingHorizontal: Spacing.xl,
        paddingBottom: 24,
        marginTop: -44,
    },

    avatarWrapper: { position: 'relative', marginBottom: 14 },
    avatarRing: {
        width: 96,
        height: 96,
        borderRadius: 48,
        borderWidth: 3,
        borderColor: Colors.primary,
        padding: 3,
        backgroundColor: Colors.surface,
    },
    avatar: {
        flex: 1,
        borderRadius: 44,
        backgroundColor: Colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarImage: { width: '100%', height: '100%', borderRadius: 44 },
    avatarInitials: {
        fontSize: 28,
        fontWeight: Typography.extraBold,
        color: Colors.white,
        letterSpacing: 1,
    },
    cameraBtn: {
        position: 'absolute',
        bottom: 2,
        right: 2,
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: Colors.charcoal,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 2,
        borderColor: Colors.surface,
    },

    userName: {
        fontSize: 22,
        fontWeight: Typography.extraBold,
        color: Colors.charcoal,
        letterSpacing: -0.3,
        marginBottom: 4,
    },
    userEmail: {
        fontSize: Typography.base,
        color: Colors.charcoalLight,
        fontWeight: Typography.regular,
        marginBottom: 6,
    },
    phoneRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 10 },
    phoneText: {
        fontSize: Typography.base,
        color: Colors.charcoalMid,
        fontWeight: Typography.medium,
    },
    typeBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: Radii.full,
        marginBottom: Spacing.sm,
    },
    typeBadgeText: {
        fontSize: Typography.base,
        fontWeight: Typography.bold,
        letterSpacing: Typography.normal,
    },

    referralRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: Colors.primaryLight,
        borderWidth: 1,
        borderColor: Colors.primaryBorder,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: Radii.full,
        marginBottom: Spacing.lg,
    },
    referralLabel: {
        fontSize: Typography.sm,
        color: Colors.charcoalLight,
        fontWeight: Typography.medium,
    },
    referralCode: {
        fontSize: Typography.sm,
        fontWeight: Typography.extraBold,
        color: Colors.primaryDark,
        letterSpacing: 1,
    },

    statsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.background,
        borderRadius: Radii.lg,
        paddingVertical: 14,
        paddingHorizontal: Spacing.sm,
        width: '100%',
    },
    statItem: { flex: 1, alignItems: 'center', gap: 3 },
    statNum: {
        fontSize: Typography.xl,
        fontWeight: Typography.extraBold,
        color: Colors.charcoal,
        letterSpacing: -0.3,
    },
    statLabel: {
        fontSize: Typography.sm,
        color: Colors.charcoalLight,
        fontWeight: Typography.medium,
    },
    statDivider: { width: 1, height: 32, backgroundColor: Colors.border },

    section: { marginBottom: Spacing.lg },
    sectionLabel: {
        fontSize: Typography.sm,
        fontWeight: Typography.bold,
        color: Colors.charcoalLight,
        letterSpacing: 2,
        marginBottom: Spacing.sm,
        paddingHorizontal: Spacing.xxs,
    },
    sectionCard: {
        backgroundColor: Colors.surface,
        borderRadius: Radii.xl,
        shadowColor: Colors.charcoal,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 3,
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.lg,
        paddingVertical: 14,
    },
    menuItemLeft: { flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1 },
    menuIconWrap: {
        width: 42,
        height: 42,
        borderRadius: 13,
        alignItems: 'center',
        justifyContent: 'center',
    },
    menuItemTitle: {
        fontSize: 15,
        fontWeight: Typography.bold,
        color: Colors.charcoal,
        marginBottom: 2,
    },
    menuItemSubtitle: {
        fontSize: 12,
        color: Colors.charcoalLight,
        fontWeight: Typography.regular,
    },
    menuChevronWrap: {
        width: 28,
        height: 28,
        borderRadius: Spacing.sm,
        backgroundColor: Colors.background,
        alignItems: 'center',
        justifyContent: 'center',
    },
    menuDivider: { height: 1, backgroundColor: Colors.background, marginLeft: 72 },

    logoutBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        backgroundColor: Colors.surface,
        borderRadius: Radii.xl,
        paddingVertical: Spacing.lg,
        marginBottom: Spacing.lg,
        borderWidth: 1.5,
        borderColor: Colors.dangerLight,
        shadowColor: Colors.danger,
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
        elevation: 2,
    },
    logoutIconWrap: {
        width: 32,
        height: 32,
        borderRadius: 10,
        backgroundColor: Colors.dangerLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    logoutText: {
        fontSize: 15,
        fontWeight: Typography.bold,
        color: Colors.danger,
        letterSpacing: Typography.normal,
    },
    versionText: {
        textAlign: 'center',
        fontSize: 12,
        color: Colors.border,
        fontWeight: Typography.regular,
    },
    menuSection: { marginBottom: Spacing.lg },
    menuSectionLabel: {
        fontSize: Typography.sm,
        fontWeight: Typography.bold,
        color: Colors.charcoalLight,
        letterSpacing: 2,
        marginBottom: Spacing.sm,
        paddingHorizontal: Spacing.xxs,
    },
    menuSectionCard: {
        backgroundColor: Colors.surface,
        borderRadius: Radii.xl,
        shadowColor: Colors.charcoal,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
        elevation: 3,
    },
});
