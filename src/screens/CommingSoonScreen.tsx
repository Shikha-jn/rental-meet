import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { DrawerActions, useNavigation } from '@react-navigation/native';
import { ArrowLeft, Hammer, LucideIcon, Sparkles } from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import DrawerHeader from '@/components/DrawerHeader';

type Props = {
    title: string;
    description?: string;
    Icon?: LucideIcon;
    showBack?: boolean;
};

const shadow = (opacity = 0.15, blur = 8) =>
    Platform.select({
        ios: {
            shadowColor: '#201E1E',
            shadowOpacity: opacity,
            shadowRadius: blur,
            shadowOffset: { width: 0, height: 3 },
        },
        android: { elevation: 2 },
    });

const ComingSoonScreen = ({
    title,
    description = "We're still building this part of the app. It will be available in an upcoming update.",
    Icon = Hammer,
    showBack = true,
}: Props) => {
    const navigation = useNavigation();
    const canGoBack = showBack && navigation.canGoBack();

    return (
        <View style={styles.root}>
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => {}}
            />

            <View style={styles.body}>
                <View style={styles.halo}>
                    <View style={styles.iconCircle}>
                        <Icon size={40} color={colors.primary} strokeWidth={1.7} />
                    </View>
                    <View style={styles.sparkle}>
                        <Sparkles size={16} color={colors.textOnPrimary} strokeWidth={2} />
                    </View>
                </View>

                <View style={styles.badge}>
                    <Text style={styles.badgeText}>Coming soon</Text>
                </View>

                <Text style={styles.title}>{title}</Text>
                <Text style={styles.text}>{description}</Text>

                {canGoBack && (
                    <Pressable
                        onPress={() => navigation.goBack()}
                        style={({ pressed }) => [styles.btn, pressed && styles.pressed]}
                    >
                        <ArrowLeft size={18} color={colors.textOnPrimary} strokeWidth={2.2} />
                        <Text style={styles.btnText}>Go back</Text>
                    </Pressable>
                )}
            </View>
        </View>
    );
};

export default ComingSoonScreen;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    pressed: { opacity: 0.85 },
    body: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: spacing.xl,
        paddingBottom: spacing.xxl,
    },

    halo: {
        width: 148,
        height: 148,
        borderRadius: 74,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.xl,
    },
    iconCircle: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: colors.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    sparkle: {
        position: 'absolute',
        top: 14,
        right: 14,
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: colors.primary,
        alignItems: 'center',
        justifyContent: 'center',
        ...shadow(0.15, 6),
    },

    badge: {
        paddingVertical: 4,
        paddingHorizontal: 12,
        borderRadius: radius.pill,
        backgroundColor: '#FFF1C7',
    },
    badgeText: { fontSize: 12, fontWeight: '700', color: '#B7791F' },

    title: {
        ...typography.h2,
        fontWeight: '700',
        color: colors.textPrimary,
        textAlign: 'center',
        marginTop: spacing.md,
    },
    text: {
        ...typography.body,
        color: colors.textMuted,
        textAlign: 'center',
        marginTop: spacing.sm,
        maxWidth: 300,
    },

    btn: {
        height: 46,
        minWidth: 160,
        marginTop: spacing.xl,
        paddingHorizontal: spacing.xl,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
        flexDirection: 'row',
        gap: spacing.sm,
        alignItems: 'center',
        justifyContent: 'center',
        ...shadow(0.15, 8),
    },
    btnText: { ...typography.button, fontSize: 15, color: colors.textOnPrimary },
});
