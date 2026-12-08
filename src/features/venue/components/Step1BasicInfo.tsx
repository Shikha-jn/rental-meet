import React from 'react';
import { Errors, F, Input, Pick, Section } from './VenueFormUI';

const TYPES = [
    'Banquet Hall',
    'Marriage Garden',
    'Farm House',
    'Hotel',
    'Resort',
    'Meeting Hall',
    'Conference Hall',
    'Co-Work Space',
    'Training Center',
    'Coaching Institute',
    'Party Hall',
    'Rooftop',
    'School / College Hall',
];
const CAPACITIES = [
    'Up to 10',
    '10-25',
    '25-50',
    '50-100',
    '100-150',
    '150-200',
    '200-300',
    '300-400',
    '400-500',
    '500-700',
    '700-1000',
    '1000-1500',
    '1500-2000',
    '2000+',
];
const SEATING = [
    'Theatre',
    'Classroom',
    'Boardroom',
    'U-Shape',
    'Round Table',
    'Cluster',
    'Cocktail',
    'Lounge',
];

export const validate = (form: any): Errors => {
    const e: Errors = {};
    if (!form.businessName.trim()) e.businessName = 'Venue name is required';
    if (!form.venueType.length) e.venueType = 'Select at least one venue type';
    if (!form.capacity) e.capacity = 'Select capacity';
    if (form.description.trim().length < 30) e.description = 'Write at least 30 characters';
    return e;
};

const BasicInfoStep = ({ f }: { f: F }) => (
    <>
        <Section title="Venue details">
            <Input f={f} path="businessName" label="Venue name" />
            <Pick f={f} path="venueType" label="Venue type" options={TYPES} multi />
            <Pick f={f} path="foodType" label="Food type" options={['Veg', 'Non-Veg', 'Both']} />
            <Input f={f} path="description" label="Description" multiline />
        </Section>
        <Section title="Space">
            <Pick f={f} path="capacity" label="Capacity (guests)" options={CAPACITIES} />
            <Input f={f} path="areaSqft" label="Area (sq ft)" kind="number" />
            <Input
                f={f}
                path="yearEstablished"
                label="Year established"
                kind="digits"
                maxLength={4}
            />
            <Input f={f} path="floor" label="Floor" placeholder="e.g. Ground, 1st Floor" />
            <Pick
                f={f}
                path="seatingArrangements"
                label="Seating arrangements"
                options={SEATING}
                multi
            />
        </Section>
    </>
);

export default BasicInfoStep;
