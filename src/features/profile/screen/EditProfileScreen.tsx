import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TextInputProps,
    View,
} from 'react-native';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import {
    Building2,
    Camera,
    CircleCheck,
    Eye,
    EyeOff,
    ImagePlus,
    Lock,
    MapPin,
    Phone,
    ShieldCheck,
    User,
    X,
    type LucideIcon,
} from 'lucide-react-native';
import { colors, radius, spacing, typography } from '@/theme';
import { useUpload } from '@/services/upload/upload.hook';
import { useChangePassword, useGetMe, useUpdateUser, useUploadKyc } from '../profile.hook';
import { DrawerScreenProps } from '@react-navigation/drawer';
import { DrawerParamList } from '@/types/DrawerParamList';
import DrawerHeader from '@/components/DrawerHeader';
import { DrawerActions } from '@react-navigation/native';
import { useAlert } from '@/providers/AlertProvider';
import { VenueDrawerParamList } from '@/types/VenueDrawerParamList';

type Props = DrawerScreenProps<DrawerParamList | VenueDrawerParamList, 'EditProfile'>;

const PROFILE_KEYS = [
    'name',
    'phone',
    'email',
    'city',
    'state',
    'address',
    'companyName',
    'gstNumber',
    'panNumber',
    'pincode',
    'profilePicture',
] as const;
type ProfileKey = (typeof PROFILE_KEYS)[number];
type FormState = Record<ProfileKey, string>;
type FormErrors = Partial<Record<ProfileKey, string>>;

const COMPLETION_KEYS: ProfileKey[] = [
    'name',
    'phone',
    'email',
    'address',
    'city',
    'state',
    'pincode',
    'profilePicture',
];

type KycDocKey = 'idProof' | 'idProofBack' | 'addressProof' | 'selfie';
type Source = 'camera' | 'gallery';
type Target = { kind: 'avatar' } | { kind: 'kyc'; key: KycDocKey };

const KYC_KEYS: KycDocKey[] = ['idProof', 'idProofBack', 'addressProof', 'selfie'];

const ID_TYPES = ['Aadhaar Card', 'PAN Card', 'Voter ID', 'Driving License', 'Passport'];
const ID_TYPES_WITH_BACK = ['Aadhaar Card', 'Voter ID'];

// Server may store a short form (e.g. "PAN"); map it to the UI option ("PAN Card")
const normalizeIdType = (t?: string) => {
    const s = (t ?? '').trim().toLowerCase();
    if (!s) return ID_TYPES[0];
    return (
        ID_TYPES.find(x => x.toLowerCase() === s) ??
        ID_TYPES.find(x => x.toLowerCase().startsWith(s)) ??
        ID_TYPES[0]
    );
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const GST_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z]\d[A-Z\d]Z[A-Z\d]$/;

const TINTS = {
    orange: { color: colors.primary, bg: '#FDE6CC' },
    blue: { color: '#1F62B8', bg: '#DCE9F9' },
    green: { color: '#2F7D32', bg: '#DDF0DE' },
    purple: { color: '#7B2FBE', bg: '#EBDDF8' },
    red: { color: '#E5383B', bg: '#FDE0E0' },
};
type Tint = keyof typeof TINTS;

type Picked = { uri: string; name: string; type: string };
// A KYC document is either freshly picked on device, or already hosted on the server
type KycDoc = { uri: string; name?: string; type?: string; remote?: boolean };

const EMPTY_FORM = Object.fromEntries(PROFILE_KEYS.map(k => [k, ''])) as FormState;

const shadow = (opacity = 0.08, blur = 10) =>
    Platform.select({
        ios: {
            shadowColor: '#201E1E',
            shadowOpacity: opacity,
            shadowRadius: blur,
            shadowOffset: { width: 0, height: 3 },
        },
        android: { elevation: 2 },
    });

const pickImage = async (
    source: Source,
    front: boolean,
    onDenied: () => void,
): Promise<Picked | null> => {
    const res =
        source === 'camera'
            ? await launchCamera({
                  mediaType: 'photo',
                  quality: 0.8,
                  saveToPhotos: false,
                  cameraType: front ? 'front' : 'back',
              })
            : await launchImageLibrary({ mediaType: 'photo', quality: 0.8, selectionLimit: 1 });
    if (res.errorCode === 'permission') {
        onDenied();
        return null;
    }
    const asset = res.assets?.[0];
    if (!asset?.uri) return null;
    return {
        uri: asset.uri,
        name: asset.fileName ?? `${Date.now()}.jpg`,
        type: asset.type ?? 'image/jpeg',
    };
};

const toFile = (p: Picked) => p as unknown as File;

