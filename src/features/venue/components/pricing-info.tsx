import Field from '@/components/UI/InputField';
import {
    StepHeader,
    SectionCard,
    SectionTitle,
    PickerRow,
    NavButtons,
} from '@/components/UI/shared-components';
import { Colors, Spacing, Typography, Radii, Shadows } from '@/theme';
import React, { useState, useRef, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Modal,
    FlatList,
    Platform,
    TextInput,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { VenueFormData } from '../types/VenueFormData';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const ADVANCE_OPTIONS = [
    'Select option',
    'Same day allowed',
    '24 hours in advance',
    '48 hours in advance',
    '1 week in advance',
];

/** Toggleable periods — each has a checkbox to enable/disable it */
const TOGGLE_PRICE_ROWS: Array<{ key: 'perHour' | 'halfDay' | 'fullDay'; label: string }> = [
    { key: 'perHour', label: 'Per Hour' },
    { key: 'halfDay', label: 'Half Day (4 hours)' },
    { key: 'fullDay', label: 'Full Day (8 hours)' },
];
const EXTENDED_RENT_ROWS = [
    { key: 'hourly', label: 'Hourly' },
    { key: 'halfDay', label: 'Half Day (4 Hrs)' },
    { key: 'fullDay', label: 'Full Day (12 Hrs)' },
] as const;
const EXTENDED_PAX_ROWS = [
    { key: 'withoutFood', label: 'Per Pax without food' },
    { key: 'breakfastOnly', label: 'Per Pax with only breakfast' },
    { key: 'breakfastLunch', label: 'Per Pax with breakfast + lunch' },
    { key: 'lunchOnly', label: 'Per Pax with only lunch' },
    { key: 'dinnerOnly', label: 'Per Pax with only dinner' },
    { key: 'allMeals', label: 'Per Pax with breakfast + lunch + dinner' },
] as const;
const EXTENDED_PRICING_MODELS = [
    { key: 'onlyRent', label: 'Only Rent' },
    { key: 'rentWithAmenities', label: 'Rent (Included Amenities)' },
    { key: 'perPax', label: 'Per Pax' },
] as const;
/** Always-active row — no checkbox */
const EXTRA_HOUR_ROW = { key: 'extraHour', label: 'Extra Hour Rate' };

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')); // 01-12
const MINUTES = ['00', '15', '30', '45'];
const PERIODS = ['AM', 'PM'];
const CONFIRMATION_HOURS: Array<1 | 2 | 3> = [1, 2, 3];
const ITEM_H = 48; // height of each drum item

// ─── Drum column ──────────────────────────────────────────────────────────────
function DrumColumn({
    items,
    selected,
    onSelect,
    width = 64,
}: {
    items: string[];
    selected: string;
    onSelect: (v: string) => void;
    width?: number;
}) {
    const ref = useRef<FlatList>(null);
    const idx = items.indexOf(selected);

    return (
        <View style={[dc.wrap, { width }]}>
            {/* faded top / bottom overlays */}
            <View style={dc.fadeTop} pointerEvents="none" />
            <View style={dc.fadeBottom} pointerEvents="none" />
            {/* centre highlight bar */}
            <View style={dc.highlight} pointerEvents="none" />

            <FlatList
                ref={ref}
                data={items}
                keyExtractor={i => i}
                showsVerticalScrollIndicator={false}
                snapToInterval={ITEM_H}
                decelerationRate="fast"
                initialScrollIndex={Math.max(idx, 0)}
                getItemLayout={(_, index) => ({
                    length: ITEM_H,
                    offset: ITEM_H * index,
                    index,
                })}
                contentContainerStyle={{ paddingVertical: ITEM_H }}
                renderItem={({ item }) => {
                    const active = item === selected;
                    return (
                        <TouchableOpacity
                            style={dc.item}
                            activeOpacity={0.7}
                            onPress={() => {
                                onSelect(item);
                                ref.current?.scrollToIndex({
                                    index: items.indexOf(item),
                                    animated: true,
                                });
                            }}
                        >
                            <Text style={[dc.itemText, active && dc.itemTextActive]}>{item}</Text>
                        </TouchableOpacity>
                    );
                }}
                onMomentumScrollEnd={e => {
                    const newIdx = Math.round(e.nativeEvent.contentOffset.y / ITEM_H);
                    const clamped = Math.max(0, Math.min(newIdx, items.length - 1));
                    onSelect(items[clamped]);
                }}
            />
        </View>
    );
}

// ─── Time Picker Modal ────────────────────────────────────────────────────────
interface TimePickerModalProps {
    visible: boolean;
    label: string;
    value: string; // "09:00 AM"
    onDone: (v: string) => void;
    onClose: () => void;
}

function parseTime(v: string) {
    const match = v.match(/^(\d{2}):(\d{2})\s?(AM|PM)$/i);
    if (match) return { h: match[1], m: match[2], p: match[3].toUpperCase() };
    return { h: '09', m: '00', p: 'AM' };
}

function TimePickerModal({ visible, label, value, onDone, onClose }: TimePickerModalProps) {
    const parsed = parseTime(value);
    const [h, setH] = useState(parsed.h);
    const [m, setM] = useState(parsed.m);
    const [p, setP] = useState(parsed.p);

    // reset whenever dialog opens with a fresh value
    React.useEffect(() => {
        if (visible) {
            const { h: ph, m: pm, p: pp } = parseTime(value);
            setH(ph);
            setM(pm);
            setP(pp);
        }
    }, [visible, value]);

    const confirm = () => {
        onDone(`${h}:${m} ${p}`);
        onClose();
    };

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
            statusBarTranslucent
        >
            <TouchableOpacity style={tp.backdrop} activeOpacity={1} onPress={onClose} />

            <View style={tp.sheet}>
                {/* Header */}
                <View style={tp.header}>
                    <TouchableOpacity onPress={onClose} hitSlop={8}>
                        <Ionicons name="close" size={20} color={Colors.charcoalMid} />
                    </TouchableOpacity>
                    <Text style={tp.title}>{label}</Text>
                    <TouchableOpacity onPress={confirm} hitSlop={8}>
                        <Text style={tp.done}>Done</Text>
                    </TouchableOpacity>
                </View>

                {/* Preview */}
                <View style={tp.preview}>
                    <Ionicons name="time-outline" size={18} color={Colors.primary} />
                    <Text style={tp.previewText}>
                        {h}:{m} {p}
                    </Text>
                </View>

                {/* Drums */}
                <View style={tp.drums}>
                    <DrumColumn items={HOURS} selected={h} onSelect={setH} width={72} />
                    <Text style={tp.colon}>:</Text>
                    <DrumColumn items={MINUTES} selected={m} onSelect={setM} width={72} />
                    <DrumColumn items={PERIODS} selected={p} onSelect={setP} width={64} />
                </View>

                {/* Quick presets */}
                <Text style={tp.presetsLabel}>Quick select</Text>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={tp.presets}
                >
                    {[
                        '06:00 AM',
                        '07:00 AM',
                        '08:00 AM',
                        '09:00 AM',
                        '10:00 AM',
                        '12:00 PM',
                        '01:00 PM',
                        '05:00 PM',
                        '06:00 PM',
                        '08:00 PM',
                        '09:00 PM',
                        '10:00 PM',
                    ].map(t => {
                        const active = `${h}:${m} ${p}` === t;
                        return (
                            <TouchableOpacity
                                key={t}
                                style={[tp.preset, active && tp.presetActive]}
                                onPress={() => {
                                    const { h: ph, m: pm, p: pp } = parseTime(t);
                                    setH(ph);
                                    setM(pm);
                                    setP(pp);
                                }}
                                activeOpacity={0.75}
                            >
                                <Text style={[tp.presetText, active && tp.presetTextActive]}>
                                    {t}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>

                <TouchableOpacity style={tp.confirmBtn} onPress={confirm} activeOpacity={0.85}>
                    <Text style={tp.confirmText}>Confirm</Text>
                </TouchableOpacity>
            </View>
        </Modal>
    );
}

// ─── Error row (matches the pattern used in the other steps) ─────────────────
function ErrorRow({ msg }: { msg: string }) {
    return (
        <View style={errS.row}>
            <Ionicons name="alert-circle" size={12} color={Colors.danger} />
            <Text style={errS.text}>{msg}</Text>
        </View>
    );
}
const errS = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'flex-start', gap: 4, marginTop: 5 },
    text: { flex: 1, fontSize: 11, color: Colors.danger, fontWeight: Typography.semiBold },
});

// ─── Time Field (trigger button) ──────────────────────────────────────────────
function TimeField({
    label,
    value,
    onPress,
    error,
}: {
    label: string;
    value: string;
    onPress: () => void;
    error?: string;
}) {
    const hasValue = value && value !== '';
    return (
        <View style={tf.wrap}>
            <Text style={tf.label}>{label}</Text>
            <TouchableOpacity
                style={[tf.btn, !!error && tf.btnError]}
                onPress={onPress}
                activeOpacity={0.8}
            >
                <Ionicons
                    name="time-outline"
                    size={18}
                    color={hasValue ? Colors.primary : Colors.charcoalLight}
                />
                <Text style={[tf.value, !hasValue && tf.placeholder]}>
                    {hasValue ? value : 'Select time'}
                </Text>
                <Ionicons name="chevron-down" size={15} color={Colors.charcoalLight} />
            </TouchableOpacity>
            {!!error && <ErrorRow msg={error} />}
        </View>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────
interface Props {
    data: VenueFormData['pricing'];
    onChange: (data: VenueFormData['pricing']) => void;
    onPrev: () => void;
    onNext: () => void;
    showExtendedPricing?: boolean;
}

export default function Step4Pricing({
    data,
    onChange,
    onPrev,
    onNext,
    showExtendedPricing = false,
}: Props) {
    const set = (patch: Partial<VenueFormData['pricing']>) => onChange({ ...data, ...patch });

    const [advOpen, setAdvOpen] = useState(false);
    const [openPickerOpen, setOpenPickerOpen] = useState(false);
    const [closePickerOpen, setClosePickerOpen] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const clearErr = (key: string) => setErrors(p => ({ ...p, [key]: '' }));

    const updatePrice = (key: string, type: 'weekday' | 'weekend', value: string) => {
        set({ prices: { ...data.prices, [key]: { ...data.prices[key], [type]: value } } });
        clearErr(key === EXTRA_HOUR_ROW.key ? 'extraHour' : 'pricingStructure');
    };

    const togglePeriod = (key: 'perHour' | 'halfDay' | 'fullDay') => {
        set({
            enabledOptions: {
                ...data.enabledOptions,
                [key]: !data.enabledOptions?.[key],
            },
        });
        clearErr('pricingStructure');
    };

    const toggleExtendedPricingModel = (
        key: VenueFormData['pricing']['selectedPricingModels'][number],
    ) => {
        set({
            selectedPricingModels: data.selectedPricingModels.includes(key)
                ? data.selectedPricingModels.filter(model => model !== key)
                : [...data.selectedPricingModels, key],
        });
    };

    const updateExtendedRent = (
        model: 'onlyRent' | 'rentWithAmenities',
        duration: 'hourly' | 'halfDay' | 'fullDay',
        field: 'rate' | 'extraPerHour',
        value: string,
    ) => {
        set({
            [model]: {
                ...data[model],
                [duration]: {
                    ...data[model][duration],
                    [field]: value.replace(/\D/g, ''),
                },
            },
        });
    };

    const updateExtendedPax = (
        packageKey: (typeof EXTENDED_PAX_ROWS)[number]['key'],
        field: 'rate' | 'minPax',
        value: string,
    ) => {
        set({
            perPax: {
                ...data.perPax,
                [packageKey]: {
                    ...data.perPax[packageKey],
                    [field]: value.replace(/\D/g, ''),
                },
            },
        });
    };

    const toggleDay = (day: string) => {
        set({
            availDays: data.availDays.includes(day)
                ? data.availDays.filter(d => d !== day)
                : [...data.availDays, day],
        });
        clearErr('availDays');
    };

    // ── Validation ──────────────────────────────────────────────────────────
    const validate = () => {
        const e: Record<string, string> = {};

        const enabledRows = TOGGLE_PRICE_ROWS.filter(row => !!data.enabledOptions?.[row.key]);
        if (enabledRows.length === 0) {
            e.pricingStructure =
                'Enable at least one pricing period (Per Hour, Half Day, or Full Day)';
        } else {
            const missingRate = enabledRows.find(row => {
                const weekday = data.prices[row.key]?.weekday?.trim();
                const weekend = data.prices[row.key]?.weekend?.trim();
                return !weekday || !weekend;
            });
            if (missingRate) {
                e.pricingStructure = `Enter both weekday & weekend rate for ${missingRate.label}`;
            }
        }

        const extraWeekday = data.prices[EXTRA_HOUR_ROW.key]?.weekday?.trim();
        const extraWeekend = data.prices[EXTRA_HOUR_ROW.key]?.weekend?.trim();
        if (!extraWeekday || !extraWeekend) {
            e.extraHour = 'Extra hour rate is required for both weekday & weekend';
        }

        if (!data.openTime) e.openTime = 'Opening time is required';
        if (!data.closeTime) e.closeTime = 'Closing time is required';

        if (data.availDays.length === 0) e.availDays = 'Select at least one available day';

        if (!data.advanceBooking || data.advanceBooking === ADVANCE_OPTIONS[0]) {
            e.advanceBooking = 'Select a minimum advance booking option';
        }

        if (!data.confirmationHours) {
            e.confirmationHours = 'Select a booking confirmation time';
        }

        setErrors(e);
        return Object.keys(e).length === 0;
    };

    return (
        <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 20 }}
        >
            {/* <StepHeader title="Step 4: Pricing" current={4} /> */}

            {/* ── Pricing Structure ── */}
            <SectionCard accentColor={Colors.primary}>
                <SectionTitle
                    icon="logo-usd"
                    title="Pricing Structure"
                    subtitle="Select which pricing options you want to offer"
                />
                <View style={s.tableHeader}>
                    <View style={{ flex: 1.3 }}>
                        <Text style={s.colHead}>Period</Text>
                        <Text style={s.colHeadNote}>(Select to enable)</Text>
                    </View>
                    <Text style={[s.colHead, { flex: 1 }]}>Weekday (Mon-Fri)</Text>
                    <Text style={[s.colHead, { flex: 1 }]}>Weekend (Sat-Sun)</Text>
                </View>

                {TOGGLE_PRICE_ROWS.map(row => {
                    const enabled = !!data.enabledOptions?.[row.key];
                    return (
                        <View key={row.key} style={s.priceRow}>
                            <TouchableOpacity
                                style={s.priceLabelRow}
                                onPress={() => togglePeriod(row.key)}
                                activeOpacity={0.75}
                            >
                                <View style={[s.checkbox, enabled && s.checkboxActive]}>
                                    {enabled && (
                                        <Ionicons name="checkmark" size={12} color={Colors.white} />
                                    )}
                                </View>
                                <Text style={s.priceLabel}>{row.label}</Text>
                            </TouchableOpacity>
                            <View style={[{ flex: 1 }, !enabled && s.priceInputDisabled]}>
                                <Field
                                    label=""
                                    placeholder="₹ 0"
                                    icon=""
                                    value={enabled ? data.prices[row.key]?.weekday || '' : ''}
                                    onChangeText={(v: any) => updatePrice(row.key, 'weekday', v)}
                                    keyboardType="numeric"
                                />
                            </View>
                            <View style={[{ flex: 1 }, !enabled && s.priceInputDisabled]}>
                                <Field
                                    label=""
                                    placeholder="₹ 0"
                                    icon=""
                                    value={enabled ? data.prices[row.key]?.weekend || '' : ''}
                                    onChangeText={(v: any) => updatePrice(row.key, 'weekend', v)}
                                    keyboardType="numeric"
                                />
                            </View>
                        </View>
                    );
                })}
                {!!errors.pricingStructure && <ErrorRow msg={errors.pricingStructure} />}

                {/* Extra Hour Rate — always active, no checkbox */}
                <View style={s.priceRow}>
                    <Text style={[s.priceLabel, { flex: 1.3, marginLeft: 30 }]}>
                        {EXTRA_HOUR_ROW.label} <Text style={s.req}>*</Text>
                    </Text>
                    <View style={{ flex: 1 }}>
                        <Field
                            label=""
                            placeholder="₹ 0"
                            icon=""
                            value={data.prices[EXTRA_HOUR_ROW.key]?.weekday || ''}
                            onChangeText={(v: any) => updatePrice(EXTRA_HOUR_ROW.key, 'weekday', v)}
                            keyboardType="numeric"
                        />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Field
                            label=""
                            placeholder="₹ 0"
                            icon=""
                            value={data.prices[EXTRA_HOUR_ROW.key]?.weekend || ''}
                            onChangeText={(v: any) => updatePrice(EXTRA_HOUR_ROW.key, 'weekend', v)}
                            keyboardType="numeric"
                        />
                    </View>
                </View>
                {!!errors.extraHour && <ErrorRow msg={errors.extraHour} />}
            </SectionCard>

            {showExtendedPricing && (
                <SectionCard accentColor={Colors.info}>
                    <SectionTitle
                        icon="pricetag-outline"
                        title="Additional Pricing Models"
                        subtitle="Edit the venue, amenities, and per-person rates"
                        iconColor={Colors.info}
                        bgColor={Colors.infoLight}
                    />
                    <View style={s.extendedModelChoices}>
                        {EXTENDED_PRICING_MODELS.map(model => {
                            const selected = data.selectedPricingModels.includes(model.key);
                            return (
                                <TouchableOpacity
                                    key={model.key}
                                    style={[
                                        s.extendedModelChoice,
                                        selected && s.extendedModelChoiceSelected,
                                    ]}
                                    onPress={() => toggleExtendedPricingModel(model.key)}
                                    activeOpacity={0.8}
                                >
                                    <Text
                                        style={[
                                            s.extendedModelText,
                                            selected && s.extendedModelTextSelected,
                                        ]}
                                    >
                                        {model.label}
                                    </Text>
                                    <View
                                        style={[
                                            s.extendedCheckbox,
                                            selected && s.extendedCheckboxSelected,
                                        ]}
                                    >
                                        {selected && (
                                            <Ionicons
                                                name="checkmark"
                                                size={12}
                                                color={Colors.white}
                                            />
                                        )}
                                    </View>
                                </TouchableOpacity>
                            );
                        })}
                    </View>

                    {(['onlyRent', 'rentWithAmenities'] as const).map(
                        model =>
                            data.selectedPricingModels.includes(model) && (
                                <View key={model} style={s.extendedRateGroup}>
                                    <Text style={s.extendedRateTitle}>
                                        {model === 'onlyRent'
                                            ? 'ONLY RENT'
                                            : 'RENT (INCLUDED AMENITIES)'}
                                    </Text>
                                    <View style={s.extendedTableHeader}>
                                        <Text style={[s.extendedColumnHeader, s.extendedDuration]}>
                                            Duration Type
                                        </Text>
                                        <Text style={[s.extendedColumnHeader, s.extendedAmount]}>
                                            Rate (₹)
                                        </Text>
                                        <Text style={[s.extendedColumnHeader, s.extendedAmount]}>
                                            Extra Per Hr. (₹)
                                        </Text>
                                    </View>
                                    {EXTENDED_RENT_ROWS.map(row => (
                                        <View key={`${model}-${row.key}`} style={s.extendedRateRow}>
                                            <Text
                                                style={[s.extendedDurationText, s.extendedDuration]}
                                            >
                                                {row.label}
                                            </Text>
                                            {(['rate', 'extraPerHour'] as const).map(field => (
                                                <TextInput
                                                    key={field}
                                                    style={[s.extendedInput, s.extendedAmount]}
                                                    placeholder="₹ 0"
                                                    placeholderTextColor={Colors.charcoalLight}
                                                    value={data[model][row.key][field]}
                                                    onChangeText={value =>
                                                        updateExtendedRent(
                                                            model,
                                                            row.key,
                                                            field,
                                                            value,
                                                        )
                                                    }
                                                    keyboardType="numeric"
                                                    accessibilityLabel={`${model} ${row.label} ${field}`}
                                                />
                                            ))}
                                        </View>
                                    ))}
                                </View>
                            ),
                    )}

                    {data.selectedPricingModels.includes('perPax') && (
                        <View style={s.extendedRateGroup}>
                            <Text style={s.extendedRateTitle}>PER PAX (PER PERSON)</Text>
                            <View style={s.extendedTableHeader}>
                                <Text style={[s.extendedColumnHeader, s.extendedDuration]}>
                                    Meal / Package Type
                                </Text>
                                <Text style={[s.extendedColumnHeader, s.extendedAmount]}>
                                    Rate (₹)
                                </Text>
                                <Text style={[s.extendedColumnHeader, s.extendedAmount]}>
                                    Minimum Pax
                                </Text>
                            </View>
                            {EXTENDED_PAX_ROWS.map(row => (
                                <View key={row.key} style={s.extendedRateRow}>
                                    <Text style={[s.extendedDurationText, s.extendedDuration]}>
                                        {row.label}
                                    </Text>
                                    {(['rate', 'minPax'] as const).map(field => (
                                        <TextInput
                                            key={field}
                                            style={[s.extendedInput, s.extendedAmount]}
                                            placeholder={field === 'rate' ? '₹ 0' : '0'}
                                            placeholderTextColor={Colors.charcoalLight}
                                            value={data.perPax[row.key][field]}
                                            onChangeText={value =>
                                                updateExtendedPax(row.key, field, value)
                                            }
                                            keyboardType="numeric"
                                            accessibilityLabel={`${row.label} ${field}`}
                                        />
                                    ))}
                                </View>
                            ))}
                        </View>
                    )}
                </SectionCard>
            )}

            {/* ── Availability Schedule ── */}
            <SectionCard accentColor={Colors.info}>
                <SectionTitle
                    icon="time-outline"
                    title="Availability Schedule"
                    iconColor={Colors.info}
                    bgColor={Colors.infoLight}
                />

                {/* Time pickers */}
                <View style={s.row}>
                    <View style={{ flex: 1 }}>
                        <TimeField
                            label="Opening Time"
                            value={data.openTime}
                            onPress={() => setOpenPickerOpen(true)}
                            error={errors.openTime}
                        />
                    </View>
                    <View style={{ flex: 1 }}>
                        <TimeField
                            label="Closing Time"
                            value={data.closeTime}
                            onPress={() => setClosePickerOpen(true)}
                            error={errors.closeTime}
                        />
                    </View>
                </View>

                {/* Available Days */}
                <Text style={s.sectionLabel}>
                    AVAILABLE DAYS <Text style={s.req}>*</Text>
                </Text>
                <View style={s.daysGrid}>
                    {DAYS.map(day => {
                        const active = data.availDays.includes(day);
                        return (
                            <TouchableOpacity
                                key={day}
                                style={[s.dayChip, active && s.dayChipActive]}
                                onPress={() => toggleDay(day)}
                                activeOpacity={0.75}
                            >
                                <Text style={[s.dayText, active && s.dayTextActive]}>
                                    {day.slice(0, 3)}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
                {!!errors.availDays && <ErrorRow msg={errors.availDays} />}

                {/* Advance Booking */}
                <View style={{ marginTop: Spacing.md }}>
                    <Text style={s.sectionLabel}>
                        MINIMUM ADVANCE BOOKING <Text style={s.req}>*</Text>
                    </Text>
                    <PickerRow
                        value={data.advanceBooking}
                        options={ADVANCE_OPTIONS}
                        open={advOpen}
                        onToggle={() => setAdvOpen(!advOpen)}
                        onSelect={v => {
                            set({ advanceBooking: v });
                            setAdvOpen(false);
                            clearErr('advanceBooking');
                        }}
                    />
                    {!!errors.advanceBooking && <ErrorRow msg={errors.advanceBooking} />}
                </View>
            </SectionCard>

            <View style={s.confirmCard}>
                <View style={s.confirmHeader}>
                    <View style={s.confirmIconWrap}>
                        <Ionicons name="timer-outline" size={18} color={Colors.info} />
                    </View>
                    <View style={{ flex: 1 }}>
                        <Text style={s.confirmTitle}>
                            Booking Confirmation Time <Text style={s.req}>*</Text>
                        </Text>
                        <Text style={s.confirmSub}>
                            How long will you take to confirm a booking request?
                        </Text>
                    </View>
                </View>

                <View style={s.hoursRow}>
                    {CONFIRMATION_HOURS.map(hr => {
                        const active = data.confirmationHours === hr;
                        return (
                            <TouchableOpacity
                                key={hr}
                                style={[s.hourChip, active && s.hourChipActive]}
                                onPress={() => {
                                    set({ confirmationHours: hr });
                                    clearErr('confirmationHours');
                                }}
                                activeOpacity={0.75}
                            >
                                <View style={[s.hourCircle, active && s.hourCircleActive]}>
                                    <Text style={[s.hourNum, active && s.hourNumActive]}>{hr}</Text>
                                </View>
                                <Text style={[s.hourLabel, active && s.hourLabelActive]}>
                                    {hr === 1 ? '1 Hour' : `${hr} Hours`}
                                </Text>
                                {active && (
                                    <Ionicons
                                        name="checkmark-circle"
                                        size={16}
                                        color={Colors.info}
                                        style={{ marginLeft: 4 }}
                                    />
                                )}
                            </TouchableOpacity>
                        );
                    })}
                </View>
                {!!errors.confirmationHours && <ErrorRow msg={errors.confirmationHours} />}

                {!!data.confirmationHours && (
                    <View style={s.confirmNote}>
                        <Ionicons
                            name="information-circle-outline"
                            size={13}
                            color={Colors.charcoalLight}
                        />
                        <Text style={s.confirmNoteText}>
                            You must confirm or decline booking requests within{' '}
                            <Text style={s.confirmNoteHighlight}>
                                {data.confirmationHours}{' '}
                                {data.confirmationHours === 1 ? 'hour' : 'hours'}
                            </Text>{' '}
                            of receiving them.
                        </Text>
                    </View>
                )}
            </View>

            {/* ── Blackout Dates ── */}
            <SectionCard accentColor={Colors.danger}>
                <SectionTitle
                    icon="calendar-outline"
                    title="Blackout Dates (Optional)"
                    subtitle="Dates when venue is unavailable"
                    iconColor={Colors.danger}
                    bgColor={Colors.dangerLight}
                />
                <Field
                    label="Date"
                    placeholder="dd-mm-yyyy"
                    icon="calendar-outline"
                    value={data.blackoutDate}
                    onChangeText={v => set({ blackoutDate: v })}
                />
                <Text style={s.hint}>
                    Note: You can add multiple blackout dates after venue approval
                </Text>
            </SectionCard>

            <SectionCard accentColor={Colors.warning}>
                <SectionTitle
                    icon="receipt-outline"
                    title="Pricing & Taxes"
                    subtitle="Set the GST treatment guests should see when they book"
                    iconColor={Colors.warning}
                    bgColor={Colors.warningLight}
                />
                {(['GST Included', 'GST Extra', 'GST Not Applicable'] as const).map(option => {
                    const selected = data.taxType === option;
                    return (
                        <TouchableOpacity
                            key={option}
                            style={[s.taxOption, selected && s.taxOptionSelected]}
                            onPress={() => set({ taxType: option })}
                            activeOpacity={0.75}
                        >
                            <View style={[s.checkbox, selected && s.checkboxActive]}>
                                {selected && (
                                    <Ionicons name="checkmark" size={12} color={Colors.white} />
                                )}
                            </View>
                            <Text style={[s.taxOptionText, selected && s.taxOptionTextSelected]}>
                                {option}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
                {data.taxType !== 'GST Not Applicable' && (
                    <Field
                        label="GST rate (%)"
                        placeholder="e.g. 18"
                        icon="calculator-outline"
                        value={data.gstRate}
                        onChangeText={value => set({ gstRate: value.replace(/[^0-9.]/g, '') })}
                        keyboardType="numeric"
                    />
                )}
            </SectionCard>

            <NavButtons
                onPrev={onPrev}
                onNext={() => {
                    if (validate()) onNext();
                }}
            />

            {/* ── Time Picker Modals ── */}
            <TimePickerModal
                visible={openPickerOpen}
                label="Opening Time"
                value={data.openTime || '09:00 AM'}
                onDone={v => {
                    set({ openTime: v });
                    clearErr('openTime');
                }}
                onClose={() => setOpenPickerOpen(false)}
            />
            <TimePickerModal
                visible={closePickerOpen}
                label="Closing Time"
                value={data.closeTime || '09:00 PM'}
                onDone={v => {
                    set({ closeTime: v });
                    clearErr('closeTime');
                }}
                onClose={() => setClosePickerOpen(false)}
            />
        </ScrollView>
    );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
    extendedModelChoices: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: Spacing.sm,
        marginBottom: Spacing.md,
    },
    extendedModelChoice: {
        minHeight: 42,
        flexGrow: 1,
        flexBasis: '30%',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: Spacing.xs,
        paddingHorizontal: Spacing.sm,
        borderWidth: 1.5,
        borderColor: Colors.border,
        borderRadius: Radii.md,
        backgroundColor: Colors.background,
    },
    extendedModelChoiceSelected: {
        borderColor: Colors.primaryBorder,
        backgroundColor: Colors.primaryHighLight,
    },
    extendedModelText: {
        flexShrink: 1,
        color: Colors.charcoalMid,
        fontSize: Typography.xs,
        fontWeight: Typography.bold,
    },
    extendedModelTextSelected: { color: Colors.primaryDark },
    extendedCheckbox: {
        width: 15,
        height: 15,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: Colors.primary,
        borderRadius: 4,
        backgroundColor: Colors.surface,
    },
    extendedCheckboxSelected: {
        borderColor: Colors.primary,
        backgroundColor: Colors.primary,
    },
    extendedRateGroup: {
        marginTop: Spacing.sm,
        padding: Spacing.sm,
        borderRadius: Radii.md,
        backgroundColor: Colors.background,
    },
    extendedRateTitle: {
        color: Colors.charcoal,
        fontSize: Typography.sm,
        fontWeight: Typography.extraBold,
        marginBottom: Spacing.sm,
    },
    extendedTableHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.xs,
        paddingBottom: Spacing.xs,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
        marginBottom: Spacing.xs,
    },
    extendedColumnHeader: {
        color: Colors.charcoalMid,
        fontSize: 9,
        fontWeight: Typography.bold,
    },
    extendedDuration: { flex: 1.15 },
    extendedAmount: { flex: 0.9 },
    extendedRateRow: {
        minHeight: 42,
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.xs,
        paddingVertical: Spacing.xs,
        borderBottomWidth: 1,
        borderBottomColor: Colors.divider,
    },
    extendedDurationText: {
        color: Colors.charcoalMid,
        fontSize: 10,
        fontWeight: Typography.medium,
    },
    extendedInput: {
        minHeight: 34,
        paddingHorizontal: 6,
        paddingVertical: 4,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: Radii.sm,
        backgroundColor: Colors.surface,
        color: Colors.charcoal,
        fontSize: Typography.xs,
    },
    tableHeader: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        paddingBottom: Spacing.sm,
        borderBottomWidth: 1.5,
        borderBottomColor: Colors.border,
        marginBottom: Spacing.sm,
    },
    colHead: {
        fontSize: Typography.xs,
        fontWeight: Typography.bold,
        color: Colors.charcoal,
    },
    colHeadNote: {
        fontSize: 10,
        color: Colors.charcoalLight,
        fontWeight: Typography.medium,
        marginTop: 1,
    },
    priceRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        paddingVertical: Spacing.xs,
    },
    priceLabelRow: {
        flex: 1.3,
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
    },
    priceLabel: {
        fontSize: Typography.sm,
        color: Colors.charcoalMid,
        fontWeight: Typography.medium,
    },
    checkbox: {
        width: 20,
        height: 20,
        borderRadius: 5,
        borderWidth: 1.5,
        borderColor: Colors.border,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.surface,
    },
    checkboxActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
    priceInputDisabled: { opacity: 0.45 },
    row: { flexDirection: 'row', gap: Spacing.sm },
    sectionLabel: {
        fontSize: 11,
        fontWeight: Typography.bold,
        color: Colors.charcoalMid,
        letterSpacing: 0.8,
        textTransform: 'uppercase',
        marginBottom: 7,
    },
    confirmCard: {
        marginHorizontal: Spacing.lg,
        marginTop: Spacing.md,
        padding: Spacing.md,
        backgroundColor: Colors.surface,
        borderRadius: Radii.md,
        borderWidth: 1,
        borderColor: Colors.border,
        ...Shadows.card,
    },
    confirmHeader: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: Spacing.sm,
        marginBottom: Spacing.md,
    },
    confirmIconWrap: {
        width: 34,
        height: 34,
        borderRadius: Radii.sm,
        backgroundColor: Colors.infoLight,
        alignItems: 'center',
        justifyContent: 'center',
    },
    confirmTitle: {
        fontSize: Typography.md,
        fontWeight: Typography.bold,
        color: Colors.charcoal,
    },
    confirmSub: { fontSize: Typography.sm, color: Colors.charcoalLight, marginTop: 2 },
    hoursRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.sm },
    hourChip: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: Spacing.sm,
        paddingHorizontal: Spacing.xs,
        borderRadius: Radii.md,
        borderWidth: 1.5,
        borderColor: Colors.border,
        backgroundColor: Colors.background,
        gap: Spacing.xs,
    },
    hourChipActive: {
        borderColor: Colors.info ?? Colors.primary,
        backgroundColor: Colors.infoLight ?? Colors.primaryLight,
    },
    hourCircle: {
        width: 28,
        height: 28,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: Colors.border,
    },
    hourCircleActive: { backgroundColor: Colors.info ?? Colors.primary },
    hourNum: {
        fontSize: Typography.base,
        fontWeight: Typography.extraBold,
        color: Colors.charcoalLight,
    },
    hourNumActive: { color: Colors.white },
    hourLabel: {
        fontSize: Typography.sm,
        fontWeight: Typography.semiBold,
        color: Colors.charcoalLight,
    },
    hourLabelActive: { color: Colors.info ?? Colors.primary },
    confirmNote: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: Spacing.xs,
        backgroundColor: Colors.background,
        borderRadius: Radii.sm,
        padding: Spacing.sm,
        marginTop: Spacing.xs,
    },
    confirmNoteText: {
        flex: 1,
        fontSize: Typography.xs,
        color: Colors.charcoalLight,
        lineHeight: 16,
    },
    confirmNoteHighlight: { fontWeight: Typography.bold, color: Colors.charcoalMid },
    req: { color: Colors.primary },
    daysGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
    dayChip: {
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        borderRadius: Radii.full,
        borderWidth: 1.5,
        borderColor: Colors.border,
        backgroundColor: Colors.surface,
    },
    dayChipActive: { backgroundColor: Colors.primaryLight, borderColor: Colors.primaryBorder },
    dayText: {
        fontSize: Typography.sm,
        fontWeight: Typography.semiBold,
        color: Colors.charcoalLight,
    },
    dayTextActive: { color: Colors.primary },
    hint: { fontSize: Typography.xs, color: Colors.charcoalLight, marginTop: -Spacing.sm },
    taxOption: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        borderWidth: 1,
        borderColor: Colors.border,
        borderRadius: Radii.md,
        padding: Spacing.md,
        marginBottom: Spacing.sm,
        backgroundColor: Colors.background,
    },
    taxOptionSelected: { borderColor: Colors.primary, backgroundColor: Colors.primaryHighLight },
    taxOptionText: {
        fontSize: Typography.base,
        color: Colors.charcoalMid,
        fontWeight: Typography.medium,
    },
    taxOptionTextSelected: { color: Colors.primaryDark, fontWeight: Typography.bold },
});

