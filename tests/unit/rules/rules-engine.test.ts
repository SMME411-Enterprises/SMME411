// tests/unit/rules/rules-engine.test.ts
//
// src/lib/rules/rules-engine.ts is the real condition matcher + action
// dispatcher over business_rules (previously nonexistent -- a migration
// comment falsely claimed it did). These tests lock in: AND/OR condition
// matching against a real business record shape, and real action
// dispatch (business_events insert, businesses field update) only when a
// rule's conditions actually match.
import { RulesEngine, evaluateConditionGroup } from '../../../src/lib/rules/rules-engine';

describe('evaluateConditionGroup', () => {
  test('AND requires every condition to match', () => {
    const record = { trust_score: 720, cipc_active: true };
    expect(evaluateConditionGroup(record, {
      logic: 'AND',
      conditions: [
        { field: 'trust_score', operator: 'gte', value: 700 },
        { field: 'cipc_active', operator: 'eq', value: true }
      ]
    })).toBe(true);

    expect(evaluateConditionGroup(record, {
      logic: 'AND',
      conditions: [
        { field: 'trust_score', operator: 'gte', value: 700 },
        { field: 'cipc_active', operator: 'eq', value: false }
      ]
    })).toBe(false);
  });

  test('OR requires only one condition to match', () => {
    const record = { trust_score: 300, sars_active: true };
    expect(evaluateConditionGroup(record, {
      logic: 'OR',
      conditions: [
        { field: 'trust_score', operator: 'gte', value: 700 },
        { field: 'sars_active', operator: 'eq', value: true }
      ]
    })).toBe(true);
  });

  test('an empty condition list never matches', () => {
    expect(evaluateConditionGroup({ trust_score: 900 }, { logic: 'AND', conditions: [] })).toBe(false);
  });
});

function makeMockSupabase() {
  const inserted: any[] = [];
  const updated: any[] = [];
  const rules = [
    {
      id: 'rule-1',
      ruleset_id: 'trust_score_updates',
      name: 'Funding-ready threshold reached',
      conditions: { logic: 'AND', conditions: [{ field: 'trust_score', operator: 'gte', value: 700 }] },
      actions: [{ type: 'record_event', event_name: 'Funding-Ready Threshold Reached', event_category: 'trust_score' }],
      priority: 10
    },
    {
      id: 'rule-2',
      ruleset_id: 'trust_score_updates',
      name: 'Flag high-risk business',
      conditions: { logic: 'AND', conditions: [{ field: 'trust_score', operator: 'lt', value: 100 }] },
      actions: [{ type: 'flag_business', field: 'high_risk', value: true }],
      priority: 5
    }
  ];

  const supabase = {
    from: (table: string) => {
      if (table === 'business_rules') {
        return {
          select: () => ({
            order: () => ({
              eq: async (_field: string, value: string) => ({
                data: rules.filter((r) => r.ruleset_id === value),
                error: null
              })
            })
          })
        };
      }
      if (table === 'business_events') {
        return {
          insert: async (row: any) => {
            inserted.push(row);
            return { error: null };
          }
        };
      }
      if (table === 'businesses') {
        return {
          update: (fields: any) => ({
            eq: async () => {
              updated.push(fields);
              return { error: null };
            }
          })
        };
      }
      throw new Error(`Unexpected table in test mock: ${table}`);
    }
  };

  return { supabase, inserted, updated };
}

describe('RulesEngine.evaluateRules', () => {
  test('dispatches record_event only for a matching rule, not a non-matching one', async () => {
    const { supabase, inserted, updated } = makeMockSupabase();
    const engine = new RulesEngine(supabase);

    const results = await engine.evaluateRules({ id: 'biz-1', trust_score: 720 }, 'trust_score_updates');

    const fundingRule = results.find((r) => r.ruleId === 'rule-1');
    const flagRule = results.find((r) => r.ruleId === 'rule-2');

    expect(fundingRule?.matched).toBe(true);
    expect(fundingRule?.actionsRun).toEqual(['record_event']);
    expect(flagRule?.matched).toBe(false);

    expect(inserted).toHaveLength(1);
    expect(inserted[0].business_id).toBe('biz-1');
    expect(inserted[0].event_name).toBe('Funding-Ready Threshold Reached');
    expect(updated).toHaveLength(0);
  });

  test('dispatches flag_business when the low-score rule matches', async () => {
    const { supabase, inserted, updated } = makeMockSupabase();
    const engine = new RulesEngine(supabase);

    const results = await engine.evaluateRules({ id: 'biz-2', trust_score: 50 }, 'trust_score_updates');

    const flagRule = results.find((r) => r.ruleId === 'rule-2');
    expect(flagRule?.matched).toBe(true);
    expect(flagRule?.actionsRun).toEqual(['flag_business']);
    expect(updated).toEqual([{ high_risk: true }]);
    expect(inserted).toHaveLength(0);
  });
});
