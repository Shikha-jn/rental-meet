import React, { useEffect, useRef, useState } from 'react';
import {
    Animated,
    Easing,
    Keyboard,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CommonActions } from '@react-navigation/native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import theme from '@theme/index';

const { colors, spacing, radius, typography } = theme;

/** Height of the bar without the bottom safe-area inset */
export const TAB_BAR_CONTENT_HEIGHT = 68;

const ICON_SIZE = 24;
const ACTIVE_TILE = '#FDE8D3'; // soft peach, same tint as the role-card chevrons
const BADGE_RED = '#D92D20';

/* -------------------------------------------------------------------------- */
/*                                  Tab item                                  */
/* -------------------------------------------------------------------------- */

interface TabItemProps {
    focused: boolean;
    label: string;
    renderLabel?: (color: string) => React.ReactNode;
    renderIcon?: (color: string, focused: boolean) => React.ReactNode;
    badge?: string | number;
    accessibilityLabel?: string;
    testID?: string;
    onPress: () => void;
    onLongPress: () => void;
}

const TabItem: React.FC<TabItemProps> = ({
    focused,
    label,
    renderLabel,
    renderIcon,
    badge,
    accessibilityLabel,
    testID,
    onPress,
    onLongPress,
}) => {
    const anim = useRef(new Animated.Value(focused ? 1 : 0)).current;

    useEffect(() => {
        const a = Animated.timing(anim, {
            toValue: focused ? 1 : 0,
            duration: 220,
            easing: Easing.bezier(0.2, 0.8, 0.2, 1),
            useNativeDriver: true,
        });
        a.start();
        return () => a.stop();
    }, [anim, focused]);

    // Active: brand orange. Inactive: charcoal, like the reference.
    const color = focused ? colors.primary : colors.textPrimary;
    const showBadge = badge !== undefined && badge !== null && badge !== 0;
    const badgeText = typeof badge === 'number' && badge > 99 ? '99+' : String(badge ?? '');

    return (
        <Pressable
            accessibilityRole="tab"
            accessibilityState={focused ? { selected: true } : {}}
            accessibilityLabel={accessibilityLabel}
            testID={testID}
            onPress={onPress}
            onLongPress={onLongPress}
            style={({ pressed }) => [styles.item, pressed && !focused && styles.itemPressed]}
        >
            {/* Rounded tile behind icon + label when active */}
            <Animated.View
                pointerEvents="none"
                style={[
                    styles.activeTile,
                    {
                        opacity: anim,
                        transform: [
                            {
                                scale: anim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [0.88, 1],
                                }),
                            },
                        ],
                    },
                ]}
            />

            <Animated.View
                style={[
                    styles.iconWrap,
                    {
                        transform: [
                            {
                                scale: anim.interpolate({
                                    inputRange: [0, 1],
                                    outputRange: [1, 1.05],
                                }),
                            },
                        ],
                    },
                ]}
            >
                {renderIcon?.(color, focused)}

                {showBadge && (
                    <View style={[styles.badge, badgeText.length === 0 && styles.badgeDot]}>
                        {badgeText.length > 0 && <Text style={styles.badgeText}>{badgeText}</Text>}
                    </View>
                )}
            </Animated.View>

            {renderLabel ? (
                renderLabel(color)
            ) : (
                <Text
                    numberOfLines={1}
                    style={[styles.label, { color }, focused && styles.labelFocused]}
                >
                    {label}
                </Text>
            )}
        </Pressable>
    );
};

/* -------------------------------------------------------------------------- */
/*                                  Tab bar                                   */
/* -------------------------------------------------------------------------- */

/**
 * Reusable bottom tab bar.
 *
 * Usage:
 *   <Tab.Navigator tabBar={props => <CustomTabBar {...props} />}>
 *     <Tab.Screen
 *       name="Home"
 *       component={HomeScreen}
 *       options={{
 *         title: 'Home',
 *         tabBarIcon: ({ color, size, focused }) => (
 *           <Home color={color} size={size} fill={focused ? color : 'none'} />
 *         ),
 *         tabBarBadge: 3, // optional
 *       }}
 *     />
 *   </Tab.Navigator>
 *
 * Reads the standard options: title / tabBarLabel, tabBarIcon, tabBarBadge,
 * tabBarAccessibilityLabel, tabBarButtonTestID, tabBarHideOnKeyboard and
 * tabBarStyle.display = 'none' (to hide the bar on a screen).
 */
