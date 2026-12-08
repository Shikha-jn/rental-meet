import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import theme from '@theme/index';
import { useAlert } from '@providers/AlertProvider';
import { useToast } from '@providers/ToastProvider';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/types/RootStackParamList';

const { colors, spacing, radius, typography } = theme;

/** Accents match the alert / toast types */
const ACCENT = {
    success: { color: '#3F8F2F', bg: '#F4FAF1', border: '#DDEED5' },
    error: { color: '#D92D20', bg: '#FEF3F2', border: '#FAD7D3' },
    warning: { color: colors.primary, bg: colors.primarySoft, border: '#FBE6CC' },
    info: { color: '#1E6FD0', bg: '#F3F8FE', border: '#DCE8F8' },
    neutral: { color: colors.textPrimary, bg: colors.surface, border: colors.border },
} as const;

type Accent = keyof typeof ACCENT;

/* -------------------------------------------------------------------------- */
/*                               Small UI pieces                              */
/* -------------------------------------------------------------------------- */

const TestButton = ({
    label,
    accent = 'neutral',
    onPress,
}: {
    label: string;
    accent?: Accent;
    onPress: () => void;
}) => {
    const a = ACCENT[accent];
    return (
        <Pressable
            onPress={onPress}
            accessibilityRole="button"
            style={({ pressed }) => [
                styles.btn,
                { backgroundColor: a.bg, borderColor: a.border },
                pressed && styles.btnPressed,
            ]}
        >
            <Text style={[styles.btnText, { color: a.color }]} numberOfLines={2}>
                {label}
            </Text>
        </Pressable>
    );
};

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <View style={styles.section}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={styles.grid}>{children}</View>
    </View>
);

/* -------------------------------------------------------------------------- */
/*                                   Screen                                   */
/* -------------------------------------------------------------------------- */
type TestScreenProps = NativeStackScreenProps<RootStackParamList, 'Test'>;

