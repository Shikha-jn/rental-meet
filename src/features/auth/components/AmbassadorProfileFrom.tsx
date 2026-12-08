import React, { useState } from 'react';
import { View } from 'react-native';
import {
    Briefcase,
    Calendar,
    CreditCard,
    GraduationCap,
    Landmark,
    Lock,
    Mail,
    MapPin,
    PenLine,
    Phone,
} from 'lucide-react-native';
import { colors } from '@theme/index';
import { useToast } from '@/providers/ToastProvider';
import { AmbassadorRegistrationPayload, VenueNetwork } from '@/services/ambassdor/ambassdor.type';
import { CheckRow, ChipGroup, FormField, PrimaryButton, SectionTitle } from './FormControls';

interface Props {
    name: string;
    phone: string;
    loading: boolean;
    onSubmit: (payload: AmbassadorRegistrationPayload) => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const GENDERS = ['Male', 'Female', 'Other'];
const PROFILE_TYPES = ['Freelancer', 'Part-time', 'Full-time'];
const WORKING_TIMES = ['Morning', 'Afternoon', 'Evening', 'Flexible'];
const NETWORK_OPTIONS: { key: keyof VenueNetwork; label: string }[] = [
    { key: 'hotels', label: 'Hotels' },
    { key: 'meetingRooms', label: 'Meeting Rooms' },
    { key: 'conferenceHalls', label: 'Conference Halls' },
    { key: 'trainingCentres', label: 'Training Centres' },
    { key: 'coachingInstitutes', label: 'Coaching Institutes' },
    { key: 'banquetHalls', label: 'Banquet Halls' },
    { key: 'marriageGardens', label: 'Marriage Gardens' },
    { key: 'farmHouses', label: 'Farm Houses' },
    { key: 'coworkingSpaces', label: 'Coworking Spaces' },
    { key: 'schoolsColleges', label: 'Schools / Colleges' },
];

const initial = {
    email: '',
    password: '',
    referralCode: '',
    dob: '',
    whatsApp: '',
    aadhaar: '',
    pan: '',
    address: '',
    city: '',
    district: '',
    state: '',
    pincode: '',
    areaCoverage: '',
    occupation: '',
    company: '',
    education: '',
    experience: '',
    venuesPerDay: '',
    venuesPerMonth: '',
    holder: '',
    bankName: '',
    accountNumber: '',
    ifsc: '',
    upi: '',
    signature: '',
    place: '',
};

const AmbassadorProfileForm: React.FC<Props> = ({ name, phone, loading, onSubmit }) => {
    const toast = useToast();
    const [f, setF] = useState(initial);
    const [gender, setGender] = useState<string[]>([]);
    const [profileType, setProfileType] = useState<string[]>([]);
    const [workingTime, setWorkingTime] = useState<string[]>([]);
    const [network, setNetwork] = useState<string[]>([]);
    const [salesExp, setSalesExp] = useState(false);
    const [digitalExp, setDigitalExp] = useState(false);
    const [agreed, setAgreed] = useState(false);

    const set = (k: keyof typeof initial) => (v: string) => setF(p => ({ ...p, [k]: v }));
    const digits = (k: keyof typeof initial) => (v: string) => set(k)(v.replace(/[^0-9]/g, ''));
    const icon = (Icon: typeof Mail) => <Icon size={20} color={colors.textSecondary} />;

    const handleSubmit = () => {
        const required = [
            f.email,
            f.dob,
            f.address,
            f.city,
            f.district,
            f.state,
            f.occupation,
            f.holder,
            f.bankName,
            f.accountNumber,
            f.ifsc,
            f.signature,
            f.place,
        ];
        if (!EMAIL_RE.test(f.email.trim()))
            return toast.error('Enter a valid email address.', 'Invalid email');
        if (f.password.length < 8)
            return toast.error('Password must be at least 8 characters.', 'Weak password');
        if (required.some(v => !v.trim()) || !gender.length || !profileType.length)
            return toast.error('Please fill in all required fields.', 'Missing details');
        if (f.aadhaar.length !== 12)
            return toast.error('Aadhaar must be 12 digits.', 'Invalid Aadhaar');
        if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(f.pan.toUpperCase()))
            return toast.error('Enter a valid PAN number.', 'Invalid PAN');
        if (f.pincode.length !== 6)
            return toast.error('Pincode must be 6 digits.', 'Invalid pincode');
        if (!agreed)
            return toast.error(
                'Please accept the declaration to continue.',
                'Declaration required',
            );

        const venueNetwork = NETWORK_OPTIONS.reduce(
            (acc, o) => ({ ...acc, [o.key]: network.includes(o.label) }),
            {} as VenueNetwork,
        );

        onSubmit({
            name,
            email: f.email.trim(),
            phone,
            password: f.password,
            personalInfo: {
                fullName: name,
                dateOfBirth: f.dob.trim(),
                gender: gender[0],
                mobileNumber: phone,
                whatsAppNumber: f.whatsApp || phone,
                email: f.email.trim(),
                aadhaarNumber: f.aadhaar,
                panNumber: f.pan.toUpperCase(),
            },
            addressDetails: {
                currentAddress: f.address.trim(),
                city: f.city.trim(),
                district: f.district.trim(),
                state: f.state.trim(),
                pincode: f.pincode,
                areaCoverage: f.areaCoverage.trim(),
            },
            professionalDetails: {
                currentOccupation: f.occupation.trim(),
                companyName: f.company.trim(),
                educationQualification: f.education.trim(),
                workExperience: f.experience.trim(),
                salesMarketingExperience: salesExp,
                digitalMarketingExperience: digitalExp,
            },
            profileType: profileType[0],
            preferredWorkingArea: {
                cityCoverage: f.city.trim(),
                districtCoverage: f.district.trim(),
                stateCoverage: f.state.trim(),
            },
            venueNetwork,
            expectedPerformance: {
                venuesPerDay: f.venuesPerDay,
                venuesPerMonth: f.venuesPerMonth,
                preferredWorkingTime: workingTime[0] ?? '',
                preferredAreaCoverage: f.areaCoverage.trim(),
            },
            bankDetails: {
                accountHolderName: f.holder.trim(),
                bankName: f.bankName.trim(),
                accountNumber: f.accountNumber,
                ifscCode: f.ifsc.toUpperCase(),
                upiId: f.upi.trim(),
            },
            documents: {
                passportPhoto: '',
                aadhaarFront: '',
                aadhaarBack: '',
                panCard: '',
                identityProof: '',
                identityProofBack: '',
                identityProofType: '',
                bankProof: '',
                addressProof: '',
            },
            declaration: {
                agreed,
                applicantSignatureName: f.signature.trim(),
                place: f.place.trim(),
            },
            referralCode: f.referralCode.trim(),
        });
    };

