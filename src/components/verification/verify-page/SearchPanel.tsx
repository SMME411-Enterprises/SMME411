// src/components/verification/verify-page/SearchPanel.tsx
//
// Extracted from VerifyPage.tsx (one of 9 components flagged in the
// duplication/size audit as too large to navigate safely). Covers the
// search-type tabs, the camera compatibility indicator, and all four
// search-type bodies (CIPC live lookup, SARS live lookup, QR scanner,
// certificate ID / business name input + progress bar). All real
// lookups (handleCipcLookup/handleSarsLookup/handleVerify) and all
// state stay in the parent -- pure presentation here.
import React, { Suspense, lazy } from 'react';
import { Shield, Loader2, XCircle, CheckCircle } from 'lucide-react';

const QRScanner = lazy(() => import('../QRScanner'));

export type SearchType = 'id' | 'name' | 'qr' | 'cipc' | 'sars';
export type CameraPermissionState = 'prompt' | 'granted' | 'denied' | 'incompatible' | 'unknown';

interface SearchPanelProps {
  searchType: SearchType;
  setSearchType: (type: SearchType) => void;
  setError: (error: string) => void;
  cameraPermissionState: CameraPermissionState;
  setCameraPermissionState: (state: CameraPermissionState) => void;
  cipcReg: string;
  setCipcReg: (value: string) => void;
  sarsTax: string;
  setSarsTax: (value: string) => void;
  apiLoading: boolean;
  apiError: string | null;
  apiResponse: any | null;
  setApiResponse: (value: any | null) => void;
  setApiError: (value: string | null) => void;
  handleCipcLookup: () => void;
  handleSarsLookup: () => void;
  handleScanSuccess: (value: string) => void;
  searchValue: string;
  setSearchValue: (value: string) => void;
  handleVerify: () => void;
  loading: boolean;
  percent: number;
  stageLabel: string;
}

