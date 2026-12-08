import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import { Animated, Easing, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, CircleHelp, Info, TriangleAlert, X } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import theme from '@theme/index';

/* -------------------------------------------------------------------------- */
/*                                    Types                                   */
/* -------------------------------------------------------------------------- */

export type AlertType = 'success' | 'error' | 'warning' | 'info' | 'confirm';
export type AlertButtonStyle = 'default' | 'cancel' | 'destructive';

export interface AlertButton {
    text: string;
    style?: AlertButtonStyle;
    onPress?: () => void;
}

export interface AlertOptions {
    type?: AlertType;
    title: string;
    message?: string;
    buttons?: AlertButton[];
    /** Tap on backdrop / close icon / Android back closes the alert. Default: true */
    dismissible?: boolean;
    onDismiss?: () => void;
}

interface AlertItem extends AlertOptions {
    id: number;
}

interface AlertContextValue {
    showAlert: (options: AlertOptions) => void;
    success: (title: string, message?: string) => void;
    error: (title: string, message?: string) => void;
    warning: (title: string, message?: string) => void;
    info: (title: string, message?: string) => void;
    /** Resolves true when confirmed, false when cancelled/dismissed */
    confirm: (options: {
        title: string;
        message?: string;
        confirmText?: string;
        cancelText?: string;
        destructive?: boolean;
    }) => Promise<boolean>;
    hideAlert: () => void;
}

/* -------------------------------------------------------------------------- */
/*                                   Context                                  */
/* -------------------------------------------------------------------------- */

const AlertContext = createContext<AlertContextValue | undefined>(undefined);

export const useAlert = (): AlertContextValue => {
    const ctx = useContext(AlertContext);
    if (!ctx) {
        throw new Error('useAlert must be used within an <AlertProvider>');
    }
    return ctx;
};

/* -------------------------------------------------------------------------- */
/*                                Visual config                               */
/* -------------------------------------------------------------------------- */

const { colors, spacing, radius, typography, shadows } = theme;

/**
 * Semantic colors reuse the same accents as the role cards
 * (green = vendor, blue = owner) so alerts feel part of the same system.
 * Brand orange is used for warning + confirm.
 */
const SEMANTIC = {
    success: '#3F8F2F',
    successTint: '#DFF1D8',
    error: '#D92D20',
    errorTint: '#FDE4E1',
    info: '#1E6FD0',
    infoTint: '#DCE9FA',
    brandTint: '#FDE8D3',
} as const;

const TYPE_CONFIG: Record<AlertType, { color: string; tint: string; Icon: LucideIcon }> = {
    success: { color: SEMANTIC.success, tint: SEMANTIC.successTint, Icon: Check },
    error: { color: SEMANTIC.error, tint: SEMANTIC.errorTint, Icon: X },
    warning: { color: colors.primary, tint: SEMANTIC.brandTint, Icon: TriangleAlert },
    info: { color: SEMANTIC.info, tint: SEMANTIC.infoTint, Icon: Info },
    confirm: { color: colors.primary, tint: SEMANTIC.brandTint, Icon: CircleHelp },
};

const BACKDROP = 'rgba(32,30,30,0.5)'; // logo charcoal
const HALO = 88;
const CORE = 64;
const ENTER_DURATION = 260;
const EXIT_DURATION = 180;

/* -------------------------------------------------------------------------- */
/*                                  Provider                                  */
/* -------------------------------------------------------------------------- */