export default function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
    const insets = useSafeAreaInsets();
    const [keyboardVisible, setKeyboardVisible] = useState(false);

    const focusedOptions = descriptors[state.routes[state.index].key].options;
    const hideOnKeyboard = !!focusedOptions.tabBarHideOnKeyboard;

    useEffect(() => {
        if (!hideOnKeyboard) {
            return;
        }
        const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
        const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
        const s = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
        const h = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
        return () => {
            s.remove();
            h.remove();
        };
    }, [hideOnKeyboard]);

    const tabBarStyle = StyleSheet.flatten(focusedOptions.tabBarStyle) as
        | { display?: string }
        | undefined;

    if (tabBarStyle?.display === 'none' || (hideOnKeyboard && keyboardVisible)) {
        return null;
    }

    return (
        <View style={[styles.container, { paddingBottom: spacing.sm }]}>
            {state.routes.map((route, index) => {
                const { options } = descriptors[route.key];
                const focused = state.index === index;

                const rawLabel =
                    typeof options.tabBarLabel === 'string'
                        ? options.tabBarLabel
                        : options.title ?? route.name;

                const onPress = () => {
                    const event = navigation.emit({
                        type: 'tabPress',
                        target: route.key,
                        canPreventDefault: true,
                    });
                    if (!focused && !event.defaultPrevented) {
                        navigation.dispatch(
                            CommonActions.navigate({ name: route.name, merge: true }),
                        );
                    }
                };

                const onLongPress = () => {
                    navigation.emit({ type: 'tabLongPress', target: route.key });
                };

                return (
                    <TabItem
                        key={route.key}
                        focused={focused}
                        label={rawLabel}
                        renderLabel={
                            typeof options.tabBarLabel === 'function'
                                ? color =>
                                      options.tabBarLabel &&
                                      typeof options.tabBarLabel === 'function'
                                          ? options.tabBarLabel({
                                                focused,
                                                color,
                                                position: 'below-icon',
                                                children: rawLabel,
                                            })
                                          : null
                                : undefined
                        }
                        renderIcon={(color, f) =>
                            options.tabBarIcon?.({ focused: f, color, size: ICON_SIZE })
                        }
                        badge={options.tabBarBadge}
                        accessibilityLabel={options.tabBarAccessibilityLabel ?? rawLabel}
                        testID={options.tabBarButtonTestID}
                        onPress={onPress}
                        onLongPress={onLongPress}
                    />
                );
            })}
        </View>
    );
}

/* -------------------------------------------------------------------------- */
/*                                   Styles                                   */
/* -------------------------------------------------------------------------- */

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        paddingTop: spacing.sm,
        paddingHorizontal: spacing.sm,
        minHeight: TAB_BAR_CONTENT_HEIGHT,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
        elevation: 12,
    },

    item: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.xs,
        paddingVertical: spacing.sm,
        marginHorizontal: 2,
        borderRadius: radius.lg,
    },
    itemPressed: { backgroundColor: colors.primarySoft },

    activeTile: {
        ...StyleSheet.absoluteFill,
        borderRadius: radius.lg,
        backgroundColor: ACTIVE_TILE,
    },

    iconWrap: {
        width: ICON_SIZE,
        height: ICON_SIZE,
        alignItems: 'center',
        justifyContent: 'center',
    },

    label: {
        ...typography.caption,
        fontSize: 12,
        lineHeight: 16,
        fontWeight: '600',
    },
    labelFocused: { fontWeight: '700' },

    badge: {
        position: 'absolute',
        top: -6,
        right: -10,
        minWidth: 18,
        height: 18,
        paddingHorizontal: 5,
        borderRadius: 9,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: BADGE_RED,
        borderWidth: 2,
        borderColor: colors.surface,
    },
    badgeDot: {
        minWidth: 12,
        width: 12,
        height: 12,
        borderRadius: 6,
        top: -2,
        right: -4,
        paddingHorizontal: 0,
    },
    badgeText: {
        color: colors.textOnPrimary,
        fontSize: 10,
        lineHeight: 12,
        fontWeight: '700',
    },
});
