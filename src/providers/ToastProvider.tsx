import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import {
    Animated,
    Easing,
    PanResponder,
    Pressable,
    StyleSheet,
    Text,
    View,
    useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Info, TriangleAlert, X } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import theme from '@theme/index';

/* -------------------------------------------------------------------------- */
/*                                    Types                                   */
/* -------------------------------------------------------------------------- */

export type ToastType = 'success' | 'error' | 'warning' | 'info';
export type ToastPosition = 'top' | 'bottom';

export interface ToastAction {
    label: string;
    onPress: () => void;
}

export interface ToastOptions {
    type?: ToastType;
    title?: string;
    message: string;
    /** ms before auto-hide. 0 = stays until dismissed. Default: 3500 */
    duration?: number;
    position?: ToastPosition;
    action?: ToastAction;
}

interface ToastItem extends ToastOptions {
    id: number;
}

interface ToastContextValue {
    showToast: (options: ToastOptions) => number;
    success: (message: string, title?: string) => number;
    error: (message: string, title?: string) => number;
    warning: (message: string, title?: string) => number;
    info: (message: string, title?: string) => number;
    hideToast: (id: number) => void;
    hideAll: () => void;
}

/* -------------------------------------------------------------------------- */
/*                                   Context                                  */
/* -------------------------------------------------------------------------- */

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const useToast = (): ToastContextValue => {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        throw new Error('useToast must be used within a <ToastProvider>');
    }
    return ctx;
};

/* -------------------------------------------------------------------------- */
/*                                Visual config                               */
/* -------------------------------------------------------------------------- */

const { colors, spacing, radius, typography } = theme;

/**
 * Same accents as the role cards and the AlertProvider:
 * green = vendor, blue = owner, brand orange for warning.
 * Each type gets a soft tinted card + border, like the role-selection cards.
 */
const TYPE_CONFIG: Record<
    ToastType,
    { color: string; bg: string; border: string; Icon: LucideIcon }
> = {
    success: { color: '#3F8F2F', bg: '#F4FAF1', border: '#DDEED5', Icon: Check },
    error: { color: '#D92D20', bg: '#FEF3F2', border: '#FAD7D3', Icon: X },
    warning: {
        color: colors.primary,
        bg: colors.primarySoft,
        border: '#FBE6CC',
        Icon: TriangleAlert,
    },
    info: { color: '#1E6FD0', bg: '#F3F8FE', border: '#DCE8F8', Icon: Info },
};

const MAX_VISIBLE = 3;
const DEFAULT_DURATION = 3500;
const ICON_SIZE = 36;
const ENTER_DURATION = 260;
const EXIT_DURATION = 180;
const SWIPE_DISMISS_DISTANCE = 90;

/* -------------------------------------------------------------------------- */
/*                                 Toast card                                 */
/* -------------------------------------------------------------------------- */

interface ToastCardProps {
    item: ToastItem;
    position: ToastPosition;
    onRemove: (id: number) => void;
}

