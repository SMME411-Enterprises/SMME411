import { Metadata } from 'next';
import { verifyCertificate } from '../../../lib/api';

export const metadata: Metadata = {
  title: 'Certificate Verification | SMME411',
  description: 'Verify South African SMME compliance certificates and Trust Score credentials.',
};

export default async function VerifyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const recordId = id || '';
  const result = recordId ? await verifyCertificate(recordId) : null;

  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto space-y-10 font-mono text-xs">

      {/* Header */}
      <div className="space-y-2 border-b border-slate-900 pb-6 text-center sm:text-left">
        <span className="text-emerald-400 text-[10px] font-bold uppercase tracking-widest block">CERTIFICATE VERIFICATION</span>
        <h1 className="text-2xl font-black text-white">Verification Resolver</h1>
        <p className="text-slate-500 text-[11px]">
          Look up a SMME411 certificate by its verification hash or ID.
        </p>
      </div>

      {!result || !result.valid ? (
        <div className="bg-slate-950 border border-rose-900/30 rounded-3xl p-8 text-center space-y-3">
          <span className="text-rose-400 font-extrabold text-sm uppercase tracking-wider block">
            Certificate Not Found
          </span>
          <p className="text-slate-500 text-[11px] max-w-md mx-auto leading-relaxed">
            {result?.message ||
              `We could not find an active, valid certificate matching "${recordId}". Double-check the ID or ask the business for their current verification link.`}
          </p>
        </div>
      ) : (
        <div className="bg-slate-950 border border-emerald-900/30 rounded-3xl overflow-hidden relative shadow-2xl shadow-emerald-950/10">

          <div className="bg-emerald-950/40 border-b border-emerald-900/30 px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="text-emerald-400 font-extrabold text-[11px] uppercase tracking-wider">
                CERTIFICATE VERIFIED
              </span>
            </div>
            <span className="text-[10px] text-slate-500 font-bold">
              ID: {recordId}
            </span>
          </div>

          <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">

            <div className="space-y-5">
              <div className="space-y-1">
                <span className="text-slate-500 text-[9px] uppercase font-bold block">Business Name</span>
                <span className="text-sm font-bold text-slate-200">{result.businessName || 'Unknown'}</span>
              </div>

              <div className="space-y-1">
                <span className="text-slate-500 text-[9px] uppercase font-bold block">Certification Level</span>
                <span className="text-xs font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-900/40 px-2 py-0.5 rounded-md inline-block">
                  {result.level || 'N/A'}
                </span>
              </div>

              {result.badge && (
                <div className="space-y-1">
                  <span className="text-slate-500 text-[9px] uppercase font-bold block">Badge</span>
                  <span className="text-sm font-bold text-slate-200">{result.badge}</span>
                </div>
              )}
            </div>

            <div className="space-y-5 border-t md:border-t-0 md:border-l border-slate-900 pt-5 md:pt-0 md:pl-8">
              {typeof result.trustScore === 'number' && (
                <div className="space-y-1">
                  <span className="text-slate-500 text-[9px] uppercase font-bold block">Trust Score</span>
                  <span className="text-base font-black text-emerald-400">{result.trustScore}</span>
                </div>
              )}

              {result.issueDate && (
                <div className="space-y-1">
                  <span className="text-slate-500 text-[9px] uppercase font-bold block">Issuance Date</span>
                  <span className="text-xs text-slate-300">{new Date(result.issueDate).toLocaleDateString()}</span>
                </div>
              )}

              {result.expiryDate && (
                <div className="space-y-1">
                  <span className="text-slate-500 text-[9px] uppercase font-bold block">Expiry Date</span>
                  <span className="text-xs text-slate-300">{new Date(result.expiryDate).toLocaleDateString()}</span>
                </div>
              )}
            </div>

          </div>

          <div className="bg-slate-950 border-t border-slate-900 px-6 py-4 text-[9px] text-slate-500">
            Resolved directly from SMME411&apos;s certificate registry.
          </div>

        </div>
      )}

    </div>
  );
}
