// src/components/verification/verify-page/DocumentPreviewModal.tsx
//
// Extracted from VerifyPage.tsx -- see SearchPanel.tsx for context on
// this split. Shows only the real attached file (kept in this
// browser session only); nothing here has been submitted, parsed, or
// verified against any registry.
import React from 'react';
import { X, FileText } from 'lucide-react';
import { ModalShell } from '../../ui/ModalShell';
import { Card } from '../../ui/Card';

interface PreviewDoc {
  name: string;
  fileName: string;
  fileSize: string;
  uploadDate: string;
  issuer: string;
  fileData?: string;
}

interface DocumentPreviewModalProps {
  selectedDocForPreview: PreviewDoc | null;
  onClose: () => void;
}

export function DocumentPreviewModal({ selectedDocForPreview, onClose }: DocumentPreviewModalProps) {
  if (!selectedDocForPreview) return null;

  return (
    <ModalShell
      isOpen={!!selectedDocForPreview}
      onClose={onClose}
      closeOnBackdropClick={false}
      maxWidth="xl"
      zIndex={150}
      panelClassName="p-6 space-y-6 animate-fade-in text-left"
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 text-slate-500 hover:text-slate-100 transition-colors cursor-pointer p-1"
      >
        <X size={18} />
      </button>

      <div className="space-y-1.5 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2">
          <div className="bg-indigo-600/15 p-1.5 rounded-lg text-indigo-400 border border-indigo-500/20">
            <FileText size={18} />
          </div>
          <div>
            <span className="text-[8px] bg-slate-950 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded font-mono font-bold uppercase tracking-wider">
              ATTACHED TO THIS SESSION
            </span>
            <h3 className="text-sm font-black text-slate-100 uppercase tracking-wider font-mono mt-0.5">
              {selectedDocForPreview.name}
            </h3>
          </div>
        </div>
      </div>

      {/* Real file preview -- previously rendered a fabricated SARS/
          B-BBEE/CIPC mockup here (fake tax reference numbers, fake
          ownership percentages, fake "COMPLIANT"/"ACTIVE GOOD
          STANDING" seals) regardless of what was actually uploaded.
          Shows only the real attached file now; nothing here has
          been submitted, parsed, or verified. */}
      <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800 space-y-4 overflow-hidden relative">
        <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-3 text-[10px] text-amber-200/90 font-sans leading-relaxed">
          This is a local preview only. Nothing was submitted for review, and no government registry was checked.
        </div>

        {selectedDocForPreview.fileData ? (
          <div className="flex items-center justify-center border border-slate-800 rounded-xl overflow-hidden bg-slate-900 h-44">
            {selectedDocForPreview.fileName.match(/\.(jpg|jpeg|png)$/i) ? (
              <img
                src={selectedDocForPreview.fileData}
                alt="Attached document"
                className="h-full w-full object-contain"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="text-center p-4 space-y-2">
                <FileText size={40} className="mx-auto text-indigo-400" />
                <div>
                  <span className="text-[10px] font-bold text-slate-300 block">{selectedDocForPreview.fileName}</span>
                  <span className="text-[8px] text-slate-500 block uppercase">File kept in this browser only</span>
                </div>
              </div>
            )}
          </div>
        ) : (
          <Card className="text-center space-y-3 h-44 flex flex-col justify-center items-center">
            <FileText size={40} className="text-indigo-400" />
            <div>
              <span className="text-[10px] font-bold text-slate-300 block">{selectedDocForPreview.fileName}</span>
              <span className="text-[8px] text-slate-500 block uppercase">{selectedDocForPreview.fileSize} • Attached {selectedDocForPreview.uploadDate}</span>
            </div>
          </Card>
        )}
      </div>

      {/* Document Metadata Table */}
      <div className="bg-slate-950/50 rounded-xl p-3 border border-slate-800 space-y-1 text-xxs font-mono text-slate-400">
        <div className="flex justify-between border-b border-slate-900/60 py-1">
          <span className="text-slate-500">Review Status:</span>
          <span className="text-slate-100">{selectedDocForPreview.issuer}</span>
        </div>
        <div className="flex justify-between py-1">
          <span className="text-slate-500">Attached:</span>
          <span className="text-slate-100">{selectedDocForPreview.uploadDate}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onClose}
          className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-xxs font-bold uppercase rounded-xl transition-all cursor-pointer active:scale-95"
        >
          Close View
        </button>
      </div>
    </ModalShell>
  );
}
