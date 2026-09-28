// src/lib/stories/SuccessStoryEngine.ts
//
// getFeaturedStories() used to auto-generate and PERSIST an entirely
// fabricated success story into the success_stories table whenever none
// existed -- a fake "before" state (hardcoded monthlyRevenue/trustScore/
// complianceScore for every business, 180 days ago), a fake "after" state
// fallback, a fabricated testimonial quote attributed by name, and a
// random stock photo -- for business 'b-gugulethu-trader' specifically.
// getBusinessName()/getAfterState() also read `name`/`monthlyRevenue`/
// `trustScore`/`registered`/`fundingReceived` -- none of which are real
// columns on `businesses` (see 001_initial_schema.sql / 402_fix_business_
// ownership.sql: the real columns are business_name, trust_score,
// cipc_active, funding_received).
//
// Real fix: reads real, published rows from the success_stories table
// (supabase/migrations/418_success_stories.sql), populated by real user
// submissions (POST /api/business/success-stories) -- never fabricates or
// auto-seeds a story.
import { supabase } from '../db/supabase';

export interface SuccessStory {
  businessId: string;
  businessName: string;
  location: string;
  period: {
    start: string;
    end: string;
  };
  improvements: {
    revenue: number;
    score: number;
    compliance: number;
    funding: number;
  };
  milestones: string[];
  quote: string;
  imageUrl: string;
  shareableUrl: string;
}

function mapRow(row: any): SuccessStory {
  const business = row.businesses || {};
  return {
    businessId: row.business_id,
    businessName: business.business_name || 'A verified SMME411 business',
    location: business.province || business.location || '',
    period: {
      start: row.created_at,
      end: row.created_at,
    },
    improvements: {
      revenue: 0,
      score: row.before_score != null && row.after_score != null ? row.after_score - row.before_score : 0,
      compliance: 0,
      funding: 0,
    },
    milestones: [row.title].filter(Boolean),
    quote: row.description || '',
    imageUrl: '',
    shareableUrl: `https://smme411.biz/success-stories/${row.id}`,
  };
}

export class SuccessStoryEngine {

  async getFeaturedStories(limit: number = 10): Promise<SuccessStory[]> {
    const { data } = await supabase
      .from('success_stories')
      .select('*, businesses(business_name, province)')
      .eq('is_published', true)
      .order('created_at', { ascending: false })
      .limit(limit);

    return (data || []).map(mapRow);
  }
}

export const successStoryEngine = new SuccessStoryEngine();
