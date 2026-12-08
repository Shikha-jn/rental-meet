import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { ChevronLeft, ChevronRight, LogIn } from 'lucide-react-native';
import theme from '@theme/index';
import {
    AmbassadorIllustration,
    BookVenueIllustration,
    ServiceVendorIllustration,
    VenueOwnerIllustration,
} from './RoleIllustrations';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/types/RootStackParamList';

const { colors, spacing, radius, typography } = theme;

export type Role = 'customer' | 'owner' | 'vendor' | 'ambassador';

type RoleConfig = {
    key: Role;
    lead: string; // dark first line
    title: string; // accent second line
    description: string;
    accent: string;
    cardBg: string;
    cardBorder: string;
    chevronBg: string;
    Illustration: React.ComponentType<{ size?: number }>;
};

const ROLES: RoleConfig[] = [
    {
        key: 'customer',
        lead: 'I’m Looking to',
        title: 'Book a Venue',
        description: 'Find and book the perfect venue for your meeting, event or celebration.',
        accent: colors.primary,
        cardBg: colors.primarySoft,
        cardBorder: '#FBE6CC',
        chevronBg: '#FDE8D3',
        Illustration: BookVenueIllustration,
    },
    {
        key: 'owner',
        lead: 'I’m a Venue',
        title: 'Owner / Manager',
        description: 'List your venue, manage bookings and grow your business with RentalMeet.',
        accent: '#1E6FD0',
        cardBg: '#F3F8FE',
        cardBorder: '#DCE8F8',
        chevronBg: '#DCE9FA',
        Illustration: VenueOwnerIllustration,
    },
    {
        key: 'vendor',
        lead: 'I’m a',
        title: 'Service Vendor',
        description:
            'List your services like Catering, Photography, Security, Makeup & Beauty and more.',
        accent: '#3F8F2F',
        cardBg: '#F4FAF1',
        cardBorder: '#DDEED5',
        chevronBg: '#DFF1D8',
        Illustration: ServiceVendorIllustration,
    },
    {
        key: 'ambassador',
        lead: 'I’m a',
        title: 'Venue Ambassador',
        description: 'Help venues and service vendors get listed and earn exciting rewards.',
        accent: '#6B2FB8',
        cardBg: '#F7F4FD',
        cardBorder: '#E5DCF6',
        chevronBg: '#E7DEF8',
        Illustration: AmbassadorIllustration,
    },
];

type RoleSelectScreenProps = NativeStackScreenProps<RootStackParamList, 'RoleSelect'>;

export default function RoleSelectScreen({ navigation }: RoleSelectScreenProps) {
    return (
        <View style={styles.safe}>
            <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
                {/* Top bar */}
                <View style={styles.topBar}>
                    <Pressable
                        onPress={() => navigation.goBack()}
                        hitSlop={12}
                        accessibilityRole="button"
                        accessibilityLabel="Go back"
                    >
                        <ChevronLeft size={28} color={colors.textPrimary} />
                    </Pressable>
                    <Pressable
                        onPress={() => navigation.navigate('User')}
                        hitSlop={12}
                        accessibilityRole="button"
                    >
                        <Text style={styles.skip}>Skip</Text>
                    </Pressable>
                </View>

                {/* Logo */}
                <View style={styles.header}>
                    {/* Replace with your actual logo asset */}
                    <Image
                        source={require('../../../assets/images/logo.png')}
                        style={styles.logo}
                        resizeMode="contain"
                    />
                    <Text style={styles.tagline}>India’s Smart Venue Booking Platform</Text>
                </View>

                {/* Heading */}
                <View style={styles.heading}>
                    <Text style={styles.h1}>Let’s Get Started</Text>
                    <Text style={styles.subtitle}>Choose how you want to continue</Text>
                </View>

                {/* Role cards */}
                <View style={styles.cards}>
                    {ROLES.map(role => (
                        <Pressable
                            key={role.key}
                            onPress={() => navigation.navigate('Register')}
                            accessibilityRole="button"
                            accessibilityLabel={`${role.lead} ${role.title}`}
                            style={({ pressed }) => [
                                styles.card,
                                { backgroundColor: role.cardBg, borderColor: role.cardBorder },
                                pressed && styles.cardPressed,
                            ]}
                        >
                            <role.Illustration size={100} />

                            <View style={styles.cardText}>
                                <Text style={styles.cardLead}>{role.lead}</Text>
                                <Text style={[styles.cardTitle, { color: role.accent }]}>
                                    {role.title}
                                </Text>
                                <Text style={styles.cardDesc}>{role.description}</Text>
                            </View>

                            <View style={[styles.chevron, { backgroundColor: role.chevronBg }]}>
                                <ChevronRight size={20} color={role.accent} strokeWidth={2.5} />
                            </View>
                        </Pressable>
                    ))}
                </View>

                {/* Already have an account */}
                <View style={styles.dividerRow}>
                    <View style={styles.dividerLine} />
                    <Text style={styles.dividerText}>Already have an account?</Text>
                    <View style={styles.dividerLine} />
                </View>

                <Pressable
                    onPress={() => navigation.navigate('Login')}
                    style={({ pressed }) => [styles.loginBtn, pressed && styles.loginBtnPressed]}
                    accessibilityRole="button"
                >
                    <LogIn size={22} color={colors.primary} />
                    <Text style={styles.loginBtnText}>Login to your account</Text>
                </Pressable>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: colors.background },
    scroll: {
        paddingHorizontal: spacing.xl,
        paddingBottom: spacing.xxl + spacing.xl,
    },

    topBar: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: spacing.sm,
    },
    skip: { ...typography.body, fontSize: 17, color: colors.primary, fontWeight: '500' },

    header: { alignItems: 'center', marginTop: spacing.sm },
    logo: { width: 240, height: 58 },
    tagline: { ...typography.body, color: colors.textPrimary, marginTop: spacing.xs },

    heading: { alignItems: 'center', marginTop: spacing.xl },
    h1: { ...typography.h1, color: colors.textPrimary },
    subtitle: {
        ...typography.body,
        fontSize: 17,
        color: colors.textSecondary,
        marginTop: spacing.sm,
    },

    cards: { marginTop: spacing.xl, gap: spacing.md },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: radius.lg,
        paddingVertical: spacing.md,
        paddingLeft: spacing.md,
        paddingRight: spacing.lg,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 6,
        elevation: 1,
    },
    cardPressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
    cardText: { flex: 1, marginLeft: spacing.lg, marginRight: spacing.sm },
    cardLead: {
        ...typography.h2,
        fontSize: 20,
        lineHeight: 26,
        fontWeight: '600',
        color: colors.textPrimary,
    },
    cardTitle: {
        ...typography.h2,
        fontSize: 20,
        lineHeight: 26,
        fontWeight: '700',
    },
    cardDesc: {
        ...typography.caption,
        color: colors.textSecondary,
        marginTop: spacing.sm,
    },
    chevron: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },

    dividerRow: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.xl },
    dividerLine: { flex: 1, height: 1, backgroundColor: colors.divider },
    dividerText: {
        ...typography.body,
        color: colors.textSecondary,
        marginHorizontal: spacing.lg,
    },

    loginBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: spacing.md,
        height: 52,
        marginTop: spacing.lg,
        borderWidth: 1.5,
        borderColor: colors.primary,
        borderRadius: radius.md,
        backgroundColor: colors.surface,
    },
    loginBtnPressed: { backgroundColor: colors.primarySoft },
    loginBtnText: { ...typography.body, fontSize: 17, color: colors.primary, fontWeight: '500' },

    skyline: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
