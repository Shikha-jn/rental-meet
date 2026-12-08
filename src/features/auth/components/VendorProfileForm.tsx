import React, { useState } from 'react';
import { View } from 'react-native';
import { Gift, Lock, Mail, MapPin } from 'lucide-react-native';
import { colors } from '@theme/index';
import { useToast } from '@/providers/ToastProvider';
import { RegisterVendorPayload } from '@/services/auth/auth.type';
import { ChipGroup, FormField, PrimaryButton, SectionTitle } from './FormControls';

interface Props {
    name: string;
    phone: string;
    loading: boolean;
    onSubmit: (payload: RegisterVendorPayload) => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VENDOR_CATEGORIES = [
    'Photographer',
    'Caterer',
    'Decorator',
    'DJ / Music',
    'Event Planner',
    'Makeup Artist',
    'Other',
];

const VendorProfileForm: React.FC<Props> = ({ name, phone, loading, onSubmit }) => {
    const toast = useToast();
    const [email, setEmail] = useState('');
    const [city, setCity] = useState('');
    const [state, setState] = useState('');
    const [password, setPassword] = useState('');
    const [referralCode, setReferralCode] = useState('');
    const [category, setCategory] = useState<string[]>([]);

    const handleSubmit = () => {
        if (!category.length)
            return toast.error('Select your service category.', 'Category required');
        if (!EMAIL_RE.test(email.trim()))
            return toast.error('Enter a valid email address.', 'Invalid email');
        if (!city.trim() || !state.trim())
            return toast.error('City and state are required.', 'Missing details');
        if (password.length < 8)
            return toast.error('Password must be at least 8 characters.', 'Weak password');

        onSubmit({
            name,
            phone,
            email: email.trim(),
            password,
            role: 'vendor',
            city: city.trim(),
            state: state.trim(),
            vendorCategory: category[0],
            referralCode: referralCode.trim() || undefined,
        });
    };

    return (
        <View>
            <SectionTitle top title="Vendor Profile" hint="Tell us about the services you offer." />
            <ChipGroup
                label="Service Category"
                options={VENDOR_CATEGORIES}
                selected={category}
                onChange={setCategory}
            />
            <FormField
                label="Email"
                placeholder="you@example.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                icon={<Mail size={20} color={colors.textSecondary} />}
            />
            <FormField
                label="City"
                placeholder="Enter your city"
                value={city}
                onChangeText={setCity}
                icon={<MapPin size={20} color={colors.textSecondary} />}
            />
            <FormField
                label="State"
                placeholder="Enter your state"
                value={state}
                onChangeText={setState}
                icon={<MapPin size={20} color={colors.textSecondary} />}
            />
            <FormField
                label="Password"
                placeholder="Minimum 8 characters"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoCapitalize="none"
                icon={<Lock size={20} color={colors.textSecondary} />}
            />
            <FormField
                label="Referral Code (optional)"
                placeholder="Enter referral code"
                value={referralCode}
                onChangeText={setReferralCode}
                autoCapitalize="characters"
                icon={<Gift size={20} color={colors.textSecondary} />}
            />
            <PrimaryButton title="Create Account" onPress={handleSubmit} loading={loading} />
        </View>
    );
};

export default VendorProfileForm;