export function SearchPanel({
  searchType,
  setSearchType,
  setError,
  cameraPermissionState,
  setCameraPermissionState,
  cipcReg,
  setCipcReg,
  sarsTax,
  setSarsTax,
  apiLoading,
  apiError,
  apiResponse,
  setApiResponse,
  setApiError,
  handleCipcLookup,
  handleSarsLookup,
  handleScanSuccess,
  searchValue,
  setSearchValue,
  handleVerify,
  loading,
  percent,
  stageLabel
}: SearchPanelProps) {
  const renderApiResponse = () => {
    if (apiLoading) {
      return (
        <div className="p-5 border border-dashed border-indigo-500/20 bg-indigo-950/5 rounded-xl flex flex-col items-center justify-center space-y-2 mt-4">
          <Loader2 size={24} className="animate-spin text-indigo-400" />
          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">Querying Government Live API Gateway...</span>
        </div>
      );
    }

    if (apiError) {
      const isTimeout = apiError.includes('Timeout') || apiError.includes('504');
      const isInvalid = apiError.includes('Invalid') || apiError.includes('format') || apiError.includes('credentials') || apiError.includes('verify your Registration');

      return (
        <div className="p-4 border border-rose-500/30 bg-rose-950/15 rounded-xl space-y-2 mt-4 animate-fade-in text-rose-400">
          <div className="flex items-center gap-2">
            {isTimeout ? (
              <Shield size={16} className="text-amber-500 shrink-0" />
            ) : (
              <XCircle size={16} className="text-rose-500 shrink-0" />
            )}
            <span className="font-extrabold uppercase font-mono text-xs tracking-wider">
              {isTimeout ? 'Gateway Timeout Encountered' : isInvalid ? 'Invalid credentials supplied' : 'API Verification Failed'}
            </span>
          </div>
          <p className="text-[10px] font-sans leading-relaxed text-slate-300">
            {apiError}
          </p>
          <div className="bg-slate-900/60 p-2.5 rounded border border-slate-800/45 text-[8px] font-mono text-slate-400 flex justify-between items-center">
            <span>ERROR CODE: {isTimeout ? 'HTTP_504_GATEWAY_TIMEOUT' : isInvalid ? 'REPREF_INVALID_CREDENTIALS' : 'VERIFICATION_REJECTED'}</span>
            <span>AUDIT LOGGED</span>
          </div>
        </div>
      );
    }

    if (apiResponse) {
      return (
        <div className="p-4 border border-emerald-500/30 bg-emerald-950/15 rounded-xl space-y-3 mt-4 animate-fade-in text-emerald-400 font-mono">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest">
            <CheckCircle size={16} className="text-emerald-400 shrink-0" />
            <span>Third-Party Verification Succeeded</span>
          </div>
          <p className="text-[10px] font-sans leading-relaxed text-slate-300">
            {apiResponse.message}
          </p>
          <div className="grid grid-cols-2 gap-2 text-[9px] bg-slate-900/60 p-3 rounded-lg border border-slate-800/40">
            <div>
              <span className="block text-slate-500 uppercase text-[8px]">New Overall Score:</span>
              <span className="font-bold text-slate-100">{apiResponse.newScore} pts</span>
            </div>
            <div>
              <span className="block text-slate-500 uppercase text-[8px]">Trust Tier Level:</span>
              <span className="font-bold text-slate-100">{apiResponse.level}</span>
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="verify-search bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-6" id="verify-search-panel">
      <div className="search-tabs flex border-b border-slate-800 font-mono text-xxs uppercase tracking-wider overflow-x-auto" id="search-tabs-triggers">
        <button
          id="tab-btn-cert-id"
          className={`pb-3 px-4 font-bold transition-all border-b-2 cursor-pointer whitespace-nowrap ${searchType === 'id' ? 'border-indigo-500 text-slate-100' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
          onClick={() => { setSearchType('id'); setError(''); }}
        >
          Certificate ID
        </button>
        <button
          id="tab-btn-biz-name"
          className={`pb-3 px-4 font-bold transition-all border-b-2 cursor-pointer whitespace-nowrap ${searchType === 'name' ? 'border-indigo-500 text-slate-100' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
          onClick={() => { setSearchType('name'); setError(''); }}
        >
          Business Name
        </button>
        <button
          id="tab-btn-qr-scan"
          className={`pb-3 px-4 font-bold transition-all border-b-2 cursor-pointer whitespace-nowrap ${searchType === 'qr' ? 'border-indigo-500 text-slate-100' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
          onClick={() => { setSearchType('qr'); setError(''); }}
        >
          Scan QR Code
        </button>
        <button
          id="tab-btn-cipc-live"
          className={`pb-3 px-4 font-bold transition-all border-b-2 cursor-pointer whitespace-nowrap ${searchType === 'cipc' ? 'border-indigo-500 text-slate-100' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
          onClick={() => { setSearchType('cipc'); setError(''); setApiResponse(null); setApiError(null); }}
        >
          CIPC Live API
        </button>
        <button
          id="tab-btn-sars-live"
          className={`pb-3 px-4 font-bold transition-all border-b-2 cursor-pointer whitespace-nowrap ${searchType === 'sars' ? 'border-indigo-500 text-slate-100' : 'border-transparent text-slate-500 hover:text-slate-300'}`}
          onClick={() => { setSearchType('sars'); setError(''); setApiResponse(null); setApiError(null); }}
        >
          SARS Live API
        </button>
      </div>

      {/* Real-time Camera Compatibility & Permissions Indicator */}
      <div className="flex flex-wrap items-center justify-between text-[10px] font-mono bg-slate-950/65 rounded-2xl px-4 py-2.5 border border-slate-800 gap-2" id="scanner-compat-indicator">
        <span className="text-slate-400 flex items-center gap-1.5">
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
          Scan Integration Status:
        </span>
        {cameraPermissionState === 'incompatible' ? (
          <span className="flex items-center gap-1.5 text-rose-400 font-black" id="compat-incompatible-msg">
            ⚠️ Incompatible browser (lacks camera capability)
          </span>
        ) : cameraPermissionState === 'denied' ? (
          <span className="flex items-center gap-1.5 text-amber-500 font-bold animate-pulse" id="compat-denied-msg">
            ⚠️ Camera permissions blocked
          </span>
        ) : cameraPermissionState === 'granted' ? (
          <span className="flex items-center gap-1.5 text-emerald-400 font-bold" id="compat-granted-msg">
            ✨ Camera approved &amp; ready
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-indigo-400" id="compat-await-msg">
            ℹ️ Camera access required for scanner
          </span>
        )}
      </div>

      <div className="search-input space-y-4" id="search-content-area">
        {searchType === 'cipc' ? (
          <div className="cipc-live-portal bg-slate-950 p-6 rounded-2xl border border-slate-800 space-y-4 font-sans animate-fade-in" id="cipc-live-portal">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="text-indigo-400 w-5 h-5 shrink-0" />
              <h3 className="font-extrabold uppercase text-xs text-slate-100 tracking-wider font-mono">CIPC Live Registry Provider</h3>
            </div>
            <p className="text-xxs text-slate-400 font-mono leading-relaxed max-w-xl">
              Validate your business's registration status against the format CIPC uses. This verifies your own business -- not a lookup on another enterprise.
            </p>

            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-mono font-bold text-slate-400 uppercase">CIPC Registration Number</label>
                <input
                  type="text"
                  placeholder="e.g. K2026/194828/07"
                  value={cipcReg}
                  onChange={(e) => setCipcReg(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                disabled={apiLoading || !cipcReg}
                onClick={handleCipcLookup}
                className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-mono font-bold text-xxs uppercase tracking-wider py-2.5 px-6 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
              >
                {apiLoading ? <Loader2 size={12} className="animate-spin" /> : null}
                <span>Execute CIPC API Lookup</span>
              </button>
            </div>

            {renderApiResponse()}
          </div>
        ) : searchType === 'sars' ? (
          <div className="sars-live-portal bg-slate-950 p-6 rounded-2xl border border-slate-800 space-y-4 font-sans animate-fade-in" id="sars-live-portal">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="text-emerald-400 w-5 h-5 shrink-0" />
              <h3 className="font-extrabold uppercase text-xs text-slate-100 tracking-wider font-mono">SARS Tax Pin live Provider</h3>
            </div>
            <p className="text-xxs text-slate-400 font-mono leading-relaxed max-w-xl">
              Audit your tax compliance status format against SARS requirements. This verifies your own business -- not a lookup on another enterprise.
            </p>

            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-mono font-bold text-slate-400 uppercase">SARS 10-Digit Tax Reference / Pin</label>
                <input
                  type="text"
                  placeholder="e.g. 9084223115"
                  value={sarsTax}
                  onChange={(e) => setSarsTax(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-indigo-500 font-mono"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                disabled={apiLoading || !sarsTax}
                onClick={handleSarsLookup}
                className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-mono font-bold text-xxs uppercase tracking-wider py-2.5 px-6 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
              >
                {apiLoading ? <Loader2 size={12} className="animate-spin" /> : null}
                <span>Execute SARS API Lookup</span>
              </button>
            </div>

            {renderApiResponse()}
          </div>
        ) : searchType === 'qr' ? (
          <Suspense fallback={
            <div className="p-8 text-center space-y-3 bg-slate-900 border border-slate-800 rounded-2xl">
              <Loader2 size={24} className="animate-spin text-indigo-400 mx-auto" />
              <p className="text-xs font-mono text-slate-400 uppercase tracking-wider">Initializing Camera & QR Decoder...</p>
            </div>
          }>
            <QRScanner
              onScanSuccess={handleScanSuccess}
              onError={setError}
              setCameraPermissionState={setCameraPermissionState}
            />
          </Suspense>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xxs font-mono" id="id-and-name-input-group">
              <div className="md:col-span-3">
                <input
                   id="certificate-search-text-input"
                   type="text"
                   placeholder={searchType === 'id' ? 'e.g., SMME-VER-2026-001' : 'Enter registered business name'}
                   value={searchValue}
                   onChange={(e) => setSearchValue(e.target.value)}
                   className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-slate-100 focus:outline-none focus:border-indigo-500 text-xs font-mono"
                />
              </div>
              <button
                id="btn-trigger-manual-verify"
                onClick={handleVerify}
                disabled={loading || !searchValue}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-mono font-bold py-3 px-6 rounded-xl text-xxs tracking-wider uppercase transition-all cursor-pointer"
              >
                {loading ? 'Verifying...' : 'Verify'}
              </button>
            </div>

            {/* Dynamic visual progress bar beneath Certificate ID field displaying verification workflow stages */}
            <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3" id="verification-progress-workflow-stages">
              <div className="flex items-center justify-between text-xxs font-mono text-slate-400">
                <span className="text-[10px] tracking-wider font-extrabold text-indigo-400">VERIFICATION MATRIX COMPLETE: {percent}%</span>
                <span className="text-[10px] font-bold text-slate-300 uppercase">{stageLabel}</span>
              </div>

              {/* Visual Progress bar container */}
              <div className="relative w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-gradient-to-r from-amber-600 via-emerald-500 to-indigo-500 rounded-full transition-all duration-700 ease-out"
                  style={{ width: `${percent}%` }}
                />
              </div>

              {/* Interactive Stage Markers */}
              <div className="grid grid-cols-4 gap-1 text-[9px] font-mono text-center text-slate-500 pt-1">
                <div className={`space-y-1 transition-all ${percent >= 25 ? 'text-amber-500 font-bold' : ''}`}>
                  <div className="mx-auto w-2.5 h-2.5 rounded-full border border-slate-800 flex items-center justify-center bg-slate-950">
                    {percent >= 25 && <div className="w-1.5 h-1.5 bg-amber-500 rounded-full" />}
                  </div>
                  <span>BRONZE (25%)</span>
                </div>
                <div className={`space-y-1 transition-all ${percent >= 50 ? 'text-emerald-400 font-bold' : ''}`}>
                  <div className="mx-auto w-2.5 h-2.5 rounded-full border border-slate-800 flex items-center justify-center bg-slate-950">
                    {percent >= 50 && <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full" />}
                  </div>
                  <span>SILVER (50%)</span>
                </div>
                <div className={`space-y-1 transition-all ${percent >= 75 ? 'text-amber-400 font-bold' : ''}`}>
                  <div className="mx-auto w-2.5 h-2.5 rounded-full border border-slate-800 flex items-center justify-center bg-slate-950">
                    {percent >= 75 && <div className="w-1.5 h-1.5 bg-amber-400 rounded-full" />}
                  </div>
                  <span>GOLD (75%)</span>
                </div>
                <div className={`space-y-1 transition-all ${percent >= 100 ? 'text-purple-400 font-bold' : ''}`}>
                  <div className="mx-auto w-2.5 h-2.5 rounded-full border border-slate-800 flex items-center justify-center bg-slate-950">
                    {percent >= 100 && <div className="w-1.5 h-1.5 bg-purple-400 rounded-full" />}
                  </div>
                  <span>PLATINUM (100%)</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
