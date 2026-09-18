// src/components/admin/ActiveAgentsDashboard.tsx
import React from 'react';
import { Zap, Pause, Play, Terminal, Settings } from 'lucide-react';
import { CloudAgent } from '../../lib/deployment/DeploymentEngine';

interface ActiveAgentsDashboardProps {
  agents: CloudAgent[];
  deployingAll: boolean;
  handleDeployAllAgents: () => void;
  handleToggleAgent: (id: string, currentStatus: string) => void;
  triggerNotification?: (title: string, message: string, type: 'success' | 'alert' | 'info') => void;
}

export function ActiveAgentsDashboard({
  agents,
  deployingAll,
  handleDeployAllAgents,
  handleToggleAgent,
  triggerNotification
}: ActiveAgentsDashboardProps) {
  return (
    <div className="space-y-6 animate-fade-in" id="cmd-agents-tab">
      
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-slate-950 p-5 rounded-3xl border border-slate-850">
        <div className="space-y-1">
          <h2 className="text-sm font-black text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-amber-400 animate-bounce" />
            Active serverless micro-agents
          </h2>
          <p className="text-xxs text-slate-400">These automated matcher routines coordinate business compliance filings, spaza supply orders and microloans matchmaking.</p>
        </div>

        <button 
          disabled={deployingAll}
          onClick={handleDeployAllAgents}
          className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xxs font-mono font-extrabold uppercase py-2 px-4 rounded-xl cursor-pointer font-sans"
        >
          {deployingAll ? 'Deploying...' : 'Deploy All Agents'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {agents.map(agent => (
          <div key={agent.id} className="bg-slate-900 border border-slate-800 p-5 rounded-3xl space-y-4 font-mono text-xxs relative">
            
            {/* Agent Header */}
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-slate-950 border border-slate-800 text-lg rounded-2xl">
                  {agent.type === 'funding' && '🏦'}
                  {agent.type === 'compliance' && '⚖️'}
                  {agent.type === 'procurement' && '📦'}
                  {agent.type === 'growth' && '📈'}
                  {agent.type === 'health' && '❤️'}
                  {agent.type === 'grant' && '🎁'}
                </div>
                <div>
                  <h3 className="font-black text-white text-xs">{agent.name}</h3>
                  <p className="text-slate-400 text-[10px] font-sans mt-0.5">{agent.description}</p>
                </div>
              </div>

              <div className="flex flex-col items-end gap-1 shrink-0">
                <span className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase border ${
                  agent.status === 'running' 
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                    : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                }`}>
                  {agent.status}
                </span>
              </div>
            </div>

            {/* Metrics row */}
            <div className="grid grid-cols-4 gap-2 text-center p-3 bg-slate-950 border border-slate-850 rounded-2xl text-[9px] text-slate-400">
              <div>
                <span className="block text-slate-500">Uptime</span>
                <strong className="text-white font-bold">{agent.status === 'running' ? agent.uptime : 0}%</strong>
              </div>
              <div>
                <span className="block text-slate-500">Requests Today</span>
                <strong className="text-white font-bold">{agent.status === 'running' ? agent.requestsToday : 0}</strong>
              </div>
              <div>
                <span className="block text-slate-500 font-sans">Avg Latency</span>
                <strong className="text-white font-bold">{agent.status === 'running' ? agent.avgResponseTime : 0} ms</strong>
              </div>
              <div>
                <span className="block text-slate-500">Success Rate</span>
                <strong className="text-emerald-400 font-bold">{agent.status === 'running' ? agent.successRate : 0}%</strong>
              </div>
            </div>

            {/* Actions row */}
            <div className="flex items-center gap-2 pt-2 text-[9px]">
              <button 
                onClick={() => handleToggleAgent(agent.id, agent.status)}
                className={`flex items-center gap-1 py-1.5 px-3 rounded-lg font-extrabold uppercase transition-all grow justify-center cursor-pointer ${
                  agent.status === 'running' 
                    ? 'bg-rose-600/15 text-rose-400 border border-rose-500/20 hover:bg-rose-600 hover:text-white' 
                    : 'bg-emerald-600/15 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-600 hover:text-white'
                }`}
              >
                {agent.status === 'running' ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                {agent.status === 'running' ? 'STOP' : 'DEPLOY'}
              </button>

              <button 
                onClick={() => {
                  if (triggerNotification) triggerNotification(`Showing logs for ${agent.name}`, "Telemetry checked successfully.", "info");
                }}
                className="flex items-center justify-center gap-1 bg-slate-950 border border-slate-800 hover:text-white p-1.5 rounded-lg grow hover:border-slate-650 cursor-pointer text-slate-400"
              >
                <Terminal className="w-3 h-3" />
                LOGS
              </button>

              <button 
                onClick={() => {
                  if (triggerNotification) triggerNotification(`Config settings open`, `Interactive thresholds for ${agent.name} synced.`, "success");
                }}
                className="flex justify-center items-center gap-1 bg-slate-950 border border-slate-800 hover:text-white p-1.5 rounded-lg grow hover:border-slate-650 cursor-pointer text-slate-400"
              >
                <Settings className="w-3 h-3" />
                CONFIG
              </button>
            </div>

          </div>
        ))}
      </div>

    </div>
  );
}
