// src/components/agents/AgentOrchestratorPanel.tsx
//
// NOTE: src/components/agent/ (singular) is a distinct module -- the
// human field-agent role's app. This directory (plural) holds the AI
// Agent Workforce orchestrator UI.
import React, { useState, useEffect } from 'react';
import { 
  Bot, 
  Sparkles, 
  Zap, 
  Activity, 
  CheckCircle2, 
  RefreshCw, 
  MessageSquare, 
  Database, 
  Play, 
  Copy, 
  Share2, 
  Sliders, 
  FileText, 
  ShieldCheck, 
  TrendingUp, 
  Award, 
  ChevronRight,
  Terminal
} from 'lucide-react';
import type { AgentResponse, DailySummary } from '../../lib/agents/agent-orchestrator';
import type { AgentKnowledge } from '../../lib/agents/knowledge-loader';
import { ActiveAgentsDashboard } from '../admin/ActiveAgentsDashboard';
import { CloudAgent, deploymentEngine } from '../../lib/deployment/DeploymentEngine';
import { api } from '../../lib/api/APIClient';

interface AgentOrchestratorPanelProps {
  businessId?: string;
  userId?: string;
  triggerNotification?: (title: string, msg: string, type: 'success' | 'alert' | 'info') => void;
}

export function AgentOrchestratorPanel({
  businessId = 'biz-soweto-001',
  userId = 'usr-soweto-001',
  triggerNotification
}: AgentOrchestratorPanelProps) {
  const [activeTab, setActiveTab] = useState<'intents' | 'daily' | 'micro_agents' | 'knowledge'>('intents');
  
  // Intent State
  const [selectedIntent, setSelectedIntent] = useState<'morning_briefing' | 'funding_help' | 'compliance_check' | 'sales_content' | 'general_coaching'>('morning_briefing');
  const [contentType, setContentType] = useState<'facebook_post' | 'whatsapp_promotion' | 'flyer'>('facebook_post');
  // What the real signed-in business actually sells -- this used to be
  // hardcoded to 'Maize Meal & Cooking Oil' on every single request
  // regardless of the real business, so a florist/salon/phone-repair
  // shop clicking "Sales Content Generator" got AI copy written for a
  // fictitious grocery product under their own real business name.
  // Empty is fine: SalesAgent (src/lib/agents/sales-agent.ts) already has
  // its own honestly-labeled template fallback when no product is given.
  const [productInput, setProductInput] = useState('');
  const [intentLoading, setIntentLoading] = useState(false);
  const [intentResponse, setIntentResponse] = useState<AgentResponse | null>(null);

  // Daily Orchestration State
  const [dailyLoading, setDailyLoading] = useState(false);
  const [dailySummary, setDailySummary] = useState<DailySummary | null>(null);

  // Micro-Agents State
  const [agentsList, setAgentsList] = useState<CloudAgent[]>([]);
  const [deployingAll, setDeployingAll] = useState(false);

  // Knowledge State
  const [selectedAgentKnowledge, setSelectedAgentKnowledge] = useState<string>('briefing-agent');
  const [knowledgeData, setKnowledgeData] = useState<AgentKnowledge | null>(null);
  const [knowledgeLoading, setKnowledgeLoading] = useState(false);

  // Copy Feedback
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    // Load initial agents list
    setAgentsList(deploymentEngine.getCloudAgents());
  }, []);

  // Fetch Knowledge
  useEffect(() => {
    async function loadKnowledge() {
      setKnowledgeLoading(true);
      try {
        const { success, ...k } = await api.get<{ success: boolean } & AgentKnowledge>(
          `/agents/knowledge/${encodeURIComponent(selectedAgentKnowledge)}`
        );
        setKnowledgeData(k as AgentKnowledge);
      } catch (err) {
        console.error('Failed to load agent knowledge:', err);
      } finally {
        setKnowledgeLoading(false);
      }
    }
    loadKnowledge();
  }, [selectedAgentKnowledge]);

  // Execute Request Intent
  const handleRunIntent = async () => {
    setIntentLoading(true);
    try {
      const { success, ...response } = await api.post<{ success: boolean } & AgentResponse>('/agents/request', {
        userId,
        businessId,
        intent: selectedIntent,
        contentType,
        data: productInput.trim() ? { product: productInput.trim() } : {}
      });
      setIntentResponse(response as AgentResponse);
      if (triggerNotification) {
        triggerNotification('Agent Request Dispatched', `Processed intent: ${selectedIntent}`, 'success');
      }
    } catch (err) {
      console.error('Error running agent intent:', err);
      if (triggerNotification) {
        triggerNotification('Agent Error', 'Failed to process request intent', 'alert');
      }
    } finally {
      setIntentLoading(false);
    }
  };

  // Run 24h Daily Full Orchestration
  const handleRunDailyOrchestration = async () => {
    setDailyLoading(true);
    try {
      const { success, ...summary } = await api.get<{ success: boolean } & DailySummary>(
        `/agents/daily-summary/${encodeURIComponent(businessId)}`
      );
      setDailySummary(summary as DailySummary);
      if (triggerNotification) {
        triggerNotification('Daily Orchestration Complete', 'Executed 24h multi-agent sync & recommendations', 'success');
      }
    } catch (err) {
      console.error('Error running daily orchestration:', err);
      if (triggerNotification) {
        // The request genuinely failed and dailySummary was never set --
        // this used to claim "Executed fallback agent parameters," implying
        // something ran and partially succeeded when nothing did.
        triggerNotification('Agent Error', 'Failed to run daily multi-agent sync', 'alert');
      }
    } finally {
      setDailyLoading(false);
    }
  };

  // Toggle Micro-Agent Status -- no real serverless compute API is
  // connected, this only flips the local status flag shown below.
  const handleToggleAgent = (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'running' ? 'stopped' : 'running';
    deploymentEngine.updateAgentStatus(id, nextStatus as any);
    setAgentsList(deploymentEngine.getCloudAgents());
    if (triggerNotification) {
      triggerNotification('Status Updated', `Agent [${id}] marked ${nextStatus} in this dashboard -- no real compute was started or stopped.`, 'info');
    }
  };

  // Deploy All Agents -- same caveat: no real deploy happens here.
  const handleDeployAllAgents = async () => {
    setDeployingAll(true);
    setTimeout(() => {
      deploymentEngine.deployAllAgents();
      setAgentsList(deploymentEngine.getCloudAgents());
      setDeployingAll(false);
      if (triggerNotification) {
        triggerNotification('Status Updated', 'All agents marked active in this dashboard -- no real serverless compute API is connected, nothing was actually deployed.', 'info');
      }
    }, 1200);
  };

  const handleCopyWhatsAppSummary = () => {
    if (!dailySummary?.whatsappSummary) return;
    navigator.clipboard.writeText(dailySummary.whatsappSummary);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2000);
    if (triggerNotification) {
      triggerNotification('Summary Copied', 'WhatsApp broadcast text copied to clipboard', 'success');
    }
  };

  return (
    <div className="space-y-6 text-slate-100 font-sans" id="agent-orchestrator-panel">
      
      {/* HEADER BANNER */}
      <div className="bg-gradient-to-r from-slate-950 via-indigo-950/60 to-slate-950 border border-slate-800 p-6 rounded-3xl relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="space-y-1 z-10">
          <div className="flex items-center gap-2">
            <span className="text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-3 py-1 rounded-full font-mono font-bold uppercase tracking-widest flex items-center gap-1.5">
              <Bot size={12} className="text-indigo-400" />
              AI Agent Orchestration Subsystem
            </span>
            <span className="bg-emerald-500/15 text-emerald-400 text-[9px] font-mono px-2 py-0.5 rounded border border-emerald-500/25">
              Live Connected
            </span>
          </div>
          <h2 className="text-xl font-black text-slate-100 uppercase tracking-tight font-mono mt-2">
            Multi-Agent Operations & Knowledge Hub
          </h2>
          <p className="text-xs text-slate-400 max-w-2xl font-sans">
            Direct orchestration for Entrepreneur Success, Growth, Compliance, Sales, and Executive Briefing micro-agents running on South African business knowledge.
          </p>
        </div>

        <button
          onClick={handleRunDailyOrchestration}
          disabled={dailyLoading}
          className="z-10 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-mono font-bold text-xs uppercase tracking-wider rounded-2xl shadow-lg transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
        >
          <RefreshCw size={14} className={dailyLoading ? 'animate-spin' : ''} />
          <span>{dailyLoading ? 'Orchestrating...' : 'Run 24h Multi-Agent Sync'}</span>
        </button>

        {/* Decorative background accent */}
        <div className="absolute right-0 top-0 bottom-0 w-1/2 bg-radial from-indigo-500/10 to-transparent pointer-events-none" />
      </div>

      {/* SUB-NAVIGATION TABS */}
      <div className="flex items-center gap-2 bg-slate-900 p-2 rounded-2xl border border-slate-800 overflow-x-auto">
        {[
          { id: 'intents', label: 'Structured Agent Dispatch', icon: Zap },
          { id: 'daily', label: '24h Daily Orchestration', icon: Activity },
          { id: 'micro_agents', label: 'Planned Micro-Agents', icon: Bot },
          { id: 'knowledge', label: 'Knowledge Base & Rules', icon: Database },
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer shrink-0 ${
                isActive 
                  ? 'bg-indigo-600 text-white shadow-md' 
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: STRUCTURED INTENTS */}
      {activeTab === 'intents' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left Controls */}
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-4 lg:col-span-1">
            <h3 className="text-xs font-mono font-black uppercase text-indigo-400 tracking-wider">
              Select Agent Intent
            </h3>

            <div className="space-y-2">
              {[
                { id: 'morning_briefing', label: '🌅 Morning Briefing', desc: 'Briefing + Success Agents' },
                { id: 'funding_help', label: '💰 Funding & Grant Scanner', desc: 'Growth + Compliance Agents' },
                { id: 'compliance_check', label: '⚖️ Compliance Audit Check', desc: 'Compliance Agent' },
                { id: 'sales_content', label: '📣 Sales Content Generator', desc: 'Sales + Success Agents' },
                { id: 'general_coaching', label: '💡 Business Growth Coaching', desc: 'Success + Growth Agents' },
              ].map(item => (
                <button
                  key={item.id}
                  onClick={() => setSelectedIntent(item.id as any)}
                  className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                    selectedIntent === item.id
                      ? 'bg-indigo-950/60 border-indigo-500/50 text-white shadow-md'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <div className="text-xs font-bold font-mono">{item.label}</div>
                  <div className="text-[10px] text-slate-400 font-sans mt-0.5">{item.desc}</div>
                </button>
              ))}
            </div>

            {selectedIntent === 'sales_content' && (
              <div className="space-y-3 pt-2">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono font-bold uppercase text-slate-400">Content Format:</label>
                  <select
                    value={contentType}
                    onChange={(e) => setContentType(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs font-mono text-slate-100 outline-none"
                  >
                    <option value="facebook_post">Facebook Promotion</option>
                    <option value="whatsapp_promotion">WhatsApp Direct Broadcast</option>
                    <option value="flyer">Print Flyer Script</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono font-bold uppercase text-slate-400">Product / Offer (your own):</label>
                  <input
                    type="text"
                    value={productInput}
                    onChange={(e) => setProductInput(e.target.value)}
                    placeholder="e.g. Weekend haircut special, 20kg bag of mealie meal..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2 text-xs font-mono text-slate-100 outline-none placeholder:text-slate-600"
                  />
                </div>
              </div>
            )}

            <button
              onClick={handleRunIntent}
              disabled={intentLoading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-2xl text-xs font-mono font-extrabold uppercase tracking-wider transition-all shadow-lg cursor-pointer flex items-center justify-center gap-2 mt-4"
            >
              <Zap size={14} className={intentLoading ? 'animate-bounce' : ''} />
              <span>{intentLoading ? 'Processing Request...' : 'Dispatch Agent Intent'}</span>
            </button>
          </div>

          {/* Right Output Display */}
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-4 lg:col-span-2">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Bot size={18} className="text-indigo-400" />
                <h3 className="text-xs font-mono font-black uppercase text-slate-100">Consolidated Agent Response</h3>
              </div>
              {intentResponse && (
                <span className="bg-emerald-500/10 text-emerald-400 text-[9px] font-mono px-2 py-0.5 rounded border border-emerald-500/20">
                  Status: 200 OK
                </span>
              )}
            </div>

            {intentLoading ? (
              <div className="py-20 text-center space-y-3 font-mono">
                <RefreshCw size={24} className="text-indigo-400 animate-spin mx-auto" />
                <p className="text-xs text-slate-400">Routing intent across sub-agent network & knowledge loader...</p>
              </div>
            ) : intentResponse ? (
              <div className="space-y-4">
                {/* Response Message */}
                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2">
                  <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Message Output</span>
                  <p className="text-xs text-slate-200 font-sans leading-relaxed whitespace-pre-line">
                    {intentResponse.message}
                  </p>
                </div>

                {/* Agent Actions */}
                {intentResponse.actions && intentResponse.actions.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Recommended Agent Actions</span>
                    <div className="flex flex-wrap gap-2">
                      {intentResponse.actions.map((act, i) => (
                        <button
                          key={i}
                          onClick={() => triggerNotification && triggerNotification(`Action Triggered`, act.label, 'info')}
                          className="px-3 py-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5"
                        >
                          <ChevronRight size={12} />
                          <span>{act.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Raw Data Object */}
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono font-bold uppercase text-slate-400">Contextual Telemetry Payload</span>
                  <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 max-h-48 overflow-y-auto text-[10px] font-mono text-emerald-400">
                    <pre>{JSON.stringify(intentResponse.data, null, 2)}</pre>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-20 text-center space-y-2 text-slate-500 font-mono text-xs">
                <Bot size={28} className="mx-auto text-slate-600" />
                <p>Select an intent on the left and click "Dispatch Agent Intent" to test orchestration.</p>
              </div>
            )}
          </div>

        </div>
      )}

      {/* TAB 2: 24H DAILY ORCHESTRATION */}
      {activeTab === 'daily' && (
        <div className="space-y-6">
          {!dailySummary ? (
            <div className="bg-slate-900 border border-slate-800 p-8 rounded-3xl text-center space-y-4">
              <Activity size={32} className="text-indigo-400 mx-auto" />
              <div className="space-y-1">
                <h3 className="text-sm font-mono font-black uppercase text-slate-100">Run 24h Daily Multi-Agent Sync</h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Executes health score calculations, scans regional growth grants, checks SARS/CIPC compliance, and drafts a WhatsApp summary.
                </p>
              </div>
              <button
                onClick={handleRunDailyOrchestration}
                disabled={dailyLoading}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-extrabold uppercase tracking-wider rounded-2xl shadow-lg transition-all cursor-pointer disabled:opacity-50"
              >
                {dailyLoading ? 'Orchestrating...' : 'Execute Daily Sync'}
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Daily Overview Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                
                {/* Health */}
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-2">
                  <div className="flex justify-between items-center text-xs font-mono uppercase text-slate-400">
                    <span>Business Health</span>
                    <Award size={16} className="text-amber-400" />
                  </div>
                  <div className="text-3xl font-black font-mono text-slate-100">
                    {dailySummary.health.health.score}<span className="text-xs font-normal text-slate-500">/100</span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-sans">{dailySummary.health.recommendation}</p>
                </div>

                {/* Opportunities */}
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-2">
                  <div className="flex justify-between items-center text-xs font-mono uppercase text-slate-400">
                    <span>Scanned Grants</span>
                    <TrendingUp size={16} className="text-emerald-400" />
                  </div>
                  <div className="text-3xl font-black font-mono text-emerald-400">
                    {dailySummary.opportunities.length}
                  </div>
                  <p className="text-[10px] text-slate-400 font-sans">
                    Top Program: {dailySummary.opportunities[0]?.name || 'No opportunities scanned yet'}
                  </p>
                </div>

                {/* Compliance */}
                <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-2">
                  <div className="flex justify-between items-center text-xs font-mono uppercase text-slate-400">
                    <span>Compliance Standing</span>
                    <ShieldCheck size={16} className="text-indigo-400" />
                  </div>
                  <div className="text-xl font-black font-mono text-indigo-300">
                    {dailySummary.compliance.allCompliant ? 'Fully Compliant' : 'Action Required'}
                  </div>
                  <p className="text-[10px] text-slate-400 font-sans">{dailySummary.compliance.summary}</p>
                </div>

              </div>

              {/* WhatsApp Broadcast Box */}
              <div className="bg-emerald-950/20 border border-emerald-500/30 p-5 rounded-3xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold uppercase text-emerald-400 flex items-center gap-1.5">
                    <MessageSquare size={14} /> Auto-Drawn WhatsApp Executive Summary
                  </span>
                  <button
                    onClick={handleCopyWhatsAppSummary}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1"
                  >
                    <Copy size={12} />
                    <span>{copiedSummary ? 'Copied!' : 'Copy Summary'}</span>
                  </button>
                </div>
                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 text-xs font-mono text-slate-200 leading-relaxed whitespace-pre-line">
                  {dailySummary.whatsappSummary}
                </div>
              </div>

            </div>
          )}
        </div>
      )}

      {/* TAB 3: MICRO-AGENTS CLUSTER */}
      {activeTab === 'micro_agents' && (
        <ActiveAgentsDashboard
          agents={agentsList}
          deployingAll={deployingAll}
          handleDeployAllAgents={handleDeployAllAgents}
          handleToggleAgent={handleToggleAgent}
          triggerNotification={triggerNotification}
        />
      )}

      {/* TAB 4: KNOWLEDGE BASE & RULES */}
      {activeTab === 'knowledge' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-3 lg:col-span-1">
            <h3 className="text-xs font-mono font-black uppercase text-indigo-400 tracking-wider">
              Select Agent Knowledge Source
            </h3>
            {[
              { id: 'briefing-agent', label: 'Briefing Agent (Metrics & Rules)' },
              { id: 'success-agent', label: 'Success Agent (Coaching Templates)' },
              { id: 'growth-agent', label: 'Growth Agent (Funding Programs)' },
              { id: 'compliance-agent', label: 'Compliance Agent (Requirements)' },
              { id: 'sales-agent', label: 'Sales Agent (Promotional Templates)' },
            ].map(agent => (
              <button
                key={agent.id}
                onClick={() => setSelectedAgentKnowledge(agent.id)}
                className={`w-full text-left p-3 rounded-2xl border font-mono text-xs transition-all cursor-pointer ${
                  selectedAgentKnowledge === agent.id
                    ? 'bg-indigo-600 text-white border-indigo-500 font-bold shadow-md'
                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {agent.label}
              </button>
            ))}
          </div>

          <div className="bg-slate-900 border border-slate-800 p-6 rounded-3xl space-y-4 lg:col-span-2">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-xs font-mono font-black uppercase text-slate-100">Loaded Knowledge Structures</h3>
              <span className="text-[10px] font-mono text-slate-400">Agent: {selectedAgentKnowledge}</span>
            </div>

            {knowledgeLoading ? (
              <div className="py-16 text-center text-xs font-mono text-slate-400">
                Loading knowledge payload from files & database...
              </div>
            ) : knowledgeData ? (
              <div className="space-y-4 font-mono text-xs">
                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold uppercase text-indigo-400">Static Files & Rules Engine Payload:</span>
                  <div className="max-h-64 overflow-y-auto text-[10px] text-indigo-300">
                    <pre>{JSON.stringify(knowledgeData.files, null, 2)}</pre>
                  </div>
                </div>

                <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-2">
                  <span className="text-[10px] font-bold uppercase text-emerald-400">Supabase DB Overrides (`agent_knowledge`):</span>
                  <div className="text-[10px] text-slate-400">
                    {Array.isArray(knowledgeData.db) && knowledgeData.db.length > 0 ? (
                      <pre>{JSON.stringify(knowledgeData.db, null, 2)}</pre>
                    ) : (
                      <p className="text-slate-500 italic">No custom database overrides active. Falling back to static knowledge rules.</p>
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

    </div>
  );
}

export default AgentOrchestratorPanel;
