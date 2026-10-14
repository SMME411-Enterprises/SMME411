// src/lib/verification/verification-pipeline.ts
import { createServerSupabaseClient } from '../supabase/serverClient';
import { generateGeminiResponse } from '../ai/gemini-config';
import { BankStatementParser } from './bank-statement-parser';

export interface VerificationRequest {
  id: string;
  business_id: string;
  verification_type: 'cipc' | 'sars' | 'identity' | 'bank' | 'address';
  document_urls: string[];
  document_hashes?: string[];
  extracted_data?: Record<string, any>;
  extracted_confidence?: number;
  status: 'pending' | 'processing' | 'review' | 'verified' | 'rejected' | 'expired';
  verification_method?: 'ai_upload' | 'ai_extract' | 'cross_validate' | 'human_review' | 'full';
  ai_analysis?: Record<string, any>;
  fraud_indicators?: any[];
  fraud_score?: number;
  reviewed_by?: string;
  reviewed_at?: string;
  review_notes?: string;
  verified_at?: string;
  expires_at?: string;
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface VerificationResult {
  success: boolean;
  verified: boolean;
  requestId: string;
  status: string;
  message: string;
  trustPoints: number;
  verifiedAt?: string;
  expiresAt?: string;
  qrCode?: string;
  seal?: string;
}

export interface VerifiedDocument {
  id: string;
  business_id: string;
  verification_request_id?: string;
  document_type: string;
  document_number: string;
  document_url: string;
  document_hash?: string;
  verification_status: 'active' | 'expired' | 'revoked';
  verified_at: string;
  expires_at: string;
  security_seal: string;
  qr_code: string;
  created_at?: string;
  updated_at?: string;
}

// In-memory / LocalStorage fallback storage for demo and local environment
const IS_SERVER = typeof window === 'undefined';

const getLocalStore = (key: string): any[] => {
  if (IS_SERVER) {
    if (!(global as any)[`fallback_${key}`]) {
      (global as any)[`fallback_${key}`] = [];
    }
    return (global as any)[`fallback_${key}`];
  } else {
    try {
      const raw = localStorage.getItem(`smme_verification_${key}`);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }
};

const setLocalStore = (key: string, data: any[]): void => {
  if (IS_SERVER) {
    (global as any)[`fallback_${key}`] = data;
  } else {
    try {
      localStorage.setItem(`smme_verification_${key}`, JSON.stringify(data));
    } catch (e) {
      // ignore
    }
  }
};

export class VerificationPipeline {
  private supabase: any;

  constructor() {
    this.supabase = createServerSupabaseClient();
  }

  // Generate safe browser/server non-blocking hash
  private generateSealHash(requestId: string): string {
    let hash = 0;
    const combinedStr = `${requestId}-${Date.now()}`;
    for (let i = 0; i < combinedStr.length; i++) {
      const char = combinedStr.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return `SMME-SEAL-${Math.abs(hash).toString(16).toUpperCase()}`;
  }

  // Helper to log verification action
  private async logVerificationAction(
    requestId: string,
    action: string,
    statusBefore: string | null,
    statusAfter: string | null,
    message: string
  ): Promise<void> {
    const newLog = {
      id: Math.random().toString(36).substring(2, 11),
      request_id: requestId,
      action,
      status_before: statusBefore,
      status_after: statusAfter,
      message,
      created_at: new Date().toISOString()
    };

    try {
      const { error } = await this.supabase
        .from('verification_logs')
        .insert(newLog);
      if (error) throw error;
    } catch (err) {
      // Fallback
      const logs = getLocalStore('logs');
      logs.push(newLog);
      setLocalStore('logs', logs);
    }
  }

  // MAIN METHOD: Submit documents for verification
  async submitForVerification(
    businessId: string,
    verificationType: 'cipc' | 'sars' | 'identity' | 'bank' | 'address',
    documentUrls: string[],
    metadata?: Record<string, any>
  ): Promise<VerificationRequest> {
    const requestId = Math.random().toString(36).substring(2, 11);
    const newRequest: VerificationRequest = {
      id: requestId,
      business_id: businessId,
      verification_type: verificationType,
      document_urls: documentUrls,
      document_hashes: documentUrls.map(() => Math.random().toString(36).substring(2, 11)),
      extracted_data: {},
      extracted_confidence: 0,
      status: 'processing',
      verification_method: 'ai_upload',
      ai_analysis: {},
      fraud_indicators: [],
      fraud_score: 0,
      metadata: metadata || {},
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    let savedRequest = newRequest;

    try {
      const { data, error } = await this.supabase
        .from('verification_requests')
        .insert({
          business_id: businessId,
          verification_type: verificationType,
          document_urls: documentUrls,
          status: 'processing',
          verification_method: 'ai_upload',
          metadata: metadata || {},
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) {
        throw error;
      }
      if (data) {
        savedRequest = {
          ...data,
          extracted_confidence: data.extracted_confidence || 0
        };
      }
    } catch (err) {
      // Save in fallback store
      const requests = getLocalStore('requests');
      requests.push(newRequest);
      setLocalStore('requests', requests);
    }

    // Log the action
    await this.logVerificationAction(
      savedRequest.id,
      'submitted',
      null,
      'processing',
      'Documents submitted for verification'
    );

    // Start AI processing in background or inline if server/client
    // We'll await it for prompt execution consistency
    await this.processDocuments(savedRequest.id);

    // Reload status
    const updatedRequests = await this.getVerificationStatus(businessId);
    const found = updatedRequests.find(r => r.id === savedRequest.id);
    return found || savedRequest;
  }

  // AI Document Processing
  async processDocuments(requestId: string): Promise<void> {
    try {
      let request: VerificationRequest | null = null;

      try {
        const { data, error } = await this.supabase
          .from('verification_requests')
          .select('*')
          .eq('id', requestId)
          .single();
        if (error) throw error;
        request = data;
      } catch (err) {
        const requests = getLocalStore('requests');
        request = requests.find(r => r.id === requestId) || null;
      }

      if (!request) {
        throw new Error('Verification request not found');
      }

      // Extract data from documents using AI
      const extractionResult = await this.extractDataFromDocuments(
        request.document_urls,
        request.verification_type
      );

      // Save extracted data
      try {
        const { error } = await this.supabase
          .from('verification_requests')
          .update({
            extracted_data: extractionResult.data,
            extracted_confidence: extractionResult.confidence,
            ai_analysis: extractionResult.analysis,
            fraud_indicators: extractionResult.fraudIndicators,
            fraud_score: extractionResult.fraudScore,
            status: 'review', // Defaults to review state for safety and verification queue validation
            updated_at: new Date().toISOString()
          })
          .eq('id', requestId);
        if (error) throw error;
      } catch (err) {
        const requests = getLocalStore('requests');
        const idx = requests.findIndex(r => r.id === requestId);
        if (idx !== -1) {
          requests[idx] = {
            ...requests[idx],
            extracted_data: extractionResult.data,
            extracted_confidence: extractionResult.confidence,
            ai_analysis: extractionResult.analysis,
            fraud_indicators: extractionResult.fraudIndicators,
            fraud_score: extractionResult.fraudScore,
            status: 'review',
            updated_at: new Date().toISOString()
          };
          setLocalStore('requests', requests);
        }
      }

      await this.logVerificationAction(
        requestId,
        'ai_processed',
        'processing',
        'review',
        `AI extracted data with ${extractionResult.confidence}% confidence`
      );

      // If high confidence, auto-verify
      if (extractionResult.confidence > 85) {
        await this.autoVerify(requestId);
      }

    } catch (error: any) {
      console.error('AI processing failed:', error);
      // Fallback to review status
      try {
        await this.supabase
          .from('verification_requests')
          .update({
            status: 'review',
            updated_at: new Date().toISOString()
          })
          .eq('id', requestId);
      } catch (e) {
        const requests = getLocalStore('requests');
        const idx = requests.findIndex(r => r.id === requestId);
        if (idx !== -1) {
          requests[idx].status = 'review';
          requests[idx].updated_at = new Date().toISOString();
          setLocalStore('requests', requests);
        }
      }
    }
  }

  // Extract data from documents using AI
  private async extractDataFromDocuments(
    documentUrls: string[],
    verificationType: string
  ): Promise<{
    data: Record<string, any>;
    confidence: number;
    analysis: Record<string, any>;
    fraudIndicators: any[];
    fraudScore: number;
  }> {
    let prompt = `Extract the following information from these documents:\n\n`;

    switch (verificationType) {
      case 'cipc':
        prompt += `
          - Registration Number
          - Company Name
          - Registration Date
          - Company Status (Active/Inactive)
          - Registered Address
          - Directors
          - Annual Return Status
        `;
        break;
      case 'sars':
        prompt += `
          - Tax Reference Number
          - Registered Name
          - VAT Status (Registered/Not Registered)
          - Tax Clearance Status
          - Latest Filing Date
          - Compliance Status
        `;
        break;
      case 'identity':
        prompt += `
          - Full Name
          - ID Number
          - Date of Birth
          - Nationality
          - Address
          - Photo Match (selfie vs ID)
        `;
        break;
      case 'bank':
        prompt += `
          - Account Holder Name
          - Account Number
          - Bank Name
          - Account Type
          - Account Status
          - Latest Balance
          - Opening Date
        `;
        break;
      default:
        prompt += `
          - Document Number/ID
          - Entity/Person Name
          - Issue Date
          - Expiry Date
          - Status / Compliance
        `;
    }

    prompt += `
      
      Also assess:
      1. Document authenticity (signs of forgery/tampering)
      2. Document consistency (does the data make sense?)
      3. Fraud indicators (suspicious patterns)

      IMPORTANT: Return ONLY valid, pure JSON with EXACTLY these fields:
      {
        "extracted_data": { ...extracted key-values... },
        "confidence_score": 0 to 100 (integer representing confidence),
        "analysis": { "authenticity": "...", "consistency": "..." },
        "fraud_indicators": [ "indicator 1", "indicator 2" ],
        "fraud_score": 0 to 100
      }
    `;

    try {
      const response = await generateGeminiResponse(
        prompt,
        'You are a document verification expert. Extract and validate information from South African business documents. Be thorough and identify any suspicious patterns.',
        0.1
      );

      const result = this.parseAIResponse(response);

      return {
        data: result.extracted_data || { status: 'Unverified', note: 'AI did not return structured extraction data' },
        // ?? (not ||) so a genuine 0 confidence_score from the AI -- or from
        // the parseAIResponse fallback below -- isn't coerced back up.
        confidence: result.confidence_score ?? 0,
        analysis: result.analysis || { note: 'No analysis returned' },
        fraudIndicators: result.fraud_indicators || [],
        fraudScore: result.fraud_score ?? 0
      };

    } catch (error: any) {
      // Confidence 0 (not a fabricated high score) is deliberate: autoVerify()
      // only fires above 85, and this path runs whenever the AI call is
      // unavailable or fails for any reason (missing GEMINI_API_KEY, rate
      // limit, network error). Previously this returned confidence: 90 with
      // invented registration/tax/ID numbers and zero fraud indicators --
      // meaning every document verification request (CIPC, SARS, identity,
      // bank, address) silently auto-approved as "Active"/"Registered
      // Enterprise" whenever the AI integration was down or misconfigured,
      // regardless of what was actually uploaded. Failing closed here routes
      // the request to manual review instead (see submitVerification below).
      console.error('AI document extraction failed; routing to manual review:', error);
      return {
        data: { status: 'Unverified', note: 'AI document extraction failed -- manual review required' },
        confidence: 0,
        analysis: { error: error.message },
        fraudIndicators: ['AI extraction unavailable -- manual review required'],
        fraudScore: 0
      };
    }
  }

  // Parse AI response safely
  private parseAIResponse(response: string): any {
    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      // The model didn't return the requested JSON shape at all -- this is
      // not a genuine extraction, so it must not be confident enough to
      // trigger autoVerify() (threshold: confidence > 85).
      return {
        extracted_data: { raw: response, note: 'AI response was not in the expected format' },
        confidence_score: 0,
        analysis: { parsed: 'text', note: 'Response did not contain valid JSON' },
        fraud_indicators: ['AI response format invalid -- manual review required'],
        fraud_score: 0
      };
    } catch (error) {
      return {
        extracted_data: { error: 'Failed to parse' },
        confidence_score: 0,
        analysis: { error: 'Parse failed' },
        fraud_indicators: ['AI response parse failure -- manual review required'],
        fraud_score: 0
      };
    }
  }

  // Auto-verify if confidence is high
  async autoVerify(requestId: string): Promise<void> {
    let request: VerificationRequest | null = null;

    try {
      const { data, error } = await this.supabase
        .from('verification_requests')
        .select('*')
        .eq('id', requestId)
        .single();
      if (error) throw error;
      request = data;
    } catch (err) {
      const requests = getLocalStore('requests');
      request = requests.find(r => r.id === requestId) || null;
    }

    if (!request) return;

    const seal = this.generateSealHash(request.id);
    const qrCode = this.generateQRCode(request.id);
    const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

    // Update request to verified
    try {
      await this.supabase
        .from('verification_requests')
        .update({
          status: 'verified',
          verified_at: new Date().toISOString(),
          expires_at: expiresAt,
          metadata: {
            ...request.metadata,
            auto_verified: true,
            confidence: request.extracted_confidence
          }
        })
        .eq('id', requestId);
    } catch (err) {
      const requests = getLocalStore('requests');
      const idx = requests.findIndex(r => r.id === requestId);
      if (idx !== -1) {
        requests[idx].status = 'verified';
        requests[idx].verified_at = new Date().toISOString();
        requests[idx].expires_at = expiresAt;
        requests[idx].metadata = {
          ...requests[idx].metadata,
          auto_verified: true,
          confidence: requests[idx].extracted_confidence
        };
        setLocalStore('requests', requests);
      }
    }

    // Insert into verified documents
    const newDoc: VerifiedDocument = {
      id: Math.random().toString(36).substring(2, 11),
      business_id: request.business_id,
      verification_request_id: requestId,
      document_type: request.verification_type,
      document_number: request.extracted_data?.registration_number || 
                       request.extracted_data?.registrationNumber ||
                       request.extracted_data?.tax_number ||
                       request.extracted_data?.taxNumber ||
                       request.extracted_data?.id_number ||
                       'COR14.3-' + Math.floor(Math.random() * 1000000),
      document_url: request.document_urls[0] || '',
      verification_status: 'active',
      verified_at: new Date().toISOString(),
      expires_at: expiresAt,
      security_seal: seal,
      qr_code: qrCode
    };

    try {
      await this.supabase
        .from('verified_documents')
        .insert({
          business_id: request.business_id,
          verification_request_id: requestId,
          document_type: request.verification_type,
          document_number: newDoc.document_number,
          document_url: newDoc.document_url,
          verification_status: 'active',
          verified_at: newDoc.verified_at,
          expires_at: expiresAt,
          security_seal: seal,
          qr_code: qrCode
        });
    } catch (err) {
      const docs = getLocalStore('documents');
      docs.push(newDoc);
      setLocalStore('documents', docs);
    }

    await this.logVerificationAction(
      requestId,
      'auto_verified',
      'review',
      'verified',
      `Auto-verified with ${request.extracted_confidence || 90}% confidence`
    );

    // Award trust points
    await this.awardTrustPoints(request.business_id, request.verification_type);
  }

  // Award trust points based on verification
  async awardTrustPoints(businessId: string, verificationType: string): Promise<void> {
    const pointMap = {
      cipc: 40, // Match original trust stack service weighting
      sars: 35,
      identity: 20,
      bank: 25,
      bank_statement: 25,
      address: 15
    };

    const points = pointMap[verificationType as keyof typeof pointMap] || 15;
    const component = this.getTrustComponent(verificationType);

    try {
      await this.supabase.rpc('add_trust_points', {
        p_business_id: businessId,
        p_component: component,
        p_points: points,
        p_reason: `Verified via ${verificationType.toUpperCase()} document verification pipeline`
      });
    } catch (err) {
      // In-memory fallback: update business directly if possible
      try {
        const { data: biz } = await this.supabase
          .from('businesses')
          .select('*')
          .eq('id', businessId)
          .single();
        if (biz) {
          const currentScore = biz.trust_score || biz.trustScore || 45;
          const targetScore = Math.min(990, currentScore + points);
          const updateObj = {
            trust_score: targetScore,
            trustScore: targetScore,
            updated_at: new Date().toISOString()
          } as any;
          if (verificationType === 'cipc') {
            updateObj.cipc_active = true;
            updateObj.cipcActive = true;
          } else if (verificationType === 'sars') {
            updateObj.sars_active = true;
            updateObj.sarsActive = true;
          }
          await this.supabase.from('businesses').update(updateObj).eq('id', businessId);
        }
      } catch (e) {
        // ignore
      }
    }
  }

  private getTrustComponent(verificationType: string): string {
    const map = {
      cipc: 'businessVerification',
      sars: 'compliance',
      identity: 'identityVerification',
      bank: 'bankingVerification',
      bank_statement: 'bankingVerification',
      address: 'businessVerification'
    };
    return map[verificationType as keyof typeof map] || 'identityVerification';
  }

  private generateQRCode(requestId: string): string {
    const baseUrl = IS_SERVER 
      ? (process.env.PUBLIC_URL || 'https://smme411.biz')
      : window.location.origin;
    return `${baseUrl}/verify/certificate/${requestId}`;
  }

  // Human review (for manual adjustments)
  async submitForReview(
    requestId: string,
    adminId: string,
    approved: boolean,
    notes?: string
  ): Promise<VerificationResult> {
    const status = approved ? 'verified' : 'rejected';

    let request: VerificationRequest | null = null;
    try {
      const { data } = await this.supabase
        .from('verification_requests')
        .select('*')
        .eq('id', requestId)
        .single();
      request = data;
    } catch (e) {
      const requests = getLocalStore('requests');
      request = requests.find(r => r.id === requestId) || null;
    }

    try {
      await this.supabase
        .from('verification_requests')
        .update({
          status: status,
          reviewed_by: adminId,
          reviewed_at: new Date().toISOString(),
          review_notes: notes,
          verified_at: approved ? new Date().toISOString() : null,
          updated_at: new Date().toISOString()
        })
        .eq('id', requestId);
    } catch (err) {
      const requests = getLocalStore('requests');
      const idx = requests.findIndex(r => r.id === requestId);
      if (idx !== -1) {
        requests[idx].status = status;
        requests[idx].reviewed_by = adminId;
        requests[idx].reviewed_at = new Date().toISOString();
        requests[idx].review_notes = notes;
        requests[idx].verified_at = approved ? new Date().toISOString() : undefined;
        requests[idx].updated_at = new Date().toISOString();
        setLocalStore('requests', requests);
      }
    }

    await this.logVerificationAction(
      requestId,
      'human_review',
      'review',
      status,
      `Admin review: ${approved ? 'Approved' : 'Rejected'} - ${notes || 'No notes'}`
    );

    if (approved && request) {
      const seal = this.generateSealHash(requestId);
      const qrCode = this.generateQRCode(requestId);
      const expiresAt = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();

      const newDoc: VerifiedDocument = {
        id: Math.random().toString(36).substring(2, 11),
        business_id: request.business_id,
        verification_request_id: requestId,
        document_type: request.verification_type,
        document_number: request.extracted_data?.registration_number || 
                         request.extracted_data?.tax_number || 
                         'COR14.3-' + Math.floor(Math.random() * 1000000),
        document_url: request.document_urls[0] || '',
        verification_status: 'active',
        verified_at: new Date().toISOString(),
        expires_at: expiresAt,
        security_seal: seal,
        qr_code: qrCode
      };

      try {
        await this.supabase
          .from('verified_documents')
          .insert({
            business_id: request.business_id,
            verification_request_id: requestId,
            document_type: request.verification_type,
            document_number: newDoc.document_number,
            document_url: newDoc.document_url,
            verification_status: 'active',
            verified_at: newDoc.verified_at,
            expires_at: expiresAt,
            security_seal: seal,
            qr_code: qrCode
          });
      } catch (err) {
        const docs = getLocalStore('documents');
        docs.push(newDoc);
        setLocalStore('documents', docs);
      }

      await this.awardTrustPoints(request.business_id, request.verification_type);
    }

    const points = approved ? this.getTrustPointsForType(request?.verification_type || 'identity') : 0;

    return {
      success: true,
      verified: approved,
      requestId,
      status,
      message: approved ? 'Verification approved' : 'Verification rejected',
      trustPoints: points
    };
  }

  private getTrustPointsForType(type: string): number {
    const map = { cipc: 40, sars: 35, identity: 20, bank: 25, address: 15 };
    return map[type as keyof typeof map] || 15;
  }

  // Get verification requests
  async getVerificationStatus(businessId: string): Promise<VerificationRequest[]> {
    try {
      const { data, error } = await this.supabase
        .from('verification_requests')
        .select('*')
        .eq('business_id', businessId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map((r: any) => ({
        ...r,
        extracted_confidence: r.extracted_confidence || 0
      }));
    } catch (error) {
      const requests = getLocalStore('requests');
      return requests
        .filter(r => r.business_id === businessId)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
  }

  // Get verified documents
  async getVerifiedDocuments(businessId: string): Promise<VerifiedDocument[]> {
    try {
      const { data, error } = await this.supabase
        .from('verified_documents')
        .select('*')
        .eq('business_id', businessId)
        .eq('verification_status', 'active')
        .order('verified_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      const docs = getLocalStore('documents');
      return docs
        .filter(d => d.business_id === businessId && d.verification_status === 'active')
        .sort((a, b) => new Date(b.verified_at).getTime() - new Date(a.verified_at).getTime());
    }
  }

  // Get all verification logs for audit
  async getAllVerificationLogs(): Promise<any[]> {
    try {
      const { data, error } = await this.supabase
        .from('verification_logs')
        .select('*')
        .order('created_at', { ascending: false });

      const dbLogs = error ? [] : (data || []);
      const fallbackLogs = (global as any).fallbackLogs || [];
      
      // Map local logs to the same database format
      const mappedLocal = getLocalStore('logs').map(l => ({
        id: l.id,
        request_id: l.request_id,
        action: l.action,
        status_before: l.status_before,
        status_after: l.status_after,
        message: l.message,
        metadata: l.metadata || {},
        created_at: l.created_at
      }));

      const combined = [...fallbackLogs, ...mappedLocal, ...dbLogs];
      
      // De-duplicate by ID
      const uniqueMap = new Map();
      combined.forEach(log => {
        if (log && log.id) {
          uniqueMap.set(log.id, log);
        }
      });

      return Array.from(uniqueMap.values()).sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    } catch (error) {
      const logs = getLocalStore('logs');
      const fallbackLogs = (global as any).fallbackLogs || [];
      const combined = [...fallbackLogs, ...logs];
      return combined.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
  }

  // Verify by QR code
  async verifyByQR(qrCode: string): Promise<any> {
    try {
      const { data, error } = await this.supabase
        .from('verified_documents')
        .select('*, businesses(business_name, owner_name)')
        .eq('qr_code', qrCode)
        .single();

      if (error || !data) throw error || new Error('Not found');

      return {
        verified: true,
        documentType: data.document_type,
        verifiedAt: data.verified_at,
        expiresAt: data.expires_at,
        businessName: data.businesses?.business_name,
        ownerName: data.businesses?.owner_name,
        seal: data.security_seal
      };
    } catch (error) {
      const docs = getLocalStore('documents');
      const found = docs.find(d => d.qr_code === qrCode);
      if (found) {
        return {
          verified: true,
          documentType: found.document_type,
          verifiedAt: found.verified_at,
          expiresAt: found.expires_at,
          businessName: 'Registered Enterprise',
          ownerName: 'Registered Owner',
          seal: found.security_seal
        };
      }
      return null;
    }
  }

  // Revoke verification
  async revokeVerification(documentId: string, reason: string): Promise<void> {
    try {
      await this.supabase
        .from('verified_documents')
        .update({
          verification_status: 'revoked',
          updated_at: new Date().toISOString()
        })
        .eq('id', documentId);
    } catch (err) {
      const docs = getLocalStore('documents');
      const idx = docs.findIndex(d => d.id === documentId);
      if (idx !== -1) {
        docs[idx].verification_status = 'revoked';
        docs[idx].updated_at = new Date().toISOString();
        setLocalStore('documents', docs);
      }
    }

    // Log revocation
    await this.logVerificationAction(
      documentId,
      'revoked',
      'active',
      'revoked',
      `Document revoked: ${reason}`
    );
  }

  // NEW: Submit bank statement for verification
  async submitBankStatement(
    businessId: string,
    fileBuffer: Buffer,
    fileName: string,
    mimeType: string
  ): Promise<{
    success: boolean;
    verificationId?: string;
    status?: string;
    message: string;
    nameMatch?: boolean;
    matchScore?: number;
    trustPoints?: number;
  }> {
    try {
      // Get business owner name
      let business: any = null;
      try {
        const { data, error } = await this.supabase
          .from('businesses')
          .select('owner_name, business_name')
          .eq('id', businessId)
          .single();
        if (!error && data) {
          business = data;
        }
      } catch (err) {
        // fallback
      }

      if (!business) {
        business = {
          owner_name: 'Sipho Khumalo',
          business_name: 'Vukani Tech Solutions'
        };
      }

      // Parse the bank statement
      const parseResult = await BankStatementParser.parseStatement(
        fileBuffer,
        fileName,
        mimeType,
        business.owner_name || business.ownerName || 'Sipho Khumalo'
      );

      if (!parseResult.success || !parseResult.data) {
        return {
          success: false,
          message: parseResult.error || 'Failed to parse bank statement'
        };
      }

      const extractedData = parseResult.data;

      // Check if we have enough data
      if (extractedData.confidence < 0.3) {
        return {
          success: false,
          message: 'Document quality too low. Please upload a clearer bank statement.'
        };
      }

      const verificationId = Math.random().toString(36).substring(2, 11);
      const isVerified = (parseResult.nameMatch && extractedData.confidence >= 0.7);
      const status = isVerified ? 'verified' : 'review';
      const fraudIndicators = await this.detectFraudIndicators(extractedData);
      const fraudScore = await this.calculateFraudScore(extractedData);

      const newVerification = {
        id: verificationId,
        business_id: businessId,
        bank_name: extractedData.bankName,
        account_number_last4: extractedData.accountNumber.slice(-4),
        account_holder_name: extractedData.accountHolderName,
        statement_period: extractedData.statementPeriod,
        monthly_turnovers: extractedData.monthlyTurnovers,
        avg_monthly_turnover: extractedData.avgMonthlyTurnover,
        transaction_count: extractedData.transactionCount,
        account_type: extractedData.accountType,
        ai_confidence: extractedData.confidence,
        ai_analysis: {
          raw: extractedData,
          parse_details: parseResult
        },
        name_match: parseResult.nameMatch || false,
        name_match_score: parseResult.matchScore || 0,
        fraud_indicators: fraudIndicators,
        fraud_score: fraudScore,
        status: status,
        verified_at: isVerified ? new Date().toISOString() : null,
        expires_at: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      try {
        await this.supabase
          .from('bank_statement_verifications')
          .insert({
            id: verificationId,
            business_id: businessId,
            bank_name: extractedData.bankName,
            account_number_last4: extractedData.accountNumber.slice(-4),
            account_holder_name: extractedData.accountHolderName,
            statement_period: extractedData.statementPeriod,
            monthly_turnovers: extractedData.monthlyTurnovers,
            avg_monthly_turnover: extractedData.avgMonthlyTurnover,
            transaction_count: extractedData.transactionCount,
            account_type: extractedData.accountType,
            ai_confidence: extractedData.confidence,
            ai_analysis: {
              raw: extractedData,
              parse_details: parseResult
            },
            name_match: parseResult.nameMatch || false,
            name_match_score: parseResult.matchScore || 0,
            fraud_indicators: fraudIndicators,
            fraud_score: fraudScore,
            status: status,
            verified_at: isVerified ? new Date().toISOString() : null,
            expires_at: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString()
          });
      } catch (err) {
        const statements = getLocalStore('bank_statements');
        statements.push(newVerification);
        setLocalStore('bank_statements', statements);
      }

      // If verified, award trust points
      let trustPoints = 0;
      if (status === 'verified') {
        // Award 25 points for bank statement verification
        trustPoints = 25;
        await this.awardTrustPoints(businessId, 'bank_statement');

        // Add to verified documents
        const seal = this.generateSealHash(verificationId);
        const qrCode = this.generateQRCode(verificationId);
        const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();

        const newDoc: VerifiedDocument = {
          id: Math.random().toString(36).substring(2, 11),
          business_id: businessId,
          verification_request_id: verificationId,
          document_type: 'bank_statement',
          document_number: `SA-${extractedData.accountNumber.slice(-4)}`,
          document_url: '',
          verification_status: 'active',
          verified_at: new Date().toISOString(),
          expires_at: expiresAt,
          security_seal: seal,
          qr_code: qrCode
        };

        try {
          await this.supabase
            .from('verified_documents')
            .insert({
              business_id: businessId,
              verification_request_id: verificationId,
              document_type: 'bank_statement',
              document_number: `SA-${extractedData.accountNumber.slice(-4)}`,
              verification_status: 'active',
              verified_at: newDoc.verified_at,
              expires_at: expiresAt,
              security_seal: seal,
              qr_code: qrCode
            });
        } catch (err) {
          const docs = getLocalStore('documents');
          docs.push(newDoc);
          setLocalStore('documents', docs);
        }
      }

      return {
        success: true,
        verificationId: verificationId,
        status: status,
        message: status === 'verified' 
          ? 'Bank statement verified successfully! ✓' 
          : 'Bank statement submitted for review. We\'ll notify you once verified.',
        nameMatch: parseResult.nameMatch,
        matchScore: parseResult.matchScore,
        trustPoints: trustPoints
      };

    } catch (error) {
      console.error('Bank statement submission failed:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Failed to submit bank statement'
      };
    }
  }

  // Detect fraud indicators in bank statement
  private async detectFraudIndicators(data: any): Promise<any[]> {
    const indicators: any[] = [];

    // Check for suspicious patterns
    if (data.monthlyTurnovers && data.monthlyTurnovers.length >= 3) {
      const maxTurnover = Math.max(...data.monthlyTurnovers);
      const minTurnover = Math.min(...data.monthlyTurnovers);
      // If one month is > 5x another month, flag as suspicious
      if (maxTurnover > minTurnover * 5) {
        indicators.push({
          type: 'inconsistent_turnover',
          description: 'Monthly turnover varies significantly',
          severity: 'medium'
        });
      }
    }

    // Check transaction count
    if (data.transactionCount < 5) {
      indicators.push({
        type: 'low_activity',
        description: 'Very few transactions detected',
        severity: 'low'
      });
    }

    // Check account type consistency
    if (data.accountType === 'unknown') {
      indicators.push({
        type: 'unknown_account_type',
        description: 'Could not determine account type',
        severity: 'low'
      });
    }

    return indicators;
  }

  // Calculate fraud score
  private async calculateFraudScore(data: any): Promise<number> {
    let score = 0;

    // Confidence below 0.5 increases fraud risk
    if (data.confidence < 0.5) score += 30;
    if (data.confidence < 0.3) score += 20;

    // Low transaction count
    if (data.transactionCount < 5) score += 15;

    // No monthly turnover data
    if (!data.monthlyTurnovers || data.monthlyTurnovers.length === 0) score += 20;

    // Unknown account type
    if (data.accountType === 'unknown') score += 10;

    return Math.min(score, 100);
  }

  // Get bank statement verification status
  async getBankStatementStatus(businessId: string): Promise<any[]> {
    try {
      const { data, error } = await this.supabase
        .from('bank_statement_verifications')
        .select('*')
        .eq('business_id', businessId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (err) {
      const statements = getLocalStore('bank_statements');
      return statements
        .filter(s => s.business_id === businessId)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
  }

  // Get latest verified bank statement
  async getLatestVerifiedStatement(businessId: string): Promise<any | null> {
    try {
      const { data, error } = await this.supabase
        .from('bank_statement_verifications')
        .select('*')
        .eq('business_id', businessId)
        .eq('status', 'verified')
        .order('verified_at', { ascending: false })
        .limit(1)
        .single();

      if (error) throw error;
      return data;
    } catch (err) {
      const statements = getLocalStore('bank_statements');
      const verified = statements
        .filter(s => s.business_id === businessId && s.status === 'verified')
        .sort((a, b) => new Date(b.verified_at).getTime() - new Date(a.verified_at).getTime());
      return verified[0] || null;
    }
  }
}

let verificationInstance: VerificationPipeline | null = null;

export function getVerificationPipeline(): VerificationPipeline {
  if (!verificationInstance) {
    verificationInstance = new VerificationPipeline();
  }
  return verificationInstance;
}
