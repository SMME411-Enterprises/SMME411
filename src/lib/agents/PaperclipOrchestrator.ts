// src/lib/agents/PaperclipOrchestrator.ts

import { DirectAgentExecutor } from './DirectAgentExecutor';
import { supabase } from '../db/supabase';

export class PaperclipOrchestrator {
  private isConnected: boolean = false;
  private actions: Record<string, Function> = {};
  private directExecutor: DirectAgentExecutor;
  
  constructor() {
    this.directExecutor = new DirectAgentExecutor();
  }
  
  // Whether a backend agent-trigger endpoint is reachable at all. There is
  // currently no backend route that accepts this class's generic
  // (agentName, event) trigger shape (backend/routes/agents.js exposes
  // /agents/request, which takes a structured {businessId, intent, ...}
  // payload instead) -- this used to call a nonexistent
  // POST /api/agents/trigger, and in the browser the check gating that
  // call (`this.isConnected && typeof window !== 'undefined'`) could
  // never be true anyway, since connect() unconditionally set
  // isConnected = false whenever window was defined. Both the dead
  // condition and the 404 are removed below; triggerAgent goes straight
  // to the executor fallback chain, which is the only path that ever
  // actually ran.
  async connect(): Promise<void> {
    this.isConnected = false;
  }

  registerAction(name: string, handler: Function) {
    this.actions[name] = handler;
  }

  async triggerAgent(agentName: string, event: any): Promise<any> {
    console.log(`Executing ${agentName} via Direct Gemini Executor`);
    try {
      return await this.directExecutor.executeAgent(agentName, event);
    } catch (err) {
      console.warn(`Direct agent execution failed, falling back to a local handler`, err);
      return this.localFallback(agentName, event);
    }
  }

  private async localFallback(agentName: string, event: any): Promise<any> {
    console.log(`[Local Fallback] Running ${agentName} locally on event:`, event);

    // Find registered handlers starting with agentName
    const matchedKey = Object.keys(this.actions).find(k => k.startsWith(agentName));
    if (matchedKey && this.actions[matchedKey]) {
      try {
        const id = event.aggregate_id || event.businessId || 'b-gugulethu-trader';
        const result = await this.actions[matchedKey](id);
        return {
          success: true,
          agent: agentName,
          result
        };
      } catch (err) {
        console.error(`Local action execute failed for ${matchedKey}:`, err);
      }
    }

    // No registered handler and no real executor result -- report this
    // honestly as simulated rather than a generic "success" the caller
    // can't distinguish from a real completed action.
    return {
      success: false,
      simulated: true,
      agent: agentName,
      message: `No handler is registered for action: ${agentName}`,
      timestamp: new Date().toISOString()
    };
  }

  async evaluateTrustScoreAndTrigger(businessId: string, currentScore: number, previousScore: number): Promise<void> {
    const milestones = [
      { score: 35, stage: 'informal', agent: 'operations-ceo', msg: 'Informal Trader tier unlocked' },
      { score: 50, stage: 'registered', agent: 'sales-ceo', msg: 'Registered Entity tier unlocked' },
      { score: 60, stage: 'banked', agent: 'finance-ceo', msg: 'Banked Entity tier unlocked' },
      { score: 70, stage: 'compliant', agent: 'operations-ceo', msg: 'Compliant Operator tier unlocked' },
      { score: 80, stage: 'fundable', agent: 'finance-ceo', msg: 'Fundable Business tier unlocked' },
      { score: 90, stage: 'scaling', agent: 'sales-ceo', msg: 'Scaling Champion tier unlocked' }
    ];

    for (const milestone of milestones) {
      if (currentScore >= milestone.score && previousScore < milestone.score) {
        console.log(`🎯 Trust Milestone Reached: ${milestone.score}% (${milestone.stage})`);
        
        try {
          await this.triggerAgent(milestone.agent, {
            action: 'MILESTONE_TRIGGERED',
            businessId,
            stage: milestone.stage,
            score: currentScore,
            timestamp: new Date().toISOString()
          });

          try {
            await supabase.from('notifications').insert([{
              tenant_id: (await supabase.auth.getUser()).data.user?.id || null,
              title: `🎉 Milestone Achieved: ${milestone.msg}`,
              message: `Your business has advanced to the "${milestone.stage}" tier. AI Agents are preparing your next operations playbook.`,
              type: 'system',
              created_at: new Date().toISOString()
            }]);
          } catch (dbErr) {
            console.warn('Could not post milestone notification to database:', dbErr);
          }
        } catch (e) {
          console.error(`Failed to execute orchestrator action for milestone ${milestone.stage}:`, e);
        }
      }
    }
  }
}

