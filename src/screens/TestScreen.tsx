import React, { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { radius, shadows, theme } from '../theme';
import { useAlert } from '@context/AlertProvider';
import { useToast } from '@context/ToastProvider';

const { colors, spacing, typography, status } = theme;

/* -------------------------------------------------------------------------- */
/*                               Small UI helpers                             */
/* -------------------------------------------------------------------------- */

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <View style={styles.section}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={styles.sectionBody}>{children}</View>
    </View>
);

interface TestButtonProps {
    label: string;
    onPress: () => void;
    color?: string;
    textColor?: string;
    outline?: boolean;
}

const TestButton: React.FC<TestButtonProps> = ({
    label,
    onPress,
    color = colors.primary,
    textColor = colors.white,
    outline,
}) => (
    <Pressable
        onPress={onPress}
        style={({ pressed }) => [
            styles.btn,
            outline
                ? { borderWidth: 1.5, borderColor: color, backgroundColor: colors.surface }
                : { backgroundColor: color },
            { transform: [{ scale: pressed ? 0.96 : 1 }] },
        ]}
    >
        <Text style={[styles.btnText, { color: outline ? color : textColor }]}>{label}</Text>
    </Pressable>
);

/* -------------------------------------------------------------------------- */
/*                                   Screen                                   */
/* -------------------------------------------------------------------------- */

export default function TestScreen() {
    const toast = useToast();
    const alert = useAlert();
    const [lastResult, setLastResult] = useState<string>('—');

    /* ------------------------------- Toast tests ------------------------------ */
    const toastWithAction = () =>
        toast.showToast({
            type: 'success',
            title: 'Venue saved',
            message: 'The Landmark Banquet was added to favorites.',
            action: { label: 'Undo', onPress: () => setLastResult('Toast action: Undo pressed') },
        });

    const toastBottom = () =>
        toast.showToast({
            type: 'info',
            message: 'Showing at the bottom of the screen',
            position: 'bottom',
        });

    const toastSticky = () =>
        toast.showToast({
            type: 'warning',
            title: 'Sticky toast',
            message: 'Duration is 0, so tap or swipe to dismiss.',
            duration: 0,
        });

    const toastStack = () => {
        toast.success('Booking confirmed', 'Booking #RM123456');
        setTimeout(() => toast.info('Invoice sent to your email'), 250);
        setTimeout(() => toast.warning('Payment due in 2 days'), 500);
        setTimeout(() => toast.error('Could not sync calendar'), 750);
    };

    const toastLongText = () =>
        toast.error(
            'This is a very long toast message to check how the card wraps text and clamps it to three lines so the layout never breaks on small screens.',
            'Long message',
        );

    /* ------------------------------- Alert tests ------------------------------ */
    const alertConfirm = async () => {
        const ok = await alert.confirm({
            title: 'Cancel booking?',
            message: 'Your booking for 20 Dec 2026 will be cancelled.',
            confirmText: 'Yes, cancel',
            cancelText: 'Keep it',
        });
        setLastResult(`Confirm result: ${ok ? 'CONFIRMED' : 'CANCELLED / DISMISSED'}`);
    };

    const alertDestructive = async () => {
        const ok = await alert.confirm({
            title: 'Delete venue listing?',
            message: 'This action cannot be undone.',
            confirmText: 'Delete',
            destructive: true,
        });
        setLastResult(`Delete result: ${ok ? 'DELETED' : 'CANCELLED / DISMISSED'}`);
    };

    const alertThreeButtons = () =>
        alert.showAlert({
            type: 'info',
            title: 'Share invoice',
            message: 'Choose how you want to share your invoice.',
            buttons: [
                { text: 'WhatsApp', onPress: () => setLastResult('Shared via WhatsApp') },
                { text: 'Email', onPress: () => setLastResult('Shared via Email') },
                {
                    text: 'Cancel',
                    style: 'cancel',
                    onPress: () => setLastResult('Share cancelled'),
                },
            ],
        });

    const alertNotDismissible = () =>
        alert.showAlert({
            type: 'warning',
            title: 'Session expiring',
            message: 'Backdrop tap and close icon are disabled. Use the button.',
            dismissible: false,
            buttons: [{ text: 'Stay logged in', onPress: () => setLastResult('Session extended') }],
        });

    const alertQueue = () => {
        alert.success('Step 1 of 3', 'First alert in the queue.');
        alert.info('Step 2 of 3', 'Shows after you close the first.');
        alert.warning('Step 3 of 3', 'Last one in the queue.');
    };

    const alertThenToast = async () => {
        const ok = await alert.confirm({
            title: 'Remove from saved?',
            message: 'The venue will be removed from your favorites.',
            confirmText: 'Remove',
        });
        if (ok) {
            toast.success('Removed from saved venues');
        } else {
            toast.info('Kept in saved venues');
        }
    };

    /* --------------------------------- Render --------------------------------- */
    return (
        <SafeAreaView style={styles.root}>
            <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
                <Text style={styles.heading}>Alert & Toast Tests</Text>
                <Text style={styles.sub}>Try every type and behavior of the two providers.</Text>

                <View style={styles.resultCard}>
                    <Text style={styles.resultLabel}>Last result</Text>
                    <Text style={styles.resultValue}>{lastResult}</Text>
                </View>

                {/* ------------------------------- Toasts ------------------------------- */}
                <Section title="Toast · types">
                    <TestButton
                        label="Success"
                        color={status.success.color}
                        onPress={() =>
                            toast.success('Your venue has been booked', 'Booking confirmed')
                        }
                    />
                    <TestButton
                        label="Error"
                        color={status.error.color}
                        onPress={() => toast.error('Payment failed. Please try again.', 'Oops')}
                    />
                    <TestButton
                        label="Warning"
                        color={status.warning.color}
                        textColor={colors.secondary}
                        onPress={() => toast.warning('Only 2 dates left in December', 'Hurry up')}
                    />
                    <TestButton
                        label="Info"
                        color={status.info.color}
                        onPress={() => toast.info('Vendors will contact you within 24 hours')}
                    />
                </Section>

                <Section title="Toast · behavior">
                    <TestButton label="With action" outline onPress={toastWithAction} />
                    <TestButton label="Bottom position" outline onPress={toastBottom} />
                    <TestButton label="Sticky (no timer)" outline onPress={toastSticky} />
                    <TestButton label="Stack of 4" outline onPress={toastStack} />
                    <TestButton label="Long text" outline onPress={toastLongText} />
                    <TestButton
                        label="Hide all"
                        outline
                        color={colors.slate}
                        onPress={toast.hideAll}
                    />
                </Section>

                {/* ------------------------------- Alerts ------------------------------- */}
                <Section title="Alert · types">
                    <TestButton
                        label="Success"
                        color={status.success.color}
                        onPress={() =>
                            alert.success('Booking confirmed!', 'Your venue has been booked.')
                        }
                    />
                    <TestButton
                        label="Error"
                        color={status.error.color}
                        onPress={() =>
                            alert.error('Something went wrong', 'Please try again later.')
                        }
                    />
                    <TestButton
                        label="Warning"
                        color={status.warning.color}
                        textColor={colors.secondary}
                        onPress={() =>
                            alert.warning('Slot almost full', 'Only a few dates are left.')
                        }
                    />
                    <TestButton
                        label="Info"
                        color={status.info.color}
                        onPress={() =>
                            alert.info('Heads up', 'Prices may change based on the season.')
                        }
                    />
                </Section>

                <Section title="Alert · behavior">
                    <TestButton label="Confirm (Promise)" outline onPress={alertConfirm} />
                    <TestButton
                        label="Destructive confirm"
                        outline
                        color={status.error.color}
                        onPress={alertDestructive}
                    />
                    <TestButton label="3 buttons (stacked)" outline onPress={alertThreeButtons} />
                    <TestButton label="Not dismissible" outline onPress={alertNotDismissible} />
                    <TestButton label="Queue of 3" outline onPress={alertQueue} />
                    <TestButton label="Alert then Toast" outline onPress={alertThenToast} />
                </Section>

                <Section title="Combined">
                    <TestButton
                        label="Toast + Alert together"
                        onPress={() => {
                            toast.info('A toast is showing behind the alert');
                            alert.success('Both at once', 'Check the layering.');
                        }}
                    />
                </Section>
            </ScrollView>
        </SafeAreaView>
    );
}

