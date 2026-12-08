import React from 'react';
import { Err, Errors, F, Input, List, Pick, Row, Section, Toggle } from './VenueFormUI';

const MODELS = ['Only Rent', 'Rent With Amenities', 'Per Pax', 'Custom Pricing'];
const SLOTS: [string, string][] = [
    ['hourly', 'Hourly'],
    ['halfDay', 'Half day'],
    ['fullDay', 'Full day'],
];
const STANDARD: [string, string][] = [
    ['perHour', 'Per hour'],
    ['halfDay', 'Half day'],
    ['fullDay', 'Full day'],
];
const PAX: [string, string][] = [
    ['withoutFood', 'Without food'],
    ['breakfastOnly', 'Breakfast only'],
    ['breakfastLunch', 'Breakfast + lunch'],
    ['lunchOnly', 'Lunch only'],
    ['dinnerOnly', 'Dinner only'],
    ['allMeals', 'All meals'],
];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const RATE_KEYS = ['rate', 'weekday', 'weekend', 'hourlyRate', 'halfDayRate', 'fullDayRate'];

const hasRate = (o: any, key = ''): boolean =>
    key === 'enabledOptions'
        ? false
        : o && typeof o === 'object'
        ? Object.keys(o).some(k => hasRate(o[k], k))
        : RATE_KEYS.includes(key) && Number(o) > 0;

export const validate = (form: any): Errors => {
    const e: Errors = {};
    if (!hasRate(form.pricing)) e.pricing = 'Add at least one rate';
    if (!form.availability.availableDays.length)
        e['availability.availableDays'] = 'Select at least one day';
    return e;
};

const Slots = ({ f, base }: { f: F; base: string }) => (
    <>
        {SLOTS.map(([k, label]) => (
            <Row key={k}>
                <Input f={f} path={`${base}.${k}.rate`} label={`${label} rate (₹)`} kind="number" />
                <Input
                    f={f}
                    path={`${base}.${k}.extraPerHour`}
                    label="Extra / hour (₹)"
                    kind="number"
                />
            </Row>
        ))}
    </>
);

const PricingStep = ({ f }: { f: F }) => {
    const { pricing, availability, taxSettings } = f.form;
    const models: string[] = pricing.selectedPricingModels;

    return (
        <>
            <Section title="Pricing models">
                <Pick f={f} path="pricing.selectedPricingModels" options={MODELS} multi />
                <Err text={f.errors.pricing} />
            </Section>

            {models.includes('Only Rent') && (
                <Section title="Only rent">
                    <Slots f={f} base="pricing.onlyRent" />
                </Section>
            )}
            {models.includes('Rent With Amenities') && (
                <Section title="Rent with amenities">
                    <Slots f={f} base="pricing.rentWithAmenities" />
                </Section>
            )}
            {models.includes('Per Pax') && (
                <Section title="Per pax">
                    {PAX.map(([k, label]) => (
                        <Row key={k}>
                            <Input
                                f={f}
                                path={`pricing.perPax.${k}.rate`}
                                label={`${label} (₹)`}
                                kind="number"
                            />
                            <Input
                                f={f}
                                path={`pricing.perPax.${k}.minPax`}
                                label="Min pax"
                                kind="number"
                            />
                        </Row>
                    ))}
                </Section>
            )}
            {models.includes('Custom Pricing') && (
                <Section title="Custom pricing">
                    <Input f={f} path="pricing.customPricing.name" label="Plan name" />
                    <Slots f={f} base="pricing.customPricing" />
                    <List
                        f={f}
                        path="pricing.customPricing.packages"
                        title="Package"
                        blank={{ name: '', hourlyRate: 0, halfDayRate: 0, fullDayRate: 0 }}
                        fields={[
                            { key: 'name', label: 'Package name' },
                            { key: 'hourlyRate', label: 'Hourly rate (₹)', kind: 'number' },
                            { key: 'halfDayRate', label: 'Half day rate (₹)', kind: 'number' },
                            { key: 'fullDayRate', label: 'Full day rate (₹)', kind: 'number' },
                        ]}
                    />
                </Section>
            )}

            <Section title="Weekday / weekend rates">
                {STANDARD.map(([k, label]) => (
                    <React.Fragment key={k}>
                        <Toggle f={f} path={`pricing.enabledOptions.${k}`} label={label} />
                        {pricing.enabledOptions[k] && (
                            <Row>
                                <Input
                                    f={f}
                                    path={`pricing.${k}.weekday`}
                                    label="Weekday (₹)"
                                    kind="number"
                                />
                                <Input
                                    f={f}
                                    path={`pricing.${k}.weekend`}
                                    label="Weekend (₹)"
                                    kind="number"
                                />
                            </Row>
                        )}
                    </React.Fragment>
                ))}
                <Row>
                    <Input
                        f={f}
                        path="pricing.extraHourRate.weekday"
                        label="Extra hour weekday"
                        kind="number"
                    />
                    <Input
                        f={f}
                        path="pricing.extraHourRate.weekend"
                        label="Extra hour weekend"
                        kind="number"
                    />
                </Row>
            </Section>

            <Section title="Availability">
                <Row>
                    <Input
                        f={f}
                        path="availability.openingTime"
                        label="Opens (HH:mm)"
                        placeholder="09:00"
                        maxLength={5}
                    />
                    <Input
                        f={f}
                        path="availability.closingTime"
                        label="Closes (HH:mm)"
                        placeholder="22:00"
                        maxLength={5}
                    />
                </Row>
                <Toggle
                    f={f}
                    path="availability.onlineBookingSchedule.enabled"
                    label="Limit online booking hours"
                />
                {availability.onlineBookingSchedule.enabled && (
                    <Row>
                        <Input
                            f={f}
                            path="availability.onlineBookingSchedule.openingTime"
                            label="From"
                            maxLength={5}
                        />
                        <Input
                            f={f}
                            path="availability.onlineBookingSchedule.closingTime"
                            label="To"
                            maxLength={5}
                        />
                    </Row>
                )}
                <Pick
                    f={f}
                    path="availability.availableDays"
                    label="Available days"
                    options={DAYS}
                    multi
                />
                <Pick
                    f={f}
                    path="availability.advanceBookingRule"
                    label="Advance booking"
                    options={['Same Day', '1 Day', '2 Days', '3 Days', '7 Days', '15 Days']}
                />
                <Input
                    f={f}
                    path="availability.confirmationHours"
                    label="Confirmation time (hours)"
                    kind="number"
                />
            </Section>

            <Section title="Taxes">
                <Pick
                    f={f}
                    path="taxSettings.taxType"
                    options={['GST Included', 'GST Extra', 'GST Not Applicable']}
                />
                {taxSettings.taxType !== 'GST Not Applicable' && (
                    <Input f={f} path="taxSettings.gstRate" label="GST rate (%)" kind="number" />
                )}
            </Section>
        </>
    );
};

export default PricingStep;
