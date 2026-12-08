import React, { useState } from 'react';
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TextInputProps,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DrawerActions } from '@react-navigation/native';
import { NativeBottomTabScreenProps } from '@react-navigation/bottom-tabs/unstable';
import { useQueryClient } from '@tanstack/react-query';
import { launchImageLibrary } from 'react-native-image-picker';
import {
    BadgeCheck,
    Building2,
    Camera,
    Car,
    Check,
    CircleCheck,
    IndianRupee,
    Layers,
    LucideIcon,
    MapPin,
    Upload,
    User,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import DrawerHeader from '@/components/DrawerHeader';
import { useToast } from '@/providers/ToastProvider';
import { useSendPhoneOtp, useVerifyPhoneOtp } from '@/features/auth/auth.hook';
import { useCreateVenue } from '@/features/venue/venue.hook';
import { useUpload } from '@/services/upload/upload.hook';
import { SendPhoneOtpPayload, VerifyPhoneOtpPayload } from '@/services/auth/auth.type';
import { UploadPayload } from '@/services/upload/upload.types';
import {
    AmbassadorAddVenuePayload,
    PaxRate,
    PerPaxPricing,
    PricingModel,
    RentPricing,
    RentRate,
} from '@/services/venue/venue.type';
import { AmbassadorTabParamList } from '@/types/AmbassadorTabParamList';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AmbassadorDrawerParamList } from '@/types/AmbassadorDrawerParamList';
import { RootStackParamList } from '@/types/RootStackParamList';

type AmbassadorListVenueScreenProps = NativeBottomTabScreenProps<
    AmbassadorTabParamList,
    'ListNewVenue'
>;

type Photo = { uri: string; url?: string; uploading: boolean };
type Errors = Record<string, string>;
type Form = AmbassadorAddVenuePayload;

const VENUE_TYPES = [
    'Meeting Hall',
    'Conference Hall',
    'Auditorium',
    'Banquet Hall',
    'Farm House',
    'Hotel',
    'Restaurant',
    'Co-Work Space',
    'Guest House',
    'Training Center',
    'Wedding Venue',
    'Turf & Club',
];

const CAPACITY_OPTIONS = [
    'Up to 10',
    '10-25',
    '25-50',
    '50-100',
    '100-150',
    '150-200',
    '200-300',
    '300-500',
    '500-1000',
    '1000+',
];

const MODELS: { key: PricingModel; label: string }[] = [
    { key: 'onlyRent', label: 'Only Rent' },
    { key: 'rentWithAmenities', label: 'Rent (Included Amenities)' },
    { key: 'perPax', label: 'Per Pax' },
];

const DURATIONS: { key: keyof RentPricing; label: string }[] = [
    { key: 'hourly', label: 'Hourly' },
    { key: 'halfDay', label: 'Half Day (4 Hrs)' },
    { key: 'fullDay', label: 'Full Day (12 Hrs)' },
];

const PAX: { key: keyof PerPaxPricing; label: string }[] = [
    { key: 'withoutFood', label: 'Per Pax without Food' },
    { key: 'breakfastOnly', label: 'Per Pax with Only Breakfast' },
    { key: 'breakfastLunch', label: 'Per Pax with Breakfast+Lunch' },
    { key: 'lunchOnly', label: 'Per Pax with Only Lunch' },
    { key: 'dinnerOnly', label: 'Per Pax with Only Dinner' },
    { key: 'allMeals', label: 'Per Pax with Breakfast+Lunch+Dinner' },
];

const PARKING = ['None', 'Free', 'Limited', 'Paid'] as const;

const PHOTO_SLOTS = [
    {
        key: 'Front / Entrance',
        label: 'Front / Entrance Photo',
        hint: 'Exterior or main entrance view',
        required: true,
    },
    {
        key: 'Main Hall / Space',
        label: 'Main Hall / Space Photo',
        hint: 'Central hall or main function space',
        required: true,
    },
    {
        key: 'Seating Area',
        label: 'Seating Area Photo',
        hint: 'Guest chairs, tables, or stage seating',
        required: true,
    },
    { key: 'Parking', label: 'Parking Area Photo', hint: 'Vehicle parking area', required: false },
    {
        key: 'Facilities',
        label: 'Facilities Photo',
        hint: 'Restrooms, air conditioning, stage, etc.',
        required: false,
    },
    {
        key: 'Outdoor Area',
        label: 'Outdoor Area Photo',
        hint: 'Lawn, garden, terrace or open deck',
        required: false,
    },
    { key: 'Other', label: 'Other Photo', hint: 'Any additional view', required: false },
];

const MIN_PHOTOS = PHOTO_SLOTS.filter(s => s.required).length;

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

const toNum = (v: string) => Number(v.replace(/\D/g, '')) || 0;
const show = (n: number) => (n ? String(n) : '');
const rent = (): RentRate => ({ rate: 0, extraPerHour: 0 });
const pax = (): PaxRate => ({ rate: 0, minPax: 0 });

