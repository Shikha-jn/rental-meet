import React, { useState } from 'react';
import { View } from 'react-native';
import { Gift, Lock, Mail, MapPin } from 'lucide-react-native';
import { colors } from '@theme/index';
import { useToast } from '@/providers/ToastProvider';
import { RegisterClientPayload } from '@/services/auth/auth.type';
import { FormField, PrimaryButton, SectionTitle } from './FormControls';

interface Props {
    name: string;
    phone: string;
    loading: boolean;
    onSubmit: (payload: RegisterClientPayload) => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ClientProfileForm: React.FC<Props> = ({ name, phone, loading, onSubmit }) => {
    const toast = useToast();
    const [email, setEmail] = useState('');
    const [city, setCity] = useState('');
    const [state, setState] = useState('');
    const [password, setPassword] = useState('');
    const [referralCode, setReferralCode] = useState('');

    const handleSubmit = () => {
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
            city: city.trim(),
            state: state.trim(),
            password,
            role: 'customer',
            referralCode: referralCode.trim() || undefined,
        });
    };

    return (
        <View>
            <SectionTitle
                top
                title="Complete Your Profile"
                hint="A few details to get you started."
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

export default ClientProfileForm;
