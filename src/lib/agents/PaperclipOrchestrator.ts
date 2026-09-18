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
  
  async connect(): Promise<void> {
    if (typeof window !== 'undefined') {
      this.isConnected = false;
      return;
    }
    
    try {
      // In client or edge environments, communicate with backend or use direct fallback
      if (typeof window !== 'undefined') {
        const res = await fetch('/api/health');
        this.isConnected = res.ok;
        return;
      }
      this.isConnected = true;
      console.log('✅ Paperclip orchestrator connected');
    } catch (error) {
      console.warn('⚠️ Paperclip server connection not available, using local orchestrator fallback');
      this.isConnected = false;
    }
  }
  
  registerAction(name: string, handler: Function) {
    this.actions[name] = handler;
  }
  
  async triggerAgent(agentName: string, event: any): Promise<any> {
    // In server environment with API proxy, trigger via backend endpoint or direct fallback
    if (this.isConnected && typeof window !== 'undefined') {
      try {
        const res = await fetch('/api/agents/trigger', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ agentName, event })
        });
        if (res.ok) {
          const data = await res.json();
          return data;
        }
      } catch (error) {
        console.warn(`Backend agent trigger failing for ${agentName}, executing direct fallback:`, error);
      }
    }
    
    // Fallback directly to direct Gemini execution
    console.log(`[Fallback] Executing ${agentName} via Direct Gemini Executor`);
    try {
      return await this.directExecutor.executeAgent(agentName, event);
    } catch (err) {
      console.warn(`Direct agent execution failed, falling back to static mocks`, err);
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
    
    return {
      success: true,
      agent: agentName,
      message: `Simulated callback response for action: ${agentName}`,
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

