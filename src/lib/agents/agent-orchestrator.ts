// src/lib/agents/agent-orchestrator.ts
import { EntrepreneurSuccessAgent, MorningBrief } from './success-agent';
import { GrowthAgent, Opportunity } from './growth-agent';
import { ComplianceAgent, ComplianceReport } from './compliance-agent';
import { SalesAgent } from './sales-agent';
import { ExecutiveBriefingAgent, Briefing } from './executive-briefing';
import { KnowledgeLoader } from './knowledge-loader';
import { AgentContext } from './agent-context';
import { AGENT_WORKFORCE } from './agent-workforce';
import { MorningOperations } from './morning-operations';
import { AfternoonOperations } from './afternoon-operations';
import { WeeklyOperations } from './weekly-operations';
import { ContentPipeline } from '../marketing/content-pipeline';
import { AdvertisingAutomation } from '../marketing/advertising-automation';
import { PartnershipPipeline } from '../sales/partnership-pipeline';
import { OnboardingFlow } from '../customer-success/onboarding-flow';
import { SupportAutomation } from '../customer-success/support-automation';
import { MONTHLY_TARGETS, REVENUE_STREAMS } from '../kpis/monthly-targets';
import { DailyKPIDashboard } from '../kpis/daily-dashboard';
import { createServerSupabaseClient } from '../supabase/serverClient';
import { AlertSystem } from '../alerts';

const WEEKLY_DAY_HANDLERS = [
  { day: 'sunday', run: (ops: WeeklyOperations) => ops.sundayAnalytics() },
  { day: 'monday', run: (ops: WeeklyOperations) => ops.mondayLeadership() },
  { day: 'tuesday', run: (ops: WeeklyOperations) => ops.tuesdayProduct() },
  { day: 'wednesday', run: (ops: WeeklyOperations) => ops.wednesdayContent() },
  { day: 'thursday', run: (ops: WeeklyOperations) => ops.thursdaySales() },
  { day: 'friday', run: (ops: WeeklyOperations) => ops.fridayCommunity() },
  { day: 'saturday', run: (ops: WeeklyOperations) => ops.saturdayMarketing() },
] as const;

export interface Action {
  id?: string;
  label: string;
  type?: string;
  payload?: any;
}

export interface AgentRequest {
  userId: string;
  businessId: string;
  intent: 'morning_briefing' | 'funding_help' | 'compliance_check' | 'sales_content' | 'general_coaching' | string;
  contentType?: string;
  data?: any;
  context?: any;
}

export interface AgentResponse {
  message: string;
  actions: Action[];
  data: any;
  metadata?: any;
}

export interface DailySummary {
  health: MorningBrief;
  opportunities: Opportunity[];
  compliance: ComplianceReport;
  briefing: Briefing;
  recommendations: string[];
  whatsappSummary: string;
}

export interface OperationsDailySummary {
  date: string;
  revenue: number;
  registrations: number;
  activeUsers: number;
  verifications: number;
  certificates: number;
  issues: any[];
  recommendations: any[];
  tasksRun?: number;
  // What each scheduled workforce task actually produced this run (e.g.
  // the marketing agent's real generated blog/social content) -- this
  // used to be computed into a local `results` array and then discarded,
  // with only its length (tasksRun) ever used. Now persisted so there's a
  // durable, queryable record of what was actually generated/run.
  taskResults?: Array<{ task: string; timeSlot: string; result: any }>;
}

export class AgentOrchestrator {
  private successAgent: EntrepreneurSuccessAgent;
  private growthAgent: GrowthAgent;
  private complianceAgent: ComplianceAgent;
  private salesAgent: SalesAgent;
  private briefingAgent: ExecutiveBriefingAgent;
  private knowledgeLoader: KnowledgeLoader;
  private contextManager: AgentContext;

  private workflowSchedule: Record<string, string[]> = {
    '08:00': ['analytics.generateDashboard', 'ceo.generateReport'],
    '09:00': ['marketing.createContent', 'content.generateArticles'],
    '10:00': ['customerSuccess.respondToSupport', 'compliance.runChecks'],
    '11:00': ['sales.prospect', 'partnerships.research'],
    '12:00': ['analytics.generateReport'],
    '14:00': ['ceo.reviewOperations'],
    '16:00': ['content.publish'],
    '17:00': ['ceo.prepareExecutiveReport'],
  };

