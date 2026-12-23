// src/components/verification/verify-page/ComplianceDocumentsLedger.tsx
//
// Extracted from VerifyPage.tsx -- see SearchPanel.tsx for context on this
// split. The "Digital Compliance Documents Ledger" section: completeness
// gauge, expandable ledger (thumbnails + document list), and the
// session-local upload form.
import { ChevronDown, ChevronUp, Eye, FileText, Loader2, Paperclip, Trash2, UploadCloud } from 'lucide-react';
import { ComplianceDocumentsSection } from '../ComplianceDocumentsSection';
import { Card } from '../../ui/Card';

interface ComplianceDocumentsLedgerProps {
  complianceDocs: any[];
  setComplianceDocs: (updater: (prev: any[]) => any[]) => void;
  setSelectedDocForPreview: (doc: any | null) => void;
  isDocumentsExpanded: boolean;
  setIsDocumentsExpanded: (value: boolean) => void;
  docType: 'sars' | 'bbbee' | 'cipc' | 'trading';
  setDocType: (value: 'sars' | 'bbbee' | 'cipc' | 'trading') => void;
  docUploading: boolean;
  handleDocUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function ComplianceDocumentsLedger({
  complianceDocs,
  setComplianceDocs,
  setSelectedDocForPreview,
  isDocumentsExpanded,
  setIsDocumentsExpanded,
  docType,
  setDocType,
  docUploading,
  handleDocUpload,
}: ComplianceDocumentsLedgerProps) {
  const presentTypes = new Set(complianceDocs.map(d => d.type));
  const docTypesList = [
    { type: 'sars', label: 'SARS Tax Pin' },
    { type: 'bbbee', label: 'B-BBEE Affidavit' },
    { type: 'cipc', label: 'CIPC Disclosure' },
    { type: 'trading', label: 'Trading Permit' }
  ];
  const uploadedCount = docTypesList.filter(item => presentTypes.has(item.type)).length;
  const uploadPercentage = Math.round((uploadedCount / docTypesList.length) * 100);

  return (
    <div className="pt-6 border-t border-slate-800/80 space-y-4" id="compliance-documents-ledger-container">
      {/* Visual Progress Bar for Compliance Documents */}
      <Card
        radius="2xl"
        padding="md"
        className="bg-slate-950/60 border-slate-900 space-y-3"
        id="compliance-documents-progress-bar"
      >
        <div className="flex justify-between items-center">
          <div className="space-y-0.5">
            <span className="text-[9px] font-mono text-indigo-400 uppercase tracking-wider font-extrabold block">Certification Completeness Gauge</span>
            <h4 className="text-xxs font-sans text-slate-400">Total verified compliance credentials uploaded to SMME411 database</h4>
          </div>
          <span className="text-xs font-mono font-black text-emerald-400 bg-emerald-950/40 border border-emerald-900/30 px-2 py-0.5 rounded">
            {uploadPercentage}% COMPLETE
          </span>
        </div>
        <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800/60">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-400 transition-all duration-700 ease-out"
            style={{ width: `${uploadPercentage}%` }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[8px] font-mono text-slate-500 uppercase tracking-widest">
          {docTypesList.map((item) => {
            const isUploaded = presentTypes.has(item.type);
            return (
              <div key={item.type} className="flex items-center gap-1">
                <span className={isUploaded ? "text-emerald-400" : "text-slate-700"}>
                  {isUploaded ? '●' : '○'}
                </span>
                <span className={isUploaded ? "text-slate-300 font-bold" : "text-slate-600"}>
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Ledger Toggle Button */}
      <button
        type="button"
        id="btn-toggle-documents-ledger"
        onClick={() => setIsDocumentsExpanded(!isDocumentsExpanded)}
        className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-slate-950/40 hover:bg-slate-950/85 border border-slate-800/80 hover:border-slate-800/90 transition-all duration-300 text-left group cursor-pointer focus:outline-none"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 group-hover:scale-105 transition-transform duration-300">
            <Paperclip size={15} />
          </div>
          <div>
            <h3 className="text-xs uppercase font-mono tracking-wider font-extrabold text-slate-200">
              Digital Compliance Documents Ledger
            </h3>
            <p className="text-[9px] text-slate-500 font-mono">
              {complianceDocs.length} document{complianceDocs.length === 1 ? '' : 's'} attached in this session
            </p>
          </div>
        </div>
        <div className="text-slate-500 group-hover:text-slate-300 transition-colors">
          {isDocumentsExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </div>
      </button>

      {isDocumentsExpanded && (
        <Card
          radius="2xl"
          padding="none"
          className="documents-ledger-content bg-slate-950/20 border-slate-900 p-4 md:p-5 space-y-5 animate-fade-in"
        >
          <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
            Documents you attach here stay in this browser session for your own reference only -- nothing is uploaded, parsed, or submitted for review from this screen. To have a document formally vetted, use the Manual Document Vetting flow instead.
          </p>

          {/* SARS & B-BBEE Compliance Thumbnails Previewer Component */}
          <ComplianceDocumentsSection
            complianceDocs={complianceDocs}
            setSelectedDocForPreview={setSelectedDocForPreview}
          />

          {/* Document List */}
          <div className="space-y-3">
            {complianceDocs.map((doc) => (
              <Card
                key={doc.id}
                radius="xl"
                padding="sm"
                className="flex flex-col sm:flex-row sm:items-center justify-between bg-slate-900/60 hover:border-slate-800 transition-all gap-3"
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-indigo-500/5 border border-indigo-500/10 flex items-center justify-center text-indigo-400 shrink-0 mt-0.5">
                    <FileText size={18} />
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xxs font-bold text-slate-100 uppercase tracking-tight">{doc.name}</h4>
                      <span className="text-[8px] bg-emerald-950/40 text-emerald-400 border border-emerald-900/40 px-1.5 py-0.5 rounded font-mono font-bold">
                        {doc.status}
                      </span>
                    </div>
                    <p className="text-[9px] text-slate-500 font-mono truncate max-w-[200px] sm:max-w-[300px]">
                      File: {doc.fileName} • {doc.fileSize}
                    </p>
                    <p className="text-[8px] text-slate-500 font-sans">
                      Issuer: {doc.issuer} • Uploaded: {doc.uploadDate}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setSelectedDocForPreview(doc)}
                    className="flex items-center gap-1 bg-indigo-600/10 hover:bg-indigo-600/20 border border-indigo-500/20 hover:border-indigo-500 text-indigo-400 font-mono font-bold px-3 py-1.5 rounded-lg text-[9px] tracking-wider uppercase transition-all cursor-pointer active:scale-95"
                  >
                    <Eye size={12} />
                    <span>View Document</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setComplianceDocs(prev => prev.filter(d => d.id !== doc.id));
                    }}
                    className="p-1.5 bg-rose-500/5 hover:bg-rose-500/15 border border-rose-500/10 hover:border-rose-500/30 text-rose-400 rounded-lg transition-all cursor-pointer"
                    title="Remove document from ledger"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </Card>
            ))}
          </div>

          {/* Upload Section */}
          <Card
            radius="2xl"
            padding="md"
            className="border-dashed space-y-4"
          >
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div>
                <h4 className="text-xxs font-bold font-mono text-slate-100 uppercase tracking-wider">Upload Compliance Document</h4>
                <p className="text-[9px] text-slate-500 font-sans leading-relaxed">
                  Add a new clearance, BB-BEE certificate, or municipal spatial trader permit to this ledger.
                </p>
              </div>

              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value as any)}
                className="bg-slate-950 border border-slate-800 text-slate-300 text-[10px] font-mono py-1.5 px-2.5 rounded-xl outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="sars">SARS Tax Clearance Pin</option>
                <option value="bbbee">B-BBEE Sworn Affidavit</option>
                <option value="cipc">CIPC Enterprise Disclosure</option>
                <option value="trading">Municipal Trading Permit</option>
              </select>
            </div>

            <Card
              radius="xl"
              padding="none"
              className="relative border-dashed border-slate-800 hover:border-indigo-500/30 bg-slate-950/40 transition-colors duration-200"
            >
              <input
                type="file"
                id="compliance-doc-file-input"
                onChange={handleDocUpload}
                accept=".pdf,.png,.jpg,.jpeg"
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-10"
                disabled={docUploading}
              />
              <div className="p-6 flex flex-col items-center justify-center text-center space-y-2 pointer-events-none">
                {docUploading ? (
                  <>
                    <Loader2 size={24} className="animate-spin text-indigo-400" />
                    <span className="text-[9px] font-mono text-indigo-400 uppercase tracking-widest font-extrabold">Adding to this session...</span>
                  </>
                ) : (
                  <>
                    <UploadCloud size={24} className="text-slate-500" />
                    <div className="space-y-0.5">
                      <span className="text-[10px] font-bold text-slate-300 block">Drag &amp; drop file here, or click to select</span>
                      <span className="text-[8px] font-mono text-slate-500 block uppercase">Supports PDF, PNG, JPG (Max 5MB) • Kept in this browser only</span>
                    </div>
                  </>
                )}
              </div>
            </Card>
          </Card>
        </Card>
      )}
    </div>
  );
}
