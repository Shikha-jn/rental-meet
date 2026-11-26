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
import { radius, shadows, theme } from '../theme';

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

const { colors, spacing, status } = theme;

/** RentalMeet palette: orange brand for confirm, charcoal for info */
const TYPE_CONFIG: Record<
    AlertType,
    { color: string; tint: string; iconColor: string; Icon: LucideIcon }
> = {
    success: { ...status.success, Icon: Check },
    error: { ...status.error, Icon: X },
    warning: { ...status.warning, Icon: TriangleAlert },
    info: { ...status.info, Icon: Info },
    confirm: { ...status.confirm, Icon: CircleHelp },
};

const ICON_SIZE = 72;
const EXIT_DURATION = theme.motion.fast + 50;

/* -------------------------------------------------------------------------- */
/*                                  Provider                                  */
/* -------------------------------------------------------------------------- */

export const AlertProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [queue, setQueue] = useState<AlertItem[]>([]);
    const idRef = useRef(0);
    const closingRef = useRef(false);

    const backdrop = useRef(new Animated.Value(0)).current;
    const cardScale = useRef(new Animated.Value(0.92)).current;
    const cardY = useRef(new Animated.Value(30)).current;
    const cardOpacity = useRef(new Animated.Value(0)).current;
    const iconScale = useRef(new Animated.Value(0)).current;
    const iconRotate = useRef(new Animated.Value(0)).current;

    const current = queue[0];
    const currentRef = useRef<AlertItem | undefined>(undefined);
    currentRef.current = current;

    /* ------------------------------ Enter animation ----------------------------- */
    useEffect(() => {
        if (!current) {
            return;
        }
        closingRef.current = false;
        backdrop.setValue(0);
        cardScale.setValue(0.92);
        cardY.setValue(30);
        cardOpacity.setValue(0);
        iconScale.setValue(0);
        iconRotate.setValue(0);

        const enter = Animated.parallel([
            Animated.timing(backdrop, {
                toValue: 1,
                duration: theme.motion.normal,
                useNativeDriver: false,
            }),
            Animated.timing(cardOpacity, {
                toValue: 1,
                duration: theme.motion.normal,
                useNativeDriver: false,
            }),
            Animated.spring(cardY, {
                toValue: 0,
                friction: 7,
                tension: 90,
                useNativeDriver: false,
            }),
            Animated.spring(cardScale, {
                toValue: 1,
                friction: 7,
                tension: 90,
                useNativeDriver: false,
            }),
            Animated.sequence([
                Animated.delay(120),
                Animated.parallel([
                    Animated.spring(iconScale, {
                        toValue: 1,
                        friction: 4,
                        tension: 140,
                        useNativeDriver: false,
                    }),
                    Animated.timing(iconRotate, {
                        toValue: 1,
                        duration: 550,
                        easing: Easing.out(Easing.back(1.6)),
                        useNativeDriver: false,
                    }),
                ]),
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
                    useNativeDriver: false,
                }),
                Animated.timing(cardOpacity, {
                    toValue: 0,
                    duration: EXIT_DURATION,
                    useNativeDriver: false,
                }),
                Animated.timing(cardY, {
                    toValue: 30,
                    duration: EXIT_DURATION,
                    useNativeDriver: false,
                }),
            ]).start(() => {
                setQueue(prev => prev.slice(1));
                after?.();
            });
        },
        [backdrop, cardOpacity, cardY],
    );

    /* --------------------------------- Actions --------------------------------- */
    const showAlert = useCallback((options: AlertOptions) => {
        idRef.current += 1;
        setQueue(prev => [...prev, { ...options, id: idRef.current }]);
    }, []);

    // hideAlert also fires onDismiss so a pending confirm() promise resolves (false)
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
    const type = current?.type ?? 'info';
    const config = TYPE_CONFIG[type];
    const { Icon } = config;
    const buttons: AlertButton[] = current?.buttons?.length
        ? current.buttons
        : [{ text: 'Got it', style: 'default' }];
    const stacked = buttons.length > 2;
    const canClose = current ? current.dismissible !== false : false;

    const rotation = iconRotate.interpolate({
        inputRange: [0, 1],
        outputRange: ['-90deg', '0deg'],
    });

    return (
        <AlertContext.Provider value={value}>
            {children}

            <Modal
                visible={!!current}
                transparent
                animationType="none"
                hardwareAccelerated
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
                            key={current.id}
                            style={[
                                styles.card,
                                {
                                    opacity: cardOpacity,
                                    transform: [{ translateY: cardY }, { scale: cardScale }],
                                },
                            ]}
                        >
                            <View style={styles.cardInner}>
                                {/* Tinted header band with the icon tile */}
                                <View style={[styles.header, { backgroundColor: config.tint }]}>
                                    <View
                                        style={[styles.blob, { backgroundColor: config.color }]}
                                    />
                                    <View style={styles.blobWhite} />

                                    {canClose && (
                                        <Pressable
                                            hitSlop={10}
                                            onPress={() => dismiss(current.onDismiss)}
                                            style={styles.close}
                                        >
                                            <X size={16} color={colors.slate} strokeWidth={3} />
                                        </Pressable>
                                    )}

                                    <Animated.View
                                        style={[
                                            styles.icon,
                                            {
                                                backgroundColor: config.color,
                                                transform: [
                                                    { scale: iconScale },
                                                    { rotate: rotation },
                                                ],
                                            },
                                        ]}
                                    >
                                        <Icon size={36} color={config.iconColor} strokeWidth={3} />
                                    </Animated.View>
                                </View>

                                {/* Body */}
                                <View style={styles.body}>
                                    <Text style={styles.title}>{current.title}</Text>
                                    {!!current.message && (
                                        <Text style={styles.message}>{current.message}</Text>
                                    )}

                                    <View
                                        style={[styles.actions, stacked && styles.actionsStacked]}
                                    >
                                        {buttons.map((button, index) => {
                                            const variant = button.style ?? 'default';
                                            const isCancel = variant === 'cancel';
                                            const bg =
                                                variant === 'destructive'
                                                    ? colors.danger
                                                    : colors.primary;

                                            return (
                                                <Pressable
                                                    key={`${button.text}-${index}`}
                                                    onPress={() => handleButton(button)}
                                                    style={({ pressed }) => [
                                                        styles.button,
                                                        stacked
                                                            ? styles.buttonStacked
                                                            : styles.buttonRow,
                                                        isCancel
                                                            ? styles.buttonCancel
                                                            : { backgroundColor: bg },
                                                        !isCancel && variant !== 'destructive'
                                                            ? shadows.glow
                                                            : null,
                                                        {
                                                            transform: [
                                                                { scale: pressed ? 0.95 : 1 },
                                                            ],
                                                        },
                                                    ]}
                                                >
                                                    <Text
                                                        style={[
                                                            styles.buttonText,
                                                            {
                                                                color: isCancel
                                                                    ? colors.textPrimary
                                                                    : colors.white,
                                                            },
                                                        ]}
                                                    >
                                                        {button.text}
                                                    </Text>
                                                </Pressable>
                                            );
                                        })}
                                    </View>
                                </View>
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
        paddingHorizontal: theme.sizes.screenPadding + spacing.sm,
    },
    backdrop: {
        backgroundColor: colors.overlay,
    },

    card: {
        width: '100%',
        borderRadius: radius.xxl,
        backgroundColor: colors.surface,
        ...shadows.floating,
    },
    cardInner: {
        overflow: 'hidden',
        borderRadius: radius.xxl,
        backgroundColor: colors.surface,
    },

    /* Header band */
    header: {
        height: 132,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
    },
    blob: {
        position: 'absolute',
        width: 190,
        height: 190,
        top: -100,
        left: -60,
        borderRadius: radius.pill,
        opacity: 0.12,
    },
    blobWhite: {
        position: 'absolute',
        width: 120,
        height: 120,
        bottom: -60,
        right: 30,
        borderRadius: radius.pill,
        backgroundColor: colors.white,
        opacity: 0.6,
    },
    close: {
        position: 'absolute',
        top: spacing.md,
        right: spacing.md,
        width: 32,
        height: 32,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.white,
        zIndex: 2,
    },
    icon: {
        width: ICON_SIZE,
        height: ICON_SIZE,
        borderRadius: radius.xl,
        borderWidth: 4,
        borderColor: colors.white,
        alignItems: 'center',
        justifyContent: 'center',
        ...shadows.card,
    },

    /* Body */
    body: {
        alignItems: 'center',
        paddingTop: spacing.xl,
        paddingBottom: spacing.xxl,
        paddingHorizontal: spacing.xxl,
    },
    title: {
        ...theme.typography.h2,
        textAlign: 'center',
        color: colors.textPrimary,
    },
    message: {
        ...theme.typography.body,
        marginTop: spacing.sm,
        textAlign: 'center',
        color: colors.textSecondary,
    },

    /* Actions */
    actions: {
        flexDirection: 'row',
        width: '100%',
        marginTop: spacing.xxl,
    },
    actionsStacked: {
        flexDirection: 'column',
    },
    button: {
        height: 50,
        borderRadius: radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.xl,
    },
    buttonCancel: {
        backgroundColor: colors.surface,
        borderWidth: 1.5,
        borderColor: colors.border,
    },
    buttonRow: {
        flex: 1,
        marginHorizontal: spacing.xs,
    },
    buttonStacked: {
        width: '100%',
        marginBottom: spacing.sm,
    },
    buttonText: {
        ...theme.typography.button,
    },
});

export default AlertProvider;
