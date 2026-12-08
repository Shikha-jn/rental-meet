import React, { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    KeyboardTypeOptions,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DrawerScreenProps } from '@react-navigation/drawer';
import { DrawerActions } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { BadgeCheck } from 'lucide-react-native';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { AmbassadorDrawerParamList } from '@/types/AmbassadorDrawerParamList';
import { RootStackParamList } from '@/types/RootStackParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useAlert } from '@/providers/AlertProvider';
import { useGetAmbassadorProfile } from '@/features/ambassador/ambassador.hook';
import { useUpdateAmbassadorProfile } from '../profile.hook';

type Props = DrawerScreenProps<AmbassadorDrawerParamList, 'EditProfile'>;

const PROFILE_TYPES = [
    'Venue Explorer (Part-Time)',
    'Venue Champion',
    'City Venue Partner',
    'Full-Time Venue Acquisition Partner',
] as const;
const GENDERS = ['Male', 'Female', 'Other'] as const;

type Form = {
    profileType: (typeof PROFILE_TYPES)[number];
    fullName: string;
    gender: (typeof GENDERS)[number];
    dateOfBirth: string;
    mobileNumber: string;
    whatsAppNumber: string;
    aadhaarNumber: string;
    panNumber: string;
    currentOccupation: string;
    companyName: string;
    currentAddress: string;
    city: string;
    district: string;
    state: string;
    pincode: string;
    areaCoverage: string;
    accountHolderName: string;
    bankName: string;
    accountNumber: string;
    ifscCode: string;
    upiId: string;
};

const EMPTY: Form = {
    profileType: PROFILE_TYPES[0],
    fullName: '',
    gender: 'Male',
    dateOfBirth: '',
    mobileNumber: '',
    whatsAppNumber: '',
    aadhaarNumber: '',
    panNumber: '',
    currentOccupation: '',
    companyName: '',
    currentAddress: '',
    city: '',
    district: '',
    state: '',
    pincode: '',
    areaCoverage: '',
    accountHolderName: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    upiId: '',
};

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <View style={styles.section}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={styles.card}>{children}</View>
    </View>
);

const Field: React.FC<{
    label: string;
    value: string;
    onChangeText: (v: string) => void;
    keyboardType?: KeyboardTypeOptions;
    maxLength?: number;
    placeholder?: string;
    autoCapitalize?: 'none' | 'words' | 'characters';
    multiline?: boolean;
    error?: string;
}> = ({ label, error, multiline, ...rest }) => (
    <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <TextInput
            {...rest}
            multiline={multiline}
            placeholderTextColor={colors.textMuted}
            style={[styles.input, multiline && styles.inputMulti, !!error && styles.inputError]}
        />
        {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
);

const Chips: React.FC<{
    label: string;
    options: readonly string[];
    value: string;
    onChange: (v: any) => void;
}> = ({ label, options, value, onChange }) => (
    <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.chips}>
            {options.map(o => {
                const active = o === value;
                return (
                    <Pressable
                        key={o}
                        onPress={() => onChange(o)}
                        style={[styles.chip, active && styles.chipActive]}
                    >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>{o}</Text>
                    </Pressable>
                );
            })}
        </View>
    </View>
);

