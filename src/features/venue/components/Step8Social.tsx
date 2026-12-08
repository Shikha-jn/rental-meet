import React from 'react';
import { F, Input, Section } from './VenueFormUI';

const SocialStep = ({ f }: { f: F }) => (
    <Section title="Social pages (optional)">
        <Input f={f} path="socialLinks.instagram" label="Instagram" lower />
        <Input f={f} path="socialLinks.facebook" label="Facebook" lower />
        <Input f={f} path="socialLinks.youtube" label="YouTube" lower />
        <Input f={f} path="socialLinks.website" label="Website" lower />
    </Section>
);

export default SocialStep;
