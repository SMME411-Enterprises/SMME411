// src/components/agent/field/FieldOnboardTab.tsx
import React, { useState } from 'react';
import { UserPlus, FileSpreadsheet, Crosshair, MapPin, RefreshCw, CheckCircle2, AlertCircle, Phone, Building, User, FileText } from 'lucide-react';
import { CsvBatchImporter } from '../CsvBatchImporter';
import { validateSouthAfricanPhone, validateOwnerName, validateBusinessName } from '../../../lib/validation/field-agent-validation';
import { Card } from '../../ui/Card';

export interface FieldOnboardTabProps {
  onboardMode: 'single' | 'batch_csv';
  setOnboardMode: (mode: 'single' | 'batch_csv') => void;
  isAcquiringGps: boolean;
  currentGps: {
    latitude: number;
    longitude: number;
    accuracy: number;
    status: 'locked' | 'estimating' | 'offline_fallback' | 'fallback' | 'acquiring';
    locationName: string;
  };
  refreshAgentGps: (areaName: string) => void;
  area: string;
  onboardSuccess: boolean;
  handleRegister: (e: React.FormEvent) => void;
  ownerName: string;
  setOwnerName: (val: string) => void;
  businessName: string;
  setBusinessName: (val: string) => void;
  phone: string;
  setPhone: (val: string) => void;
  selectedSector?: string;
  setSelectedSector?: (val: string) => void;
  registrationNumber?: string;
  setRegistrationNumber?: (val: string) => void;
  photoPreview?: string | null;
  handlePhotoUpload?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  hasNfcSupport?: boolean;
  nfcState?: any;
  handleIssueNfcSmartCard?: () => void;
  cipcStatus?: string;
  handleVerifyCipc?: () => void;
  cipcData?: any;
  cipcError?: string | null;
  onboardedSpazas?: any[];
  onBatchImported?: (queued: Array<{ ownerName: string; businessName: string; phone: string; sector: string; area: string; createdAt: string }>) => void;
}