const EditAmbassadorProfileScreen = ({ navigation }: Props) => {
    const insets = useSafeAreaInsets();
    const alert = useAlert();
    const rootNav = navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();

    const { data, isLoading, refetch } = useGetAmbassadorProfile();
    const { mutate: updateProfile, isPending } = useUpdateAmbassadorProfile();

    const [form, setForm] = useState<Form>(EMPTY);
    const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
    const loaded = useRef(false);

    const p = data?.profile;

    useEffect(() => {
        if (!p || loaded.current) return;
        loaded.current = true;
        setForm({
            profileType: p.profileType ?? EMPTY.profileType,
            fullName: p.personalInfo?.fullName ?? '',
            gender: p.personalInfo?.gender ?? 'Male',
            dateOfBirth: (p.personalInfo?.dateOfBirth ?? '').slice(0, 10),
            mobileNumber: p.personalInfo?.mobileNumber ?? '',
            whatsAppNumber: p.personalInfo?.whatsAppNumber ?? '',
            aadhaarNumber: p.personalInfo?.aadhaarNumber ?? '',
            panNumber: p.personalInfo?.panNumber ?? '',
            currentOccupation: p.professionalDetails?.currentOccupation ?? '',
            companyName: p.professionalDetails?.companyName ?? '',
            currentAddress: p.addressDetails?.currentAddress ?? '',
            city: p.addressDetails?.city ?? '',
            district: p.addressDetails?.district ?? '',
            state: p.addressDetails?.state ?? '',
            pincode: p.addressDetails?.pincode ?? '',
            areaCoverage: p.addressDetails?.areaCoverage ?? '',
            accountHolderName: p.bankDetails?.accountHolderName ?? '',
            bankName: p.bankDetails?.bankName ?? '',
            accountNumber: p.bankDetails?.accountNumber ?? '',
            ifscCode: p.bankDetails?.ifscCode ?? '',
            upiId: p.bankDetails?.upiId ?? '',
        });
    }, [p]);

    const set =
        <K extends keyof Form>(k: K) =>
        (v: Form[K]) => {
            setForm(f => ({ ...f, [k]: v }));
            if (errors[k]) setErrors(e => ({ ...e, [k]: undefined }));
        };
    const digits = (k: keyof Form) => (v: string) => set(k)(v.replace(/\D/g, '') as any);

    const validate = () => {
        const e: Partial<Record<keyof Form, string>> = {};
        if (!form.fullName.trim()) e.fullName = 'Full name is required';
        if (form.mobileNumber.length !== 10) e.mobileNumber = 'Enter a valid 10-digit number';
        if (form.whatsAppNumber && form.whatsAppNumber.length !== 10)
            e.whatsAppNumber = 'Enter a valid 10-digit number';
        if (form.aadhaarNumber && form.aadhaarNumber.length !== 12)
            e.aadhaarNumber = 'Aadhaar must be 12 digits';
        if (form.panNumber && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(form.panNumber))
            e.panNumber = 'Invalid PAN format';
        if (form.dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(form.dateOfBirth))
            e.dateOfBirth = 'Use YYYY-MM-DD';
        if (form.pincode && form.pincode.length !== 6) e.pincode = 'Pincode must be 6 digits';
        if (form.ifscCode && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(form.ifscCode))
            e.ifscCode = 'Invalid IFSC code';
        setErrors(e);
        return !Object.keys(e).length;
    };

    const handleSave = () => {
        if (!validate()) {
            alert.info('Check Details', 'Please fix the highlighted fields.');
            return;
        }
        const t = (s: string) => s.trim();
        updateProfile(
            {
                profileType: form.profileType,
                personalInfo: {
                    fullName: t(form.fullName),
                    gender: form.gender,
                    dateOfBirth: form.dateOfBirth,
                    mobileNumber: form.mobileNumber,
                    whatsAppNumber: form.whatsAppNumber,
                    aadhaarNumber: form.aadhaarNumber,
                    panNumber: form.panNumber,
                },
                professionalDetails: {
                    currentOccupation: t(form.currentOccupation),
                    companyName: t(form.companyName),
                },
                addressDetails: {
                    currentAddress: t(form.currentAddress),
                    city: t(form.city),
                    district: t(form.district),
                    state: t(form.state),
                    pincode: form.pincode,
                    areaCoverage: t(form.areaCoverage),
                },
                bankDetails: {
                    accountHolderName: t(form.accountHolderName),
                    bankName: t(form.bankName),
                    accountNumber: form.accountNumber,
                    ifscCode: form.ifscCode,
                    upiId: t(form.upiId),
                },
            } as any,
            {
                onSuccess: () => {
                    refetch();
                    alert.info('Profile Updated', 'Your profile has been saved.');
                },
                onError: (error: any) => {
                    console.error('Update failed:', error);
                    alert.info(
                        'Update Failed',
                        error?.message ?? 'Unable to save. Please try again.',
                    );
                },
            },
        );
    };

    const photo: string | undefined = p?.documents?.passportPhoto || undefined;
    const initials = (form.fullName || 'U')
        .trim()
        .split(/\s+/)
        .map(w => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => rootNav?.navigate('Notification')}
            />

            {isLoading && !p ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <KeyboardAvoidingView
                    style={{ flex: 1 }}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <ScrollView
                        keyboardShouldPersistTaps="handled"
                        showsVerticalScrollIndicator={false}
                        contentContainerStyle={{ paddingBottom: insets.bottom + spacing.xxl }}
                    >
                        <View style={styles.hero}>
                            {photo ? (
                                <Image source={{ uri: photo }} style={styles.avatar} />
                            ) : (
                                <View style={[styles.avatar, styles.avatarFallback]}>
                                    <Text style={styles.avatarText}>{initials}</Text>
                                </View>
                            )}
                            <Text style={styles.heroName} numberOfLines={1}>
                                {form.fullName || 'Your name'}
                            </Text>
                            <Text style={styles.heroMeta}>
                                {[p?.ambassadorId, p?.badge].filter(Boolean).join(' • ')}
                            </Text>
                            {p?.applicationStatus === 'approved' && (
                                <View style={styles.verified}>
                                    <BadgeCheck size={14} color={colors.success} />
                                    <Text style={styles.verifiedText}>Approved</Text>
                                </View>
                            )}
                        </View>

                        <Section title="Profile type">
                            <Chips
                                label="I am a"
                                options={PROFILE_TYPES}
                                value={form.profileType}
                                onChange={set('profileType')}
                            />
                        </Section>

                        <Section title="Personal info">
                            <Field
                                label="Full name"
                                value={form.fullName}
                                onChangeText={set('fullName')}
                                autoCapitalize="words"
                                error={errors.fullName}
                            />
                            <Chips
                                label="Gender"
                                options={GENDERS}
                                value={form.gender}
                                onChange={set('gender')}
                            />
                            <Field
                                label="Date of birth"
                                value={form.dateOfBirth}
                                onChangeText={set('dateOfBirth')}
                                placeholder="YYYY-MM-DD"
                                maxLength={10}
                                keyboardType="numbers-and-punctuation"
                                error={errors.dateOfBirth}
                            />
                            <Field
                                label="Mobile number"
                                value={form.mobileNumber}
                                onChangeText={digits('mobileNumber')}
                                keyboardType="number-pad"
                                maxLength={10}
                                error={errors.mobileNumber}
                            />
                            <Field
                                label="WhatsApp number"
                                value={form.whatsAppNumber}
                                onChangeText={digits('whatsAppNumber')}
                                keyboardType="number-pad"
                                maxLength={10}
                                error={errors.whatsAppNumber}
                            />
                            <Field
                                label="Aadhaar number"
                                value={form.aadhaarNumber}
                                onChangeText={digits('aadhaarNumber')}
                                keyboardType="number-pad"
                                maxLength={12}
                                error={errors.aadhaarNumber}
                            />
                            <Field
                                label="PAN number"
                                value={form.panNumber}
                                onChangeText={v => set('panNumber')(v.toUpperCase())}
                                autoCapitalize="characters"
                                maxLength={10}
                                error={errors.panNumber}
                            />
                        </Section>

                        <Section title="Professional details">
                            <Field
                                label="Current occupation"
                                value={form.currentOccupation}
                                onChangeText={set('currentOccupation')}
                                autoCapitalize="words"
                            />
                            <Field
                                label="Company name"
                                value={form.companyName}
                                onChangeText={set('companyName')}
                                autoCapitalize="words"
                            />
                        </Section>

                        <Section title="Address">
                            <Field
                                label="Current address"
                                value={form.currentAddress}
                                onChangeText={set('currentAddress')}
                                multiline
                            />
                            <Field
                                label="City"
                                value={form.city}
                                onChangeText={set('city')}
                                autoCapitalize="words"
                            />
                            <Field
                                label="District"
                                value={form.district}
                                onChangeText={set('district')}
                                autoCapitalize="words"
                            />
                            <Field
                                label="State"
                                value={form.state}
                                onChangeText={set('state')}
                                autoCapitalize="words"
                            />
                            <Field
                                label="Pincode"
                                value={form.pincode}
                                onChangeText={digits('pincode')}
                                keyboardType="number-pad"
                                maxLength={6}
                                error={errors.pincode}
                            />
                            <Field
                                label="Area coverage"
                                value={form.areaCoverage}
                                onChangeText={set('areaCoverage')}
                                autoCapitalize="words"
                            />
                        </Section>

                        <Section title="Bank details">
                            <Field
                                label="Account holder name"
                                value={form.accountHolderName}
                                onChangeText={set('accountHolderName')}
                                autoCapitalize="words"
                            />
                            <Field
                                label="Bank name"
                                value={form.bankName}
                                onChangeText={set('bankName')}
                                autoCapitalize="words"
                            />
                            <Field
                                label="Account number"
                                value={form.accountNumber}
                                onChangeText={digits('accountNumber')}
                                keyboardType="number-pad"
                                maxLength={18}
                            />
                            <Field
                                label="IFSC code"
                                value={form.ifscCode}
                                onChangeText={v => set('ifscCode')(v.toUpperCase())}
                                autoCapitalize="characters"
                                maxLength={11}
                                error={errors.ifscCode}
                            />
                            <Field
                                label="UPI ID"
                                value={form.upiId}
                                onChangeText={set('upiId')}
                                autoCapitalize="none"
                                placeholder="name@bank"
                            />
                        </Section>

                        <Pressable
                            onPress={handleSave}
                            disabled={isPending}
                            style={({ pressed }) => [
                                styles.save,
                                shadows.button,
                                (pressed || isPending) && { backgroundColor: colors.primaryDark },
                            ]}
                        >
                            {isPending ? (
                                <ActivityIndicator color={colors.textOnPrimary} />
                            ) : (
                                <Text style={styles.saveText}>Save Changes</Text>
                            )}
                        </Pressable>
                    </ScrollView>
                </KeyboardAvoidingView>
            )}
        </View>
    );
};