  private supabase = createServerSupabaseClient();
  private alertSystem = new AlertSystem();

  private morningOps = new MorningOperations();
  private afternoonOps = new AfternoonOperations();
  private weeklyOps = new WeeklyOperations();
  private contentPipeline = new ContentPipeline();
  private advertisingAutomation = new AdvertisingAutomation();
  private partnershipPipeline = new PartnershipPipeline();
  private onboardingFlow = new OnboardingFlow();
  private supportAutomation = new SupportAutomation();
  private dailyKPIDashboard = new DailyKPIDashboard();

  constructor() {
    this.successAgent = new EntrepreneurSuccessAgent();
    this.growthAgent = new GrowthAgent();
    this.complianceAgent = new ComplianceAgent();
    this.salesAgent = new SalesAgent();
    this.briefingAgent = new ExecutiveBriefingAgent();
    this.knowledgeLoader = new KnowledgeLoader();
    this.contextManager = new AgentContext();
  }

  // triggeredBy defaults to 'admin' so the existing admin-click route
  // (backend/routes/agents.js's POST /agents/daily-operations) doesn't
  // need to change; the new scheduler (backend/server.js) passes
  // 'scheduler' explicitly.
  async runDailyOperations(triggeredBy: 'scheduler' | 'admin' = 'admin'): Promise<OperationsDailySummary | null> {
    // The scheduler (backend/server.js) re-fires this 30s after every
    // process boot, so a restart/redeploy later the same day used to
    // insert a second identical daily report and re-page the on-call
    // alert for the same already-seen issues. An admin manually
    // re-running it from Command Centre still should, so the skip only
    // applies to the automatic scheduler path.
    if (triggeredBy === 'scheduler' && (await this.hasLoggedToday('daily', null))) {
      console.log('[AgentOrchestrator] Daily operations already logged today -- skipping duplicate scheduled run.');
      return null;
    }

    const taskResults: Array<{ task: string; timeSlot: string; result: any }> = [];
    let tasksRunCount = 0;

    for (const [time, tasks] of Object.entries(this.workflowSchedule)) {
      for (const task of tasks) {
        const result = await this.executeWorkforceTask(task, time);
        if (result) taskResults.push({ task, timeSlot: time, result });
        tasksRunCount++;
      }
    }

    const ceoDash = await this.morningOps.ceoDashboard();
    const afternoonExec = await this.afternoonOps.executiveReport();
    const analytics = await this.morningOps.analyticsReport();

    // Report exactly what ceoDashboard()/analyticsReport() computed --
    // this used to discard ceoDash.newUsers/verificationRequests/
    // certificatesIssued behind an `|| <fabricated constant>` fallback
    // that fired even when ceoDash returned a real (if zero) value, and
    // activeUsers was a hardcoded 480 with no attempt to read anything
    // real at all.
    const summary: OperationsDailySummary = {
      date: new Date().toISOString(),
      revenue: ceoDash.revenue,
      registrations: ceoDash.newUsers,
      activeUsers: analytics.mostActiveUsers,
      verifications: ceoDash.verificationRequests,
      certificates: ceoDash.certificatesIssued,
      issues: afternoonExec.problems || [],
      recommendations: afternoonExec.recommendations || [],
      tasksRun: tasksRunCount,
      taskResults,
    };

    await this.logOperationsRun('daily', null, summary, summary.issues.length, triggeredBy);
    if (summary.issues.length > 0) {
      await this.alertSystem.sendAlert('high', `Daily operations report surfaced ${summary.issues.length} issue(s)`, { issues: summary.issues });
    }

    return summary;
  }

