import { useState, useEffect } from 'react';
import { Download, Share2, Printer } from 'lucide-react';

export function CertificateRenderer({ certificateId }: { certificateId: string }) {
  const [certificate, setCertificate] = useState<any>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    fetchCertificate();
  }, [certificateId]);
  
  const fetchCertificate = async () => {
    try {
      const res = await fetch(`/api/certificates/${certificateId}`);
      const data = await res.json();
      setCertificate(data);
      
      // Generate PDF
      const pdfRes = await fetch(`/api/certificates/${certificateId}/pdf`);
      const blob = await pdfRes.blob();
      setPdfUrl(URL.createObjectURL(blob));
    } catch (err) {
      console.error('Error fetching certificate:', err);
    } finally {
      setLoading(false);
    }
  };
  
  const handleDownload = () => {
    if (pdfUrl) {
      const a = document.createElement('a');
      a.href = pdfUrl;
      a.download = `certificate-${certificateId}.pdf`;
      a.click();
    }
  };
  
  const handlePrint = () => {
    window.print();
  };
  
  const handleShare = () => {
    if (navigator.share && certificate) {
      navigator.share({
        title: `${certificate.businessName} - SMME411 Certificate`,
        text: `${certificate.businessName} is a ${certificate.level} verified business.`,
        url: `https://smme411.biz/verify/${certificate.verificationHash}`
      }).catch(err => console.log('Error sharing:', err));
    } else {
      // Fallback
      navigator.clipboard.writeText(`https://smme411.biz/verify/${certificate?.verificationHash || ''}`);
      alert('Verification link copied to clipboard!');
    }
  };
  
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-4">
        <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        <div className="text-center font-mono text-xs text-slate-400">Generating digital certificate...</div>
      </div>
    );
  }

  if (!certificate) {
    return (
      <div className="text-center py-12 font-mono text-xs text-red-400">
        Certificate not found or failed to load.
      </div>
    );
  }
  
  return (
    <div className="certificate-renderer space-y-4 bg-slate-950 p-4 border border-slate-850 rounded-2xl">
      <div className="flex flex-wrap gap-2 justify-between items-center bg-slate-900 p-3 rounded-xl border border-slate-800">
        <div className="text-left">
          <h4 className="text-xs font-bold text-white font-mono uppercase">{certificate.businessName}</h4>
          <p className="text-[10px] text-indigo-400 font-mono tracking-wider">{certificate.level} LEVEL CERTIFIED</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleDownload} className="flex items-center gap-1 bg-slate-955 text-slate-300 hover:text-white border border-slate-800 hover:border-slate-700 px-3 py-1.5 rounded-lg text-xxs font-mono font-bold transition-all">
            <Download size={14} className="text-indigo-400" /> PDF
          </button>
          <button onClick={handlePrint} className="flex items-center gap-1 bg-slate-955 text-slate-300 hover:text-white border border-slate-800 hover:border-slate-700 px-3 py-1.5 rounded-lg text-xxs font-mono font-bold transition-all">
            <Printer size={14} className="text-indigo-400" /> PRINT
          </button>
          <button onClick={handleShare} className="flex items-center gap-1 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-xxs font-mono font-bold transition-all">
            <Share2 size={14} /> SHARE
          </button>
        </div>
      </div>
      
      {pdfUrl && (
        <div className="certificate-preview aspect-[1.414/1] w-full border border-slate-850 rounded-xl overflow-hidden bg-slate-900">
          <iframe src={pdfUrl} className="w-full h-[500px] border-none" title="Certificate PDF Frame" />
        </div>
      )}
    </div>
  );
}
