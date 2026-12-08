import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TextInputProps,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
    Building2,
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronUp,
    MapPin,
    Minus,
    Plus,
    Users,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { useToast } from '@/providers/ToastProvider';
import { RootStackParamList } from '@/types/RootStackParamList';
import { useGetVenueDetail } from '@/features/venue/venue.hook';
import { useGetMe } from '@/features/profile/profile.hook';
import { CreateBookingPayload } from '@/services/booking/booking.type';

type BookingScreenProps = NativeStackScreenProps<RootStackParamList, 'Booking'>;

export type BookingDraft = {
    sku: string;
    venueId: string;
    venueName: string;
    venueImage?: string;
    venueLocation: string;
    confirmationHours?: number;
    bookingDate: string;
    startTime: string;
    endTime: string;
    durationHours: number;
    bookingType: CreateBookingPayload['bookingType'];
    pricingModel: string;
    guestCount: number;
    selectedAmenities: CreateBookingPayload['selectedAmenities'];
    amenitiesTotal: number;
    priceBreakdown: NonNullable<CreateBookingPayload['priceBreakdown']>;
    ownerEarnings: number;
    amount: number;
    customerDetails: NonNullable<CreateBookingPayload['customerDetails']>;
};

type Model = 'onlyRent' | 'rentWithAmenities' | 'perPax';
type RentType = 'hourly' | 'halfday' | 'fullday';
type PaxKey =
    | 'withoutFood'
    | 'breakfastOnly'
    | 'breakfastLunch'
    | 'lunchOnly'
    | 'dinnerOnly'
    | 'allMeals';
type Errors = Record<string, string>;

const PLATFORM_FEE_PERCENT = 10;
const PLATFORM_GST_RATE = 18;

const MODEL_LABEL: Record<Model, string> = {
    onlyRent: 'Only rent',
    rentWithAmenities: 'Rent + amenities',
    perPax: 'Per pax',
};
const RENT_LABEL: Record<RentType, string> = {
    hourly: 'Hourly',
    halfday: 'Half day (4 hrs)',
    fullday: 'Full day (12 hrs)',
};
const PAX_LABEL: Record<PaxKey, string> = {
    withoutFood: 'Without food',
    breakfastOnly: 'Only breakfast',
    breakfastLunch: 'Breakfast + lunch',
    lunchOnly: 'Only lunch',
    dinnerOnly: 'Only dinner',
    allMeals: 'All meals',
};
const PAX_KEYS = Object.keys(PAX_LABEL) as PaxKey[];

const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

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

