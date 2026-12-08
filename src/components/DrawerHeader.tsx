import { colors, spacing } from '@/theme';
import { Bell, Menu } from 'lucide-react-native';
import { Image, Pressable, StyleSheet, View } from 'react-native';

interface DrawerHeaderProps {
    onMenuPress: () => void;
    onNotificationPress: () => void;
}

const DrawerHeader = ({ onMenuPress, onNotificationPress }: DrawerHeaderProps) => {
    return (
        <View style={[styles.topBar, { paddingTop: spacing.sm }]}>
            <Pressable hitSlop={12} accessibilityLabel="Menu" onPress={onMenuPress}>
                <Menu size={26} color={colors.textPrimary} />
            </Pressable>
            <Image
                source={require('../assets/images/logo.png')}
                style={styles.logo}
                resizeMode="contain"
            />
            <Pressable
                hitSlop={12}
                accessibilityLabel="Notifications"
                onPress={onNotificationPress}
            >
                <Bell size={24} color={colors.textPrimary} />
            </Pressable>
        </View>
    );
};

export default DrawerHeader;

const styles = StyleSheet.create({
    /* Top bar */
    topBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing.lg,
        paddingBottom: spacing.md,
        backgroundColor: colors.surface,
    },
    logo: { width: 150, height: 36 },
});
