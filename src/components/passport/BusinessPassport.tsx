// src/components/passport/BusinessPassport.tsx
import React from 'react';
import { EnhancedBusinessPassport } from './EnhancedBusinessPassport';

interface BusinessPassportProps {
  businessInfo: {
    id: string;
    name: string;
    owner?: string;
    cipcNumber?: string;
    registered: boolean;
    established?: string;
    employees?: number;
    trustScore: number;
    location: string;
    bankAccountOpened?: boolean;
    sars_active?: boolean;
    sarsStatus?: string;
  };
}

export default function BusinessPassport({ businessInfo }: BusinessPassportProps) {
  const passportData = {
    id: businessInfo.id,
    businessName: businessInfo.name,
    ownerName: businessInfo.owner || 'Authorized SMME Representative',
    registrationNumber: businessInfo.cipcNumber || 'N/A',
    trustScore: businessInfo.trustScore,
    // Previously every one of these except businessVerified/bankVerified
    // was hardcoded to `true` unconditionally -- a document explicitly
    // designed to be shared externally (WhatsApp/LinkedIn) was claiming
    // identity, SARS, address, phone, and email verification for every
    // single business regardless of reality. identityVerified has no real
    // signal on BusinessInfo yet (that's a separate KYC/Smile Identity
    // check -- see backend/routes/trust/verification.js), so it's
    // reported as false rather than guessed; same for address/phone/email,
    // which this object has never tracked. sarsVerified now reads the
    // real sars_active/sarsStatus fields instead of being hardcoded.
    identityVerified: false,
    businessVerified: businessInfo.registered,
    bankVerified: businessInfo.bankAccountOpened || false,
    sarsVerified: !!businessInfo.sars_active || businessInfo.sarsStatus === 'compliant',
    addressVerified: false,
    phoneVerified: false,
    emailVerified: false,
    location: businessInfo.location,
  };

  return (
    <div className="space-y-6 text-left animate-fade-in" id="passport-component-root">
      <EnhancedBusinessPassport passport={passportData} />
    </div>
  );
}