/* -------------------------------------------------------------------------- */
/*                                   Styles                                   */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: colors.surfaceAlt,
    },
    content: {
        padding: theme.sizes.screenPadding,
        paddingBottom: spacing.xxl * 2,
    },
    heading: {
        ...typography.h2,
        marginTop: spacing.lg,
    },
    sub: {
        ...typography.body,
        marginTop: spacing.xs,
        marginBottom: spacing.lg,
    },
    resultCard: {
        backgroundColor: colors.primarySoft,
        borderRadius: radius.lg,
        padding: spacing.lg,
        marginBottom: spacing.lg,
        borderWidth: 1,
        borderColor: colors.primary,
    },
    resultLabel: {
        ...typography.caption,
        color: colors.primaryDark,
        fontFamily: theme.fontFamily.semibold,
    },
    resultValue: {
        ...typography.bodyStrong,
        marginTop: spacing.xs,
    },
    section: {
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: spacing.lg,
        marginBottom: spacing.lg,
        ...shadows.card,
    },
    sectionTitle: {
        ...typography.title,
        marginBottom: spacing.md,
    },
    sectionBody: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing.sm,
    },
    btn: {
        height: 44,
        paddingHorizontal: spacing.lg,
        borderRadius: radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
    },
    btnText: {
        ...typography.label,
        fontFamily: theme.fontFamily.semibold,
    },
});