// TimeField styles
const tf = StyleSheet.create({
    wrap: { marginBottom: Spacing.sm },
    label: {
        fontSize: Typography.xs,
        fontWeight: Typography.semiBold,
        color: Colors.charcoalMid,
        marginBottom: 5,
        textTransform: 'uppercase',
        letterSpacing: 0.6,
    },
    btn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        borderWidth: 1.5,
        borderColor: Colors.border,
        borderRadius: Radii.sm,
        paddingHorizontal: Spacing.md,
        paddingVertical: 13,
        backgroundColor: Colors.surface,
    },
    btnError: { borderColor: Colors.danger },
    value: {
        flex: 1,
        fontSize: Typography.base,
        color: Colors.charcoal,
        fontWeight: Typography.medium,
    },
    placeholder: { color: Colors.charcoalLight, fontWeight: Typography.regular },
});

// TimePicker modal styles
const tp = StyleSheet.create({
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.45)',
    },
    sheet: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: Colors.surface,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        paddingBottom: Platform.OS === 'ios' ? 34 : 20,
        paddingTop: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.12,
        shadowRadius: 16,
        elevation: 20,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.lg,
        paddingVertical: Spacing.md,
        borderBottomWidth: 1,
        borderBottomColor: Colors.border,
    },
    title: {
        fontSize: Typography.base,
        fontWeight: Typography.bold,
        color: Colors.charcoal,
    },
    done: {
        fontSize: Typography.base,
        fontWeight: Typography.bold,
        color: Colors.primary,
    },
    preview: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: Spacing.sm,
        paddingVertical: Spacing.md,
        backgroundColor: Colors.primaryLight,
        marginHorizontal: Spacing.lg,
        marginTop: Spacing.md,
        borderRadius: Radii.md,
        borderWidth: 1,
        borderColor: Colors.primaryBorder,
    },
    previewText: {
        fontSize: 28,
        fontWeight: Typography.bold,
        color: Colors.primary,
        letterSpacing: 2,
    },
    drums: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        height: ITEM_H * 3,
        overflow: 'hidden',
        marginVertical: Spacing.md,
        gap: 4,
    },
    colon: {
        fontSize: 28,
        fontWeight: Typography.bold,
        color: Colors.charcoalMid,
        marginBottom: 4,
    },
    presetsLabel: {
        fontSize: Typography.xs,
        fontWeight: Typography.bold,
        color: Colors.charcoalLight,
        letterSpacing: 0.8,
        textTransform: 'uppercase',
        marginHorizontal: Spacing.lg,
        marginBottom: Spacing.sm,
    },
    presets: {
        paddingHorizontal: Spacing.lg,
        gap: Spacing.sm,
        paddingBottom: Spacing.md,
    },
    preset: {
        paddingHorizontal: Spacing.md,
        paddingVertical: 7,
        borderRadius: Radii.full,
        borderWidth: 1.5,
        borderColor: Colors.border,
        backgroundColor: Colors.background,
    },
    presetActive: { backgroundColor: Colors.primaryLight, borderColor: Colors.primaryBorder },
    presetText: {
        fontSize: Typography.sm,
        color: Colors.charcoalMid,
        fontWeight: Typography.medium,
    },
    presetTextActive: { color: Colors.primary, fontWeight: Typography.semiBold },
    confirmBtn: {
        marginHorizontal: Spacing.lg,
        marginTop: Spacing.sm,
        backgroundColor: Colors.primary,
        borderRadius: Radii.md,
        paddingVertical: 14,
        alignItems: 'center',
    },
    confirmText: {
        fontSize: Typography.base,
        fontWeight: Typography.bold,
        color: Colors.white,
    },
});

// DrumColumn styles
const dc = StyleSheet.create({
    wrap: {
        height: ITEM_H * 3,
        overflow: 'hidden',
        position: 'relative',
    },
    item: {
        height: ITEM_H,
        alignItems: 'center',
        justifyContent: 'center',
    },
    itemText: {
        fontSize: 22,
        fontWeight: Typography.medium,
        color: Colors.charcoalLight,
    },
    itemTextActive: {
        fontSize: 26,
        fontWeight: Typography.bold,
        color: Colors.charcoal,
    },
    highlight: {
        position: 'absolute',
        top: ITEM_H,
        left: 4,
        right: 4,
        height: ITEM_H,
        borderRadius: Radii.sm,
        backgroundColor: Colors.primaryLight,
        borderWidth: 1.5,
        borderColor: Colors.primaryBorder,
        zIndex: 0,
    },
    fadeTop: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: ITEM_H,
        zIndex: 1,
        backgroundColor: Colors.surface,
        opacity: 0.7,
    },
    fadeBottom: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: ITEM_H,
        zIndex: 1,
        backgroundColor: Colors.surface,
        opacity: 0.7,
    },
});
