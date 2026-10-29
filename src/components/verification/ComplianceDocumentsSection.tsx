// src/components/verification/ComplianceDocumentsSection.tsx
import React from 'react';
import { FileText, Eye } from 'lucide-react';

interface ComplianceDoc {
  id: string;
  name: string;
  type: string;
  fileSize: string;
  timestamp?: string;
}

interface ComplianceDocumentsSectionProps {
  complianceDocs: ComplianceDoc[];
  setSelectedDocForPreview: (doc: ComplianceDoc) => void;
}

export function ComplianceDocumentsSection({
  complianceDocs,
  setSelectedDocForPreview
}: ComplianceDocumentsSectionProps) {
  return (
    <div className="space-y-3 p-3 bg-slate-900/40 border border-slate-800 rounded-2xl" id="compliance-document-thumbnails-previewer">
      <div className="flex justify-between items-center border-b border-slate-800 pb-2">
        <span className="text-[9px] font-mono font-extrabold uppercase text-indigo-400 tracking-wider">SARS &amp; B-BBEE Compliance Thumbnails</span>
        <span className="text-[8px] font-sans text-slate-500">Interactive live deck</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* SARS Thumbnail Card */}
        {(() => {
          const sarsDoc = complianceDocs.find(d => d.type === 'sars');
          return (
            <div 
              onClick={() => sarsDoc && setSelectedDocForPreview(sarsDoc)}
              className={`relative border rounded-2xl p-3 flex flex-col justify-between overflow-hidden group transition-all duration-300 h-28 ${
                sarsDoc 
                  ? 'bg-slate-900/80 border-slate-800 hover:border-indigo-500 cursor-pointer hover:shadow-lg hover:shadow-indigo-500/5' 
                  : 'bg-slate-950/20 border-slate-900/60 opacity-60'
              }`}
            >
              <div className="absolute top-0 right-0 w-16 h-16 bg-red-500/5 rounded-full blur-xl pointer-events-none" />
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-lg border ${sarsDoc ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-slate-900 border-slate-800 text-slate-600'}`}>
                    <FileText size={16} />
                  </div>
                  <div>
                    <h5 className="text-[10px] font-bold text-slate-100 uppercase tracking-tight">SARS Tax Pin</h5>
                    <p className="text-[8px] text-slate-500 font-mono">
                      {sarsDoc ? sarsDoc.fileSize : 'Not uploaded'}
                    </p>
                  </div>
                </div>
                {sarsDoc ? (
                  <span className="text-[7px] font-mono bg-emerald-950/50 text-emerald-400 border border-emerald-900/50 px-1.5 py-0.5 rounded uppercase font-bold">
                    Verified
                  </span>
                ) : (
                  <span className="text-[7px] font-mono bg-slate-900 text-slate-500 border border-slate-800 px-1.5 py-0.5 rounded uppercase">
                    Pending
                  </span>
                )}
              </div>

              {sarsDoc ? (
                <>
                  {/* Thumbnail Miniature Graphic */}
                  <div className="mt-2 border border-slate-800 bg-slate-950/80 rounded-lg p-2 font-mono text-[7px] text-slate-400 space-y-1 transform group-hover:scale-[1.01] transition-transform">
                    <div className="flex justify-between text-red-400 font-black border-b border-red-950/30 pb-0.5">
                      <span>SARS TAX PIN</span>
                      <span>ACTIVE COMPLIANT</span>
                    </div>
                    <div className="flex justify-between">
                      <span>REF: 9482819482</span>
                      <span>SECURED LEDGER ✓</span>
                    </div>
                  </div>
                  <div className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-1.5 backdrop-blur-xxs">
                    <Eye size={14} className="text-indigo-400" />
                    <span className="text-[9px] font-mono font-bold text-indigo-400 uppercase tracking-wider">Click to Preview</span>
                  </div>
                </>
              ) : (
                <p className="text-[8px] text-slate-500 font-sans leading-relaxed mt-2">
                  Upload a valid SARS Tax Clearance Pin below to enable real-time digital lookup and certificate preview.
                </p>
              )}
            </div>
          );
        })()}

        {/* B-BBEE Thumbnail Card */}
        {(() => {
          const bbbeeDoc = complianceDocs.find(d => d.type === 'bbbee');
          return (
            <div 
              onClick={() => bbbeeDoc && setSelectedDocForPreview(bbbeeDoc)}
              className={`relative border rounded-2xl p-3 flex flex-col justify-between overflow-hidden group transition-all duration-300 h-28 ${
                bbbeeDoc 
                  ? 'bg-slate-900/80 border-slate-800 hover:border-indigo-500 cursor-pointer hover:shadow-lg hover:shadow-indigo-500/5' 
                  : 'bg-slate-950/20 border-slate-900/60 opacity-60'
              }`}
            >
              <div className="absolute top-0 right-0 w-16 h-16 bg-amber-500/5 rounded-full blur-xl pointer-events-none" />
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-lg border ${bbbeeDoc ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-slate-900 border-slate-800 text-slate-600'}`}>
                    <FileText size={16} />
                  </div>
                  <div>
                    <h5 className="text-[10px] font-bold text-slate-100 uppercase tracking-tight">B-BBEE Affidavit</h5>
                    <p className="text-[8px] text-slate-500 font-mono">
                      {bbbeeDoc ? bbbeeDoc.fileSize : 'Not uploaded'}
                    </p>
                  </div>
                </div>
                {bbbeeDoc ? (
                  <span className="text-[7px] font-mono bg-emerald-950/50 text-emerald-400 border border-emerald-900/50 px-1.5 py-0.5 rounded uppercase font-bold">
                    Verified
                  </span>
                ) : (
                  <span className="text-[7px] font-mono bg-slate-900 text-slate-500 border border-slate-800 px-1.5 py-0.5 rounded uppercase">
                    Pending
                  </span>
                )}
              </div>

              {bbbeeDoc ? (
                <>
                  {/* Thumbnail Miniature Graphic */}
                  <div className="mt-2 border border-slate-800 bg-slate-950/80 rounded-lg p-2 font-mono text-[7px] text-slate-400 space-y-1 transform group-hover:scale-[1.01] transition-transform">
                    <div className="flex justify-between text-amber-400 font-black border-b border-amber-950/30 pb-0.5">
                      <span>B-BBEE LEVEL 1</span>
                      <span>135% RECOGNITION</span>
                    </div>
                    <div className="flex justify-between">
                      <span>OWNER: 100% BLACK</span>
                      <span>SECURED LEDGER ✓</span>
                    </div>
                  </div>
                  <div className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-1.5 backdrop-blur-xxs">
                    <Eye size={14} className="text-indigo-400" />
                    <span className="text-[9px] font-mono font-bold text-indigo-400 uppercase tracking-wider">Click to Preview</span>
                  </div>
                </>
              ) : (
                <p className="text-[8px] text-slate-500 font-sans leading-relaxed mt-2">
                  Upload a valid B-BBEE Affidavit above to register Level 1 SMME status and activate digital preview.
                </p>
              )}
            </div>
          );
        })()}
      </div>
    </div>
  );
}
