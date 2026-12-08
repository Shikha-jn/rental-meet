import React, { useEffect, useState } from 'react';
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
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Briefcase, Check, ChevronLeft, TicketPercent } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { useToast } from '@/providers/ToastProvider';
import { RootStackParamList } from '@/types/RootStackParamList';
import { useCreateVendorCoupon, useGetVendorServices } from '../vendor.hook';
import { CreateCouponPayload } from '@/services/vendor/vendor.type';

type VendorCreateCouponScreenProps = NativeStackScreenProps<
    RootStackParamList,
    'VendorCreateCoupon'
>;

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

const formatINR = (value: number): string => {
    const s = Math.round(value || 0).toString();
    const rest = s.slice(0, -3);
    return `₹${rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},` : ''}${s.slice(-3)}`;
};

const toNum = (v: string) => Number(v.replace(/\D/g, '')) || 0;
const show = (n: number) => (n ? String(n) : '');

const isoDate = (daysFromNow: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysFromNow);
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

const EXPIRY_PRESETS = [
    { label: '7 days', days: 7 },
    { label: '30 days', days: 30 },
    { label: '90 days', days: 90 },
];

const Field: React.FC<
    TextInputProps & { label: string; error?: string; hint?: string; prefix?: string }
> = ({ label, error, hint, prefix, ...props }) => (
    <View style={styles.fieldWrap}>
        <Text style={styles.label}>{label}</Text>
        <View style={[styles.inputBox, !!error && styles.inputError]}>
            {!!prefix && <Text style={styles.prefix}>{prefix}</Text>}
            <TextInput placeholderTextColor={colors.textMuted} style={styles.input} {...props} />
        </View>
        {!!error ? (
            <Text style={styles.error}>{error}</Text>
        ) : (
            !!hint && <Text style={styles.hint}>{hint}</Text>
        )}
    </View>
);

const VendorCreateCouponScreen = ({ navigation }: VendorCreateCouponScreenProps) => {
    const insets = useSafeAreaInsets();
    const toast = useToast();
    const { data: services, isLoading: loadingServices } = useGetVendorServices();
    const { mutate: createCoupon, isPending } = useCreateVendorCoupon();

    const [serviceId, setServiceId] = useState('');
    const [code, setCode] = useState('');
    const [type, setType] = useState<'fixed' | 'percentage'>('fixed');
    const [value, setValue] = useState(0);
    const [maxDiscount, setMaxDiscount] = useState(0);
    const [minBooking, setMinBooking] = useState(0);
    const [maxUses, setMaxUses] = useState(0);
    const [expiry, setExpiry] = useState('');
    const [errors, setErrors] = useState<Errors>({});

    const serviceList: any[] = (services?.services ?? []).filter(
        (s: any) => s?.status === 'approved',
    );

    useEffect(() => {
        if (!serviceId && serviceList.length === 1) setServiceId(serviceList[0]._id);
    }, [serviceList.length]);

    const clear = (...keys: string[]) =>
        setErrors(p => {
            const n = { ...p };
            keys.forEach(k => delete n[k]);
            return n;
        });

    const preview = type === 'fixed' ? `${formatINR(value)} OFF` : `${value || 0}% OFF`;

    const validate = () => {
        const e: Errors = {};
        const expiryDate = new Date(expiry);
        if (!serviceId) e.service = 'Select a service';
        if (!/^[A-Z0-9]{3,20}$/.test(code)) e.code = 'Use 3–20 letters or numbers';
        if (value <= 0) e.value = 'Enter a discount value';
        else if (type === 'percentage' && value > 100) e.value = 'Percentage cannot exceed 100';
        else if (type === 'fixed' && minBooking > 0 && value >= minBooking)
            e.value = 'Discount must be less than the minimum booking amount';
        if (maxUses < 1) e.maxUses = 'Enter at least 1 use';
        if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry) || isNaN(expiryDate.getTime()))
            e.expiry = 'Use format YYYY-MM-DD';
        else if (expiryDate.getTime() < new Date(isoDate(0)).getTime())
            e.expiry = 'Expiry date must be in the future';
        setErrors(e);
        return Object.keys(e).length === 0;
    };

    const handleSubmit = () => {
        if (!validate()) {
            toast.error('Please fix the highlighted fields.', 'Incomplete form');
            return;
        }
        const payload: CreateCouponPayload = {
            code,
            discountType: type,
            discountValue: value,
            expiryDate: new Date(expiry).toISOString(),
            maxUses,
            minBookingAmount: minBooking,
            serviceId,
            ...(type === 'percentage' && maxDiscount > 0 ? { maxDiscount } : {}),
        };
        createCoupon(payload, {
            onSuccess: () => {
                toast.success('Coupon created successfully.', 'Coupon created');
                navigation.goBack();
            },
            onError: (error: any) =>
                toast.error(error?.message || 'Could not create coupon.', 'Failed'),
        });
    };

    return (
        <View style={[styles.root, { paddingTop: insets.top }]}>
            <View style={styles.header}>
                <Pressable onPress={() => navigation.goBack()} hitSlop={8} style={styles.backBtn}>
                    <ChevronLeft size={20} color={colors.textPrimary} strokeWidth={2.2} />
                </Pressable>
                <View style={{ flex: 1 }}>
                    <Text style={styles.title}>Create coupon</Text>
                    <Text style={styles.subtitle}>Offer a discount on your service</Text>
                </View>
            </View>

            {loadingServices ? (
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
                    >
                        <View style={styles.preview}>
                            <View style={styles.previewIcon}>
                                <TicketPercent size={22} color={colors.primary} strokeWidth={1.8} />
                            </View>
                            <View style={{ flex: 1, marginLeft: spacing.md }}>
                                <View style={styles.codeBox}>
                                    <Text style={styles.code}>{code || 'COUPON CODE'}</Text>
                                </View>
                                <Text style={styles.previewDiscount}>{preview}</Text>
                                <Text style={styles.previewSub}>
                                    {minBooking
                                        ? `Min. booking ${formatINR(minBooking)}`
                                        : 'No minimum booking'}
                                    {maxUses ? ` · ${maxUses} uses` : ''}
                                </Text>
                            </View>
                        </View>

                        <View style={styles.card}>
                            <Text style={styles.cardTitle}>Service</Text>
                            {serviceList.length ? (
                                serviceList.map(s => {
                                    const on = s._id === serviceId;
                                    return (
                                        <Pressable
                                            key={s._id}
                                            onPress={() => {
                                                setServiceId(s._id);
                                                clear('service');
                                            }}
                                            style={[styles.service, on && styles.serviceOn]}
                                        >
                                            {s.featuredImage ? (
                                                <Image
                                                    source={{ uri: s.featuredImage }}
                                                    style={styles.serviceImg}
                                                />
                                            ) : (
                                                <View
                                                    style={[
                                                        styles.serviceImg,
                                                        styles.serviceImgFallback,
                                                    ]}
                                                >
                                                    <Briefcase
                                                        size={18}
                                                        color={colors.primary}
                                                        strokeWidth={1.8}
                                                    />
                                                </View>
                                            )}
                                            <View style={{ flex: 1, marginLeft: spacing.md }}>
                                                <Text style={styles.serviceName} numberOfLines={1}>
                                                    {s.title}
                                                </Text>
                                                <Text style={styles.serviceSub} numberOfLines={1}>
                                                    {[s.category, s.city]
                                                        .filter(Boolean)
                                                        .join(' · ')}
                                                </Text>
                                            </View>
                                            <View style={[styles.radio, on && styles.radioOn]}>
                                                {on && (
                                                    <Check
                                                        size={12}
                                                        color="#FFFFFF"
                                                        strokeWidth={3.5}
                                                    />
                                                )}
                                            </View>
                                        </Pressable>
                                    );
                                })
                            ) : (
                                <Text style={styles.hint}>You have no approved services yet.</Text>
                            )}
                            {!!errors.service && <Text style={styles.error}>{errors.service}</Text>}
                        </View>

                        <View style={styles.card}>
                            <Text style={styles.cardTitle}>Coupon details</Text>
                            <Field
                                label="Coupon code *"
                                placeholder="e.g. SAVE250"
                                autoCapitalize="characters"
                                maxLength={20}
                                value={code}
                                error={errors.code}
                                onChangeText={v => {
                                    setCode(v.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                                    clear('code');
                                }}
                            />

                            <Text style={styles.label}>Discount type *</Text>
                            <View style={styles.toggle}>
                                {(['fixed', 'percentage'] as const).map(t => (
                                    <Pressable
                                        key={t}
                                        onPress={() => {
                                            setType(t);
                                            clear('value');
                                        }}
                                        style={[
                                            styles.toggleBtn,
                                            type === t && styles.toggleActive,
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.toggleText,
                                                type === t && styles.toggleTextActive,
                                            ]}
                                        >
                                            {t === 'fixed' ? 'Fixed (₹)' : 'Percentage (%)'}
                                        </Text>
                                    </Pressable>
                                ))}
                            </View>

                            <Field
                                label={
                                    type === 'fixed' ? 'Discount amount *' : 'Discount percentage *'
                                }
                                placeholder={type === 'fixed' ? 'e.g. 250' : 'e.g. 10'}
                                keyboardType="numeric"
                                prefix={type === 'fixed' ? '₹' : '%'}
                                value={show(value)}
                                error={errors.value}
                                onChangeText={v => {
                                    setValue(toNum(v));
                                    clear('value');
                                }}
                            />
                            {type === 'percentage' && (
                                <Field
                                    label="Max discount (optional)"
                                    placeholder="e.g. 500"
                                    keyboardType="numeric"
                                    prefix="₹"
                                    hint="Caps the discount amount for percentage coupons"
                                    value={show(maxDiscount)}
                                    onChangeText={v => setMaxDiscount(toNum(v))}
                                />
                            )}
                            <Field
                                label="Minimum booking amount"
                                placeholder="e.g. 2000"
                                keyboardType="numeric"
                                prefix="₹"
                                value={show(minBooking)}
                                onChangeText={v => {
                                    setMinBooking(toNum(v));
                                    clear('value');
                                }}
                            />
                            <Field
                                label="Maximum uses *"
                                placeholder="e.g. 10"
                                keyboardType="numeric"
                                value={show(maxUses)}
                                error={errors.maxUses}
                                onChangeText={v => {
                                    setMaxUses(toNum(v));
                                    clear('maxUses');
                                }}
                            />
                            <Field
                                label="Expiry date *"
                                placeholder="YYYY-MM-DD"
                                keyboardType="numbers-and-punctuation"
                                maxLength={10}
                                value={expiry}
                                error={errors.expiry}
                                onChangeText={v => {
                                    setExpiry(v.replace(/[^0-9-]/g, ''));
                                    clear('expiry');
                                }}
                            />
                            <View style={styles.wrap}>
                                {EXPIRY_PRESETS.map(p => {
                                    const d = isoDate(p.days);
                                    return (
                                        <Pressable
                                            key={p.days}
                                            onPress={() => {
                                                setExpiry(d);
                                                clear('expiry');
                                            }}
                                            style={[styles.pill, expiry === d && styles.pillOn]}
                                        >
                                            <Text
                                                style={[
                                                    styles.pillText,
                                                    expiry === d && styles.pillTextOn,
                                                ]}
                                            >
                                                In {p.label}
                                            </Text>
                                        </Pressable>
                                    );
                                })}
                            </View>
                        </View>

                        <Pressable
                            onPress={handleSubmit}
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
                                <Text style={styles.submitText}>Create coupon</Text>
                            )}
                        </Pressable>
                    </ScrollView>
                </KeyboardAvoidingView>
            )}
        </View>
    );
};

export default VendorCreateCouponScreen;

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

    preview: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.sm,
        padding: spacing.md,
        borderRadius: 20,
        backgroundColor: colors.primaryLight,
    },
    previewIcon: {
        width: 46,
        height: 46,
        borderRadius: 23,
        backgroundColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    codeBox: {
        alignSelf: 'flex-start',
        paddingVertical: 3,
        paddingHorizontal: 10,
        borderRadius: radius.sm,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: colors.primary,
        backgroundColor: '#FFFFFF',
    },
    code: { fontSize: 14, fontWeight: '700', letterSpacing: 0.8, color: colors.textPrimary },
    previewDiscount: { fontSize: 18, fontWeight: '700', color: colors.primary, marginTop: 6 },
    previewSub: {
        ...typography.caption,
        fontSize: 11.5,
        color: colors.textSecondary,
        marginTop: 1,
    },

    card: {
        marginTop: spacing.md,
        padding: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(),
    },
    cardTitle: {
        fontSize: 15,
        fontWeight: '700',
        color: colors.textPrimary,
        marginBottom: spacing.md,
    },

    service: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.sm,
        marginBottom: spacing.sm,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
    },
    serviceOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
    serviceImg: { width: 44, height: 44, borderRadius: radius.md },
    serviceImgFallback: {
        backgroundColor: colors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    serviceName: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
    serviceSub: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 1 },
    radio: {
        width: 20,
        height: 20,
        borderRadius: 10,
        borderWidth: 1.5,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
    },
    radioOn: { borderColor: colors.primary, backgroundColor: colors.primary },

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
    prefix: { fontSize: 14, fontWeight: '700', color: colors.textMuted },
    input: { flex: 1, paddingVertical: 11, fontSize: 14, color: colors.textPrimary },
    error: {
        ...typography.caption,
        fontSize: 11.5,
        fontWeight: '600',
        color: colors.danger,
        marginTop: 4,
    },
    hint: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 4 },

    toggle: {
        flexDirection: 'row',
        padding: 3,
        marginBottom: spacing.md,
        borderRadius: radius.pill,
        backgroundColor: colors.border,
    },
    toggleBtn: { flex: 1, paddingVertical: 8, borderRadius: radius.pill, alignItems: 'center' },
    toggleActive: { backgroundColor: '#FFFFFF', ...shadow(0.06, 4) },
    toggleText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
    toggleTextActive: { color: colors.textPrimary },

    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: -spacing.xs },
    pill: {
        paddingVertical: 6,
        paddingHorizontal: 12,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
    },
    pillOn: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
    pillText: { fontSize: 12.5, fontWeight: '500', color: colors.textSecondary },
    pillTextOn: { fontWeight: '700', color: colors.primaryDark },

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
