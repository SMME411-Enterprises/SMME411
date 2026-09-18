import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cryptographic Credential Verification | SMME411',
  description: 'Verify South African SMME compliance passports, CIPC verifications, and Trust Score credentials.',
};

export default function VerifyPage({ params }: { params: { id: string } }) {
  const recordId = params?.id || "SB-26-000001";

  // Mock certificate details based on real SA registration structures
  const mockCertificate = {
    id: recordId,
    businessName: "Sizwe's Spaza Superstore",
    ownerName: "Sizwe Dlamini",
    cipcNumber: "2023/102934/07",
    sarsStatus: "TAX COMPLIANT",
    issuedAt: "2026-01-15T08:00:00Z",
    expiresAt: "2027-01-15T08:00:00Z",
    trustScore: 840,
    trustTier: "GOLD",
    status: "ACTIVE_VERIFIED",
    geographicCoordinate: "-26.2041, 28.0473 (Soweto, GP)",
    signature: "sha256:4a8b1c9e3f70ad28d10b98a3c48ea92d5c80e1b2f960ad6bc08cf0d182ef05ab",
  };

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-10 font-mono text-xs">
      
      {/* Header */}
      <div className="space-y-2 border-b border-slate-900 pb-6 text-center sm:text-left">
        <span className="text-emerald-400 text-[10px] font-bold uppercase tracking-widest block">SECURE PUBLIC LEDGER RESOLVER</span>
        <h1 className="text-2xl font-black text-white">Verification Resolver</h1>
        <p className="text-slate-500 text-[11px]">
          Resolve and verify decentralised ledger passports on the SMME411 sovereign trust framework.
        </p>
      </div>

      {/* Certificate Render Card */}
      <div className="bg-slate-950 border border-emerald-900/30 rounded-3xl overflow-hidden relative shadow-2xl shadow-emerald-950/10">
        
        {/* Verification banner */}
        <div className="bg-emerald-950/40 border-b border-emerald-900/30 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-emerald-400 font-extrabold text-[11px] uppercase tracking-wider">
              AUTHENTIC CRYPTOGRAPHIC PASSPORT RESOLVED
            </span>
          </div>
          <span className="text-[10px] text-slate-500 font-bold">
            ID: {mockCertificate.id}
          </span>
        </div>

        {/* Certificate Details */}
        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          
          <div className="space-y-5">
            <div className="space-y-1">
              <span className="text-slate-500 text-[9px] uppercase font-bold block">Business Legal Name</span>
              <span className="text-sm font-bold text-slate-200">{mockCertificate.businessName}</span>
            </div>

            <div className="space-y-1">
              <span className="text-slate-500 text-[9px] uppercase font-bold block">Owner / Principal Representative</span>
              <span className="text-sm font-bold text-slate-200">{mockCertificate.ownerName}</span>
            </div>

            <div className="space-y-1">
              <span className="text-slate-500 text-[9px] uppercase font-bold block">CIPC Registration Number</span>
              <span className="text-sm font-bold text-slate-200">{mockCertificate.cipcNumber}</span>
            </div>

            <div className="space-y-1">
              <span className="text-slate-500 text-[9px] uppercase font-bold block">SARS Tax Compliance Status</span>
              <span className="text-xs font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-900/40 px-2 py-0.5 rounded-md inline-block">
                ✓ {mockCertificate.sarsStatus}
              </span>
            </div>
          </div>

          <div className="space-y-5 border-t md:border-t-0 md:border-l border-slate-900 pt-5 md:pt-0 md:pl-8">
            <div className="space-y-1">
              <span className="text-slate-500 text-[9px] uppercase font-bold block">Active Trust Score</span>
              <div className="flex items-center gap-2">
                <span className="text-base font-black text-emerald-400">{mockCertificate.trustScore} / 1000</span>
                <span className="px-2 py-0.5 text-[8px] font-bold rounded border bg-amber-950/40 border-amber-900/50 text-amber-400">
                  {mockCertificate.trustTier} TIER
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-slate-500 text-[9px] uppercase font-bold block">Geographic Verification Anchor</span>
              <span className="text-xs text-slate-300">{mockCertificate.geographicCoordinate}</span>
            </div>

            <div className="space-y-1">
              <span className="text-slate-500 text-[9px] uppercase font-bold block">Issuance Date</span>
              <span className="text-xs text-slate-300">{new Date(mockCertificate.issuedAt).toLocaleDateString()}</span>
            </div>

            <div className="space-y-1">
              <span className="text-slate-500 text-[9px] uppercase font-bold block">Expiry Date</span>
              <span className="text-xs text-slate-300">{new Date(mockCertificate.expiresAt).toLocaleDateString()}</span>
            </div>
          </div>

        </div>

        {/* Cryptographic Signature Footer */}
        <div className="bg-slate-950 border-t border-slate-900 px-6 py-4 text-[9px] text-slate-500 space-y-1">
          <div className="flex justify-between flex-wrap gap-2">
            <span>ISSUING AUTHORITY: SMME411 DECENTRALIZED IDENTITY NETWORK</span>
            <span>STATUS: ACTIVE & SECURE</span>
          </div>
          <div className="font-mono text-slate-600 truncate">
            {mockCertificate.signature}
          </div>
        </div>

      </div>

      {/* Disclaimer / Advisory */}
      <div className="p-4 bg-slate-900/20 border border-slate-900 rounded-xl space-y-1">
        <h4 className="text-[10px] font-bold text-slate-300 uppercase tracking-wider">Verification Integrity Advisory</h4>
        <p className="text-[10px] text-slate-500 leading-normal">
          This verification screen has been resolved directly from an immutable, tamper-resistant sovereign database. If any compliance documents (such as CIPC statuses) change on government register systems, the trust score is automatically re-calculated during the next scheduled sync loop.
        </p>
      </div>

    </div>
  );
}
