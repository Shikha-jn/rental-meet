import React, { useRef, useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DrawerScreenProps } from '@react-navigation/drawer';
import { DrawerActions } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { colors, radius, shadows, spacing, typography } from '@/theme';
import { VenueDrawerParamList } from '@/types/VenueDrawerParamList';
import { RootStackParamList } from '@/types/RootStackParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { useAlert } from '@/providers/AlertProvider';
import { useGetMe } from '@/features/profile/profile.hook';
import { useCreateVenue } from '../venue.hook';
import { Errors, setIn } from '../components/VenueFormUI';
import BasicInfoStep, { validate as vBasic } from '../components/Step1BasicInfo';
import LocationStep, { validate as vLocation } from '../components/Step2Location';
import AmenitiesStep from '../components/Step3Amenities';
import CateringStep from '../components/Step4Catering';
import FacilitiesStep from '../components/Step5Facilities';
import PricingStep, { validate as vPricing } from '../components/Step6Pricing';
import PhotosStep, { validate as vPhotos } from '../components/Step7Photo';
import SocialStep from '../components/Step8Social';
import DocumentsStep, { validate as vDocs } from '../components/Step9Document';
import RulesStep, { PRESETS, validate as vRules } from '../components/Step10Rules';

type Props = DrawerScreenProps<VenueDrawerParamList, 'AddVenue'>;

const none = (): Errors => ({});
const STEPS = [
    { title: 'Basic Information', Comp: BasicInfoStep, validate: vBasic },
    { title: 'Address & Location', Comp: LocationStep, validate: vLocation },
    { title: 'Amenities', Comp: AmenitiesStep, validate: none },
    { title: 'Catering', Comp: CateringStep, validate: none },
    { title: 'Additional Facilities', Comp: FacilitiesStep, validate: none },
    { title: 'Pricing & Taxes', Comp: PricingStep, validate: vPricing },
    { title: 'Photos', Comp: PhotosStep, validate: vPhotos },
    { title: 'Social Pages', Comp: SocialStep, validate: none },
    { title: 'Documents & Bank', Comp: DocumentsStep, validate: vDocs },
    { title: 'Rules & Terms', Comp: RulesStep, validate: vRules },
];

const slot = () => ({ rate: 0, extraPerHour: 0 });
const slots = () => ({ hourly: slot(), halfDay: slot(), fullDay: slot() });
const wk = () => ({ weekday: 0, weekend: 0 });
const pax = () => ({ rate: 0, minPax: 1 });
const charge = () => ({ available: false, type: 'Included', charges: 0 });

const initialForm = () => ({
    businessName: '',
    venueType: [],
    venueTypeIds: [],
    foodType: 'Veg',
    description: '',
    capacity: '',
    areaSqft: 0,
    yearEstablished: '',
    floor: '',
    seatingArrangements: [],
    location: {
        address: '',
        landmark: '',
        state: '',
        city: '',
        village: '',
        area: '',
        pincode: '',
        googleMapLink: '',
        parkingDetails: {
            type: 'None',
            carsCapacity: 0,
            twoWheelerCapacity: 0,
            carCharges: 0,
            twoWheelerCharges: 0,
        },
        nearestBusAuto: '',
        nearestMetroTrain: '',
    },
    amenities: {
        basic: [],
        beverages: [],
        refreshmentFood: [],
        lunchThalis: [],
        kitchenAccess: charge(),
        diningArea: charge(),
        additional: { name: '', ...charge() },
    },
    cateringFacility: {
        available: false,
        outsideCateringAllowed: true,
        beverages: [],
        breakfast: [],
        lunchDinner: [],
    },
    servicesAvailable: [],
    additionalFacilities: [],
    pricing: {
        enabledOptions: { perHour: false, halfDay: false, fullDay: false },
        perHour: wk(),
        halfDay: wk(),
        fullDay: wk(),
        extraHourRate: wk(),
        selectedPricingModels: [],
        onlyRent: slots(),
        rentWithAmenities: slots(),
        perPax: {
            withoutFood: pax(),
            breakfastOnly: pax(),
            breakfastLunch: pax(),
            lunchOnly: pax(),
            dinnerOnly: pax(),
            allMeals: pax(),
        },
        customPricing: { name: '', ...slots(), packages: [] },
    },
    availability: {
        openingTime: '09:00',
        closingTime: '22:00',
        onlineBookingSchedule: { enabled: false, openingTime: '06:00', closingTime: '22:00' },
        availableDays: [
            'Monday',
            'Tuesday',
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
            'Sunday',
        ],
        advanceBookingRule: '1 Day',
        confirmationHours: 3,
    },
    taxSettings: { taxType: 'GST Not Applicable', gstRate: 18 },
    images: [],
    socialLinks: { instagram: '', facebook: '', youtube: '', website: '' },
    ownerInfo: {
        fullName: '',
        email: '',
        mobile: '',
        alternatePhone: '',
        role: 'Owner',
        hasGST: false,
        gstNumber: '',
        gstCertificateUrl: '',
        gstCertificatePublicId: '',
    },
    documents: {
        idProof: { type: 'Aadhaar', number: '', frontUrl: '', backUrl: '' },
        selfieUrl: '',
        businessProof: { type: '', documentUrl: '' },
        propertyProof: { type: '', documentUrl: '' },
        fireNOC: { url: '' },
        fssai: { url: '' },
        verified: false,
    },
    bankDetails: {
        accountHolderName: '',
        accountNumber: '',
        ifscCode: '',
        bankName: '',
        branchName: '',
        accountType: 'Savings',
        bankProofUrl: '',
    },
    rulesAndPolicies: {
        foodPolicy: 'Both Allowed',
        outsideVendors: 'Allowed',
        decoration: 'Allowed',
        musicNoise: 'Restricted',
        alcohol: 'Not Allowed',
        pets: 'Not Allowed',
    },
    cancellationPolicy: {
        policyType: 'Flexible',
        customNoticeDays: '7',
        customRefundPercent: '50',
        ...PRESETS.Flexible,
    },
    termsAccepted: false,
    termsAcceptedDate: '',
});

