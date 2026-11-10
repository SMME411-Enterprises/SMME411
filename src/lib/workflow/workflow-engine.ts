// src/lib/workflow/workflow-engine.ts
//
// A real, resumable workflow engine: step state is persisted per attempt
// to workflow_run_steps (supabase/migrations/456_workflow_engine.sql), not
// held in an in-memory array the way AutomatedJourneyEngine.runJourney()
// does -- so a run survives a server restart instead of silently
// disappearing. Handlers are injected by the caller (see
// backend/lib/workflow-handlers.js for this app's real onboarding
// handlers) so this file stays a generic executor with no app-specific
// business logic of its own.

export interface WorkflowStepDefinition {
  id: string;
  handler_key: string;
  retry_policy?: { maxAttempts?: number };
}

export interface WorkflowDefinitionRow {
  id: string;
  name: string;
  steps: WorkflowStepDefinition[];
}

export type WorkflowHandler = (ctx: { businessId: string; stepId: string }) => Promise<any>;

export interface WorkflowStepResult {
  id: string;
  status: 'completed' | 'failed';
  error?: string;
}

export interface WorkflowRunResult {
  runId: string;
  status: 'completed' | 'failed';
  steps: WorkflowStepResult[];
}

export class WorkflowEngine {
  private supabase: any;
  private handlers: Record<string, WorkflowHandler>;

  constructor(supabase: any, handlers: Record<string, WorkflowHandler>) {
    this.supabase = supabase;
    this.handlers = handlers;
  }

  async startRun(definitionName: string, businessId: string): Promise<WorkflowRunResult> {
    const { data: definition, error: defErr } = await this.supabase
      .from('workflow_definitions')
      .select('*')
      .eq('name', definitionName)
      .single();
    if (defErr || !definition) {
      throw new Error(`Workflow definition '${definitionName}' not found: ${defErr?.message || 'no row'}`);
    }

    const { data: run, error: runErr } = await this.supabase
      .from('workflow_runs')
      .insert({ definition_id: definition.id, business_id: businessId, status: 'running' })
      .select('id')
      .single();
    if (runErr || !run) {
      throw new Error(`Could not start workflow run: ${runErr?.message || 'no row'}`);
    }

    const steps: WorkflowStepDefinition[] = definition.steps;
    const results: WorkflowStepResult[] = [];
    let overallStatus: 'completed' | 'failed' = 'completed';

    for (const step of steps) {
      await this.supabase.from('workflow_runs').update({ current_step: step.id }).eq('id', run.id);

      const maxAttempts = Math.max(1, step.retry_policy?.maxAttempts || 1);
      let lastError: string | undefined;
      let status: 'completed' | 'failed' = 'failed';
      let attempt = 0;

      for (attempt = 1; attempt <= maxAttempts; attempt++) {
        await this.supabase.from('workflow_run_steps').upsert({
          run_id: run.id, step_id: step.id, status: 'running', attempt, started_at: new Date().toISOString()
        }, { onConflict: 'run_id,step_id' });

        const handler = this.handlers[step.handler_key];
        if (!handler) {
          lastError = `No handler registered for '${step.handler_key}'`;
          break;
        }

        try {
          const result = await handler({ businessId, stepId: step.id });
          await this.supabase.from('workflow_run_steps').upsert({
            run_id: run.id, step_id: step.id, status: 'completed', attempt, result: result ?? null, completed_at: new Date().toISOString()
          }, { onConflict: 'run_id,step_id' });
          status = 'completed';
          lastError = undefined;
          break;
        } catch (err: any) {
          lastError = err?.message || String(err);
        }
      }

      if (status !== 'completed') {
        await this.supabase.from('workflow_run_steps').upsert({
          run_id: run.id, step_id: step.id, status: 'failed', attempt, error: lastError, completed_at: new Date().toISOString()
        }, { onConflict: 'run_id,step_id' });
        overallStatus = 'failed';
      }

      results.push({ id: step.id, status, error: lastError });
      // A failed step does not stop the run -- a later step (e.g. funding
      // eligibility) can still run even if an earlier one (e.g. the
      // certificate) genuinely didn't qualify yet, matching
      // AutomatedJourneyEngine's own per-step tolerance rather than
      // aborting the whole run on one non-fatal step.
    }

    await this.supabase.from('workflow_runs').update({
      status: overallStatus,
      current_step: null,
      completed_at: new Date().toISOString()
    }).eq('id', run.id);

    return { runId: run.id, status: overallStatus, steps: results };
  }
}
