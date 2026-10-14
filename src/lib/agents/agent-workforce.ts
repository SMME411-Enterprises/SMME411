export interface AgentDefinition {
  name: string;
  role: string;
  duties: string[];
  schedule: string;
  reports?: string[];
  outputs?: string[];
}

export const AGENT_WORKFORCE: Record<string, AgentDefinition> = {
  // CEO Agent - Strategic oversight
  ceo: {
    name: 'CEO Agent',
    role: 'Strategic Oversight',
    duties: [
      'Monitor daily KPIs',
      'Generate executive reports',
      'Flag risks and opportunities',
      'Recommend strategic pivots',
    ],
    schedule: 'Continuous',
    reports: ['Daily', 'Weekly', 'Monthly'],
  },
  
  // Marketing Agent - Content & Campaigns
  marketing: {
    name: 'Marketing Agent',
    role: 'Content & Campaigns',
    duties: [
      'Write blog posts and articles',
      'Create social media content',
      'Draft email campaigns',
      'Press releases',
      'WhatsApp broadcasts',
      'Repurpose content across channels',
    ],
    schedule: 'Daily',
    outputs: ['Blog posts', 'Social posts', 'Email campaigns'],
  },
  
  // Customer Success Agent - Support & Onboarding
  customerSuccess: {
    name: 'Customer Success Agent',
    role: 'Support & Onboarding',
    duties: [
      'Answer FAQs',
      'Create help articles',
      'Maintain knowledge base',
      'Guide onboarding',
      'Identify stuck users',
      'Trigger follow-up messages',
    ],
    schedule: '24/7',
    outputs: ['Support replies', 'Help articles', 'Onboarding flows'],
  },
  
  // Analytics Agent - Data & Insights
  analytics: {
    name: 'Analytics Agent',
    role: 'Data & Insights',
    duties: [
      'Monitor registrations',
      'Track conversions',
      'Analyze funnels',
      'Measure usage',
      'Track Trust Scores',
      'Funding readiness tracking',
    ],
    schedule: 'Hourly',
    outputs: ['Dashboards', 'Reports', 'Alerts'],
  },
  
  // Content Agent - Daily Content
  content: {
    name: 'Content Agent',
    role: 'Daily Content',
    duties: [
      'Generate daily articles',
      'Create SEO pages',
      'Write newsletters',
      'Business tips',
      'Funding alerts',
      'Success stories',
    ],
    schedule: 'Daily',
    outputs: ['Articles', 'Newsletters', 'Tips', 'Alerts'],
  },
  
  // Partnership Agent - Research & Outreach
  partnerships: {
    name: 'Partnership Agent',
    role: 'Partnership Research',
    duties: [
      'Research municipalities',
      'Research banks',
      'Research corporates',
      'Research incubators',
      'Research funders',
      'Research ED programmes',
    ],
    schedule: 'Daily',
    outputs: ['Research reports', 'Outreach emails', 'Meeting briefs'],
  },
  
  // Sales Agent - Prospecting
  sales: {
    name: 'Sales Agent',
    role: 'Prospecting',
    duties: [
      'Identify prospects',
      'Draft outreach emails',
      'Create meeting briefs',
      'Summarize meetings',
      'Propose next actions',
    ],
    schedule: 'Daily',
    outputs: ['Prospect lists', 'Outreach drafts', 'Meeting summaries'],
  },
  
  // Compliance Agent - Regulatory
  compliance: {
    name: 'Compliance Agent',
    role: 'Regulatory Compliance',
    duties: [
      'Check POPIA compliance',
      'Check SARS compliance',
      'Check CIPC compliance',
      'Check B-BBEE compliance',
      'Validate certificates',
      'Monitor verification status',
    ],
    schedule: 'Daily',
    outputs: ['Compliance reports', 'Alerts', 'Recommendations'],
  },
};
