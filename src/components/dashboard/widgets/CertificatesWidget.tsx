// src/components/dashboard/widgets/CertificatesWidget.tsx
import React from 'react';
import { Award, Download } from 'lucide-react';
import { Card } from '../../ui/Card';

interface WidgetProps {
  onAction?: (actionName: string) => void;
}

export function CertificatesWidget({ onAction }: WidgetProps) {
  const certificates = [
    { title: 'Trust Certificate', file: 'trust_certificate.pdf' },
    { title: 'B-BBEE Sworn Affidavit', file: 'bbb_ee_level1.pdf' },
    { title: 'Verified SMME Passport', file: 'sme_passport.pdf' },
  ];

  return (
    <Card radius="xl" padding="none" className="p-5 shadow-lg h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">Certificates</span>
          <Award className="w-4 h-4 text-indigo-400" />
        </div>

        <div className="space-y-2">
          {certificates.map((cert, index) => (
            <div 
              key={index}
              onClick={() => onAction && onAction(`download_${cert.file}`)}
              className="bg-slate-950 hover:bg-slate-900 p-2 rounded-lg border border-slate-800 flex items-center justify-between text-xxs cursor-pointer group transition-all"
            >
              <div className="flex items-center gap-2">
                <span className="text-slate-300 font-medium group-hover:text-slate-100">{cert.title}</span>
              </div>
              <Download className="w-3.5 h-3.5 text-slate-500 group-hover:text-indigo-400 transition-colors" />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between">
        <span className="text-[10px] text-slate-400">All certs signed & valid</span>
        {onAction && (
          <button 
            onClick={() => onAction('view_passport')}
            className="text-[10px] font-mono text-indigo-400 hover:text-slate-100 transition"
          >
            My Passport →
          </button>
        )}
      </div>
    </Card>
  );
}

export default CertificatesWidget;