export default function AlertToastTestScreen({ navigation }: TestScreenProps) {
    const alert = useAlert();
    const toast = useToast();
    const [result, setResult] = useState<string>('—');

    /* ------------------------------- Alert tests ------------------------------ */
    const runConfirm = async () => {
        const ok = await alert.confirm({
            title: 'Cancel booking?',
            message: 'Your slot will be released and the venue will be notified.',
            confirmText: 'Yes, cancel',
            cancelText: 'Keep it',
        });
        setResult(ok ? 'Confirmed ✓' : 'Cancelled ✗');
    };

    const runDestructive = async () => {
        const ok = await alert.confirm({
            title: 'Delete venue listing?',
            message: 'This permanently removes the listing and all its bookings.',
            confirmText: 'Delete',
            destructive: true,
        });
        setResult(ok ? 'Deleted ✓' : 'Cancelled ✗');
    };

    const runThreeButtons = () =>
        alert.showAlert({
            type: 'info',
            title: 'Share venue',
            message: 'Choose how you want to share this venue.',
            buttons: [
                { text: 'Copy link', onPress: () => toast.success('Link copied') },
                { text: 'Send on WhatsApp', onPress: () => toast.info('Opening WhatsApp…') },
                { text: 'Cancel', style: 'cancel' },
            ],
        });

    const runNonDismissible = () =>
        alert.showAlert({
            type: 'warning',
            title: 'Session expired',
            message: 'For your security, please log in again to continue.',
            dismissible: false,
            buttons: [{ text: 'Login again', onPress: () => setResult('Login again pressed') }],
        });

    const runQueue = () => {
        alert.success('First alert', 'Close me to see the next one.');
        alert.warning('Second alert', 'Alerts are shown one at a time.');
        alert.info('Third alert', 'This was the last in the queue.');
    };

    /* ------------------------------- Toast tests ------------------------------ */
    const runStack = () => {
        toast.success('Venue saved');
        toast.info('Syncing your bookings…');
        toast.warning('Low network connection');
        toast.error('Could not load reviews');
    };

    return (
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
            <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
                <Text style={styles.h1}>Alert & Toast</Text>
                <Text style={styles.subtitle}>Tap a button to preview each variant.</Text>

                <View style={styles.resultCard}>
                    <Text style={styles.resultLabel}>Last confirm result</Text>
                    <Text style={styles.resultValue}>{result}</Text>
                </View>

                {/* ------------------------------- Alerts ------------------------------ */}
                <Section title="Alerts">
                    <TestButton
                        label="Success"
                        accent="success"
                        onPress={() =>
                            alert.success(
                                'Booking confirmed',
                                'We’ve sent the details to your email.',
                            )
                        }
                    />
                    <TestButton
                        label="Error"
                        accent="error"
                        onPress={() =>
                            alert.error(
                                'Payment failed',
                                'Your card was declined. Please try another payment method.',
                            )
                        }
                    />
                    <TestButton
                        label="Warning"
                        accent="warning"
                        onPress={() =>
                            alert.warning(
                                'Slot almost full',
                                'Only 2 slots left for this venue on 14 Dec.',
                            )
                        }
                    />
                    <TestButton
                        label="Info"
                        accent="info"
                        onPress={() =>
                            alert.info('New feature', 'You can now compare venues side by side.')
                        }
                    />
                    <TestButton label="Confirm" onPress={runConfirm} />
                    <TestButton
                        label="Destructive confirm"
                        accent="error"
                        onPress={runDestructive}
                    />
                    <TestButton label="3 buttons (stacked)" onPress={runThreeButtons} />
                    <TestButton label="Not dismissible" onPress={runNonDismissible} />
                    <TestButton label="Title only" onPress={() => alert.success('Saved')} />
                    <TestButton
                        label="Long message"
                        onPress={() =>
                            alert.info(
                                'Cancellation policy',
                                'Free cancellation up to 48 hours before your event. After that, 50% of the booking amount is charged, and bookings cancelled within 24 hours are non-refundable. Taxes and convenience fees are never refunded.',
                            )
                        }
                    />
                    <TestButton label="Queue of 3" onPress={runQueue} />
                </Section>

                {/* ------------------------------- Toasts ------------------------------ */}
                <Section title="Toasts">
                    <TestButton
                        label="Success"
                        accent="success"
                        onPress={() => toast.success('Venue added to favourites')}
                    />
                    <TestButton
                        label="Error"
                        accent="error"
                        onPress={() => toast.error('Could not reach the server', 'Network error')}
                    />
                    <TestButton
                        label="Warning"
                        accent="warning"
                        onPress={() => toast.warning('Your session expires in 5 minutes')}
                    />
                    <TestButton
                        label="Info"
                        accent="info"
                        onPress={() => toast.info('3 new venues near you', 'Nearby')}
                    />
                    <TestButton
                        label="With action"
                        onPress={() =>
                            toast.showToast({
                                type: 'info',
                                message: 'Venue removed from favourites',
                                action: { label: 'Undo', onPress: () => toast.success('Restored') },
                            })
                        }
                    />
                    <TestButton
                        label="Stays until dismissed"
                        onPress={() =>
                            toast.showToast({
                                type: 'warning',
                                title: 'Offline',
                                message: 'Tap or swipe to dismiss.',
                                duration: 0,
                            })
                        }
                    />
                    <TestButton
                        label="Bottom position"
                        onPress={() =>
                            toast.showToast({
                                type: 'success',
                                message: 'Shown at the bottom',
                                position: 'bottom',
                            })
                        }
                    />
                    <TestButton label="Stack of 4 (max 3)" onPress={runStack} />
                    <TestButton
                        label="Long message"
                        onPress={() =>
                            toast.showToast({
                                type: 'info',
                                title: 'Booking updated',
                                message:
                                    'The venue changed your check-in time to 10:30 AM and added a complimentary welcome drink for all guests.',
                                action: { label: 'View', onPress: () => {} },
                            })
                        }
                    />
                    <TestButton label="Hide all" onPress={toast.hideAll} />
                </Section>

                {/* ------------------------------ Combined ----------------------------- */}
                <Section title="Combined">
                    <TestButton
                        label="Alert, then toast"
                        accent="success"
                        onPress={async () => {
                            const ok = await alert.confirm({
                                title: 'Book this venue?',
                                message: 'The Grand Banquet · 14 Dec · 150 guests',
                                confirmText: 'Book now',
                            });
                            if (ok) {
                                toast.success('Booking request sent', 'Done');
                            } else {
                                toast.info('Booking cancelled');
                            }
                        }}
                    />
                    <TestButton
                        label="Toast, then alert"
                        onPress={() => {
                            toast.error('Upload failed');
                            alert.error('Upload failed', 'The image is larger than 5 MB.');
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
    safe: { flex: 1, backgroundColor: colors.background },
    scroll: {
        paddingHorizontal: spacing.xl,
        paddingTop: spacing.xl,
        paddingBottom: spacing.xxl + spacing.xl,
    },

    h1: { ...typography.h1, color: colors.textPrimary },
    subtitle: {
        ...typography.body,
        fontSize: 16,
        color: colors.textSecondary,
        marginTop: spacing.xs,
    },

    resultCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.primarySoft,
        borderRadius: radius.md,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        marginTop: spacing.xl,
    },
    resultLabel: { ...typography.body, color: colors.textSecondary },
    resultValue: { ...typography.body, fontSize: 15, fontWeight: '600', color: colors.textPrimary },

    section: { marginTop: spacing.xl },
    sectionTitle: {
        ...typography.h2,
        fontSize: 20,
        color: colors.textPrimary,
        marginBottom: spacing.md,
    },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },

    btn: {
        flexBasis: '47.5%',
        flexGrow: 1,
        minHeight: 48,
        borderRadius: radius.md,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: spacing.sm,
        paddingHorizontal: spacing.md,
    },
    btnPressed: { opacity: 0.7, transform: [{ scale: 0.98 }] },
    btnText: { ...typography.body, fontSize: 15, fontWeight: '600', textAlign: 'center' },
});
