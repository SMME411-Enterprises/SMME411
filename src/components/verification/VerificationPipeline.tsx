// src/components/verification/VerificationPipeline.tsx
import React, { useState, useEffect } from 'react';
import {
  Upload,
  FileCheck,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  Shield,
  QrCode,
  Download,
  Eye,
  EyeOff,
  RefreshCw,
  TrendingUp,
  FileText,
  BadgeAlert,
  Search,
  CheckCircle2,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { BankStatementUpload } from './BankStatementUpload';
import { api } from '../../lib/api/APIClient';

interface VerificationRequest {
  id: string;
  verification_type: string;
  status: 'pending' | 'processing' | 'review' | 'verified' | 'rejected' | 'expired';
  document_urls: string[];
  extracted_data: Record<string, any>;
  extracted_confidence: number;
  created_at: string;
  verified_at?: string;
  expires_at?: string;
  review_notes?: string | null;
  metadata?: Record<string, any>;
}

interface VerifiedDocument {
  id: string;
  document_type: string;
  document_number: string;
  document_url?: string;
  verified_at: string;
  expires_at: string;
  security_seal: string;
  qr_code: string;
}

export function VerificationPipeline() {
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [documents, setDocuments] = useState<VerifiedDocument[]>([]);
  const [uploading, setUploading] = useState(false);
  const [selectedType, setSelectedType] = useState<'cipc' | 'sars' | 'identity' | 'bank' | 'address'>('cipc');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [dragActive, setDragActive] = useState(false);
  const [activeQRDoc, setActiveQRDoc] = useState<VerifiedDocument | null>(null);
  const [module, setModule] = useState<'general' | 'bank_statement'>('general');
  const [disputingId, setDisputingId] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeSubmitting, setDisputeSubmitting] = useState(false);

  useEffect(() => {
    fetchStatus();
  }, []);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      // GET /api/verification/status requires a bearer token
      // (requireAuthenticatedUser) -- the plain, headerless fetch() this
      // used to call it with always got a 401, so this whole pipeline's
      // status (and everything else below that reads `requests`) silently
      // never loaded for any real signed-in user. The shared `api` client
      // attaches the real Supabase session token automatically.
      const data = await api.get<{ success: boolean; requests?: VerificationRequest[]; verifiedDocuments?: VerifiedDocument[]; summary?: any }>('/verification/status');
      if (data.success) {
        setRequests(data.requests || []);
        setDocuments(data.verifiedDocuments || []);
        setSummary(data.summary || {});
      }
    } catch (error) {
      console.error('Failed to fetch status:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setSelectedFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileUpload = async () => {
    if (selectedFiles.length === 0) return;

    setUploading(true);
    try {
      const uploadedUrls = await uploadFiles(selectedFiles);

      // POST /api/verification/submit requires a bearer token -- same
      // headerless-fetch bug as fetchStatus() above, fixed the same way.
      const data = await api.post<{ success: boolean; error?: string }>('/verification/submit', {
        verificationType: selectedType,
        documentUrls: uploadedUrls
      });
      if (data.success) {
        await fetchStatus();
        setSelectedFiles([]);
        alert('✅ Documents submitted successfully! They\'re queued for manual review -- SMME411 has no automated document extraction, so this has not yet been verified against your actual CIPC/SARS/bank records.');
      } else {
        alert('❌ Submission failed: ' + data.error);
      }
    } catch (error: any) {
      alert('❌ ' + (error.message || 'Upload failed'));
    } finally {
      setUploading(false);
    }
  };

  // POST /api/verification/requests/:requestId/dispute -- real dispute
  // mechanism. A rejected verification_requests row used to be a dead end
  // with no way for the business to contest it; this moves it back to
  // 'review' status so it resurfaces in the admin queue
  // (backend/routes/admin/verification-review.js) with the business's
  // stated reason attached.
  const handleDispute = async (requestId: string) => {
    if (!disputeReason.trim()) return;
    setDisputeSubmitting(true);
    try {
      const data = await api.post<{ success: boolean; error?: string; message?: string }>(`/verification/requests/${requestId}/dispute`, {
        reason: disputeReason.trim()
      });
      if (data.success) {
        await fetchStatus();
        setDisputingId(null);
        setDisputeReason('');
        alert('✅ ' + (data.message || 'Dispute filed.'));
      } else {
        alert('❌ Could not file dispute: ' + data.error);
      }
    } catch (error: any) {
      alert('❌ Could not file dispute: ' + (error.message || 'Unknown error'));
    } finally {
      setDisputeSubmitting(false);
    }
  };

  const uploadFiles = async (files: File[]): Promise<string[]> => {
    // There is no real file-upload/storage endpoint anywhere in this
    // backend yet -- '/api/upload' was never a real route. This used to
    // silently fall back to a fabricated `/documents/<filename>` URL on
    // ANY failure (including the 404 this always got), submitting that
    // fake path as if it were a real uploaded document -- an admin
    // reviewing it in VerificationReviewQueue.tsx would click a "Document"
    // link that goes nowhere, with no indication it was never real. Fail
    // loudly instead of inventing a URL.
    throw new Error('Document upload is not available in this deployment yet -- there is no real file storage endpoint wired up to receive it. This is a known gap, not something you did wrong.');
  };

  const getStatusIcon = (status: string) => {
    const icons = {
      pending: Clock,
      processing: Loader2,
      review: AlertCircle,
      verified: CheckCircle,
      rejected: XCircle,
      expired: Clock
    };
    const Icon = icons[status as keyof typeof icons] || Clock;
    return <Icon className={`w-5 h-5 ${
      status === 'verified' ? 'text-emerald-400' :
      status === 'rejected' ? 'text-rose-500' :
      status === 'processing' ? 'text-blue-400 animate-spin' :
      status === 'review' ? 'text-amber-400 animate-pulse' :
      'text-slate-400'
    }`} />;
  };

  const getStatusLabel = (status: string) => {
    const labels = {
      pending: 'Pending',
      processing: 'Processing',
      review: 'Manual Review',
      verified: 'Verified ✓',
      rejected: 'Rejected ✗',
      expired: 'Expired'
    };
    return labels[status as keyof typeof labels] || status;
  };

  const getTypeLabel = (type: string) => {
    const labels = {
      cipc: 'CIPC Enterprise Verification',
      sars: 'SARS Tax Compliance',
      identity: 'FICA Identity Verification',
      bank: 'Bank Account Ownership',
      address: 'Business Address Verification'
    };
    return labels[type as keyof typeof labels] || type;
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] bg-slate-950 text-slate-100 p-8 rounded-2xl border border-slate-900">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
        <span className="mt-4 text-xs font-mono text-slate-400 uppercase tracking-widest">Loading your verification status...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-900 pb-5 gap-4">
          <div>
            <h1 className="text-xl font-black text-slate-100 flex items-center gap-2 uppercase tracking-tight">
              <Shield className="w-6 h-6 text-indigo-400" />
              Document Verification Pipeline
            </h1>
            <p className="text-xxs text-slate-400 mt-1 uppercase tracking-wide">
              Document Upload & Manual Compliance Review
            </p>
          </div>
          <Button onClick={fetchStatus} size="sm" variant="outline" className="border-slate-800 text-slate-300 font-mono text-xxs">
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Refresh Standing
          </Button>
        </div>

        {/* Module Selector */}
        <div className="grid grid-cols-2 gap-2 bg-slate-900/30 p-1 rounded-xl border border-slate-900/60">
          <button
            onClick={() => setModule('general')}
            className={`py-2 px-3 text-xxs uppercase tracking-wider font-bold rounded-lg transition-all ${
              module === 'general'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
            }`}
          >
            General Compliance Documents
          </button>
          <button
            onClick={() => setModule('bank_statement')}
            className={`py-2 px-3 text-xxs uppercase tracking-wider font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
              module === 'bank_statement'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-300 animate-pulse" />
            Interactive Bank Statement AI (New)
          </button>
        </div>

        {module === 'bank_statement' ? (
          <BankStatementUpload onVerificationComplete={fetchStatus} />
        ) : (
          <>
        {/* Summary Stats */}
        {summary && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <Card className="p-4 bg-slate-900/40 border-slate-900 text-center flex flex-col justify-center">
              <div className="text-xl font-extrabold text-slate-100">{summary.total || 0}</div>
              <div className="text-[9px] text-slate-500 uppercase font-mono mt-0.5">Total Uploads</div>
            </Card>
            <Card className="p-4 bg-slate-900/40 border-slate-900 text-center flex flex-col justify-center">
              <div className="text-xl font-extrabold text-amber-500">{summary.pending || 0}</div>
              <div className="text-[9px] text-slate-500 uppercase font-mono mt-0.5">Pending</div>
            </Card>
            <Card className="p-4 bg-slate-900/40 border-slate-900 text-center flex flex-col justify-center">
              <div className="text-xl font-extrabold text-indigo-400">{summary.processing || 0}</div>
              <div className="text-[9px] text-slate-500 uppercase font-mono mt-0.5">Extracting</div>
            </Card>
            <Card className="p-4 bg-slate-900/40 border-slate-900 text-center flex flex-col justify-center">
              <div className="text-xl font-extrabold text-emerald-400">{summary.verified || 0}</div>
              <div className="text-[9px] text-slate-500 uppercase font-mono mt-0.5">Verified</div>
            </Card>
            <Card className="p-4 bg-slate-900/40 border-slate-900 text-center flex flex-col justify-center">
              <div className="text-xl font-extrabold text-rose-500">{summary.rejected || 0}</div>
              <div className="text-[9px] text-slate-500 uppercase font-mono mt-0.5">Flagged</div>
            </Card>
          </div>
        )}

        {/* Submission Panel */}
        <Card className="p-6 bg-slate-900/25 border-slate-900">
          <h2 className="text-xs font-black text-slate-100 uppercase tracking-wider mb-4 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-indigo-400" />
            Submit Compliance Documents
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                Verification Category
              </label>
              <select
                value={selectedType}
                onChange={(e) => {
                  setSelectedType(e.target.value as any);
                  setSelectedFiles([]);
                }}
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-900 rounded-xl text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
              >
                <option value="cipc">CIPC Registration Certificate</option>
                <option value="sars">SARS Tax IT34/ITR14/Tax Pin</option>
                <option value="identity">Director FICA ID / Passport</option>
                <option value="bank">Official Bank Confirmation Letter</option>
                <option value="address">Proof of Address (Utility Bill/Lease)</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
                Required Verification Checklist
              </label>
              <div className="text-xxs text-slate-400 p-3 bg-slate-950/65 rounded-xl border border-slate-900 leading-relaxed font-mono">
                {selectedType === 'cipc' && '✓ CIPC COR14.3 Registration Certificate, Co-op Registration documentation, or Director List copies.'}
                {selectedType === 'sars' && '✓ SARS IT34 Statement of Account, ITR14 corporate return receipt, or active eFiling Tax PIN letter.'}
                {selectedType === 'identity' && '✓ South African Smart ID Card (both sides), valid passport, or scanned green barcoded ID book.'}
                {selectedType === 'bank' && '✓ Formal bank account confirmation letter or latest 3 months bookkeeping statements.'}
                {selectedType === 'address' && '✓ Municipal utility invoice, cellular bill, tribal authority certificate, or certified lease agreement.'}
              </div>
            </div>
          </div>

          <div 
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-2xl p-8 text-center transition-all ${
              dragActive 
                ? 'border-indigo-400 bg-indigo-950/10' 
                : 'border-slate-800 hover:border-slate-800 bg-slate-950/50'
            }`}
          >
            <input
              type="file"
              multiple
              onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))}
              className="hidden"
              id="file-upload-pipeline"
            />
            <label
              htmlFor="file-upload-pipeline"
              className="cursor-pointer flex flex-col items-center justify-center space-y-2"
            >
              <Upload className="w-10 h-10 text-slate-500 mb-1" />
              <span className="text-xs font-bold text-slate-200">
                {selectedFiles.length > 0 
                  ? `${selectedFiles.length} files selected` 
                  : 'Drag and drop your files here, or click to browse'}
              </span>
              <span className="text-[10px] text-slate-500 font-mono">
                PDF, JPG, PNG or DOCX up to 15MB each
              </span>
            </label>
          </div>

          {selectedFiles.length > 0 && (
            <div className="mt-4 flex flex-col md:flex-row items-start md:items-center justify-between p-3.5 bg-slate-950 rounded-xl border border-slate-900 gap-3">
              <div className="flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="text-xxs text-slate-300 font-mono truncate max-w-md">
                  {selectedFiles.map(f => f.name).join(', ')}
                </span>
              </div>
              <Button
                onClick={handleFileUpload}
                loading={uploading}
                size="sm"
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xxs px-4 font-mono font-bold"
              >
                Upload & Verify via AI
              </Button>
            </div>
          )}
        </Card>

        {/* Verification History */}
        <div className="space-y-4">
          <h2 className="text-xs font-black text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-indigo-400" />
            Verification History & Pipeline Progress
          </h2>
          
          {requests.length === 0 ? (
            <Card className="p-8 text-center bg-slate-900/10 border-slate-900">
              <Shield className="w-10 h-10 text-slate-600 mx-auto mb-3" />
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">No active pipeline requests</h3>
              <p className="text-xxs text-slate-500 mt-1 font-mono">Upload compliance files to activate verified standing</p>
            </Card>
          ) : (
            requests.map((request) => (
              <Card key={request.id} className="p-4 bg-slate-900/35 border-slate-900 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    {getStatusIcon(request.status)}
                    <div>
                      <h4 className="font-extrabold text-xs text-slate-100">
                        {getTypeLabel(request.verification_type)}
                      </h4>
                      <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500 font-mono mt-0.5">
                        <span className="bg-slate-950 px-2 py-0.5 rounded text-[9px] tracking-wide text-slate-400">ID: {request.id}</span>
                        <span>•</span>
                        <span>Status: <strong className="text-slate-300">{getStatusLabel(request.status)}</strong></span>
                        <span>•</span>
                        <span>{new Date(request.created_at).toLocaleDateString()}</span>
                        {request.extracted_confidence > 0 && (
                          <>
                            <span>•</span>
                            <span>Confidence: <strong className="text-indigo-400">{request.extracted_confidence}%</strong></span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {request.status === 'review' && (
                      <span className="text-[9px] font-mono bg-amber-500/10 text-amber-500 border border-amber-500/25 px-2 py-0.5 rounded-full uppercase font-black animate-pulse">
                        Needs Manual Validation
                      </span>
                    )}
                    {request.status === 'verified' && (
                      <span className="text-[9px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 px-2 py-0.5 rounded-full uppercase font-black">
                        Active Verified
                      </span>
                    )}
                    {request.status === 'rejected' && disputingId !== request.id && (
                      <button
                        onClick={() => { setDisputingId(request.id); setDisputeReason(''); }}
                        className="text-[9px] font-mono bg-fuchsia-500/10 hover:bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/25 px-2 py-0.5 rounded-full uppercase font-black cursor-pointer transition-all"
                      >
                        Dispute This Rejection
                      </button>
                    )}
                  </div>
                </div>

                {/* A rejected request shows the real admin-written reason
                    (verification_requests.review_notes) instead of leaving
                    the business guessing why. If they believe it's wrong,
                    POST /api/verification/requests/:id/dispute moves it
                    back into the real admin review queue with their
                    explanation attached (metadata.disputeReason) -- this
                    used to be a dead end with no way to contest a rejection
                    short of submitting unrelated new documents. */}
                {request.status === 'rejected' && (
                  <div className="p-3 bg-rose-500/5 border border-rose-500/20 rounded-xl text-xxs space-y-2">
                    <p className="text-rose-300">
                      <strong className="font-extrabold uppercase text-[9px] block mb-1">Rejection reason</strong>
                      {request.review_notes || 'No reason was recorded.'}
                    </p>
                    {disputingId === request.id && (
                      <div className="flex flex-col sm:flex-row gap-2 pt-1">
                        <input
                          type="text"
                          value={disputeReason}
                          onChange={e => setDisputeReason(e.target.value)}
                          placeholder="Explain why you believe this rejection is wrong..."
                          className="flex-grow bg-slate-950 border border-slate-800 rounded-lg p-2 text-[11px] text-slate-100 placeholder-slate-500 outline-none focus:border-fuchsia-500/50"
                        />
                        <button
                          onClick={() => handleDispute(request.id)}
                          disabled={!disputeReason.trim() || disputeSubmitting}
                          className="px-3 py-1.5 bg-fuchsia-600 hover:bg-fuchsia-500 disabled:opacity-50 text-white rounded-lg text-[10px] font-extrabold uppercase transition-all cursor-pointer shrink-0"
                        >
                          {disputeSubmitting ? 'Filing...' : 'Submit Dispute'}
                        </button>
                        <button
                          onClick={() => setDisputingId(null)}
                          className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 rounded-lg text-[10px] font-extrabold uppercase transition-all cursor-pointer shrink-0"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Extracted JSON Metadata panel */}
                {request.extracted_data && Object.keys(request.extracted_data).length > 0 && (
                  <div className="p-3.5 bg-slate-950/80 rounded-xl border border-slate-900 text-xxs">
                    <p className="font-bold text-slate-300 font-mono text-[9px] uppercase tracking-wider mb-2 text-indigo-400">
                      Extracted AI Ledger Parameters
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {Object.entries(request.extracted_data).map(([key, value]) => (
                        <div key={key} className="bg-slate-900/40 p-2 rounded border border-slate-800">
                          <span className="text-slate-500 block text-[8px] uppercase font-mono tracking-wide">{key.replace(/_/g, ' ')}</span>
                          <strong className="text-slate-300 font-mono mt-0.5 block truncate">
                            {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                          </strong>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </Card>
            ))
          )}
        </div>

        {/* Verified Documents Registry */}
        {documents.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xs font-black text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Verified Cryptographic Registry
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {documents.map((doc) => (
                <Card key={doc.id} className="p-4 border-emerald-950/40 bg-emerald-950/5 hover:border-emerald-500/10 transition-all duration-200">
                  <div className="flex items-start gap-3.5">
                    <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="flex-1 space-y-1">
                      <h4 className="font-extrabold text-xs text-slate-100 uppercase tracking-tight">{getTypeLabel(doc.document_type.toLowerCase())}</h4>
                      <p className="text-[10px] text-slate-400 font-mono">Reference: <strong className="text-slate-200">{doc.document_number}</strong></p>
                      
                      <div className="flex items-center gap-2 text-[9px] text-slate-500 font-mono pt-1">
                        <span>Verified: {new Date(doc.verified_at).toLocaleDateString()}</span>
                        <span>•</span>
                        <span>Expires: {new Date(doc.expires_at).toLocaleDateString()}</span>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        <span className="text-[8px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 px-2.5 py-0.5 rounded-full font-bold">
                          {doc.security_seal}
                        </span>
                        <button 
                          onClick={() => setActiveQRDoc(activeQRDoc?.id === doc.id ? null : doc)}
                          className="text-[9px] font-mono text-indigo-400 hover:text-indigo-300 flex items-center gap-1 border border-indigo-500/20 px-2 py-0.5 rounded hover:bg-indigo-500/10 transition-all"
                        >
                          <QrCode className="w-3 h-3" />
                          View QR Secure Lock
                        </button>
                      </div>
                    </div>
                    <a 
                      href={doc.document_url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-slate-500 hover:text-slate-300 p-1.5 hover:bg-slate-900 rounded transition-all shrink-0"
                    >
                      <Download className="w-4 h-4" />
                    </a>
                  </div>

                  {activeQRDoc && activeQRDoc.id === doc.id && (
                    <div className="mt-3.5 p-3.5 bg-slate-950 rounded-xl border border-slate-900 text-center animate-slide-up space-y-2">
                      <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest block font-bold">Cryptographic QR Verification Token</span>
                      <div className="bg-white p-2.5 inline-block rounded-xl border border-slate-200 shadow-lg">
                        {/* Dynamic QR image source */}
                        <img 
                          src={`https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${encodeURIComponent(doc.qr_code)}`}
                          alt="Verification QR"
                          className="w-24 h-24"
                        />
                      </div>
                      <p className="text-[8px] font-mono text-indigo-400 select-all tracking-wider break-all leading-normal px-2 bg-indigo-950/20 py-1 rounded">
                        {doc.qr_code}
                      </p>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          </div>
        )}
          </>
        )}
      </div>
    </div>
  );
}

export default VerificationPipeline;
