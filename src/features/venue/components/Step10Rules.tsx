import React from 'react';
import { Err, Errors, F, Input, Pick, Row, Section, Toggle } from './VenueFormUI';

export const PRESETS: Record<string, Record<string, string>> = {
    Flexible: {
        moreThanDays: '15',
        moreThanDaysRefund: '100',
        withinDays: '7',
        withinDaysRefund: '50',
        withinHours: '24',
        withinHoursRefund: '20',
        noShowRefund: '0',
    },
    Moderate: {
        moreThanDays: '30',
        moreThanDaysRefund: '100',
        withinDays: '15',
        withinDaysRefund: '50',
        withinHours: '48',
        withinHoursRefund: '0',
        noShowRefund: '0',
    },
    Strict: {
        moreThanDays: '30',
        moreThanDaysRefund: '50',
        withinDays: '15',
        withinDaysRefund: '25',
        withinHours: '48',
        withinHoursRefund: '0',
        noShowRefund: '0',
    },
};

const RULES: [string, string, string[]][] = [
    ['foodPolicy', 'Food', ['Both Allowed', 'Only In-house', 'Only Outside', 'Not Allowed']],
    ['outsideVendors', 'Outside vendors', ['Allowed', 'Approval Required', 'Not Allowed']],
    ['decoration', 'Decoration', ['Allowed', 'Approval Required', 'Not Allowed']],
    ['musicNoise', 'Music / noise', ['Allowed', 'Restricted', 'Not Allowed']],
    ['alcohol', 'Alcohol', ['Allowed', 'With Licence Only', 'Not Allowed']],
    ['pets', 'Pets', ['Allowed', 'Not Allowed']],
];

export const validate = (form: any): Errors =>
    form.termsAccepted ? {} : { termsAccepted: 'Please accept the terms to continue' };

const RulesStep = ({ f }: { f: F }) => {
    const policy = f.form.cancellationPolicy;
    const pick = (type: string) =>
        f.update('cancellationPolicy', { ...policy, ...(PRESETS[type] ?? {}), policyType: type });

    return (
        <>
            <Section title="Rules & policies">
                {RULES.map(([key, label, options]) => (
                    <Pick
                        key={key}
                        f={f}
                        path={`rulesAndPolicies.${key}`}
                        label={label}
                        options={options}
                    />
                ))}
            </Section>

            <Section title="Cancellation policy">
                <Pick
                    f={f}
                    path="cancellationPolicy.policyType"
                    options={['Flexible', 'Moderate', 'Strict', 'Custom']}
                    onPick={pick}
                />
                {policy.policyType === 'Custom' && (
                    <Row>
                        <Input
                            f={f}
                            path="cancellationPolicy.customNoticeDays"
                            label="Notice (days)"
                            kind="digits"
                        />
                        <Input
                            f={f}
                            path="cancellationPolicy.customRefundPercent"
                            label="Refund (%)"
                            kind="digits"
                        />
                    </Row>
                )}
                <Row>
                    <Input
                        f={f}
                        path="cancellationPolicy.moreThanDays"
                        label="More than (days)"
                        kind="digits"
                    />
                    <Input
                        f={f}
                        path="cancellationPolicy.moreThanDaysRefund"
                        label="Refund (%)"
                        kind="digits"
                    />
                </Row>
                <Row>
                    <Input
                        f={f}
                        path="cancellationPolicy.withinDays"
                        label="Within (days)"
                        kind="digits"
                    />
                    <Input
                        f={f}
                        path="cancellationPolicy.withinDaysRefund"
                        label="Refund (%)"
                        kind="digits"
                    />
                </Row>
                <Row>
                    <Input
                        f={f}
                        path="cancellationPolicy.withinHours"
                        label="Within (hours)"
                        kind="digits"
                    />
                    <Input
                        f={f}
                        path="cancellationPolicy.withinHoursRefund"
                        label="Refund (%)"
                        kind="digits"
                    />
                </Row>
                <Input
                    f={f}
                    path="cancellationPolicy.noShowRefund"
                    label="No-show refund (%)"
                    kind="digits"
                />
            </Section>

            <Section>
                <Toggle
                    f={f}
                    path="termsAccepted"
                    label="I accept the terms & conditions"
                    sub="I confirm the details provided are accurate."
                />
                <Err text={f.errors.termsAccepted} />
            </Section>
        </>
    );
};

export default RulesStep;