export default EditAmbassadorProfileScreen;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    center: { flex: 1, alignItems: 'center', justifyContent: 'center' },

    hero: {
        alignItems: 'center',
        marginHorizontal: spacing.lg,
        marginTop: spacing.xs,
        paddingVertical: spacing.lg,
        borderRadius: 20,
        backgroundColor: colors.primaryLight,
    },
    avatar: {
        width: 84,
        height: 84,
        borderRadius: 42,
        borderWidth: 3,
        borderColor: '#FFFFFF',
    },
    avatarFallback: { backgroundColor: '#FDE6CC', alignItems: 'center', justifyContent: 'center' },
    avatarText: { fontSize: 28, fontWeight: '700', color: colors.primary },
    heroName: {
        ...typography.h2,
        fontSize: 19,
        fontWeight: '700',
        color: colors.textPrimary,
        marginTop: spacing.sm,
    },
    heroMeta: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
    verified: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: spacing.sm,
        paddingVertical: 3,
        paddingHorizontal: 10,
        borderRadius: radius.pill,
        backgroundColor: '#FFFFFF',
    },
    verifiedText: { fontSize: 11, fontWeight: '700', color: colors.success },

    section: { marginTop: spacing.xl, paddingHorizontal: spacing.lg },
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.textPrimary,
        marginBottom: spacing.sm,
    },
    card: {
        padding: spacing.md,
        gap: spacing.md,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },

    field: { gap: 6 },
    label: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
    input: {
        minHeight: 44,
        paddingHorizontal: spacing.md,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.primarySoft,
        fontSize: 15,
        color: colors.textPrimary,
    },
    inputMulti: { minHeight: 76, paddingTop: spacing.md, textAlignVertical: 'top' },
    inputError: { borderColor: colors.danger },
    error: { fontSize: 11.5, color: colors.danger },

    chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    chip: {
        paddingVertical: 7,
        paddingHorizontal: spacing.md,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
    },
    chipActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
    chipText: { ...typography.caption, fontWeight: '600', color: colors.textSecondary },
    chipTextActive: { color: colors.primary },

    save: {
        height: 48,
        marginHorizontal: spacing.lg,
        marginTop: spacing.xl,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    saveText: { ...typography.button, color: colors.textOnPrimary },
});
