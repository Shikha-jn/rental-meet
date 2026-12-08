import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CircleCheck, Circle } from 'lucide-react-native';
import { colors, radius, spacing } from '@/theme';
import { F, Input, Pick, Section, Toggle } from './VenueFormUI';

const AMENITIES = [
    'Air Conditioning',
    'Wi-Fi',
    'Parking',
    'Power Backup',
    'Generator',
    'Lift',
    'Washrooms',
    'Drinking Water',
    'Reception',
    'Waiting Area',
    'CCTV',
    'Security',
    'Wheelchair Accessibility',
    'Ramp',
    'Fire Extinguishers',
    'First Aid',
    'Projector',
    'LED Screen',
    'Sound System',
    'Microphone',
    'Podium',
    'Whiteboard',
    'Conference Table',
    'Office Chairs',
    'Video Conferencing',
    'Stage',
    'Green Room',
    'Bridal Room',
    'Changing Room',
    'Lawn',
    'Garden',
    'Rooftop',
    'Swimming Pool',
    'DJ Area',
    'Lighting',
    'Dedicated Workstations',
    'Private Cabins / Meeting Rooms',
];

const EXTRAS: [string, string][] = [
    ['kitchenAccess', 'Kitchen access'],
    ['diningArea', 'Dining area'],
];

const AmenitiesStep = ({ f }: { f: F }) => {
    const basic: any[] = f.form.amenities.basic;
    const toggle = (name: string) => {
        const has = basic.some(a => a.name === name);
        f.update(
            'amenities.basic',
            has
                ? basic.filter(a => a.name !== name)
                : [
                      ...basic,
                      {
                          name,
                          available: true,
                          type: 'Included',
                          rate: 0,
                          rateType: 'Fixed',
                          maxQuantity: 0,
                      },
                  ],
        );
    };

    return (
        <>
            <Section title="Amenities available">
                {AMENITIES.map(name => {
                    const i = basic.findIndex(a => a.name === name);
                    const on = i >= 0;
                    return (
                        <View key={name} style={on && st.open}>
                            <Pressable style={st.row} onPress={() => toggle(name)}>
                                {on ? (
                                    <CircleCheck size={20} color={colors.primary} />
                                ) : (
                                    <Circle size={20} color={colors.textMuted} />
                                )}
                                <Text style={st.name}>{name}</Text>
                            </Pressable>
                            {on && (
                                <View style={st.detail}>
                                    <Pick
                                        f={f}
                                        path={`amenities.basic.${i}.type`}
                                        options={['Included', 'Paid']}
                                    />
                                    {basic[i].type === 'Paid' && (
                                        <>
                                            <Input
                                                f={f}
                                                path={`amenities.basic.${i}.rate`}
                                                label="Rate (₹)"
                                                kind="number"
                                            />
                                            <Pick
                                                f={f}
                                                path={`amenities.basic.${i}.rateType`}
                                                options={['Fixed', 'Per Use']}
                                            />
                                        </>
                                    )}
                                </View>
                            )}
                        </View>
                    );
                })}
            </Section>
            {EXTRAS.map(([key, label]) => (
                <Section key={key} title={label}>
                    <Toggle f={f} path={`amenities.${key}.available`} label="Available" />
                    {f.form.amenities[key].available && (
                        <>
                            <Pick
                                f={f}
                                path={`amenities.${key}.type`}
                                options={['Included', 'Paid']}
                            />
                            {f.form.amenities[key].type === 'Paid' && (
                                <Input
                                    f={f}
                                    path={`amenities.${key}.charges`}
                                    label="Charges (₹)"
                                    kind="number"
                                />
                            )}
                        </>
                    )}
                </Section>
            ))}
        </>
    );
};

export default AmenitiesStep;

const st = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 4 },
    name: { fontSize: 14, color: colors.textPrimary, flex: 1 },
    open: { padding: spacing.sm, borderRadius: radius.md, backgroundColor: colors.primarySoft },
    detail: { gap: spacing.sm, marginTop: spacing.sm },
});