const ToastCard: React.FC<ToastCardProps> = ({ item, position, onRemove }) => {
    const { width: screenWidth } = useWindowDimensions();
    const slideFrom = position === 'top' ? -24 : 24;

    const enter = useRef(new Animated.Value(0)).current; // 0 hidden, 1 shown
    const translateX = useRef(new Animated.Value(0)).current;
    const iconScale = useRef(new Animated.Value(0.6)).current;
    const progress = useRef(new Animated.Value(0)).current;
    const closingRef = useRef(false);

    const [barWidth, setBarWidth] = useState(0);

    const config = TYPE_CONFIG[item.type ?? 'info'];
    const { Icon } = config;
    const duration = item.duration ?? DEFAULT_DURATION;

    /* ------------------------------- Exit helpers ------------------------------- */
    const finish = useCallback(
        (after?: () => void) => {
            onRemove(item.id);
            after?.();
        },
        [item.id, onRemove],
    );

    const exit = useCallback(
        (after?: () => void) => {
            if (closingRef.current) {
                return;
            }
            closingRef.current = true;
            progress.stopAnimation();

            Animated.timing(enter, {
                toValue: 0,
                duration: EXIT_DURATION,
                easing: Easing.in(Easing.cubic),
                useNativeDriver: true,
            }).start(() => finish(after));
        },
        [enter, finish, progress],
    );

    const flingOut = useCallback(
        (direction: 1 | -1) => {
            if (closingRef.current) {
                return;
            }
            closingRef.current = true;
            progress.stopAnimation();

            Animated.parallel([
                Animated.timing(translateX, {
                    toValue: direction * screenWidth,
                    duration: EXIT_DURATION + 40,
                    useNativeDriver: true,
                }),
                Animated.timing(enter, {
                    toValue: 0,
                    duration: EXIT_DURATION + 40,
                    useNativeDriver: true,
                }),
            ]).start(() => finish());
        },
        [enter, finish, progress, screenWidth, translateX],
    );

    /* ------------------------------ Swipe to dismiss ---------------------------- */
    const flingRef = useRef(flingOut);
    flingRef.current = flingOut;

    const panResponder = useRef(
        PanResponder.create({
            onMoveShouldSetPanResponder: (_, g) =>
                Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
            onPanResponderMove: (_, g) => translateX.setValue(g.dx),
            onPanResponderRelease: (_, g) => {
                if (Math.abs(g.dx) > SWIPE_DISMISS_DISTANCE || Math.abs(g.vx) > 0.8) {
                    flingRef.current(g.dx >= 0 ? 1 : -1);
                } else {
                    Animated.spring(translateX, {
                        toValue: 0,
                        friction: 6,
                        tension: 120,
                        useNativeDriver: true,
                    }).start();
                }
            },
            onPanResponderTerminate: () => {
                Animated.spring(translateX, { toValue: 0, useNativeDriver: true }).start();
            },
        }),
    ).current;

    /* ----------------------------- Enter animation ------------------------------ */
    useEffect(() => {
        const anim = Animated.parallel([
            Animated.timing(enter, {
                toValue: 1,
                duration: ENTER_DURATION,
                easing: Easing.bezier(0.2, 0.8, 0.2, 1),
                useNativeDriver: true,
            }),
            Animated.sequence([
                Animated.delay(100),
                Animated.spring(iconScale, {
                    toValue: 1,
                    friction: 5,
                    tension: 140,
                    useNativeDriver: true,
                }),
            ]),
        ]);
        anim.start();
        return () => anim.stop();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    /* --------------------------- Countdown progress bar ------------------------- */
    useEffect(() => {
        if (duration <= 0 || barWidth === 0) {
            return;
        }
        const countdown = Animated.timing(progress, {
            toValue: 1,
            duration,
            easing: Easing.linear,
            useNativeDriver: true,
        });
        countdown.start(({ finished }) => {
            if (finished) {
                exit();
            }
        });
        return () => countdown.stop();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [barWidth, duration]);

    return (
        <Animated.View
            {...panResponder.panHandlers}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            style={[
                styles.card,
                {
                    opacity: enter,
                    transform: [
                        { translateX },
                        {
                            translateY: enter.interpolate({
                                inputRange: [0, 1],
                                outputRange: [slideFrom, 0],
                            }),
                        },
                    ],
                },
            ]}
        >
            <Pressable
                style={[
                    styles.cardInner,
                    { backgroundColor: config.bg, borderColor: config.border },
                ]}
                onLayout={e => setBarWidth(e.nativeEvent.layout.width)}
                onPress={() => exit()}
            >
                {/* Round icon, same circle language as the role-card chevrons */}
                <Animated.View
                    style={[
                        styles.icon,
                        { backgroundColor: config.color, transform: [{ scale: iconScale }] },
                    ]}
                >
                    <Icon size={20} color={colors.textOnPrimary} strokeWidth={2.5} />
                </Animated.View>

                <View style={styles.texts}>
                    {!!item.title && (
                        <Text style={styles.title} numberOfLines={1}>
                            {item.title}
                        </Text>
                    )}
                    <Text
                        style={[styles.message, !item.title && styles.messageOnly]}
                        numberOfLines={3}
                    >
                        {item.message}
                    </Text>
                </View>

                {item.action && (
                    <Pressable
                        hitSlop={10}
                        onPress={() => exit(item.action?.onPress)}
                        style={({ pressed }) => [styles.action, pressed && { opacity: 0.6 }]}
                        accessibilityRole="button"
                    >
                        <Text style={[styles.actionText, { color: config.color }]}>
                            {item.action.label}
                        </Text>
                    </Pressable>
                )}

                {/* Countdown bar */}
                {duration > 0 && (
                    <View style={styles.track}>
                        <Animated.View
                            style={[
                                styles.bar,
                                {
                                    backgroundColor: config.color,
                                    transform: [
                                        {
                                            translateX: progress.interpolate({
                                                inputRange: [0, 1],
                                                outputRange: [0, -barWidth],
                                            }),
                                        },
                                    ],
                                },
                            ]}
                        />
                    </View>
                )}
            </Pressable>
        </Animated.View>
    );
};

/* -------------------------------------------------------------------------- */
/*                                  Provider                                  */
/* -------------------------------------------------------------------------- */

interface ToastProviderProps {
    children: React.ReactNode;
    /** Extra space below the status bar / notch. Default: spacing.sm */
    topOffset?: number;
    /** Extra space above the home indicator / tab bar. Default: spacing.lg */
    bottomOffset?: number;
}

export const ToastProvider: React.FC<ToastProviderProps> = ({
    children,
    topOffset = spacing.sm,
    bottomOffset = spacing.lg,
}) => {
    const insets = useSafeAreaInsets();
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const idRef = useRef(0);

    const showToast = useCallback((options: ToastOptions) => {
        idRef.current += 1;
        const id = idRef.current;
        setToasts(prev => {
            const position = options.position ?? 'top';
            const next = [...prev, { ...options, id }];
            // keep at most MAX_VISIBLE per position (drop the oldest)
            const same = next.filter(t => (t.position ?? 'top') === position);
            if (same.length > MAX_VISIBLE) {
                const dropId = same[0].id;
                return next.filter(t => t.id !== dropId);
            }
            return next;
        });
        return id;
    }, []);

    const removeToast = useCallback((id: number) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);

    const hideAll = useCallback(() => setToasts([]), []);

    const make = useCallback(
        (type: ToastType) => (message: string, title?: string) =>
            showToast({ type, message, title }),
        [showToast],
    );

    const value = useMemo<ToastContextValue>(
        () => ({
            showToast,
            success: make('success'),
            error: make('error'),
            warning: make('warning'),
            info: make('info'),
            hideToast: removeToast,
            hideAll,
        }),
        [showToast, make, removeToast, hideAll],
    );

    const top = toasts.filter(t => (t.position ?? 'top') === 'top');
    const bottom = toasts.filter(t => t.position === 'bottom');

    return (
        <ToastContext.Provider value={value}>
            {children}

            <View
                pointerEvents="box-none"
                style={[styles.container, { top: insets.top + topOffset }]}
            >
                {top.map(item => (
                    <ToastCard key={item.id} item={item} position="top" onRemove={removeToast} />
                ))}
            </View>

            <View
                pointerEvents="box-none"
                style={[styles.container, { bottom: insets.bottom + bottomOffset }]}
            >
                {bottom.map(item => (
                    <ToastCard key={item.id} item={item} position="bottom" onRemove={removeToast} />
                ))}
            </View>
        </ToastContext.Provider>
    );
};

/* -------------------------------------------------------------------------- */
/*                                   Styles                                   */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        left: 0,
        right: 0,
        paddingHorizontal: spacing.lg,
        zIndex: 9999,
        elevation: 50,
    },
    card: {
        marginBottom: spacing.sm,
        borderRadius: radius.lg,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 4,
    },
    cardInner: {
        flexDirection: 'row',
        alignItems: 'center',
        overflow: 'hidden',
        borderRadius: radius.lg,
        borderWidth: 1,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        minHeight: 60,
    },
    icon: {
        width: ICON_SIZE,
        height: ICON_SIZE,
        borderRadius: ICON_SIZE / 2,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.md,
    },
    texts: {
        flex: 1,
    },
    title: {
        ...typography.body,
        fontSize: 15,
        fontWeight: '600',
        color: colors.textPrimary,
    },
    message: {
        ...typography.caption,
        fontSize: 13,
        lineHeight: 18,
        color: colors.textSecondary,
        marginTop: 2,
    },
    messageOnly: {
        ...typography.body,
        fontSize: 15,
        fontWeight: '500',
        color: colors.textPrimary,
        marginTop: 0,
    },
    action: {
        marginLeft: spacing.md,
    },
    actionText: {
        ...typography.body,
        fontSize: 15,
        fontWeight: '600',
    },
    track: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: 3,
        overflow: 'hidden',
    },
    bar: {
        ...StyleSheet.absoluteFillObject,
        opacity: 0.55,
    },
});

export default ToastProvider;
