// src/lib/sales/partnership-pipeline.ts
//
// This used to fabricate its entire output: scheduleMeetings(target) and
// closePartnerships(target) just `return target`, so weeklyOutreach()
// always reported exactly "10 meetings, 2 partnerships" regardless of
// whether any outreach ever happened, and getContactsNeedingFollowUp()
// returned three hardcoded named contacts at real companies (a City of
// Johannesburg ESD lead, an Absa Enterprise Banking rep, a SAB Supplier
// Development manager) that were never real leads in any real pipeline.
// There is no real corporate-partnership CRM/tracking table backing this
// yet (distinct from the per-merchant CRM in src/lib/crm/crm-service.ts,
// which is real), so honest behavior here is reporting zero/empty until
// one exists, not inventing activity or people.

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

export class PartnershipPipeline {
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

  // No automated meeting-scheduling or partnership-closing integration
  // exists -- this is a real, honest zero rather than a fabricated target
  // figure, until a real corporate-partnership pipeline is tracked
  // somewhere (e.g. a real backend table a BD team logs actual outreach
  // into).
  async weeklyOutreach(): Promise<OutreachSummary> {
    return { meetings: 0, partnerships: 0 };
  }

  // Automated follow-ups -- same honesty requirement: no real contacts are
  // tracked yet, so there is nothing to follow up on.
  async followUpPipeline(): Promise<FollowUpSummary> {
    const contacts = await this.getContactsNeedingFollowUp();
    return { contacts: contacts.length, emails: 0, scheduled: 0 };
  }

  private async getContactsNeedingFollowUp(): Promise<string[]> {
    return [];
  }
}
