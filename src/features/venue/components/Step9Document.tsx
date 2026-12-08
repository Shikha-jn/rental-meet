import React from 'react';
import { Errors, F, Input, Pick, Row, Section, Toggle } from './VenueFormUI';

export const validate = (form: any): Errors => {
    const e: Errors = {};
    const o = form.ownerInfo;
    if (!o.fullName.trim()) e['ownerInfo.fullName'] = 'Required';
    if (o.mobile.length !== 10) e['ownerInfo.mobile'] = 'Enter a 10-digit number';
    if (o.email && !/^\S+@\S+\.\S+$/.test(o.email)) e['ownerInfo.email'] = 'Invalid email';
    if (o.hasGST && o.gstNumber.length !== 15)
        e['ownerInfo.gstNumber'] = 'GST number must be 15 characters';
    const b = form.bankDetails;
    if (b.ifscCode && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(b.ifscCode))
        e['bankDetails.ifscCode'] = 'Invalid IFSC code';
    return e;
};

const DocumentsStep = ({ f }: { f: F }) => {
    const { ownerInfo } = f.form;
    return (
        <>
            <Section title="Owner details">
                <Input f={f} path="ownerInfo.fullName" label="Full name" />
                <Input f={f} path="ownerInfo.email" label="Email" lower keyboard="email-address" />
                <Row>
                    <Input
                        f={f}
                        path="ownerInfo.mobile"
                        label="Mobile"
                        kind="digits"
                        maxLength={10}
                    />
                    <Input
                        f={f}
                        path="ownerInfo.alternatePhone"
                        label="Alternate phone"
                        kind="digits"
                        maxLength={10}
                    />
                </Row>
                <Pick
                    f={f}
                    path="ownerInfo.role"
                    label="Role"
                    options={['Owner', 'Manager', 'Authorised Person']}
                />
                <Toggle f={f} path="ownerInfo.hasGST" label="I have a GST number" />
                {ownerInfo.hasGST && (
                    <>
                        <Input
                            f={f}
                            path="ownerInfo.gstNumber"
                            label="GST number"
                            upper
                            maxLength={15}
                        />
                        <Input
                            f={f}
                            path="ownerInfo.gstCertificateUrl"
                            label="GST certificate URL"
                            lower
                        />
                    </>
                )}
            </Section>

            <Section title="Identity proof">
                <Pick
                    f={f}
                    path="documents.idProof.type"
                    options={['Aadhaar', 'PAN', 'Voter ID', 'Driving Licence', 'Passport']}
                />
                <Input f={f} path="documents.idProof.number" label="ID number" />
                <Input f={f} path="documents.idProof.frontUrl" label="Front image URL" lower />
                <Input f={f} path="documents.idProof.backUrl" label="Back image URL" lower />
                <Input f={f} path="documents.selfieUrl" label="Selfie URL" lower />
            </Section>

            <Section title="Business & property proof">
                <Pick
                    f={f}
                    path="documents.businessProof.type"
                    label="Business proof"
                    options={[
                        'GST Certificate',
                        'Shop Act',
                        'Trade Licence',
                        'Udyam / MSME',
                        'Other',
                    ]}
                />
                <Input
                    f={f}
                    path="documents.businessProof.documentUrl"
                    label="Document URL"
                    lower
                />
                <Pick
                    f={f}
                    path="documents.propertyProof.type"
                    label="Property proof"
                    options={[
                        'Ownership Deed',
                        'Rent Agreement',
                        'Electricity Bill',
                        'Property Tax Receipt',
                        'Other',
                    ]}
                />
                <Input
                    f={f}
                    path="documents.propertyProof.documentUrl"
                    label="Document URL"
                    lower
                />
                <Input f={f} path="documents.fireNOC.url" label="Fire NOC URL (optional)" lower />
                <Input
                    f={f}
                    path="documents.fssai.url"
                    label="FSSAI licence URL (optional)"
                    lower
                />
            </Section>

            <Section title="Bank details">
                <Input f={f} path="bankDetails.accountHolderName" label="Account holder name" />
                <Input
                    f={f}
                    path="bankDetails.accountNumber"
                    label="Account number"
                    kind="digits"
                    maxLength={18}
                />
                <Input f={f} path="bankDetails.ifscCode" label="IFSC code" upper maxLength={11} />
                <Row>
                    <Input f={f} path="bankDetails.bankName" label="Bank name" />
                    <Input f={f} path="bankDetails.branchName" label="Branch" />
                </Row>
                <Pick f={f} path="bankDetails.accountType" options={['Savings', 'Current']} />
                <Input f={f} path="bankDetails.bankProofUrl" label="Bank proof URL" lower />
            </Section>
        </>
    );
};

export default DocumentsStep;