export const AlertProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [queue, setQueue] = useState<AlertItem[]>([]);
    const idRef = useRef(0);
    const closingRef = useRef(false);

    const backdrop = useRef(new Animated.Value(0)).current;
    const card = useRef(new Animated.Value(0)).current;
    const iconScale = useRef(new Animated.Value(0.6)).current;
    const ping = useRef(new Animated.Value(0)).current;

    const current = queue[0];
    const currentRef = useRef<AlertItem | undefined>(current);
    currentRef.current = current;

    /* ------------------------------ Enter animation ----------------------------- */
    useEffect(() => {
        if (!current) {
            return;
        }
        closingRef.current = false;
        backdrop.setValue(0);
        card.setValue(0);
        iconScale.setValue(0.6);
        ping.setValue(0);

        const smooth = Easing.bezier(0.2, 0.8, 0.2, 1);

        const enter = Animated.parallel([
            Animated.timing(backdrop, {
                toValue: 1,
                duration: 200,
                useNativeDriver: true,
            }),
            Animated.timing(card, {
                toValue: 1,
                duration: ENTER_DURATION,
                easing: smooth,
                useNativeDriver: true,
            }),
            Animated.sequence([
                Animated.delay(120),
                Animated.spring(iconScale, {
                    toValue: 1,
                    friction: 5,
                    tension: 140,
                    useNativeDriver: true,
                }),
            ]),
            // One soft "ping" ring out of the icon, like the splash screen
            Animated.sequence([
                Animated.delay(200),
                Animated.timing(ping, {
                    toValue: 1,
                    duration: 800,
                    easing: Easing.out(Easing.quad),
                    useNativeDriver: true,
                }),
            ]),
        ]);

        enter.start();
        return () => enter.stop();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [current?.id]);

    /* ------------------------------ Exit animation ------------------------------ */
    const dismiss = useCallback(
        (after?: () => void) => {
            if (closingRef.current) {
                return;
            }
            closingRef.current = true;

            Animated.parallel([
                Animated.timing(backdrop, {
                    toValue: 0,
                    duration: EXIT_DURATION,
                    useNativeDriver: true,
                }),
                Animated.timing(card, {
                    toValue: 0,
                    duration: EXIT_DURATION,
                    easing: Easing.in(Easing.cubic),
                    useNativeDriver: true,
                }),
            ]).start(() => {
                setQueue(prev => prev.slice(1));
                after?.();
            });
        },
        [backdrop, card],
    );

    /* --------------------------------- Actions --------------------------------- */
    const showAlert = useCallback((options: AlertOptions) => {
        idRef.current += 1;
        setQueue(prev => [...prev, { ...options, id: idRef.current }]);
    }, []);

    // Goes through onDismiss so a pending confirm() promise always resolves
    const hideAlert = useCallback(() => dismiss(currentRef.current?.onDismiss), [dismiss]);

    const success = useCallback(
        (title: string, message?: string) => showAlert({ type: 'success', title, message }),
        [showAlert],
    );
    const error = useCallback(
        (title: string, message?: string) => showAlert({ type: 'error', title, message }),
        [showAlert],
    );
    const warning = useCallback(
        (title: string, message?: string) => showAlert({ type: 'warning', title, message }),
        [showAlert],
    );
    const info = useCallback(
        (title: string, message?: string) => showAlert({ type: 'info', title, message }),
        [showAlert],
    );

    const confirm = useCallback<AlertContextValue['confirm']>(
        ({ title, message, confirmText = 'Confirm', cancelText = 'Cancel', destructive }) =>
            new Promise<boolean>(resolve => {
                showAlert({
                    type: 'confirm',
                    title,
                    message,
                    buttons: [
                        { text: cancelText, style: 'cancel', onPress: () => resolve(false) },
                        {
                            text: confirmText,
                            style: destructive ? 'destructive' : 'default',
                            onPress: () => resolve(true),
                        },
                    ],
                    onDismiss: () => resolve(false),
                });
            }),
        [showAlert],
    );

    const value = useMemo<AlertContextValue>(
        () => ({ showAlert, success, error, warning, info, confirm, hideAlert }),
        [showAlert, success, error, warning, info, confirm, hideAlert],
    );

    /* --------------------------------- Handlers -------------------------------- */
    const handleBackdrop = () => {
        if (current && current.dismissible !== false) {
            dismiss(current.onDismiss);
        }
    };

    const handleButton = (button: AlertButton) => dismiss(button.onPress);

    /* ---------------------------------- Render --------------------------------- */
    const config = TYPE_CONFIG[current?.type ?? 'info'];
    const { Icon } = config;
    const buttons: AlertButton[] = current?.buttons?.length
        ? current.buttons
        : [{ text: 'Got it', style: 'default' }];
    const stacked = buttons.length > 2;
    const canClose = current ? current.dismissible !== false : false;

    return (
        <AlertContext.Provider value={value}>
            {children}

            <Modal
                visible={!!current}
                transparent
                animationType="none"
                statusBarTranslucent
                onRequestClose={handleBackdrop}
            >
                <View style={styles.root}>
                    <Animated.View
                        style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: backdrop }]}
                    >
                        <Pressable style={StyleSheet.absoluteFill} onPress={handleBackdrop} />
                    </Animated.View>

                    {current && (
                        <Animated.View
                            accessibilityRole="alert"
                            accessibilityViewIsModal
                            style={[
                                styles.card,
                                {
                                    opacity: card,
                                    transform: [
                                        {
                                            translateY: card.interpolate({
                                                inputRange: [0, 1],
                                                outputRange: [16, 0],
                                            }),
                                        },
                                        {
                                            scale: card.interpolate({
                                                inputRange: [0, 1],
                                                outputRange: [0.94, 1],
                                            }),
                                        },
                                    ],
                                },
                            ]}
                        >
                            {canClose && (
                                <Pressable
                                    hitSlop={12}
                                    onPress={() => dismiss(current.onDismiss)}
                                    style={styles.close}
                                    accessibilityRole="button"
                                    accessibilityLabel="Close"
                                >
                                    <X size={20} color={colors.textMuted} />
                                </Pressable>
                            )}

                            {/* Icon: soft halo, solid core, one ping ring */}
                            <View style={styles.iconWrap}>
                                <Animated.View
                                    pointerEvents="none"
                                    style={[
                                        styles.pingRing,
                                        {
                                            borderColor: config.color,
                                            opacity: ping.interpolate({
                                                inputRange: [0, 0.2, 1],
                                                outputRange: [0, 0.4, 0],
                                            }),
                                            transform: [
                                                {
                                                    scale: ping.interpolate({
                                                        inputRange: [0, 1],
                                                        outputRange: [0.8, 1.5],
                                                    }),
                                                },
                                            ],
                                        },
                                    ]}
                                />
                                <View style={[styles.halo, { backgroundColor: config.tint }]}>
                                    <Animated.View
                                        style={[
                                            styles.core,
                                            {
                                                backgroundColor: config.color,
                                                transform: [{ scale: iconScale }],
                                            },
                                        ]}
                                    >
                                        <Icon
                                            size={30}
                                            color={colors.textOnPrimary}
                                            strokeWidth={2.5}
                                        />
                                    </Animated.View>
                                </View>
                            </View>

                            {/* Text */}
                            <Text style={styles.title}>{current.title}</Text>
                            {!!current.message && (
                                <Text style={styles.message}>{current.message}</Text>
                            )}

                            {/* Actions */}
                            <View style={[styles.actions, stacked && styles.actionsStacked]}>
                                {buttons.map((button, index) => {
                                    const variant = button.style ?? 'default';
                                    const isCancel = variant === 'cancel';
                                    const isDestructive = variant === 'destructive';

                                    return (
                                        <Pressable
                                            key={`${button.text}-${index}`}
                                            onPress={() => handleButton(button)}
                                            accessibilityRole="button"
                                            style={({ pressed }) => [
                                                styles.button,
                                                !stacked && styles.buttonRow,
                                                isCancel
                                                    ? [
                                                          styles.buttonCancel,
                                                          pressed && {
                                                              backgroundColor: colors.primarySoft,
                                                          },
                                                      ]
                                                    : isDestructive
                                                    ? [
                                                          { backgroundColor: SEMANTIC.error },
                                                          pressed && { opacity: 0.9 },
                                                      ]
                                                    : [
                                                          { backgroundColor: colors.primary },
                                                          shadows.button,
                                                          pressed && {
                                                              backgroundColor: colors.primaryDark,
                                                          },
                                                      ],
                                            ]}
                                        >
                                            <Text
                                                style={[
                                                    styles.buttonText,
                                                    {
                                                        color: isCancel
                                                            ? colors.textPrimary
                                                            : colors.textOnPrimary,
                                                    },
                                                ]}
                                            >
                                                {button.text}
                                            </Text>
                                        </Pressable>
                                    );
                                })}
                            </View>
                        </Animated.View>
                    )}
                </View>
            </Modal>
        </AlertContext.Provider>
    );
};