export function FieldOnboardTab({
  onboardMode,
  setOnboardMode,
  isAcquiringGps,
  currentGps,
  refreshAgentGps,
  area,
  onboardSuccess,
  handleRegister,
  ownerName,
  setOwnerName,
  businessName,
  setBusinessName,
  phone,
  setPhone,
  selectedSector,
  setSelectedSector,
  registrationNumber = '',
  setRegistrationNumber,
  photoPreview,
  handlePhotoUpload,
  hasNfcSupport,
  nfcState,
  handleIssueNfcSmartCard,
  cipcStatus,
  handleVerifyCipc,
  cipcData,
  cipcError,
  onboardedSpazas,
  onBatchImported
}: FieldOnboardTabProps) {
  const [touchedFields, setTouchedFields] = useState<Record<string, boolean>>({});

  // Real-time validation computation
  const ownerVal = validateOwnerName(ownerName);
  const bizVal = validateBusinessName(businessName);
  const phoneVal = validateSouthAfricanPhone(phone);

  const isOwnerTouched = Boolean(touchedFields.ownerName || ownerName);
  const isBizTouched = Boolean(touchedFields.businessName || businessName);
  const isPhoneTouched = Boolean(touchedFields.phone || phone);

  const isFormValid = ownerVal.isValid && bizVal.isValid && phoneVal.isValid;

  const markTouched = (field: string) => {
    setTouchedFields(prev => ({ ...prev, [field]: true }));
  };

  return (
    <div className="space-y-5">
      {/* Header & Mode Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950 p-4 border border-slate-800 rounded-2xl">
        <div>
          <h4 className="text-sm font-bold text-slate-200 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-emerald-400" />
            SMME Retail Onboarding Engine
          </h4>
          <p className="text-xs text-slate-400 mt-0.5">
            Offline-first registration with real-time field validation, GPS geo-tagging & IndexedDB state persistence
          </p>
        </div>

        {/* Mode Toggle Switcher */}
        <Card radius="xl" padding="none" className="flex items-center p-1 font-mono text-xs">
          <button
            type="button"
            onClick={() => setOnboardMode('single')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
              onboardMode === 'single'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Single Registration</span>
          </button>
          <button
            type="button"
            onClick={() => setOnboardMode('batch_csv')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
              onboardMode === 'batch_csv'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Bulk CSV Batch</span>
          </button>
        </Card>
      </div>

      {/* Live GPS Geo-Tagging Status Bar */}
      <div className="bg-slate-900/90 border border-slate-800/90 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 font-mono text-xs">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-lg border ${isAcquiringGps ? 'bg-amber-950 border-amber-500 text-amber-400 animate-spin' : 'bg-emerald-950/80 border-emerald-500 text-emerald-400'}`}>
            <Crosshair className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-slate-300 font-extrabold text-[11px] uppercase tracking-wider">
                GPS Tag: {currentGps.latitude.toFixed(6)}°, {currentGps.longitude.toFixed(6)}°
              </span>
              <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                currentGps.status === 'locked'
                  ? 'bg-emerald-950 text-emerald-400 border-emerald-800'
                  : 'bg-amber-950 text-amber-400 border-amber-800'
              }`}>
                {currentGps.status === 'locked' ? 'GPS LOCK ACTIVE' : 'SECTOR GRID GPS'}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
              <MapPin className="w-3 h-3 text-slate-500" />
              <span>{currentGps.locationName} (Accuracy: ±{currentGps.accuracy}m)</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => refreshAgentGps(area)}
          disabled={isAcquiringGps}
          className="self-start sm:self-center px-2.5 py-1.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-lg flex items-center gap-1.5 text-[10px] font-bold transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3 h-3 ${isAcquiringGps ? 'animate-spin text-amber-400' : 'text-emerald-400'}`} />
          <span>{isAcquiringGps ? 'Acquiring Satellite Lock...' : 'Re-sync GPS Lock'}</span>
        </button>
      </div>

      {onboardSuccess && (
        <div className="p-3 bg-emerald-950/40 border border-emerald-800/60 rounded-xl flex items-center gap-2 text-emerald-300 text-xs font-mono">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>SMME logged offline with GPS coordinates & persisted in IndexedDB! Queued for auto-sync.</span>
        </div>
      )}

      {/* SINGLE SMME ONBOARDING FORM WITH REAL-TIME VALIDATION */}
      {onboardMode === 'single' ? (
        <form onSubmit={handleRegister} className="space-y-4 text-xs font-mono bg-slate-950 p-5 border border-slate-800 rounded-2xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Owner Full Name */}
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-slate-400 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-500" />
                  <span>Owner Full Name *</span>
                </label>
                {isOwnerTouched && ownerVal.isValid && (
                  <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-bold">
                    <CheckCircle2 className="w-3 h-3" /> Valid
                  </span>
                )}
              </div>
              <input
                type="text"
                value={ownerName}
                onBlur={() => markTouched('ownerName')}
                onChange={(e) => {
                  setOwnerName(e.target.value);
                  markTouched('ownerName');
                }}
                placeholder="e.g. Thabo Lethebe"
                className={`w-full bg-slate-900 border p-2.5 rounded-lg text-slate-200 focus:outline-none transition-colors ${
                  isOwnerTouched && !ownerVal.isValid
                    ? 'border-rose-500/80 focus:border-rose-500 bg-rose-950/10'
                    : isOwnerTouched && ownerVal.isValid
                    ? 'border-emerald-500/60 focus:border-emerald-400'
                    : 'border-slate-800 focus:border-emerald-500'
                }`}
              />
              {isOwnerTouched && !ownerVal.isValid && (
                <p className="text-[10px] text-rose-400 flex items-center gap-1 mt-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{ownerVal.message}</span>
                </p>
              )}
            </div>

            {/* Business Trade Name */}
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-slate-400 flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-slate-500" />
                  <span>Business Trade Name *</span>
                </label>
                {isBizTouched && bizVal.isValid && (
                  <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-bold">
                    <CheckCircle2 className="w-3 h-3" /> Valid
                  </span>
                )}
              </div>
              <input
                type="text"
                value={businessName}
                onBlur={() => markTouched('businessName')}
                onChange={(e) => {
                  setBusinessName(e.target.value);
                  markTouched('businessName');
                }}
                placeholder="e.g. Soweto Central Staples"
                className={`w-full bg-slate-900 border p-2.5 rounded-lg text-slate-200 focus:outline-none transition-colors ${
                  isBizTouched && !bizVal.isValid
                    ? 'border-rose-500/80 focus:border-rose-500 bg-rose-950/10'
                    : isBizTouched && bizVal.isValid
                    ? 'border-emerald-500/60 focus:border-emerald-400'
                    : 'border-slate-800 focus:border-emerald-500'
                }`}
              />
              {isBizTouched && !bizVal.isValid && (
                <p className="text-[10px] text-rose-400 flex items-center gap-1 mt-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{bizVal.message}</span>
                </p>
              )}
            </div>

            {/* Phone Number (WhatsApp) */}
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-slate-400 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-slate-500" />
                  <span>Phone Number (WhatsApp) *</span>
                </label>
                {isPhoneTouched && phoneVal.isValid && (
                  <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-bold">
                    <CheckCircle2 className="w-3 h-3" /> {phoneVal.formatted}
                  </span>
                )}
              </div>
              <input
                type="tel"
                value={phone}
                onBlur={() => markTouched('phone')}
                onChange={(e) => {
                  setPhone(e.target.value);
                  markTouched('phone');
                }}
                placeholder="e.g. 082 123 4567 or +27 82 123 4567"
                className={`w-full bg-slate-900 border p-2.5 rounded-lg text-slate-200 focus:outline-none transition-colors ${
                  isPhoneTouched && !phoneVal.isValid
                    ? 'border-rose-500/80 focus:border-rose-500 bg-rose-950/10'
                    : isPhoneTouched && phoneVal.isValid
                    ? 'border-emerald-500/60 focus:border-emerald-400'
                    : 'border-slate-800 focus:border-emerald-500'
                }`}
              />
              {isPhoneTouched && !phoneVal.isValid ? (
                <p className="text-[10px] text-rose-400 flex items-center gap-1 mt-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  <span>{phoneVal.message}</span>
                </p>
              ) : (
                <p className="text-[10px] text-slate-500">
                  Accepts 10-digit SA cell numbers (082...) or +27 international format
                </p>
              )}
            </div>

            {/* Retail Sector */}
            <div className="space-y-1">
              <label className="text-slate-400 block">Retail Sector *</label>
              <select
                value={selectedSector || "Spaza & Grocery"}
                onChange={(e) => setSelectedSector?.(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-lg text-slate-200 focus:border-emerald-500 focus:outline-none"
              >
                <option value="Spaza & Grocery">Spaza & Grocery</option>
                <option value="Tavern & Hospitality">Tavern & Hospitality</option>
                <option value="Saloon & Beauty">Saloon & Beauty</option>
                <option value="Auto Repair & Spares">Auto Repair & Spares</option>
                <option value="Hardware & Building">Hardware & Building</option>
              </select>
            </div>

            {/* CIPC Registration / Enterprise Number (Optional) */}
            {setRegistrationNumber && (
              <div className="space-y-1 md:col-span-2">
                <div className="flex justify-between items-center">
                  <label className="text-slate-400 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-slate-500" />
                    <span>CIPC Enterprise Registration Number (Optional)</span>
                  </label>
                  {handleVerifyCipc && registrationNumber.length > 5 && (
                    <button
                      type="button"
                      onClick={handleVerifyCipc}
                      className="text-[10px] text-emerald-400 hover:underline font-bold cursor-pointer"
                    >
                      {cipcStatus === 'verifying' ? 'Verifying CIPC...' : 'Verify CIPC Registry'}
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  placeholder="e.g. 2021/123456/07 or K2021123456"
                  className="w-full bg-slate-900 border border-slate-800 p-2.5 rounded-lg text-slate-200 focus:border-emerald-500 focus:outline-none"
                />
                {cipcData && (
                  <p className="text-[10px] text-emerald-400 flex items-center gap-1 mt-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Verified CIPC entity: {cipcData.enterpriseName} ({cipcData.status})</span>
                  </p>
                )}
                {cipcError && (
                  <p className="text-[10px] text-amber-400 flex items-center gap-1 mt-1">
                    <AlertCircle className="w-3 h-3" />
                    <span>{cipcError}</span>
                  </p>
                )}
              </div>
            )}
          </div>

          <button
            type="submit"
            className={`w-full py-3 text-white font-bold rounded-xl transition-all cursor-pointer shadow-lg flex items-center justify-center gap-2 ${
              isFormValid
                ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Submit SMME Registration</span>
          </button>
        </form>
      ) : (
        <CsvBatchImporter onBatchImported={onBatchImported} />
      )}
    </div>
  );
}

