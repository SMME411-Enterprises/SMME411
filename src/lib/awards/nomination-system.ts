import { api } from '../api/APIClient';

export interface NominationRequest {
  id: string;
  businessId: string;
  categoryId: string;
  nominationType: 'self' | 'third_party';
  reason: string;
  nominationData?: {
    businessName?: string;
    realTrustScore?: number;
    location?: string;
    nominatorName?: string;
  };
  score?: number;
  status?: 'pending' | 'reviewed' | 'shortlisted' | 'winner' | 'runner_up' | 'rejected';
  createdAt?: string;
}

// Previously this class ran entirely client-side against the anon/
// authenticated Supabase key: award_nominations had RLS enabled with
// zero policies (a total lockout for any real write), the category id
// passed was a string into a UUID column, and self/third-party
// nominations let the caller type in ANY trustScore/revenue/employees
// number directly into a form field -- values that then fed straight
// into the scoring algorithm, so any signed-in user could just claim
// "Trust Score: 1000" for themselves. getNominations() never actually
// read from Supabase at all -- only 2 hardcoded fake seed nominations
// ever existed.
//
// Real nominations now go through backend/routes/awards.js:
// self-nominations are scoped server-side to the caller's own real
// business (never a client-supplied id), and the only trust score ever
// used for judging is the business's real trust_score column, re-read
// server-side -- never the client's claim.
export class AwardNominationSystem {
  async selfNominate(categoryId: string, reason: string): Promise<NominationRequest> {
    const data: any = await api.post('/awards/nominations', {
      categoryId,
      nominationType: 'self',
      reason
    });
    return data.nomination;
  }

  // targetBusinessId must be a real business's id -- there is no
  // business-search picker in this UI yet, so the caller needs to know
  // it already (a real, if not yet user-friendly, limitation -- not a
  // fabricated one).
  async nominateBusiness(targetBusinessId: string, categoryId: string, reason: string, nominatorName?: string): Promise<NominationRequest> {
    const data: any = await api.post('/awards/nominations', {
      categoryId,
      nominationType: 'third_party',
      reason,
      targetBusinessId,
      nominatorName
    });
    return data.nomination;
  }

  async getNominations(categoryId?: string): Promise<NominationRequest[]> {
    const query = categoryId ? `?categoryId=${encodeURIComponent(categoryId)}` : '';
    const data: any = await api.request(`/awards/nominations${query}`, { method: 'GET' });
    return data.nominations || [];
  }
}

export const awardNominationSystem = new AwardNominationSystem();
