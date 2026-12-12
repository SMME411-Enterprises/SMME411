// src/lib/trust/TrustScoreEngine.ts
import { createServerSupabaseClient } from '../supabase/serverClient';
import { getTrustTier } from '../score/trustScale';

export interface TrustScoreComponents {
  identityVerification: number;
  businessVerification: number;
  compliance: number;
  bankingVerification: number;
  fundingReadiness: number;
  certification: number;
  platformActivity: number;
}

export interface TrustScoreResult {
  overall: number;
  level: 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'DIAMOND';
  components: TrustScoreComponents;
  breakdown: Array<{
    name: string;
    code: string;
    score: number;
    maxScore: number;
    weight: number;
    weightedScore: number;
  }>;
  calculatedAt: Date;
  // Only set when this call actually crossed a tier boundary (checked
  // against the two most recent trust_score_history rows, see
  // checkLevelUpgrade) -- lets a caller with its own email/notification
  // access (e.g. backend/routes/business.js, kazang.js, trust/scoring.js)
  // decide whether to send trustScoreUpdate (docs/email_plan.md Phase 5.1)
  // without this engine needing to know how to send email itself.
  levelChanged?: boolean;
  previousScore?: number;
}

export class TrustScoreEngine {
  private supabase: any;
  private readonly COMPONENT_WEIGHTS = {
    identityVerification: 20,
    businessVerification: 20,
    compliance: 10,
    bankingVerification: 15,
    fundingReadiness: 15,
    certification: 10,
    platformActivity: 10
  };

  private readonly COMPONENT_MAX_SCORES = {
    identityVerification: 100,
    businessVerification: 100,
    compliance: 100,
    bankingVerification: 100,
    fundingReadiness: 100,
    certification: 100,
    platformActivity: 100
  };

  // The canonical all-zero defaults for every component -- used both as
  // the fallback when a business has no row yet, and (via
  // mergeWithDefaults) to fill in any component a business hasn't been
  // scored on yet, so calculateOverallScore()'s weight denominator is
  // always the full 100, never just the subset of components present in
  // whatever was last persisted.
  private readonly DEFAULT_COMPONENT_SCORES: TrustScoreComponents = {
    identityVerification: 0,
    businessVerification: 0,
    compliance: 0,
    bankingVerification: 0,
    fundingReadiness: 0,
    certification: 0,
    platformActivity: 0
  };

  // Merges a possibly-partial stored component_scores blob over the full
  // defaults object, so every one of the 7 known components is always
  // present (at 0 if never touched) rather than only whichever keys
  // happen to already exist in the JSONB column. Previously this was a
  // bare `stored || defaults`, which only fell back to defaults when
  // `stored` was entirely null/undefined -- a blob with even one real key
  // (e.g. `{identityVerification: 50}` right after a business's very
  // first verification) was returned as-is, missing the other 6 keys.
  // calculateOverallScore() then summed `totalWeight` only over the keys
  // actually present, so an early-stage business's overall score was
  // computed against a fraction of the real 100-point weight total
  // instead of the whole thing -- inflating it by up to 5x (e.g. a lone
  // identityVerification: 50 produced overall 500 instead of the correct
  // 100). Unknown keys in `stored` (e.g. from an unvalidated caller) are
  // deliberately dropped here rather than merged through, since a key
  // outside the known 7 has no real weight/max and would otherwise poison
  // calculateOverallScore()'s totals to NaN.
  private mergeWithDefaults(stored: Partial<TrustScoreComponents> | null | undefined): TrustScoreComponents {
    const merged = { ...this.DEFAULT_COMPONENT_SCORES };
    if (stored && typeof stored === 'object') {
      for (const key of Object.keys(this.DEFAULT_COMPONENT_SCORES) as Array<keyof TrustScoreComponents>) {
        const value = (stored as any)[key];
        if (typeof value === 'number' && Number.isFinite(value)) {
          merged[key] = value;
        }
      }
    }
    return merged;
  }

  constructor() {
    this.supabase = createServerSupabaseClient();
  }

