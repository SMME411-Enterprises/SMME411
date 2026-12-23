// src/components/compliance/tracker/MunicipalPermitTab.tsx
//
// Extracted from ComplianceTracker.tsx -- see pdfGenerators.ts for
// context on this split. This whole checklist is self-reported (the
// owner's own GPS location, their own document checkboxes, a sandboxed
// fee step) with no real municipal backend integration anywhere in
// this codebase -- see the parent's own comment on why
// checklistComplete is local-only state, never written to
// businessInfo. The GPS capture below calls navigator.geolocation
// directly (a browser API, not a store/API call) so it stays local to
// this component rather than being lifted to the parent.
import React from 'react';
import { FileCheck, Landmark, Users, RefreshCw, ArrowRight, AlertTriangle, ShieldCheck, Award, Check, Printer } from 'lucide-react';
import { BusinessInfo } from '../../../types';
import { RealMunicipalLicenceApplication } from '../RealMunicipalLicenceApplication';

export interface UploadedDocsState {
  cipc: boolean;
  identity: boolean;
  address: boolean;
}

export interface MappedLocation {
  lat: number;
  lng: number;
  ward: string;
}

export interface CaptainInspectionState {
  requested: boolean;
  completed: boolean;
}

interface MunicipalPermitTabProps {
  businessInfo: BusinessInfo;
  licenceType: 'informal' | 'food' | 'zoning' | 'general';
  setLicenceType: (v: 'informal' | 'food' | 'zoning' | 'general') => void;
  muniId: 'cpt' | 'jhb' | 'etu' | 'tsh' | 'nmb';
  setMuniId: (v: 'cpt' | 'jhb' | 'etu' | 'tsh' | 'nmb') => void;
  wizardStep: number;
  setWizardStep: (v: number) => void;
  uploadedDocs: UploadedDocsState;
  setUploadedDocs: React.Dispatch<React.SetStateAction<UploadedDocsState>>;
  mappedLocation: MappedLocation | null;
  setMappedLocation: (v: MappedLocation | null) => void;
  geoLoading: boolean;
  setGeoLoading: (v: boolean) => void;
  geoError: string | null;
  setGeoError: (v: string | null) => void;
  captainInspection: CaptainInspectionState;
  setCaptainInspection: React.Dispatch<React.SetStateAction<CaptainInspectionState>>;
  auditLoading: boolean;
  setAuditLoading: (v: boolean) => void;
  feePaid: boolean;
  setFeePaid: (v: boolean) => void;
  payLoading: boolean;
  setPayLoading: (v: boolean) => void;
  checklistComplete: boolean;
  onApplyPermit: () => void;
  onPrintPermit: () => void;
}