  // Runs today's themed weekly-workforce report (Monday: Leadership,
  // Tuesday: Product, ... Sunday: Analytics & Planning) -- see
  // weekly-operations.ts. WeeklyOperations previously sat unused
  // (instantiated in this class but never called), so none of its duties
  // had ever actually run.
  async runWeeklyOperations(triggeredBy: 'scheduler' | 'admin' = 'admin'): Promise<{ day: string; report: any } | null> {
    const handler = WEEKLY_DAY_HANDLERS[new Date().getDay()];

    if (triggeredBy === 'scheduler' && (await this.hasLoggedToday('weekly', handler.day))) {
      console.log(`[AgentOrchestrator] Weekly '${handler.day}' report already logged today -- skipping duplicate scheduled run.`);
      return null;
    }

    const report = await handler.run(this.weeklyOps);

    await this.logOperationsRun('weekly', handler.day, report, 0, triggeredBy);

    return { day: handler.day, report };
  }

  // Scoped to today (UTC) rather than the full history, since a restart
  // later the same calendar day is exactly the duplicate-run case this
  // guards against -- yesterday's (or last week's, for the same weekday
  // theme) report should never block today's real run.
  private async hasLoggedToday(runType: 'daily' | 'weekly', weeklyDay: string | null): Promise<boolean> {
    try {
      const todayStart = new Date();
      todayStart.setUTCHours(0, 0, 0, 0);

      let query = this.supabase
        .from('agent_operations_log')
        .select('id')
        .eq('run_type', runType)
        .gte('created_at', todayStart.toISOString());

      if (weeklyDay) {
        query = query.eq('weekly_day', weeklyDay);
      }

      const { data, error } = await query.limit(1);
      if (error) {
        console.warn('[AgentOrchestrator] Failed to check for an existing operations log entry:', error.message);
        return false;
      }
      return Boolean(data && data.length > 0);
    } catch (err) {
      console.warn('[AgentOrchestrator] Failed to check for an existing operations log entry:', (err as Error).message);
      return false;
    }
  }

  private async logOperationsRun(
    runType: 'daily' | 'weekly',
    weeklyDay: string | null,
    summary: any,
    issuesCount: number,
    triggeredBy: 'scheduler' | 'admin'
  ): Promise<void> {
    try {
      await this.supabase.from('agent_operations_log').insert({
        run_type: runType,
        weekly_day: weeklyDay,
        summary,
        issues_count: issuesCount,
        triggered_by: triggeredBy,
      });
    } catch (err) {
      console.warn('[AgentOrchestrator] Failed to persist operations log entry:', (err as Error).message);
    }
  }

  private async executeWorkforceTask(task: string, timeSlot: string): Promise<any> {
    const [agentName, action] = task.split('.');
    const agentDef = AGENT_WORKFORCE[agentName];
    if (!agentDef) {
      return { type: 'system', task, timeSlot, status: 'agent_not_found' };
    }

    try {
      if (agentName === 'ceo' && action === 'generateReport') {
        const data = await this.morningOps.ceoDashboard();
        return { type: 'revenue', value: data.revenue, data };
      } else if (agentName === 'ceo' && (action === 'reviewOperations' || action === 'prepareExecutiveReport')) {
        const report = await this.afternoonOps.executiveReport();
        return { type: 'executive_report', value: report.revenue, report };
      } else if (agentName === 'marketing' && action === 'createContent') {
        const content = await this.morningOps.marketingContent();
        return { type: 'content', content };
      } else if (agentName === 'customerSuccess' && action === 'respondToSupport') {
        const summary = await this.morningOps.customerSuccessOperations();
        return { type: 'verifications', value: summary.verification, summary };
      } else if (agentName === 'analytics') {
        const analytics = await this.morningOps.analyticsReport();
        return { type: 'growth', value: analytics.growth, type2: 'activeUsers', value2: analytics.mostActiveUsers, analytics };
      } else if (agentName === 'sales' && action === 'prospect') {
        // Real (honest) outreach numbers -- see morning-operations.ts:
        // no automated calling/outreach system exists, so this reports
        // zero rather than a fabricated prospect count.
        const outreach = await this.morningOps.salesOutreach();
        return { type: 'outreach', outreach };
      } else if (agentName === 'partnerships' && action === 'research') {
        // Real (honest) partnership pipeline numbers -- see
        // partnership-pipeline.ts: no real corporate-BD tracking exists
        // yet, so this reports zero rather than a fabricated meeting/
        // partnership count.
        const outreach = await this.partnershipPipeline.weeklyOutreach();
        return { type: 'partnerships', outreach };
      } else if (agentName === 'content' && action === 'publish') {
        const published = await this.afternoonOps.publishContent();
        return { type: 'publish', published };
      } else if (agentName === 'content' && action === 'generateArticles') {
        const content = await this.contentPipeline.generateWeeklyContent();
        return { type: 'content', content };
      } else {
        // No real implementation exists for this workforce task yet --
        // previously this claimed status: 'completed' for every task not
        // explicitly handled above, regardless of whether anything ran.
        return { type: 'task_execution', agent: agentName, action, timeSlot, status: 'not_implemented' };
      }
    } catch (e) {
      return { type: 'issue', task, timeSlot, error: (e as Error).message };
    }
  }

