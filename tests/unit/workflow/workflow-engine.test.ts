// tests/unit/workflow/workflow-engine.test.ts
//
// src/lib/workflow/workflow-engine.ts replaces AutomatedJourneyEngine.
// runJourney()'s hardcoded 10-step method (dead in production, state held
// only in an in-memory array) with a real executor whose definition and
// per-step state are persisted. These tests lock in: steps run in order,
// per-step status is written to workflow_run_steps, a failed step doesn't
// abort the run, and retries are attempted per the step's retry_policy.
import { WorkflowEngine } from '../../../src/lib/workflow/workflow-engine';

function makeMockSupabase(definitionSteps: any[]) {
  const runs: any[] = [];
  const steps: any[] = [];

  const supabase = {
    from: (table: string) => {
      if (table === 'workflow_definitions') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({ data: { id: 'def-1', name: 'onboarding_completion', steps: definitionSteps }, error: null })
            })
          })
        };
      }
      if (table === 'workflow_runs') {
        return {
          insert: (row: any) => ({
            select: () => ({
              single: async () => {
                const run = { id: `run-${runs.length + 1}`, ...row };
                runs.push(run);
                return { data: { id: run.id }, error: null };
              }
            })
          }),
          update: (fields: any) => ({
            eq: async (_col: string, id: string) => {
              const run = runs.find((r) => r.id === id);
              if (run) Object.assign(run, fields);
              return { data: null, error: null };
            }
          })
        };
      }
      if (table === 'workflow_run_steps') {
        return {
          upsert: async (row: any) => {
            steps.push(row);
            return { data: null, error: null };
          }
        };
      }
      throw new Error(`Unexpected table in test mock: ${table}`);
    }
  };

  return { supabase, runs, steps };
}

describe('WorkflowEngine.startRun', () => {
  test('runs steps in order and records a completed run when every step succeeds', async () => {
    const { supabase, runs, steps } = makeMockSupabase([
      { id: 'step_a', handler_key: 'handlerA' },
      { id: 'step_b', handler_key: 'handlerB' }
    ]);
    const order: string[] = [];
    const engine = new WorkflowEngine(supabase, {
      handlerA: async () => { order.push('a'); return { ok: true }; },
      handlerB: async () => { order.push('b'); return { ok: true }; }
    });

    const result = await engine.startRun('onboarding_completion', 'biz-1');

    expect(order).toEqual(['a', 'b']);
    expect(result.status).toBe('completed');
    expect(result.steps.map((s) => s.status)).toEqual(['completed', 'completed']);
    expect(runs[0].status).toBe('completed');
    expect(steps.filter((s) => s.status === 'completed')).toHaveLength(2);
  });

  test('a failed step is recorded but does not stop later steps from running', async () => {
    const { supabase, runs } = makeMockSupabase([
      { id: 'step_a', handler_key: 'handlerA' },
      { id: 'step_b', handler_key: 'handlerB' }
    ]);
    const order: string[] = [];
    const engine = new WorkflowEngine(supabase, {
      handlerA: async () => { throw new Error('not eligible yet'); },
      handlerB: async () => { order.push('b'); return { ok: true }; }
    });

    const result = await engine.startRun('onboarding_completion', 'biz-2');

    expect(order).toEqual(['b']);
    expect(result.status).toBe('failed');
    expect(result.steps[0]).toMatchObject({ id: 'step_a', status: 'failed', error: 'not eligible yet' });
    expect(result.steps[1]).toMatchObject({ id: 'step_b', status: 'completed' });
    expect(runs[0].status).toBe('failed');
  });

  test('retries a step up to its retry_policy.maxAttempts before giving up', async () => {
    const { supabase } = makeMockSupabase([
      { id: 'step_a', handler_key: 'handlerA', retry_policy: { maxAttempts: 3 } }
    ]);
    let calls = 0;
    const engine = new WorkflowEngine(supabase, {
      handlerA: async () => {
        calls += 1;
        if (calls < 3) throw new Error('transient');
        return { ok: true };
      }
    });

    const result = await engine.startRun('onboarding_completion', 'biz-3');

    expect(calls).toBe(3);
    expect(result.status).toBe('completed');
    expect(result.steps[0].status).toBe('completed');
  });
});