const errorMessage = (e: any) => e?.response?.data?.message ?? e?.message ?? 'Something went wrong';

const validateProfile = (f: FormState): FormErrors => {
    const e: FormErrors = {};
    if (!f.name.trim()) e.name = 'Name is required';
    if (!/^\d{10}$/.test(f.phone)) e.phone = 'Enter a valid 10-digit phone number';
    if (!EMAIL_RE.test(f.email)) e.email = 'Enter a valid email address';
    if (f.pincode && !/^\d{6}$/.test(f.pincode)) e.pincode = 'Enter a valid 6-digit pincode';
    if (f.panNumber && !PAN_RE.test(f.panNumber)) e.panNumber = 'Enter a valid PAN number';
    if (f.gstNumber && !GST_RE.test(f.gstNumber)) e.gstNumber = 'Enter a valid GST number';
    return e;
};

const passwordStrength = (pw: string) => {
    if (!pw) return 0;
    let score = 0;
    if (pw.length >= 8) score++;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
    if (/\d/.test(pw)) score++;
    if (/[^A-Za-z0-9]/.test(pw)) score++;
    return Math.max(score, 1);
};
const STRENGTH_LABEL = ['', 'Weak', 'Fair', 'Good', 'Strong'];

const Stat = ({ Icon, value, label }: { Icon: LucideIcon; value: string; label: string }) => (
    <View style={styles.stat}>
        <Icon size={18} color={colors.primary} strokeWidth={1.9} />
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
    </View>
);

const Section = ({
    icon: Glyph,
    tint,
    title,
    subtitle,
    children,
}: {
    icon: LucideIcon;
    tint: Tint;
    title: string;
    subtitle: string;
    children: React.ReactNode;
}) => (
    <View style={styles.card}>
        <View style={styles.cardHead}>
            <View style={[styles.cardIcon, { backgroundColor: TINTS[tint].bg }]}>
                <Glyph size={20} color={TINTS[tint].color} strokeWidth={1.8} />
            </View>
            <View style={styles.cardHeadText}>
                <Text style={styles.cardTitle}>{title}</Text>
                <Text style={styles.cardSubtitle} numberOfLines={1}>
                    {subtitle}
                </Text>
            </View>
        </View>
        <View style={styles.cardDivider} />
        {children}
    </View>
);

type FieldProps = TextInputProps & {
    label: string;
    error?: string;
    hint?: string;
    right?: React.ReactNode;
};

const Field = ({ label, error, hint, right, style, onFocus, onBlur, ...input }: FieldProps) => {
    const [focused, setFocused] = useState(false);
    return (
        <View style={styles.field}>
            <Text style={styles.label}>{label}</Text>
            <View>
                <TextInput
                    placeholderTextColor={colors.textMuted}
                    style={[
                        styles.input,
                        focused && styles.inputFocused,
                        !!error && styles.inputError,
                        !!right && styles.inputWithIcon,
                        style,
                    ]}
                    onFocus={e => {
                        setFocused(true);
                        onFocus?.(e);
                    }}
                    onBlur={e => {
                        setFocused(false);
                        onBlur?.(e);
                    }}
                    {...input}
                />
                {!!right && <View style={styles.inputRight}>{right}</View>}
            </View>
            {!!error ? (
                <Text style={styles.error}>{error}</Text>
            ) : !!hint ? (
                <Text style={styles.hint}>{hint}</Text>
            ) : null}
        </View>
    );
};

const Button = ({
    title,
    onPress,
    loading,
    outline,
    disabled,
    style,
}: {
    title: string;
    onPress: () => void;
    loading?: boolean;
    outline?: boolean;
    disabled?: boolean;
    style?: object;
}) => (
    <Pressable
        onPress={onPress}
        disabled={loading || disabled}
        style={({ pressed }) => [
            styles.btn,
            outline ? styles.btnOutline : styles.btnSolid,
            pressed && (outline ? styles.btnOutlinePressed : styles.pressed),
            (loading || disabled) && styles.disabled,
            style,
        ]}
    >
        {loading ? (
            <ActivityIndicator color={outline ? colors.primary : colors.textOnPrimary} />
        ) : (
            <Text style={[styles.btnText, outline && styles.btnTextOutline]}>{title}</Text>
        )}
    </Pressable>
);