  // Single entry point for all structured agent requests
  async processRequest(request: AgentRequest): Promise<AgentResponse> {
    const userContext = await this.contextManager.getContext(request.userId || request.businessId);
    request.context = userContext;

    const agents = this.routeRequest(request);
    const responses = await Promise.all(
      agents.map(agentId => this.runAgent(agentId, request))
    );

    await this.contextManager.updateContext(request.userId || request.businessId, { intent: request.intent });

    return this.consolidateResponses(responses, request);
  }

  private routeRequest(request: AgentRequest): string[] {
    switch (request.intent) {
      case 'morning_briefing':
        return ['briefing-agent', 'success-agent'];
      case 'funding_help':
        return ['growth-agent', 'compliance-agent'];
      case 'compliance_check':
        return ['compliance-agent'];
      case 'sales_content':
        return ['sales-agent', 'success-agent'];
      case 'general_coaching':
        return ['success-agent', 'growth-agent'];
      default:
        return ['success-agent'];
    }
  }

  private async runAgent(agentId: string, request: AgentRequest): Promise<AgentResponse> {
    const businessId = request.businessId || request.userId || 'biz-001';
    
    try {
      const knowledge = await this.knowledgeLoader.loadAgentKnowledge(agentId);

      switch (agentId) {
        case 'briefing-agent': {
          const briefing = await this.briefingAgent.generateBriefing(businessId);
          return {
            message: briefing.highlights.join('\n'),
            actions: briefing.actionItems.map(item => ({ label: item })),
            data: { briefing, metrics: knowledge.files.metrics },
          };
        }

        case 'growth-agent': {
          const opportunities = await this.growthAgent.scanOpportunities(businessId);
          return {
            message: `Scanned ${opportunities.length} funding and growth opportunities.`,
            actions: opportunities.map(o => ({ label: `${o.action}: ${o.name}`, type: o.type, payload: { link: o.link } })),
            data: { opportunities, fundingKnowledge: knowledge.files.funding },
          };
        }

        case 'compliance-agent': {
          const report = await this.complianceAgent.dailyComplianceCheck(businessId);
          return {
            message: report.summary,
            actions: report.issues.map(i => ({ label: i.action || `Review ${i.item}` })),
            data: { report, requirements: knowledge.files.requirements },
          };
        }

        case 'sales-agent': {
          const type = request.contentType || 'facebook_post';
          const content = await this.salesAgent.generateSalesContent(businessId, type, request.data || {});
          return {
            message: content,
            actions: [{ label: 'Copy to WhatsApp' }, { label: 'Publish to Facebook' }],
            data: { content, templates: knowledge.files.templates },
          };
        }

        case 'success-agent':
        default: {
          const brief = await this.successAgent.dailyMorningBrief(businessId);
          return {
            message: brief.recommendation,
            actions: brief.actions.map(a => ({ label: a })),
            data: { brief, coaching: knowledge.files.coaching },
          };
        }
      }
    } catch (error) {
      console.warn(`[AgentOrchestrator] Error executing ${agentId}:`, error);
      // Report the failure honestly rather than a fabricated success
      // message -- this used to tell the user the agent "completed
      // operational check, active standby status maintained" when it had
      // actually thrown an error and returned nothing real.
      return {
        message: `The ${agentId.replace('-', ' ')} couldn't complete this request right now. Please try again.`,
        actions: [{ label: 'Retry' }],
        data: { status: 'error', agentId, error: error instanceof Error ? error.message : String(error) },
      };
    }
  }

