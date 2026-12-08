import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TextInputProps,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DrawerActions } from '@react-navigation/native';
import { DrawerScreenProps } from '@react-navigation/drawer';
import { Briefcase, Landmark, LucideIcon, MapPin, User } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { useToast } from '@/providers/ToastProvider';
import { VendorDrawerParamList } from '@/types/VendorDrawerParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useGetVendorProfile } from '@/features/vendor/vendor.hook';
import { useUpdateVendorProfile } from '../profile.hook';
import { UpateVendorProfilePayload } from '@/services/vendor/vendor.type';

type EditVendorProfileScreenProps = DrawerScreenProps<VendorDrawerParamList, 'EditProfile'>;
type Errors = Record<string, string>;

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

const emptyForm = (): UpateVendorProfilePayload => ({
    businessInfo: {
        companyName: '',
        hasGST: false,
        gstNumber: '',
        legalName: '',
        panNumber: '',
        category: '',
    },
    basicInfo: { fullName: '', phone: '', altPhone: '' },
    address: { street: '', city: '', state: '', pincode: '' },
    bankDetails: { accountHolderName: '', accountNumber: '', ifscCode: '', bankName: '' },
});

const digits = (v: string, max: number) => v.replace(/\D/g, '').slice(0, max);
const upper = (v: string, re: RegExp) => v.toUpperCase().replace(re, '');

const Section: React.FC<{
    Icon: LucideIcon;
    title: string;
    color: string;
    bg: string;
    children: React.ReactNode;
}> = ({ Icon, title, color, bg, children }) => (
    <View style={styles.card}>
        <View style={styles.cardHead}>
            <View style={[styles.cardIcon, { backgroundColor: bg }]}>
                <Icon size={18} color={color} strokeWidth={1.9} />
            </View>
            <Text style={styles.cardTitle}>{title}</Text>
        </View>
        {children}
    </View>
);

