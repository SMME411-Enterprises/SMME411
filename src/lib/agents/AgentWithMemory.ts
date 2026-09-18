// src/lib/agents/AgentWithMemory.ts - Synchronize memory

import { supabase } from '../db/supabase';

export class AgentWithMemory {
  private memory: Map<string, any> = new Map();
  private agentId: string;

  constructor(agentId: string) {
    this.agentId = agentId;
  }

  get(key: string): any {
    return this.memory.get(key);
  }

  set(key: string, value: any): void {
    this.memory.set(key, value);
  }

  async syncMemory(): Promise<void> {
    // Sync memory to DB
    await this.persistToSupabase();
  }

  private async persistToSupabase(): Promise<void> {
    try {
      const memoryObj = Object.fromEntries(this.memory.entries());
      await supabase
        .from('agent_memory')
        .upsert({
          id: this.agentId,
          agent_id: this.agentId,
          memory: memoryObj,
          updated_at: new Date().toISOString()
        });
    } catch (e) {
      console.warn('⚠️ Syncing agent memory failed. Storing in local memory only.', e);
    }
  }

  async loadFromSupabase(): Promise<void> {
    try {
      const { data, error } = await supabase
        .from('agent_memory')
        .select('memory')
        .eq('agent_id', this.agentId)
        .single();

      if (data && data.memory) {
        Object.entries(data.memory).forEach(([key, value]) => {
          this.memory.set(key, value);
        });
      }
    } catch (e) {
      console.warn('⚠️ Loading agent memory failed:', e);
    }
  }
}
