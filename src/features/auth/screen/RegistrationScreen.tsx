import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
    KeyboardAvoidingView,
    Linking,
    Platform,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import {
    AppleIcon,
    Building2,
    Camera,
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ConciergeBell,
    Lock,
    UserRound,
    UserSearch,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@theme/index';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/types/RootStackParamList';
import { useAlert } from '@/providers/AlertProvider';
import { useToast } from '@/providers/ToastProvider';
import {
    useAmbassadorRegister,
    useRegister,
    useSendPhoneOtp,
    useVerifyPhoneOtp,
} from '../auth.hook';
import { SendPhoneOtpPayload, VerifyPhoneOtpPayload } from '@/services/auth/auth.type';
import { FormField, PrimaryButton, SectionTitle } from '../components/FormControls';
import ClientProfileForm from '../components/ClientProfileForm';
import VendorProfileForm from '../components/VendorProfileForm';
import OwnerProfileForm from '../components/OwnerProfilForm';
import AmbassadorProfileForm from '../components/AmbassadorProfileFrom';
import { GoogleIcon } from '@/components/BrandIcons';

/* ----------------------------- Types & data ----------------------------- */

type AccountType = 'user' | 'owner' | 'vendor' | 'ambassador';

interface AccountOption {
    key: AccountType;
    prefix: string;
    title: string;
    iconBg: string;
    renderIcon: (color: string) => React.ReactNode;
    accent: string;
    tint: string;
    border: string;
}

const ACCOUNT_OPTIONS: AccountOption[] = [
    {
        key: 'user',
        prefix: "I'm Looking to",
        title: 'Book a Venue',
        iconBg: '#FDE6CC',
        renderIcon: c => <UserSearch size={26} color={c} strokeWidth={1.8} />,
        accent: colors.primary,
        tint: '#FFF6EA',
        border: '#FAD8A4',
    },
    {
        key: 'owner',
        prefix: "I'm a",
        title: 'Venue Owner / Manager',
        iconBg: '#DCE9F9',
        renderIcon: c => <Building2 size={28} color={c} strokeWidth={1.8} />,
        accent: '#1F62B8',
        tint: '#F2F7FE',
        border: '#D5E4F7',
    },
    {
        key: 'vendor',
        prefix: "I'm a",
        title: 'Service Vendor',
        iconBg: '#DDF0DE',
        renderIcon: c => (
            <View>
                <ConciergeBell size={28} color={c} strokeWidth={1.8} />
                <View style={[styles.miniBadge, { backgroundColor: c }]}>
                    <Camera size={11} color="#FFFFFF" strokeWidth={2.2} />
                </View>
            </View>
        ),
        accent: '#2F7D32',
        tint: '#F3FAF3',
        border: '#D6EBD7',
    },
    {
        key: 'ambassador',
        prefix: "I'm a",
        title: 'Venue Ambassador',
        iconBg: '#E9DFF6',
        renderIcon: c => <UserRound size={28} color={c} strokeWidth={1.8} />,
        accent: '#6A2FB5',
        tint: '#F8F5FD',
        border: '#E3D9F3',
    },
];

const STEPS = ['Mobile', 'Verify', 'Profile', 'Complete'];
const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;
const COUNTRY_CODE = '+91';

const glow = (color: string, opacity = 0.25, blur = 10) =>
    Platform.select({
        ios: {
            shadowColor: color,
            shadowOpacity: opacity,
            shadowRadius: blur,
            shadowOffset: { width: 0, height: 4 },
        },
        android: { elevation: 3 },
    });

/* ------------------------------ Sub-components ------------------------------ */

const Stepper: React.FC<{ current: number }> = ({ current }) => (
    <View style={styles.stepper}>
        {STEPS.map((label, i) => {
            const index = i + 1;
            const active = index === current;
            const done = index < current;
            return (
                <View key={label} style={styles.stepCol}>
                    <View style={styles.stepRow}>
                        <View
                            style={[
                                styles.connector,
                                i === 0 && styles.connectorHidden,
                                (done || active) && i !== 0 && styles.connectorActive,
                            ]}
                        />
                        <View
                            style={[
                                styles.stepCircle,
                                (active || done) && styles.stepCircleActive,
                                active && styles.stepCircleCurrent,
                            ]}
                        >
                            {done ? (
                                <Check size={20} color={colors.textOnPrimary} strokeWidth={3} />
                            ) : (
                                <Text
                                    style={[styles.stepNumber, active && styles.stepNumberActive]}
                                >
                                    {index}
                                </Text>
                            )}
                        </View>
                        <View
                            style={[
                                styles.connector,
                                i === STEPS.length - 1 && styles.connectorHidden,
                                done && styles.connectorActive,
                            ]}
                        />
                    </View>
                    <Text style={[styles.stepLabel, (active || done) && styles.stepLabelActive]}>
                        {label}
                    </Text>
                </View>
            );
        })}
    </View>
);

const AccountCard: React.FC<{
    option: AccountOption;
    selected: boolean;
    onPress: () => void;
}> = ({ option, selected, onPress }) => (
    <Pressable
        onPress={onPress}
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        style={({ pressed }) => [
            styles.card,
            { backgroundColor: option.tint, borderColor: option.border },
            selected && [{ borderColor: option.accent }, glow(option.accent, 0.22, 10)],
            pressed && { opacity: 0.9 },
        ]}
    >
        <View style={[styles.cardIcon, { backgroundColor: option.iconBg }]}>
            {option.renderIcon(option.accent)}
        </View>
        <View style={styles.cardTextWrap}>
            <Text style={styles.cardPrefix}>{option.prefix}</Text>
            <Text style={[styles.cardTitle, { color: option.accent }]}>{option.title}</Text>
        </View>
        <View
            style={[
                styles.radio,
                selected && { backgroundColor: option.accent, borderColor: option.accent },
            ]}
        >
            {selected && <Check size={16} color="#FFFFFF" strokeWidth={3} />}
        </View>
    </Pressable>
);

/* --------------------------------- Screen --------------------------------- */

type RegistrationScreenProps = NativeStackScreenProps<RootStackParamList, 'Register'>;

const RegistrationScreen = ({ navigation }: RegistrationScreenProps) => {
    const alert = useAlert();
    const toast = useToast();
    const [step, setStep] = useState(1);
    const [name, setName] = useState('');
    const [mobile, setMobile] = useState('');
    const [accountType, setAccountType] = useState<AccountType>('user');
    const [otp, setOtp] = useState('');
    const [seconds, setSeconds] = useState(0);
    const [focused, setFocused] = useState(false);
    const otpRef = useRef<TextInput>(null);

    const { mutate: sendPhoneOtp, isPending: sending } = useSendPhoneOtp();
    const { mutate: verifyPhoneOtp, isPending: verifying } = useVerifyPhoneOtp();
    const { mutate: register, isPending: registering } = useRegister();
    const { mutate: registerAmbassador, isPending: registeringAmbassador } =
        useAmbassadorRegister();

    const isValid = useMemo(() => /^[6-9]\d{9}$/.test(mobile), [mobile]);

    useEffect(() => {
        if (seconds <= 0) return;
        const t = setTimeout(() => setSeconds(s => s - 1), 1000);
        return () => clearTimeout(t);
    }, [seconds]);

    const handleSend = (isResend = false) => {
        if (name.trim().length < 2) {
            toast.error('Please enter your full name.', 'Name required');
            return;
        }
        if (!isValid) {
            toast.error('Please enter a valid 10-digit mobile number.', 'Invalid number');
            return;
        }

        const data: SendPhoneOtpPayload = { phone: mobile, name: name.trim(), purpose: 'register' };

        sendPhoneOtp(data, {
            onSuccess: res => {
                toast.success(res?.message || 'OTP sent successfully.', 'Sent successfully');
                setOtp('');
                setSeconds(RESEND_SECONDS);
                if (!isResend) setStep(2);
            },
            onError: error => {
                toast.error(error?.message || 'Failed to send OTP.', 'Failed to send');
            },
        });
    };

    const handleVerify = () => {
        const data: VerifyPhoneOtpPayload = { phone: mobile, otp };

        verifyPhoneOtp(data, {
            onSuccess: res => {
                toast.success(res?.message || 'Phone verified successfully.');
                setStep(3);
            },
            onError: error => {
                toast.error(error?.message || 'Failed to verify OTP.', 'Verification failed');
            },
        });
    };

    const registerCallbacks = {
        onSuccess: () => setStep(4),
        onError: (error: any) => {
            toast.error(error?.message || 'Registration failed.', 'Registration failed');
        },
    };

    const handleBack = () => {
        if (step === 1 || step === 4) return navigation.goBack();
        setStep(s => s - 1);
    };

    const renderProfile = () => {
        const common = { name: name.trim(), phone: mobile, loading: registering };
        switch (accountType) {
            case 'owner':
                return (
                    <OwnerProfileForm {...common} onSubmit={p => register(p, registerCallbacks)} />
                );
            case 'vendor':
                return (
                    <VendorProfileForm {...common} onSubmit={p => register(p, registerCallbacks)} />
                );
            case 'ambassador':
                return (
                    <AmbassadorProfileForm
                        {...common}
                        loading={registeringAmbassador}
                        onSubmit={p => registerAmbassador(p, registerCallbacks)}
                    />
                );
            default:
                return (
                    <ClientProfileForm {...common} onSubmit={p => register(p, registerCallbacks)} />
                );
        }
    };

    return (
        <View style={styles.safe}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <ScrollView
                    contentContainerStyle={styles.scroll}
                    keyboardShouldPersistTaps="handled"
                    showsVerticalScrollIndicator={false}
                >
                    <View style={styles.topBar}>
                        <Pressable
                            onPress={handleBack}
                            hitSlop={10}
                            style={styles.backBtn}
                            accessibilityLabel="Go back"
                        >
                            <ChevronLeft size={22} color={colors.textPrimary} strokeWidth={2.2} />
                        </Pressable>
                    </View>

                    <View style={styles.header}>
                        <Text style={styles.title}>Create Your Account</Text>
                        <View style={styles.titleAccent} />
                        <Text style={styles.subtitle}>
                            Join RentalMeet and unlock the best venues and services near you.
                        </Text>
                    </View>

                    <Stepper current={step} />

                    {step === 1 && (
                        <View>
                            <SectionTitle top title="Your Details" />
                            <FormField
                                label="Full Name"
                                placeholder="Enter your full name"
                                value={name}
                                onChangeText={setName}
                                autoCapitalize="words"
                                icon={<UserRound size={20} color={colors.textSecondary} />}
                            />

                            <SectionTitle
                                title="Enter Mobile Number"
                                hint="We will send you a 6-digit OTP to verify your number."
                            />
                            <View style={[styles.phoneBox, focused && styles.phoneBoxFocused]}>
                                <View style={styles.countryWrap}>
                                    <Text style={styles.flag}>🇮🇳</Text>
                                    <Text style={styles.countryCode}>{COUNTRY_CODE}</Text>
                                    <ChevronDown
                                        size={16}
                                        color={colors.textSecondary}
                                        style={styles.caret}
                                    />
                                </View>
                                <TextInput
                                    style={styles.phoneInput}
                                    placeholder="Enter Mobile Number"
                                    placeholderTextColor={colors.textMuted}
                                    keyboardType="number-pad"
                                    maxLength={10}
                                    value={mobile}
                                    onChangeText={t => setMobile(t.replace(/[^0-9]/g, ''))}
                                    onFocus={() => setFocused(true)}
                                    onBlur={() => setFocused(false)}
                                    returnKeyType="done"
                                />
                                {isValid && (
                                    <View style={styles.validTick}>
                                        <Check size={14} color="#FFFFFF" strokeWidth={3} />
                                    </View>
                                )}
                            </View>

                            <SectionTitle
                                title="Select Account Type"
                                hint="Choose the option that best describes you."
                            />
                            <View style={styles.cards}>
                                {ACCOUNT_OPTIONS.map(o => (
                                    <AccountCard
                                        key={o.key}
                                        option={o}
                                        selected={accountType === o.key}
                                        onPress={() => setAccountType(o.key)}
                                    />
                                ))}
                            </View>

                            <PrimaryButton
                                title="Send OTP"
                                onPress={() => handleSend()}
                                loading={sending}
                            />

                            <View style={styles.orRow}>
                                <View style={styles.orLine} />
                                <Text style={styles.orText}>or continue with</Text>
                                <View style={styles.orLine} />
                            </View>

                            <View style={styles.socialRow}>
                                <Pressable
                                    style={({ pressed }) => [
                                        styles.socialBtn,
                                        pressed && styles.socialBtnPressed,
                                    ]}
                                    onPress={() =>
                                        alert.info('Coming Soon', 'Google login coming soon.')
                                    }
                                >
                                    <GoogleIcon size={20} />
                                    <Text style={styles.socialText}>Google</Text>
                                </Pressable>
                                <Pressable
                                    style={({ pressed }) => [
                                        styles.socialBtn,
                                        pressed && styles.socialBtnPressed,
                                    ]}
                                    onPress={() =>
                                        alert.info('Coming Soon', 'Apple login coming soon.')
                                    }
                                >
                                    <AppleIcon size={20} color={colors.textPrimary} />
                                    <Text style={styles.socialText}>Apple</Text>
                                </Pressable>
                            </View>

                            <View style={styles.termsRow}>
                                <Lock size={16} color={colors.textMuted} style={styles.termsIcon} />
                                <Text style={styles.terms}>
                                    By continuing, you agree to our{' '}
                                    <Text
                                        style={styles.link}
                                        onPress={() =>
                                            Linking.openURL('https://rentalmeet.com/terms')
                                        }
                                    >
                                        Terms & Conditions
                                    </Text>
                                    {'\n'}and{' '}
                                    <Text
                                        style={styles.link}
                                        onPress={() =>
                                            Linking.openURL('https://rentalmeet.com/privacy')
                                        }
                                    >
                                        Privacy Policy
                                    </Text>
                                    .
                                </Text>
                            </View>
                        </View>
                    )}

                    {step === 2 && (
                        <View>
                            <SectionTitle
                                top
                                title="Verify Your Number"
                                hint={`Enter the 6-digit OTP sent to ${COUNTRY_CODE} ${mobile}`}
                            />

                            <Pressable
                                style={styles.otpRow}
                                onPress={() => otpRef.current?.focus()}
                            >
                                {Array.from({ length: OTP_LENGTH }).map((_, i) => (
                                    <View
                                        key={i}
                                        style={[
                                            styles.otpBox,
                                            !!otp[i] && styles.otpBoxFilled,
                                            otp.length === i && styles.otpBoxActive,
                                        ]}
                                    >
                                        <Text style={styles.otpDigit}>{otp[i] ?? ''}</Text>
                                    </View>
                                ))}
                            </Pressable>
                            <TextInput
                                ref={otpRef}
                                autoFocus
                                value={otp}
                                onChangeText={t =>
                                    setOtp(t.replace(/[^0-9]/g, '').slice(0, OTP_LENGTH))
                                }
                                keyboardType="number-pad"
                                maxLength={OTP_LENGTH}
                                textContentType="oneTimeCode"
                                autoComplete="sms-otp"
                                style={styles.otpHidden}
                            />

                            <PrimaryButton
                                title="Verify OTP"
                                onPress={handleVerify}
                                loading={verifying}
                                disabled={otp.length !== OTP_LENGTH}
                            />

                            <View style={styles.resendRow}>
                                {seconds > 0 ? (
                                    <Text style={styles.resendMuted}>Resend OTP in {seconds}s</Text>
                                ) : (
                                    <Pressable onPress={() => handleSend(true)} disabled={sending}>
                                        <Text style={styles.link}>
                                            {sending ? 'Sending...' : 'Resend OTP'}
                                        </Text>
                                    </Pressable>
                                )}
                                <Pressable onPress={() => setStep(1)}>
                                    <Text style={styles.link}>Change number</Text>
                                </Pressable>
                            </View>
                        </View>
                    )}

                    {step === 3 && renderProfile()}

                    {step === 4 && (
                        <View style={styles.doneWrap}>
                            <View style={styles.doneHaloOuter}>
                                <View style={styles.doneHaloInner}>
                                    <CheckCircle2
                                        size={64}
                                        color={colors.primary}
                                        strokeWidth={1.6}
                                    />
                                </View>
                            </View>
                            <Text style={styles.doneTitle}>You're all set!</Text>
                            <Text style={styles.doneText}>
                                {accountType === 'ambassador'
                                    ? 'Your application has been submitted. Our team will review it and get back to you soon.'
                                    : 'Your account has been created. Log in to start using RentalMeet.'}
                            </Text>
                            <View style={styles.doneBtn}>
                                <PrimaryButton
                                    title="Continue to Login"
                                    onPress={() => navigation.popToTop()}
                                />
                            </View>
                        </View>
                    )}
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
};

export default RegistrationScreen;

/* --------------------------------- Styles --------------------------------- */

const styles = StyleSheet.create({
    flex: { flex: 1 },
    safe: { flex: 1, backgroundColor: colors.background },
    scroll: { paddingHorizontal: spacing.xl, paddingBottom: spacing.xxl },

    topBar: { paddingTop: spacing.md },
    backBtn: {
        width: 40,
        height: 40,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
        ...glow('#000000', 0.08, 6),
    },
    header: { alignItems: 'center', paddingTop: spacing.md },
    title: {
        ...typography.h2,
        fontSize: 26,
        fontWeight: '700',
        color: colors.textPrimary,
        textAlign: 'center',
    },
    titleAccent: {
        width: 44,
        height: 4,
        borderRadius: 2,
        backgroundColor: colors.primary,
        marginTop: spacing.sm,
    },
    subtitle: {
        ...typography.body,
        fontSize: 15,
        lineHeight: 23,
        color: colors.textSecondary,
        textAlign: 'center',
        marginTop: spacing.md,
        paddingHorizontal: spacing.lg,
    },

    stepper: { flexDirection: 'row', marginTop: spacing.xl, marginBottom: spacing.xl },
    stepCol: { flex: 1, alignItems: 'center' },
    stepRow: { flexDirection: 'row', alignItems: 'center', width: '100%' },
    connector: { flex: 1, height: 3, borderRadius: 2, backgroundColor: colors.divider },
    connectorActive: { backgroundColor: colors.primary },
    connectorHidden: { backgroundColor: 'transparent' },
    stepCircle: {
        width: 44,
        height: 44,
        borderRadius: radius.pill,
        borderWidth: 1.5,
        borderColor: colors.divider,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
    },
    stepCircleActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    stepCircleCurrent: { borderWidth: 4, borderColor: '#FDE6CC', ...glow(colors.primary, 0.4, 10) },
    stepNumber: { ...typography.subtitle, color: colors.textSecondary },
    stepNumberActive: { color: colors.textOnPrimary, fontWeight: '700' },
    stepLabel: { ...typography.body, fontSize: 14, color: colors.textMuted, marginTop: spacing.sm },
    stepLabelActive: { color: colors.textPrimary, fontWeight: '600' },

    phoneBox: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 58,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.sm,
        ...glow('#000000', 0.06, 6),
    },
    phoneBoxFocused: { borderColor: colors.primary, borderWidth: 1.5 },
    countryWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 42,
        paddingHorizontal: spacing.md,
        borderRadius: 10,
        backgroundColor: 'rgba(0,0,0,0.04)',
    },
    flag: { fontSize: 20, marginRight: spacing.sm },
    countryCode: { ...typography.subtitle, fontSize: 16, color: colors.textPrimary },
    caret: { marginLeft: spacing.xs },
    phoneInput: {
        flex: 1,
        ...typography.subtitle,
        fontSize: 16,
        color: colors.textPrimary,
        paddingVertical: 0,
        paddingHorizontal: spacing.md,
        letterSpacing: 0.5,
    },
    validTick: {
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: '#2F7D32',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.sm,
    },

    cards: { gap: spacing.md },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1.5,
        borderRadius: radius.md,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        minHeight: 78,
    },
    cardIcon: {
        width: 52,
        height: 52,
        borderRadius: radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardTextWrap: { flex: 1, marginLeft: spacing.lg },
    cardPrefix: {
        ...typography.subtitle,
        fontSize: 15,
        lineHeight: 20,
        color: colors.textSecondary,
    },
    cardTitle: { fontSize: 19, fontWeight: '700', lineHeight: 26 },
    radio: {
        width: 28,
        height: 28,
        borderRadius: radius.pill,
        borderWidth: 2,
        borderColor: colors.divider,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
    },
    miniBadge: {
        position: 'absolute',
        right: -8,
        bottom: -6,
        width: 18,
        height: 18,
        borderRadius: radius.pill,
        borderWidth: 1.5,
        borderColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
    },

    orRow: { flexDirection: 'row', alignItems: 'center', marginVertical: spacing.xl },
    orLine: { flex: 1, height: 1, backgroundColor: colors.divider },
    orText: {
        ...typography.body,
        fontSize: 14,
        color: colors.textMuted,
        marginHorizontal: spacing.lg,
    },
    socialRow: { flexDirection: 'row', gap: spacing.md },
    socialBtn: {
        flex: 1,
        height: 54,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.md,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.sm,
        ...glow('#000000', 0.06, 6),
    },
    socialBtnPressed: { backgroundColor: 'rgba(0,0,0,0.03)' },
    socialText: { ...typography.body, fontSize: 15, color: colors.textPrimary, fontWeight: '600' },

    termsRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: spacing.xl,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.md,
        backgroundColor: 'rgba(0,0,0,0.03)',
    },
    termsIcon: { marginRight: spacing.sm },
    terms: { ...typography.body, color: colors.textSecondary, textAlign: 'center', lineHeight: 23 },
    link: { ...typography.subtitle, fontSize: 15, color: colors.primary },

    otpRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
    otpBox: {
        flex: 1,
        height: 60,
        borderWidth: 1.5,
        borderColor: colors.border,
        borderRadius: radius.md,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
    },
    otpBoxFilled: { borderColor: colors.primary, backgroundColor: '#FFF6EA' },
    otpBoxActive: { borderColor: colors.primary, ...glow(colors.primary, 0.3, 8) },
    otpDigit: { ...typography.h2, fontSize: 24, fontWeight: '700', color: colors.textPrimary },
    otpHidden: { position: 'absolute', opacity: 0, height: 1, width: 1 },
    resendRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xl },
    resendMuted: { ...typography.body, color: colors.textSecondary },

    doneWrap: { alignItems: 'center', paddingTop: spacing.xl },
    doneHaloOuter: {
        width: 148,
        height: 148,
        borderRadius: 74,
        backgroundColor: '#FFF6EA',
        alignItems: 'center',
        justifyContent: 'center',
    },
    doneHaloInner: {
        width: 112,
        height: 112,
        borderRadius: 56,
        backgroundColor: '#FDE6CC',
        alignItems: 'center',
        justifyContent: 'center',
    },
    doneTitle: {
        ...typography.h2,
        fontSize: 24,
        fontWeight: '700',
        color: colors.textPrimary,
        marginTop: spacing.xl,
    },
    doneText: {
        ...typography.body,
        color: colors.textSecondary,
        textAlign: 'center',
        marginTop: spacing.md,
        paddingHorizontal: spacing.lg,
    },
    doneBtn: { width: '100%', marginTop: spacing.xl },
});