  // Main entry point for adding points
  async addPoints(
    businessId: string,
    component: keyof TrustScoreComponents,
    points: number,
    reason: string,
    metadata?: Record<string, any>
  ): Promise<TrustScoreResult> {
    // Reject any component name outside the fixed 7-key vocabulary before
    // touching the database. An unvalidated caller (e.g. a generic
    // "award points" HTTP route) passing a typo'd or made-up component
    // name used to fall through silently: COMPONENT_MAX_SCORES[component]
    // was `undefined`, so the DB function's LEAST(..., NULL) ignored the
    // cap entirely (an uncapped score), and on the next
    // calculateOverallScore() call that unknown key's weight was also
    // `undefined`, turning totalWeightedScore/totalWeight -- and so the
    // business's entire overall score -- into NaN from then on, since the
    // bogus key persists in the stored component_scores blob.
    if (!Object.prototype.hasOwnProperty.call(this.COMPONENT_WEIGHTS, component)) {
      throw new Error(
        `Invalid trust score component "${component}". Must be one of: ${Object.keys(this.COMPONENT_WEIGHTS).join(', ')}`
      );
    }

    // Add points to the specific component (capped at max, floored at 0 --
    // `points` can be negative when reversing a prior award). This used to
    // read the current score, compute the new value in application code,
    // then upsert the whole component_scores blob back -- a read-then-write
    // with no lock between the two, so two concurrent addPoints() calls
    // (e.g. two verification steps completing close together) could race:
    // whichever upsert landed second would silently overwrite the first
    // call's just-earned points with its own stale snapshot of every other
    // component. add_trust_score_component_points (465_trust_score_atomic_
    // update.sql) does the whole read-add-clamp-write as one atomic,
    // row-locked database operation instead.
    const maxScore = this.COMPONENT_MAX_SCORES[component];
    const newScore = await this.addComponentPointsAtomic(businessId, component, points, maxScore);

    // Log the points addition
    await this.logPointsAddition(businessId, component, points, newScore, reason, metadata);
    
    // Recalculate overall score
    const result = await this.calculateOverallScore(businessId);
    
    // Update trust score history
    await this.updateTrustScoreHistory(businessId, result);
    
    // Check for level upgrades
    const levelChange = await this.checkLevelUpgrade(businessId, result);

    return levelChange.changed
      ? { ...result, levelChanged: true, previousScore: levelChange.previousScore }
      : result;
  }

  // Get current component scores
  async getComponentScores(businessId: string): Promise<TrustScoreComponents> {
    try {
      const { data, error } = await this.supabase
        .from('business_trust_scores')
        .select('component_scores')
        .eq('business_id', businessId)
        .order('calculated_at', { ascending: false })
        .limit(1)
        .single();

      if (error || !data) {
        // Return default scores if none exist
        return { ...this.DEFAULT_COMPONENT_SCORES };
      }

      return this.mergeWithDefaults(data.component_scores);
    } catch (err) {
      return { ...this.DEFAULT_COMPONENT_SCORES };
    }
  }

  // Atomically applies a points delta to one component via the
  // add_trust_score_component_points Postgres function -- see
  // 465_trust_score_atomic_update.sql for why this needs to happen inside
  // the database rather than as a JS read-then-write.
  private async addComponentPointsAtomic(
    businessId: string,
    component: keyof TrustScoreComponents,
    points: number,
    maxScore: number
  ): Promise<number> {
    const { data, error } = await this.supabase.rpc('add_trust_score_component_points', {
      p_business_id: businessId,
      p_component: component,
      p_points: points,
      p_max_score: maxScore
    });
    if (error) {
      throw new Error(`Failed to update component score: ${error.message}`);
    }
    return Number(data);
  }

