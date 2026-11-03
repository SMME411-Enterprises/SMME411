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

// Previously rendered two "thumbnail" cards that fabricated an entire SARS
// tax reference number and an invented B-BBEE ownership breakdown
// ("REF: 9482819482", "135% RECOGNITION", "OWNER: 100% BLACK") for any file
// the trader happened to attach under that document type, regardless of
// what the file actually contains. Now shows only the real file info
// (name/size), with an honest "Local" status instead of "Verified" --
// nothing here has been submitted, parsed, or verified.
function DocCard({
  doc,
  label,
  accentClass,
  onClick,
}: {
  doc?: ComplianceDoc;
  label: string;
  accentClass: string;
  onClick: () => void;
}) {
  return (
    <div
      onClick={doc ? onClick : undefined}
      className={`relative border rounded-2xl p-3 flex flex-col justify-between overflow-hidden group transition-all duration-300 h-24 ${
        doc
          ? 'bg-slate-900/80 border-slate-800 hover:border-indigo-500 cursor-pointer hover:shadow-lg hover:shadow-indigo-500/5'
          : 'bg-slate-950/20 border-slate-900/60 opacity-60'
      }`}
    >
      <div className="flex justify-between items-start">
        <div className="flex items-center gap-2">
          <div className={`p-1.5 rounded-lg border ${doc ? accentClass : 'bg-slate-900 border-slate-800 text-slate-600'}`}>
            <FileText size={16} />
          </div>
          <div>
            <h5 className="text-[10px] font-bold text-slate-100 uppercase tracking-tight">{label}</h5>
            <p className="text-[8px] text-slate-500 font-mono">
              {doc ? doc.fileSize : 'Not attached'}
            </p>
          </div>
        </div>
        {doc ? (
          <span className="text-[7px] font-mono bg-slate-800 text-slate-300 border border-slate-700 px-1.5 py-0.5 rounded uppercase font-bold">
            Local
          </span>
        ) : (
          <span className="text-[7px] font-mono bg-slate-900 text-slate-500 border border-slate-800 px-1.5 py-0.5 rounded uppercase">
            None
          </span>
        )}
      </div>

      {doc ? (
        <div className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-1.5 backdrop-blur-xxs">
          <Eye size={14} className="text-indigo-400" />
          <span className="text-[9px] font-mono font-bold text-indigo-400 uppercase tracking-wider">View</span>
        </div>
      ) : (
        <p className="text-[8px] text-slate-500 font-sans leading-relaxed mt-2">
          Not attached in this session yet.
        </p>
      )}
    </div>
  );
}

export function ComplianceDocumentsSection({
  complianceDocs,
  setSelectedDocForPreview
}: ComplianceDocumentsSectionProps) {
  const sarsDoc = complianceDocs.find(d => d.type === 'sars');
  const bbbeeDoc = complianceDocs.find(d => d.type === 'bbbee');

  return (
    <div className="space-y-3 p-3 bg-slate-900/40 border border-slate-800 rounded-2xl" id="compliance-document-thumbnails-previewer">
      <div className="flex justify-between items-center border-b border-slate-800 pb-2">
        <span className="text-[9px] font-mono font-extrabold uppercase text-indigo-400 tracking-wider">SARS &amp; B-BBEE Documents</span>
        <span className="text-[8px] font-sans text-slate-500">This session only</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <DocCard
          doc={sarsDoc}
          label="SARS Tax Pin"
          accentClass="bg-red-500/10 border-red-500/20 text-red-400"
          onClick={() => sarsDoc && setSelectedDocForPreview(sarsDoc)}
        />
        <DocCard
          doc={bbbeeDoc}
          label="B-BBEE Affidavit"
          accentClass="bg-amber-500/10 border-amber-500/20 text-amber-400"
          onClick={() => bbbeeDoc && setSelectedDocForPreview(bbbeeDoc)}
        />
      </div>
    </div>
  );
}