const Field: React.FC<TextInputProps & { label: string; error?: string }> = ({
    label,
    error,
    ...props
}) => (
    <View style={styles.fieldWrap}>
        <Text style={styles.label}>{label}</Text>
        <View style={[styles.inputBox, !!error && styles.inputError]}>
            <TextInput placeholderTextColor={colors.textMuted} style={styles.input} {...props} />
        </View>
        {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
);

const EditVendorProfileScreen = ({ navigation }: EditVendorProfileScreenProps) => {
    const insets = useSafeAreaInsets();
    const toast = useToast();
    const {
        data: profile,
        isLoading: profileLoading,
        isRefetching,
        refetch: refetchProfile,
    } = useGetVendorProfile();
    const { mutate: updateProfile, isPending } = useUpdateVendorProfile();

    const [form, setForm] = useState<UpateVendorProfilePayload>(emptyForm);
    const [errors, setErrors] = useState<Errors>({});
    const [loaded, setLoaded] = useState(false);

    const p = profile?.profile;
    const u = profile?.user;

    useEffect(() => {
        if (!profile || loaded) return;
        const b = p?.businessInfo ?? {};
        const bi = p?.basicInfo ?? {};
        const a = p?.address ?? {};
        const bk = p?.bankDetails ?? {};
        setForm({
            businessInfo: {
                companyName: b.companyName ?? '',
                hasGST: !!b.hasGST,
                gstNumber: b.gstNumber ?? '',
                legalName: b.legalName ?? '',
                panNumber: b.panNumber ?? '',
                category: b.category ?? p?.category ?? '',
            },
            basicInfo: {
                fullName: bi.fullName ?? u?.name ?? '',
                phone: bi.phone ?? u?.phone ?? '',
                altPhone: bi.altPhone ?? '',
            },
            address: {
                street: a.street ?? '',
                city: a.city ?? '',
                state: a.state ?? '',
                pincode: a.pincode ?? '',
            },
            bankDetails: {
                accountHolderName: bk.accountHolderName ?? '',
                accountNumber: bk.accountNumber ?? '',
                ifscCode: bk.ifscCode ?? '',
                bankName: bk.bankName ?? '',
            },
        });
        setLoaded(true);
    }, [profile, loaded]);

    const setBasic = (patch: Partial<UpateVendorProfilePayload['basicInfo']>) =>
        setForm(f => ({ ...f, basicInfo: { ...f.basicInfo, ...patch } }));
    const setBiz = (patch: Partial<UpateVendorProfilePayload['businessInfo']>) =>
        setForm(f => ({ ...f, businessInfo: { ...f.businessInfo, ...patch } }));
    const setAddr = (patch: Partial<UpateVendorProfilePayload['address']>) =>
        setForm(f => ({ ...f, address: { ...f.address, ...patch } }));
    const setBank = (patch: Partial<UpateVendorProfilePayload['bankDetails']>) =>
        setForm(f => ({ ...f, bankDetails: { ...f.bankDetails, ...patch } }));

    const clear = (k: string) => setErrors(e => ({ ...e, [k]: '' }));

    const { basicInfo, businessInfo, address, bankDetails } = form;

    const validate = () => {
        const e: Errors = {};
        if (!basicInfo.fullName.trim()) e.fullName = 'Enter your full name';
        if (!/^[6-9]\d{9}$/.test(basicInfo.phone)) e.phone = 'Enter a valid 10-digit mobile number';
        if (basicInfo.altPhone && !/^[6-9]\d{9}$/.test(basicInfo.altPhone))
            e.altPhone = 'Enter a valid 10-digit number';
        if (!businessInfo.companyName.trim()) e.companyName = 'Enter the company name';
        if (!businessInfo.category.trim()) e.category = 'Enter the service category';
        if (
            businessInfo.hasGST &&
            !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(businessInfo.gstNumber)
        )
            e.gstNumber = 'Enter a valid 15-character GSTIN';
        if (businessInfo.panNumber && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(businessInfo.panNumber))
            e.panNumber = 'Enter a valid PAN (e.g. ABCDE1234F)';
        if (!address.city.trim()) e.city = 'Enter the city';
        if (!address.state.trim()) e.state = 'Enter the state';
        if (address.pincode && !/^\d{6}$/.test(address.pincode))
            e.pincode = 'Enter a valid 6-digit pincode';
        if (bankDetails.accountNumber && !/^\d{9,18}$/.test(bankDetails.accountNumber))
            e.accountNumber = 'Enter a valid account number';
        if (bankDetails.ifscCode && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(bankDetails.ifscCode))
            e.ifscCode = 'Enter a valid IFSC code';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSave = () => {
        if (!validate()) {
            toast.error('Please fix the highlighted fields.', 'Incomplete form');
            return;
        }
        const payload: UpateVendorProfilePayload = {
            ...form,
            businessInfo: {
                ...businessInfo,
                gstNumber: businessInfo.hasGST ? businessInfo.gstNumber : '',
            },
        };
        updateProfile(payload, {
            onSuccess: () => {
                toast.success('Profile updated successfully.', 'Profile updated');
                refetchProfile();
            },
            onError: (error: any) =>
                toast.error(error?.message || 'Could not update profile.', 'Update failed'),
        });
    };

    const initials = (basicInfo.fullName || u?.name || '?')
        .split(/\s+/)
        .map((w: string) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => console.log('pending')}
            />

            {profileLoading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <KeyboardAvoidingView
                    style={{ flex: 1 }}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        contentContainerStyle={{
                            paddingHorizontal: spacing.lg,
                            paddingBottom: insets.bottom + spacing.xl,
                        }}
                        refreshControl={
                            <RefreshControl
                                refreshing={!!isRefetching && !isPending}
                                onRefresh={() => {
                                    setLoaded(false);
                                    refetchProfile();
                                }}
                                tintColor={colors.primary}
                                colors={[colors.primary]}
                            />
                        }
                    >
                        <Text style={styles.title}>Edit profile</Text>
                        <Text style={styles.subtitle}>Keep your business details up to date</Text>

                        <View style={styles.hero}>
                            <View style={styles.avatar}>
                                <Text style={styles.avatarText}>{initials}</Text>
                            </View>
                            <View style={{ flex: 1, marginLeft: spacing.md }}>
                                <Text style={styles.heroName} numberOfLines={1}>
                                    {basicInfo.fullName || u?.name || 'Vendor'}
                                </Text>
                                <Text style={styles.heroSub} numberOfLines={1}>
                                    {u?.email}
                                </Text>
                            </View>
                            {!!p?.status && (
                                <View
                                    style={[
                                        styles.chip,
                                        p.status === 'approved' ? styles.chipOk : styles.chipWarn,
                                    ]}
                                >
                                    <Text
                                        style={[
                                            styles.chipText,
                                            {
                                                color:
                                                    p.status === 'approved' ? '#2F7D32' : '#B7791F',
                                            },
                                        ]}
                                    >
                                        {String(p.status).replace(/^./, (c: string) =>
                                            c.toUpperCase(),
                                        )}
                                    </Text>
                                </View>
                            )}
                        </View>

                        <Section
                            Icon={User}
                            title="Basic information"
                            color={colors.primary}
                            bg="#FDE6CC"
                        >
                            <Field
                                label="Full name *"
                                placeholder="Your full name"
                                autoCapitalize="words"
                                value={basicInfo.fullName}
                                error={errors.fullName}
                                onChangeText={v => {
                                    setBasic({ fullName: v });
                                    clear('fullName');
                                }}
                            />
                            <Field
                                label="Mobile number *"
                                placeholder="10-digit mobile number"
                                keyboardType="phone-pad"
                                maxLength={10}
                                value={basicInfo.phone}
                                error={errors.phone}
                                onChangeText={v => {
                                    setBasic({ phone: digits(v, 10) });
                                    clear('phone');
                                }}
                            />
                            <Field
                                label="Alternate mobile"
                                placeholder="Optional"
                                keyboardType="phone-pad"
                                maxLength={10}
                                value={basicInfo.altPhone}
                                error={errors.altPhone}
                                onChangeText={v => {
                                    setBasic({ altPhone: digits(v, 10) });
                                    clear('altPhone');
                                }}
                            />
                        </Section>

                        <Section
                            Icon={Briefcase}
                            title="Business information"
                            color="#2F7D32"
                            bg="#DDF0DE"
                        >
                            <Field
                                label="Company name *"
                                placeholder="Your company or brand name"
                                autoCapitalize="words"
                                value={businessInfo.companyName}
                                error={errors.companyName}
                                onChangeText={v => {
                                    setBiz({ companyName: v });
                                    clear('companyName');
                                }}
                            />
                            <Field
                                label="Service category *"
                                placeholder="e.g. Celebrity, Catering, Decor"
                                autoCapitalize="words"
                                value={businessInfo.category}
                                error={errors.category}
                                onChangeText={v => {
                                    setBiz({ category: v });
                                    clear('category');
                                }}
                            />
                            <Field
                                label="Legal name"
                                placeholder="As per business registration"
                                autoCapitalize="words"
                                value={businessInfo.legalName}
                                onChangeText={v => setBiz({ legalName: v })}
                            />
                            <Field
                                label="PAN number"
                                placeholder="ABCDE1234F"
                                autoCapitalize="characters"
                                maxLength={10}
                                value={businessInfo.panNumber}
                                error={errors.panNumber}
                                onChangeText={v => {
                                    setBiz({ panNumber: upper(v, /[^A-Z0-9]/g) });
                                    clear('panNumber');
                                }}
                            />
                            <View style={styles.switchRow}>
                                <View style={{ flex: 1 }}>
                                    <Text style={styles.switchTitle}>I have a GST number</Text>
                                    <Text style={styles.hint}>Turn on to add your GSTIN</Text>
                                </View>
                                <Switch
                                    value={businessInfo.hasGST}
                                    onValueChange={v => {
                                        setBiz({ hasGST: v });
                                        clear('gstNumber');
                                    }}
                                    trackColor={{ true: colors.primary, false: colors.border }}
                                    thumbColor="#FFFFFF"
                                />
                            </View>
                            {businessInfo.hasGST && (
                                <Field
                                    label="GST number *"
                                    placeholder="15-character GSTIN"
                                    autoCapitalize="characters"
                                    maxLength={15}
                                    value={businessInfo.gstNumber}
                                    error={errors.gstNumber}
                                    onChangeText={v => {
                                        setBiz({ gstNumber: upper(v, /[^A-Z0-9]/g) });
                                        clear('gstNumber');
                                    }}
                                />
                            )}
                        </Section>

                        <Section Icon={MapPin} title="Address" color="#1F62B8" bg="#DCE9F9">
                            <Field
                                label="Street address"
                                placeholder="Building, street, area"
                                value={address.street}
                                onChangeText={v => setAddr({ street: v })}
                            />
                            <View style={styles.twoCol}>
                                <View style={{ flex: 1 }}>
                                    <Field
                                        label="City *"
                                        placeholder="City"
                                        autoCapitalize="words"
                                        value={address.city}
                                        error={errors.city}
                                        onChangeText={v => {
                                            setAddr({ city: v });
                                            clear('city');
                                        }}
                                    />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Field
                                        label="State *"
                                        placeholder="State"
                                        autoCapitalize="words"
                                        value={address.state}
                                        error={errors.state}
                                        onChangeText={v => {
                                            setAddr({ state: v });
                                            clear('state');
                                        }}
                                    />
                                </View>
                            </View>
                            <Field
                                label="Pincode"
                                placeholder="6-digit pincode"
                                keyboardType="number-pad"
                                maxLength={6}
                                value={address.pincode}
                                error={errors.pincode}
                                onChangeText={v => {
                                    setAddr({ pincode: digits(v, 6) });
                                    clear('pincode');
                                }}
                            />
                        </Section>

                        <Section Icon={Landmark} title="Bank details" color="#5B3FC4" bg="#E4DDF8">
                            <Field
                                label="Account holder name"
                                placeholder="Name as per bank account"
                                autoCapitalize="words"
                                value={bankDetails.accountHolderName}
                                onChangeText={v => setBank({ accountHolderName: v })}
                            />
                            <Field
                                label="Account number"
                                placeholder="Bank account number"
                                keyboardType="number-pad"
                                maxLength={18}
                                value={bankDetails.accountNumber}
                                error={errors.accountNumber}
                                onChangeText={v => {
                                    setBank({ accountNumber: digits(v, 18) });
                                    clear('accountNumber');
                                }}
                            />
                            <View style={styles.twoCol}>
                                <View style={{ flex: 1 }}>
                                    <Field
                                        label="IFSC code"
                                        placeholder="SBIN0001234"
                                        autoCapitalize="characters"
                                        maxLength={11}
                                        value={bankDetails.ifscCode}
                                        error={errors.ifscCode}
                                        onChangeText={v => {
                                            setBank({ ifscCode: upper(v, /[^A-Z0-9]/g) });
                                            clear('ifscCode');
                                        }}
                                    />
                                </View>
                                <View style={{ flex: 1 }}>
                                    <Field
                                        label="Bank name"
                                        placeholder="Bank name"
                                        autoCapitalize="words"
                                        value={bankDetails.bankName}
                                        onChangeText={v => setBank({ bankName: v })}
                                    />
                                </View>
                            </View>
                        </Section>

                        <Pressable
                            onPress={handleSave}
                            disabled={isPending}
                            style={({ pressed }) => [
                                styles.submit,
                                pressed && { backgroundColor: colors.primaryDark },
                                isPending && { opacity: 0.7 },
                            ]}
                        >
                            {isPending ? (
                                <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                                <Text style={styles.submitText}>Save changes</Text>
                            )}
                        </Pressable>
                    </ScrollView>
                </KeyboardAvoidingView>
            )}
        </View>
    );
};