const createInitialForm = (): Form => ({
    businessName: '',
    description: '',
    venueType: [],
    foodType: 'Both',
    capacity: '',
    areaSqft: 0,
    termsAccepted: false,
    listingSource: 'ambassador',
    onboardingPhase: 5,
    isProvisional: true,
    ownerInfo: {
        fullName: '',
        mobile: '',
        email: '',
        authorisedPerson: { name: '', fullName: '', phone: '', mobile: '', email: '' },
    },
    location: {
        address: '',
        landmark: '',
        state: '',
        city: '',
        area: '',
        pincode: '',
        googleMapLink: '',
        parkingAvailability: 'None',
        parkingDetails: {
            type: 'None',
            carsCapacity: 0,
            twoWheelerCapacity: 0,
            carCharges: 0,
            twoWheelerCharges: 0,
        },
    },
    pricing: {
        selectedPricingModels: [],
        onlyRent: { hourly: rent(), halfDay: rent(), fullDay: rent() },
        rentWithAmenities: { hourly: rent(), halfDay: rent(), fullDay: rent() },
        perPax: {
            withoutFood: pax(),
            breakfastOnly: pax(),
            breakfastLunch: pax(),
            lunchOnly: pax(),
            dinnerOnly: pax(),
            allMeals: pax(),
        },
    },
    images: [],
});

const Section: React.FC<{
    Icon: LucideIcon;
    title: string;
    subtitle: string;
    color: string;
    bg: string;
    children: React.ReactNode;
}> = ({ Icon, title, subtitle, color, bg, children }) => (
    <View style={styles.card}>
        <View style={styles.cardHead}>
            <View style={[styles.cardIcon, { backgroundColor: bg }]}>
                <Icon size={18} color={color} strokeWidth={1.9} />
            </View>
            <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text style={styles.cardTitle}>{title}</Text>
                <Text style={styles.cardSub}>{subtitle}</Text>
            </View>
        </View>
        {children}
    </View>
);

const Field: React.FC<
    TextInputProps & { label: string; error?: string; Icon?: LucideIcon; right?: React.ReactNode }
