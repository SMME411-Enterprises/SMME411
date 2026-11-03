// src/lib/onboarding/AutomatedJourneyEngine.ts
import { supabase } from '../db/supabase';
import { businessDNAEngine } from '../dna/BusinessDNA';
import { api } from '../api/APIClient';
import type { TrustScoreResult } from '../trust/TrustScoreEngine';
import { CertificationLevel } from '../certificates/CertificationLevels';
import { businessPassportService } from '../passport/BusinessPassport';
import { getDirectoryService } from '../directory/directory-service';
import { EventTracker } from '../intelligence/event-tracker';

export interface JourneyStep {
  id: string;
  label: string;
  description: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  error?: string;
  data?: any;
}

export interface JourneyRunResult {
  businessId: string;
  steps: JourneyStep[];
  overallStatus: 'success' | 'failed';
  completedAt: string;
}

export class AutomatedJourneyEngine {
  
  /**
   * Run the full end-to-end automated journey for a township entrepreneur business.
   * Steps:
   * 1. Register / Sync Business Profile
   * 2. Calculate Business DNA
   * 3. Initialize & Boost Trust Score
   * 4. Earn / Issue Certificate
   * 5. Generate Business Passport snapshot
   * 6. Automatically publish to public Business Directory
   * 7. Issue Supplier Cooperative invitation / Wholesale integration
   * 8. Evaluate Funder eligibility / Calculate qualifying limit
   * 9. Elevate Accredited Investor visibility
   * 10. Schedule compliance and Certificate Renewal reminders
   */
  async runJourney(
    businessId: string, 
    onStepUpdate?: (stepId: string, status: 'running' | 'completed' | 'failed', data?: any) => void
  ): Promise<JourneyRunResult> {
    
    const steps: JourneyStep[] = [
      { id: '1_register', label: 'Business Profile Registered', description: 'Establishing secure decentralized multi-tenant profile', status: 'pending' },
      { id: '2_dna', label: 'Business DNA Calculated', description: 'Crunching multi-dimensional operational and impact DNA', status: 'pending' },
      { id: '3_trust', label: 'Trust Score Synced', description: 'Synthesizing CIPC, SARS, POPIA and bank signal weights', status: 'pending' },
      { id: '4_certificate', label: 'Digital Certificate Earned', description: 'Issuing cryptographically verifiable operating credentials', status: 'pending' },
      { id: '5_passport', label: 'Business Passport Compiled', description: 'Compiling structured investor-ready historical snapshot', status: 'pending' },
      { id: '6_directory', label: 'Public Directory Listing Published', description: 'Enrolling in the township trade network database', status: 'pending' },
      { id: '7_supplier', label: 'Supplier Invitation Issued', description: 'Injecting access to collective wholesale buying pools', status: 'pending' },
      { id: '8_funding', label: 'Funding Eligibility Evaluated', description: 'Aligning with SEFA/NEF and Ubuntu Micro-grants criteria', status: 'pending' },
      { id: '9_investor', label: 'Investor Visibility Granted', description: 'Activating visibility within SMME411\'s internal investor-matching views', status: 'pending' },
      { id: '10_renewal', label: 'Renewal Reminders Scheduled', description: 'Configuring 12-month compliance & audit notifications', status: 'pending' }
    ];

    const updateStep = (id: string, status: 'running' | 'completed' | 'failed', data?: any, error?: string) => {
      const step = steps.find(s => s.id === id);
      if (step) {
        step.status = status;
        if (data) step.data = data;
        if (error) step.error = error;
      }
      if (onStepUpdate) {
        onStepUpdate(id, status, data);
      }
    };

    console.log(`[Journey Engine] Booting automated pipeline for business ${businessId}`);

    try {
      // STEP 1: Register / Retrieve Business Profile
      updateStep('1_register', 'running');
      const { data: business, error: bizErr } = await supabase
        .from('businesses')
        .select('*')
        .eq('id', businessId)
        .single();

      if (bizErr || !business) {
        throw new Error(`Profile not found for ID ${businessId}: ${bizErr?.message || 'Empty'}`);
      }
      
      await EventTracker.trackBusinessRegistered(businessId, { name: business.business_name });
      updateStep('1_register', 'completed', { name: business.business_name, sector: business.industry });

      // STEP 2: Calculate Business DNA
      updateStep('2_dna', 'running');
      const dna = await businessDNAEngine.calculateDNA(businessId);
      await EventTracker.trackDnaCalculated(businessId, { grade: dna.grade, score: dna.overall });
      updateStep('2_dna', 'completed', { grade: dna.grade, score: dna.overall });

      // STEP 3: Trust Score Synced
      updateStep('3_trust', 'running');
      // TrustScoreEngine constructs a privileged (service-role) Supabase client
      // and can only run server-side, so this goes through the backend's
      // trust-scoring route instead of instantiating it here.
      const { score: trustScoreResult } = await api.get<{ success: boolean; score: TrustScoreResult }>(
        `/trust/score/${encodeURIComponent(businessId)}`
      );

      // Note: businesses.trust_score/trustScore are protected by a DB
      // trigger (see 404_protect_trust_score.sql) that silently reverts any
      // write not made with the service-role connection, so a client-side
      // "cache" update here would be a guaranteed no-op -- this step just
      // reports the score value GET /trust/score/:businessId already
      // returned, rather than re-writing it from the client.
      await EventTracker.trackTrustScoreImproved(businessId, { score: trustScoreResult.overall });
      updateStep('3_trust', 'completed', { score: trustScoreResult.overall, tier: trustScoreResult.level });

      // STEP 4: Digital Certificate Earned
      updateStep('4_certificate', 'running');
      // Certificate issuance runs entirely server-side now (backend/routes/
      // certificates.js), which re-verifies MEMBER-tier requirements against
      // the caller's own business before issuing anything. This used to
      // fall back to inserting fake "met: true" rows into
      // certification_requirements to force a pass when the real check
      // failed -- that table is no longer even consulted by the issuance
      // logic (see CertificateEngine.checkRequirement), so a real failure
      // here means the business genuinely doesn't qualify for MEMBER yet,
      // and the journey step is marked failed rather than faked.
      let certificateIssued = false;
      try {
        const { certificate } = await api.post<{ success: boolean; certificate: { id: string; level: string; verificationHash: string; expiryDate: string } }>(
          '/certificates/issue',
          { level: CertificationLevel.MEMBER }
        );
        certificateIssued = true;
        await EventTracker.trackCertificateEarned(businessId, { level: CertificationLevel.MEMBER, certId: certificate.id });
        updateStep('4_certificate', 'completed', { level: certificate.level, hash: certificate.verificationHash, expiry: certificate.expiryDate });
      } catch (certError: any) {
        console.warn('[Journey Engine] Could not issue MEMBER certificate:', certError);
        updateStep('4_certificate', 'failed', undefined, certError?.message || 'Could not issue certificate');
      }

      // STEP 5: Business Passport Compiled
      updateStep('5_passport', 'running');
      const passport = await businessPassportService.generateSnapshot(businessId);
      await EventTracker.track(businessId, 'passport_compiled', 'Business Passport Compiled', 'compliance', { version: passport.version });
      updateStep('5_passport', 'completed', { version: passport.version, lastUpdated: passport.updatedAt });

      // STEP 6: Public Directory Listing Published -- isVerified only when
      // step 4 actually issued a real certificate (CertificateEngine
      // re-verifies requirements server-side before issuing); previously
      // this claimed isVerified: true unconditionally regardless of
      // whether certification succeeded.
      updateStep('6_directory', 'running');
      const directoryService = getDirectoryService();
      const listingDescription = certificateIssued
        ? `Verified entry for ${business.business_name}. Registered and certified on SMME411.`
        : `Directory entry for ${business.business_name}. Registered on SMME411; certification pending.`;
      let listing = await directoryService.getListing(businessId);
      if (!listing) {
        listing = await directoryService.createListing(businessId, {
          listingTitle: business.business_name,
          listingDescription,
          isPublished: true,
          isVerified: certificateIssued
        });
      } else {
        listing = await directoryService.updateListing(businessId, {
          listingDescription,
          isPublished: true,
          isVerified: certificateIssued
        });
      }
      await EventTracker.track(businessId, 'directory_published', 'Public Directory Published', 'growth', { listingId: listing.id });
      updateStep('6_directory', 'completed', { slug: listing.slug, city: listing.city });

      // STEP 7: Supplier Invitation Issued
      updateStep('7_supplier', 'running');
      // Create cooperative buying pool invitation -- no real wholesale
      // partner is actually matched to a business at this step (there is
      // no supplier-matching integration behind this engine), so this used
      // to hardcode a fictional "Kasi Buying Consortium" supplier name with
      // a made-up "15-18%"/"18% bulk rate" discount straight into the real
      // supplier_invitations table, which reads to anyone auditing that
      // table as an actual signed partner relationship. Honestly represent
      // this as a pool slot pending a real partner match instead.
      const invitationPayload = {
        id: `invite-${Date.now()}`,
        business_id: businessId,
        pool_name: `${business.industry || 'General'} Wholesale Co-Op Pool`,
        supplier_name: 'Pending Wholesale Partner Match',
        discount_rate: null,
        status: 'pending',
        created_at: new Date().toISOString()
      };
      const { error: supplierErr } = await supabase.from('supplier_invitations').insert([invitationPayload]);
      if (supplierErr) {
        throw new Error(`Could not create supplier invitation: ${supplierErr.message || supplierErr}`);
      }
      await EventTracker.trackSupplierAdded(businessId, { supplier: 'Pending Wholesale Partner Match' });
      updateStep('7_supplier', 'completed', { supplier: 'Wholesale Co-Op Pool slot reserved', discount: 'Not yet assigned -- pending a real partner match' });

      // STEP 8: Funding Eligibility Evaluated -- gated on the real trust
      // score just returned (same >=40 "eligible" bar business.js's own
      // /health-check/:id route uses for "Eligible for Micro-Debt & SEDA
      // Enterprise Grants"), rather than unconditionally telling every
      // business it pre-qualifies for two named government/NGO programs.
      updateStep('8_funding', 'running');
      const isEligible = trustScoreResult.overall >= 40;
      const eligibleAmount = isEligible ? Math.min(100000, Math.round((trustScoreResult.overall / 100) * 50000)) : 0;
      const fundingEvaluation = {
        business_id: businessId,
        eligible: isEligible,
        max_limit: eligibleAmount,
        programs: isEligible ? ['Ubuntu Township Growth Grant', 'SEFA Micro-Credit Scheme'] : [],
        evaluated_at: new Date().toISOString()
      };
      const { error: fundingErr } = await supabase.from('funding_eligibility').insert([fundingEvaluation]);
      if (fundingErr) {
        throw new Error(`Could not record funding eligibility evaluation: ${fundingErr.message || fundingErr}`);
      }
      if (isEligible) {
        await EventTracker.trackFundingApplied(businessId, { amount: eligibleAmount, program: 'SEFA Micro-Credit' });
      }
      updateStep('8_funding', 'completed', { eligible: isEligible, maxLimit: eligibleAmount, programs: fundingEvaluation.programs });

      // STEP 9: Investor Visibility Elevated
      updateStep('9_investor', 'running');
      const { error: investorErr } = await supabase
        .from('businesses')
        .update({ investor_visible: true, visible_in_matching: true })
        .eq('id', businessId);
      if (investorErr) {
        throw new Error(`Could not update investor visibility: ${investorErr.message || investorErr}`);
      }

      await EventTracker.track(businessId, 'investor_visibility_granted', 'Investor Visibility Activated', 'funding', { visible: true });
      // investor_visible/visible_in_matching only control visibility inside
      // SMME411's own investor-matching views -- there is no external
      // network named "SABEC South Africa Local Funding Grid" (or any other
      // named funding grid) this connects to; that name was invented.
      updateStep('9_investor', 'completed', { visibility: 'Active', network: 'SMME411 Investor Matching (internal)' });

      // STEP 10: Renewal Reminders Scheduled
      updateStep('10_renewal', 'running');
      const renewalDate = new Date();
      renewalDate.setDate(renewalDate.getDate() + 365);

      const reminder = {
        id: `reminder-${Date.now()}`,
        business_id: businessId,
        title: 'Compliance & Certificate Renewal Notice',
        due_date: renewalDate.toISOString(),
        status: 'scheduled',
        created_at: new Date().toISOString()
      };
      const { error: reminderErr } = await supabase.from('renewal_reminders').insert([reminder]);
      if (reminderErr) {
        throw new Error(`Could not schedule renewal reminder: ${reminderErr.message || reminderErr}`);
      }
      await EventTracker.track(businessId, 'renewal_reminders_scheduled', 'Renewal Reminders Scheduled', 'compliance', { dueDate: reminder.due_date });
      // Nothing in backend/ currently reads renewal_reminders to actually
      // dispatch anything (backend/routes/automation.js has its own,
      // separate, self-admitted-simulated reminder entry that never
      // touches this table) -- this used to claim "SMS/WhatsApp active"
      // regardless, promising delivery that doesn't happen yet.
      updateStep('10_renewal', 'completed', { nextRenewal: renewalDate.toDateString(), automatedReminders: 'Scheduled in your account -- SMS/WhatsApp delivery not yet connected' });

      console.log(`[Journey Engine] Completed full automated pipeline for business ${businessId}`);
      return {
        businessId,
        steps,
        overallStatus: 'success',
        completedAt: new Date().toISOString()
      };
    } catch (e: any) {
      console.error(`[Journey Engine] Pipeline failed at step:`, e);
      return {
        businessId,
        steps,
        overallStatus: 'failed',
        completedAt: new Date().toISOString()
      };
    }
  }
}

export const automatedJourneyEngine = new AutomatedJourneyEngine();