export function MunicipalPermitTab({
  businessInfo,
  licenceType,
  setLicenceType,
  muniId,
  setMuniId,
  wizardStep,
  setWizardStep,
  uploadedDocs,
  setUploadedDocs,
  mappedLocation,
  setMappedLocation,
  geoLoading,
  setGeoLoading,
  geoError,
  setGeoError,
  captainInspection,
  setCaptainInspection,
  auditLoading,
  setAuditLoading,
  feePaid,
  setFeePaid,
  payLoading,
  setPayLoading,
  checklistComplete,
  onApplyPermit,
  onPrintPermit
}: MunicipalPermitTabProps) {
  const captureLocation = () => {
    setGeoLoading(true);
    const wardNames: Record<string, string> = { cpt: 'Cape Town Ward (self-reported)', jhb: 'Johannesburg Ward (self-reported)', etu: 'eThekwini Ward (self-reported)', tsh: 'Tshwane Ward (self-reported)', nmb: 'Nelson Mandela Bay Ward (self-reported)' };
    setGeoError(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoLoading(false);
      setGeoError('Your browser or device does not support location services.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setMappedLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          ward: wardNames[muniId] || 'Local Township Ward (self-reported)'
        });
        setGeoLoading(false);
      },
      (geoErr) => {
        setGeoLoading(false);
        setGeoError(`Could not get your real location: ${geoErr.message}. Please allow location access and try again.`);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-6">
      <RealMunicipalLicenceApplication businessId={businessInfo.id} />

      <div className="flex flex-col md:flex-row justify-between border-b border-slate-800 pb-4 gap-4 items-start md:items-center">
        <div>
          <h3 className="font-extrabold text-slate-100 text-base">Informal Trading Readiness Checklist</h3>
          <p className="text-xxs text-slate-400">A self-reported checklist to help you prepare for municipal bylaw compliance -- not an official permit</p>
        </div>

        {checklistComplete ? (
          <div className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-3.5 py-1 rounded-full text-xxs font-bold flex items-center gap-1">
            <Check className="w-3.5 h-3.5" />
            Checklist Complete (Self-Reported)
          </div>
        ) : (wizardStep > 1 || captainInspection.requested) ? (
          <div className="bg-amber-500/10 text-amber-400 border border-amber-500/30 px-3.5 py-1 rounded-full text-xxs font-bold flex items-center gap-1 animate-pulse">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            Checklist In Progress (Step {wizardStep}/4)
          </div>
        ) : (
          <div className="bg-rose-500/15 text-rose-400 border border-rose-500/30 px-3.5 py-1 rounded-full text-xxs font-bold flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            Checklist: Not Started
          </div>
        )}
      </div>

      {!checklistComplete ? (
        <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden">
          {/* Wizard Header Progress Bar */}
          <div className="bg-slate-900/60 border-b border-slate-800 px-5 py-4">
            <div className="flex items-center justify-between text-xxs font-mono text-slate-400 mb-2">
              <span>PROGRESS TIMELINE</span>
              <span className="text-indigo-400 font-bold">STAGE {wizardStep} of 4</span>
            </div>
            <div className="relative w-full h-1.5 bg-slate-950 rounded-full overflow-hidden flex">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 transition-all duration-300"
                style={{ width: `${(wizardStep / 4) * 100}%` }}
              ></div>
            </div>

            {/* Step labels */}
            <div className="grid grid-cols-4 gap-1 text-center mt-3 text-[10px] font-mono">
              <span className={`${wizardStep >= 1 ? 'text-indigo-400 font-bold' : 'text-slate-500'}`}>1. Setup & Docs</span>
              <span className={`${wizardStep >= 2 ? 'text-indigo-400 font-bold' : 'text-slate-500'}`}>2. GPS Geotag</span>
              <span className={`${wizardStep >= 3 ? 'text-indigo-400 font-bold' : 'text-slate-500'}`}>3. Ward Check</span>
              <span className={`${wizardStep >= 4 ? 'text-indigo-400 font-bold' : 'text-slate-500'}`}>4. Bylaw Fee</span>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* STEP 1: License Type & Documents */}
            {wizardStep === 1 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xxs font-mono text-slate-400 uppercase tracking-wider mb-1.5">Target Municipality Metro</label>
                    <select
                      value={muniId}
                      onChange={(e) => setMuniId(e.target.value as any)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="cpt">🏛️ City of Cape Town (Western Cape)</option>
                      <option value="jhb">🏛️ City of Johannesburg (Gauteng)</option>
                      <option value="etu">🏛️ eThekwini Municipality (KwaZulu-Natal)</option>
                      <option value="tsh">🏛️ City of Tshwane (Gauteng)</option>
                      <option value="nmb">🏛️ Nelson Mandela Bay Metro (Eastern Cape)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xxs font-mono text-slate-400 uppercase tracking-wider mb-1.5">Permit License Category</label>
                    <select
                      value={licenceType}
                      onChange={(e) => setLicenceType(e.target.value as any)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="informal">📦 Informal Street Trading Permit</option>
                      <option value="food">🍲 Certificate of Food Handling Acceptability</option>
                      <option value="zoning">🏠 Spatial Zoning Bylaw Consent Use</option>
                      <option value="general">💼 General Ward operating License</option>
                    </select>
                  </div>
                </div>

                <div className="border border-slate-800 bg-slate-900/40 rounded-xl p-4.5 space-y-3.5">
                  <span className="text-xxs font-mono font-bold text-slate-400 uppercase tracking-wider block">Self-Reported Document Checklist (no file is actually uploaded)</span>

                  {/* CIPC registration proof */}
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 text-xs">
                    <div className="flex items-center gap-2">
                      <FileCheck className={`w-4 h-4 ${uploadedDocs.cipc ? 'text-indigo-400' : 'text-slate-500'}`} />
                      <div>
                        <span className="text-slate-200 font-medium block">CIPC COR14.3 Registry Copy</span>
                        <span className="text-[10px] text-slate-500 font-mono block">Self-confirm you have this on hand</span>
                      </div>
                    </div>
                    <button
                      onClick={() => setUploadedDocs(prev => ({ ...prev, cipc: !prev.cipc }))}
                      className={`px-2.5 py-1 rounded font-mono text-[9px] font-bold border transition-colors ${
                        uploadedDocs.cipc
                          ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {uploadedDocs.cipc ? 'Confirmed ✓' : 'Confirm I Have This'}
                    </button>
                  </div>

                  {/* ID Document proof */}
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 text-xs">
                    <div className="flex items-center gap-2">
                      <Users className={`w-4 h-4 ${uploadedDocs.identity ? 'text-indigo-400' : 'text-slate-500'}`} />
                      <div>
                        <span className="text-slate-200 font-medium block">Owner RSA Smart ID / Passport</span>
                        <span className="text-[10px] text-slate-500 font-mono block">Self-reported -- not checked against Home Affairs</span>
                      </div>
                    </div>
                    <button
                      onClick={() => setUploadedDocs(prev => ({ ...prev, identity: !prev.identity }))}
                      className={`px-2.5 py-1 rounded font-mono text-[9px] font-bold border transition-colors ${
                        uploadedDocs.identity
                          ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {uploadedDocs.identity ? 'Confirmed ✓' : 'Confirm I Have This'}
                    </button>
                  </div>

                  {/* Proof of address */}
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Landmark className={`w-4 h-4 ${uploadedDocs.address ? 'text-indigo-400' : 'text-slate-500'}`} />
                      <div>
                        <span className="text-slate-200 font-medium block">Proof of Township Address / Ward Affidavit</span>
                        <span className="text-[10px] text-slate-500 font-mono block">Self-confirm you have this on hand</span>
                      </div>
                    </div>
                    <button
                      onClick={() => setUploadedDocs(prev => ({ ...prev, address: !prev.address }))}
                      className={`px-2.5 py-1 rounded font-mono text-[9px] font-bold border transition-colors ${
                        uploadedDocs.address
                          ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {uploadedDocs.address ? 'Confirmed ✓' : 'Confirm I Have This'}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    disabled={!uploadedDocs.cipc || !uploadedDocs.identity || !uploadedDocs.address}
                    onClick={() => setWizardStep(2)}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:pointer-events-none text-white font-extrabold text-xs rounded-xl flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    Continue to GPS Geotagging
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: GPS Spatial Geotagging */}
            {wizardStep === 2 && (
              <div className="space-y-4">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-center space-y-4">
                  <div className="mx-auto w-10 h-10 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                    <Landmark className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-slate-200 font-extrabold text-xs">Spatial Coordinate Mapping Check</h4>
                    <p className="text-xxs text-slate-400 max-w-md mx-auto leading-relaxed">
                      Informal operating permits are strictly linked to the physical GPS coordinates of your trading container. This prevents dual registrations and builds spatial integrity for local council databases.
                    </p>
                  </div>

                  {mappedLocation ? (
                    <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl max-w-sm mx-auto font-mono text-[11px] text-left space-y-2">
                      <div className="flex justify-between">
                        <span className="text-slate-500">LATITUDE:</span>
                        <span className="text-emerald-400 font-semibold">{mappedLocation.lat.toFixed(6)} S</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">LONGITUDE:</span>
                        <span className="text-emerald-400 font-semibold">{mappedLocation.lng.toFixed(6)} E</span>
                      </div>
                      <div className="flex justify-between border-t border-slate-900 pt-2">
                        <span className="text-slate-500">WARD (SELF-REPORTED):</span>
                        <span className="text-indigo-400 font-bold">{mappedLocation.ward}</span>
                      </div>
                      <span className="text-[9px] text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded block text-center font-sans mt-2 font-bold">
                        ✓ Real device location captured
                      </span>
                    </div>
                  ) : (
                    <button
                      onClick={captureLocation}
                      className="px-5 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs rounded-xl inline-flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      {geoLoading ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          Requesting Device Location...
                        </>
                      ) : (
                        <>
                          <Landmark className="w-4 h-4 text-white" />
                          Capture Real GPS Coordinates
                        </>
                      )}
                    </button>
                  )}

                  {geoError && (
                    <p className="text-rose-400 text-[10px] font-mono max-w-sm mx-auto">{geoError}</p>
                  )}
                </div>

                <div className="flex justify-between pt-2">
                  <button
                    onClick={() => setWizardStep(1)}
                    className="px-4 py-2 border border-slate-800 text-slate-300 font-mono text-xs rounded-xl hover:bg-slate-900 transition-colors"
                  >
                    Back to Docs
                  </button>
                  <button
                    disabled={!mappedLocation}
                    onClick={() => setWizardStep(3)}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:pointer-events-none text-white font-extrabold text-xs rounded-xl flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    Continue to Ward Captain Inspection
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: Ward Captain Safety Inspection */}
            {wizardStep === 3 && (
              <div className="space-y-4">
                <div className="border border-slate-800 rounded-xl bg-slate-900/30 p-5 space-y-4">
                  <div className="flex items-start gap-3">
                    <Users className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <h4 className="text-slate-200 font-extrabold text-xs">Ward Captain Compliance Self-Check (Sandbox)</h4>
                      <p className="text-xxs text-slate-400 leading-relaxed font-sans">
                        No real Zone Captain network is live on this platform yet, so no one will actually visit and inspect your kiosk. This step lets you self-check against the same structural, fire-safety, and hygiene criteria a future in-person inspection would use.
                      </p>
                    </div>
                  </div>

                  {captainInspection.requested ? (
                    <div className="bg-slate-950 p-4 border border-slate-900 rounded-xl space-y-3.5">
                      <div className="flex items-center justify-between text-xxs font-mono">
                        <span className="text-slate-500">AUDITOR:</span>
                        <span className="text-indigo-400 font-bold">Self-Check (Sandbox) -- no captain has been assigned</span>
                      </div>

                      <div className="space-y-2 border-t border-slate-900 pt-3">
                        <span className="text-xxs font-mono font-bold text-slate-400 uppercase tracking-wider block">CAPTAIN ON-SITE CHECKLIST:</span>

                        <div className="flex items-center gap-2 text-xs">
                          <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center text-[8px] font-bold ${captainInspection.completed ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'border-slate-800 text-slate-600'}`}>✓</span>
                          <span className="text-slate-300">Structural integrity verification (Container/Brick anchoring)</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center text-[8px] font-bold ${captainInspection.completed ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'border-slate-800 text-slate-600'}`}>✓</span>
                          <span className="text-slate-300">Basic safety & fire compliance (Standard dry-powder extinguisher present)</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center text-[8px] font-bold ${captainInspection.completed ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'border-slate-800 text-slate-600'}`}>✓</span>
                          <span className="text-slate-300">Hygiene & public waste removal plan audit</span>
                        </div>
                      </div>

                      {captainInspection.completed ? (
                        <div className="bg-emerald-500/5 border border-emerald-500/10 p-3 rounded-lg text-xxs text-emerald-400 font-sans">
                          <strong>Self-Check Confirmed (Sandbox):</strong> You've confirmed the structural, fire-safety, and hygiene items above yourself. No real inspection was performed.
                        </div>
                      ) : (
                        <div className="pt-2 flex justify-center">
                          <button
                            onClick={() => {
                              setAuditLoading(true);
                              setTimeout(() => {
                                setCaptainInspection(prev => ({ ...prev, completed: true }));
                                setAuditLoading(false);
                              }, 1500);
                            }}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-[10px] uppercase tracking-wider rounded-xl transition-colors cursor-pointer"
                          >
                            {auditLoading ? (
                              <span className="flex items-center gap-1">
                                <RefreshCw className="w-3 animate-spin" />
                                Completing Inspection Report...
                              </span>
                            ) : "Simulate Captain Audit Approval ✓"}
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center pt-2">
                      <button
                        onClick={() => setCaptainInspection(prev => ({ ...prev, requested: true }))}
                        className="px-5 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        Dispatch Ward Captain Compliance Request
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex justify-between pt-2">
                  <button
                    onClick={() => setWizardStep(2)}
                    className="px-4 py-2 border border-slate-800 text-slate-300 font-mono text-xs rounded-xl hover:bg-slate-900 transition-colors"
                  >
                    Back to GPS
                  </button>
                  <button
                    disabled={!captainInspection.completed}
                    onClick={() => setWizardStep(4)}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:pointer-events-none text-white font-extrabold text-xs rounded-xl flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    Continue to Fee Payment
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: Municipal Fee & Final Issue */}
            {wizardStep === 4 && (
              <div className="space-y-4">
                <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
                  <div className="text-center space-y-1">
                    <h4 className="text-slate-200 font-extrabold text-xs">Sandbox Fee Step (Not a Real Payment)</h4>
                    <p className="text-xxs text-slate-400 max-w-sm mx-auto">
                      No real municipal billing system is connected here yet -- this step only simulates what a bylaw administration fee step might look like.
                    </p>
                  </div>

                  <div className="bg-slate-950 p-4 border border-slate-800 rounded-xl max-w-xs mx-auto font-mono text-xs text-slate-400 space-y-2">
                    <div className="flex justify-between">
                      <span>Licence Type:</span>
                      <span className="text-slate-200 font-semibold">{licenceType.toUpperCase()} PERMIT</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Municipality Region:</span>
                      <span className="text-slate-200 font-semibold">{muniId.toUpperCase()} METRO</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-900 pt-2 text-slate-300 font-bold">
                      <span>Illustrative Fee:</span>
                      <span className="text-emerald-400">R 120.00 ZAR</span>
                    </div>
                  </div>

                  <div className="text-center">
                    {feePaid ? (
                      <span className="text-xxs font-bold text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-full inline-block">
                        ✓ Sandbox Fee Step Marked Complete
                      </span>
                    ) : (
                      <button
                        onClick={() => {
                          setPayLoading(true);
                          setTimeout(() => {
                            setFeePaid(true);
                            setPayLoading(false);
                          }, 1200);
                        }}
                        className="px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        {payLoading ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            Marking Sandbox Step Complete...
                          </>
                        ) : "Simulate Fee Payment (Sandbox)"}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex justify-between pt-2">
                  <button
                    onClick={() => setWizardStep(3)}
                    className="px-4 py-2 border border-slate-800 text-slate-300 font-mono text-xs rounded-xl hover:bg-slate-900 transition-colors"
                  >
                    Back to Inspection
                  </button>
                  <button
                    disabled={!feePaid}
                    onClick={onApplyPermit}
                    className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 disabled:opacity-50 disabled:pointer-events-none text-white font-extrabold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-lg shadow-emerald-600/15 transition-all"
                  >
                    <Award className="w-4 h-4" />
                    Mark Checklist Complete (Self-Reported)
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* SELF-REPORTED CHECKLIST COMPLETE CARD -- this is not a real
           municipal permit. It used to be titled "SA MUNICIPAL
           TRADING PERMIT CLEARED" and claim "a perpetual legal
           right to trade, fully shielded from municipal harassment
           or confiscation" -- a dangerous claim for an informal
           trader to rely on, since no real municipal integration
           exists anywhere in this codebase to back it. */
        <div className="bg-slate-950 border border-emerald-500/25 rounded-2xl p-6 relative overflow-hidden space-y-5">
          <div className="absolute right-4 bottom-4 opacity-[0.03] text-emerald-400 pointer-events-none">
            <Landmark className="w-48 h-48" />
          </div>

          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-xl flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-widest block">READINESS CHECKLIST COMPLETE (SELF-REPORTED)</span>
                <h4 className="text-slate-100 font-extrabold text-base">{businessInfo.name}</h4>
              </div>
            </div>

            <span className="text-[10px] font-mono text-slate-500 font-semibold bg-slate-900 border border-slate-800 px-3 py-1 rounded">
              REF: SMME411-CHECKLIST-{businessInfo.id?.toUpperCase().slice(-6) || 'TRADER'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-900 pt-5">
            <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-900 space-y-1">
              <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">YOUR CAPTURED COORDINATES</span>
              <span className="text-[11px] font-mono font-bold text-slate-300 block">
                {mappedLocation ? `${mappedLocation.lat.toFixed(4)} S, ${mappedLocation.lng.toFixed(4)} E` : 'Not captured'}
              </span>
            </div>

            <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-900 space-y-1">
              <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">WARD (SELF-REPORTED)</span>
              <span className="text-[11px] font-mono font-bold text-slate-300 block">
                {mappedLocation ? mappedLocation.ward : 'Not set'}
              </span>
            </div>

            <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-900 space-y-1">
              <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider block">CHECKLIST STATUS</span>
              <span className="text-[11px] font-sans font-bold text-emerald-400 flex items-center gap-1 block">
                <Check className="w-3.5 h-3.5 stroke-[3px]" />
                SELF-REPORTED COMPLETE
              </span>
            </div>
          </div>

          <div className="p-4 bg-amber-500/5 border border-amber-500/10 rounded-xl flex items-start gap-3 text-xxs text-slate-400 leading-relaxed font-sans">
            <Award className="text-amber-400 w-5 h-5 shrink-0" />
            <div>
              <strong>Not an official permit:</strong> This checklist is entirely self-reported by you and has not been verified by any municipality. It does not grant a trading permit, a legal right to trade, or any protection from municipal enforcement. Apply for your actual trading permit directly with your local municipality.
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-slate-900 pt-4.5">
            <button
              onClick={onPrintPermit}
              className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white font-extrabold text-xs rounded-xl transition-all cursor-pointer shadow-lg shadow-emerald-600/10 flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              Download Readiness Checklist Summary PDF
            </button>
            <button
              onClick={() => {
                setWizardStep(1);
                setUploadedDocs({ cipc: false, identity: false, address: false });
                setMappedLocation(null);
                setCaptainInspection({ requested: false, completed: false });
                setFeePaid(false);
              }}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 font-mono text-xs rounded-xl transition-colors cursor-pointer"
            >
              Reset Checklist
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