const AddVenueScreen = ({ navigation }: Props) => {
    const insets = useSafeAreaInsets();
    const alert = useAlert();
    const rootNav = navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();
    const { data: me } = useGetMe();
    const { mutate: createVenue, isPending } = useCreateVenue();

    const [step, setStep] = useState(0);
    const [form, setForm] = useState<any>(initialForm);
    const [errors, setErrors] = useState<Errors>({});
    const scrollRef = useRef<ScrollView>(null);

    const last = step === STEPS.length - 1;
    const { title, Comp, validate } = STEPS[step];

    const update = (path: string, value: any) => {
        setForm((prev: any) => setIn(prev, path, value));
        if (errors[path]) setErrors(e => ({ ...e, [path]: '' }));
    };

    const go = (next: number) => {
        setStep(next);
        scrollRef.current?.scrollTo({ y: 0, animated: false });
    };

    const submit = () => {
        const images = form.images
            .filter((i: any) => i.url.trim())
            .map((i: any, idx: number, arr: any[]) => ({
                ...i,
                isFeatured: arr.some(x => x.isFeatured) ? i.isFeatured : idx === 0,
            }));
        const payload = {
            ...form,
            owner: (me as any)?.user?._id ?? (me as any)?.user?.id ?? '',
            images,
            termsAcceptedDate: new Date().toISOString(),
        };
        createVenue(payload as any, {
            onSuccess: () => {
                alert.info('Venue Submitted', 'Your venue has been submitted for review.');
                setForm(initialForm());
                setErrors({});
                go(0);
            },
            onError: (error: any) => {
                console.error('Create venue failed:', error);
                alert.info(
                    'Submission Failed',
                    error?.message ?? 'Unable to submit venue. Please try again.',
                );
            },
        });
    };

    const next = () => {
        const e = validate(form);
        setErrors(e);
        if (Object.keys(e).length) {
            alert.info('Check Details', 'Please complete the highlighted fields.');
            return;
        }
        last ? submit() : go(step + 1);
    };

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => rootNav.navigate('Notification')}
            />

            <View style={styles.progressCard}>
                <View style={styles.progressTop}>
                    <Text style={styles.stepTitle}>{title}</Text>
                    <Text style={styles.stepCount}>
                        Step {step + 1} of {STEPS.length}
                    </Text>
                </View>
                <View style={styles.track}>
                    <View
                        style={[styles.fill, { width: `${((step + 1) / STEPS.length) * 100}%` }]}
                    />
                </View>
            </View>

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    ref={scrollRef}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                    contentContainerStyle={styles.content}
                >
                    <Comp f={{ form, update, errors }} />
                </ScrollView>

                <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
                    {step > 0 && (
                        <Pressable
                            style={({ pressed }) => [
                                styles.backBtn,
                                pressed && { backgroundColor: colors.primaryLight },
                            ]}
                            onPress={() => go(step - 1)}
                            disabled={isPending}
                        >
                            <ChevronLeft size={18} color={colors.primary} />
                            <Text style={styles.backText}>Back</Text>
                        </Pressable>
                    )}
                    <Pressable
                        style={({ pressed }) => [
                            styles.nextBtn,
                            shadows.button,
                            (pressed || isPending) && { backgroundColor: colors.primaryDark },
                        ]}
                        onPress={next}
                        disabled={isPending}
                    >
                        {isPending ? (
                            <ActivityIndicator color={colors.textOnPrimary} />
                        ) : (
                            <>
                                <Text style={styles.nextText}>
                                    {last ? 'Submit Venue' : 'Next'}
                                </Text>
                                {!last && <ChevronRight size={18} color={colors.textOnPrimary} />}
                            </>
                        )}
                    </Pressable>
                </View>
            </KeyboardAvoidingView>
        </View>
    );
};

export default AddVenueScreen;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    progressCard: {
        marginHorizontal: spacing.lg,
        marginTop: spacing.xs,
        padding: spacing.md,
        gap: spacing.sm,
        borderRadius: radius.lg,
        backgroundColor: colors.primaryLight,
    },
    progressTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    stepTitle: { fontSize: 17, fontWeight: '700', color: colors.textPrimary },
    stepCount: { ...typography.caption, color: colors.textSecondary },
    track: { height: 6, borderRadius: 3, backgroundColor: '#FFFFFF', overflow: 'hidden' },
    fill: { height: '100%', borderRadius: 3, backgroundColor: colors.primary },
    content: { paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl },
    footer: {
        flexDirection: 'row',
        gap: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.md,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        backgroundColor: colors.surface,
    },
    backBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        height: 48,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.pill,
        borderWidth: 1.2,
        borderColor: colors.primary,
        backgroundColor: colors.surface,
    },
    backText: { ...typography.button, fontSize: 15, color: colors.primary },
    nextBtn: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        height: 48,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
    },
    nextText: { ...typography.button, fontSize: 15, color: colors.textOnPrimary },
});
