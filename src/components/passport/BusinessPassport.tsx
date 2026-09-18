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
  };
}

export default function BusinessPassport({ businessInfo }: BusinessPassportProps) {
  const passportData = {
    id: businessInfo.id,
    businessName: businessInfo.name,
    ownerName: businessInfo.owner || 'Authorized SMME Representative',
    registrationNumber: businessInfo.cipcNumber || 'N/A',
    trustScore: businessInfo.trustScore,
    identityVerified: true,
    businessVerified: businessInfo.registered,
    bankVerified: businessInfo.bankAccountOpened || false,
    sarsVerified: true,
    addressVerified: true,
    phoneVerified: true,
    emailVerified: true,
    location: businessInfo.location,
  };

  return (
    <div className="space-y-6 text-left animate-fade-in" id="passport-component-root">
      <EnhancedBusinessPassport passport={passportData} />
    </div>
  );
}
