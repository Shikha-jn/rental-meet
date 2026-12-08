import React from 'react';
import { F, List, Section, Toggle } from './VenueFormUI';

const CateringStep = ({ f }: { f: F }) => (
    <>
        <Section title="Catering">
            <Toggle
                f={f}
                path="cateringFacility.available"
                label="In-house catering"
                sub="Venue provides its own food"
            />
            <Toggle
                f={f}
                path="cateringFacility.outsideCateringAllowed"
                label="Outside catering allowed"
            />
        </Section>
        <Section title="Beverages">
            <List
                f={f}
                path="cateringFacility.beverages"
                title="Beverage"
                blank={{ name: '', available: true, ratePerUnit: 0 }}
                fields={[
                    { key: 'name', label: 'Name' },
                    { key: 'ratePerUnit', label: 'Rate per unit (₹)', kind: 'number' },
                    { key: 'available', label: 'Available', toggle: true },
                ]}
            />
        </Section>
        <Section title="Breakfast">
            <List
                f={f}
                path="cateringFacility.breakfast"
                title="Breakfast"
                blank={{ name: '', available: true, ratePerPlate: 0, items: '' }}
                fields={[
                    { key: 'name', label: 'Name' },
                    { key: 'items', label: 'Items included', multiline: true },
                    { key: 'ratePerPlate', label: 'Rate per plate (₹)', kind: 'number' },
                    { key: 'available', label: 'Available', toggle: true },
                ]}
            />
        </Section>
        <Section title="Lunch & Dinner">
            <List
                f={f}
                path="cateringFacility.lunchDinner"
                title="Menu"
                blank={{ name: '', available: true, foodType: 'Veg', ratePerPlate: 0, items: '' }}
                fields={[
                    { key: 'name', label: 'Name' },
                    { key: 'foodType', label: 'Food type', options: ['Veg', 'Non-Veg', 'Both'] },
                    { key: 'items', label: 'Items included', multiline: true },
                    { key: 'ratePerPlate', label: 'Rate per plate (₹)', kind: 'number' },
                    { key: 'available', label: 'Available', toggle: true },
                ]}
            />
        </Section>
    </>
);

export default CateringStep;
