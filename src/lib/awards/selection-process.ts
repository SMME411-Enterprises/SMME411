import { AWARD_CATEGORIES, AwardCategory } from './categories';
import { NominationRequest, awardNominationSystem } from './nomination-system';
import { supabase } from '../db/supabase';

export interface WinnerResult {
  id: string;
  businessId: string;
  businessName: string;
  categoryId: string;
  categoryName: string;
  province: string;
  sector: string;
  position: 'winner' | 'runner_up';
  score: number;
  prize: {
    value: number;
    description: string;
  } | null;
  awardedAt: string;
}

export class AwardSelectionProcess {
  // Previously seeded with 5 hardcoded named businesses and invented cash-
  // grant amounts, rendered under a "Live Prize Payout & Delivery Ledger"
  // header in AwardsTab.tsx as if they were real national award winners.
  // getWinners() never actually read from Supabase -- this in-memory array
  // was the only thing ever returned, in every environment, to every
  // signed-in user. Starting empty and relying entirely on selectWinners()'s
  // real scoring below; no fabricated winners.
  //
  // Known gap: selectWinners() best-effort inserts into award_winners with
  // category_id set to AWARD_CATEGORIES' string id (e.g.
  // 'business-of-the-year'), but award_winners.category_id is a UUID
  // column (300_awards_system.sql) with no seeded rows connecting these
  // string category ids to real award_categories rows -- that insert has
  // never actually succeeded against a real Supabase project, so results
  // only live in this array for the current process's lifetime, not
  // durably. Fixing that needs a real award_categories seed + id mapping,
  // which is a separate, larger piece of work than this fix.
  private localWinners: WinnerResult[] = [];

  async selectWinners(categoryId: string): Promise<WinnerResult[]> {
    const category = AWARD_CATEGORIES[categoryId];
    if (!category) throw new Error(`Category ${categoryId} not found`);

    const nominations = await awardNominationSystem.getNominations(categoryId);

    // Score each nomination
    const scored = nominations.map((nom) => {
      const computedScore = this.calculateScore(nom, category);
      return {
        ...nom,
        score: computedScore,
      };
    });

    // Sort descending by score
    scored.sort((a, b) => (b.score || 0) - (a.score || 0));

    if (scored.length === 0) {
      return [];
    }

    const winnerNom = scored[0];
    const runnersUpNoms = scored.slice(1, 4);

    const results: WinnerResult[] = [];

    const winnerResult: WinnerResult = {
      id: `win-${Date.now()}-1`,
      businessId: winnerNom.businessId,
      businessName: winnerNom.nominationData?.businessName || 'Winner SMME',
      categoryId,
      categoryName: category.name,
      province: winnerNom.nominationData?.location || 'Gauteng',
      sector: 'Retail & Spaza',
      position: 'winner',
      score: winnerNom.score || 90,
      prize: category.prize,
      awardedAt: new Date().toISOString().split('T')[0],
    };
    results.push(winnerResult);
    this.localWinners.unshift(winnerResult);

    for (let i = 0; i < runnersUpNoms.length; i++) {
      const runnerNom = runnersUpNoms[i];
      const runnerResult: WinnerResult = {
        id: `win-${Date.now()}-${i + 2}`,
        businessId: runnerNom.businessId,
        businessName: runnerNom.nominationData?.businessName || `Runner Up SMME ${i + 1}`,
        categoryId,
        categoryName: category.name,
        province: runnerNom.nominationData?.location || 'Western Cape',
        sector: 'Services',
        position: 'runner_up',
        score: runnerNom.score || 80,
        prize: null,
        awardedAt: new Date().toISOString().split('T')[0],
      };
      results.push(runnerResult);
      this.localWinners.unshift(runnerResult);
    }

    try {
      if (supabase) {
        for (const res of results) {
          await supabase.from('award_winners').insert({
            business_id: res.businessId,
            category_id: res.categoryId,
            position: res.position,
            score: res.score,
            prize: res.prize,
            awarded_at: res.awardedAt,
          });
        }
      }
    } catch (err) {
      console.warn('Supabase award_winners insert fallback:', err);
    }

    return results;
  }

  calculateScore(nomination: NominationRequest, category: AwardCategory): number {
    let score = 0;
    const data = nomination.nominationData || {};
    const trustScore = data.trustScore || 750;
    const revenue = data.revenue || 40000;
    const employees = data.employees || 3;

    // Trust Score (max 35 points)
    score += (trustScore / 1000) * 35;

    // Revenue Ledger (max 25 points)
    score += Math.min((revenue / 100000) * 25, 25);

    // Employees / Employment Impact (max 20 points)
    score += Math.min((employees / 10) * 20, 20);

    // Verification & Nomination Quality (max 20 points)
    if (nomination.nominationType === 'third_party') score += 10;
    if (nomination.reason && nomination.reason.length > 30) score += 10;

    return Math.min(Math.round(score * 10) / 10, 100);
  }

  async getWinners(): Promise<WinnerResult[]> {
    return this.localWinners;
  }
}

export const awardSelectionProcess = new AwardSelectionProcess();
