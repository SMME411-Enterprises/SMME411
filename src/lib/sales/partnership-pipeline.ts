// src/lib/sales/partnership-pipeline.ts
//
// This used to fabricate its entire output: scheduleMeetings(target) and
// closePartnerships(target) just `return target`, so weeklyOutreach()
// always reported exactly "10 meetings, 2 partnerships" regardless of
// whether any outreach ever happened, and getContactsNeedingFollowUp()
// returned three hardcoded named contacts at real companies (a City of
// Johannesburg ESD lead, an Absa Enterprise Banking rep, a SAB Supplier
// Development manager) that were never real leads in any real pipeline.
// supabase/migrations/503_partnership_pipeline.sql now backs this for
// real: partnership_prospects/partnership_activities, managed through the
// admin-only backend/routes/partnerships.js and its Command Centre UI.
// This class queries those tables directly (server-side only, via
// createServerSupabaseClient) the same way morning-operations.ts does.
import { createServerSupabaseClient } from '../supabase/serverClient';

export interface PartnershipTarget {
  name: string;
  priority: number;
}

export interface OutreachSummary {
  meetings: number;
  partnerships: number;
}

export interface FollowUpSummary {
  contacts: number;
  emails: number;
  scheduled: number;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// Shared category grouping used by MorningOperations.salesOutreach() (daily)
// and WeeklyOperations.thursdaySales() (weekly) -- both report the same
// real outreach-by-category shape at different cadences, so the grouping
// lives here once rather than twice.
const CATEGORY_GROUPS: Record<'municipalities' | 'corporates' | 'banks' | 'funders' | 'partners', string[]> = {
  municipalities: ['municipality'],
  corporates: ['corporate'],
  banks: ['bank'],
  funders: ['seda', 'nef', 'nyda', 'sefa', 'idc'],
  partners: ['incubator', 'university', 'tvet_college', 'retail_chain', 'other'],
};

export interface OutreachCountsByGroup {
  municipalities: number;
  corporates: number;
  banks: number;
  funders: number;
  partners: number;
}

export class PartnershipPipeline {
  private supabase = createServerSupabaseClient();

  // Priority targets -- a real, static prioritization list (not a claim
  // about any live outreach), kept as-is.
  getPriorityTargets(): PartnershipTarget[] {
    return [
      { name: 'Municipalities', priority: 1 },
      { name: 'SEDA', priority: 2 },
      { name: 'NEF', priority: 3 },
      { name: 'NYDA', priority: 4 },
      { name: 'SEFA', priority: 5 },
      { name: 'IDC', priority: 6 },
      { name: 'Banks', priority: 7 },
      { name: 'Corporates', priority: 8 },
      { name: 'Incubators', priority: 9 },
      { name: 'Universities', priority: 10 },
      { name: 'TVET Colleges', priority: 11 },
      { name: 'Retail Chains', priority: 12 },
    ];
  }

  // Real counts from partnership_activities/partnership_prospects: meetings
  // actually logged (completed, or scheduled) in the trailing 7 days, and
  // prospects that actually reached partnership_signed in that window --
  // not a fabricated target figure.
  async weeklyOutreach(): Promise<OutreachSummary> {
    const weekAgo = new Date(Date.now() - WEEK_MS).toISOString();

    const [{ count: meetings }, { count: partnerships }] = await Promise.all([
      this.supabase
        .from('partnership_activities')
        .select('id', { count: 'exact', head: true })
        .eq('type', 'meeting')
        .gte('created_at', weekAgo),
      this.supabase
        .from('partnership_prospects')
        .select('id', { count: 'exact', head: true })
        .eq('stage', 'partnership_signed')
        .gte('updated_at', weekAgo),
    ]);

    return { meetings: meetings || 0, partnerships: partnerships || 0 };
  }

  // Real follow-ups: prospects actively being pursued (contacted/
  // meeting_scheduled) with no logged activity in 7+ days, or an overdue
  // scheduled follow-up -- mirrors backend/routes/partnerships.js's
  // GET /needs-follow-up exactly, so the agent-reported count always
  // matches what the admin UI shows.
  async followUpPipeline(): Promise<FollowUpSummary> {
    const contacts = await this.getContactsNeedingFollowUp();
    // emails/scheduled stay 0 here: drafting and sending are real, logged,
    // admin-triggered actions (POST /partnerships/:id/draft-follow-up),
    // never something this read-only summary performs on its own.
    return { contacts: contacts.length, emails: 0, scheduled: 0 };
  }

  // Real activity counts by category group since `sinceIso` -- backs both
  // MorningOperations.salesOutreach() (daily) and
  // WeeklyOperations.thursdaySales() (weekly). Counts partnership_
  // activities logged against prospects in each category group, not a
  // claim that SMME411 "called" anyone -- an activity can be a research
  // note, a logged call, or a meeting, whatever was actually recorded.
  async outreachCountsByGroup(sinceIso: string): Promise<OutreachCountsByGroup> {
    const result: OutreachCountsByGroup = { municipalities: 0, corporates: 0, banks: 0, funders: 0, partners: 0 };

    await Promise.all(
      (Object.keys(CATEGORY_GROUPS) as Array<keyof OutreachCountsByGroup>).map(async (group) => {
        const { data: prospects } = await this.supabase
          .from('partnership_prospects')
          .select('id')
          .in('category', CATEGORY_GROUPS[group]);
        const ids = (prospects || []).map((p: { id: string }) => p.id);
        if (ids.length === 0) return;

        const { count } = await this.supabase
          .from('partnership_activities')
          .select('id', { count: 'exact', head: true })
          .in('prospect_id', ids)
          .gte('created_at', sinceIso);
        result[group] = count || 0;
      })
    );

    return result;
  }

  private async getContactsNeedingFollowUp(): Promise<string[]> {
    const staleCutoff = new Date(Date.now() - WEEK_MS).toISOString();
    const nowIso = new Date().toISOString();

    const { data: activeProspects, error } = await this.supabase
      .from('partnership_prospects')
      .select('id, name')
      .in('stage', ['contacted', 'meeting_scheduled']);
    if (error || !activeProspects) return [];

    const needsFollowUp: string[] = [];
    for (const prospect of activeProspects) {
      const { data: activities } = await this.supabase
        .from('partnership_activities')
        .select('scheduled_at, completed_at, created_at')
        .eq('prospect_id', prospect.id)
        .order('created_at', { ascending: false })
        .limit(1);

      const latest = activities && activities[0];
      const overdueFollowUp = !!(latest && latest.scheduled_at && latest.scheduled_at < nowIso && !latest.completed_at);
      const stale = !latest || latest.created_at < staleCutoff;

      if (overdueFollowUp || stale) {
        needsFollowUp.push(prospect.name);
      }
    }

    return needsFollowUp;
  }
}