const PasswordField = ({
    label,
    value,
    onChangeText,
    error,
}: {
    label: string;
    value: string;
    onChangeText: (v: string) => void;
    error?: string;
}) => {
    const [visible, setVisible] = useState(false);
    return (
        <Field
            label={label}
            value={value}
            onChangeText={onChangeText}
            error={error}
            secureTextEntry={!visible}
            autoCapitalize="none"
            autoCorrect={false}
            right={
                <Pressable hitSlop={10} onPress={() => setVisible(v => !v)}>
                    {visible ? (
                        <EyeOff size={18} color={colors.textMuted} />
                    ) : (
                        <Eye size={18} color={colors.textMuted} />
                    )}
                </Pressable>
            }
        />
    );
};

const StrengthMeter = ({ value }: { value: string }) => {
    const score = passwordStrength(value);
    if (!score) return null;
    const tint = score <= 1 ? colors.danger : score <= 2 ? '#F59E0B' : colors.success;
    return (
        <View style={styles.strengthWrap}>
            <View style={styles.strengthBars}>
                {[1, 2, 3, 4].map(i => (
                    <View
                        key={i}
                        style={[
                            styles.strengthBar,
                            { backgroundColor: i <= score ? tint : colors.border },
                        ]}
                    />
                ))}
            </View>
            <Text style={[styles.strengthText, { color: tint }]}>{STRENGTH_LABEL[score]}</Text>
        </View>
    );
};

const SourceSheet = ({
    visible,
    title,
    onClose,
    onSelect,
}: {
    visible: boolean;
    title: string;
    onClose: () => void;
    onSelect: (s: Source) => void;
}) => (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>{title}</Text>
            <View style={styles.sheetRow}>
                <Pressable
                    style={({ pressed }) => [styles.sheetOption, pressed && styles.pressed]}
                    onPress={() => onSelect('camera')}
                >
                    <View style={[styles.sheetIcon, { backgroundColor: TINTS.orange.bg }]}>
                        <Camera size={24} color={TINTS.orange.color} strokeWidth={1.8} />
                    </View>
                    <Text style={styles.sheetOptionText}>Take photo</Text>
                </Pressable>
                <Pressable
                    style={({ pressed }) => [styles.sheetOption, pressed && styles.pressed]}
                    onPress={() => onSelect('gallery')}
                >
                    <View style={[styles.sheetIcon, { backgroundColor: TINTS.blue.bg }]}>
                        <ImagePlus size={24} color={TINTS.blue.color} strokeWidth={1.8} />
                    </View>
                    <Text style={styles.sheetOptionText}>Choose from gallery</Text>
                </Pressable>
            </View>
            <Pressable style={styles.sheetCancel} onPress={onClose}>
                <Text style={styles.sheetCancelText}>Cancel</Text>
            </Pressable>
        </View>
    </Modal>
);

const DocRow = ({
    label,
    file,
    onPress,
    onClear,
    camera,
}: {
    label: string;
    file?: KycDoc;
    onPress: () => void;
    onClear: () => void;
    camera?: boolean;
}) => {
    const Placeholder = camera ? Camera : ImagePlus;
    return (
        <Pressable
            style={({ pressed }) => [
                styles.docRow,
                !!file && styles.docRowDone,
                pressed && styles.rowPressed,
            ]}
            onPress={onPress}
        >
            {file ? (
                <Image source={{ uri: file.uri }} style={styles.docThumb} />
            ) : (
                <View style={[styles.docThumb, styles.docThumbEmpty]}>
                    <Placeholder size={20} color={TINTS.purple.color} strokeWidth={1.8} />
                </View>
            )}
            <View style={styles.docInfo}>
                <Text style={styles.docLabel} numberOfLines={1}>
                    {label}
                </Text>
                {file ? (
                    <View style={styles.docStatusRow}>
                        <CircleCheck size={13} color={colors.success} />
                        <Text style={[styles.docStatus, { color: colors.success }]}>
                            {file.remote ? 'Uploaded · tap to replace' : 'Added · tap to replace'}
                        </Text>
                    </View>
                ) : (
                    <Text style={styles.docStatus}>Camera or gallery</Text>
                )}
            </View>
            {file ? (
                <Pressable hitSlop={10} style={styles.docClear} onPress={onClear}>
                    <X size={15} color={colors.textSecondary} />
                </Pressable>
            ) : (
                <View style={styles.docAdd}>
                    <Text style={styles.docAddText}>Add</Text>
                </View>
            )}
        </Pressable>
    );
};

