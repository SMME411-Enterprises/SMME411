import { api } from '../api/APIClient';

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

// Previously this entire class ran client-side against the anon/
// authenticated Supabase key, which (a) could never actually write a
// winner row -- it passed a string category id into award_winners'
// UUID column, and no RLS policy granted the anon/authenticated role
// write access anyway (see supabase/migrations/442_fix_awards_category_ids.sql)
// -- and (b) let any visitor to the Community > Awards tab trigger
// "judging" that permanently wrote winner records, with no admin gate
// at all. Real winner-selection now runs server-side, admin-gated, using
// the business's real trust_score column rather than a client-supplied
// number (backend/routes/awards.js). This class is now a thin client for
// that real endpoint.
export class AwardSelectionProcess {
  async selectWinners(categoryId: string): Promise<WinnerResult[]> {
    const data: any = await api.post(`/awards/categories/${categoryId}/select-winners`, {});
    return data.winners || [];
  }

  async getWinners(categoryId?: string): Promise<WinnerResult[]> {
    const query = categoryId ? `?categoryId=${encodeURIComponent(categoryId)}` : '';
    const data: any = await api.request(`/awards/winners${query}`, { method: 'GET' });
    return data.winners || [];
  }
}

export const awardSelectionProcess = new AwardSelectionProcess();