const formatINR = (v: number): string => {
    const n = Math.round(Number(v) || 0);
    const s = Math.abs(n).toString();
    const rest = s.slice(0, -3);
    return `${n < 0 ? '-' : ''}₹${
        rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},` : ''
    }${s.slice(-3)}`;
};
const pad = (n: number) => String(n).padStart(2, '0');
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toMin = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
};
const fromMin = (n: number) => `${pad(Math.floor(n / 60) % 24)}:${pad(n % 60)}`;
const fmt12 = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return `${h % 12 || 12}:${pad(m || 0)} ${h >= 12 ? 'PM' : 'AM'}`;
};
const r2 = (n: number) => Math.round(n * 100) / 100;
const modelOf = (label: string): Model | null => {
    const l = String(label).toLowerCase();
    if (l.includes('pax')) return 'perPax';
    if (l.includes('amenit')) return 'rentWithAmenities';
    if (l.includes('rent')) return 'onlyRent';
    return null;
};

const Card: React.FC<{ title: string; hint?: string; children: React.ReactNode }> = ({
    title,
    hint,
    children,
}) => (
    <View style={styles.card}>
        <Text style={styles.cardTitle}>{title}</Text>
        {!!hint && <Text style={styles.cardHint}>{hint}</Text>}
        <View style={{ height: spacing.sm }} />
        {children}
    </View>
);

const Chip: React.FC<{
    label: string;
    sub?: string;
    on: boolean;
    disabled?: boolean;
    onPress: () => void;
}> = ({ label, sub, on, disabled, onPress }) => (
    <Pressable
        onPress={onPress}
        disabled={disabled}
        style={[styles.chip, on && styles.chipOn, disabled && { opacity: 0.4 }]}
    >
        <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
        {!!sub && <Text style={[styles.chipSub, on && { color: colors.primaryDark }]}>{sub}</Text>}
    </Pressable>
);

const Stepper: React.FC<{
    value: number;
    min?: number;
    max?: number;
    onChange: (n: number) => void;
}> = ({ value, min = 0, max = 99, onChange }) => (
    <View style={styles.stepper}>
        <Pressable
            onPress={() => onChange(Math.max(min, value - 1))}
            hitSlop={6}
            style={styles.stepBtn}
        >
            <Minus size={14} color={colors.textPrimary} strokeWidth={2.4} />
        </Pressable>
        <Text style={styles.stepValue}>{value}</Text>
        <Pressable
            onPress={() => onChange(Math.min(max, value + 1))}
            hitSlop={6}
            style={[styles.stepBtn, { backgroundColor: colors.primary }]}
        >
            <Plus size={14} color="#FFFFFF" strokeWidth={2.4} />
        </Pressable>
    </View>
);

const AddOnRow: React.FC<{
    name: string;
    sub: string;
    qty: number;
    toggle?: boolean;
    onChange: (n: number) => void;
}> = ({ name, sub, qty, toggle, onChange }) => (
    <View style={styles.addRow}>
        <View style={{ flex: 1, marginRight: spacing.sm }}>
            <Text style={styles.addName}>{name}</Text>
            <Text style={styles.addSub} numberOfLines={2}>
                {sub}
            </Text>
        </View>
        {toggle ? (
            <Pressable
                onPress={() => onChange(qty ? 0 : 1)}
                style={[styles.toggle, qty > 0 && styles.toggleOn]}
            >
                {qty > 0 ? (
                    <Check size={14} color="#FFFFFF" strokeWidth={3} />
                ) : (
                    <Plus size={14} color={colors.primary} strokeWidth={2.4} />
                )}
            </Pressable>
        ) : (
            <Stepper value={qty} onChange={onChange} />
        )}
    </View>
);

const Group: React.FC<{ title: string; count: number; children: React.ReactNode }> = ({
    title,
    count,
    children,
}) => {
    const [open, setOpen] = useState(false);
    return (
        <View style={styles.group}>
            <Pressable onPress={() => setOpen(o => !o)} style={styles.groupHead}>
                <Text style={styles.groupTitle}>{title}</Text>
                {count > 0 && (
                    <View style={styles.badge}>
                        <Text style={styles.badgeText}>{count}</Text>
                    </View>
                )}
                <View style={{ flex: 1 }} />
                {open ? (
                    <ChevronUp size={18} color={colors.textMuted} />
                ) : (
                    <ChevronDown size={18} color={colors.textMuted} />
                )}
            </Pressable>
            {open && <View style={{ paddingTop: spacing.xs }}>{children}</View>}
        </View>
    );
};

const Field: React.FC<TextInputProps & { label: string; error?: string }> = ({
    label,
    error,
    ...props
}) => (
    <View style={{ marginBottom: spacing.md }}>
        <Text style={styles.label}>{label}</Text>
        <View style={[styles.inputBox, !!error && { borderColor: colors.danger }]}>
            <TextInput placeholderTextColor={colors.textMuted} style={styles.input} {...props} />
        </View>
        {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
);

const BookingScreen = ({ navigation, route }: BookingScreenProps) => {
    const insets = useSafeAreaInsets();
    const toast = useToast();
    const sku = route.params.sku;
    const { data: me } = useGetMe();
    const {
        data: venueDetail,
        isLoading: detailLoading,
        isRefetching,
        refetch: refetchDetails,
    } = useGetVenueDetail(sku);
    const v = venueDetail?.venue;

    const [model, setModel] = useState<Model | null>(null);
    const [rentType, setRentType] = useState<RentType>('hourly');
    const [paxKey, setPaxKey] = useState<PaxKey>('withoutFood');
    const [date, setDate] = useState('');
    const [start, setStart] = useState('');
    const [hours, setHours] = useState(2);
    const [guests, setGuests] = useState('');
    const [eventType, setEventType] = useState('');
    const [notes, setNotes] = useState('');
    const [qty, setQty] = useState<Record<string, number>>({});
    const [cars, setCars] = useState(0);
    const [bikes, setBikes] = useState(0);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [errors, setErrors] = useState<Errors>({});

    const models: Model[] = v
        ? Array.from(
              new Set(
                  ((v.pricing?.selectedPricingModels ?? []) as string[])
                      .map(modelOf)
                      .filter(Boolean) as Model[],
              ),
          )
        : [];
    if (v && !models.length) models.push('onlyRent');
    const activeModel: Model | null = model && models.includes(model) ? model : models[0] ?? null;

    useEffect(() => {
        if (!me?.user) return;
        setName(n => n || me.user.name || '');
        setEmail(e => e || me.user.email || '');
        setPhone(p => p || String(me.user.phone ?? ''));
    }, [me]);

    useEffect(() => {
        if (v && !eventType) setEventType(v.venueType?.[0] ?? '');
    }, [v]);

    const clear = (k: string) => setErrors(e => ({ ...e, [k]: '' }));
    const q = (k: string) => qty[k] ?? 0;
    const setQ = (k: string, n: number) => setQty(p => ({ ...p, [k]: Math.max(0, n) }));

    if (detailLoading || !v || !activeModel) {
        return (
            <View style={[styles.root, styles.center, { paddingTop: insets.top }]}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    const pricing = v.pricing ?? {};
    const isPax = activeModel === 'perPax';
    const rentRates: Record<RentType, number> = isPax
        ? { hourly: 0, halfday: 0, fullday: 0 }
        : {
              hourly: pricing[activeModel]?.hourly?.rate || 0,
              halfday: pricing[activeModel]?.halfDay?.rate || 0,
              fullday: pricing[activeModel]?.fullDay?.rate || 0,
          };
    const rentTypes = (['hourly', 'halfday', 'fullday'] as RentType[]).filter(
        t => rentRates[t] > 0,
    );
    const paxList = PAX_KEYS.filter(k => (pricing.perPax?.[k]?.rate || 0) > 0);
    const activeRent: RentType = rentTypes.includes(rentType) ? rentType : rentTypes[0] ?? 'hourly';
    const activePax: PaxKey = paxList.includes(paxKey) ? paxKey : paxList[0] ?? 'withoutFood';

    const bookingType: BookingDraft['bookingType'] = isPax ? 'perpax' : activeRent;
    const duration = isPax || activeRent === 'hourly' ? hours : activeRent === 'halfday' ? 4 : 12;
    const fixedStart = !isPax && activeRent === 'fullday';
    const open = toMin(v.availability?.openingTime ?? '09:00');
    const close = toMin(v.availability?.closingTime ?? '21:00');
    const slots: string[] = [];
    for (let t = open; t + duration * 60 <= close; t += 60) slots.push(fromMin(t));
    const effStart = fixedStart ? fromMin(open) : start;
    const effEnd = effStart ? fromMin(toMin(effStart) + duration * 60) : '';

    const days = Array.from({ length: 30 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() + i);
        const blocked = (v.blockedDates ?? []).some((b: any) => ymd(new Date(b.date)) === ymd(d));
        const dayOk = (v.availability?.availableDays ?? WEEK).includes(WEEK[d.getDay()]);
        return { d, key: ymd(d), disabled: blocked || !dayOk };
    });

    const paidBasic: any[] = (v.amenities?.basic ?? []).filter(
        (a: any) => a.available !== false && a.type === 'Paid',
    );
    const includedBasic: any[] = (v.amenities?.basic ?? []).filter(
        (a: any) => a.available !== false && a.type === 'Included',
    );
    const beverages: any[] = (v.amenities?.beverages ?? []).filter(
        (a: any) => a.available !== false,
    );
    const food: any[] = (v.amenities?.refreshmentFood ?? []).filter(
        (a: any) => a.available !== false,
    );
    const thalis: any[] = (v.cateringFacility?.lunchDinner ?? []).filter(
        (a: any) => a.available !== false,
    );
    const addl: any[] = (v.additionalFacilities ?? []).filter((a: any) => a.available);

    const sel = (items: any[], prefix: string) => items.filter(a => q(`${prefix}:${a.name}`) > 0);
    const sa: BookingDraft['selectedAmenities'] = {
        basic: [
            ...(activeModel === 'rentWithAmenities'
                ? includedBasic.map(a => ({
                      name: a.name,
                      type: 'Included',
                      rate: 0,
                      rateType: a.rateType,
                      quantity: 1,
                      total: 0,
                  }))
                : []),
            ...sel(paidBasic, 'b').map(a => ({
                name: a.name,
                type: 'Paid',
                rate: a.rate,
                rateType: a.rateType,
                quantity: q(`b:${a.name}`),
                total: a.rate * q(`b:${a.name}`),
            })),
        ],
        beverages: sel(beverages, 'bev').map(a => ({
            name: a.name,
            ratePerUnit: a.ratePerUnit,
            brand: '',
            quantity: q(`bev:${a.name}`),
            total: a.ratePerUnit * q(`bev:${a.name}`),
        })),
        refreshmentFood: sel(food, 'f').map(a => ({
            name: a.name,
            ratePerPlate: a.ratePerPlate,
            items: a.items,
            quantity: q(`f:${a.name}`),
            total: a.ratePerPlate * q(`f:${a.name}`),
        })),
        lunchThalis: sel(thalis, 't').map(a => ({
            thaliType: a.name,
            category: a.foodType,
            ratePerPlate: a.ratePerPlate,
            numberOfItems: String(a.items ?? '').split(',').length,
            itemNames: a.items,
            quantity: q(`t:${a.name}`),
            total: a.ratePerPlate * q(`t:${a.name}`),
        })),
        additional: sel(addl, 'a').map(a => ({
            name: a.name,
            type: a.type,
            charges: a.charges,
            quantity: q(`a:${a.name}`),
            total: a.charges * q(`a:${a.name}`),
        })),
    };

    const park = v.location?.parkingDetails ?? {};
    const parkingCharges =
        park.type === 'Paid'
            ? cars * (park.carCharges || 0) + bikes * (park.twoWheelerCharges || 0)
            : 0;
    if (cars || bikes) sa.parking = { cars, twoWheelers: bikes, charges: parkingCharges };

    const sumTotal = (arr: { total?: number }[]) => arr.reduce((s, a) => s + (a.total || 0), 0);
    const amenitiesTotal =
        sumTotal(sa.basic) +
        sumTotal(sa.beverages) +
        sumTotal(sa.refreshmentFood) +
        sumTotal(sa.lunchThalis) +
        sumTotal(sa.additional);

    const guestCount = Number(guests) || 0;
    const baseRate = isPax ? pricing.perPax?.[activePax]?.rate || 0 : rentRates[activeRent];
    const basePrice = isPax
        ? baseRate * guestCount
        : activeRent === 'hourly'
        ? baseRate * hours
        : baseRate;
    const subtotal = r2(basePrice + amenitiesTotal + parkingCharges);

    const custom = v.customGST?.enabled;
    const taxType = String(v.taxSettings?.taxType ?? '');
    const gstRate = custom ? Number(v.customGST.rate) || 0 : Number(v.taxSettings?.gstRate) || 0;
    const gst =
        custom || taxType.toLowerCase().includes('extra') ? r2((subtotal * gstRate) / 100) : 0;
    const feeCustom = v.customPlatformFee?.enabled;
    const feeType: 'fixed' | 'percentage' = feeCustom ? v.customPlatformFee.feeType : 'percentage';
    const feeValue = feeCustom ? Number(v.customPlatformFee.feeValue) || 0 : PLATFORM_FEE_PERCENT;
    const platformFee = r2(feeType === 'fixed' ? feeValue : (subtotal * feeValue) / 100);
    const platformFeeGST = r2((platformFee * PLATFORM_GST_RATE) / 100);
    const platformFeeTotal = r2(platformFee + platformFeeGST);
    const total = r2(subtotal + gst + platformFeeTotal);

    const place = [v.location?.area, v.location?.city].filter(Boolean).join(', ');
    const cover = (v.images ?? []).find((i: any) => i?.isFeatured)?.url ?? v.images?.[0]?.url;

    const handleReview = () => {
        const e: Errors = {};
        if (!date) e.date = 'Select a booking date';
        if (!effStart) e.time = 'Select a start time';
        if (guestCount < 1) e.guests = 'Enter the number of guests';
        if (basePrice <= 0) e.price = 'Pricing is not available for this selection';
        if (!name.trim()) e.name = 'Enter your name';
        if (!/^[6-9]\d{9}$/.test(phone)) e.phone = 'Enter a valid 10-digit mobile number';
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
            e.email = 'Enter a valid email address';
        setErrors(e);
        if (Object.keys(e).length) {
            toast.error('Please complete the highlighted fields.', 'Incomplete details');
            return;
        }

        const half = (n: number) => r2(n / 2);
        const draft: BookingDraft = {
            sku,
            venueId: v._id,
            venueName: v.businessName,
            venueImage: cover,
            venueLocation: place,
            confirmationHours: v.availability?.confirmationHours,
            bookingDate: date,
            startTime: effStart,
            endTime: effEnd,
            durationHours: duration,
            bookingType,
            pricingModel: MODEL_LABEL[activeModel],
            guestCount,
            selectedAmenities: sa,
            amenitiesTotal,
            ownerEarnings: r2(subtotal + gst),
            amount: total,
            priceBreakdown: {
                basePrice,
                amenitiesTotal,
                subtotal,
                durationHours: duration,
                pricingModel: MODEL_LABEL[activeModel],
                perPaxPackage: isPax ? activePax : undefined,
                guestCount,
                parkingCharges,
                venueCGST: half(gst),
                venueCGSTRate: gstRate / 2,
                venueSGST: half(gst),
                venueSGSTRate: gstRate / 2,
                venueHSN: v.customGST?.hsnCode ?? '9973',
                gst,
                gstRate,
                platformFee,
                platformFeeSource: feeCustom ? 'custom' : 'global',
                platformFeeType: feeType,
                platformFeeValue: feeValue,
                platformFeeRate: feeValue,
                platformFeePercentage: feeType === 'percentage' ? feeValue : undefined,
                platformFeeCGST: half(platformFeeGST),
                platformFeeCGSTRate: PLATFORM_GST_RATE / 2,
                platformFeeSGST: half(platformFeeGST),
                platformFeeSGSTRate: PLATFORM_GST_RATE / 2,
                platformFeeGST,
                platformFeeTotal,
                discount: 0,
                total,
            },
            customerDetails: {
                name: name.trim(),
                email: email.trim(),
                phone,
                eventType,
                guestCount,
                specialRequirements: notes.trim(),
            },
        };
        navigation.navigate('BookingReview', { draft });
    };

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <Pressable onPress={() => navigation.goBack()} hitSlop={8} style={styles.backBtn}>
                    <ChevronLeft size={20} color={colors.textPrimary} strokeWidth={2.2} />
                </Pressable>
                <View style={{ flex: 1 }}>
                    <Text style={styles.title}>Book venue</Text>
                    <Text style={styles.subtitle}>Step 1 of 2 · Choose date, time and add-ons</Text>
                </View>
            </View>

            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <ScrollView
                    showsVerticalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                        paddingHorizontal: spacing.lg,
                        paddingBottom: spacing.xl,
                    }}
                    refreshControl={
                        <RefreshControl
                            refreshing={!!isRefetching}
                            onRefresh={() => refetchDetails()}
                            tintColor={colors.primary}
                            colors={[colors.primary]}
                        />
                    }
                >
                    <View style={styles.venueCard}>
                        {cover ? (
                            <Image source={{ uri: cover }} style={styles.venueImage} />
                        ) : (
                            <View
                                style={[
                                    styles.venueImage,
                                    {
                                        backgroundColor: colors.primaryLight,
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    },
                                ]}
                            >
                                <Building2 size={26} color={colors.primary} strokeWidth={1.6} />
                            </View>
                        )}
                        <View style={{ flex: 1, marginLeft: spacing.md, justifyContent: 'center' }}>
                            <Text style={styles.venueName} numberOfLines={2}>
                                {v.businessName}
                            </Text>
                            <View style={styles.meta}>
                                <MapPin size={12} color={colors.textMuted} strokeWidth={2} />
                                <Text style={styles.metaText} numberOfLines={1}>
                                    {place}
                                </Text>
                            </View>
                            <View style={styles.meta}>
                                <Users size={12} color={colors.textMuted} strokeWidth={2} />
                                <Text style={styles.metaText}>{v.capacity} guests</Text>
                            </View>
                        </View>
                    </View>

                    {models.length > 1 && (
                        <Card title="Pricing option">
                            <View style={styles.wrap}>
                                {models.map(m => (
                                    <Chip
                                        key={m}
                                        label={MODEL_LABEL[m]}
                                        on={activeModel === m}
                                        onPress={() => setModel(m)}
                                    />
                                ))}
                            </View>
                        </Card>
                    )}

                    <Card title={isPax ? 'Meal package' : 'Booking type'}>
                        <View style={styles.wrap}>
                            {isPax
                                ? paxList.map(k => (
                                      <Chip
                                          key={k}
                                          label={PAX_LABEL[k]}
                                          sub={`${formatINR(pricing.perPax[k].rate)}/pax`}
                                          on={activePax === k}
                                          onPress={() => setPaxKey(k)}
                                      />
                                  ))
                                : rentTypes.map(t => (
                                      <Chip
                                          key={t}
                                          label={RENT_LABEL[t]}
                                          sub={formatINR(rentRates[t])}
                                          on={activeRent === t}
                                          onPress={() => setRentType(t)}
                                      />
                                  ))}
                        </View>
                        {!!errors.price && <Text style={styles.error}>{errors.price}</Text>}
                    </Card>

                    <Card
                        title="Date"
                        hint={`Open ${fmt12(fromMin(open))} – ${fmt12(fromMin(close))}`}
                    >
                        <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={{ gap: spacing.sm }}
                        >
                            {days.map(({ d, key, disabled }) => {
                                const on = date === key;
                                return (
                                    <Pressable
                                        key={key}
                                        disabled={disabled}
                                        onPress={() => {
                                            setDate(key);
                                            clear('date');
                                        }}
                                        style={[
                                            styles.day,
                                            on && styles.dayOn,
                                            disabled && { opacity: 0.35 },
                                        ]}
                                    >
                                        <Text style={[styles.dayTop, on && { color: '#FFFFFF' }]}>
                                            {WEEK[d.getDay()].slice(0, 3)}
                                        </Text>
                                        <Text style={[styles.dayNum, on && { color: '#FFFFFF' }]}>
                                            {d.getDate()}
                                        </Text>
                                        <Text style={[styles.dayTop, on && { color: '#FFFFFF' }]}>
                                            {MONTH[d.getMonth()]}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </ScrollView>
                        {!!errors.date && <Text style={styles.error}>{errors.date}</Text>}
                    </Card>

                    <Card title="Time">
                        {(isPax || activeRent === 'hourly') && (
                            <View style={styles.hoursRow}>
                                <Text style={styles.label}>Duration (hours)</Text>
                                <Stepper
                                    value={hours}
                                    min={1}
                                    max={12}
                                    onChange={n => {
                                        setHours(n);
                                        setStart('');
                                    }}
                                />
                            </View>
                        )}
                        {fixedStart ? (
                            <Text style={styles.cardHint}>
                                Full day: {fmt12(effStart)} – {fmt12(effEnd)}
                            </Text>
                        ) : slots.length ? (
                            <>
                                <Text style={styles.label}>Start time</Text>
                                <View style={styles.wrap}>
                                    {slots.map(s => (
                                        <Chip
                                            key={s}
                                            label={fmt12(s)}
                                            on={start === s}
                                            onPress={() => {
                                                setStart(s);
                                                clear('time');
                                            }}
                                        />
                                    ))}
                                </View>
                                {!!effStart && (
                                    <Text style={styles.cardHint}>
                                        {fmt12(effStart)} – {fmt12(effEnd)} · {duration} hrs
                                    </Text>
                                )}
                            </>
                        ) : (
                            <Text style={styles.error}>
                                No time slots fit this duration. Try fewer hours.
                            </Text>
                        )}
                        {!!errors.time && <Text style={styles.error}>{errors.time}</Text>}
                    </Card>

                    <Card title="Event details">
                        <Field
                            label="Number of guests *"
                            placeholder="e.g. 50"
                            keyboardType="number-pad"
                            maxLength={5}
                            value={guests}
                            error={errors.guests}
                            onChangeText={t => {
                                setGuests(t.replace(/\D/g, ''));
                                clear('guests');
                            }}
                        />
                        <Text style={styles.label}>Event type</Text>
                        <View style={styles.wrap}>
                            {(v.venueType ?? []).map((t: string) => (
                                <Chip
                                    key={t}
                                    label={t}
                                    on={eventType === t}
                                    onPress={() => setEventType(t)}
                                />
                            ))}
                        </View>
                        <Field
                            label="Special requirements"
                            placeholder="Anything the venue should know (optional)"
                            multiline
                            value={notes}
                            onChangeText={setNotes}
                        />
                    </Card>

                    {(paidBasic.length > 0 ||
                        beverages.length > 0 ||
                        food.length > 0 ||
                        thalis.length > 0 ||
                        addl.length > 0) && (
                        <Card title="Add-ons" hint="Optional extras you can add to your booking">
                            {paidBasic.length > 0 && (
                                <Group title="Paid amenities" count={sel(paidBasic, 'b').length}>
                                    {paidBasic.map(a => (
                                        <AddOnRow
                                            key={a.name}
                                            name={a.name}
                                            sub={`${formatINR(a.rate)} ${
                                                a.rateType === 'Per Use' ? 'per use' : ''
                                            }`.trim()}
                                            toggle={a.rateType !== 'Per Use'}
                                            qty={q(`b:${a.name}`)}
                                            onChange={n => setQ(`b:${a.name}`, n)}
                                        />
                                    ))}
                                </Group>
                            )}
                            {beverages.length > 0 && (
                                <Group title="Beverages" count={sel(beverages, 'bev').length}>
                                    {beverages.map(a => (
                                        <AddOnRow
                                            key={a.name}
                                            name={a.name}
                                            sub={`${formatINR(a.ratePerUnit)} per unit`}
                                            qty={q(`bev:${a.name}`)}
                                            onChange={n => setQ(`bev:${a.name}`, n)}
                                        />
                                    ))}
                                </Group>
                            )}
                            {food.length > 0 && (
                                <Group title="Breakfast & snacks" count={sel(food, 'f').length}>
                                    {food.map(a => (
                                        <AddOnRow
                                            key={a.name}
                                            name={a.name}
                                            sub={`${formatINR(a.ratePerPlate)} per plate · ${
                                                a.items
                                            }`}
                                            qty={q(`f:${a.name}`)}
                                            onChange={n => setQ(`f:${a.name}`, n)}
                                        />
                                    ))}
                                </Group>
                            )}
                            {thalis.length > 0 && (
                                <Group title="Lunch & dinner" count={sel(thalis, 't').length}>
                                    {thalis.map(a => (
                                        <AddOnRow
                                            key={a.name}
                                            name={`${a.name} (${a.foodType})`}
                                            sub={`${formatINR(a.ratePerPlate)} per plate · ${
                                                a.items
                                            }`}
                                            qty={q(`t:${a.name}`)}
                                            onChange={n => setQ(`t:${a.name}`, n)}
                                        />
                                    ))}
                                </Group>
                            )}
                            {addl.length > 0 && (
                                <Group title="Additional facilities" count={sel(addl, 'a').length}>
                                    {addl.map(a => (
                                        <AddOnRow
                                            key={a.name}
                                            name={a.name}
                                            sub={
                                                a.charges
                                                    ? `${formatINR(a.charges)} · ${
                                                          a.description ?? ''
                                                      }`
                                                    : a.description ?? 'Included'
                                            }
                                            toggle
                                            qty={q(`a:${a.name}`)}
                                            onChange={n => setQ(`a:${a.name}`, n)}
                                        />
                                    ))}
                                </Group>
                            )}
                        </Card>
                    )}

                    {park.type && park.type !== 'None' && (
                        <Card
                            title="Parking"
                            hint={
                                park.type === 'Paid'
                                    ? 'Paid parking is charged per vehicle'
                                    : `${park.type} parking`
                            }
                        >
                            <AddOnRow
                                name="Cars"
                                sub={`${park.carsCapacity ?? 0} spaces${
                                    park.type === 'Paid'
                                        ? ` · ${formatINR(park.carCharges)} each`
                                        : ''
                                }`}
                                qty={cars}
                                onChange={n => setCars(Math.min(n, park.carsCapacity || 99))}
                            />
                            <AddOnRow
                                name="Two-wheelers"
                                sub={`${park.twoWheelerCapacity ?? 0} spaces${
                                    park.type === 'Paid'
                                        ? ` · ${formatINR(park.twoWheelerCharges)} each`
                                        : ''
                                }`}
                                qty={bikes}
                                onChange={n => setBikes(Math.min(n, park.twoWheelerCapacity || 99))}
                            />
                        </Card>
                    )}

                    <Card title="Contact details">
                        <Field
                            label="Full name *"
                            placeholder="Your name"
                            autoCapitalize="words"
                            value={name}
                            error={errors.name}
                            onChangeText={t => {
                                setName(t);
                                clear('name');
                            }}
                        />
                        <Field
                            label="Mobile number *"
                            placeholder="10-digit mobile number"
                            keyboardType="phone-pad"
                            maxLength={10}
                            value={phone}
                            error={errors.phone}
                            onChangeText={t => {
                                setPhone(t.replace(/\D/g, ''));
                                clear('phone');
                            }}
                        />
                        <Field
                            label="Email *"
                            placeholder="you@example.com"
                            keyboardType="email-address"
                            autoCapitalize="none"
                            value={email}
                            error={errors.email}
                            onChangeText={t => {
                                setEmail(t);
                                clear('email');
                            }}
                        />
                    </Card>
                </ScrollView>
            </KeyboardAvoidingView>

            <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.sm }]}>
                <View style={{ flex: 1 }}>
                    <Text style={styles.bottomLabel}>Estimated total</Text>
                    <Text style={styles.bottomValue}>{formatINR(total)}</Text>
                    <Text style={styles.bottomHint}>Incl. taxes & platform fee</Text>
                </View>
                <Pressable
                    onPress={handleReview}
                    style={({ pressed }) => [
                        styles.cta,
                        pressed && { backgroundColor: colors.primaryDark },
                    ]}
                >
                    <Text style={styles.ctaText}>Review booking</Text>
                </Pressable>
            </View>
        </View>
    );
};

export default BookingScreen;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    center: { alignItems: 'center', justifyContent: 'center' },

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
    subtitle: { ...typography.body, fontSize: 12.5, color: colors.textSecondary, marginTop: 2 },

    venueCard: {
        flexDirection: 'row',
        padding: spacing.sm,
        marginTop: spacing.xs,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    venueImage: { width: 84, height: 84, borderRadius: radius.md },
    venueName: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    meta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
    metaText: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, flexShrink: 1 },

    card: {
        marginTop: spacing.md,
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    cardTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    cardHint: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 2 },

    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
    chip: {
        paddingVertical: 7,
        paddingHorizontal: 12,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
    },
    chipOn: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
    chipText: { fontSize: 12.5, fontWeight: '600', color: colors.textSecondary },
    chipTextOn: { color: colors.primaryDark },
    chipSub: { fontSize: 11, color: colors.textMuted, marginTop: 1 },

    day: {
        width: 56,
        paddingVertical: 8,
        alignItems: 'center',
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
    },
    dayOn: { backgroundColor: colors.primary, borderColor: colors.primary },
    dayTop: { fontSize: 10.5, fontWeight: '600', color: colors.textMuted },
    dayNum: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginVertical: 1 },

    hoursRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: spacing.md,
    },
    stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    stepBtn: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
    },
    stepValue: {
        minWidth: 22,
        textAlign: 'center',
        fontSize: 14,
        fontWeight: '700',
        color: colors.textPrimary,
    },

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
    input: { flex: 1, paddingVertical: 11, fontSize: 14, color: colors.textPrimary },
    error: {
        ...typography.caption,
        fontSize: 11.5,
        fontWeight: '600',
        color: colors.danger,
        marginTop: 4,
    },

    group: { marginTop: spacing.xs, borderTopWidth: 1, borderTopColor: colors.border },
    groupHead: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
        paddingVertical: spacing.sm,
    },
    groupTitle: { fontSize: 13.5, fontWeight: '700', color: colors.textPrimary },
    badge: {
        paddingHorizontal: 7,
        paddingVertical: 1,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
    },
    badgeText: { fontSize: 10.5, fontWeight: '700', color: '#FFFFFF' },

    addRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: spacing.sm },
    addName: { fontSize: 13.5, fontWeight: '600', color: colors.textPrimary },
    addSub: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 1 },
    toggle: {
        width: 30,
        height: 30,
        borderRadius: 15,
        borderWidth: 1.2,
        borderColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
    },
    toggleOn: { backgroundColor: colors.primary },

    bottom: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        backgroundColor: '#FFFFFF',
    },
    bottomLabel: { ...typography.caption, fontSize: 11.5, color: colors.textMuted },
    bottomValue: { fontSize: 20, fontWeight: '700', color: colors.textPrimary },
    bottomHint: { ...typography.caption, fontSize: 10.5, color: colors.textMuted },
    cta: {
        height: 48,
        paddingHorizontal: spacing.xl,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    ctaText: { ...typography.button, fontSize: 15, color: colors.textOnPrimary },
});