const EditProfileScreen = ({ navigation }: Props) => {
    const alert = useAlert();
    const { data, isLoading } = useGetMe();
    const { mutate: upload, isPending: uploading } = useUpload();
    const { mutate: updateUser, isPending: saving } = useUpdateUser();
    const { mutate: uploadKyc, isPending: submittingKyc } = useUploadKyc();
    const { mutate: changePassword, isPending: changingPassword } = useChangePassword();

    const user: any = (data as any)?.user ?? data;

    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [errors, setErrors] = useState<FormErrors>({});
    const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

    const [idType, setIdType] = useState(ID_TYPES[0]);
    const [kycFiles, setKycFiles] = useState<Partial<Record<KycDocKey, KycDoc>>>({});
    const [target, setTarget] = useState<Target | null>(null);
    const hydrated = useRef(false);

    const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
    const [passwordErrors, setPasswordErrors] = useState<Record<string, string>>({});

    const needsBack = ID_TYPES_WITH_BACK.includes(idType);

    const kycDocs = useMemo(() => {
        const docs: { key: KycDocKey; label: string; camera?: boolean }[] = [
            { key: 'idProof', label: needsBack ? 'ID proof · Front' : 'ID proof' },
        ];
        if (needsBack) docs.push({ key: 'idProofBack', label: 'ID proof · Back' });
        docs.push({ key: 'addressProof', label: 'Address proof' });
        docs.push({ key: 'selfie', label: 'Selfie', camera: true });
        return docs;
    }, [needsBack]);

    const uploadedCount = kycDocs.filter(d => !!kycFiles[d.key]).length;
    const progress = uploadedCount / kycDocs.length;

    const savedIdType = normalizeIdType(user?.kyc?.idProofType);
    const hasChanges =
        idType !== savedIdType || kycDocs.some(d => !!kycFiles[d.key] && !kycFiles[d.key]!.remote);
    const kycStatus = user?.kyc?.verifiedAt
        ? 'Verified'
        : uploadedCount === kycDocs.length && !hasChanges
        ? 'In review'
        : `${uploadedCount}/${kycDocs.length}`;

    const completion = Math.round(
        (COMPLETION_KEYS.filter(k => !!form[k].trim()).length / COMPLETION_KEYS.length) * 100,
    );

    // Hydrate once from the server so later refetches don't wipe unsaved edits
    useEffect(() => {
        if (!user || hydrated.current) return;
        hydrated.current = true;

        setForm(Object.fromEntries(PROFILE_KEYS.map(k => [k, String(user[k] ?? '')])) as FormState);

        const kyc = user.kyc;
        if (kyc) {
            const type = normalizeIdType(kyc.idProofType);
            setIdType(type);
            const keepBack = ID_TYPES_WITH_BACK.includes(type);
            const existing: Partial<Record<KycDocKey, KycDoc>> = {};
            KYC_KEYS.forEach(k => {
                if (k === 'idProofBack' && !keepBack) return;
                if (kyc[k]) existing[k] = { uri: kyc[k], remote: true };
            });
            setKycFiles(existing);
        }
    }, [user]);

    const setField = (key: ProfileKey) => (value: string) => {
        setForm(prev => ({ ...prev, [key]: value }));
        setErrors(prev => ({ ...prev, [key]: undefined }));
    };

    const uploadAvatar = (picked: Picked) => {
        setAvatarPreview(picked.uri);
        upload(
            { file: toFile(picked), folder: 'profile' },
            {
                onSuccess: (res: any) =>
                    setField('profilePicture')(res?.url ?? res?.data?.url ?? res?.location ?? ''),
                onError: e => {
                    setAvatarPreview(null);
                    alert.info('Upload Failed', errorMessage(e));
                },
            },
        );
    };

    const onSelectSource = async (source: Source) => {
        const current = target;
        setTarget(null);
        if (!current) return;
        const front = current.kind === 'avatar' || current.key === 'selfie';
        const picked = await pickImage(source, front, () =>
            alert.info(
                'Permission Needed',
                'Allow camera or photo access from your device settings.',
            ),
        );
        if (!picked) return;
        if (current.kind === 'avatar') uploadAvatar(picked);
        else setKycFiles(prev => ({ ...prev, [current.key]: picked }));
    };

    const onSave = () => {
        const found = validateProfile(form);
        setErrors(found);
        if (Object.keys(found).length) return;

        updateUser(form, {
            onSuccess: () => {
                alert.info('Profile Updated', 'Your changes have been saved.');
                navigation.goBack();
            },
            onError: e => alert.info('Update Failed', errorMessage(e)),
        });
    };

    const onSelectIdType = (type: string) => {
        setIdType(type);
        if (!ID_TYPES_WITH_BACK.includes(type)) {
            setKycFiles(prev => {
                const next = { ...prev };
                delete next.idProofBack;
                return next;
            });
        }
    };

    const onClearKyc = (key: KycDocKey) =>
        setKycFiles(prev => {
            const next = { ...prev };
            delete next[key];
            return next;
        });

    const onSubmitKyc = () => {
        if (kycDocs.some(d => !kycFiles[d.key])) {
            alert.info('Incomplete', `Please upload all ${kycDocs.length} KYC documents.`);
            return;
        }
        // Only send files picked on this device; already-uploaded ones stay on the server
        const fresh = (k: KycDocKey) => {
            const f = kycFiles[k];
            return f && !f.remote ? { [k]: toFile(f as Picked) } : {};
        };
        uploadKyc(
            {
                idProofType: idType,
                ...fresh('idProof'),
                ...(needsBack ? fresh('idProofBack') : {}),
                ...fresh('addressProof'),
                ...fresh('selfie'),
            } as any,
            {
                onSuccess: () => alert.info('KYC Submitted', 'Your documents are under review.'),
                onError: e => alert.info('KYC Failed', errorMessage(e)),
            },
        );
    };

    const onChangePassword = () => {
        const found: Record<string, string> = {};
        if (!passwords.current) found.current = 'Enter your current password';
        if (passwords.next.length < 8) found.next = 'Use at least 8 characters';
        if (passwords.confirm !== passwords.next) found.confirm = 'Passwords do not match';
        setPasswordErrors(found);
        if (Object.keys(found).length) return;

        changePassword(
            { currentPassword: passwords.current, newPassword: passwords.next },
            {
                onSuccess: () => {
                    setPasswords({ current: '', next: '', confirm: '' });
                    alert.info('Password Updated', 'Your password has been changed.');
                },
                onError: e => alert.info('Change Failed', errorMessage(e)),
            },
        );
    };

    const setPassword = (key: keyof typeof passwords) => (value: string) => {
        setPasswords(prev => ({ ...prev, [key]: value }));
        setPasswordErrors(prev => ({ ...prev, [key]: '' }));
    };

    const avatarUri = avatarPreview ?? (form.profilePicture || null);
    const location = [form.city, form.state].filter(Boolean).join(', ');
    const initials = (form.name || '?')
        .trim()
        .split(/\s+/)
        .map(w => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

    const sheetTitle =
        target?.kind === 'kyc'
            ? `Add ${kycDocs.find(d => d.key === target.key)?.label.toLowerCase() ?? 'document'}`
            : 'Profile photo';

    if (isLoading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    return (
        <KeyboardAvoidingView
            style={styles.root}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <DrawerHeader
                onMenuPress={() => navigation.dispatch(DrawerActions.openDrawer())}
                onNotificationPress={() => console.log('notification')}
            />
            <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.content}
            >
                <View style={styles.profileCard}>
                    <Pressable
                        onPress={() => setTarget({ kind: 'avatar' })}
                        disabled={uploading}
                        style={styles.avatarWrap}
                    >
                        {avatarUri ? (
                            <Image source={{ uri: avatarUri }} style={styles.avatar} />
                        ) : (
                            <View style={[styles.avatar, styles.avatarFallback]}>
                                <Text style={styles.avatarInitials}>{initials}</Text>
                            </View>
                        )}
                        <View style={styles.avatarEdit}>
                            {uploading ? (
                                <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                                <Camera size={13} color="#FFFFFF" strokeWidth={2.2} />
                            )}
                        </View>
                    </Pressable>

                    <Text style={styles.name} numberOfLines={1}>
                        {form.name || 'Your profile'}
                    </Text>
                    {!!form.email && (
                        <Text style={styles.email} numberOfLines={1}>
                            {form.email}
                        </Text>
                    )}

                    <View style={styles.pills}>
                        {!!form.phone && (
                            <View style={styles.pill}>
                                <Phone size={12} color={colors.primary} strokeWidth={2} />
                                <Text style={styles.pillText}>{form.phone}</Text>
                            </View>
                        )}
                        {!!location && (
                            <View style={styles.pill}>
                                <MapPin size={12} color={colors.primary} strokeWidth={2} />
                                <Text style={styles.pillText}>{location}</Text>
                            </View>
                        )}
                    </View>

                    <View style={styles.statsCard}>
                        <Stat Icon={ShieldCheck} value={kycStatus} label="KYC" />
                        <View style={styles.statDivider} />
                        <Stat
                            Icon={Building2}
                            value={form.gstNumber ? 'Added' : 'None'}
                            label="GST"
                        />
                    </View>
                </View>

                <Section
                    icon={User}
                    tint="orange"
                    title="Personal information"
                    subtitle="Your name and contact details"
                >
                    <Field
                        label="Full name"
                        value={form.name}
                        onChangeText={setField('name')}
                        error={errors.name}
                        placeholder="Enter your name"
                        autoCapitalize="words"
                    />
                    <Field
                        label="Phone number"
                        value={form.phone}
                        onChangeText={setField('phone')}
                        error={errors.phone}
                        keyboardType="phone-pad"
                        maxLength={10}
                        placeholder="10-digit mobile number"
                    />
                    <Field
                        label="Email"
                        value={form.email}
                        onChangeText={setField('email')}
                        error={errors.email}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        placeholder="you@example.com"
                    />
                </Section>

                <Section icon={MapPin} tint="blue" title="Address" subtitle="Where you are based">
                    <Field
                        label="Street address"
                        value={form.address}
                        onChangeText={setField('address')}
                        multiline
                        style={styles.multiline}
                        placeholder="House no., street, area"
                    />
                    <View style={styles.twoCol}>
                        <View style={styles.flex}>
                            <Field label="City" value={form.city} onChangeText={setField('city')} />
                        </View>
                        <View style={[styles.flex, styles.colGap]}>
                            <Field
                                label="State"
                                value={form.state}
                                onChangeText={setField('state')}
                            />
                        </View>
                    </View>
                    <Field
                        label="Pincode"
                        value={form.pincode}
                        onChangeText={setField('pincode')}
                        error={errors.pincode}
                        keyboardType="number-pad"
                        maxLength={6}
                        placeholder="6-digit pincode"
                    />
                </Section>

                <Section
                    icon={Building2}
                    tint="green"
                    title="Business details"
                    subtitle="Optional, needed for GST invoices"
                >
                    <Field
                        label="Company name"
                        value={form.companyName}
                        onChangeText={setField('companyName')}
                    />
                    <Field
                        label="GST number"
                        value={form.gstNumber}
                        onChangeText={v => setField('gstNumber')(v.toUpperCase())}
                        error={errors.gstNumber}
                        autoCapitalize="characters"
                        maxLength={15}
                        placeholder="15-character GSTIN"
                    />
                    <Field
                        label="PAN number"
                        value={form.panNumber}
                        onChangeText={v => setField('panNumber')(v.toUpperCase())}
                        error={errors.panNumber}
                        autoCapitalize="characters"
                        maxLength={10}
                        placeholder="ABCDE1234F"
                    />
                </Section>

                <Section
                    icon={ShieldCheck}
                    tint="purple"
                    title="KYC verification"
                    subtitle="Upload clear, readable photos"
                >
                    <Text style={styles.label}>ID proof type</Text>
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.chipRow}
                    >
                        {ID_TYPES.map(t => {
                            const active = t === idType;
                            return (
                                <Pressable
                                    key={t}
                                    onPress={() => onSelectIdType(t)}
                                    style={[styles.chip, active && styles.chipActive]}
                                >
                                    <Text
                                        style={[styles.chipText, active && styles.chipTextActive]}
                                    >
                                        {t}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </ScrollView>
                    <Text style={styles.hint}>
                        {needsBack
                            ? `${idType} needs both the front and back side.`
                            : `${idType} only needs the front side.`}
                    </Text>

                    <View style={styles.progressRow}>
                        <View style={styles.progressTrack}>
                            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
                        </View>
                        <Text style={styles.progressText}>
                            {uploadedCount} of {kycDocs.length}
                        </Text>
                    </View>

                    {kycDocs.map(({ key, label, camera }) => (
                        <DocRow
                            key={key}
                            label={label}
                            camera={camera}
                            file={kycFiles[key]}
                            onPress={() => setTarget({ kind: 'kyc', key })}
                            onClear={() => onClearKyc(key)}
                        />
                    ))}

                    <Button
                        title="Submit KYC"
                        loading={submittingKyc}
                        disabled={uploadedCount < kycDocs.length || !hasChanges}
                        onPress={onSubmitKyc}
                        style={styles.mt}
                    />
                </Section>

                <Section
                    icon={Lock}
                    tint="red"
                    title="Change password"
                    subtitle="Keep your account secure"
                >
                    <PasswordField
                        label="Current password"
                        value={passwords.current}
                        onChangeText={setPassword('current')}
                        error={passwordErrors.current}
                    />
                    <PasswordField
                        label="New password"
                        value={passwords.next}
                        onChangeText={setPassword('next')}
                        error={passwordErrors.next}
                    />
                    <StrengthMeter value={passwords.next} />
                    <PasswordField
                        label="Confirm new password"
                        value={passwords.confirm}
                        onChangeText={setPassword('confirm')}
                        error={passwordErrors.confirm}
                    />
                    <Button
                        title="Update password"
                        outline
                        loading={changingPassword}
                        onPress={onChangePassword}
                    />
                </Section>
            </ScrollView>

            <View style={styles.bottomBar}>
                <Button
                    title="Save changes"
                    loading={saving}
                    disabled={uploading}
                    onPress={onSave}
                    style={styles.flex}
                />
            </View>

            <SourceSheet
                visible={!!target}
                title={sheetTitle}
                onClose={() => setTarget(null)}
                onSelect={onSelectSource}
            />
        </KeyboardAvoidingView>
    );
};

export default EditProfileScreen;

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    center: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: colors.background,
    },
    flex: { flex: 1 },
    mt: { marginTop: spacing.sm },
    disabled: { opacity: 0.5 },
    pressed: { opacity: 0.85 },
    rowPressed: { backgroundColor: 'rgba(0,0,0,0.03)' },

    content: { padding: spacing.lg, paddingBottom: 120 },

    profileCard: {
        alignItems: 'center',
        paddingTop: spacing.lg,
        paddingHorizontal: spacing.md,
        paddingBottom: spacing.md,
        marginBottom: spacing.lg,
        borderRadius: 20,
        backgroundColor: colors.primaryLight,
    },
    avatarWrap: { marginBottom: spacing.sm },
    avatar: {
        width: 92,
        height: 92,
        borderRadius: 46,
        borderWidth: 3,
        borderColor: '#FFFFFF',
        ...shadow(0.15, 10),
    },
    avatarFallback: {
        backgroundColor: '#FDE6CC',
        alignItems: 'center',
        justifyContent: 'center',
    },
    avatarInitials: { fontSize: 30, fontWeight: '700', color: colors.primary },
    avatarEdit: {
        position: 'absolute',
        right: 0,
        bottom: 0,
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: colors.primary,
        borderWidth: 2.5,
        borderColor: '#FFFFFF',
        alignItems: 'center',
        justifyContent: 'center',
    },
    name: {
        ...typography.h2,
        fontSize: 19,
        fontWeight: '700',
        color: colors.textPrimary,
        textAlign: 'center',
    },
    email: {
        ...typography.body,
        fontSize: 13,
        color: colors.textSecondary,
        marginTop: 1,
        textAlign: 'center',
    },
    pills: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 6,
        marginTop: spacing.sm,
    },
    pill: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingVertical: 4,
        paddingHorizontal: 10,
        borderRadius: radius.pill,
        backgroundColor: '#FFFFFF',
    },
    pillText: { ...typography.caption, fontSize: 11, color: colors.textSecondary },

    statsCard: {
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'stretch',
        marginTop: spacing.md,
        paddingVertical: spacing.sm,
        borderRadius: radius.lg,
        backgroundColor: '#FFFFFF',
        ...shadow(0.07, 8),
    },
    stat: { flex: 1, alignItems: 'center', gap: 1 },
    statValue: { fontSize: 16, fontWeight: '700', color: colors.textPrimary, marginTop: 2 },
    statLabel: { ...typography.caption, fontSize: 11, color: colors.textMuted },
    statDivider: { width: 1, height: 34, backgroundColor: colors.divider },

    card: {
        padding: spacing.lg,
        marginBottom: spacing.lg,
        borderRadius: 20,
        backgroundColor: colors.surface,
        ...shadow(0.07, 8),
    },
    cardHead: { flexDirection: 'row', alignItems: 'center' },
    cardIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    cardHeadText: { flex: 1, marginLeft: spacing.md },
    cardTitle: { fontSize: 15, fontWeight: '700', color: colors.textPrimary },
    cardSubtitle: { ...typography.caption, fontSize: 11.5, color: colors.textMuted, marginTop: 1 },
    cardDivider: {
        height: 1,
        backgroundColor: colors.border,
        marginTop: spacing.md,
        marginBottom: spacing.lg,
    },

    field: { marginBottom: spacing.md },
    label: {
        ...typography.caption,
        fontWeight: '600',
        color: colors.textSecondary,
        marginBottom: 6,
    },
    input: {
        ...typography.body,
        height: 48,
        borderWidth: 1.2,
        borderColor: colors.border,
        borderRadius: radius.md,
        paddingHorizontal: spacing.md,
        color: colors.textPrimary,
        backgroundColor: colors.background,
    },
    inputFocused: { borderColor: colors.primary, backgroundColor: '#FFFFFF' },
    inputWithIcon: { paddingRight: 46 },
    inputError: { borderColor: colors.danger },
    inputRight: {
        position: 'absolute',
        right: 0,
        top: 0,
        bottom: 0,
        width: 46,
        alignItems: 'center',
        justifyContent: 'center',
    },
    multiline: { height: 88, paddingTop: spacing.md, textAlignVertical: 'top' },
    error: { ...typography.caption, color: colors.danger, marginTop: 4 },
    hint: { ...typography.caption, color: colors.textMuted, marginTop: 4 },
    twoCol: { flexDirection: 'row' },
    colGap: { marginLeft: spacing.md },

    strengthWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: -spacing.xs,
        marginBottom: spacing.md,
    },
    strengthBars: { flex: 1, flexDirection: 'row' },
    strengthBar: { flex: 1, height: 4, borderRadius: 2, marginRight: 4 },
    strengthText: { ...typography.caption, fontWeight: '700', marginLeft: spacing.sm },

    chipRow: { paddingVertical: 2 },
    chip: {
        borderRadius: radius.pill,
        paddingHorizontal: spacing.md,
        paddingVertical: 8,
        marginRight: spacing.sm,
        backgroundColor: '#FFFFFF',
        borderWidth: 1.2,
        borderColor: colors.border,
    },
    chipActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
    chipText: { ...typography.caption, color: colors.textSecondary },
    chipTextActive: { color: colors.primary, fontWeight: '700' },

    progressRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing.lg,
        marginBottom: spacing.md,
    },
    progressTrack: {
        flex: 1,
        height: 6,
        borderRadius: 3,
        backgroundColor: colors.border,
        overflow: 'hidden',
    },
    progressFill: { height: 6, borderRadius: 3, backgroundColor: colors.success },
    progressText: {
        ...typography.caption,
        fontWeight: '700',
        color: colors.textSecondary,
        marginLeft: spacing.sm,
    },

    docRow: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: spacing.sm,
        marginBottom: spacing.sm,
        borderRadius: radius.md,
        backgroundColor: colors.background,
        borderWidth: 1.2,
        borderColor: 'transparent',
    },
    docRowDone: { borderColor: colors.success, backgroundColor: '#FFFFFF' },
    docThumb: { width: 52, height: 52, borderRadius: radius.md },
    docThumbEmpty: {
        backgroundColor: TINTS.purple.bg,
        alignItems: 'center',
        justifyContent: 'center',
    },
    docInfo: { flex: 1, marginLeft: spacing.md },
    docLabel: { fontSize: 14, fontWeight: '600', color: colors.textPrimary },
    docStatusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2, gap: 4 },
    docStatus: { ...typography.caption, fontSize: 11.5, color: colors.textMuted },
    docAdd: {
        paddingHorizontal: spacing.md,
        paddingVertical: 7,
        borderRadius: radius.pill,
        backgroundColor: colors.primary,
        marginRight: spacing.xs,
    },
    docAddText: { ...typography.caption, fontWeight: '700', color: colors.textOnPrimary },
    docClear: {
        width: 30,
        height: 30,
        borderRadius: 15,
        backgroundColor: colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: spacing.xs,
    },

    btn: {
        height: 46,
        borderRadius: radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
    },
    btnSolid: { backgroundColor: colors.primary, ...shadow(0.15, 8) },
    btnOutline: {
        borderWidth: 1.2,
        borderColor: colors.primary,
        backgroundColor: '#FFFFFF',
    },
    btnOutlinePressed: { backgroundColor: colors.primaryLight },
    btnText: { ...typography.button, fontSize: 15, color: colors.textOnPrimary },
    btnTextOutline: { color: colors.primary },

    bottomBar: {
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        flexDirection: 'row',
        padding: spacing.lg,
        paddingBottom: Platform.OS === 'ios' ? spacing.xl : spacing.lg,
        backgroundColor: colors.surface,
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        ...shadow(0.1, 12),
    },

    backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
    sheet: {
        backgroundColor: colors.surface,
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        padding: spacing.lg,
        paddingBottom: Platform.OS === 'ios' ? spacing.xl : spacing.lg,
    },
    sheetHandle: {
        alignSelf: 'center',
        width: 40,
        height: 4,
        borderRadius: 2,
        backgroundColor: colors.border,
        marginBottom: spacing.lg,
    },
    sheetTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: colors.textPrimary,
        textAlign: 'center',
        marginBottom: spacing.lg,
    },
    sheetRow: { flexDirection: 'row', marginBottom: spacing.md },
    sheetOption: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: spacing.lg,
        marginHorizontal: spacing.xs,
        borderRadius: 20,
        backgroundColor: colors.background,
    },
    sheetIcon: {
        width: 52,
        height: 52,
        borderRadius: 26,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: spacing.sm,
    },
    sheetOptionText: { ...typography.caption, fontWeight: '600', color: colors.textPrimary },
    sheetCancel: { height: 48, alignItems: 'center', justifyContent: 'center' },
    sheetCancelText: { ...typography.body, fontWeight: '600', color: colors.textSecondary },
});
