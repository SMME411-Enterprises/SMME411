'use client';

import { useState } from 'react';
import { Search, Shield, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

interface VerifiedResult {
  valid: boolean;
  businessName: string;
  level: string;
  trustScore: number;
  issueDate: string;
  expiryDate: string;
  verificationId: string;
  location: string;
}

export default function VerifyPage() {
  const [searchType, setSearchType] = useState<'id' | 'name' | 'qr'>('id');
  const [searchValue, setSearchValue] = useState('');
  const [result, setResult] = useState<VerifiedResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  const handleVerify = async () => {
    setLoading(true);
    setError('');
    setResult(null);
    
    try {
      const res = await fetch('/api/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ type: searchType, value: searchValue })
      });
      
      const data = await res.json();
      
      if (data.valid) {
        setResult(data);
      } else {
        setError(data.message || 'Certificate not found');
      }
    } catch (err) {
      console.error('Error during verification:', err);
      setError('A connection error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  return (
    <div className="verify-page max-w-4xl mx-auto p-6 md:p-12 space-y-8 text-neutral-100" id="verify-page-node">
      <div className="verify-header flex flex-col items-center text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shadow-lg">
          <Shield size={36} className="text-indigo-400" />
        </div>
        <h1 className="text-2xl md:text-4xl font-extrabold uppercase tracking-tight font-sans">Verify Business Certificate</h1>
        <p className="text-xs md:text-sm text-slate-400 font-sans max-w-lg">Enter a verification ID, business name, or select digital documents to test legitimacy instantly against the SMME411 Trust Network.</p>
      </div>
      
      <div className="verify-search bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-6">
        <div className="search-tabs flex border-b border-slate-800 font-mono text-xxs uppercase tracking-wider">
          <button
            className={`pb-3 px-4 font-bold transition-all border-b-2 cursor-pointer ${searchType === 'id' ? 'border-indigo-500 text-white' : 'border-transparent text-slate-500 hover:text-slate-350'}`}
            onClick={() => { setSearchType('id'); setError(''); }}
          >
            Certificate ID
          </button>
          <button
            className={`pb-3 px-4 font-bold transition-all border-b-2 cursor-pointer ${searchType === 'name' ? 'border-indigo-500 text-white' : 'border-transparent text-slate-500 hover:text-slate-350'}`}
            onClick={() => { setSearchType('name'); setError(''); }}
          >
            Business Name
          </button>
          <button
            className={`pb-3 px-4 font-bold transition-all border-b-2 cursor-pointer ${searchType === 'qr' ? 'border-indigo-500 text-white' : 'border-transparent text-slate-500 hover:text-slate-350'}`}
            onClick={() => { setSearchType('qr'); setError(''); }}
          >
            Scan/Upload QR Code
          </button>
        </div>
        
        <div className="search-input space-y-4">
          {searchType === 'qr' ? (
            <div className="qr-scanner border border-dashed border-slate-800 p-6 rounded-2xl flex flex-col items-center justify-center space-y-3 bg-slate-950">
              <div className="scanner-placeholder text-xxs font-mono text-slate-500">
                Position or upload certificate QR code image
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={() => {
                  setError('Digital QR decoding requires camera frame permissions. Please input Certificate ID directly.');
                }}
                className="text-xxs font-mono bg-slate-900 border border-slate-800 rounded-lg p-2 text-slate-400"
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="md:col-span-3">
                <input
                  type="text"
                  placeholder={searchType === 'id' ? 'e.g., SMME-VER-2026-001' : 'Enter registered business name'}
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-indigo-500 text-xs font-mono"
                />
              </div>
              <button 
                onClick={handleVerify} 
                disabled={loading || !searchValue}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-mono font-bold py-3 px-6 rounded-xl text-xxs tracking-wider uppercase transition-all cursor-pointer"
              >
                {loading ? 'Verifying...' : 'Verify'}
              </button>
            </div>
          )}
        </div>
      </div>
      
      {error && (
        <div className="verify-error flex items-center gap-3 bg-red-950/20 border border-red-500/20 p-4 rounded-2xl text-red-400 font-mono text-xxs">
          <XCircle size={18} className="shrink-0 text-red-500" />
          <p>{error}</p>
        </div>
      )}
      
      {result && (
        <div className="verify-result verified bg-slate-900 border border-emerald-500/20 p-6 md:p-8 rounded-3xl space-y-6 relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-emerald-500/5 rounded-full blur-2xl"></div>
          
          <div className="flex items-center gap-4 border-b border-slate-800 pb-5">
            <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center rounded-xl shadow-inner">
              <CheckCircle size={28} className="text-emerald-400 animate-pulse" />
            </div>
            <div>
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2.5 py-0.5 rounded-full font-bold uppercase font-mono tracking-wider">VERIFIED SUCCESS</span>
              <h2 className="text-lg md:text-xl font-bold text-white uppercase">{result.businessName}</h2>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xxs font-mono text-slate-300">
            <div className="flex justify-between border-b border-slate-800/50 py-2">
              <span className="text-slate-500">BUSINESS STAGE:</span>
              <span className="text-white font-bold">{result.level} LEVEL</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/50 py-2">
              <span className="text-slate-500">TRUST SCORE INDEX:</span>
              <span className="text-indigo-400 font-bold">{result.trustScore} PTS</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/50 py-2">
              <span className="text-slate-500 font-bold text-emerald-400">STATUS:</span>
              <span className="text-emerald-400 font-bold">ACTIVE / FULL COMPLIANCE</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/50 py-2">
              <span className="text-slate-500">LOCATION SCOPE:</span>
              <span className="text-white font-extrabold truncate max-w-[150px]">{result.location}</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/50 py-2">
              <span className="text-slate-500">SERIAL ISSUANCE:</span>
              <span className="text-white">{result.verificationId}</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/50 py-2">
              <span className="text-slate-500">ISSUE TIMESTAMP:</span>
              <span className="text-white">{new Date(result.issueDate).toLocaleDateString()}</span>
            </div>
            <div className="flex justify-between border-b border-slate-800/50 py-2 md:col-span-2">
              <span className="text-slate-500">EXPIRATION THRESHOLD:</span>
              <span className="text-rose-450 font-bold">{new Date(result.expiryDate).toLocaleDateString()}</span>
            </div>
          </div>
          
          <div className="result-footer border-t border-slate-800/55 pt-4 text-center font-mono text-[10px] text-slate-500 flex flex-col sm:flex-row justify-between items-center gap-2">
            <p>Verified securely by SMME411 Trust Infrastructure</p>
            <p className="timestamp">{new Date().toLocaleString()}</p>
          </div>
        </div>
      )}
      
      <div className="verify-stats grid grid-cols-1 md:grid-cols-3 gap-6 text-center pt-8 border-t border-slate-900 font-sans">
        <div className="border border-slate-850 p-5 rounded-2xl bg-slate-950/40">
          <span className="block text-xl md:text-2xl font-black text-indigo-400 font-mono">2,500+</span>
          <span className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Verified Businesses</span>
        </div>
        <div className="border border-slate-850 p-5 rounded-2xl bg-slate-950/40">
          <span className="block text-xl md:text-2xl font-black text-indigo-400 font-mono">98%</span>
          <span className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Verification Accuracy</span>
        </div>
        <div className="border border-slate-850 p-5 rounded-2xl bg-slate-950/40">
          <span className="block text-xl md:text-2xl font-black text-indigo-400 font-mono">24/7</span>
          <span className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Real-time Verification</span>
        </div>
      </div>
    </div>
  );
}
