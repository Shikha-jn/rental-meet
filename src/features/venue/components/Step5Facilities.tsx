import React from 'react';
import { F, List, Pick, Section } from './VenueFormUI';

const SERVICES = [
    'Catering',
    'Decor & Floral',
    'Security & Bouncer',
    'Photography',
    'DJ & Sound',
    'Valet Parking',
    'Housekeeping',
    'Event Management',
    'Transport',
    'Accommodation',
];

const FacilitiesStep = ({ f }: { f: F }) => (
    <>
        <Section title="Services available">
            <Pick f={f} path="servicesAvailable" options={SERVICES} multi />
        </Section>
        <Section title="Additional facilities">
            <List
                f={f}
                path="additionalFacilities"
                title="Facility"
                blank={{ name: '', available: true, type: 'Included', charges: 0, description: '' }}
                fields={[
                    { key: 'name', label: 'Name' },
                    { key: 'type', label: 'Type', options: ['Included', 'Paid'] },
                    { key: 'charges', label: 'Charges (₹)', kind: 'number' },
                    { key: 'description', label: 'Description', multiline: true },
                    { key: 'available', label: 'Available', toggle: true },
                ]}
            />
        </Section>
    </>
);

export default FacilitiesStep;
