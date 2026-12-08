import React from 'react';
import { Err, Errors, F, Hint, List, Section } from './VenueFormUI';

const CATEGORIES = [
    'Front / Entrance',
    'Main Hall / Space',
    'Seating Area',
    'Parking',
    'Facilities',
    'Outdoor Area',
    'Other',
];

export const validate = (form: any): Errors =>
    form.images.some((i: any) => i.url?.trim()) ? {} : { images: 'Add at least one photo' };

const PhotosStep = ({ f }: { f: F }) => (
    <Section title="Venue photos">
        <Hint text="Paste image links. The featured photo is shown first; if none is marked, the first photo is used." />
        <List
            f={f}
            path="images"
            title="Photo"
            blank={{
                url: '',
                category: 'Main Hall / Space',
                isFeatured: false,
                uploadedAt: new Date().toISOString(),
            }}
            fields={[
                { key: 'url', label: 'Image URL' },
                { key: 'category', label: 'Category', options: CATEGORIES },
                { key: 'isFeatured', label: 'Featured photo', toggle: true },
            ]}
        />
        <Err text={f.errors.images} />
    </Section>
);

export default PhotosStep;
