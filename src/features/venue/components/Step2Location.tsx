import React from 'react';
import { Errors, F, Input, Pick, Row, Section } from './VenueFormUI';

export const validate = (form: any): Errors => {
    const l = form.location;
    const e: Errors = {};
    if (!l.address.trim()) e['location.address'] = 'Address is required';
    if (!l.state.trim()) e['location.state'] = 'Required';
    if (!l.city.trim()) e['location.city'] = 'Required';
    if (l.pincode.length !== 6) e['location.pincode'] = 'Enter a 6-digit pincode';
    return e;
};

const LocationStep = ({ f }: { f: F }) => {
    const parking = f.form.location.parkingDetails.type;
    return (
        <>
            <Section title="Address">
                <Input f={f} path="location.address" label="Full address" multiline />
                <Input f={f} path="location.landmark" label="Landmark" />
                <Row>
                    <Input f={f} path="location.city" label="City" />
                    <Input f={f} path="location.state" label="State" />
                </Row>
                <Row>
                    <Input f={f} path="location.area" label="Area" />
                    <Input f={f} path="location.village" label="Village" />
                </Row>
                <Input f={f} path="location.pincode" label="Pincode" kind="digits" maxLength={6} />
                <Input f={f} path="location.googleMapLink" label="Google Maps link" lower />
            </Section>
            <Section title="Parking">
                <Pick
                    f={f}
                    path="location.parkingDetails.type"
                    label="Parking type"
                    options={['Free', 'Paid', 'Limited', 'None']}
                />
                {parking !== 'None' && (
                    <Row>
                        <Input
                            f={f}
                            path="location.parkingDetails.carsCapacity"
                            label="Car capacity"
                            kind="number"
                        />
                        <Input
                            f={f}
                            path="location.parkingDetails.twoWheelerCapacity"
                            label="Two-wheeler capacity"
                            kind="number"
                        />
                    </Row>
                )}
                {(parking === 'Paid' || parking === 'Limited') && (
                    <Row>
                        <Input
                            f={f}
                            path="location.parkingDetails.carCharges"
                            label="Car charges (₹)"
                            kind="number"
                        />
                        <Input
                            f={f}
                            path="location.parkingDetails.twoWheelerCharges"
                            label="Two-wheeler (₹)"
                            kind="number"
                        />
                    </Row>
                )}
            </Section>
            <Section title="Nearby">
                <Input
                    f={f}
                    path="location.nearestBusAuto"
                    label="Nearest bus / auto"
                    placeholder="e.g. 1.5 km"
                />
                <Input
                    f={f}
                    path="location.nearestMetroTrain"
                    label="Nearest metro / train"
                    placeholder="e.g. 3 km"
                />
            </Section>
        </>
    );
};

export default LocationStep;