  private consolidateResponses(responses: AgentResponse[], _request: AgentRequest): AgentResponse {
    const consolidated: AgentResponse = {
      message: '',
      actions: [],
      data: {},
      metadata: { timestamp: new Date().toISOString() },
    };

    for (const response of responses) {
      if (response.message) {
        consolidated.message = consolidated.message 
          ? `${consolidated.message}\n\n${response.message}`
          : response.message;
      }
      if (response.actions) {
        consolidated.actions.push(...response.actions);
      }
      consolidated.data = { ...consolidated.data, ...response.data };
    }

    consolidated.actions = this.deduplicateActions(consolidated.actions).slice(0, 5);
    return consolidated;
  }

  private deduplicateActions(actions: Action[]): Action[] {
    const seen = new Set<string>();
    return actions.filter(action => {
      const key = action.id || action.label;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  // Daily orchestration (Preserved)
  async dailyOrchestration(businessId: string): Promise<DailySummary> {
    const [health, opportunities, compliance, briefing] = await Promise.all([
      this.successAgent.dailyMorningBrief(businessId),
      this.growthAgent.scanOpportunities(businessId),
      this.complianceAgent.dailyComplianceCheck(businessId),
      this.briefingAgent.generateBriefing(businessId),
    ]);

    return {
      health,
      opportunities,
      compliance,
      briefing,
      recommendations: this.generateConsolidatedRecommendations(health, opportunities, compliance),
      whatsappSummary: this.generateWhatsAppSummary(health, opportunities, compliance),
    };
  }

  private generateConsolidatedRecommendations(health: MorningBrief, opportunities: Opportunity[], compliance: ComplianceReport): string[] {
    const recs: string[] = [];

    if (!compliance.allCompliant && compliance.issues.length > 0) {
      recs.push(`Compliance Action: ${compliance.issues[0].item} - ${compliance.issues[0].action || 'Resolve issue'}`);
    }

    if (opportunities.length > 0) {
      recs.push(`Growth Opportunity: Apply for ${opportunities[0].name} (${opportunities[0].provider})`);
    }

    recs.push(health.recommendation);

    return recs;
  }

  private generateWhatsAppSummary(health: MorningBrief, opportunities: Opportunity[], compliance: ComplianceReport): string {
    let summary = '🌅 Good morning!\n\n';
    
    summary += `📊 Business Health: ${health.health.score}/100\n`;
    summary += `📈 Change: ${health.health.change > 0 ? '+' : ''}${health.health.change}%\n\n`;
    
    summary += `✅ Compliance: ${compliance.allCompliant ? 'All good' : `${compliance.issues.length} item(s) need attention`}\n\n`;
    
    if (opportunities.length > 0) {
      summary += `🚀 ${opportunities.length} opportunities available today:\n`;
      opportunities.slice(0, 3).forEach((o, i) => {
        summary += `   ${i+1}. ${o.name}\n`;
      });
      summary += `\n`;
    }
    
    summary += `💡 ${health.recommendation}`;
    
    return summary;
  }

  // Getters for individual agent access
  getSuccessAgent() { return this.successAgent; }
  getGrowthAgent() { return this.growthAgent; }
  getComplianceAgent() { return this.complianceAgent; }
  getSalesAgent() { return this.salesAgent; }
  getBriefingAgent() { return this.briefingAgent; }
  getKnowledgeLoader() { return this.knowledgeLoader; }
  getContextManager() { return this.contextManager; }
  getMorningOps() { return this.morningOps; }
  getAfternoonOps() { return this.afternoonOps; }
  getWeeklyOps() { return this.weeklyOps; }
  getContentPipeline() { return this.contentPipeline; }
  getAdvertisingAutomation() { return this.advertisingAutomation; }
  getPartnershipPipeline() { return this.partnershipPipeline; }
  getOnboardingFlow() { return this.onboardingFlow; }
  getSupportAutomation() { return this.supportAutomation; }
  getDailyKPIDashboard() { return this.dailyKPIDashboard; }
  getMonthlyTargets() { return MONTHLY_TARGETS; }
  getRevenueStreams() { return REVENUE_STREAMS; }
}