  // Update a single component score. No longer called by addPoints (see
  // addComponentPointsAtomic above) -- kept for any direct caller that
  // needs to set an absolute score rather than apply a delta.
  async updateComponentScore(
    businessId: string,
    component: keyof TrustScoreComponents,
    score: number
  ): Promise<void> {
    // Same validation as addPoints() -- this is a separate public entry
    // point into the same component_scores blob, so it needs its own
    // guard against an unknown component name rather than relying on
    // every caller to go through addPoints() first.
    if (!Object.prototype.hasOwnProperty.call(this.COMPONENT_WEIGHTS, component)) {
      throw new Error(
        `Invalid trust score component "${component}". Must be one of: ${Object.keys(this.COMPONENT_WEIGHTS).join(', ')}`
      );
    }

    // Get current trust score record
    let existing = null;
    try {
      const { data, error } = await this.supabase
        .from('business_trust_scores')
        .select('id, component_scores')
        .eq('business_id', businessId)
        .order('calculated_at', { ascending: false })
        .limit(1)
        .single();
      if (!error && data) {
        existing = data;
      }
    } catch (err) {}

    // mergeWithDefaults ensures every one of the 7 known components is
    // always present (at 0 if never touched), not just whichever keys
    // happen to already exist in the stored blob -- see its own comment.
    const componentScores: TrustScoreComponents = this.mergeWithDefaults(existing?.component_scores);

    // Update the specific component. Floored at 0 as well as capped at
    // max -- every caller so far only ever added positive points, but
    // reversing a points award (e.g. voiding a ledger entry) legitimately
    // passes a negative delta through addPoints, and this had no lower
    // bound at all.
    componentScores[component] = Math.max(0, Math.min(score, this.COMPONENT_MAX_SCORES[component]));

    // Save updated scores. onConflict must be explicit: business_trust_scores'
    // primary key IS business_id, but without naming it here a payload that
    // omits the PK column would just insert a fresh row every call instead
    // of updating the existing one.
    const { error: upsertError } = await this.supabase
      .from('business_trust_scores')
      .upsert({
        business_id: businessId,
        component_scores: componentScores,
        calculated_at: new Date(),
        updated_at: new Date()
      }, { onConflict: 'business_id' });

    if (upsertError) {
      throw new Error(`Failed to update component score: ${upsertError.message}`);
    }
  }

  // Calculate overall score from components
  async calculateOverallScore(businessId: string): Promise<TrustScoreResult> {
    const components = await this.getComponentScores(businessId);
    
    let totalWeightedScore = 0;
    let totalWeight = 0;
    const breakdown: any[] = [];

    // Calculate weighted scores
    for (const [key, value] of Object.entries(components)) {
      const weight = this.COMPONENT_WEIGHTS[key as keyof TrustScoreComponents];
      const maxScore = this.COMPONENT_MAX_SCORES[key as keyof TrustScoreComponents];
      const normalizedScore = (value / maxScore) * 100;
      const weightedScore = (normalizedScore * weight) / 100;
      
      totalWeightedScore += weightedScore;
      totalWeight += weight;

      breakdown.push({
        name: this.getComponentName(key),
        code: key,
        score: value,
        maxScore: maxScore,
        weight: weight,
        weightedScore: weightedScore
      });
    }

    // Calculate overall score (0-1000 scale)
    const overall = Math.round((totalWeightedScore / totalWeight) * 1000);
    const clampedOverall = Math.min(Math.max(overall, 0), 1000);

    // Determine level
    const level = this.getLevel(clampedOverall);

    return {
      overall: clampedOverall,
      level,
      components,
      breakdown,
      calculatedAt: new Date()
    };
  }

  // Get trust level based on score. Delegates to trustScale.ts's
  // getTrustTier instead of its own copy of the 950/850/750/600 cutoffs --
  // this used to be a second independently-hardcoded copy of those
  // boundaries (a third existed in TrustBadge.tsx, which had drifted to
  // 900/750/600/450 before being fixed to also read from trustScale.ts).
  private getLevel(score: number): 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'DIAMOND' {
    return getTrustTier(score).id.toUpperCase() as 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'DIAMOND';
  }

