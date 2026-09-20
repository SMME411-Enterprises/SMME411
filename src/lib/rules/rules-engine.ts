// src/lib/rules/rules-engine.ts
import { createSupabaseClient } from '../supabase/safeCreateClient';

export interface BusinessRule {
  id: string;
  rulesetId: string;
  name: string;
  conditions: RuleCondition[];
  actions: RuleAction[];
  priority: number;
}

export interface RuleCondition {
  field: string;
  operator: 'equals' | 'greater_than' | 'less_than' | 'contains' | 'in';
  value: any;
}

export interface RuleAction {
  type: 'set_value' | 'multiply_value' | 'trigger_alert' | 'flag_risk';
  field: string;
  value: any;
}

export class RulesEngine {
  private supabase: any;

  constructor() {
    const supabaseUrl = process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder';
    this.supabase = createSupabaseClient(supabaseUrl, supabaseKey);
  }

  // Evaluate rules (supports both legacy ruleset evaluation and new event-driven database evaluation)
  async evaluateRules(
    businessIdOrRulesetId: string,
    factsOrEvent?: any,
    eventData?: any
  ): Promise<any> {
    // Determine if we should run the legacy ruleset evaluation
    if (factsOrEvent && typeof factsOrEvent === 'object' && !Array.isArray(factsOrEvent)) {
      // Legacy Ruleset Evaluation
      const rulesetId = businessIdOrRulesetId;
      const facts = factsOrEvent;
      const rules = await this.getRulesForRuleset(rulesetId);
      console.log(`👁️ [Rules Engine] Evaluating ${rules.length} rules for ruleset "${rulesetId}"`);
      
      const sortedRules = [...rules].sort((a, b) => b.priority - a.priority);
      const results = { ...facts };

      for (const rule of sortedRules) {
        const isMatch = this.evaluateRule(rule, results);
        if (isMatch) {
          console.log(`✅ Rule match! Executing actions for rule "${rule.name}"`);
          for (const action of rule.actions) {
            this.executeRuleAction(action, results);
          }
        }
      }
      return results;
    }

    // New Database/Event-driven Rules Evaluation
    const businessId = businessIdOrRulesetId;
    const event = factsOrEvent || 'DEFAULT_EVENT';
    console.log(`⚡ [Rules Engine] Evaluating rules for business ${businessId} on event ${event}`);

    const activeRules = await this.getActiveRulesForEvent(event);
    const businessContext = await this.getBusinessContext(businessId, eventData);
    const results: any[] = [];

    for (const rule of activeRules) {
      const isMatch = this.evaluateRuleConditions(rule.conditions, businessContext);
      if (isMatch) {
        console.log(`🎯 Rule matched: "${rule.name}"`);
        const actionResult = await this.executeRuleActions(rule, businessId, businessContext);
        results.push({
          ruleId: rule.id,
          name: rule.name,
          actionsExecuted: actionResult,
          success: true
        });

        // Audit log
        await this.logRuleExecution(rule.id, businessId, rule.conditions, actionResult);
      }
    }

    return results;
  }

  private async getActiveRulesForEvent(event: string): Promise<any[]> {
    try {
      const { data, error } = await this.supabase
        .from('business_rules')
        .select('*')
        .eq('is_active', true);
      
      if (!error && data && data.length > 0) {
        return data;
      }
    } catch {}

    // Return fallback rules for events
    return [
      {
        id: 'rule_verification_completion',
        name: 'Auto-Trigger Gold Status on verification',
        conditions: [{ field: 'cipc_verified', operator: 'equals', value: true }],
        actions: [{ type: 'set_value', field: 'trustLevel', value: 'GOLD' }],
        priority: 100
      }
    ];
  }

  private async getBusinessContext(businessId: string, eventData: any): Promise<Record<string, any>> {
    const context = {
      businessId,
      cipc_verified: true,
      sars_active: true,
      trustScore: 680,
      ...eventData
    };

    try {
      const { data } = await this.supabase
        .from('businesses')
        .select('*, business_trust_scores(*)')
        .eq('id', businessId)
        .single();
      
      if (data) {
        const score = data.business_trust_scores?.[0]?.overall_score || 680;
        return {
          ...context,
          ...data,
          trustScore: score
        };
      }
    } catch {}

    return context;
  }

  private evaluateRuleConditions(conditions: any[], context: Record<string, any>): boolean {
    if (!conditions || conditions.length === 0) return true;
    return conditions.every(condition => {
      const factValue = context[condition.field];
      switch (condition.operator) {
        case 'equals':
          return factValue === condition.value;
        case 'greater_than':
          return Number(factValue) > Number(condition.value);
        case 'less_than':
          return Number(factValue) < Number(condition.value);
        case 'contains':
          return typeof factValue === 'string' && factValue.includes(condition.value);
        case 'in':
          return Array.isArray(condition.value) && condition.value.includes(factValue);
        default:
          return false;
      }
    });
  }

  private async executeRuleActions(rule: any, businessId: string, context: Record<string, any>): Promise<any[]> {
    const executedActions: any[] = [];
    if (!rule.actions) return executedActions;

    for (const action of rule.actions) {
      console.log(`⚡ [Rules Engine] Performing rule action: ${action.type} for business ${businessId}`);
      try {
        switch (action.type) {
          case 'set_value':
            context[action.field] = action.value;
            break;
          case 'multiply_value':
            context[action.field] = (Number(context[action.field]) || 0) * Number(action.value);
            break;
          case 'trigger_alert':
            await this.supabase
              .from('notifications')
              .insert({
                business_id: businessId,
                title: 'Rules Engine Alert',
                message: action.value,
                type: 'alert',
                read: false,
                created_at: new Date()
              });
            break;
          case 'flag_risk':
            context.isHighRisk = true;
            break;
        }
        executedActions.push({ action, success: true });
      } catch (err: any) {
        executedActions.push({ action, success: false, error: err.message });
      }
    }

    return executedActions;
  }