/* -------------------------------------------------------------------------- */
/*                                   Styles                                   */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
    root: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.xl,
    },
    backdrop: {
        backgroundColor: BACKDROP,
    },

    card: {
        width: '100%',
        maxWidth: 380,
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        paddingTop: spacing.xxl,
        paddingBottom: spacing.xl,
        paddingHorizontal: spacing.xl,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.14,
        shadowRadius: 24,
        elevation: 10,
    },
    close: {
        position: 'absolute',
        top: spacing.lg,
        right: spacing.lg,
        zIndex: 2,
    },

    /* Icon */
    iconWrap: {
        width: HALO,
        height: HALO,
        alignItems: 'center',
        justifyContent: 'center',
    },
    pingRing: {
        position: 'absolute',
        width: CORE,
        height: CORE,
        borderRadius: CORE / 2,
        borderWidth: 1.5,
    },
    halo: {
        width: HALO,
        height: HALO,
        borderRadius: HALO / 2,
        alignItems: 'center',
        justifyContent: 'center',
    },
    core: {
        width: CORE,
        height: CORE,
        borderRadius: CORE / 2,
        alignItems: 'center',
        justifyContent: 'center',
    },

    /* Text */
    title: {
        ...typography.h2,
        color: colors.textPrimary,
        textAlign: 'center',
        marginTop: spacing.xl,
    },
    message: {
        ...typography.body,
        fontSize: 15,
        lineHeight: 22,
        color: colors.textSecondary,
        textAlign: 'center',
        marginTop: spacing.sm,
    },

    /* Actions */
    actions: {
        flexDirection: 'row',
        width: '100%',
        gap: spacing.md,
        marginTop: spacing.xl,
    },
    actionsStacked: {
        flexDirection: 'column',
    },
    button: {
        height: 52,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.lg,
    },
    buttonRow: {
        flex: 1,
    },
    buttonCancel: {
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
    },
    buttonText: {
        ...typography.button,
        fontSize: 16,
    },
});

export default AlertProvider;