    return (
        <View>
            <SectionTitle top title="Personal Information" />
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
            <FormField
                label="Date of Birth"
                placeholder="YYYY-MM-DD"
                value={f.dob}
                onChangeText={set('dob')}
                icon={icon(Calendar)}
            />
            <ChipGroup label="Gender" options={GENDERS} selected={gender} onChange={setGender} />
            <FormField
                label="WhatsApp Number"
                placeholder="Same as mobile if blank"
                value={f.whatsApp}
                onChangeText={digits('whatsApp')}
                keyboardType="number-pad"
                maxLength={10}
                icon={icon(Phone)}
            />
            <FormField
                label="Aadhaar Number"
                placeholder="12-digit Aadhaar"
                value={f.aadhaar}
                onChangeText={digits('aadhaar')}
                keyboardType="number-pad"
                maxLength={12}
                icon={icon(CreditCard)}
            />
            <FormField
                label="PAN Number"
                placeholder="ABCDE1234F"
                value={f.pan}
                onChangeText={set('pan')}
                autoCapitalize="characters"
                maxLength={10}
                icon={icon(CreditCard)}
            />

            <SectionTitle title="Address Details" />
            <FormField
                label="Current Address"
                placeholder="Street address"
                value={f.address}
                onChangeText={set('address')}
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
                label="District"
                placeholder="Enter district"
                value={f.district}
                onChangeText={set('district')}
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
                onChangeText={digits('pincode')}
                keyboardType="number-pad"
                maxLength={6}
                icon={icon(MapPin)}
            />
            <FormField
                label="Area Coverage"
                placeholder="Localities you can cover"
                value={f.areaCoverage}
                onChangeText={set('areaCoverage')}
                icon={icon(MapPin)}
            />

            <SectionTitle title="Professional Details" />
            <FormField
                label="Current Occupation"
                placeholder="e.g. Sales Executive"
                value={f.occupation}
                onChangeText={set('occupation')}
                icon={icon(Briefcase)}
            />
            <FormField
                label="Company Name"
                placeholder="Optional"
                value={f.company}
                onChangeText={set('company')}
                icon={icon(Briefcase)}
            />
            <FormField
                label="Education"
                placeholder="e.g. B.Com"
                value={f.education}
                onChangeText={set('education')}
                icon={icon(GraduationCap)}
            />
            <FormField
                label="Work Experience"
                placeholder="e.g. 3 years"
                value={f.experience}
                onChangeText={set('experience')}
                icon={icon(Briefcase)}
            />
            <CheckRow
                label="I have sales / marketing experience"
                checked={salesExp}
                onToggle={() => setSalesExp(v => !v)}
            />
            <CheckRow
                label="I have digital marketing experience"
                checked={digitalExp}
                onToggle={() => setDigitalExp(v => !v)}
            />
            <ChipGroup
                label="Profile Type"
                options={PROFILE_TYPES}
                selected={profileType}
                onChange={setProfileType}
            />

            <SectionTitle title="Venue Network" hint="Which venues can you connect us with?" />
            <ChipGroup
                label="Venue Types"
                options={NETWORK_OPTIONS.map(o => o.label)}
                selected={network}
                onChange={setNetwork}
                multiple
            />
            <FormField
                label="Venues per Day"
                placeholder="e.g. 3"
                value={f.venuesPerDay}
                onChangeText={digits('venuesPerDay')}
                keyboardType="number-pad"
            />
            <FormField
                label="Venues per Month"
                placeholder="e.g. 40"
                value={f.venuesPerMonth}
                onChangeText={digits('venuesPerMonth')}
                keyboardType="number-pad"
            />
            <ChipGroup
                label="Preferred Working Time"
                options={WORKING_TIMES}
                selected={workingTime}
                onChange={setWorkingTime}
            />

            <SectionTitle title="Bank Details" />
            <FormField
                label="Account Holder Name"
                placeholder="As per bank records"
                value={f.holder}
                onChangeText={set('holder')}
                icon={icon(Landmark)}
            />
            <FormField
                label="Bank Name"
                placeholder="Enter bank name"
                value={f.bankName}
                onChangeText={set('bankName')}
                icon={icon(Landmark)}
            />
            <FormField
                label="Account Number"
                placeholder="Enter account number"
                value={f.accountNumber}
                onChangeText={digits('accountNumber')}
                keyboardType="number-pad"
                icon={icon(CreditCard)}
            />
            <FormField
                label="IFSC Code"
                placeholder="e.g. SBIN0001234"
                value={f.ifsc}
                onChangeText={set('ifsc')}
                autoCapitalize="characters"
                icon={icon(Landmark)}
            />
            <FormField
                label="UPI ID (optional)"
                placeholder="name@bank"
                value={f.upi}
                onChangeText={set('upi')}
                autoCapitalize="none"
                icon={icon(CreditCard)}
            />

            <SectionTitle title="Declaration" />
            <FormField
                label="Signature (type your full name)"
                placeholder="Full name"
                value={f.signature}
                onChangeText={set('signature')}
                icon={icon(PenLine)}
            />
            <FormField
                label="Place"
                placeholder="Enter place"
                value={f.place}
                onChangeText={set('place')}
                icon={icon(MapPin)}
            />
            <CheckRow
                label="I declare that the information provided is true and correct."
                checked={agreed}
                onToggle={() => setAgreed(v => !v)}
            />

            <FormField
                label="Referral Code (optional)"
                placeholder="Enter referral code"
                value={f.referralCode}
                onChangeText={set('referralCode')}
                autoCapitalize="characters"
            />
            <PrimaryButton title="Submit Application" onPress={handleSubmit} loading={loading} />
        </View>
    );
};

export default AmbassadorProfileForm;
