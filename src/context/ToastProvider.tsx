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
    Dimensions,
    Easing,
    PanResponder,
    Platform,
    Pressable,
    StatusBar,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { Check, Info, TriangleAlert, X } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { radius, shadows, theme } from '../theme';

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

const { colors, spacing, status } = theme;
const SCREEN_WIDTH = Dimensions.get('window').width;

/** Same palette as the Alert, from the RentalMeet theme */
const TYPE_CONFIG: Record<
    ToastType,
    { color: string; tint: string; iconColor: string; Icon: LucideIcon }
> = {
    success: { ...status.success, Icon: Check },
    error: { ...status.error, Icon: X },
    warning: { ...status.warning, Icon: TriangleAlert },
    info: { ...status.info, Icon: Info },
};

const MAX_VISIBLE = 3;
const DEFAULT_DURATION = 3500;
const ICON_SIZE = 44;
const SWIPE_DISMISS_DISTANCE = 90;

const TOP_OFFSET = Platform.OS === 'ios' ? 54 : (StatusBar.currentHeight ?? 24) + spacing.md;
const BOTTOM_OFFSET = theme.sizes.tabBarHeight + spacing.lg;

/* -------------------------------------------------------------------------- */
/*                                 Toast card                                 */
/* -------------------------------------------------------------------------- */

interface ToastCardProps {
    item: ToastItem;
    position: ToastPosition;
    onRemove: (id: number) => void;
}

const ToastCard: React.FC<ToastCardProps> = ({ item, position, onRemove }) => {
    const slideFrom = position === 'top' ? -50 : 50;
    const opacity = useRef(new Animated.Value(0)).current;
    const translateY = useRef(new Animated.Value(slideFrom)).current;
    const translateX = useRef(new Animated.Value(0)).current;
    const scale = useRef(new Animated.Value(0.92)).current;
    const iconScale = useRef(new Animated.Value(0)).current;
    const progress = useRef(new Animated.Value(0)).current;
    const closingRef = useRef(false);

    const [barWidth, setBarWidth] = useState(0);

    const type = item.type ?? 'info';
    const config = TYPE_CONFIG[type];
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

            Animated.parallel([
                Animated.timing(opacity, {
                    toValue: 0,
                    duration: theme.motion.normal,
                    useNativeDriver: true,
                }),
                Animated.timing(translateY, {
                    toValue: slideFrom,
                    duration: theme.motion.normal,
                    useNativeDriver: true,
                }),
            ]).start(() => finish(after));
        },
        [finish, opacity, translateY, slideFrom, progress],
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
                    toValue: direction * SCREEN_WIDTH,
                    duration: theme.motion.normal,
                    useNativeDriver: true,
                }),
                Animated.timing(opacity, {
                    toValue: 0,
                    duration: theme.motion.normal,
                    useNativeDriver: true,
                }),
            ]).start(() => finish());
        },
        [finish, opacity, translateX, progress],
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
        const enter = Animated.parallel([
            Animated.timing(opacity, {
                toValue: 1,
                duration: theme.motion.normal,
                useNativeDriver: true,
            }),
            Animated.spring(translateY, {
                toValue: 0,
                friction: 7,
                tension: 90,
                useNativeDriver: true,
            }),
            Animated.spring(scale, {
                toValue: 1,
                friction: 7,
                tension: 90,
                useNativeDriver: true,
            }),
            Animated.sequence([
                Animated.delay(120),
                Animated.spring(iconScale, {
                    toValue: 1,
                    friction: 4,
                    tension: 140,
                    useNativeDriver: true,
                }),
            ]),
        ]);
        enter.start();
        return () => enter.stop();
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
            style={[
                styles.card,
                {
                    opacity,
                    transform: [{ translateX }, { translateY }, { scale }],
                },
            ]}
        >
            <Pressable
                style={styles.cardInner}
                onLayout={e => setBarWidth(e.nativeEvent.layout.width)}
                onPress={() => exit()}
            >
                {/* Icon tile */}
                <Animated.View
                    style={[
                        styles.icon,
                        {
                            backgroundColor: config.color,
                            borderColor: config.tint,
                            transform: [{ scale: iconScale }],
                        },
                    ]}
                >
                    <Icon size={22} color={config.iconColor} strokeWidth={3} />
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
                        hitSlop={8}
                        onPress={() => exit(item.action?.onPress)}
                        style={({ pressed }) => [
                            styles.actionButton,
                            {
                                backgroundColor: config.tint,
                                transform: [{ scale: pressed ? 0.94 : 1 }],
                            },
                        ]}
                    >
                        <Text
                            style={[
                                styles.actionText,
                                // charcoal text on the yellow warning tint keeps contrast
                                { color: type === 'warning' ? colors.secondary : config.color },
                            ]}
                        >
                            {item.action.label}
                        </Text>
                    </Pressable>
                )}

                {/* countdown bar */}
                {duration > 0 && (
                    <View style={[styles.track, { backgroundColor: config.tint }]}>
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

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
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

            <View pointerEvents="box-none" style={[styles.container, { top: TOP_OFFSET }]}>
                {top.map(item => (
                    <ToastCard key={item.id} item={item} position="top" onRemove={removeToast} />
                ))}
            </View>

            <View
                pointerEvents="box-none"
                style={[styles.container, { bottom: BOTTOM_OFFSET, justifyContent: 'flex-end' }]}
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
        paddingHorizontal: theme.sizes.screenPadding,
        zIndex: 9999,
        elevation: 9999,
    },
    card: {
        marginBottom: spacing.sm + 2,
        borderRadius: radius.lg,
        backgroundColor: colors.surface,
        ...shadows.card,
    },
    cardInner: {
        flexDirection: 'row',
        alignItems: 'center',
        overflow: 'hidden',
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        paddingTop: spacing.md + 2,
        paddingBottom: spacing.md + 6,
        paddingHorizontal: spacing.md + 2,
    },
    icon: {
        width: ICON_SIZE,
        height: ICON_SIZE,
        borderRadius: radius.md,
        borderWidth: 3,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.md,
    },
    texts: {
        flex: 1,
    },
    title: {
        ...theme.typography.bodyStrong,
        color: colors.textPrimary,
    },
    message: {
        ...theme.typography.label,
        color: colors.textSecondary,
    },
    messageOnly: {
        ...theme.typography.bodyStrong,
        color: colors.textPrimary,
    },
    actionButton: {
        marginLeft: spacing.md,
        paddingHorizontal: spacing.lg,
        paddingVertical: spacing.sm,
        borderRadius: radius.pill,
    },
    actionText: {
        ...theme.typography.label,
        fontFamily: theme.fontFamily.semibold,
    },
    track: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        height: 4,
        overflow: 'hidden',
    },
    bar: {
        ...StyleSheet.absoluteFillObject,
        borderTopRightRadius: radius.pill,
        borderBottomRightRadius: radius.pill,
    },
});

export default ToastProvider;