export default EditVendorProfileScreen;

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
    avatar: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarText: { fontSize: 18, fontWeight: '700', color: colors.textOnPrimary },
    heroName: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
    heroSub: { ...typography.caption, fontSize: 12, color: colors.textSecondary, marginTop: 1 },

    chip: { paddingVertical: 2, paddingHorizontal: 8, borderRadius: radius.pill },
    chipOk: { backgroundColor: '#DDF0DE' },
    chipWarn: { backgroundColor: '#FBEBC8' },
    chipText: { fontSize: 10.5, fontWeight: '700' },

    card: {
        marginTop: spacing.md,
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    cardHead: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        marginBottom: spacing.md,
    },
    cardIcon: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },

    fieldWrap: { marginBottom: spacing.md },
    label: { fontSize: 12.5, fontWeight: '600', color: colors.textSecondary, marginBottom: 6 },
    inputBox: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: spacing.md,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
    },
    inputError: { borderColor: colors.danger },
    input: { flex: 1, paddingVertical: 11, fontSize: 14, color: colors.textPrimary },
    error: {
        ...typography.caption,
        fontSize: 11.5,
        fontWeight: '600',
        color: colors.danger,
        marginTop: 4,
    },
    hint: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 1 },

    twoCol: { flexDirection: 'row', gap: spacing.sm },
    switchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: spacing.md,
        padding: spacing.md,
        borderRadius: radius.md,
        backgroundColor: colors.primarySoft,
    },
    switchTitle: { fontSize: 13.5, fontWeight: '600', color: colors.textPrimary },

    submit: {
        alignItems: 'center',
        justifyContent: 'center',
        height: 48,
        marginTop: spacing.lg,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
    },
    submitText: { ...typography.button, fontSize: 15, color: colors.textOnPrimary },
});
