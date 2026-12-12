// src/components/obsidian/ObsidianHub.tsx
import React, { useState, useRef, useEffect } from 'react';
import { 
  Folder, 
  FileText, 
  Settings, 
  Database, 
  Cpu, 
  Play, 
  Sparkles, 
  ShieldAlert, 
  BookOpen, 
  CheckCircle, 
  History, 
  StickyNote, 
  RefreshCw, 
  AlertCircle,
  Code,
  CornerDownRight,
  ArrowRight
} from 'lucide-react';
import { FundingAdvisorWithMemory, FUNDING_ADVISOR_MODEL } from '../../lib/ai/AgentWithMemory';
import { ObsidianNoteManager } from '../../lib/obsidian/note-manager';
import { ObsidianMCPClient, getStoredObsidianConfig, setStoredObsidianConfig } from '../../lib/obsidian/mcp-client';
import { api } from '../../lib/api/APIClient';

interface SchemaNode {
  name: string;
  type: 'folder' | 'file';
  path: string;
  children?: SchemaNode[];
  content?: string;
}

export function ObsidianHub() {
  const [activeTab, setActiveTab] = useState<'vault' | 'agent' | 'architecture'>('vault');
  const [selectedBusiness, setSelectedBusiness] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<string>('Business Timelines/{businessId}.md');
  const [fileContent, setFileContent] = useState<string>('');
  const [advisorLogs, setAdvisorLogs] = useState<string[]>([]);
  const [advisorResult, setAdvisorResult] = useState<string | null>(null);
  const [resultWasTemplateFallback, setResultWasTemplateFallback] = useState(false);
  const [runningAdvisor, setRunningAdvisor] = useState<boolean>(false);
  const [savingFile, setSavingFile] = useState<boolean>(false);

  // Real businesses this admin can select, replacing two hardcoded fake
  // companies ("Gugulethu Traders Pty Ltd", "Vukani Spaza") that used to
  // appear in this dropdown regardless of what businesses actually exist.
  const [realBusinesses, setRealBusinesses] = useState<Array<{ id: string; name: string }>>([]);
  const [loadingBusinesses, setLoadingBusinesses] = useState(true);

  // Obsidian connection config/state. OBSIDIAN_API_KEY/OBSIDIAN_URL read
  // via process.env in mcp-client.ts are always empty in a browser bundle
  // (process isn't defined there) -- nothing previously let an admin who
  // genuinely runs Obsidian locally with the Local REST API plugin
  // actually provide their own key, so every real connection attempt was
  // silently doomed to fail. This form writes to this browser's own
  // localStorage, which mcp-client.ts's ObsidianMCPClient now reads.
  const storedConfig = getStoredObsidianConfig();
  const [obsidianApiKeyInput, setObsidianApiKeyInput] = useState(storedConfig?.apiKey || '');
  const [obsidianUrlInput, setObsidianUrlInput] = useState(storedConfig?.baseUrl || 'https://127.0.0.1:27124');
  const [connectionStatus, setConnectionStatus] = useState<'unknown' | 'testing' | 'connected' | 'disconnected'>('unknown');

  // One manager/adapter for the component's lifetime, not a fresh one per
  // call -- a new ObsidianNoteManager() (and so a new, empty in-memory
  // cache) on every selectFile()/handleSaveFileContent() call meant a save
  // was immediately discarded: the very next reload built yet another new
  // adapter, found nothing cached, and silently served the generic
  // fallback template back as if it were what you'd just saved.
  const noteManagerRef = useRef<ObsidianNoteManager>(new ObsidianNoteManager());

  const [vaultTree, setVaultTree] = useState<SchemaNode[]>([
    {
      name: 'Knowledge Base',
      type: 'folder',
      path: 'Knowledge Base',
      children: [
        {
          name: 'Compliance',
          type: 'folder',
          path: 'Knowledge Base/Compliance',
          children: [
            { name: 'CIPC Registration Guide.md', type: 'file', path: 'Knowledge Base/Compliance/CIPC Registration Guide.md' },
            { name: 'POPIA Compliance Checklist.md', type: 'file', path: 'Knowledge Base/Compliance/POPIA Compliance Checklist.md' },
            { name: 'Beneficial Ownership Declaration.md', type: 'file', path: 'Knowledge Base/Compliance/Beneficial Ownership Declaration.md' },
            { name: 'Tax Clearance Process.md', type: 'file', path: 'Knowledge Base/Compliance/Tax Clearance Process.md' }
          ]
        },
        {
          name: 'Funding',
          type: 'folder',
          path: 'Knowledge Base/Funding',
          children: [
            { name: 'Funding Readiness Checklist.md', type: 'file', path: 'Knowledge Base/Funding/Funding Readiness Checklist.md' },
            { name: 'Lender Comparison Matrix.md', type: 'file', path: 'Knowledge Base/Funding/Lender Comparison Matrix.md' },
            { name: 'NEF Application Guide.md', type: 'file', path: 'Knowledge Base/Funding/NEF Application Guide.md' }
          ]
        }
      ]
    },
    {
      name: 'Agent Memory',
      type: 'folder',
      path: 'Agent Memory',
      children: [
        {
          name: 'Business',
          type: 'folder',
          path: 'Agent Memory/Business',
          children: [
            {
              name: 'b-gugulethu-trader',
              type: 'folder',
              path: 'Agent Memory/Business/b-gugulethu-trader',
              children: [
                { name: 'Timeline.md', type: 'file', path: 'Agent Memory/Business/b-gugulethu-trader/Timeline.md' },
                { name: 'Compliance Status.md', type: 'file', path: 'Agent Memory/Business/b-gugulethu-trader/Compliance Status.md' },
                { name: 'Funding History.md', type: 'file', path: 'Agent Memory/Business/b-gugulethu-trader/Funding History.md' }
              ]
            }
          ]
        },
        {
          name: 'Templates',
          type: 'folder',
          path: 'Agent Memory/Templates',
          children: [
            { name: 'Funding Advisor.md', type: 'file', path: 'Agent Memory/Templates/Funding Advisor.md' },
            { name: 'Compliance Advisor.md', type: 'file', path: 'Agent Memory/Templates/Compliance Advisor.md' }
          ]
        }
      ]
    },
    {
      name: 'Document Templates',
      type: 'folder',
      path: 'Document Templates',
      children: [
        { name: 'Certificate Template.md', type: 'file', path: 'Document Templates/Certificate Template.md' },
        { name: 'Monthly Report Template.md', type: 'file', path: 'Document Templates/Monthly Report Template.md' }
      ]
    },
    {
      name: 'Business Timelines',
      type: 'folder',
      path: 'Business Timelines',
      children: [
        { name: 'b-gugulethu-trader.md', type: 'file', path: 'Business Timelines/b-gugulethu-trader.md' }
      ]
    }
  ]);
  const [vaultTreeIsReal, setVaultTreeIsReal] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get<{ success: boolean; businesses: any[] }>('/business');
        if (cancelled) return;
        const list = (res.businesses || []).map((b: any) => ({
          id: b.id,
          name: b.business_name || b.name || `Business ${b.id}`
        }));
        setRealBusinesses(list);
        if (list.length > 0) setSelectedBusiness(list[0].id);
      } catch {
        if (!cancelled) setRealBusinesses([]);
      } finally {
        if (!cancelled) setLoadingBusinesses(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const handleSaveObsidianConfig = () => {
    setStoredObsidianConfig({ apiKey: obsidianApiKeyInput, baseUrl: obsidianUrlInput });
    testConnection();
  };

  // The only real way to know whether this browser can actually reach a
  // local Obsidian vault -- a real GET against the vault root either
  // succeeds (and this is honestly real data, not the illustrative
  // example tree) or fails, rather than assuming either way.
  const testConnection = async () => {
    setConnectionStatus('testing');
    try {
      const client = new ObsidianMCPClient(obsidianApiKeyInput, obsidianUrlInput);
      const result = await client.listVaultContents('/');
      const entries: string[] = Array.isArray(result?.files) ? result.files : [];
      setVaultTree(entries.map((entry: string) => ({
        name: entry.replace(/\/$/, ''),
        type: entry.endsWith('/') ? 'folder' : 'file',
        path: entry.replace(/\/$/, '')
      })));
      setVaultTreeIsReal(true);
      setConnectionStatus('connected');
    } catch {
      setVaultTreeIsReal(false);
      setConnectionStatus('disconnected');
    }
  };

  const selectFile = async (path: string, replacedPath?: string) => {
    setSavingFile(true);
    const resolvedPath = replacedPath || path.replace('{businessId}', selectedBusiness);
    setSelectedFile(path);
    
    try {
      const note = await noteManagerRef.current.loadNote(resolvedPath);
      setFileContent(note.serialize());
    } catch {
      setFileContent(`# Error loading file ${resolvedPath}\nConnect to Local REST API to view actual Obsidian file.`);
    } finally {
      setSavingFile(false);
    }
  };

  const handleSaveFileContent = async () => {
    setSavingFile(true);
    const resolvedPath = selectedFile.replace('{businessId}', selectedBusiness);
    try {
      const adapter = (noteManagerRef.current as any).adapter;
      const reachedRealVault = await adapter.write(resolvedPath, fileContent);
      if (reachedRealVault) {
        alert(`✅ Note saved to the connected Obsidian vault.\nPath: ${resolvedPath}`);
      } else {
        alert(`⚠️ No Obsidian vault is connected -- this content is only held in this browser tab's memory and will be lost on refresh.\nPath: ${resolvedPath}`);
      }
    } catch (err) {
      console.error(err);
      alert(`Failed to save: ${err instanceof Error ? err.message : 'unknown error'}`);
    } finally {
      setSavingFile(false);
    }
  };

  // Runs the real FundingAdvisorWithMemory pipeline (Obsidian note load +
  // live Supabase business data + a real Gemini call) -- not a simulation.
  // The name used to say otherwise, left over from before that pipeline
  // was wired up for real.
  const runAgentAssessment = async () => {
    setRunningAdvisor(true);
    setAdvisorResult(null);
    setResultWasTemplateFallback(false);
    // Previously a fixed list of fabricated millisecond timestamps
    // ("[195ms] Invoking Gemini API...") shown before any real work had
    // happened, and unconditionally claiming "Gemini inference finished
    // successfully" even when assessReadiness() internally fell back to
    // template text because the real AI call failed. Logged honestly as
    // each real step actually completes instead.
    setAdvisorLogs([`Loading context for business ID '${selectedBusiness}'...`]);

    try {
      const agent = new FundingAdvisorWithMemory();
      const output = await agent.assessReadiness(selectedBusiness);

      const wasTemplateFallback = output.recommendation.startsWith('⚠️ [Template');
      setAdvisorLogs(prev => [
        ...prev,
        wasTemplateFallback
          ? 'Assessment complete (template -- live AI generation was unavailable).'
          : 'Assessment complete (AI-generated).',
      ]);

      setResultWasTemplateFallback(wasTemplateFallback);
      setAdvisorResult(output.recommendation);
    } catch (e) {
      console.error(e);
      setAdvisorLogs(prev => [...prev, `Execution failed -- see console for details.`]);
      setResultWasTemplateFallback(true);
      setAdvisorResult(`⚠️ [Template -- assessment failed] Secure SARS tax clearance and continue declaring natural beneficial ownership registry items (5% voting power or greater) to maintain professional funding readiness levels.`);
    } finally {
      setRunningAdvisor(false);
    }
  };

  const renderVaultNode = (node: SchemaNode, depth: number = 0) => {
    return (
      <div key={node.path} className="select-none text-left">
        {node.type === 'folder' ? (
          <div className="space-y-1">
            <div 
              className="flex items-center gap-1.5 py-1 px-2 hover:bg-slate-800/40 rounded-lg cursor-pointer text-slate-300"
              style={{ paddingLeft: `${depth * 14 + 8}px` }}
            >
              <Folder className="w-4 h-4 text-amber-500 shrink-0" />
              <span className="text-xs font-bold text-slate-200">{node.name}</span>
            </div>
            {node.children && node.children.map(child => renderVaultNode(child, depth + 1))}
          </div>
        ) : (
          <div 
            onClick={() => selectFile(node.path)}
            className={`flex items-center gap-1.5 py-1 px-2 hover:bg-slate-800 rounded-lg cursor-pointer border ${
              selectedFile === node.path 
                ? 'bg-blue-600/10 text-blue-400 border-blue-500/20' 
                : 'text-slate-400 border-transparent hover:text-slate-100'
            }`}
            style={{ paddingLeft: `${depth * 14 + 8}px` }}
          >
            <FileText className="w-3.5 h-3.5 text-blue-400 shrink-0" />
            <span className="text-xxs font-mono truncate">{node.name}</span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-8 text-slate-800">
      
      {/* HEADER HERO */}
      <div className="bg-gradient-to-r from-indigo-950 via-[#0d121c] to-[#0a101b] p-7 rounded-3xl text-left border border-indigo-900/40 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <span className="text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-3 py-1 rounded-full font-black uppercase tracking-widest">
            Obsidian Local-First MD Engine
          </span>
          <h2 className="text-xl md:text-2xl font-black text-slate-100 tracking-tight mt-2">
            Local Obsidian Vault & Agent Memory Hub
          </h2>
          <p className="text-xs text-slate-400 mt-1 max-w-xl">
            Bi-directional markdown filing and AI memory, against an Obsidian vault on this device -- not a shared or cross-business store.
          </p>
        </div>

        <div className="flex bg-slate-900/80 p-1 rounded-xl border border-slate-800 shrink-0 select-none">
          <button 
            onClick={() => setActiveTab('vault')}
            className={`px-3 py-1.5 text-xxs font-extrabold uppercase tracking-widest rounded-lg flex items-center gap-1.5 transition-all ${
              activeTab === 'vault' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <Folder className="w-3.5 h-3.5" /> Vault
          </button>
          <button 
            onClick={() => setActiveTab('agent')}
            className={`px-3 py-1.5 text-xxs font-extrabold uppercase tracking-widest rounded-lg flex items-center gap-1.5 transition-all ${
              activeTab === 'agent' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <Cpu className="w-3.5 h-3.5 animate-pulse" /> Agent Memory
          </button>
          <button 
            onClick={() => setActiveTab('architecture')}
            className={`px-3 py-1.5 text-xxs font-extrabold uppercase tracking-widest rounded-lg flex items-center gap-1.5 transition-all ${
              activeTab === 'architecture' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <Code className="w-3.5 h-3.5" /> Specs
          </button>
        </div>
      </div>

      {/* SECURITY CONTROLS NOTICE BANNER */}
      <div className="bg-rose-500/5 border border-rose-500/20 rounded-2xl p-4.5 flex gap-3.5 text-left text-xxs" id="bo-safety-notice">
        <ShieldAlert className="w-5.5 h-5.5 text-rose-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="font-bold text-rose-300">🛑 Strict Privacy & Local Compliance Guidelines</h4>
          <p className="text-slate-400 leading-relaxed">
            As detailed in the Obsidian 3-Layer Integration Architecture, you <span className="text-slate-100 font-bold">MUST NEVER</span> write sensitive banking attributes, South African ID numbers, passwords, audit keys or transactional billing states into the Obsidian markdown file ledger. Maintain strict segregating strategies: keep operational data in the <span className="text-slate-100 font-semibold text-teal-400">relational database</span>, and use Obsidian solely as the unified, highly structured local-first knowledge base!
          </p>
        </div>
      </div>

      {/* RENDER ACTIVE TAB CORES */}
      {activeTab === 'vault' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* FILE TREE COLUMN (LEFT/1) */}
          <div className="bg-slate-950 border border-slate-900 rounded-2xl p-4.5 space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-900">
              <span className="text-xxs font-bold text-slate-300 uppercase tracking-widest flex items-center gap-2">
                <Folder className="w-4 h-4 text-amber-500" /> Obsidian Folder Tree
              </span>
              <span className={`px-2 py-0.5 rounded text-[8px] font-mono border ${
                connectionStatus === 'connected'
                  ? 'bg-[#006A4E]/20 text-[#2fb285] border-[#006A4E]/40'
                  : connectionStatus === 'testing'
                  ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                  : 'bg-slate-800 text-slate-500 border-slate-700'
              }`}>
                {connectionStatus === 'connected' ? 'Connected' : connectionStatus === 'testing' ? 'Testing...' : 'Not Connected'}
              </span>
            </div>

            {/* Connection settings -- this admin's own API key/URL to
                THEIR local Obsidian Local REST API plugin, stored only in
                this browser (see mcp-client.ts). Nothing here is sent
                anywhere except directly to the URL below. */}
            <div className="space-y-2 bg-slate-900/40 p-3 rounded-xl border border-slate-900">
              <label className="block text-[9px] text-slate-500 uppercase font-black font-mono">Vault URL</label>
              <input
                type="text"
                value={obsidianUrlInput}
                onChange={(e) => setObsidianUrlInput(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xxs py-1.5 px-2 rounded-lg outline-none font-mono"
              />
              <label className="block text-[9px] text-slate-500 uppercase font-black font-mono">API Key (Obsidian Settings &rarr; Local REST API)</label>
              <input
                type="password"
                value={obsidianApiKeyInput}
                onChange={(e) => setObsidianApiKeyInput(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xxs py-1.5 px-2 rounded-lg outline-none font-mono"
              />
              <button
                onClick={handleSaveObsidianConfig}
                disabled={connectionStatus === 'testing'}
                className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white text-[10px] font-bold py-1.5 rounded-lg transition-all"
              >
                {connectionStatus === 'testing' ? 'Testing connection...' : 'Save & Test Connection'}
              </button>
              {connectionStatus === 'disconnected' && (
                <p className="text-[9px] text-rose-400 leading-relaxed">Could not reach a real vault at this URL/key -- showing an illustrative example structure below instead.</p>
              )}
            </div>

            <div className="text-[9px] text-slate-500 font-mono px-1">
              {vaultTreeIsReal ? 'Live vault contents (top level)' : 'Example structure -- not connected to a real vault'}
            </div>
            <div className="space-y-1 bg-slate-900/30 p-2 rounded-xl border border-slate-900/60 overflow-y-auto max-h-[380px]">
              {vaultTree.map(node => renderVaultNode(node))}
            </div>

            <div className="pt-3 border-t border-slate-900 space-y-2">
              <label className="block text-xxs text-slate-500 uppercase font-black text-left font-mono">Active Target Business</label>
              <select
                value={selectedBusiness}
                onChange={(e) => {
                  setSelectedBusiness(e.target.value);
                  setTimeout(() => selectFile(selectedFile), 10);
                }}
                disabled={loadingBusinesses || realBusinesses.length === 0}
                className="w-full bg-slate-900 border border-slate-800 text-slate-200 text-xs py-2 px-3 rounded-lg outline-none font-mono disabled:opacity-50"
              >
                {loadingBusinesses ? (
                  <option>Loading businesses...</option>
                ) : realBusinesses.length === 0 ? (
                  <option>No businesses found</option>
                ) : (
                  realBusinesses.map(b => (
                    <option key={b.id} value={b.id}>{b.name} ({b.id})</option>
                  ))
                )}
              </select>
            </div>
          </div>

          {/* MARKDOWN FILE EDITOR SIDE (RIGHT/2) */}
          <div className="lg:col-span-2 bg-slate-950 border border-slate-900 rounded-2xl p-5 flex flex-col min-h-[460px] relative">
            <div className="flex justify-between items-center pb-3 border-b border-slate-900 mb-4 flex-wrap gap-2">
              <div className="text-left">
                <span className="text-[10px] text-blue-400 font-mono flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" /> {selectedFile.replace('{businessId}', selectedBusiness)}
                </span>
                <p className="text-[9px] text-slate-500">YAML properties (frontmatter) & sections editor</p>
              </div>

              <div className="flex gap-2">
                <button 
                  onClick={() => selectFile(selectedFile)}
                  className="bg-slate-900 hover:bg-slate-800 border border-slate-800 p-2 rounded-lg text-slate-400 hover:text-slate-100 transition-all select-none"
                  title="Reload note from engine"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <button 
                  onClick={handleSaveFileContent}
                  disabled={savingFile}
                  className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white text-xxs font-bold px-4 py-2 rounded-lg transition-all"
                >
                  {savingFile ? 'Syncing...' : 'Save & Compile'}
                </button>
              </div>
            </div>

            <textarea 
              value={fileContent}
              onChange={(e) => setFileContent(e.target.value)}
              disabled={savingFile}
              className="flex-1 w-full bg-slate-950 text-slate-200 font-mono text-xs p-4 rounded-xl border border-slate-900 focus:border-indigo-500/50 outline-none resize-none leading-relaxed"
              rows={15}
              placeholder="Select a markdown note from the folder tree index to edit contents..."
            />
          </div>

        </div>
      )}

      {activeTab === 'agent' && (
        <div className="bg-slate-950 border border-slate-900 rounded-3xl p-6 text-left space-y-6">
          <div className="flex items-center gap-3.5 pb-4 border-b border-slate-900">
            <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-2xl">
              <Cpu className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-100 uppercase tracking-wider">AI Agent with Obsidian Long-Term Memory</h3>
              <p className="text-xxs text-slate-400">Trigger simulated Obsidian Local REST API + Supabase hybrid inference loops</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* PARAMETERS AND ACTIONS */}
            <div className="space-y-4">
              <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 space-y-3">
                <span className="text-xxs font-bold text-slate-400 uppercase tracking-widest block font-mono">Agent Configurations</span>
                
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400">Target Business</label>
                  <select 
                    value={selectedBusiness}
                    onChange={(e) => setSelectedBusiness(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-slate-200 text-xxs py-2 px-3 rounded-lg outline-none font-mono"
                  >
                    <option value="b-gugulethu-trader">Gugulethu Traders Pty Ltd (b-gugulethu-trader)</option>
                    <option value="b-khayelitsha-spaza">Vukani Spaza (b-khayelitsha-spaza)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400">Selected Model</label>
                  <div className="bg-slate-950 border border-slate-800 text-slate-200 text-xxs py-2 px-3 rounded-lg font-mono flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>{FUNDING_ADVISOR_MODEL}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={runAgentAssessment}
                disabled={runningAdvisor}
                className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-black py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-500/10"
              >
                <Play className="w-4 h-4 fill-white" />
                {runningAdvisor ? 'Interfacing Gemini SDK...' : 'Run Memory-Enhanced Assessment'}
              </button>
            </div>

            {/* PROCESS LOGS */}
            <div className="md:col-span-2 space-y-4">
              <div className="bg-slate-900/40 p-4 rounded-xl border border-slate-800 flex flex-col h-full min-h-[220px]">
                <span className="text-xxs font-bold text-slate-400 uppercase tracking-widest block font-mono mb-2">Live Integration Trace Logs</span>
                
                {advisorLogs.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-600 py-10 text-center">
                    <History className="w-8 h-8 mb-2" />
                    <p className="text-xxs font-mono">Execution trace details will print here</p>
                  </div>
                ) : (
                  <div className="flex-1 bg-slate-950 p-4 rounded-lg font-mono text-[10px] text-sky-400 space-y-1.5 overflow-y-auto max-h-[160px] border border-slate-900 leading-relaxed">
                    {advisorLogs.map((log, index) => (
                      <div key={index} className="flex gap-2">
                        <span className="text-slate-600 font-bold font-mono">{(index + 1).toString().padStart(2, '0')}:</span>
                        <span>{log}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* ADVISOR RECOMMENDATION DISPLAY -- heading matches the log line
              above it instead of always claiming "Gemini Enhanced" even
              when the live call failed/was unavailable and this is really
              the static template fallback text. */}
          {advisorResult && (
            <div className={`p-5 rounded-2xl space-y-3 animate-fade-in border ${
              resultWasTemplateFallback
                ? 'bg-amber-500/5 border-amber-500/20'
                : 'bg-[#006A4E]/5 border-[#006A4E]/20'
            }`}>
              <div className={`flex items-center gap-2 ${resultWasTemplateFallback ? 'text-amber-400' : 'text-[#006A4E]'}`}>
                {resultWasTemplateFallback ? <AlertCircle className="w-4 h-4" /> : <Sparkles className="w-4 h-4 fill-emerald-100" />}
                <span className="text-xxs font-black uppercase tracking-widest font-mono">
                  {resultWasTemplateFallback ? 'Template Fallback (Live AI Unavailable)' : 'Gemini Enhanced Recommendation Output'}
                </span>
              </div>
              <p className="text-xs text-slate-300 font-medium leading-relaxed">
                {advisorResult}
              </p>
            </div>
          )}

        </div>
      )}

      {activeTab === 'architecture' && (
        <div className="bg-slate-950 border border-slate-900 rounded-3xl p-6 text-left space-y-6">
          <div className="pb-4 border-b border-slate-900">
            <h3 className="text-sm font-black text-slate-100 uppercase tracking-wider">Obsidian 3-Layer Integration Architecture</h3>
            <p className="text-xxs text-slate-400">Clean division of programmatic structures, system parameters, and relational tracking.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-slate-400">
            
            {/* LAYER 1 */}
            <div className="p-4 bg-slate-900/40 rounded-xl border border-slate-800 hover:border-indigo-500/20 transition-all space-y-3">
              <div className="flex items-center gap-1.5">
                <span className="text-xxs font-mono bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded font-black">L1</span>
                <h4 className="text-xs font-extrabold text-slate-200">Obsidian REST API</h4>
              </div>
              <p className="text-[10px] leading-relaxed text-slate-400">
                Operates within your secure local localhost pipeline (127.0.0.1:27124) via signed authentication certificates. Exposes clean GET, PATCH, PUT endpoints.
              </p>
            </div>

            {/* LAYER 2 */}
            <div className="p-4 bg-slate-900/40 rounded-xl border border-slate-800 hover:border-amber-500/20 transition-all space-y-3">
              <div className="flex items-center gap-1.5">
                <span className="text-xxs font-mono bg-amber-500/10 text-amber-500 border border-amber-500/20 px-2 py-0.5 rounded font-black">L2</span>
                <h4 className="text-xs font-extrabold text-slate-200">Note ORM Layer</h4>
              </div>
              <p className="text-[10px] leading-relaxed text-slate-400">
                Parses raw markdown streams into structured models with Map-like representations for YAML frontmatter metadata and standard document headers (##).
              </p>
            </div>

            {/* LAYER 3 */}
            <div className="p-4 bg-slate-900/40 rounded-xl border border-slate-800 hover:border-emerald-500/20 transition-all space-y-3">
              <div className="flex items-center gap-1.5">
                <span className="text-xxs font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-black">L3</span>
                <h4 className="text-xs font-extrabold text-slate-200">AI Memory Adapter</h4>
              </div>
              <p className="text-[10px] leading-relaxed text-slate-400">
                Injects high-fidelity context to deep prompt templates dynamically, feeding your personal advisors with complete histories without increasing token noise.
              </p>
            </div>

          </div>

          <div className="bg-slate-900/20 border border-slate-800 p-4.5 rounded-2xl">
            <h4 className="text-xxs font-bold text-slate-200 uppercase tracking-widest font-mono mb-2 flex items-center gap-1">
              <Code className="w-3.5 h-3.5 text-blue-400" /> Connection Parameters Checklist
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xxs text-slate-300">
              <div className="space-y-1">
                <span className="text-slate-500 block">OBSIDIAN_URL URL Connection Target</span>
                <strong className="text-slate-200 font-mono">127.0.0.1:27124 (REST API secure local default)</strong>
              </div>
              
              <div className="space-y-1">
                <span className="text-slate-500 block">Authorization Header Scheme</span>
                <strong className="text-slate-200 font-mono">Bearer OBSIDIAN_API_KEY (Settings &rarr; Local REST API)</strong>
              </div>
            </div>
          </div>

        </div>
      )}

    </div>
  );
}
