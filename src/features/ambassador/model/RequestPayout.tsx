import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Banknote, Check, Landmark, Smartphone, X } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { useToast } from '@/providers/ToastProvider';
import { useRequestPayout } from '../ambassador.hook';
import { RequestPayoutPayload } from '@/services/ambassdor/ambassdor.type';

type BankDetails = {
    accountHolderName: string;
    bankName: string;
    accountNumber: string;
    ifscCode: string;
};

interface RequestPayoutProps {
    visible: boolean;
    onClose: () => void;
    upiId?: string;
    bankDetails?: Partial<BankDetails>;
    walletBalance?: number;
}

type Method = RequestPayoutPayload['payoutMethod'];

const formatINR = (value: number): string => {
    const s = Math.round(value || 0).toString();
    const rest = s.slice(0, -3);
    return `₹${rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},` : ''}${s.slice(-3)}`;
};

const mask = (v?: string) =>
    v && v.length > 4 ? `${'•'.repeat(v.length - 4)}${v.slice(-4)}` : v || '';

const RequestPayoutModal = ({
    visible,
    onClose,
    upiId,
    bankDetails,
    walletBalance,
}: RequestPayoutProps) => {
    const insets = useSafeAreaInsets();
    const toast = useToast();
    const { mutate: requestPayout, isPending } = useRequestPayout();

    const bank: BankDetails = {
        accountHolderName: bankDetails?.accountHolderName ?? '',
        bankName: bankDetails?.bankName ?? '',
        accountNumber: bankDetails?.accountNumber ?? '',
        ifscCode: bankDetails?.ifscCode ?? '',
    };
    const upi = (upiId ?? '').trim();
    const hasUpi = !!upi;
    const hasBank = !!(bank.accountNumber && bank.ifscCode && bank.accountHolderName);

    const [amount, setAmount] = useState('');
    const [method, setMethod] = useState<Method>('UPI');
    const [error, setError] = useState('');

    useEffect(() => {
        if (!visible) return;
        setAmount('');
        setError('');
        setMethod(hasUpi ? 'UPI' : hasBank ? 'Bank Transfer' : 'UPI');
    }, [visible, hasUpi, hasBank]);

    const methodAvailable = method === 'UPI' ? hasUpi : hasBank;
    const noDetails = !hasUpi && !hasBank;

    const handleSubmit = () => {
        const value = Number(amount);
        if (!value || value <= 0) return setError('Enter a valid amount');
        if (walletBalance != null && value > walletBalance)
            return setError(`Amount cannot exceed your balance (${formatINR(walletBalance)})`);
        if (!methodAvailable) return setError('Selected payout method has no saved details');

        const payload: RequestPayoutPayload = {
            amount: String(value),
            payoutMethod: method,
            upiId: upi,
            bankDetails: bank,
        };
        requestPayout(payload, {
            onSuccess: () => {
                toast.success('Your payout request has been submitted.', 'Payout requested');
                onClose();
            },
            onError: (err: any) =>
                toast.error(err?.message || 'Could not request payout.', 'Request failed'),
        });
    };

    const Option: React.FC<{
        m: Method;
        label: string;
        detail: string;
        available: boolean;
        Icon: typeof Smartphone;
    }> = ({ m, label, detail, available, Icon }) => {
        const on = method === m;
        return (
            <Pressable
                disabled={!available}
                onPress={() => {
                    setMethod(m);
                    setError('');
                }}
                style={[
                    styles.option,
                    on && available && styles.optionOn,
                    !available && { opacity: 0.55 },
                ]}
            >
                <View
                    style={[
                        styles.optionIcon,
                        { backgroundColor: on && available ? '#FDE6CC' : colors.border },
                    ]}
                >
                    <Icon
                        size={18}
                        color={on && available ? colors.primary : colors.textMuted}
                        strokeWidth={1.9}
                    />
                </View>
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                    <Text style={styles.optionTitle}>{label}</Text>
                    <Text
                        style={[styles.optionSub, !available && { color: colors.danger }]}
                        numberOfLines={1}
                    >
                        {available ? detail : 'Not added'}
                    </Text>
                </View>
                <View style={[styles.radio, on && available && styles.radioOn]}>
                    {on && available && <Check size={12} color="#FFFFFF" strokeWidth={3.5} />}
                </View>
            </Pressable>
        );
    };

    return (
        <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
            <KeyboardAvoidingView
                style={styles.flex}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            >
                <Pressable style={styles.overlay} onPress={onClose} />
                <View style={[styles.sheet, { paddingBottom: insets.bottom + spacing.lg }]}>
                    <View style={styles.handle} />
                    <View style={styles.head}>
                        <View style={styles.headIcon}>
                            <Banknote size={20} color={colors.primary} strokeWidth={1.9} />
                        </View>
                        <View style={{ flex: 1, marginLeft: spacing.md }}>
                            <Text style={styles.title}>Request payout</Text>
                            <Text style={styles.subtitle}>
                                Withdraw your earnings to your account
                            </Text>
                        </View>
                        <Pressable onPress={onClose} hitSlop={8} style={styles.closeBtn}>
                            <X size={18} color={colors.textPrimary} strokeWidth={2.2} />
                        </Pressable>
                    </View>

                    <ScrollView
                        showsVerticalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                    >
                        {walletBalance != null && (
                            <View style={styles.balance}>
                                <Text style={styles.balanceLabel}>Available balance</Text>
                                <Text style={styles.balanceValue}>{formatINR(walletBalance)}</Text>
                            </View>
                        )}

                        <Text style={styles.label}>Amount *</Text>
                        <View style={[styles.inputBox, !!error && styles.inputError]}>
                            <Text style={styles.prefix}>₹</Text>
                            <TextInput
                                style={styles.input}
                                value={amount}
                                keyboardType="numeric"
                                placeholder="Enter amount"
                                placeholderTextColor={colors.textMuted}
                                onChangeText={v => {
                                    setAmount(v.replace(/\D/g, ''));
                                    setError('');
                                }}
                            />
                            {walletBalance != null && walletBalance > 0 && (
                                <Pressable
                                    hitSlop={8}
                                    onPress={() => setAmount(String(Math.floor(walletBalance)))}
                                >
                                    <Text style={styles.max}>MAX</Text>
                                </Pressable>
                            )}
                        </View>
                        {!!error && <Text style={styles.error}>{error}</Text>}

                        <Text style={[styles.label, { marginTop: spacing.md }]}>
                            Payout method *
                        </Text>
                        <Option
                            m="UPI"
                            label="UPI"
                            detail={upi}
                            available={hasUpi}
                            Icon={Smartphone}
                        />
                        <Option
                            m="Bank Transfer"
                            label="Bank transfer"
                            detail={[bank.bankName, mask(bank.accountNumber)]
                                .filter(Boolean)
                                .join(' · ')}
                            available={hasBank}
                            Icon={Landmark}
                        />

                        {noDetails && (
                            <View style={styles.warn}>
                                <Text style={styles.warnText}>
                                    No payout details found. Add your UPI ID or bank details in your
                                    profile first.
                                </Text>
                            </View>
                        )}

                        {method === 'Bank Transfer' && hasBank && (
                            <View style={styles.detailCard}>
                                {[
                                    ['Account holder', bank.accountHolderName],
                                    ['Bank', bank.bankName],
                                    ['Account no.', mask(bank.accountNumber)],
                                    ['IFSC', bank.ifscCode],
                                ]
                                    .filter(([, v]) => !!v)
                                    .map(([k, v]) => (
                                        <View key={k} style={styles.detailRow}>
                                            <Text style={styles.detailKey}>{k}</Text>
                                            <Text style={styles.detailVal}>{v}</Text>
                                        </View>
                                    ))}
                            </View>
                        )}

                        <Pressable
                            onPress={handleSubmit}
                            disabled={isPending || noDetails}
                            style={({ pressed }) => [
                                styles.submit,
                                pressed && { backgroundColor: colors.primaryDark },
                                (isPending || noDetails) && { opacity: 0.6 },
                            ]}
                        >
                            {isPending ? (
                                <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                                <Text style={styles.submitText}>
                                    {amount
                                        ? `Request ${formatINR(Number(amount))}`
                                        : 'Request payout'}
                                </Text>
                            )}
                        </Pressable>
                    </ScrollView>
                </View>
            </KeyboardAvoidingView>
        </Modal>
    );
};

export default RequestPayoutModal;

const styles = StyleSheet.create({
    flex: { flex: 1, justifyContent: 'flex-end' },
    overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.45)' },
    sheet: {
        maxHeight: '88%',
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        backgroundColor: colors.background,
    },
    handle: {
        alignSelf: 'center',
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: colors.border,
        marginBottom: spacing.md,
    },

    head: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
    headIcon: {
        width: 42,
        height: 42,
        borderRadius: 21,
        backgroundColor: colors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: { ...typography.h2, fontSize: 18, fontWeight: '700', color: colors.textPrimary },
    subtitle: { ...typography.caption, fontSize: 12, color: colors.textSecondary, marginTop: 1 },
    closeBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        borderWidth: 1,
        borderColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
    },

    balance: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: spacing.md,
        marginBottom: spacing.md,
        borderRadius: radius.lg,
        backgroundColor: colors.primaryLight,
    },
    balanceLabel: { ...typography.caption, fontSize: 12, color: colors.textSecondary },
    balanceValue: { fontSize: 18, fontWeight: '700', color: colors.textPrimary },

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
    prefix: { fontSize: 16, fontWeight: '700', color: colors.textMuted },
    input: {
        flex: 1,
        paddingVertical: 12,
        fontSize: 16,
        fontWeight: '600',
        color: colors.textPrimary,
    },
    max: { fontSize: 12.5, fontWeight: '700', color: colors.primary },
    error: {
        ...typography.caption,
        fontSize: 11.5,
        fontWeight: '600',
        color: colors.danger,
        marginTop: 4,
    },

    option: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.md,
        marginBottom: spacing.sm,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.background,
    },
    optionOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
    optionIcon: {
        width: 38,
        height: 38,
        borderRadius: 19,
        alignItems: 'center',
        justifyContent: 'center',
    },
    optionTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary },
    optionSub: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 1 },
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

    warn: {
        padding: spacing.md,
        borderRadius: radius.md,
        backgroundColor: '#FBEBC8',
        marginBottom: spacing.sm,
    },
    warnText: { fontSize: 12, fontWeight: '600', color: '#B7791F' },

    detailCard: {
        padding: spacing.md,
        borderRadius: radius.md,
        backgroundColor: colors.primarySoft,
        marginBottom: spacing.sm,
    },
    detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
    detailKey: { ...typography.caption, fontSize: 12, color: colors.textMuted },
    detailVal: { fontSize: 12.5, fontWeight: '600', color: colors.textPrimary },

    submit: {
        alignItems: 'center',
        justifyContent: 'center',
        height: 48,
        marginTop: spacing.md,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
    },
    submitText: { ...typography.button, fontSize: 15, color: colors.textOnPrimary },
});
