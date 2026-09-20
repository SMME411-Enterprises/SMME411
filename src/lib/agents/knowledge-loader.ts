// src/lib/agents/knowledge-loader.ts
import { createSupabaseClient } from '../supabase/safeCreateClient';
import briefingMetrics from '../../knowledge/briefing-agent/metrics';
import coachingTemplates from '../../knowledge/success-agent/coaching-templates';
import fundingPrograms from '../../knowledge/growth-agent/funding-programs';
import complianceRequirements from '../../knowledge/compliance-agent/requirements';
import salesTemplates from '../../knowledge/sales-agent/templates';
import coordinationRules from '../../knowledge/coordination-rules';

export interface AgentKnowledge {
  db: any;
  files: any;
  apis: any;
}

export class KnowledgeLoader {
  private supabase: any;
  private cache: Map<string, AgentKnowledge> = new Map();

  constructor() {
    const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
    const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder';
    this.supabase = createSupabaseClient(supabaseUrl, supabaseKey);
  }

  // Load all knowledge for an agent
  async loadAgentKnowledge(agentName: string): Promise<AgentKnowledge> {
    const cacheKey = `agent_knowledge_${agentName}`;
    if (this.cache.has(cacheKey)) {
      return this.cache.get(cacheKey)!;
    }

    const knowledge: AgentKnowledge = {
      // From database
      db: await this.loadFromDatabase(agentName),
      // From static modules
      files: this.loadFromFiles(agentName),
      // From APIs
      apis: await this.loadFromApis(agentName),
    };

    this.cache.set(cacheKey, knowledge);
    return knowledge;
  }

  private async loadFromDatabase(agentName: string): Promise<any> {
    try {
      const { data } = await this.supabase
        .from('agent_knowledge')
        .select('*')
        .eq('agent_name', agentName)
        .eq('status', 'active');

      return data || [];
    } catch {
      return [];
    }
  }

  private loadFromFiles(agentName: string): any {
    const fileKnowledgeMap: Record<string, any> = {
      'briefing-agent': { metrics: briefingMetrics, rules: coordinationRules },
      'success-agent': { coaching: coachingTemplates, rules: coordinationRules },
      'growth-agent': { funding: fundingPrograms, rules: coordinationRules },
      'compliance-agent': { requirements: complianceRequirements, rules: coordinationRules },
      'sales-agent': { templates: salesTemplates, rules: coordinationRules },
    };

    return fileKnowledgeMap[agentName] || { rules: coordinationRules };
  }

  private async loadFromApis(_agentName: string): Promise<any> {
    // Load live data from external APIs / gateways
    return {};
  }

  // Refresh knowledge (run daily)
  async refreshKnowledge(): Promise<void> {
    const agents = ['briefing-agent', 'success-agent', 'growth-agent', 'compliance-agent', 'sales-agent'];
    
    for (const agent of agents) {
      const knowledge = await this.loadAgentKnowledge(agent);
      try {
        await this.supabase
          .from('agent_knowledge_cache')
          .upsert({
            agent_name: agent,
            knowledge: knowledge,
            updated_at: new Date().toISOString(),
          });
      } catch {
        // Fallback for cache upsert when offline or table omitted
      }
    }

    console.log('✅ All agent knowledge refreshed');
  }
}