  // Get human-readable component name
  private getComponentName(code: string): string {
    const names: Record<string, string> = {
      identityVerification: 'Identity Verification',
      businessVerification: 'Business Verification',
      compliance: 'Compliance',
      bankingVerification: 'Banking Verification',
      fundingReadiness: 'Funding Readiness',
      certification: 'Certification',
      platformActivity: 'Platform Activity'
    };
    return names[code] || code;
  }

  // Log points addition for audit
  private async logPointsAddition(
    businessId: string,
    component: string,
    points: number,
    newScore: number,
    reason: string,
    metadata?: Record<string, any>
  ): Promise<void> {
    try {
      await this.supabase
        .from('trust_score_audit')
        .insert({
          business_id: businessId,
          component: component,
          points_added: points,
          new_score: newScore,
          reason: reason,
          metadata: metadata || {},
          created_at: new Date()
        });
    } catch (e) {}
  }

  // Update trust score history
  private async updateTrustScoreHistory(
    businessId: string,
    result: TrustScoreResult
  ): Promise<void> {
    try {
      await this.supabase
        .from('trust_score_history')
        .insert({
          business_id: businessId,
          overall_score: result.overall,
          level: result.level,
          component_scores: result.components,
          calculated_at: result.calculatedAt
        });
    } catch (e) {}
  }

  // Check and handle level upgrades. Returns whether this call actually
  // crossed a tier boundary (and the previous score, if so) -- addPoints()
  // surfaces this on its result so a caller with its own email access
  // (backend/routes/business.js, kazang.js, trust/scoring.js) can decide
  // whether to send trustScoreUpdate (docs/email_plan.md Phase 5.1), since
  // this engine lives under src/lib/ with no clean way to reach
  // backend/config/email.js without crossing the tsc project boundary
  // tsconfig.json's `include` deliberately draws between the two.
  private async checkLevelUpgrade(
    businessId: string,
    result: TrustScoreResult
  ): Promise<{ changed: boolean; previousScore?: number }> {
    try {
      // Get the two most recent history rows and compare them -- the
      // Supabase JS query builder has no .offset(), so the previous form of
      // this query (.limit(1).offset(1)) always threw a TypeError before it
      // ever reached the server, meaning no level-up was ever detected.
      const { data: recent } = await this.supabase
        .from('trust_score_history')
        .select('level, overall_score')
        .eq('business_id', businessId)
        .order('calculated_at', { ascending: false })
        .limit(2);

      const previous = Array.isArray(recent) && recent.length > 1 ? recent[1] : null;

      if (previous && previous.level !== result.level) {
        // Level changed - log the upgrade
        await this.supabase
          .from('trust_level_changes')
          .insert({
            business_id: businessId,
            previous_level: previous.level,
            new_level: result.level,
            changed_at: new Date(),
            metadata: {
              score: result.overall,
              components: result.components
            }
          });

        // Trigger any level-up benefits
        await this.triggerLevelBenefits(businessId, result.level);

        return { changed: true, previousScore: previous.overall_score };
      }

      return { changed: false };
    } catch (e) {
      return { changed: false };
    }
  }

  // Trigger level-up benefits (certificates, passport, etc.)
  private async triggerLevelBenefits(
    businessId: string,
    level: string
  ): Promise<void> {
    // Generate new certificate for the level
    await this.generateCertificate(businessId, level);

    // Update business passport
    await this.updatePassport(businessId, level);
  }

  // Generate certificate for new level
  private async generateCertificate(businessId: string, level: string): Promise<void> {
    try {
      const { error } = await this.supabase
        .from('certificates')
        .insert({
          business_id: businessId,
          level: level,
          issued_date: new Date(),
          expiry_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          status: 'ACTIVE'
        });

      if (error) {
        console.error('Failed to generate certificate:', error);
      }
    } catch (e) {}
  }

  // Update business passport
  private async updatePassport(businessId: string, level: string): Promise<void> {
    try {
      await this.supabase
        .from('business_directory')
        .update({
          trust_level: level,
          updated_at: new Date()
        })
        .eq('business_id', businessId);
    } catch (e) {}
  }
}
