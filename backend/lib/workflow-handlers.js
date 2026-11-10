// backend/lib/workflow-handlers.js
//
// The real handlers behind the 'onboarding_completion' workflow
// definition (supabase/migrations/456_workflow_engine.sql), migrated from
// AutomatedJourneyEngine.runJourney()'s hardcoded steps. Each handler uses
// the backend's own already-proven-server-safe modules (TrustScoreEngine,
// CertificateEngine) or a direct service-role insert/update -- never the
// browser-oriented src/lib/db/supabase client AutomatedJourneyEngine used,
// which this module has no business running under Node.
import { TrustScoreEngine } from '../../src/lib/trust/TrustScoreEngine.js';
import { CertificateEngine } from '../../src/lib/certificates/CertificateEngine.ts';
import { CertificationLevel } from '../../src/lib/certificates/CertificationLevels.ts';
import { getCertificateSigner } from './certificate-signing.js';
import { logWarn } from '../../src/lib/logger.js';

export function createOnboardingWorkflowHandlers(supabase) {
  const trustScoreEngine = new TrustScoreEngine();
  const certificateEngine = new CertificateEngine(supabase, getCertificateSigner() || undefined);

  async function getBusiness(businessId) {
    const { data, error } = await supabase.from('businesses').select('*').eq('id', businessId).single();
    if (error || !data) throw new Error(`Business not found for id ${businessId}: ${error?.message || 'empty'}`);
    return data;
  }

  async function recordEvent(businessId, eventName, category, data = {}) {
    const { error } = await supabase.from('business_events').insert({
      business_id: businessId,
      event_name: eventName,
      event_category: category,
      event_data: data,
      source: 'system',
      importance_score: 10,
      is_noteworthy: true,
      occurred_at: new Date().toISOString()
    });
    if (error) logWarn('[WorkflowHandlers] Failed to record event:', eventName, error.message);
  }

  return {
    async recordBusinessRegistered({ businessId }) {
      const business = await getBusiness(businessId);
      await recordEvent(businessId, 'Onboarding Completed', 'onboarding', { businessName: business.business_name });
      return { businessName: business.business_name };
    },

    async syncTrustScore({ businessId }) {
      const result = await trustScoreEngine.calculateOverallScore(businessId);
      await recordEvent(businessId, 'Trust Score Synced', 'compliance', { score: result.overall });
      return { score: result.overall, level: result.level };
    },

    async issueMemberCertificate({ businessId }) {
      // A genuine failure here (the business doesn't yet meet MEMBER-tier
      // requirements) is expected and non-fatal to the workflow run --
      // thrown so the engine records this one step as failed, not the
      // whole run.
      const certificate = await certificateEngine.issueCertificate(businessId, CertificationLevel.MEMBER);
      return { certificateId: certificate.id, level: certificate.level };
    },

    async reserveSupplierPoolSlot({ businessId }) {
      const business = await getBusiness(businessId);
      // Honest placeholder -- no real wholesale partner is matched to a
      // business at onboarding time (no supplier-matching integration
      // exists yet), same convention AutomatedJourneyEngine.ts already
      // uses rather than inventing a fictional named supplier/discount.
      const { error } = await supabase.from('supplier_invitations').insert({
        business_id: businessId,
        pool_name: `${business.industry || 'General'} Wholesale Co-Op Pool`,
        supplier_name: 'Pending Wholesale Partner Match',
        discount_rate: null,
        status: 'pending'
      });
      if (error) throw new Error(`Could not reserve supplier pool slot: ${error.message}`);
      return { pool: `${business.industry || 'General'} Wholesale Co-Op Pool` };
    },

    async evaluateFundingEligibility({ businessId }) {
      const { score } = await trustScoreEngine.calculateOverallScore(businessId);
      // Same >=40 "eligible" bar business.js's /health-check/:id route
      // already uses for "Eligible for Micro-Debt & SEDA Enterprise
      // Grants" -- not a new threshold invented for this handler.
      const overall = typeof score === 'number' ? score : 0;
      const isEligible = overall >= 40;
      const eligibleAmount = isEligible ? Math.min(100000, Math.round((overall / 100) * 50000)) : 0;
      const { error } = await supabase.from('funding_eligibility').insert({
        business_id: businessId,
        eligible: isEligible,
        max_limit: eligibleAmount,
        programs: isEligible ? ['Ubuntu Township Growth Grant', 'SEFA Micro-Credit Scheme'] : [],
        evaluated_at: new Date().toISOString()
      });
      if (error) throw new Error(`Could not record funding eligibility: ${error.message}`);
      if (isEligible) {
        await recordEvent(businessId, 'Funding Eligibility Evaluated', 'funding', { eligible: true, maxLimit: eligibleAmount });
      }
      return { eligible: isEligible, maxLimit: eligibleAmount };
    },

    async grantInvestorVisibility({ businessId }) {
      const { error } = await supabase
        .from('businesses')
        .update({ investor_visible: true, visible_in_matching: true })
        .eq('id', businessId);
      if (error) throw new Error(`Could not update investor visibility: ${error.message}`);
      // No external network named "SABEC South Africa Local Funding Grid"
      // (or similar) exists or is connected to -- this only controls
      // visibility inside SMME411's own internal investor-matching views.
      return { visibility: 'internal_matching_only' };
    },

    async scheduleRenewalReminder({ businessId }) {
      const renewalDate = new Date();
      renewalDate.setDate(renewalDate.getDate() + 365);
      const { error } = await supabase.from('renewal_reminders').insert({
        business_id: businessId,
        title: 'Compliance & Certificate Renewal Notice',
        due_date: renewalDate.toISOString(),
        status: 'scheduled'
      });
      if (error) throw new Error(`Could not schedule renewal reminder: ${error.message}`);
      // Nothing currently dispatches this reminder (no SMS/WhatsApp
      // delivery is wired to renewal_reminders) -- "scheduled" is accurate,
      // delivery is not.
      return { dueDate: renewalDate.toISOString(), delivery: 'not_yet_connected' };
    }
  };
}