  private async logRuleExecution(ruleId: string, businessId: string, conditions: any, actions: any): Promise<void> {
    try {
      await this.supabase
        .from('rule_audit_log')
        .insert({
          rule_id: ruleId,
          business_id: businessId,
          conditions_met: conditions,
          actions_executed: actions,
          triggered_at: new Date()
        });
    } catch {}
  }

  private evaluateRule(rule: BusinessRule, facts: Record<string, any>): boolean {
    // All conditions must pass (AND)
    return rule.conditions.every(condition => {
      const factValue = facts[condition.field];
      
      switch (condition.operator) {
        case 'equals':
          return factValue === condition.value;
        case 'greater_than':
          return Number(factValue) > Number(condition.value);
        case 'less_than':
          return Number(factValue) < Number(condition.value);
        case 'contains':
          return typeof factValue === 'string' && factValue.includes(condition.value);
        case 'in':
          return Array.isArray(condition.value) && condition.value.includes(factValue);
        default:
          return false;
      }
    });
  }

  private executeRuleAction(action: RuleAction, facts: Record<string, any>): void {
    switch (action.type) {
      case 'set_value':
        facts[action.field] = action.value;
        break;
      case 'multiply_value':
        facts[action.field] = (Number(facts[action.field]) || 0) * Number(action.value);
        break;
      case 'trigger_alert':
        if (!facts.alerts) facts.alerts = [];
        facts.alerts.push({
          level: 'warning',
          message: action.value,
          timestamp: new Date()
        });
        break;
      case 'flag_risk':
        facts.isHighRisk = true;
        if (!facts.riskFactors) facts.riskFactors = [];
        facts.riskFactors.push(action.value);
        break;
      default:
        console.warn(`Unknown rule action type: ${action.type}`);
    }
  }

  // --- DB Operations & Fallback Definitions ---

  private async getRulesForRuleset(rulesetId: string): Promise<BusinessRule[]> {
    try {
      const { data, error } = await this.supabase
        .from('business_rules')
        .select('*')
        .eq('ruleset_id', rulesetId);
      
      if (error || !data || data.length === 0) {
        return this.getFallbackRules(rulesetId);
      }

      return data.map((row: any) => ({
        id: row.id,
        rulesetId: row.ruleset_id,
        name: row.name,
        conditions: row.conditions || [],
        actions: row.actions || [],
        priority: row.priority || 0
      }));
    } catch {
      return this.getFallbackRules(rulesetId);
    }
  }

  private getFallbackRules(rulesetId: string): BusinessRule[] {
    switch (rulesetId) {
      case 'alternative_credit':
        return [
          {
            id: 'rule_kyc_verification',
            rulesetId: 'alternative_credit',
            name: 'Check Basic Compliance & KYC',
            conditions: [
              { field: 'cipc_verified', operator: 'equals', value: false }
            ],
            actions: [
              { type: 'multiply_value', field: 'baseScore', value: 0.6 },
              { type: 'flag_risk', field: 'kyc_unverified', value: 'CIPC Registration unverified by SEDA audit' }
            ],
            priority: 100
          },
          {
            id: 'rule_sars_compliance',
            rulesetId: 'alternative_credit',
            name: 'Tax Clearance Bonus Points',
            conditions: [
              { field: 'sars_active', operator: 'equals', value: true }
            ],
            actions: [
              { type: 'set_value', field: 'complianceBonus', value: 50 },
              { type: 'multiply_value', field: 'baseScore', value: 1.15 }
            ],
            priority: 90
          },
          {
            id: 'rule_high_daily_ledgers',
            rulesetId: 'alternative_credit',
            name: 'Ledger consistency acceleration',
            conditions: [
              { field: 'weekly_ledgers', operator: 'greater_than', value: 4 }
            ],
            actions: [
              { type: 'multiply_value', field: 'baseScore', value: 1.2 }
            ],
            priority: 80
          },
          {
            id: 'rule_extreme_debt',
            rulesetId: 'alternative_credit',
            name: 'Debt-to-turnover ceiling check',
            conditions: [
              { field: 'debt_to_turnover', operator: 'greater_than', value: 0.8 }
            ],
            actions: [
              { type: 'set_value', field: 'baseScore', value: 300 },
              { type: 'trigger_alert', field: 'debt_alert', value: 'SMME debt exposure exceeds 80% of aggregate monthly ledger intake' }
            ],
            priority: 110
          }
        ];

      case 'pricing_optim':
        return [
          {
            id: 'rule_high_demand',
            rulesetId: 'pricing_optim',
            name: 'Peak Hour Township Demand',
            conditions: [
              { field: 'localDemandIndex', operator: 'greater_than', value: 1.4 }
            ],
            actions: [
              { type: 'multiply_value', field: 'multiplier', value: 1.15 }
            ],
            priority: 10
          },
          {
            id: 'rule_loyalty_member',
            rulesetId: 'pricing_optim',
            name: 'Registered Cooperatives discount',
            conditions: [
              { field: 'is_coop_member', operator: 'equals', value: true }
            ],
            actions: [
              { type: 'multiply_value', field: 'multiplier', value: 0.92 }
            ],
            priority: 5
          }
        ];

      default:
        return [];
    }
  }
}
export const rulesEngine = new RulesEngine();
