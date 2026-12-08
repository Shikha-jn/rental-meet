import React, { useState } from 'react';
import { View } from 'react-native';
import {
    Building2,
    Gift,
    IndianRupee,
    Lock,
    Mail,
    MapPin,
    Ruler,
    Users,
} from 'lucide-react-native';
import { colors } from '@theme/index';
import { useToast } from '@/providers/ToastProvider';
import { RegisterOwnerPayload } from '@/services/auth/auth.type';
import { ChipGroup, FormField, PrimaryButton, SectionTitle } from './FormControls';

interface Props {
    name: string;
    phone: string;
    loading: boolean;
    onSubmit: (payload: RegisterOwnerPayload) => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VENUE_TYPES = [
    'Banquet Hall',
    'Hotel',
    'Meeting Room',
    'Conference Hall',
    'Farmhouse',
    'Marriage Garden',
    'Coworking Space',
    'Training Centre',
];
const FOOD_TYPES = ['Veg', 'Non Veg', 'Both'] as const;

const initial = {
    email: '',
    password: '',
    referralCode: '',
    businessName: '',
    description: '',
    capacity: '',
    areaSqft: '',
    address: '',
    area: '',
    city: '',
    state: '',
    pincode: '',
    hourly: '',
    halfDay: '',
    fullDay: '',
};

const OwnerProfileForm: React.FC<Props> = ({ name, phone, loading, onSubmit }) => {
    const toast = useToast();
    const [f, setF] = useState(initial);
    const [venueTypes, setVenueTypes] = useState<string[]>([]);
    const [foodType, setFoodType] = useState<string[]>([]);

    const set = (k: keyof typeof initial) => (v: string) => setF(p => ({ ...p, [k]: v }));
    const num = (k: keyof typeof initial) => (v: string) => set(k)(v.replace(/[^0-9]/g, ''));

    const handleSubmit = () => {
        if (!EMAIL_RE.test(f.email.trim()))
            return toast.error('Enter a valid email address.', 'Invalid email');
        if (f.password.length < 8)
            return toast.error('Password must be at least 8 characters.', 'Weak password');
        if (!f.businessName.trim() || !venueTypes.length)
            return toast.error('Venue name and type are required.', 'Missing details');
        if (!f.capacity.trim() || !Number(f.areaSqft))
            return toast.error('Capacity and area are required.', 'Missing details');
        if (
            !f.address.trim() ||
            !f.area.trim() ||
            !f.city.trim() ||
            !f.state.trim() ||
            f.pincode.length !== 6
        )
            return toast.error(
                'Complete the venue address with a 6-digit pincode.',
                'Missing details',
            );
        if (!f.hourly && !f.halfDay && !f.fullDay)
            return toast.error('Add at least one rental price.', 'Pricing required');

        const rate = (v: string) => (v ? { rate: Number(v) } : undefined);

        onSubmit({
            name,
            phone,
            email: f.email.trim(),
            password: f.password,
            city: f.city.trim(),
            state: f.state.trim(),
            role: 'owner',
            referralCode: f.referralCode.trim() || undefined,
            venueData: {
                businessName: f.businessName.trim(),
                description: f.description.trim(),
                venueType: venueTypes,
                capacity: f.capacity.trim(),
                areaSqft: Number(f.areaSqft),
                foodType: foodType[0] as RegisterOwnerPayload['venueData']['foodType'],
                location: {
                    address: f.address.trim(),
                    state: f.state.trim(),
                    city: f.city.trim(),
                    area: f.area.trim(),
                    pincode: f.pincode,
                },
                pricing: {
                    enabledOptions: {
                        perHour: !!f.hourly,
                        halfDay: !!f.halfDay,
                        fullDay: !!f.fullDay,
                    },
                    selectedPricingModels: ['onlyRent'],
                    onlyRent: {
                        hourly: rate(f.hourly),
                        halfDay: rate(f.halfDay),
                        fullDay: rate(f.fullDay),
                    },
                },
                images: [],
            },
        });
    };

    const icon = (Icon: typeof Mail) => <Icon size={20} color={colors.textSecondary} />;

    return (
        <View>
            <SectionTitle top title="Account" />
            <FormField
                label="Email"
                placeholder="you@example.com"
                value={f.email}
                onChangeText={set('email')}
                keyboardType="email-address"
                autoCapitalize="none"
                icon={icon(Mail)}
            />
            <FormField
                label="Password"
                placeholder="Minimum 8 characters"
                value={f.password}
                onChangeText={set('password')}
                secureTextEntry
                autoCapitalize="none"
                icon={icon(Lock)}
            />

            <SectionTitle
                title="Venue Details"
                hint="You can add photos later from your dashboard."
            />
            <FormField
                label="Venue / Business Name"
                placeholder="Enter venue name"
                value={f.businessName}
                onChangeText={set('businessName')}
                icon={icon(Building2)}
            />
            <ChipGroup
                label="Venue Type"
                options={VENUE_TYPES}
                selected={venueTypes}
                onChange={setVenueTypes}
                multiple
            />
            <ChipGroup
                label="Food Type (optional)"
                options={[...FOOD_TYPES]}
                selected={foodType}
                onChange={setFoodType}
            />
            <FormField
                label="Description"
                placeholder="Describe your venue"
                value={f.description}
                onChangeText={set('description')}
                multiline
                textAlignVertical="top"
                style={{ minHeight: 90 }}
            />
            <FormField
                label="Capacity"
                placeholder="e.g. 200 guests"
                value={f.capacity}
                onChangeText={set('capacity')}
                icon={icon(Users)}
            />
            <FormField
                label="Area (sq ft)"
                placeholder="e.g. 5000"
                value={f.areaSqft}
                onChangeText={num('areaSqft')}
                keyboardType="number-pad"
                icon={icon(Ruler)}
            />

            <SectionTitle title="Location" />
            <FormField
                label="Address"
                placeholder="Street address"
                value={f.address}
                onChangeText={set('address')}
                icon={icon(MapPin)}
            />
            <FormField
                label="Area / Locality"
                placeholder="Enter area"
                value={f.area}
                onChangeText={set('area')}
                icon={icon(MapPin)}
            />
            <FormField
                label="City"
                placeholder="Enter city"
                value={f.city}
                onChangeText={set('city')}
                icon={icon(MapPin)}
            />
            <FormField
                label="State"
                placeholder="Enter state"
                value={f.state}
                onChangeText={set('state')}
                icon={icon(MapPin)}
            />
            <FormField
                label="Pincode"
                placeholder="6-digit pincode"
                value={f.pincode}
                onChangeText={num('pincode')}
                keyboardType="number-pad"
                maxLength={6}
                icon={icon(MapPin)}
            />

            <SectionTitle title="Rental Pricing" hint="Fill in the slots you offer." />
            <FormField
                label="Per Hour (₹)"
                placeholder="0"
                value={f.hourly}
                onChangeText={num('hourly')}
                keyboardType="number-pad"
                icon={icon(IndianRupee)}
            />
            <FormField
                label="Half Day (₹)"
                placeholder="0"
                value={f.halfDay}
                onChangeText={num('halfDay')}
                keyboardType="number-pad"
                icon={icon(IndianRupee)}
            />
            <FormField
                label="Full Day (₹)"
                placeholder="0"
                value={f.fullDay}
                onChangeText={num('fullDay')}
                keyboardType="number-pad"
                icon={icon(IndianRupee)}
            />

            <FormField
                label="Referral Code (optional)"
                placeholder="Enter referral code"
                value={f.referralCode}
                onChangeText={set('referralCode')}
                autoCapitalize="characters"
                icon={icon(Gift)}
            />
            <PrimaryButton title="Create Account" onPress={handleSubmit} loading={loading} />
        </View>
    );
};

export default OwnerProfileForm;
