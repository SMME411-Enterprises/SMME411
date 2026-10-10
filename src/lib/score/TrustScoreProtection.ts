// src/lib/score/TrustScoreProtection.ts
import { supabase } from '../db/supabase';
import { TRUST_SCORE_BASELINE, clampTrustScore } from './trustScale';

export interface AuditLogEntry {
  entityType: string;
  entityId: string;
  action: string;
  oldValue: any;
  newValue: any;
  reason: string;
}

export const auditTrail = {
  log: async (entry: AuditLogEntry) => {
    console.log(`[Audit Trail Ledger] Logged: ${entry.action} on ${entry.entityType} ${entry.entityId}. Reason: ${entry.reason}. Changed from ${entry.oldValue} to ${entry.newValue}`);
    await supabase.from('audit_logs').insert({
      entity_type: entry.entityType,
      entity_id: entry.entityId,
      action: entry.action,
      old_value: entry.oldValue,
      new_value: entry.newValue,
      reason: entry.reason,
      logged_at: new Date().toISOString()
    });
  }
};

export class TrustScoreProtection {
  
  // NEVER allow client to set score directly
  async updateScore(businessId: string, requestedScore: number): Promise<never> {
    throw new Error('Direct score updates are not allowed');
  }
  
  // ONLY update based on verifiable actions
  async recordSale(businessId: string, amount: number): Promise<number> {
    const currentScore = await this.getScore(businessId);
    const increment = Math.min(amount / 100, 100); // 1 point per R100, max 100 points per sale
    const newScore = clampTrustScore(currentScore + increment);
    await this.persistScore(businessId, newScore, 'sale_recorded', { amount });
    
    return newScore;
  }
  
  async completeCompliance(businessId: string, complianceType: string): Promise<number> {
    const currentScore = await this.getScore(businessId);
    
    // Scale increments by type
    const increments: Record<string, number> = {
      cipc: 150,
      tax: 150,
      popia: 100,
      bbbee: 100,
      bank: 150,
      permit: 100
    };
    
    const increment = increments[complianceType] || 0;
    const newScore = clampTrustScore(currentScore + increment);
    await this.persistScore(businessId, newScore, 'compliance_completed', { complianceType });
    
    return newScore;
  }

  // Get current calculated score
  async getScore(businessId: string): Promise<number> {
    const { data } = await supabase
      .from('businesses')
      .select('trustScore')
      .eq('id', businessId)
      .single();
    
    if (!data) return TRUST_SCORE_BASELINE;
    return Number(data.trustScore || TRUST_SCORE_BASELINE);
  }
  
  private async persistScore(businessId: string, newScore: number, reason: string, metadata: any): Promise<void> {
    const oldScore = await this.getScore(businessId);

    // Save in database
    await supabase.from('trust_scores').insert({
      business_id: businessId,
      score: newScore,
      reason,
      metadata,
      calculated_at: new Date().toISOString()
    });

    // Update main enterprise record
    await supabase
      .from('businesses')
      .update({ trustScore: newScore })
      .eq('id', businessId);
    
    // Store in audit log
    await auditTrail.log({
      entityType: 'trust_score',
      entityId: businessId,
      action: 'UPDATE',
      oldValue: oldScore,
      newValue: newScore,
      reason
    });
  }
}

export const trustScoreProtection = new TrustScoreProtection();
