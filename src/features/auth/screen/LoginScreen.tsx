import React, { useState } from 'react';
import {
    Image,
    KeyboardAvoidingView,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import {
    AppleIcon,
    ChevronDown,
    ChevronLeft,
    Eye,
    EyeOff,
    Lock,
    Mail,
    ShieldCheck,
} from 'lucide-react-native';
import theme from '@theme/index';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/types/RootStackParamList';
import { useLogin } from '../auth.hook';
import { LoginPayload } from '@/services/auth/auth.type';
import DeviceInfo from 'react-native-device-info';
import { useToast } from '@/providers/ToastProvider';
import useAuthStore from '@/store/authStore';
import { GoogleIcon } from '@/components/BrandIcons';

const { colors, spacing, radius, typography, shadows } = theme;

type LoginMode = 'mobile' | 'email';

type LoginScreenProps = NativeStackScreenProps<RootStackParamList, 'Login'>;

export default function LoginScreen({ navigation }: LoginScreenProps) {
    const toast = useToast();
    const setAuth = useAuthStore.getState().setAuth;
    const [mode, setMode] = useState<LoginMode>('email');
    const [mobile, setMobile] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const { mutate: login } = useLogin();

    const handleLogin = () => {
        const deviceId = DeviceInfo.getDeviceId();

        const data: LoginPayload = {
            email,
            password,
            deviceId,
        };

        login(data, {
            onSuccess: data => {
                debugger;
                const role = data?.user?.role;
                toast.success(`${role} login successfully.`, 'Logged In');
                setAuth(data.user, data.token);

                if (role === 'customer') navigation.replace('User');
                if (role === 'owner') navigation.replace('Venue');
                if (role === 'vendor') navigation.replace('Vendor');
                if (role === 'ambassador') navigation.replace('Ambassador');
            },
            onError: error => {
                toast.error(error?.message || 'Login failed due to error', 'Login failed');
            },
        });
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
                    {/* Back */}
                    <Pressable
                        onPress={() => navigation.goBack()}
                        hitSlop={12}
                        style={styles.back}
                        accessibilityRole="button"
                        accessibilityLabel="Go back"
                    >
                        <ChevronLeft size={28} color={colors.textPrimary} />
                    </Pressable>

                    {/* Header / logo */}
                    <View style={styles.header}>
                        {/* Replace with your actual logo asset */}
                        <Image
                            source={require('../../../assets/images/logo.png')}
                            style={styles.logo}
                            resizeMode="contain"
                        />
                        <Text style={styles.tagline}>“India’s Smart Venue Booking Platform”</Text>
                    </View>

                    {/* Welcome */}
                    <View style={styles.welcome}>
                        <Text style={styles.h1}>Welcome Back!</Text>
                        <Text style={styles.subtitle}>
                            Login to continue your journey with RentalMeet.
                        </Text>
                    </View>

                    {/* Tabs */}
                    <View style={styles.tabs}>
                        {(['mobile', 'email'] as const).map(key => {
                            const active = mode === key;
                            return (
                                <Pressable
                                    key={key}
                                    onPress={() => setMode(key)}
                                    style={[styles.tab, active && styles.tabActive]}
                                    accessibilityRole="tab"
                                    accessibilityState={{ selected: active }}
                                >
                                    <Text style={[styles.tabText, active && styles.tabTextActive]}>
                                        {key === 'mobile'
                                            ? 'Login with Mobile'
                                            : 'Login with Email'}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>

                    {/* Identifier */}
                    {mode === 'mobile' ? (
                        <View style={styles.field}>
                            <Text style={styles.label}>Mobile Number</Text>
                            <View style={styles.inputRow}>
                                <Pressable
                                    style={styles.country}
                                    accessibilityLabel="Select country code"
                                >
                                    <Text style={styles.flag}>🇮🇳</Text>
                                    <Text style={styles.countryCode}>+91</Text>
                                    <ChevronDown size={16} color={colors.textSecondary} />
                                </Pressable>
                                <View style={styles.separator} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="Enter Mobile Number"
                                    placeholderTextColor={colors.textMuted}
                                    keyboardType="number-pad"
                                    maxLength={10}
                                    value={mobile}
                                    onChangeText={setMobile}
                                    textContentType="telephoneNumber"
                                />
                            </View>
                        </View>
                    ) : (
                        <View style={styles.field}>
                            <Text style={styles.label}>Email</Text>
                            <View style={styles.inputRow}>
                                <View style={styles.leadingIcon}>
                                    <Mail size={20} color={colors.textMuted} />
                                </View>
                                <TextInput
                                    style={styles.input}
                                    placeholder="Enter Email Address"
                                    placeholderTextColor={colors.textMuted}
                                    keyboardType="email-address"
                                    autoCapitalize="none"
                                    autoCorrect={false}
                                    value={email}
                                    onChangeText={setEmail}
                                    textContentType="emailAddress"
                                />
                            </View>
                        </View>
                    )}

                    {/* Password */}
                    <View style={styles.field}>
                        <Text style={styles.label}>Password</Text>
                        <View style={styles.inputRow}>
                            <View style={styles.leadingIcon}>
                                <Lock size={20} color={colors.textMuted} />
                            </View>
                            <TextInput
                                style={styles.input}
                                placeholder="Enter Password"
                                placeholderTextColor={colors.textMuted}
                                secureTextEntry={!showPassword}
                                autoCapitalize="none"
                                value={password}
                                onChangeText={setPassword}
                                textContentType="password"
                            />
                            <Pressable
                                onPress={() => setShowPassword(v => !v)}
                                hitSlop={10}
                                style={styles.eye}
                                accessibilityLabel={
                                    showPassword ? 'Hide password' : 'Show password'
                                }
                            >
                                {showPassword ? (
                                    <Eye size={22} color={colors.textMuted} />
                                ) : (
                                    <EyeOff size={22} color={colors.textMuted} />
                                )}
                            </Pressable>
                        </View>
                    </View>

                    <Pressable
                        onPress={() => console.log('forgot password')}
                        style={styles.forgot}
                        hitSlop={8}
                    >
                        <Text style={styles.link}>Forgot Password?</Text>
                    </Pressable>

                    {/* Login button */}
                    <Pressable
                        onPress={handleLogin}
                        style={({ pressed }) => [
                            styles.loginBtn,
                            shadows.button,
                            pressed && { backgroundColor: colors.primaryDark },
                        ]}
                        accessibilityRole="button"
                    >
                        <Text style={styles.loginBtnText}>Login</Text>
                    </Pressable>

                    {/* Divider */}
                    <View style={styles.dividerRow}>
                        <View style={styles.dividerLine} />
                        <Text style={styles.dividerText}>or continue with</Text>
                        <View style={styles.dividerLine} />
                    </View>

                    {/* Social */}
                    <View style={styles.socialRow}>
                        <Pressable
                            onPress={() => console.log('google login')}
                            style={({ pressed }) => [
                                styles.socialBtn,
                                pressed && styles.socialPressed,
                            ]}
                        >
                            <GoogleIcon size={20} />
                            <Text style={styles.socialText}>Continue with Google</Text>
                        </Pressable>
                        <Pressable
                            onPress={() => console.log('apple login')}
                            style={({ pressed }) => [
                                styles.socialBtn,
                                pressed && styles.socialPressed,
                            ]}
                        >
                            <AppleIcon size={20} color={colors.textPrimary} />
                            <Text style={styles.socialText}>Continue with Apple</Text>
                        </Pressable>
                    </View>

                    {/* Secure & trusted */}
                    <View style={styles.secureCard}>
                        <ShieldCheck size={44} strokeWidth={1.5} color={colors.primary} />
                        <View style={styles.secureTextWrap}>
                            <Text style={styles.secureTitle}>Secure & Trusted</Text>
                            <Text style={styles.secureBody}>
                                Your data is safe with us. We never share your information with
                                anyone.
                            </Text>
                        </View>
                    </View>

                    {/* Footer */}
                    <View style={styles.footer}>
                        <Text style={styles.footerText}>Don’t have an account? </Text>
                        <Pressable onPress={() => navigation.navigate('Register')} hitSlop={8}>
                            <Text style={[styles.link, styles.footerLink]}>Create Account</Text>
                        </Pressable>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    flex: { flex: 1 },
    safe: { flex: 1, backgroundColor: colors.background, padding: 10 },
    scroll: {
        paddingHorizontal: spacing.lg,
        paddingBottom: spacing.xl,
    },

    back: { alignItems: 'flex-start' },

    header: { alignItems: 'center', marginTop: spacing.md },
    logo: { width: 260, height: 64 },
    tagline: {
        ...typography.body,
        color: colors.textPrimary,
        marginTop: spacing.sm,
    },

    welcome: { alignItems: 'center', marginTop: spacing.xxl },
    h1: { ...typography.h1, color: colors.textPrimary },
    subtitle: {
        ...typography.body,
        fontSize: 16,
        color: colors.textSecondary,
        marginTop: spacing.sm,
        textAlign: 'center',
    },

    tabs: {
        flexDirection: 'row',
        marginTop: spacing.xl,
        borderBottomWidth: 1,
        borderBottomColor: colors.divider,
    },
    tab: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: spacing.md,
        marginBottom: -1,
        borderBottomWidth: 2,
        borderBottomColor: 'transparent',
    },
    tabActive: { borderBottomColor: colors.primary },
    tabText: { ...typography.body, fontSize: 16, color: colors.textSecondary },
    tabTextActive: { color: colors.primary, fontWeight: '500' },

    field: { marginTop: spacing.xl },
    label: {
        ...typography.body,
        fontSize: 16,
        fontWeight: '600',
        color: colors.textPrimary,
        marginBottom: spacing.sm,
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'center',
        height: 52,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.lg,
    },
    leadingIcon: { marginRight: spacing.md },
    input: {
        flex: 1,
        ...typography.body,
        fontSize: 16,
        color: colors.textPrimary,
        paddingVertical: 0,
    },
    eye: { marginLeft: spacing.sm },

    country: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    flag: { fontSize: 20 },
    countryCode: { ...typography.body, fontSize: 16, color: colors.textPrimary },
    separator: {
        width: 1,
        height: 24,
        backgroundColor: colors.divider,
        marginHorizontal: spacing.md,
    },

    forgot: { alignSelf: 'flex-end', marginTop: spacing.md },
    link: { ...typography.body, fontSize: 15, color: colors.primary, fontWeight: '500' },

    loginBtn: {
        height: 54,
        borderRadius: radius.md,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: spacing.xl,
    },
    loginBtnText: { ...typography.button, color: colors.textOnPrimary },

    dividerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.xl,
    },
    dividerLine: { flex: 1, height: 1, backgroundColor: colors.divider },
    dividerText: {
        ...typography.body,
        fontSize: 15,
        color: colors.textSecondary,
        marginHorizontal: spacing.lg,
    },

    socialRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.xl },
    socialBtn: {
        flex: 1,
        height: 52,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.sm,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.md,
        backgroundColor: colors.surface,
        paddingHorizontal: spacing.sm,
    },
    socialPressed: { backgroundColor: colors.primarySoft },
    socialText: { ...typography.body, fontSize: 13, fontWeight: '500', color: colors.textPrimary },

    secureCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.primarySoft,
        borderRadius: radius.md,
        padding: spacing.lg,
        marginTop: spacing.xl,
        gap: spacing.lg,
    },
    secureTextWrap: { flex: 1 },
    secureTitle: {
        ...typography.body,
        fontSize: 16,
        fontWeight: '600',
        color: colors.textPrimary,
    },
    secureBody: {
        ...typography.caption,
        color: colors.textSecondary,
        marginTop: spacing.xs,
    },

    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: spacing.xl,
    },
    footerText: { ...typography.body, fontSize: 15, color: colors.textPrimary },
    footerLink: { fontSize: 16 },
});
