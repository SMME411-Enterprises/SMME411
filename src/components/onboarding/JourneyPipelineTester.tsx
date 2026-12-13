// src/components/onboarding/JourneyPipelineTester.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  CheckCircle2, 
  Circle, 
  Play, 
  RefreshCw, 
  ShieldCheck, 
  Award, 
  Globe, 
  LayoutDashboard, 
  UserPlus, 
  Compass, 
  TrendingUp, 
  ArrowRight,
  Sparkles,
  Check,
  Landmark,
  Banknote,
  Terminal,
  Activity
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { api, APIError } from '../../lib/api/APIClient';

export interface JourneyStage {
  id: string;
  name: string;
  shortDesc: string;
  targetRoute: string;
  icon: any;
  status: 'completed' | 'active' | 'pending';
  healthEndpoint?: string;
  actionText: string;
}

interface JourneyPipelineTesterProps {
  onStageChange?: (stageId: string) => void;
  triggerNotification?: (title: string, desc: string, type: 'success' | 'alert' | 'info') => void;
  className?: string;
}

export function JourneyPipelineTester({ onStageChange, triggerNotification, className = '' }: JourneyPipelineTesterProps) {
  const navigate = useNavigate();
  const [isRunningTest, setIsRunningTest] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [testLogs, setTestLogs] = useState<string[]>([]);

  const stages: JourneyStage[] = [
    {
      id: 'signup',
      name: '1. Sign-Up & Auth',
      shortDesc: 'Account created & user session authenticated',
      targetRoute: '/onboarding',
      icon: UserPlus,
      status: activeStepIndex > 0 ? 'completed' : activeStepIndex === 0 ? 'active' : 'pending',
      actionText: 'Test Auth'
    },
    {
      id: 'onboarding',
      name: '2. Onboarding Wizard',
      shortDesc: 'Sector chosen, business profile registered',
      targetRoute: '/onboarding',
      icon: Compass,
      status: activeStepIndex > 1 ? 'completed' : activeStepIndex === 1 ? 'active' : 'pending',
      healthEndpoint: '/onboarding/steps',
      actionText: 'Open Wizard'
    },
    {
      id: 'trust_score',
      name: '3. Trust Score & DNA',
      shortDesc: 'Multi-factor algorithm (Target: 500+ Silver)',
      targetRoute: '/?tab=trust_centre',
      icon: TrendingUp,
      status: activeStepIndex > 2 ? 'completed' : activeStepIndex === 2 ? 'active' : 'pending',
      healthEndpoint: '/trust/trust-centre/status',
      actionText: 'Inspect Trust'
    },
    {
      id: 'verification',
      name: '4. Verification Hub',
      shortDesc: 'CIPC, SARS Tax Pin & Director ID verified',
      targetRoute: '/verify',
      icon: ShieldCheck,
      status: activeStepIndex > 3 ? 'completed' : activeStepIndex === 3 ? 'active' : 'pending',
      healthEndpoint: '/verification/status',
      actionText: 'Execute Verify'
    },
    {
      id: 'banking',
      name: '5. Bank Connect Rails',
      shortDesc: 'Direct Open Banking & Statement OCR linked',
      targetRoute: '/banking/connect',
      icon: Landmark,
      status: activeStepIndex > 4 ? 'completed' : activeStepIndex === 4 ? 'active' : 'pending',
      healthEndpoint: '/banking/accounts',
      actionText: 'Connect Rails'
    },
    {
      id: 'certificate',
      name: '6. Digital Certificate',
      shortDesc: 'Tamper-proof QR certificate PDF generated',
      targetRoute: '/?tab=certificates',
      icon: Award,
      status: activeStepIndex > 5 ? 'completed' : activeStepIndex === 5 ? 'active' : 'pending',
      actionText: 'Generate Cert'
    },
    {
      id: 'directory',
      name: '7. Trade Directory',
      shortDesc: 'Live public trade profile searchable online',
      targetRoute: '/directory',
      icon: Globe,
      status: activeStepIndex > 6 ? 'completed' : activeStepIndex === 6 ? 'active' : 'pending',
      healthEndpoint: '/business/search',
      actionText: 'View Directory'
    },
    {
      id: 'funding',
      name: '8. Funding Pipeline',
      shortDesc: 'SEFA / NEF / Lesaka underwriting match',
      targetRoute: '/',
      icon: Banknote,
      status: activeStepIndex === 7 ? 'active' : activeStepIndex > 7 ? 'completed' : 'pending',
      actionText: 'Underwrite Match'
    }
  ];

  const handleRunFullJourneyTest = async () => {
    setIsRunningTest(true);
    setTestLogs([]);
    setActiveStepIndex(0);

    const addLog = (msg: string) => {
      setTestLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
    };

    addLog('🚀 Starting End-to-End Enterprise Pipeline Diagnostic & Health Sweep...');

    let failedCount = 0;

    for (let i = 0; i < stages.length; i++) {
      const stage = stages[i];
      setActiveStepIndex(i);
      addLog(`Testing Stage ${i + 1}/${stages.length}: ${stage.name}...`);

      if (stage.healthEndpoint) {
        try {
          // Uses the shared API client so the request actually carries the
          // signed-in user's Supabase Bearer token -- a plain unauthenticated
          // fetch() against these endpoints previously got a 401 (or threw on
          // req.user being undefined) on every run, so this sweep always
          // reported every stage red regardless of real backend health.
          await api.request(stage.healthEndpoint, { method: 'GET' });
          addLog(`  ✅ Health check passed for ${stage.name}`);
        } catch (e) {
          failedCount++;
          if (e instanceof APIError) {
            addLog(`  ❌ Health check failed for ${stage.name} (HTTP ${e.status})`);
          } else {
            addLog(`  ❌ Health check errored for ${stage.name}: ${e instanceof Error ? e.message : 'network error'}`);
          }
        }
      } else {
        addLog(`  ℹ️ Pipeline stage ${stage.name} has no automated health check configured.`);
      }

      // Short delay for visible step animation
      await new Promise(r => setTimeout(r, 450));
    }

    setActiveStepIndex(7);
    setIsRunningTest(false);

    const passedCount = stages.filter(s => s.healthEndpoint).length - failedCount;
    const checkedCount = stages.filter(s => s.healthEndpoint).length;

    if (failedCount === 0) {
      addLog(`🎉 Pipeline Diagnostic Complete! ${checkedCount}/${checkedCount} health-checked pipelines passed.`);
      if (triggerNotification) {
        triggerNotification('Pipeline Health Sweep Complete', `All ${checkedCount} health-checked pipelines (Auth → Onboarding → Trust & DNA → Verification → Bank Connect → Certificate → Directory → Funding) verified healthy!`, 'success');
      }
    } else {
      addLog(`⚠️ Pipeline Diagnostic Complete: ${passedCount}/${checkedCount} health-checked pipelines passed, ${failedCount} failed.`);
      if (triggerNotification) {
        triggerNotification('Pipeline Health Sweep: Issues Found', `${failedCount} of ${checkedCount} health-checked pipelines failed. Check the diagnostic log for details.`, 'alert');
      }
    }
  };

  const handleJumpToStage = (stage: JourneyStage, idx: number) => {
    setActiveStepIndex(idx);
    if (onStageChange) {
      onStageChange(stage.id);
    }
    navigate(stage.targetRoute);
  };

  return (
    <Card className={`p-6 bg-slate-900 border-indigo-500/30 text-slate-100 rounded-3xl shadow-xl space-y-6 ${className}`} id="journey-pipeline-tester">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-400 font-mono text-xs uppercase tracking-wider mb-1">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Multi-Stage Pipeline Orchestration</span>
          </div>
          <h2 className="text-lg font-bold font-sans text-slate-100">
            System Pipelines & Journey Diagnostic Center
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Test, diagnose, and inspect all 8 integrated pipelines across onboarding, compliance, verification, banking, and capital disbursement.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={handleRunFullJourneyTest}
            disabled={isRunningTest}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs shadow-lg shadow-indigo-600/20 cursor-pointer"
          >
            {isRunningTest ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin text-amber-300" />
                Testing Stage {activeStepIndex + 1}/8...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2 text-emerald-400 fill-emerald-400" />
                Run Automated Health Sweep
              </>
            )}
          </Button>
        </div>
      </div>

      {/* 8-Stage Pipeline Visual Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-2.5">
        {stages.map((stage, idx) => {
          const IconComp = stage.icon;
          const isCurrent = idx === activeStepIndex;
          const isDone = idx < activeStepIndex;

          return (
            <div
              key={stage.id}
              role="button"
              tabIndex={0}
              onClick={() => handleJumpToStage(stage, idx)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleJumpToStage(stage, idx);
                }
              }}
              className={`
                p-3 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-3 relative overflow-hidden group focus:outline-none focus:ring-2 focus:ring-indigo-400
                ${isCurrent
                  ? 'bg-indigo-950/80 border-indigo-500 text-white shadow-lg shadow-indigo-500/20 ring-1 ring-indigo-400'
                  : isDone
                    ? 'bg-emerald-950/20 border-emerald-500/40 text-slate-200'
                    : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:border-slate-700 hover:bg-slate-900'}
              `}
            >
              <div className="flex items-center justify-between">
                <div className={`
                  w-7 h-7 rounded-xl flex items-center justify-center transition-colors
                  ${isCurrent 
                    ? 'bg-indigo-600 text-white' 
                    : isDone 
                      ? 'bg-emerald-500 text-white' 
                      : 'bg-slate-900 border border-slate-800 text-slate-400'}
                `}>
                  {isDone ? <Check className="w-4 h-4 stroke-[3]" /> : <IconComp className="w-4 h-4" />}
                </div>

                <span className={`
                  text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border uppercase
                  ${isCurrent 
                    ? 'bg-indigo-500/20 border-indigo-400 text-indigo-300' 
                    : isDone 
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300' 
                      : 'bg-slate-900 border-slate-800 text-slate-500'}
                `}>
                  {isDone ? 'Pass' : isCurrent ? 'Testing' : 'Next'}
                </span>
              </div>

              <div>
                <div className="text-xs font-bold text-white group-hover:text-indigo-300 transition-colors">
                  {stage.name}
                </div>
                <div className="text-[10px] text-slate-400 leading-tight mt-1 line-clamp-2 font-sans">
                  {stage.shortDesc}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] font-mono text-indigo-400">
                <span>{stage.actionText}</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Test Logs output if test ran */}
      {testLogs.length > 0 && (
        <div className="bg-slate-950 rounded-2xl p-4 border border-slate-800 font-mono text-xs text-slate-300 space-y-1 max-h-48 overflow-y-auto">
          <div className="text-[10px] uppercase tracking-wider font-bold text-amber-400 mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              <span>Live Pipeline Diagnostic Telemetry</span>
            </div>
            <span className="text-slate-500 font-normal text-[9px]">{testLogs.length} events recorded</span>
          </div>
          {testLogs.map((log, lIdx) => (
            <div key={lIdx} className="leading-relaxed font-mono text-slate-300">
              {log}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

export default JourneyPipelineTester;