> = ({ label, error, Icon, right, style, ...props }) => (
    <View style={styles.fieldWrap}>
        <Text style={styles.label}>{label}</Text>
        <View style={[styles.inputBox, !!error && styles.inputError]}>
            {Icon && <Icon size={16} color={colors.textMuted} strokeWidth={2} />}
            <TextInput placeholderTextColor={colors.textMuted} style={styles.input} {...props} />
            {right}
        </View>
        {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
);

const Pill: React.FC<{ label: string; selected: boolean; onPress: () => void }> = ({
    label,
    selected,
    onPress,
}) => (
    <Pressable onPress={onPress} style={[styles.pill, selected && styles.pillOn]}>
        {selected && <Check size={13} color={colors.primaryDark} strokeWidth={3} />}
        <Text style={[styles.pillText, selected && styles.pillTextOn]}>{label}</Text>
    </Pressable>
);

const CheckBox: React.FC<{ on: boolean; invalid?: boolean }> = ({ on, invalid }) => (
    <View style={[styles.check, on && styles.checkOn, invalid && { borderColor: colors.danger }]}>
        {on && <Check size={12} color="#FFFFFF" strokeWidth={3.5} />}
    </View>
);

const Table: React.FC<{
    title: string;
    hint: string;
    heads: [string, string, string];
    rows: { key: string; label: string; a: number; b: number }[];
    error?: string;
    onChange: (key: string, field: 'a' | 'b', value: string) => void;
}> = ({ title, hint, heads, rows, error, onChange }) => (
    <View style={styles.group}>
        <Text style={styles.groupTitle}>{title}</Text>
        <Text style={styles.groupHint}>{hint}</Text>
        <View style={styles.tableHead}>
            <Text style={[styles.th, { flex: 1.3 }]}>{heads[0]}</Text>
            <Text style={[styles.th, { flex: 1 }]}>{heads[1]}</Text>
            <Text style={[styles.th, { flex: 1 }]}>{heads[2]}</Text>
        </View>
        {rows.map(r => (
            <View key={r.key} style={styles.tableRow}>
                <Text style={[styles.td, { flex: 1.3 }]}>{r.label}</Text>
                {(['a', 'b'] as const).map(f => (
                    <TextInput
                        key={f}
                        style={[styles.cell, { flex: 1 }]}
                        keyboardType="numeric"
                        placeholder="0"
                        placeholderTextColor={colors.textMuted}
                        value={show(r[f])}
                        onChangeText={v => onChange(r.key, f, v)}
                    />
                ))}
            </View>
        ))}
        {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
);

const AmbassadorListVenueScreen = ({ navigation }: AmbassadorListVenueScreenProps) => {
    const insets = useSafeAreaInsets();
    const rootNav = navigation
        .getParent<NativeStackNavigationProp<AmbassadorDrawerParamList>>()
        .getParent<NativeStackNavigationProp<RootStackParamList>>();
    const toast = useToast();
    const queryClient = useQueryClient();
    const { mutate: createVenue, isPending: creating } = useCreateVenue();
    const { mutate: upload } = useUpload();
    const { mutate: sendPhoneOtp, isPending: sendingOtp } = useSendPhoneOtp();
    const { mutate: verifyPhoneOtp, isPending: verifyingOtp } = useVerifyPhoneOtp();

    const [form, setForm] = useState<Form>(createInitialForm);
    const [photos, setPhotos] = useState<Record<string, Photo>>({});
    const [errors, setErrors] = useState<Errors>({});
    const [otpSent, setOtpSent] = useState(false);
    const [otp, setOtp] = useState('');
    const [verifiedPhone, setVerifiedPhone] = useState('');

    const { ownerInfo, location, pricing } = form;
    const models = pricing.selectedPricingModels;
    const phoneVerified = !!verifiedPhone && verifiedPhone === ownerInfo.mobile;
    const uploadedRequired = PHOTO_SLOTS.filter(s => s.required && photos[s.key]?.url).length;
    const anyUploading = Object.values(photos).some(p => p.uploading);

    const clear = (...keys: string[]) =>
        setErrors(p => {
            const n = { ...p };
            keys.forEach(k => delete n[k]);
            return n;
        });

    const setOwner = (patch: Partial<Form['ownerInfo']>) =>
        setForm(p => ({ ...p, ownerInfo: { ...p.ownerInfo, ...patch } }));
    const setLoc = (patch: Partial<Form['location']>) =>
        setForm(p => ({ ...p, location: { ...p.location, ...patch } }));
    const setParking = (patch: Partial<Form['location']['parkingDetails']>) =>
        setForm(p => ({
            ...p,
            location: { ...p.location, parkingDetails: { ...p.location.parkingDetails, ...patch } },
        }));

    const handleSendOtp = () => {
        if (!/^[6-9]\d{9}$/.test(ownerInfo.mobile)) {
            setErrors(p => ({ ...p, mobile: 'Enter a valid 10-digit mobile number' }));
            return;
        }
        const data: SendPhoneOtpPayload = { name: ownerInfo.fullName, phone: ownerInfo.mobile };
        sendPhoneOtp(data, {
            onSuccess: () => {
                setOtpSent(true);
                setOtp('');
                toast.success('Otp sent successfully.', 'Otp Send');
            },
            onError: error => toast.error(error?.message || 'Failed to send otp.', 'Otp failed'),
        });
    };

    const handleVerifyOtp = () => {
        const data: VerifyPhoneOtpPayload = { phone: ownerInfo.mobile, otp };
        verifyPhoneOtp(data, {
            onSuccess: res => {
                setVerifiedPhone(ownerInfo.mobile);
                setOtpSent(false);
                clear('mobile');
                toast.success(res?.message || 'Phone verified successfully.', 'Phone verified');
            },
            onError: error =>
                toast.error(error?.message || 'Phone verification failed.', 'Verification failed'),
        });
    };

    const pickPhoto = async (slot: string) => {
        const r = await launchImageLibrary({ mediaType: 'photo', selectionLimit: 1, quality: 0.6 });
        const asset = r.assets?.[0];
        if (r.didCancel || !asset?.uri) return;

        setPhotos(p => ({ ...p, [slot]: { uri: asset.uri!, uploading: true } }));
        clear(slot);

        const data = {
            file: {
                uri: asset.uri,
                name: asset.fileName || `${Date.now()}.jpg`,
                type: asset.type || 'image/jpeg',
            },
            folder: 'venues',
        } as unknown as UploadPayload;

        upload(data, {
            onSuccess: res => {
                setPhotos(p => ({
                    ...p,
                    [slot]: { uri: asset.uri!, url: res.url, uploading: false },
                }));
                toast.success('File upload successfully.', 'Upload successfull');
            },
            onError: error => {
                setPhotos(p => {
                    const n = { ...p };
                    delete n[slot];
                    return n;
                });
                toast.error(error?.message || 'Something went wrong', 'Upload failed');
            },
        });
    };

    const toggleModel = (m: PricingModel) => {
        setForm(p => ({
            ...p,
            pricing: {
                ...p.pricing,
                selectedPricingModels: models.includes(m)
                    ? models.filter(x => x !== m)
                    : [...models, m],
            },
        }));
        clear('models', m);
    };

    const setRent = (
        model: 'onlyRent' | 'rentWithAmenities',
        key: string,
        field: 'a' | 'b',
        v: string,
    ) => {
        const d = key as keyof RentPricing;
        const f: keyof RentRate = field === 'a' ? 'rate' : 'extraPerHour';
        setForm(p => ({
            ...p,
            pricing: {
                ...p.pricing,
                [model]: { ...p.pricing[model], [d]: { ...p.pricing[model][d], [f]: toNum(v) } },
            },
        }));
        clear(model);
    };

    const setPax = (key: string, field: 'a' | 'b', v: string) => {
        const k = key as keyof PerPaxPricing;
        const f: keyof PaxRate = field === 'a' ? 'rate' : 'minPax';
        setForm(p => ({
            ...p,
            pricing: {
                ...p.pricing,
                perPax: { ...p.pricing.perPax, [k]: { ...p.pricing.perPax[k], [f]: toNum(v) } },
            },
        }));
        clear('perPax');
    };

    const validate = () => {
        const e: Errors = {};
        if (!form.businessName.trim()) e.businessName = 'Enter the venue name';
        if (!ownerInfo.fullName.trim()) e.fullName = 'Enter the authorized person name';
        if (!/^[6-9]\d{9}$/.test(ownerInfo.mobile))
            e.mobile = 'Enter a valid 10-digit mobile number';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerInfo.email.trim()))
            e.email = 'Enter a valid email address';
        if (!location.address.trim()) e.address = 'Enter the venue address';
        if (!location.state.trim()) e.state = 'Enter the state';
        if (!location.city.trim()) e.city = 'Enter the city';
        if (location.pincode && !/^\d{6}$/.test(location.pincode))
            e.pincode = 'Enter a valid 6-digit pincode';
        if (!form.venueType.length) e.venueType = 'Select at least one category';
        if (!form.capacity) e.capacity = 'Select the venue capacity';
        if (form.areaSqft <= 0) e.areaSqft = 'Enter the total area';
        if (!models.length) e.models = 'Select at least one pricing model';
        if (models.includes('onlyRent') && !Object.values(pricing.onlyRent).some(r => r.rate > 0))
            e.onlyRent = 'Add at least one rate';
        if (
            models.includes('rentWithAmenities') &&
            !Object.values(pricing.rentWithAmenities).some(r => r.rate > 0)
        )
            e.rentWithAmenities = 'Add at least one rate';
        if (models.includes('perPax') && !Object.values(pricing.perPax).some(r => r.rate > 0))
            e.perPax = 'Add a rate for at least one package';
        PHOTO_SLOTS.forEach(s => {
            if (s.required && !photos[s.key]?.url) e[s.key] = 'Required';
        });
        if (!form.termsAccepted) e.terms = 'Please accept the declaration';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = () => {
        if (anyUploading) {
            toast.error('Please wait for photos to finish uploading.', 'Upload in progress');
            return;
        }
        if (!validate()) {
            toast.error('Please fix the highlighted fields.', 'Incomplete form');
            return;
        }

        const images = PHOTO_SLOTS.filter(s => photos[s.key]?.url).map((s, i) => ({
            url: photos[s.key].url as string,
            category: s.key,
            isFeatured: i === 0,
        }));

        const payload: Form = {
            ...form,
            images,
            ownerInfo: {
                ...ownerInfo,
                authorisedPerson: {
                    name: ownerInfo.fullName,
                    fullName: ownerInfo.fullName,
                    phone: ownerInfo.mobile,
                    mobile: ownerInfo.mobile,
                    email: ownerInfo.email,
                },
            },
        };

        createVenue(payload, {
            onSuccess: () => {
                toast.success('Your venue has been submitted for review.', 'Venue submitted');
                queryClient.invalidateQueries({ queryKey: ['getAmbassadorVenues'] });
                setForm(createInitialForm());
                setPhotos({});
                setErrors({});
                setOtp('');
                setOtpSent(false);
                setVerifiedPhone('');
                navigation.navigate('MyListedVenue');
            },
            onError: error =>
                toast.error(error?.message || 'Could not submit this venue.', 'Submission failed'),
        });
    };

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => rootNav.navigate('Notification')}
            />

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                        paddingHorizontal: spacing.lg,
                        paddingBottom: insets.bottom + spacing.xl,
                    }}
                >
                    <Text style={styles.title}>List New Venue</Text>
                    <Text style={styles.subtitle}>Venue acquisition & ambassador portal</Text>

                    <View style={styles.hero}>
                        <Text style={styles.heroTitle}>Venue Onboarding Process</Text>
                        <Text style={styles.heroSub}>
                            Find the venue → capture basic details → upload photos → submit to
                            RentalMeet.
                        </Text>
                        {[
                            'Ambassador lists venue & provisional submit',
                            'Owner logs in to complete profile & KYC',
                            'RentalMeet reviews & activates booking',
                        ].map((t, i) => (
                            <View key={t} style={styles.heroStep}>
                                <View style={styles.heroDot}>
                                    <Text style={styles.heroDotText}>{i + 1}</Text>
                                </View>
                                <Text style={styles.heroStepText}>{t}</Text>
                            </View>
                        ))}
                    </View>

                    <Section
                        Icon={Building2}
                        title="1. Venue & Authorized Person"
                        subtitle="Core contact information to set up the owner account"
                        color={colors.primary}
                        bg="#FDE6CC"
                    >
                        <Field
                            label="Venue name *"
                            placeholder="Ex. Grand Crystal Banquet / Royal Palace Hotel"
                            Icon={Building2}
                            autoCapitalize="words"
                            value={form.businessName}
                            error={errors.businessName}
                            onChangeText={v => {
                                setForm(p => ({ ...p, businessName: v }));
                                clear('businessName');
                            }}
                        />
                        <Field
                            label="Name (Authorized Person) *"
                            placeholder="Ex. Rajesh Kumar (Owner / Manager)"
                            Icon={User}
                            autoCapitalize="words"
                            value={ownerInfo.fullName}
                            error={errors.fullName}
                            onChangeText={v => {
                                setOwner({ fullName: v });
                                clear('fullName');
                            }}
                        />
                        <Field
                            label="Venue mobile no. *"
                            placeholder="10-digit mobile number"
                            keyboardType="phone-pad"
                            maxLength={10}
                            value={ownerInfo.mobile}
                            error={errors.mobile}
                            right={
                                phoneVerified ? (
                                    <BadgeCheck
                                        size={18}
                                        color={colors.success}
                                        strokeWidth={2.2}
                                    />
                                ) : (
                                    <Pressable
                                        onPress={handleSendOtp}
                                        disabled={sendingOtp}
                                        hitSlop={8}
                                    >
                                        {sendingOtp ? (
                                            <ActivityIndicator
                                                size="small"
                                                color={colors.primary}
                                            />
                                        ) : (
                                            <Text style={styles.link}>
                                                {otpSent ? 'Resend' : 'Send OTP'}
                                            </Text>
                                        )}
                                    </Pressable>
                                )
                            }
                            onChangeText={v => {
                                setOwner({ mobile: v.replace(/\D/g, '').slice(0, 10) });
                                setVerifiedPhone('');
                                setOtpSent(false);
                                clear('mobile');
                            }}
                        />
                        {otpSent && !phoneVerified && (
                            <View style={styles.otpRow}>
                                <TextInput
                                    style={styles.otpInput}
                                    value={otp}
                                    keyboardType="number-pad"
                                    maxLength={6}
                                    placeholder="Enter OTP"
                                    placeholderTextColor={colors.textMuted}
                                    onChangeText={v => setOtp(v.replace(/\D/g, ''))}
                                />
                                <Pressable
                                    onPress={handleVerifyOtp}
                                    disabled={verifyingOtp || otp.length < 4}
                                    style={[
                                        styles.verifyBtn,
                                        (verifyingOtp || otp.length < 4) && { opacity: 0.6 },
                                    ]}
                                >
                                    {verifyingOtp ? (
                                        <ActivityIndicator size="small" color="#FFFFFF" />
                                    ) : (
                                        <Text style={styles.verifyText}>Verify</Text>
                                    )}
                                </Pressable>
                            </View>
                        )}
                        {phoneVerified && (
                            <Text style={styles.verified}>Mobile number verified</Text>
                        )}
                        {!phoneVerified && !otpSent && (
                            <Text style={styles.hint}>Verify via OTP recommended</Text>
                        )}
                        <View style={{ height: spacing.sm }} />
                        <Field
                            label="Venue email *"
                            placeholder="contact@venue.com"
                            keyboardType="email-address"
                            autoCapitalize="none"
                            value={ownerInfo.email}
                            error={errors.email}
                            onChangeText={v => {
                                setOwner({ email: v });
                                clear('email');
                            }}
                        />
                        <View style={styles.fieldWrap}>
                            <Text style={styles.label}>About venue / description (optional)</Text>
                            <TextInput
                                style={styles.textArea}
                                value={form.description}
                                multiline
                                textAlignVertical="top"
                                maxLength={1000}
                                placeholder="Brief description about the venue, facilities, suitable events..."
                                placeholderTextColor={colors.textMuted}
                                onChangeText={v => setForm(p => ({ ...p, description: v }))}
                            />
                            <Text style={styles.hint}>
                                If left blank, a professional description will be generated
                                automatically.
                            </Text>
                        </View>
                    </Section>

                    <Section
                        Icon={MapPin}
                        title="2. Venue Address & Location"
                        subtitle="Address details of the venue"
                        color="#2F7D32"
                        bg="#DDF0DE"
                    >
                        <Field
                            label="Venue address *"
                            placeholder="Ex. Plot No. 45, Near Airport Road, MP Nagar Zone 2..."
                            multiline
                            value={location.address}
                            error={errors.address}
                            onChangeText={v => {
                                setLoc({ address: v });
                                clear('address');
                            }}
                        />
                        <View style={styles.twoCol}>
                            <View style={{ flex: 1 }}>
                                <Field
                                    label="State *"
                                    placeholder="Select state"
                                    autoCapitalize="words"
                                    value={location.state}
                                    error={errors.state}
                                    onChangeText={v => {
                                        setLoc({ state: v });
                                        clear('state');
                                    }}
                                />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Field
                                    label="City *"
                                    placeholder="Select city"
                                    autoCapitalize="words"
                                    value={location.city}
                                    error={errors.city}
                                    onChangeText={v => {
                                        setLoc({ city: v });
                                        clear('city');
                                    }}
                                />
                            </View>
                        </View>
                        <Field
                            label="Location / area (optional)"
                            placeholder="Ex. MP Nagar Zone 2, Civil Lines..."
                            value={location.area}
                            onChangeText={v => setLoc({ area: v })}
                        />
                        <Field
                            label="Landmark (optional)"
                            placeholder="Nearby landmark"
                            value={location.landmark}
                            onChangeText={v => setLoc({ landmark: v })}
                        />
                        <View style={styles.twoCol}>
                            <View style={{ flex: 1 }}>
                                <Field
                                    label="Pincode (optional)"
                                    placeholder="e.g. 462011"
                                    keyboardType="number-pad"
                                    maxLength={6}
                                    value={location.pincode}
                                    error={errors.pincode}
                                    onChangeText={v => {
                                        setLoc({ pincode: v.replace(/\D/g, '').slice(0, 6) });
                                        clear('pincode');
                                    }}
                                />
                            </View>
                            <View style={{ flex: 1 }}>
                                <Field
                                    label="Google Maps link"
                                    placeholder="https://maps..."
                                    autoCapitalize="none"
                                    value={location.googleMapLink}
                                    onChangeText={v => setLoc({ googleMapLink: v })}
                                />
                            </View>
                        </View>
                    </Section>

                    <Section
                        Icon={Layers}
                        title="3. Category, Food & Space"
                        subtitle="Categories, food allowance, capacity and total area"
                        color="#5B3FC4"
                        bg="#E4DDF8"
                    >
                        <Text style={styles.label}>
                            Venue category * ({form.venueType.length} selected)
                        </Text>
                        <View style={styles.wrap}>
                            {VENUE_TYPES.map(t => (
                                <Pill
                                    key={t}
                                    label={t}
                                    selected={form.venueType.includes(t)}
                                    onPress={() => {
                                        setForm(p => ({
                                            ...p,
                                            venueType: p.venueType.includes(t)
                                                ? p.venueType.filter(x => x !== t)
                                                : [...p.venueType, t],
                                        }));
                                        clear('venueType');
                                    }}
                                />
                            ))}
                        </View>
                        {!!errors.venueType && <Text style={styles.error}>{errors.venueType}</Text>}

                        <Text style={styles.label}>Food type allowed *</Text>
                        <View style={styles.wrap}>
                            {(['Veg', 'Non Veg', 'Both'] as const).map(f => (
                                <Pill
                                    key={f}
                                    label={f}
                                    selected={form.foodType === f}
                                    onPress={() => setForm(p => ({ ...p, foodType: f }))}
                                />
                            ))}
                        </View>

                        <Text style={styles.label}>Venue capacity (pax) *</Text>
                        <View style={styles.wrap}>
                            {CAPACITY_OPTIONS.map(c => (
                                <Pill
                                    key={c}
                                    label={c}
                                    selected={form.capacity === c}
                                    onPress={() => {
                                        setForm(p => ({ ...p, capacity: c }));
                                        clear('capacity');
                                    }}
                                />
                            ))}
                        </View>
                        {!!errors.capacity && <Text style={styles.error}>{errors.capacity}</Text>}

                        <Field
                            label="Total area (in sq.ft.) *"
                            placeholder="Ex. 3500"
                            keyboardType="numeric"
                            value={show(form.areaSqft)}
                            error={errors.areaSqft}
                            onChangeText={v => {
                                setForm(p => ({ ...p, areaSqft: toNum(v) }));
                                clear('areaSqft');
                            }}
                        />
                    </Section>

                    <Section
                        Icon={IndianRupee}
                        title="4. Pricing Model"
                        subtitle="Select minimum 1 model (Only Rent, Rent with Amenities, or Per Pax)"
                        color={colors.primary}
                        bg="#FDE6CC"
                    >
                        <Text style={styles.label}>Select applicable pricing models *</Text>
                        <View style={styles.modelCol}>
                            {MODELS.map(m => {
                                const on = models.includes(m.key);
                                return (
                                    <Pressable
                                        key={m.key}
                                        onPress={() => toggleModel(m.key)}
                                        style={[styles.model, on && styles.modelOn]}
                                    >
                                        <Text
                                            style={[
                                                styles.modelText,
                                                on && { color: colors.primaryDark },
                                            ]}
                                        >
                                            {m.label}
                                        </Text>
                                        <CheckBox on={on} />
                                    </Pressable>
                                );
                            })}
                        </View>
                        {!!errors.models && <Text style={styles.error}>{errors.models}</Text>}

                        {models.includes('onlyRent') && (
                            <Table
                                title="ONLY RENT"
                                hint="Rental rates without additional services"
                                heads={['Duration', 'Rate (₹)', 'Extra / hr (₹)']}
                                rows={DURATIONS.map(d => ({
                                    key: d.key,
                                    label: d.label,
                                    a: pricing.onlyRent[d.key].rate,
                                    b: pricing.onlyRent[d.key].extraPerHour,
                                }))}
                                error={errors.onlyRent}
                                onChange={(k, f, v) => setRent('onlyRent', k, f, v)}
                            />
                        )}
                        {models.includes('rentWithAmenities') && (
                            <Table
                                title="RENT (INCLUDED AMENITIES)"
                                hint="Rates with core amenities included"
                                heads={['Duration', 'Rate (₹)', 'Extra / hr (₹)']}
                                rows={DURATIONS.map(d => ({
                                    key: d.key,
                                    label: d.label,
                                    a: pricing.rentWithAmenities[d.key].rate,
                                    b: pricing.rentWithAmenities[d.key].extraPerHour,
                                }))}
                                error={errors.rentWithAmenities}
                                onChange={(k, f, v) => setRent('rentWithAmenities', k, f, v)}
                            />
                        )}
                        {models.includes('perPax') && (
                            <Table
                                title="PER PAX (PER PERSON)"
                                hint="Rates per person according to catering choice"
                                heads={['Package', 'Rate (₹)', 'Min. pax']}
                                rows={PAX.map(p => ({
                                    key: p.key,
                                    label: p.label,
                                    a: pricing.perPax[p.key].rate,
                                    b: pricing.perPax[p.key].minPax,
                                }))}
                                error={errors.perPax}
                                onChange={setPax}
                            />
                        )}
                    </Section>

                    <Section
                        Icon={Car}
                        title="5. Parking Details"
                        subtitle="Parking availability and capacity (paid charges are payable at the venue)"
                        color="#1F62B8"
                        bg="#DCE9F9"
                    >
                        <Text style={styles.label}>Parking type *</Text>
                        <View style={styles.wrap}>
                            {PARKING.map(t => (
                                <Pill
                                    key={t}
                                    label={t === 'None' ? 'None (No Parking)' : t}
                                    selected={location.parkingAvailability === t}
                                    onPress={() => {
                                        setLoc({ parkingAvailability: t });
                                        setParking({ type: t });
                                    }}
                                />
                            ))}
                        </View>
                        {location.parkingAvailability !== 'None' && (
                            <>
                                <View style={styles.twoCol}>
                                    <View style={{ flex: 1 }}>
                                        <Field
                                            label="Car spaces"
                                            placeholder="0"
                                            keyboardType="numeric"
                                            value={show(location.parkingDetails.carsCapacity)}
                                            onChangeText={v =>
                                                setParking({ carsCapacity: toNum(v) })
                                            }
                                        />
                                    </View>
                                    <View style={{ flex: 1 }}>
                                        <Field
                                            label="Two-wheeler spaces"
                                            placeholder="0"
                                            keyboardType="numeric"
                                            value={show(location.parkingDetails.twoWheelerCapacity)}
                                            onChangeText={v =>
                                                setParking({ twoWheelerCapacity: toNum(v) })
                                            }
                                        />
                                    </View>
                                </View>
                                {location.parkingAvailability === 'Paid' && (
                                    <View style={styles.twoCol}>
                                        <View style={{ flex: 1 }}>
                                            <Field
                                                label="Car charges (₹)"
                                                placeholder="0"
                                                keyboardType="numeric"
                                                value={show(location.parkingDetails.carCharges)}
                                                onChangeText={v =>
                                                    setParking({ carCharges: toNum(v) })
                                                }
                                            />
                                        </View>
                                        <View style={{ flex: 1 }}>
                                            <Field
                                                label="Two-wheeler (₹)"
                                                placeholder="0"
                                                keyboardType="numeric"
                                                value={show(
                                                    location.parkingDetails.twoWheelerCharges,
                                                )}
                                                onChangeText={v =>
                                                    setParking({ twoWheelerCharges: toNum(v) })
                                                }
                                            />
                                        </View>
                                    </View>
                                )}
                            </>
                        )}
                    </Section>

                    <Section
                        Icon={Camera}
                        title="6. Venue Photos Upload"
                        subtitle={`Minimum ${MIN_PHOTOS} photos required: Front, Main Hall and Seating Area (*)`}
                        color="#B4236B"
                        bg="#F9DDEC"
                    >
                        <View style={styles.counter}>
                            <Text style={styles.counterText}>
                                {uploadedRequired} / {MIN_PHOTOS} minimum photos
                            </Text>
                        </View>
                        {PHOTO_SLOTS.map(s => {
                            const photo = photos[s.key];
                            return (
                                <Pressable
                                    key={s.key}
                                    onPress={() => void pickPhoto(s.key)}
                                    disabled={photo?.uploading}
                                    style={[
                                        styles.photoRow,
                                        !!errors[s.key] && { borderColor: colors.danger },
                                    ]}
                                >
                                    {photo ? (
                                        <Image source={{ uri: photo.uri }} style={styles.photo} />
                                    ) : (
                                        <View style={[styles.photo, styles.photoEmpty]}>
                                            <Upload
                                                size={20}
                                                color={colors.primary}
                                                strokeWidth={1.8}
                                            />
                                        </View>
                                    )}
                                    {photo?.uploading && (
                                        <View style={styles.photoLoader}>
                                            <ActivityIndicator size="small" color="#FFFFFF" />
                                        </View>
                                    )}
                                    <View style={{ flex: 1, marginLeft: spacing.md }}>
                                        <View style={styles.row}>
                                            <Text style={styles.photoTitle} numberOfLines={1}>
                                                {s.label}
                                                {s.required ? ' *' : ''}
                                            </Text>
                                            {s.required && (
                                                <View style={styles.reqChip}>
                                                    <Text style={styles.reqText}>REQUIRED</Text>
                                                </View>
                                            )}
                                        </View>
                                        <Text style={styles.photoHint} numberOfLines={1}>
                                            {photo?.url
                                                ? 'Uploaded · tap to change'
                                                : photo?.uploading
                                                ? 'Uploading...'
                                                : s.hint}
                                        </Text>
                                    </View>
                                    {photo?.url && (
                                        <CircleCheck
                                            size={20}
                                            color={colors.success}
                                            strokeWidth={2}
                                        />
                                    )}
                                </Pressable>
                            );
                        })}
                    </Section>

                    <View style={styles.card}>
                        <Pressable
                            style={styles.terms}
                            onPress={() => {
                                setForm(p => ({ ...p, termsAccepted: !p.termsAccepted }));
                                clear('terms');
                            }}
                        >
                            <CheckBox on={form.termsAccepted} invalid={!!errors.terms} />
                            <Text style={styles.termsText}>
                                <Text style={{ fontWeight: '700', color: colors.textPrimary }}>
                                    Terms & Declaration Certification:{' '}
                                </Text>
                                I certify that I have personally visited or communicated with the
                                authorized person of this venue and captured authentic details.
                                Submitting this form provisionally creates the venue listing and
                                sends onboarding credentials to the venue owner for complete profile
                                setup.
                            </Text>
                        </Pressable>
                        {!!errors.terms && <Text style={styles.error}>{errors.terms}</Text>}

                        <Pressable
                            onPress={handleSubmit}
                            disabled={creating}
                            style={({ pressed }) => [
                                styles.submit,
                                pressed && { backgroundColor: colors.primaryDark },
                                creating && { opacity: 0.7 },
                            ]}
                        >
                            {creating ? (
                                <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                                <>
                                    <CircleCheck size={18} color="#FFFFFF" strokeWidth={2.4} />
                                    <Text style={styles.submitText}>PROVISIONAL SUBMIT</Text>
                                </>
                            )}
                        </Pressable>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
};

