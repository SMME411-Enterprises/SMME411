// src/lib/rules/rules-engine.ts
//
// supabase/migrations/103_rules_db.sql defines a real business_rules
// table (ruleset_id, conditions JSONB, actions JSONB, priority) with RLS
// correctly locked to service-role only -- but this file, the one that's
// supposed to read/evaluate it, had never existed. A migration comment
// elsewhere once falsely claimed it did (corrected separately). This is
// the real condition matcher + action dispatcher over that table.

export type ConditionOperator = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'includes';

export interface RuleCondition {
  field: string;
  operator: ConditionOperator;
  value: any;
}

export interface RuleConditionGroup {
  logic: 'AND' | 'OR';
  conditions: RuleCondition[];
}

export type RuleAction =
  | { type: 'record_event'; event_name: string; event_category: string }
  | { type: 'flag_business'; field: string; value: any };

export interface BusinessRuleRow {
  id: string;
  ruleset_id: string;
  name: string;
  conditions: RuleConditionGroup;
  actions: RuleAction[];
  priority: number;
}

export interface RuleEvaluationResult {
  ruleId: string;
  ruleName: string;
  matched: boolean;
  actionsRun: string[];
  error?: string;
}

function evaluateCondition(record: Record<string, any>, condition: RuleCondition): boolean {
  const actual = record[condition.field];
  switch (condition.operator) {
    case 'eq': return actual === condition.value;
    case 'neq': return actual !== condition.value;
    case 'gt': return Number(actual) > Number(condition.value);
    case 'gte': return Number(actual) >= Number(condition.value);
    case 'lt': return Number(actual) < Number(condition.value);
    case 'lte': return Number(actual) <= Number(condition.value);
    case 'includes': return Array.isArray(actual) && actual.includes(condition.value);
    default: return false;
  }
}

export function evaluateConditionGroup(record: Record<string, any>, group: RuleConditionGroup): boolean {
  if (!group || !Array.isArray(group.conditions) || group.conditions.length === 0) return false;
  if (group.logic === 'OR') {
    return group.conditions.some((c) => evaluateCondition(record, c));
  }
  // Default AND
  return group.conditions.every((c) => evaluateCondition(record, c));
}

export class RulesEngine {
  private supabase: any;

  constructor(supabase: any) {
    this.supabase = supabase;
  }

  async listRules(rulesetId?: string): Promise<BusinessRuleRow[]> {
    let query = this.supabase.from('business_rules').select('*').order('priority', { ascending: false });
    if (rulesetId) query = query.eq('ruleset_id', rulesetId);
    const { data, error } = await query;
    if (error) throw new Error(`Could not list rules: ${error.message}`);
    return data || [];
  }

  // Runs every rule in a ruleset against a real business record, in
  // priority order, dispatching each matched rule's real actions. A
  // single rule's action failure never stops the rest of the ruleset --
  // each is isolated and reported, matching the same defensive pattern
  // backend/lib/business-graph.js uses for its own best-effort writes.
  async evaluateRules(businessRecord: Record<string, any>, rulesetId = 'trust_score_updates'): Promise<RuleEvaluationResult[]> {
    const rules = await this.listRules(rulesetId);
    const results: RuleEvaluationResult[] = [];

    for (const rule of rules) {
      const matched = evaluateConditionGroup(businessRecord, rule.conditions);
      if (!matched) {
        results.push({ ruleId: rule.id, ruleName: rule.name, matched: false, actionsRun: [] });
        continue;
      }

      const actionsRun: string[] = [];
      let error: string | undefined;
      try {
        for (const action of rule.actions || []) {
          await this.runAction(businessRecord.id, action);
          actionsRun.push(action.type);
        }
      } catch (err: any) {
        error = err?.message || String(err);
      }

      results.push({ ruleId: rule.id, ruleName: rule.name, matched: true, actionsRun, error });
    }

    return results;
  }

  private async runAction(businessId: string, action: RuleAction): Promise<void> {
    switch (action.type) {
      case 'record_event': {
        const { error } = await this.supabase.from('business_events').insert({
          business_id: businessId,
          event_name: action.event_name,
          event_category: action.event_category,
          event_data: {},
          source: 'system',
          importance_score: 10,
          is_noteworthy: true,
          occurred_at: new Date().toISOString()
        });
        if (error) throw new Error(`record_event failed: ${error.message}`);
        return;
      }
      case 'flag_business': {
        const { error } = await this.supabase
          .from('businesses')
          .update({ [action.field]: action.value })
          .eq('id', businessId);
        if (error) throw new Error(`flag_business failed: ${error.message}`);
        return;
      }
      default:
        throw new Error(`Unknown action type: ${(action as any).type}`);
    }
  }
}