export default AmbassadorListVenueScreen;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },

    title: {
        ...typography.h2,
        fontSize: 20,
        fontWeight: '700',
        color: colors.textPrimary,
        marginTop: spacing.sm,
    },
    subtitle: { ...typography.body, fontSize: 13, color: colors.textSecondary, marginTop: 2 },

    hero: {
        marginTop: spacing.md,
        padding: spacing.md,
        borderRadius: 20,
        backgroundColor: colors.primaryLight,
    },
    heroTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },
    heroSub: {
        ...typography.caption,
        fontSize: 12,
        color: colors.textSecondary,
        marginTop: 3,
        marginBottom: spacing.sm,
    },
    heroStep: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 6 },
    heroDot: {
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    heroDotText: { fontSize: 11, fontWeight: '700', color: colors.textOnPrimary },
    heroStepText: { flex: 1, fontSize: 12, color: colors.textPrimary },

    card: {
        marginTop: spacing.md,
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    cardHead: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
    cardIcon: {
        width: 38,
        height: 38,
        borderRadius: 19,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    cardSub: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 1 },

    fieldWrap: { marginBottom: spacing.md },
    label: { fontSize: 12.5, fontWeight: '600', color: colors.textSecondary, marginBottom: 6 },
    inputBox: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingHorizontal: spacing.md,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
    },
    inputError: { borderColor: colors.danger },
    input: { flex: 1, paddingVertical: 11, fontSize: 14, color: colors.textPrimary },
    textArea: {
        minHeight: 90,
        padding: spacing.md,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
        fontSize: 14,
        color: colors.textPrimary,
    },
    error: {
        ...typography.caption,
        fontSize: 11.5,
        fontWeight: '600',
        color: colors.danger,
        marginTop: 4,
        marginBottom: spacing.sm,
    },
    hint: { ...typography.caption, fontSize: 11, color: colors.textMuted, marginTop: 2 },
    link: { fontSize: 13, fontWeight: '700', color: colors.primary },
    verified: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.success,
        marginTop: -spacing.xs,
        marginBottom: spacing.xs,
    },

    otpRow: {
        flexDirection: 'row',
        gap: spacing.sm,
        marginTop: -spacing.xs,
        marginBottom: spacing.sm,
    },
    otpInput: {
        flex: 1,
        paddingHorizontal: spacing.md,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
        fontSize: 14,
        color: colors.textPrimary,
    },
    verifyBtn: {
        minWidth: 84,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: radius.md,
        backgroundColor: colors.primary,
    },
    verifyText: { fontSize: 13, fontWeight: '700', color: colors.textOnPrimary },

    twoCol: { flexDirection: 'row', gap: spacing.sm },

    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.md },
    pill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingVertical: 7,
        paddingHorizontal: 12,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
    },
    pillOn: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
    pillText: { fontSize: 12.5, fontWeight: '500', color: colors.textSecondary },
    pillTextOn: { fontWeight: '700', color: colors.primaryDark },

    check: {
        width: 20,
        height: 20,
        borderRadius: 6,
        borderWidth: 1.5,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
    },
    checkOn: { borderColor: colors.primary, backgroundColor: colors.primary },

    modelCol: { gap: spacing.sm, marginBottom: spacing.md },
    model: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: spacing.md,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
    },
    modelOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
    modelText: { fontSize: 13.5, fontWeight: '700', color: colors.textPrimary },

    group: {
        marginBottom: spacing.md,
        padding: spacing.md,
        borderRadius: radius.md,
        backgroundColor: colors.primarySoft,
    },
    groupTitle: { fontSize: 13, fontWeight: '700', color: colors.textPrimary },
    groupHint: {
        ...typography.caption,
        fontSize: 11,
        color: colors.textMuted,
        marginBottom: spacing.sm,
    },
    tableHead: {
        flexDirection: 'row',
        gap: spacing.sm,
        paddingBottom: 6,
        borderBottomWidth: 1,
        borderBottomColor: colors.divider,
    },
    th: { fontSize: 10.5, fontWeight: '700', color: colors.textSecondary },
    tableRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 6 },
    td: { fontSize: 11.5, fontWeight: '500', color: colors.textPrimary },
    cell: {
        paddingVertical: 7,
        paddingHorizontal: 8,
        borderRadius: radius.sm,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: '#FFFFFF',
        fontSize: 13,
        color: colors.textPrimary,
    },

    counter: {
        alignSelf: 'flex-start',
        paddingVertical: 3,
        paddingHorizontal: 10,
        marginBottom: spacing.sm,
        borderRadius: radius.pill,
        backgroundColor: '#FBEBC8',
    },
    counterText: { fontSize: 11.5, fontWeight: '700', color: '#B7791F' },
    photoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.sm,
        marginBottom: spacing.sm,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
    },
    photo: { width: 54, height: 54, borderRadius: radius.md },
    photoEmpty: {
        backgroundColor: colors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    photoLoader: {
        position: 'absolute',
        left: spacing.sm,
        width: 54,
        height: 54,
        borderRadius: radius.md,
        backgroundColor: 'rgba(0,0,0,0.45)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    photoTitle: { flexShrink: 1, fontSize: 13.5, fontWeight: '600', color: colors.textPrimary },
    photoHint: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 2 },
    reqChip: {
        paddingVertical: 1,
        paddingHorizontal: 6,
        borderRadius: radius.pill,
        backgroundColor: '#FBEBC8',
    },
    reqText: { fontSize: 9, fontWeight: '700', color: '#B7791F' },

    terms: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
    termsText: { flex: 1, ...typography.caption, fontSize: 11.5, color: colors.textSecondary },
    submit: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        height: 48,
        marginTop: spacing.md,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
    },
    submitText: {
        ...typography.button,
        fontSize: 14,
        letterSpacing: 0.5,
        color: colors.textOnPrimary,
    },
});
